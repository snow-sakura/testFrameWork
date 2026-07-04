---
name: genskills:git-hooks
description: >
  Set up and manage git hooks for automated code quality - husky, lefthook,
  pre-commit framework, lint-staged, commitlint, secret scanning. Triggers on:
  "git hooks", "husky", "lefthook", "pre-commit", "lint-staged", "commit-msg",
  "pre-push hook", "commitlint", "secret scanning hook".
user-invocable: true
argument-hint: "[action] [hook] - e.g. 'setup', 'add pre-push', 'remove commit-msg', 'list', 'fix', 'migrate to lefthook'"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(npm *), Bash(npx *), Bash(pnpm *), Bash(yarn *), Bash(bun *), Bash(git *), Bash(chmod *), Bash(pre-commit *), Bash(lefthook *), Bash(pipx *), Bash(gitleaks *)"
genskills-version: "1.5.0"
genskills-category: "workflow"
genskills-depends: []
---

# Git Hooks

A pragmatic playbook for installing, tuning, and maintaining git hooks that enforce code quality without getting in the way - across husky, lefthook, the pre-commit framework, simple-git-hooks, and native `.git/hooks`.

## Core Principles

Internalize these before writing a single hook:

1. **Pre-commit must be fast.** A pre-commit hook runs on every commit, dozens of times a day. Budget it at under ~5 seconds. Operate on **staged files only** (lint-staged / `{staged_files}`), never the whole tree. Slow hooks train developers to reach for `--no-verify`.
2. **Right check, right stage.** Cheap, file-local checks (lint, format, secret scan) go in **pre-commit**. Expensive, whole-project checks (type-check, full test suite, build) go in **pre-push** where they run once per push, not once per commit.
3. **Fail loud, fail clear.** A hook that fails must exit non-zero with a message that says *what* failed and *how to fix or bypass it*. Silent or cryptic failures erode trust in the whole hook layer.
4. **Hooks are local, not a security boundary.** Anyone can run `git commit --no-verify` or skip hooks entirely. Hooks are a developer convenience and a fast feedback loop - the **authoritative gate is CI**. Mirror every important hook check in the pipeline (see `/genskills:ci-fix`).
5. **Respect the escape hatch.** `--no-verify` exists for emergencies (hotfixes, reverting a bad hook, WIP commits). Document it, never try to defeat it, and make it obvious in failure output. A hook you cannot bypass is a hook people will rip out.
6. **One manager, committed to the repo.** Pick a single hook manager and commit its config so every clone gets identical hooks. Mixing managers, or relying on hand-edited `.git/hooks` that never leave a machine, guarantees drift.

---

## Process

### Step 0: Load Context

- Read `CLAUDE.md` at the project root for existing hook conventions, the chosen manager, or commit-message rules
- Read `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see [Configuration](#configuration))
- Identify the primary language(s) and tooling so checks match reality - linter, formatter, type-checker, test runner

### Step 1: Parse Arguments

Parse `$ARGUMENTS`:

- `setup` - full setup: install the chosen manager + lint-staged + commitlint, wire up pre-commit / commit-msg / pre-push
- `add <hook>` - add a single hook (`pre-commit`, `commit-msg`, `pre-push`, `post-merge`, `post-checkout`)
- `remove <hook>` - remove a specific hook, leaving the rest intact
- `list` - show currently installed hooks and which manager owns them
- `fix` - repair a broken setup (missing install, non-executable hook, stale `core.hooksPath`)
- `migrate to <manager>` - move from one manager to another (e.g. native -> husky, husky -> lefthook)

If no argument: detect state (Step 2) and propose the smallest sensible setup.

### Step 2: Detect Current State

Inventory what already exists before changing anything:

- **Manager in use:**
  - `.husky/` directory -> husky
  - `lefthook.yml` / `.lefthook.yml` / `lefthook` key in package.json -> lefthook
  - `.pre-commit-config.yaml` -> pre-commit framework
  - `simple-git-hooks` key in package.json -> simple-git-hooks
  - Scripts directly in `.git/hooks/` (no manager) -> native hooks
- **`git config core.hooksPath`** - tells you where git is actually looking (husky v9 sets this; native uses default `.git/hooks`)
- **lint-staged** config: `lint-staged` key in package.json, `.lintstagedrc*`, or `lint-staged.config.*`
- **commitlint** config: `.commitlintrc*`, `commitlint.config.*`
- **Secret scanning**: `gitleaks` / `trufflehog` / `detect-secrets` referenced anywhere
- **Package manager**: presence of `package-lock.json` (npm), `pnpm-lock.yaml` (pnpm), `yarn.lock` (yarn), `bun.lockb` (bun)
- **Available scripts**: read `package.json` scripts for `lint`, `format`, `typecheck`, `test`

### Step 3: Choose a Hook Manager

If none is installed, pick based on the project. Defaults to husky for JS/TS repos unless `_config.json` `manager` says otherwise.

| Manager | Best for | Strengths | Trade-offs |
|---|---|---|---|
| **husky** | JS/TS repos | Ubiquitous, tiny, hooks are plain shell scripts in `.husky/` | Node-centric; no built-in parallelism or file filtering (pair with lint-staged) |
| **lefthook** | Polyglot / monorepo / speed | Single Go binary, parallel execution, native `{staged_files}` globbing, one YAML | Extra binary; YAML mental model |
| **pre-commit framework** | Python / polyglot | Huge hook ecosystem, hermetic pinned tool versions, `--all-files` audits | Requires Python; manages its own tool envs |
| **simple-git-hooks** | Minimalist JS repos | Zero-dependency, one JSON/JS map of hook -> command | No staged-file filtering or parallelism |
| **native `.git/hooks`** | Tiny repos / no deps allowed | Nothing to install | Not committed by default; easy drift across clones |

> **Migration note:** to switch managers, first remove the old one's wiring (delete `.husky/`, unset `core.hooksPath`, or clear `.git/hooks/*`), then install the new manager. Never leave two managers fighting over `core.hooksPath`.

### Step 4: Install and Configure the Manager

#### Option A - Husky (default for JS/TS)

```bash
npm install -D husky
npx husky init          # creates .husky/, sets core.hooksPath, adds a "prepare" script
```

The `prepare` script (`"prepare": "husky"`) ensures hooks reinstall automatically after `npm install` on every clone.

**Template:** `templates/husky-pre-commit.sh`
Ready-to-use `.husky/pre-commit` that runs lint-staged and has an optional gitleaks secret-scan block.

Copy it to `.husky/pre-commit` and make it executable:

```bash
cp "${CLAUDE_SKILL_DIR}/templates/husky-pre-commit.sh" .husky/pre-commit
chmod +x .husky/pre-commit
```

#### Option B - Lefthook (fast, parallel, polyglot)

```bash
npm install -D lefthook && npx lefthook install
# or: brew install lefthook && lefthook install
```

**Template:** `templates/lefthook.yml`
Complete `lefthook.yml` with parallel pre-commit linting, commit-msg validation, pre-push gates, and a post-merge dependency rehydrate.

#### Option C - pre-commit framework (Python / polyglot)

```bash
pipx install pre-commit            # or: pip install pre-commit
pre-commit install --install-hooks
pre-commit install --hook-type commit-msg --hook-type pre-push
```

**Template:** `templates/.pre-commit-config.yaml`
Pinned `.pre-commit-config.yaml` with hygiene hooks, gitleaks, Ruff, Prettier, and conventional-commit validation.

#### Option D - simple-git-hooks (minimal JS)

```bash
npm install -D simple-git-hooks
```

Add to `package.json`, then run `npx simple-git-hooks` to install:

```json
{
  "simple-git-hooks": {
    "pre-commit": "npx lint-staged",
    "commit-msg": "npx --no -- commitlint --edit $1"
  }
}
```

#### Option E - Native `.git/hooks`

Use only when adding dependencies is forbidden. Because `.git/hooks` is not tracked, commit the scripts elsewhere (e.g. `scripts/git-hooks/`) and point git at them so clones share them:

```bash
git config core.hooksPath scripts/git-hooks
chmod +x scripts/git-hooks/*
```

### Step 5: Configure lint-staged

lint-staged runs commands against **staged files only** - the cornerstone of a fast pre-commit. Install it and add a config tailored to the detected tooling.

```bash
npm install -D lint-staged
```

**Template:** `templates/lint-staged.config.js`
A `lint-staged.config.js` covering JS/TS (eslint + prettier), data/docs/styles (prettier), Python (Ruff), plus a whole-project `tsc --noEmit` example.

Key rules when tailoring it:

- Only include globs for tools the project actually has (don't add a `*.py` Ruff rule to a pure JS repo).
- Linters/formatters that mutate files (`eslint --fix`, `prettier --write`) are auto re-staged by lint-staged - good.
- **Type-checking is project-wide, not per-file.** Use the function form `() => 'tsc --noEmit'` so it ignores the staged-file arguments. Better still, move `tsc` to **pre-push** to keep pre-commit fast.
- Use `--max-warnings=0` on eslint if you want warnings to block commits.

This pairs naturally with `/genskills:lint-fix` (fixing existing lint debt) and `/genskills:type-check` (resolving type errors before they block a push).

### Step 6: Configure commitlint (commit-msg)

Only if the project wants Conventional Commits (check `_config.json` `useCommitlint`, default true).

```bash
npm install -D @commitlint/cli @commitlint/config-conventional
```

**Template:** `templates/commitlint.config.js`
A `commitlint.config.js` extending `config-conventional` with an explicit `type-enum`, subject-case, and header-length rules.

Wire it to the commit-msg hook (`$1` is the path to the commit-message file):

- husky `.husky/commit-msg`: `npx --no -- commitlint --edit $1`
- lefthook: see the `commit-msg` block in the template
- pre-commit framework: the `conventional-pre-commit` repo with `stages: [commit-msg]`

This is the enforcement counterpart to `/genskills:git-commit`, which *generates* conventional commit messages. Keep the `commitTypes` here in sync with that skill.

### Step 7: Add Secret Scanning

Blocking credentials before they enter history is one of the highest-value pre-commit checks. Prefer a tool that scans **staged content** so it runs fast and catches secrets pre-disk.

- **gitleaks** (recommended): `gitleaks protect --staged --redact --no-banner`. Add a `.gitleaks.toml` to allowlist false positives. Install via `brew install gitleaks` or the binary release.
- **detect-secrets** (Yelp): maintains a `.secrets.baseline`; good fit for the pre-commit framework.
- **trufflehog**: deeper entropy/verification scanning; heavier - consider it in CI rather than pre-commit.

A pre-commit secret scan is a fast tripwire, **not** a guarantee. Always run a deeper scan in CI and keep `/genskills:security-audit` in the loop for periodic full-history sweeps. If a secret has already been committed, rotating the credential is mandatory - history rewriting alone is not enough.

### Step 8: Configure pre-push and Other Hooks

**pre-push** - the slower, comprehensive gate. Runs once per push, so it can afford the expensive checks:

```bash
npm run typecheck
npm test
```

Only include checks whose scripts exist. If tests are slow, scope pre-push to a fast subset (e.g. affected/changed tests) and leave the full matrix to CI.

**post-merge** - rehydrate after pulling changes. Reinstall dependencies when a lockfile changed so teammates' `npm install` happens automatically:

```bash
# Run only if a dependency manifest changed in the merge
changed=$(git diff-tree -r --name-only --no-commit-id HEAD@{1} HEAD)
echo "$changed" | grep -E 'package-lock.json|pnpm-lock.yaml|yarn.lock' && npm install
```

**post-checkout** - similar pattern when switching branches changes lockfiles or generated files.

Other useful hooks: `prepare-commit-msg` (inject ticket IDs from branch names), `pre-rebase` (guard protected branches). Keep `post-*` hooks non-blocking - they should never fail a git operation that already succeeded.

### Step 9: Performance Tuning

When a pre-commit feels slow, attack it in this order:

1. **Scope to staged files.** Confirm every command receives `{staged_files}` / lint-staged paths, never the whole tree.
2. **Parallelize.** lefthook runs commands in parallel by default; for husky, run independent commands with `&` and `wait`, or switch to lefthook.
3. **Move heavy checks to pre-push.** Type-check, full test suite, and build do not belong in pre-commit.
4. **Cache.** Use `eslint --cache`, `prettier --cache`, and the framework's tool caching so unchanged files are skipped.
5. **Skip when irrelevant.** A pre-commit doing nothing on a docs-only commit should exit immediately - file globs handle this for free.

Target: pre-commit < ~5s, pre-push < ~60s (or scoped). If you blow the budget, developers will bypass - measure before and after.

### Step 10: Verify

- Stage a representative change and run a real `git commit` - confirm hooks fire and pass
- Deliberately introduce a lint error and confirm the commit is **blocked** with a clear message
- Test the bypass: `git commit --no-verify` should succeed, proving the escape hatch works
- Confirm hooks are executable on Unix (`ls -l .husky/`); on Windows ensure line endings are LF, not CRLF (`.gitattributes`: `*.sh text eol=lf`)
- For the pre-commit framework, run `pre-commit run --all-files` once to baseline the whole repo

### Step 11: Report

```
## Git Hooks Configured

### Manager
- <husky | lefthook | pre-commit | simple-git-hooks | native>

### Hooks Installed
- pre-commit  - lint-staged (ESLint + Prettier on staged files) [+ gitleaks]
- commit-msg  - commitlint (Conventional Commits)
- pre-push    - typecheck + tests
- post-merge  - reinstall deps when lockfile changes

### Dependencies Added
- husky / lefthook / pre-commit (dev)
- lint-staged (dev)
- @commitlint/cli, @commitlint/config-conventional (dev)

### Conventional Commit Format
<type>(<scope>): <description>
Types: feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert

### Notes
- Hooks run automatically on commit/push and are committed to the repo
- Emergency bypass: git commit --no-verify  (or git push --no-verify)
- CI mirrors these checks - hooks are fast feedback, CI is the gate
- Add more hooks: /genskills:git-hooks add <hook-name>
```

---

## Troubleshooting

- **Hooks don't run at all.** Check `git config core.hooksPath` points where the manager expects. After `npm install`, husky's `prepare` script must have run; rerun `npx husky` or the manager's `install` command.
- **"hook not executable" / permission denied.** `chmod +x` the hook file. On Windows, ensure LF line endings via `.gitattributes`.
- **Hook works locally, fails in CI or for teammates.** The config or the `prepare` script isn't committed, or a tool isn't in `devDependencies`. Hooks must be reproducible from a clean clone.
- **lint-staged reformats unrelated files.** A glob is too broad or a command isn't scoped to passed paths. Tighten globs; avoid commands that ignore their file arguments.
- **Everyone uses `--no-verify`.** The hooks are too slow or too noisy. Revisit Step 9 and trim false-positive lint rules rather than fighting the bypass.

---

## Configuration

Read `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (do not create this file; treat missing keys as defaults):

- `manager`: `"husky"` | `"lefthook"` | `"pre-commit"` | `"simple-git-hooks"` | `"native"` - preferred hook manager (default: `"husky"`)
- `useCommitlint`: boolean - install and wire commitlint via commit-msg (default: `true`)
- `usePrePush`: boolean - install a pre-push hook with typecheck/tests (default: `true`)
- `secretScanning`: boolean - add a secret-scan step to pre-commit (default: `false`)
- `secretScanner`: `"gitleaks"` | `"detect-secrets"` | `"trufflehog"` - which scanner to wire up (default: `"gitleaks"`)
- `lintStagedConfig`: object - custom lint-staged map to write verbatim instead of the auto-detected one (default: auto-detect from project tooling)
- `commitTypes`: string[] - allowed Conventional Commit types, mirrored into commitlint's `type-enum` (default: `["feat","fix","docs","style","refactor","perf","test","build","ci","chore","revert"]`)
- `prePushTests`: boolean - run the test suite in pre-push (default: `true`); set false for slow suites and rely on CI
- `parallel`: boolean - run pre-commit commands in parallel where the manager supports it (default: `true`)

---

## Related Skills

- `/genskills:git-commit` - generate Conventional Commit messages that satisfy the commit-msg hook
- `/genskills:lint-fix` - clear existing lint debt before turning on a blocking pre-commit
- `/genskills:type-check` - resolve type errors before they block pre-push
- `/genskills:ci-fix` - mirror hook checks in CI, the authoritative gate
- `/genskills:security-audit` - deeper, periodic secret and vulnerability sweeps beyond the pre-commit tripwire
