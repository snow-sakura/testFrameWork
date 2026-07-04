---
name: genskills:codemod
description: >
  Create and run codemods for large-scale, AST-aware code transformations across
  the codebase - safely, idempotently, and verifiably. Triggers on: "codemod",
  "code transform", "bulk rename", "mass refactor", "find and replace code",
  "update all usages".
user-invocable: true
argument-hint: "[transformation] - e.g., 'rename UserService to AuthService' or 'convert class components to hooks'"
allowed-tools: "Read, Edit, Write, Grep, Glob, Bash(npx jscodeshift*), Bash(npx ts-morph*), Bash(npx tsx*), Bash(node *), Bash(npx tsc*), Bash(npm test*), Bash(npm run*), Bash(ast-grep*), Bash(sg *), Bash(comby *), Bash(python *), Bash(gofmt *), Bash(go *), Bash(git diff*), Bash(git stash*), Bash(git status*), Bash(git checkout*)"
genskills-version: "1.5.0"
genskills-category: "code-quality"
genskills-depends: []
---

# Codemod

A senior engineer's playbook for transforming code at scale - turning a tedious, error-prone manual edit across hundreds of files into a single repeatable, reviewable, idempotent transform. The goal is not just to change code, but to change it *correctly* and *verifiably*, with a clean diff a reviewer can trust.

## Core Principles

Internalize these before writing a single transform:

1. **AST over regex.** Code is a tree, not text. A regex that "works" on your three sample files will silently corrupt the fourth - a method name embedded in a string, a comment, a similarly-named symbol in a different scope. Parse to an AST and match structurally whenever the target is a code construct. Reserve regex/sed for genuinely textual targets (license headers, version strings, plain-text docs).
2. **Idempotent transforms.** Running the codemod twice must produce the same result as running it once. Guard every mutation with a precondition check ("is this already migrated?") so a partial run can be safely re-run, and so the transform never double-applies (e.g. adding an import that already exists, wrapping an already-wrapped call).
3. **Dry-run, then review the diff.** Never apply blind. Produce the change set first (`--dry --print` in jscodeshift, write-to-stdout in scripts, `git diff` after a stashable run), eyeball a representative sample, and only then commit to the full run. The diff is the contract between you and the reviewer.
4. **Test on a sample before the full run.** Pick 3-5 representative files (including a known edge case) and run the transform against only those. Confirm the output compiles and reads correctly before unleashing it on the whole tree. A bad transform applied to 400 files is 400 reverts.
5. **Preserve formatting and intent.** A codemod should change *only* what it intends to. Spurious reformatting (quote style, trailing commas, reindentation) pollutes the diff and hides the real change. Use tools that preserve trivia (ts-morph, libcst, recast-backed jscodeshift) or run the formatter as a separate, clearly-labeled commit.
6. **Verify with the compiler and tests, not by eye.** The proof that a transform is correct is a green type-check and a passing test suite - plus a `grep` confirming zero stragglers of the old pattern. Eyeballing 400 files does not scale; the toolchain does.

---

## Process

### Step 0: Load Project Context

- Check for `CLAUDE.md` at the project root - it may document naming conventions, codemod history, or paths to avoid
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below)
- Identify the language(s) and the parser dialect: TS vs. TSX, Flow, decorators, JSX, Python version, Go modules
- Detect the toolchain already present: is jscodeshift/ts-morph/ast-grep/comby installed? Is there a formatter (Prettier, Black, gofmt) whose config must be respected?
- Note the test command and the type-check command - these are your verification harness

### Step 1: Understand the Transformation

Parse `$ARGUMENTS` to classify the change. Common transformation types:

1. **Rename** - rename a symbol (function, class, type, variable, file) across the codebase
2. **API Migration** - update function signatures: add/remove/reorder parameters, change return shape
3. **Pattern Replacement** - convert one code pattern to another (`.then()` chains -> `async/await`)
4. **Import Rewrite** - change import paths, package names, named vs. default imports, barrel splitting
5. **Syntax Modernization** - callbacks->promises, `var`->`const`, class components->hooks, CJS->ESM
6. **Framework Migration** - cross-version or cross-framework moves (Enzyme->RTL, React Router v5->v6)
7. **Deprecation/Removal** - strip a deprecated API, inline a removed helper, delete dead feature flags

For each, ask: *What is the precise structural shape of the thing I'm matching, and the precise shape of the thing I'm producing?* Write that down before touching tooling.

### Step 2: Assess Impact

Before making any changes, quantify the blast radius:

- `Grep` / `ast-grep --debug-query` for all occurrences of the target pattern
- Count affected files and lines; distinguish real targets from look-alikes
- Identify edge cases: string references, comments, dynamic usage (`obj["methodName"]`), re-exports, type-only references (interfaces, generics, `typeof` queries), JSX usage
- Check for shadowing - a local variable with the same name that must NOT be renamed
- Report scope to the user:
  ```
  Found 47 occurrences across 23 files.
  - 31 direct usages
  - 12 type references
  - 4 string/comment references (will skip unless includeComments)
  Proceed? (y/n)
  ```

**Template:** `templates/codemod-report.md`
Structured report covering transformation, impact, verification results, changes by directory, and review steps.

### Step 3: Choose the Right Tool

Match the tool to the language and the precision required.

#### Decision: AST required vs. regex acceptable

| Situation | Tool |
|---|---|
| Renaming/moving a code symbol, scope-aware | AST (jscodeshift, ts-morph, libcst) |
| Type-aware refactor (follow type references, rename across re-exports) | ts-morph (uses the TS type checker) |
| Structural pattern match, language-agnostic, fast | ast-grep or comby |
| Multi-language structural rewrite with placeholders | comby |
| Go expression rewrite | `gofmt -r` / `eg` |
| License header, version bump, plain-text doc, single literal string | regex/sed (acceptable - target is textual, not structural) |
| "It's probably fine" on a method name | **NOT** regex - use AST; method names appear in strings, comments, unrelated scopes |

Rule of thumb: **if a wrong match would change behavior, you need an AST.** If the worst case is a cosmetic typo in a comment, regex is fine.

#### JavaScript / TypeScript

- **jscodeshift** - Facebook's codemod runner over recast/babel. Best for one-off transforms run via CLI over a file glob. Preserves formatting via recast.
  ```bash
  npx jscodeshift -t transform.ts --extensions=ts,tsx --parser=tsx src/
  npx jscodeshift -t transform.ts --dry --print src/   # dry-run, print to stdout
  ```
  **Template:** `templates/jscodeshift-transform.ts`
  Annotated jscodeshift transform skeleton with idempotency guard, dirty-tracking, and a sample identifier rename.

- **ts-morph** - a typed wrapper over the TS compiler API. Use when the transform must be *type-aware* (rename that follows the type checker across re-exports, signature changes that need to resolve overloads, finding all references). Slower but far more precise than syntactic matching.
  **Template:** `templates/ts-morph-script.ts`
  ts-morph project-wide transform skeleton: load tsconfig, find references, rename safely, save.

- **babel codemods** - hand-rolled `@babel/core` + a custom plugin/visitor. Reach for this only when you need babel-specific plugins (decorators, experimental syntax) or you're already inside a babel pipeline.

#### Structural, language-agnostic

- **ast-grep (`sg`)** - fast, tree-sitter-based structural search and rewrite driven by YAML rules or inline patterns. Excellent for simple-to-moderate structural rewrites across many languages with zero transform code.
  ```bash
  ast-grep scan -r rule.yml          # apply a rule file
  ast-grep run -p 'foo($A)' -r 'bar($A)' --lang ts   # inline pattern -> rewrite
  ```
  **Template:** `templates/ast-grep-rule.yml`
  ast-grep YAML rule with metavariable capture, a rewrite, and a constraint to avoid false matches.

- **comby** - language-aware structural search/replace using `:[hole]` placeholders. Great when ast-grep lacks a grammar or for matching balanced delimiters across languages.
  ```bash
  comby 'logger.log(:[args])' 'logger.info(:[args])' .ts
  ```

#### Python

- **LibCST** - Instagram's concrete syntax tree; preserves *all* formatting and comments. The gold standard for Python codemods. Subclass `cst.CSTTransformer` and override `leave_*` visitors.
- **Bowler** - a higher-level, fluent codemod API built on lib2to3 (now largely superseded by LibCST for new work, but still in use).
  ```bash
  python -m libcst.tool codemod <module.CommandClass> path/    # run a LibCST codemod
  ```

#### Go

- **`gofmt -r`** - rewrite rules using typed wildcards. Ideal for expression-level rewrites.
  ```bash
  gofmt -r 'a[b:len(a)] -> a[b:]' -w ./...
  ```
- **`eg`** (example-based refactoring, `golang.org/x/tools/cmd/eg`) - template-driven, type-checked rewrites for more complex cases than `gofmt -r` handles.

### Step 4: Write the Transform

Define the transformation rules concretely.

**For renames:**
- Source symbol -> Target symbol across imports, declarations, usages, type references, JSX, and (optionally) string/comment references
- Preserve casing variants where they carry meaning: `UserService` -> `AuthService`, `userService` -> `authService`, `USER_SERVICE` -> `AUTH_SERVICE`
- Respect scope: do NOT rename a same-named local that shadows the target
- Plan file renames if the filename matches the symbol (and update importers)

**For API migrations:**
- Old signature -> new signature: parameter mapping (reorder/rename/add defaults/remove), return-type changes
- Update every call site; handle optional and spread arguments

**For pattern replacements:**
- Before-pattern -> after-pattern; enumerate variations (with/without optional parts, sync/async forms)

**Idempotency, always:** open the transform with a guard that detects already-migrated code and bails (or skips that node). This is what makes a re-run safe.

### Step 5: Dry-Run and Sample

1. Run the transform against 3-5 representative files including a deliberate edge case
2. Inspect the output: does it compile? Is the diff clean (no spurious reformatting)?
3. Run a project-wide **dry-run** that prints rather than writes (`--dry --print`, stdout-only script, or `git stash` after a write)
4. Read the diff for the categories from Step 2 - confirm strings/comments/shadows are handled as intended
5. Only after the sample is clean do you proceed to the full run

### Step 6: Apply at Scale

**Execution order** (minimizes transient broken states):
1. Type definitions and interfaces
2. Implementation files
3. Re-exports and barrel files
4. Test files
5. Documentation and comments
6. Config files (if applicable)

- Run the transform over the full glob
- Then run the formatter as a **separate step/commit** if the tool doesn't preserve formatting, so the functional diff stays readable
- Add/remove imports as part of the transform, not as a manual afterthought

### Step 7: Verify

The transform is not done until the toolchain agrees:

1. **Type check**: `npx tsc --noEmit` (or `mypy` / `go build ./...`) - must pass with zero new errors
2. **Lint**: run the project linter - fix or auto-fix any new violations
3. **Test**: `npm test` / `pytest` / `go test ./...` - all tests must pass
4. **Search for stragglers**: `Grep`/`ast-grep` for the old pattern - the count should be exactly the intended remainder (usually zero)
5. **Diff review**: `git diff --stat` to confirm only expected files changed; spot-check the full diff of a few files

If verification fails:
- Identify the failing file/test - it is almost always an edge case the matcher missed
- Refine the transform (not a manual patch - keep the transform the single source of truth), revert, and re-run
- Re-verify from step 1

### Step 8: Report

Produce the structured report (see template) summarizing what changed, the verification results, the per-directory breakdown, and the review command. Hand the diff to the user before any commit.

**Template:** `templates/codemod-report.md`
Fill-in report for the completed codemod with transformation summary, impact, verification, and review steps.

---

## Handling Edge Cases

- **Shadowed identifiers** - scope-resolve before renaming; AST tools expose scope, regex does not
- **Dynamic/string access** - `obj["oldName"]`, reflection, string-keyed dispatch: flag these for manual review; do not silently rewrite strings unless `includeComments`/explicit opt-in
- **Comments and docstrings** - off by default; renaming inside prose is opt-in because false positives are common
- **Re-exports and barrels** - a rename must follow `export { X } from './x'` chains; ts-morph's reference-finding handles this, syntactic tools may not
- **Partial migrations** - idempotency guard lets a half-finished run be safely resumed
- **Formatting drift** - if the diff shows reformatting unrelated to the change, the tool isn't preserving trivia; switch tools or isolate the format pass
- **Generated/vendored code** - exclude `node_modules`, `dist`, `*.generated.*`, vendored dirs via `excludePaths`

---

## Configuration

Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (the skill reads this file; it does not create it):

- `dryRun`: boolean - report and print the change set without applying it (default: false)
- `excludePaths`: string[] - glob paths to exclude (e.g. `["node_modules", "dist", "**/*.generated.ts"]`)
- `includeTests`: boolean - transform test files too (default: true)
- `includeComments`: boolean - update comments/strings, not just code (default: false)
- `preferredTool`: "jscodeshift" | "ts-morph" | "ast-grep" | "comby" | "libcst" | "auto" - override tool selection (default: "auto")
- `runFormatter`: boolean - run the project formatter as a separate pass after the transform (default: true)
- `autoApply`: boolean - apply without an interactive confirmation prompt (default: false)
