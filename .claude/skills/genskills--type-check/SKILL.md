---
name: genskills:type-check
description: >
  Run type checking and fix type errors in TypeScript, Python (mypy/pyright),
  or other typed languages. Triggers on: "type check", "fix types", "fix type errors",
  "tsc errors", "mypy errors".
user-invocable: true
argument-hint: "[file or directory] [--strict] [--install-types]"
allowed-tools: "Read, Edit, Grep, Glob, Bash(npx tsc*), Bash(npm run*), Bash(npm install*), Bash(yarn *), Bash(pnpm *), Bash(mypy*), Bash(pyright*), Bash(pip install*), Bash(flow*), Bash(srb tc*), Bash(bundle exec srb*), Bash(cargo check*), Bash(go vet*), Bash(npm test*)"
genskills-version: "1.5.0"
genskills-category: "code-quality"
genskills-depends: []
---

# Type Check

Run type checking and resolve type errors at their root - turning a red type
checker green by *strengthening* the code, never by silencing the tool. Types
are a proof system; a passing check should mean the proof holds, not that the
proof was deleted.

## Core Principles

Internalize these before changing a single annotation:

1. **Fix the type, do not cast it.** A cast (`as`, `cast()`, `!`) tells the
   compiler to stop checking. The error does not go away - it moves to runtime.
   Narrow, annotate, or restructure instead.
2. **No `any`, no `# type: ignore` escape hatches.** `any` is contagious - it
   poisons every value it touches. Prefer `unknown` and narrow. Escape hatches
   are last resorts, scoped to one line, with a comment justifying them.
3. **A type error is often a real bug.** The checker found a path where the data
   is not what you assumed. Investigate the logic before "fixing the types" -
   you may be papering over a null deref or a wrong API contract.
4. **Strictness is progress, not punishment.** Each flag you turn on
   (`strictNullChecks`, `noUncheckedIndexedAccess`, mypy `strict`) removes a
   class of runtime errors permanently. Adopt strictness incrementally and
   never regress it.
5. **Types document intent.** A precise signature is the cheapest, most honest
   documentation in the codebase - it cannot drift out of date. Prefer the
   narrowest type that is true (literal unions, branded types, generics) over
   the widest one that compiles.
6. **Validate at the boundary, trust within.** Type assertions are earned by
   runtime validation at I/O edges (API responses, env vars, JSON, form input).
   Inside that boundary, the types are real and need no defensive casting.

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow any type-checking conventions documented there
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below)
- Check `package.json` for custom type-check scripts (`type-check`, `typecheck`, `tsc`, `check`)

### Step 1: Parse Arguments & Detect Type System
Parse `$ARGUMENTS`:
- First positional: file or directory to check
- `--strict`: enforce strict type checking even if not configured
- `--install-types`: automatically install missing `@types/*` packages
- `--changed`: only check recently changed files

**Detect type system (in order):**

| Config | Type System | Command |
|---|---|---|
| Custom script in package.json | Use project script | `npm run type-check` / `npm run typecheck` |
| `tsconfig.json` | TypeScript | `npx tsc --noEmit` |
| `.flowconfig` | Flow | `npx flow check` |
| `mypy.ini` / `setup.cfg` / `[tool.mypy]` | mypy | `mypy .` |
| `pyrightconfig.json` or `[tool.pyright]` | pyright | `pyright` |
| `sorbet/config` (Ruby) | Sorbet | `bundle exec srb tc` |
| `Cargo.toml` | Rust | `cargo check` |
| `go.mod` | Go | `go vet ./...` |

Also check:
- Strict mode settings (`strict: true` in tsconfig, `strict = true` in mypy, `typeCheckingMode` in pyright, `# typed: strict` sigils in Sorbet)
- Path aliases (`paths` in tsconfig, `baseUrl`)
- Project references (`references` in tsconfig for monorepos)
- Multiple tsconfig files (tsconfig.json, tsconfig.build.json, tsconfig.node.json)

### Step 2: Run Type Checker
```bash
# Prefer project scripts
npm run type-check 2>&1        # or npm run typecheck

# Fallback to direct invocation
npx tsc --noEmit 2>&1          # TypeScript
npx flow check 2>&1            # Flow
mypy . 2>&1                    # Python mypy
pyright 2>&1                   # Python pyright
bundle exec srb tc 2>&1        # Ruby Sorbet
cargo check 2>&1              # Rust
go vet ./... 2>&1             # Go
```

If `$ARGUMENTS` specified a file/directory:
- TypeScript: `npx tsc --noEmit` checks the full project (cannot scope to a single file because of cross-file inference), but filter output to the target
- mypy/pyright: can target specific paths
- Rust/Go: can target specific packages

**Parse error output into a structured list:**
- File path
- Line number (and column when available)
- Error code (TS2345, TS2322, E0308, `arg-type`, etc.)
- Error message
- Group errors by code/category for systematic fixing

#### Tool specifics

**TypeScript (`tsc`):**
- `--noEmit` type-checks without producing JS - the standard CI invocation.
- `--strict` is the master switch for 8 flags: `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `noImplicitThis`, `alwaysStrict`, `useUnknownInCatchVariables`.
- Beyond `strict`, the high-value extras: `noUncheckedIndexedAccess` (array/record access yields `T | undefined`), `exactOptionalPropertyTypes`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noImplicitOverride`.
- `--incremental` / `tsc -b` (build mode) for monorepos with project references - far faster on large trees.
- `skipLibCheck: true` skips checking `.d.ts` in dependencies (speeds up, hides upstream stub bugs - acceptable trade-off).
- **Template:** `templates/tsconfig.strict.json`
  Annotated strict tsconfig baseline with each flag explained and an incremental-adoption path.

**Python mypy:**
- `mypy --strict` bundles `disallow_untyped_defs`, `disallow_any_generics`, `warn_return_any`, `no_implicit_reexport`, `strict_equality`, and more.
- `mypy --install-types` auto-installs missing stub packages (e.g. `types-requests`).
- Per-module overrides (`[mypy-legacy.*]`) let you ratchet a legacy codebase toward strict module by module without one impossible PR.
- `show_error_codes = True` so you can target ignores precisely (`# type: ignore[arg-type]`).
- **Template:** `templates/mypy.strict.ini`
  Strict mypy config with the full flag bundle, per-module override pattern, and the pyproject.toml / pyright equivalents.

**Python pyright:**
- `typeCheckingMode`: `off` | `basic` | `standard` | `strict`. Move up the ladder, do not jump straight to `strict` on legacy code.
- Faster and stricter on inference than mypy; the two disagree on edge cases - pick one as the source of truth for CI.
- `# pyright: ignore[reportGeneralTypeIssues]` for scoped suppression.

**Flow:**
- `flow check` (full) vs `flow` (uses the background server, incremental).
- `// $FlowFixMe[<code>]` is the scoped suppression; configure `[lints]` in `.flowconfig` to escalate categories to errors.

**Ruby Sorbet:**
- `bundle exec srb tc` type-checks; files opt in with a sigil comment: `# typed: false | true | strict | strong`.
- Raise files from `true` to `strict` incrementally; `strong` forbids all untyped (`T.untyped`) values.
- `srb rbi update` regenerates RBI stubs for gems.

**Rust / Go:** `cargo check` and `go vet ./...` surface type issues without a full build/run; treat their warnings as errors in CI.

### Step 3: Fix Type Errors
Fix errors in dependency order (upstream fixes often resolve downstream errors).

**Template:** `templates/type-error-fix-patterns.md`
Cookbook of common errors (TS2345, TS2322, TS2339, narrowing, generics, discriminated unions, Python `arg-type`/Optional/TypedDict) with the right fix vs. the tempting cast.

**Priority 1 - Module Resolution:**
- Fix import paths: wrong relative path, missing extension, path alias misconfiguration
- Install missing `@types/*` packages:
  ```bash
  npm install -D @types/node @types/react @types/express  # etc.
  ```
- For Python, install stubs: `pip install types-requests` or `mypy --install-types`
- Add a scoped `declare module` / mypy `ignore_missing_imports` override for genuinely untyped third-party modules (as a last resort - prefer real stubs)
- Fix tsconfig `paths` and `baseUrl` mismatches

**Priority 2 - Missing Types:**
- Add type annotations to function parameters and return types
- Import missing type definitions from libraries
- Create type definitions for untyped modules/data (as narrow as possible)
- Add generic type parameters where inferred types are too broad

**Priority 3 - Type Mismatches (TS2345, TS2322, TS2339):**
- Fix actual type errors in logic (wrong argument type, incompatible assignment)
- Decide which side is the source of truth - the value or the annotation - and fix that one; do not `as`-cast the mismatch away
- Add proper type guards for union types:
  ```typescript
  if (typeof value === 'string') { ... }
  if ('property' in obj) { ... }
  if (value instanceof Error) { ... }
  ```
- Use **discriminated unions** with a `kind`/`type` tag instead of type assertions - the checker then narrows each branch for free and an exhaustive `switch` catches new variants
- Use **user-defined type guards** (`function isCat(a): a is Cat`) for reusable narrowing
- Fix return type mismatches (function returns a different type than declared)

**Priority 4 - Null/Undefined Errors (TS2531/TS18047/TS18048):**
- Add null checks with early returns (guard clauses)
- Use optional chaining (`?.`) where appropriate
- Use nullish coalescing (`??`) for default values
- Avoid non-null assertions (`!`) - use type guards instead
- Handle `undefined` from `Array.find()`, `Map.get()`, optional properties, and (under `noUncheckedIndexedAccess`) any index access

**Priority 5 - Generics:**
- Replace `any[]` / `any` returns with generic type parameters that preserve the input→output relationship
- Fix generic type parameters and constraints (`<T extends ...>`)
- Add explicit generic arguments when inference fails (`foo<string>(...)`)
- Fix generic function calls with wrong type arguments

**Priority 6 - Strict Mode Issues:**
- Replace `any` with specific types or `unknown` (then narrow)
- Add explicit return types to functions
- Handle implicit `any` from untyped dependencies
- Fix `noImplicitReturns` violations (missing return in branches)
- Fix `strictNullChecks` and `noUncheckedIndexedAccess` violations

**Rules:**
- Never use `// @ts-ignore`, `// @ts-expect-error`, or `# type: ignore` unless the error is genuinely a false positive in a typed dependency. When unavoidable, prefer `@ts-expect-error` (it self-deletes when the error disappears) and `# type: ignore[specific-code]` over bare ignores.
- Prefer `unknown` over `any` when the type is truly unknown.
- Add type guards / narrowing instead of type assertions (`as`) where possible.
- Do NOT add type annotations to code you did not change (unless it is causing the error).
- If a type error reveals an actual bug, fix the bug - do not just fix the types.
- Earn assertions with runtime validation at I/O boundaries; trust types within them.

### Step 4: Adopt Strictness Gradually

When the user wants stronger guarantees (or `--strict` is passed) but the
codebase is large, do not flip every flag at once - that produces an
un-mergeable wall of errors. Instead:

1. Turn on `strict` (or mypy `strict` / pyright `standard`) and measure the error count.
2. If small, fix in one pass. If large, use per-scope ratcheting:
   - **TypeScript:** keep the base config loose, add a stricter `tsconfig.strict.json` that `include`s only already-clean directories; expand its glob as you clean more.
   - **mypy:** keep the global block at the target strictness and add `[mypy-legacy.*]` overrides that relax it for un-migrated modules; delete overrides as you migrate.
   - **pyright:** raise `typeCheckingMode` per-directory via separate `pyrightconfig.json` execution environments.
   - **Sorbet:** raise file sigils `# typed: true` → `strict` one file at a time.
3. Layer the extra TS flags (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) one at a time after `strict` is green - each surfaces a distinct error class.
4. Never regress a flag to make CI pass; gate the ratchet so it can only tighten.

### Step 5: Re-run and Verify
```bash
npx tsc --noEmit 2>&1    # Should report 0 errors
```

If new errors appeared from fixes:
- These are usually downstream effects - fix them too
- Iterate up to `maxIterations` times (default 3)
- If an error requires architectural changes, flag it for manual review

Also run the test suite to ensure type fixes did not change behavior:
```bash
npm test                  # Verify no behavior regressions
```
A narrowing fix that throws on a previously-tolerated value can change runtime
behavior - tests are the safety net.

### Step 6: Report
```
## Type Check Report

### Type System
- TypeScript v5.x with strict mode: enabled/disabled
- tsconfig: <path> (N files in scope)

### Errors Fixed
| Error Code | Description | Files | Fix Applied |
|---|---|---|---|
| TS2345 | Argument type mismatch | 3 | Added type guard |
| TS2339 | Property doesn't exist | 2 | Added interface property |
| TS7006 | Implicit any parameter | 5 | Added type annotations |

### Packages Installed
- @types/node - resolve Node.js API types
- @types/express - resolve Express types

### Remaining Errors (requires manual review)
- [file:line] TS2322 - complex generic constraint, needs architectural decision
- [file:line] TS2345 - API response type doesn't match runtime data (possible API contract issue)

### Strictness
- Current: strict=false, noUncheckedIndexedAccess=false
- Recommended next step: enable `strict` (estimated N new errors)

### Summary
| Metric | Count |
|---|---|
| Total errors found | N |
| Auto-fixed | N |
| Types installed | N packages |
| Remaining | N |

### Recommendations
- Enable `strict: true` in tsconfig for stronger guarantees (see templates/tsconfig.strict.json)
- Add `noUncheckedIndexedAccess` for safer array/object access
- Run `/genskills:lint-fix` to clean up formatting from type changes
- Consider `/genskills:code-review` to verify type fixes are semantically correct
- If a type error exposed a real bug, run `/genskills:debug` to trace it
```

---

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (do NOT create this file; read it if present):
- `preferScript`: boolean - prefer `npm run type-check` over direct `tsc` (default: true)
- `strictMode`: boolean - enforce strict type checking even if not configured (default: false)
- `autoInstallTypes`: boolean - automatically install missing @types packages (default: true)
- `maxIterations`: number - max fix-and-recheck cycles (default: 3)
- `fixStrategy`: "safe" | "aggressive" - safe avoids any casts, aggressive fixes more (default: "safe")
- `allowEscapeHatches`: boolean - permit scoped `@ts-expect-error` / `# type: ignore[code]` as a last resort (default: false)
- `gradualStrictness`: boolean - prefer per-module/per-directory ratcheting over flipping all flags at once (default: true)
