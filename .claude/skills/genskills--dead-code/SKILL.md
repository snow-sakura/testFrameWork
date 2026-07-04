---
name: genskills:dead-code
description: >
  Find and remove dead code - unused exports, unreachable branches, unused variables, orphan files.
  Triggers on: "dead code", "unused code", "find unused", "remove dead code",
  "orphan files", "unused exports".
user-invocable: true
argument-hint: "[scope] - e.g., 'src/' or 'full' or 'exports-only'"
allowed-tools: "Read, Edit, Grep, Glob, Bash(npx ts-prune*), Bash(npx knip*), Bash(npx unimported*), Bash(npx depcheck*), Bash(npx eslint*), Bash(npm *), Bash(pnpm *), Bash(yarn *), Bash(vulture *), Bash(python *), Bash(deadcode *), Bash(go *), Bash(git log*), Bash(git rm*)"
genskills-version: "1.5.0"
genskills-category: "code-quality"
genskills-depends: []
---

# Dead Code

A disciplined playbook for finding and **safely** removing dead code - unused exports, unreachable branches, unused variables, orphan files, stale dependencies, and abandoned feature flags. Deleting code is one of the highest-value, lowest-risk improvements you can make to a codebase *if* you prove the code is truly dead first. This skill is built around that proof.

## Core Principles

Internalize these before deleting a single line:

1. **Prove it's dead before you delete it.** "I can't find a reference" is a hypothesis, not a proof. Confirm with at least two independent signals (e.g., a tool report *and* a manual `Grep`, or zero coverage *and* no string-based references) before removal.
2. **Dynamic and reflective usage is invisible to static analysis.** Code reached via `import()`, `require(variable)`, reflection, decorators, DI containers, string-keyed registries, or framework conventions will look unused but isn't. Always check for these before trusting a "0 references" result.
3. **A public API contract is not dead code.** Anything exported from a published package, exposed over a network boundary, or consumed by code you cannot see is load-bearing regardless of internal reference count. Treat package entry points and SDK surfaces as live.
4. **Delete in small, reviewable, reversible steps.** One category or one module per commit. Large "remove all dead code" diffs hide mistakes and are impossible to bisect. Every removal must be revertible in isolation.
5. **Tests and tree-shaking are your evidence, not just your safety net.** A green test suite after removal is corroborating evidence that the code was dead. A bundler that tree-shakes the symbol away proves the production build never needed it. Use both as confirmation signals.
6. **When in doubt, deprecate - don't delete.** If confidence is low and the cost of a wrong deletion is high (public API, rarely-exercised error path), mark it deprecated and remove it in a later cycle once telemetry or a full release confirms it's unused.

---

## Process

### Step 0: Load Context

- Check `CLAUDE.md` at the project root for documented dead-code exceptions, keep-alive patterns, public API boundaries, or generated-code directories that must not be touched.
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see [Configuration](#configuration)).
- Identify the ecosystem and entry points: `package.json` (`main`, `module`, `exports`, `bin`, `scripts`), framework convention directories (`pages/`, `app/`, `middleware.ts`), `pyproject.toml`/`setup.py` entry points, Go `main` packages.
- Note the bundler (Vite, webpack, esbuild, Rollup) - tree-shaking output is a key evidence source later.

### Step 1: Parse Arguments

Parse `$ARGUMENTS`:
- `$0` = scope: a directory path (`src/`), `full` (entire project), or an analysis type.
- `--dry-run` - report only, remove nothing. **This is the default.**
- `--fix` - actually remove the dead code.
- `--aggressive` - include low-confidence findings (dynamic-import candidates, reflection-reachable symbols). Never combine with `--fix` without explicit review.

Analysis types: `exports-only`, `files-only`, `variables-only`, `deps-only`, `flags-only`, `full`.

### Step 2: Prefer Established Tooling

Static dead-code detection is a solved problem in most ecosystems. Run the right tool, parse its output, and treat it as **signal one** of the required two-signal proof.

#### JavaScript / TypeScript

| Tool | Finds | Invocation |
|---|---|---|
| **knip** | Unused files, exports, types, dependencies, devDependencies, duplicate exports - the most comprehensive | `npx knip` |
| **ts-prune** | Unused TypeScript `export`s | `npx ts-prune` (note: superseded by knip for new setups) |
| **depcheck** | Unused & missing dependencies in `package.json` | `npx depcheck` |
| **unimported** | Files and dependencies never imported | `npx unimported` |
| **eslint** | Unused vars/imports, unreachable code (`no-unused-vars`, `no-unreachable`, `@typescript-eslint/no-unused-vars`, `eslint-plugin-unused-imports`) | `npx eslint . --rule '{"no-unreachable":"error"}'` |

knip is the recommended default. A starter config is provided:

**Template:** `templates/knip.json`
Minimal knip configuration with entry points, project globs, and an `ignore`/`ignoreDependencies` section for known false positives.

#### Python

- **Vulture** - finds unused code (functions, classes, variables, imports, unreachable code) with a confidence percentage:
  `vulture src/ --min-confidence 80`
- **flake8** / **ruff** - `F401` (unused import), `F841` (unused variable). `ruff check --select F401,F841 .`
- **coverage.py** - run the test suite under coverage; lines never executed are candidates: `coverage run -m pytest && coverage report --show-missing`

#### Go

- **deadcode** (official `golang.org/x/tools`) - reachability-based unused-function finder: `deadcode ./...`
- **staticcheck** - `U1000` flags unused unexported code: `staticcheck ./...`
- `go vet ./...` - catches unreachable code.

#### Coverage-Based Detection (any language)

Static tools miss code that is *referenced* but never *reached*. Combine with coverage:
- Run the full test suite (and, ideally, replay a sample of production traffic) under a coverage tool.
- Functions/branches with **0% coverage across all suites** are strong dead-code candidates - but only if test coverage is otherwise high. Low overall coverage makes this signal unreliable.
- Production coverage (e.g., from a profiler or instrumentation over a representative window) is the gold standard for "is this ever actually run."

If no tooling is available or installable, fall back to manual analysis (Step 3).

### Step 3: Manual Analysis & Categories

Dead code comes in distinct categories, each with its own detection method and risk profile.

**3a. Orphan files** - source files no other file imports:
- Build the import graph across all source files.
- Exclude entry points: `index.*`, `main.*`, `pages/**`, `app/**`, `middleware.*`, test files, config files, and anything in `package.json` `exports`/`bin`.
- Flag files with zero importers. Cross-check with `git log -1 --format=%cr -- <file>` - an old last-modified date raises confidence.

**3b. Unused exports** - exported symbols nobody imports:
- For each export, `Grep` for import sites across the repo (including barrel/`index` re-exports and aliased imports).
- Account for dynamic imports: `import()`, `require()`, and string-keyed lookups.
- **Skip if the symbol is part of the published API** (reachable from `package.json` `main`/`module`/`exports`).

**3c. Unreachable code** - statements that can never execute:
- Code after `return`/`throw`/`break`/`continue` in the same block.
- Branches with constant-false conditions (`if (false)`, `if (0)`), `while (false)`.
- `case` arms after an exhaustive `default` that returns, unreachable `catch` for never-thrown types.

**3d. Unused variables & functions** (within-file):
- Locals assigned but never read; parameters never used (distinguish from interface-required params).
- Private/unexported functions and classes defined but never called.
- Empty `catch` blocks and tautological conditions.

**3e. Unused dependencies** - packages installed but never imported:
- Cross-reference `package.json` deps against actual import/require sites.
- **Beware implicit usage**: PostCSS/Babel plugins, ESLint configs, type-only `@types/*` packages, packages invoked only via `package.json` `scripts`, peer deps, and runtime-string `require`. depcheck/knip handle many of these but verify before uninstalling.

**3f. Dead feature flags** - flags permanently on/off:
- Flags whose value is now hardcoded or whose rollout is 100%/0% everywhere.
- Find the flag's references, determine the resolved value, and collapse the branch (delete the dead arm and the flag check). This often unlocks further dead code in the eliminated branch.

**3g. Commented-out code** - code preserved as comments:
- Blocks of commented-out logic are dead by definition; git is the real history. Flag for removal (low risk, high clarity gain) unless the comment is explanatory rather than archival.

### Step 4: Classify by Confidence

Assign every finding a confidence level. **Removal requires two independent signals** for High confidence.

| Confidence | Meaning | Action |
|---|---|---|
| **High** | No references anywhere; confirmed by tool **and** manual grep; not a public-API surface; tests cover the surrounding area | Safe to remove in `--fix` |
| **Medium** | Probably dead - only referenced by other dead code, or tool-flagged but not independently confirmed | Remove only alongside its dead parent, with review |
| **Low** | Possibly dead - reachable dynamically, reflectively, or via framework convention; or in low-coverage area | Report for human review; never auto-remove |

**False-positive risks - downgrade or skip these even when they look dead:**
- **Dynamic imports / lazy loading**: `import(\`./plugins/${name}\`)`, `require(variablePath)`, webpack `require.context`.
- **Reflection & metaprogramming**: `getattr`/`setattr` in Python, `Reflect`/`Proxy` in JS, struct-tag-driven behavior in Go, anything keyed by a runtime string.
- **Dependency injection & decorators**: classes wired by a DI container or referenced only in a decorator/annotation; NestJS providers, Spring beans, Angular services.
- **Framework conventions**: `middleware.ts`, `layout.tsx`, `loading.tsx`, route files, `conftest.py`, migration files - loaded by convention, never imported.
- **Public API**: anything exported from a published package or exposed over RPC/HTTP/CLI.
- **Tests, fixtures, mocks, and storybook stories**: referenced by runners, not imports.
- **Event handlers & registrations**: callbacks registered by name or wired through an event bus.

### Step 5: Report (dry-run) or Remove (`--fix`)

**Dry-run report** - use the structured template:

**Template:** `templates/dead-code-report.md`
Structured findings report: summary metrics, findings grouped by confidence and category, false-positive notes, and the removal command.

**Fix mode** - work the [removal checklist](#step-6-verify) for *each* category as its own commit:

**Template:** `templates/removal-checklist.md`
Step-by-step safe-removal checklist (verify proof → remove one category → type-check → test → tree-shake check → commit), with a rollback procedure.

Removal mechanics:
- Orphan files: `git rm <file>` (keeps history; easy revert).
- Unused exports: drop the `export` keyword if used internally, else delete the symbol.
- Unused deps: `npm uninstall <pkg>` (or `pnpm remove`/`yarn remove`).
- Dead flags: delete the dead branch and the flag check together.
- Empty barrel files after cleanup: remove them too.

### Step 6: Verify

After each category's removal, before committing:
1. **Type-check**: `npx tsc --noEmit` (or `mypy`, `go build ./...`) - the fastest signal that a removal broke a reference.
2. **Lint**: confirms no newly-unreachable or unused code remains.
3. **Test**: run the suite. A green suite after removal is corroborating evidence the code was dead.
4. **Tree-shake / build check**: run the production build. If the bundle still builds and the symbol is gone from output, production never needed it.
5. **If anything breaks**: revert *that category's* removal only (cheap because each is its own commit), reclassify the finding to Low, and report it as a false positive. Do not weaken the proof bar to force a removal through.

---

## Configuration

This skill reads optional preferences from `${CLAUDE_SKILL_DIR}/_config.json` if present. **Do not create this file** - document and respect it only when the user provides it.

| Key | Type | Default | Meaning |
|---|---|---|---|
| `excludePaths` | string[] | `[]` | Paths excluded from analysis (e.g., `["generated/", "vendor/"]`) |
| `excludePatterns` | string[] | `[]` | File globs to skip (e.g., `["*.stories.tsx", "*.d.ts"]`) |
| `minConfidence` | `"high" \| "medium" \| "low"` | `"high"` | Minimum confidence to report/act on |
| `autoFix` | boolean | `false` | Remove High-confidence dead code automatically without prompting |
| `publicApiEntry` | string[] | derived from `package.json` | Entry points whose exports are never treated as dead |
| `keepFlags` | string[] | `[]` | Feature-flag names to leave untouched |
| `coverageReport` | string | `null` | Path to a coverage report to use as a reachability signal |

Example `_config.json`:
```json
{
  "excludePaths": ["src/generated/", "src/legacy/"],
  "excludePatterns": ["*.stories.tsx", "*.d.ts"],
  "minConfidence": "high",
  "autoFix": false,
  "publicApiEntry": ["src/index.ts"],
  "keepFlags": ["killswitch_checkout"]
}
```
