---
name: genskills:refactor
description: >
  Intelligently refactor code to improve structure, readability, and maintainability
  while preserving behavior. Triggers on: "refactor", "clean up", "restructure", "simplify".
user-invocable: true
argument-hint: "[file or function] [--type extract|simplify|rename|dedup|modernize|decouple] [--scope minimal|moderate|aggressive]"
allowed-tools: "Read, Edit, Grep, Glob, Bash(git diff*), Bash(git stash*), Bash(git status*), Bash(git log*), Bash(npm test*), Bash(npm run*), Bash(npx vitest*), Bash(npx jest*), Bash(npx tsc*), Bash(npx eslint*), Bash(pytest*), Bash(mypy*), Bash(ruff*), Bash(cargo test*), Bash(cargo check*), Bash(go test*), Bash(go vet*)"
genskills-version: "1.5.0"
genskills-category: "code-quality"
genskills-depends: []
---

# Refactor

A disciplined playbook for improving the internal structure of code without changing its external behavior. Refactoring is a sequence of small, behavior-preserving transformations validated by tests at every step - not a rewrite, and not an excuse to change what the code does.

## Core Principles

Internalize these before touching any code:

1. **Behavior is sacred.** Refactoring changes structure, never observable behavior. Same inputs, same outputs, same side effects. If behavior changes, it is not a refactoring - it is a rewrite or a bug.
2. **Tests are the safety net.** Every refactoring is validated by a green test suite. No tests means no net - establish a baseline first, and if coverage is thin around the target, add characterization tests before you touch anything.
3. **Small steps, always green.** Take the smallest transformation that stands on its own, then re-run tests. A sequence of verified small steps is safe; one giant leap is a gamble. Commit (or stash a checkpoint) between steps so you can always retreat to green.
4. **One refactoring at a time.** Do not mix an extract with a rename with a modernize in a single edit. Separate transformations are reviewable, attributable, and individually revertible.
5. **Separate refactoring from feature work.** Never refactor and add functionality in the same commit. Reviewers cannot distinguish a structural move from a behavioral change when they are tangled together.
6. **Refactor to remove a smell, not to chase aesthetics.** Each change should pay down a concrete code smell or unblock upcoming work. "Cleaner" is not a goal; "easier to change safely" is.

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow the coding conventions, architecture decisions, and patterns documented there.
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below).
- Identify the language, framework, and the available test/lint/type-check tooling so you know which safety commands apply.

### Step 1: Parse Arguments & Understand the Code
Parse `$ARGUMENTS`:
- First positional: target file or function name to refactor.
- `--type`: specific refactoring family - "extract" | "simplify" | "rename" | "dedup" | "modernize" | "decouple".
- `--scope`: how far to take it - "minimal" | "moderate" | "aggressive" (default: "moderate").
- `--dry-run`: show proposed changes without applying.

If no target specified, ask the user what to refactor.

**Understand the code:**
- Read the target file/function completely - understand intent before changing form.
- Map the dependency chain: what calls this code (`Grep` for the symbol) and what it calls.
- Identify all callers and consumers of the public API being touched.
- Locate related types, interfaces, and the test files that cover this code.

### Step 2: Establish the Safety Net
This step is non-negotiable. Refactoring without verification is just editing.

- **Run the existing tests** to confirm a green baseline:
  ```bash
  npm test          # or npx vitest run / npx jest / pytest / cargo test / go test ./...
  ```
  If tests fail before you start, stop and report - you cannot refactor on a red baseline.
- **Assess coverage around the target.** If the code you are about to change has little or no test coverage, write **characterization tests** first: tests that pin down the current behavior exactly as-is (including any quirks), so a regression is caught immediately. Run `/genskills:test-generator <file>` if helpful.
- If `requireTests` is true in config and no tests cover the target, abort and report.

### Step 3: Identify Code Smells and Opportunities
Scan the code for the smells that motivate refactoring, filtered by `--type` if specified.

**Template:** `templates/smell-checklist.md`
A scannable checklist of code smells (bloaters, OO abusers, change preventers, dispensables, couplers) with the refactoring each one points to.

Common smell-to-refactoring mappings:

**Extract** (`--type extract`):
- Long functions (>40 lines) doing multiple distinct things → Extract Function / Extract Method.
- Repeated inline logic → extract a named function.
- Complex conditional bodies or callback bodies that are hard to read inline → extract.
- A clump of fields/parameters that always travel together → Introduce Parameter Object / Extract Class.

**Simplify** (`--type simplify`):
- Deeply nested conditionals (>3 levels) → flatten with guard clauses / early returns.
- High cyclomatic complexity → decompose into smaller functions.
- Complex boolean expressions → Extract Variable with an intention-revealing name.
- Type-code switch statements that recur → Replace Conditional with Polymorphism.
- Unnecessary ternary nesting, redundant null checks where optional chaining suffices.

**Rename** (`--type rename`):
- Names that do not reveal intent; single-letter variables outside trivial loops.
- Misleading names (e.g., `data` for a specific user record).
- Inconsistent conventions within the file; booleans without is/has/should prefixes.

**Dedup** (`--type dedup`):
- Repeated patterns across files (3+ occurrences) → Pull Up / Extract shared function.
- Copy-pasted logic with minor variations → extract with parameters.
- Duplicate type definitions → consolidate into shared types.

**Modernize** (`--type modernize`):
- `var` → `const`/`let`; callbacks → async/await; `require()` → `import`.
- Lodash `_.map`/`_.filter` → native array methods; string concatenation → template literals.
- Class components → function components with hooks (React); `moment` → `dayjs`/`date-fns`.
- `arguments` → rest params; `new Promise((resolve) => ...)` wrapping an async call → just await.

**Decouple** (`--type decouple`):
- Circular dependencies; god objects/files → split responsibilities.
- Tight coupling to a concrete implementation → Extract Interface / introduce abstraction.
- Hard-coded configuration → extract to config/env.
- Feature Envy (a method using another object's data more than its own) → Move Function/Field.

For the full transformation catalog with mechanics and worked before/after examples, consult the catalog template below.

**Template:** `templates/refactoring-catalog.md`
A reference catalog of named refactorings (Extract/Inline Function, Rename, Move, Introduce Parameter Object, Replace Conditional with Polymorphism, Replace Magic Number, Decompose Conditional, etc.) with when-to-use, step-by-step mechanics, and before/after snippets.

### Step 4: Plan and Confirm
Before applying changes, report the plan. If `confirmBeforeApply` is true, wait for the user.
```
## Refactoring Plan

### Target: src/services/userService.ts

### Smells Identified
- createUser() is 78 lines (Long Function) and mixes validation, persistence, and notification
- Nested conditionals in updateUser() reach 4 levels deep (Complex Conditional)
- `data` is used for a user record in 12 places (Mysterious Name)

### Proposed Changes (one refactoring per step)
1. Extract `validateUserInput()` from `createUser()` (lines 45-82)
2. Extract `sendWelcomeEmail()` from `createUser()` (lines 95-120)
3. Decompose Conditional / add guard clauses in `updateUser()`
4. Rename `data` → `userRecord` (12 occurrences)

### Impact
- 4 files modified; public API unchanged; ~30 lines net reduction

Proceed? (y/n)
```

### Step 5: Apply Refactoring - Small Steps, Re-test Each
Apply transformations one at a time. After each discrete refactoring, re-run the relevant tests before moving to the next.

- Make changes incrementally - **one refactoring type per step**.
- Preserve exact behavior (no feature additions or removals).
- Keep the same public API unless explicitly asked to change it.
- Update all imports, references, and re-exports as you go.
- Do NOT add comments, docstrings, or type annotations to code you did not otherwise change.

**Execution order:**
1. Extract/create new functions or modules.
2. Update callers to use the new extractions.
3. Apply simplifications and modernizations.
4. Clean up imports and unused code.
5. Update re-exports if needed.

**After each step:** run the fast test subset (or the full suite if quick). Keep a stash checkpoint (`git stash` / commit) so any step can be reverted to green without losing prior progress.

### Step 6: Verify
After all changes:
1. **Run the full test suite** - everything that passed before MUST still pass:
   ```bash
   npm test    # or equivalent
   ```
2. **Type check** (typed languages):
   ```bash
   npx tsc --noEmit      # or mypy . / cargo check / go vet ./...
   ```
3. **Lint** to catch style regressions: `npx eslint <files>` / `ruff check .`.
4. **Show the diff:** `git diff --stat` and review for any unintended behavioral change.
5. **Confirm no behavior changes** - there should be none.

If tests fail after refactoring:
- Identify the failing test and the cause.
- Fix if it is an import/reference issue introduced by the move.
- **Revert if the failure indicates a behavior change** - that means the refactoring was not behavior-preserving.
- Re-verify after the fix.

### Step 7: Report
Produce a structured summary of what changed, the metrics moved, and verification results.

**Template:** `templates/refactor-report.md`
Structured refactoring report covering smells addressed, refactorings applied, before/after metrics, verification, and follow-up suggestions.

---

## Refactoring Catalog (Quick Reference)

The most-used named refactorings and the smell each targets. See `templates/refactoring-catalog.md` for full mechanics.

| Refactoring | Targets (Smell) | Essence |
|---|---|---|
| Extract Function / Method | Long Function, Duplicated Code | Move a fragment into its own intention-named function |
| Inline Function | Speculative/needless indirection | Replace a call with the body when the body is clearer |
| Extract Variable | Complex Expression | Name a sub-expression to reveal intent |
| Rename | Mysterious Name | Change an identifier to convey intent |
| Move Function / Field | Feature Envy, Inappropriate Intimacy | Relocate to the class/module that uses it most |
| Introduce Parameter Object | Long Parameter List, Data Clumps | Bundle related parameters into one object |
| Decompose Conditional | Complicated Conditional | Extract condition/branches into named functions |
| Replace Conditional with Polymorphism | Switch on type code | Dispatch via subtype/strategy instead of branching |
| Replace Magic Number with Constant | Mysterious literals | Name the literal |
| Replace Nested Conditional with Guard Clauses | Arrow code | Return early for special cases |
| Consolidate Duplicate Conditional Fragments | Duplicated Code | Hoist code common to all branches |
| Split Loop / Replace Loop with Pipeline | Loops doing too much | One concern per loop; or map/filter/reduce |
| Extract Class | Large Class / God Object | Split responsibilities across cohesive classes |

---

## Language-Specific Tooling

Use the ecosystem's safe, automated refactoring and verification tools - they are far less error-prone than hand edits.

**TypeScript / JavaScript:**
- Rename symbol and Extract function via the TypeScript language service (IDE/`tsserver`) for reference-safe renames.
- `npx tsc --noEmit` after every structural change - the type checker is your second safety net.
- `npx eslint --fix` for mechanical modernizations; `npx jscodeshift` / ts-morph for codebase-wide AST transforms.

**Python:**
- `rope` / `bowler` for AST-aware refactors; `ruff check --fix` and `ruff format` for mechanical cleanups.
- `mypy .` or `pyright` to verify types are preserved.
- `pytest -q` for the safety net; add characterization tests with `pytest` when coverage is thin.

**Go:**
- `gopls` rename and `gofmt`/`goimports` for formatting and import hygiene.
- `go vet ./...` and `go test ./...` (with `-race` if concurrency is involved) after each step.

**Rust:**
- `cargo check` and `cargo clippy` to catch issues fast; `cargo fmt` for formatting.
- `cargo test` as the safety net; rust-analyzer for rename/extract.

General rule: prefer a tool-assisted, reference-aware rename/extract over manual find-and-replace, which silently misses or over-matches.

---

## Anti-Patterns to Avoid

- **Refactoring without tests.** You cannot prove behavior is preserved. Add characterization tests first.
- **Big-bang refactor.** A massive multi-file rewrite in one step is unreviewable and unrevertible. Decompose.
- **Mixing refactoring with features or bug fixes.** Keep them in separate commits.
- **Scope creep.** Refactoring one function should not balloon into restructuring the whole module unless that was the agreed scope.
- **Changing public APIs silently.** If you must, flag it loudly and update all consumers.
- **Refactoring on a red baseline.** Fix or quarantine failing tests first; never start from broken.

---

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (do not create this file; read it if present):
- `maxFunctionLength`: number - threshold for "too long" (default: 40 lines).
- `preserveComments`: boolean - keep existing comments during restructuring (default: true).
- `scope`: "minimal" | "moderate" | "aggressive" - default refactoring scope (default: "moderate").
- `requireTests`: boolean - abort if no tests cover the target code (default: false).
- `confirmBeforeApply`: boolean - show the plan and wait for confirmation before editing (default: true).
- `runTestsEachStep`: boolean - re-run tests after every individual refactoring, not just at the end (default: true).
- `characterizationTests`: boolean - auto-add characterization tests when coverage around the target is missing (default: false).
