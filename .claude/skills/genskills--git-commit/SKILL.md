---
name: genskills:git-commit
description: >
  Create well-structured git commits with conventional commit format,
  smart staging, and AI-generated messages. Triggers on: "commit",
  "save changes", "git commit", "stage and commit", "make a commit",
  "split commits", "amend commit".
user-invocable: true
argument-hint: "[optional commit message or scope hint]"
allowed-tools: "Read, Grep, Glob, Bash(git *)"
genskills-version: "1.5.0"
genskills-category: "workflow"
genskills-depends: []
---

# Git Commit

A senior engineer's playbook for crafting commits that are atomic, well-described, and safe to push - from a one-line fix to a multi-commit feature split.

## Core Principles

Internalize these before staging a single line:

1. **A commit is a unit of meaning, not a unit of time.** Each commit should represent one logical change that can be understood, reviewed, and reverted in isolation. "Save my work" is not a reason to commit ten unrelated edits together.
2. **The diff says what; the message says why.** The reader can already see the code change. Your job is to explain the intent, the trade-off, and the context that the diff cannot convey.
3. **Match the house style, do not impose your own.** Read the last 20 commits before writing one. A repo that uses `feat(api):` and one that uses `Fix login bug` deserve consistency, not your personal preference.
4. **Never stage blindly.** `git add -A` and `git add .` are how secrets, build artifacts, and debug `console.log`s leak into history. Stage explicit paths and read what you are committing.
5. **Hooks are guardrails, not obstacles.** `--no-verify` defeats the purpose of pre-commit checks. If a hook fails, fix the cause - the hook caught a real problem.
6. **History is append-only once shared.** Amend and rebase freely on local-only commits; never rewrite a commit that has been pushed to a shared branch.

---

## Process

### Step 0: Load Project Context

- Check for `CLAUDE.md` at the project root - follow any commit conventions, scope vocabulary, or DCO/sign-off requirements documented there
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below)
- Inspect the existing style: `git log --oneline -20` and `git log -5 --format='%B'` for full message bodies
- Detect convention signals:
  - `.gitmessage` template (`git config commit.template`) - honor its structure
  - `commitlint.config.js` / `.commitlintrc*` - the repo enforces conventional commits; types and scopes may be restricted
  - `.husky/` or `.pre-commit-config.yaml` - hooks will run; anticipate what they check (lint, format, tests, message format)
  - `CONTRIBUTING.md` - often documents commit and sign-off rules

### Step 1: Analyze Changes

- Run `git status` to see all changed and untracked files (never use `-uall`; the default already shows untracked files)
- Run `git diff` (unstaged) and `git diff --cached` (staged) to see exactly what would be committed
- For a fast overview of churn: `git diff --stat` and `git diff --cached --stat`
- If nothing is staged AND nothing is changed, inform the user there is nothing to commit and stop
- Read the changed files to understand what the changes actually do - the diff alone often lacks context (e.g. why a guard clause was added)
- Note anything suspicious before going further:
  - Debug leftovers: `console.log`, `print(`, `debugger`, `TODO`, `FIXME`, commented-out blocks
  - Large generated files, lockfiles, or vendored directories mixed with hand edits
  - Files that should be gitignored (see secret scan below)

### Step 2: Secret and Hygiene Scan

Before staging anything, screen for content that must never enter history.

**Template:** `templates/secret-patterns.txt`
A grep-ready list of high-signal secret patterns (API keys, tokens, private keys, `.env` files) to screen staged content against before committing.

- Refuse to stage files matching secret patterns: `.env`, `.env.*`, `*.pem`, `*.key`, `id_rsa`, `credentials.json`, `*.p12`, service-account JSON
- Grep the diff for inline secrets: AWS keys (`AKIA[0-9A-Z]{16}`), generic high-entropy tokens, `-----BEGIN ... PRIVATE KEY-----`, `password =`, `secret =`, bearer tokens
- If a secret is found, **do not commit**. Warn the user, suggest adding the path to `.gitignore`, and recommend a secret manager. If a secret was already committed in a prior commit, warn that history rewriting plus credential rotation is required.
- Flag files that look like they belong in `.gitignore` (build output `dist/`, `node_modules/`, `__pycache__/`, `.DS_Store`, IDE folders) and suggest ignoring rather than committing them

### Step 3: Smart Staging

If files are already staged, respect the user's selection (but still scan it). If nothing is staged:

- Group related changes into one logical commit per concern
- If changes span multiple concerns (e.g. a bug fix plus an unrelated refactor), **suggest splitting** into separate commits and propose the grouping
- Stage explicit paths: `git add path/to/file path/to/other`
- **Never** use `git add -A` or `git add .` - always name files
- For splitting a single file's changes across commits, use hunk-level staging: `git add -p <file>` (stage selective hunks interactively)
- To unstage something added by mistake: `git restore --staged <file>` (or `git reset HEAD <file>` on older git)

**Template:** `templates/commit-split-guide.md`
A decision guide for deciding when one set of changes should become multiple atomic commits, with `git add -p` and `git stash` recipes for separating intertwined work.

### Step 4: Generate the Commit Message

If `$ARGUMENTS` provides a message, use it - but still validate it against the format and the repo's enforced rules (a commitlint repo will reject a malformed message at the hook stage).

Otherwise generate one from the staged diff.

**Conventional Commit Format:**
```
<type>(<scope>): <description>

<body>

<footer>
```

**Types:**
| Type | Use for |
|------|---------|
| `feat` | A new feature (triggers MINOR semver bump) |
| `fix` | A bug fix (triggers PATCH semver bump) |
| `docs` | Documentation only |
| `style` | Formatting, whitespace, semicolons - no code-meaning change |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `perf` | Performance improvement |
| `test` | Adding or correcting tests |
| `build` | Build system or external dependencies (webpack, npm, cargo) |
| `ci` | CI configuration and scripts (GitHub Actions, CircleCI) |
| `chore` | Maintenance that doesn't touch src or tests |
| `revert` | Reverts a previous commit |

- **Scope**: the module/component affected (e.g. `auth`, `api`, `parser`) - optional but preferred. Keep it from the repo's existing scope vocabulary.
- **Description**: imperative mood ("add" not "added" or "adds"), no trailing period, lowercase start, aim for <=50 chars and never exceed 72.
- **Body**: explain *what* and *why*, not *how*. Wrap at 72 chars. Reference the problem being solved. Omit for trivial, self-explanatory changes.
- **Footer**:
  - Breaking changes: a `BREAKING CHANGE: <description>` paragraph, or a `!` after the type/scope (`feat(api)!:`) - triggers a MAJOR semver bump
  - Issue references: `Fixes #123`, `Closes #456`, `Refs #789`
  - Co-authors: `Co-authored-by: Name <email>`

**Template:** `templates/commit-message.txt`
An annotated conventional-commit skeleton (subject line, body, footer with breaking-change and issue-reference examples) to use as the HEREDOC payload when committing.

**Rules:**
- Match the repository's existing style. If the repo does NOT use conventional commits, write a clear descriptive message in the repo's voice instead of forcing the convention.
- Never write generic messages: "update code", "fix bug", "changes", "wip", "misc". If you cannot describe the change specifically, you have not understood it yet - re-read the diff.
- One subject line summarizes the whole commit; if you need "and" to describe it, it probably should be two commits.
- Validate against commitlint rules if present before committing, to avoid a hook rejection round-trip.

### Step 5: Commit

Use a HEREDOC to preserve formatting and avoid shell-quoting issues:

```bash
git commit -m "$(cat <<'EOF'
feat(auth): add token refresh on 401 responses

Previously a 401 forced a full re-login. The interceptor now attempts a
silent token refresh once before surfacing the error to the user.

Fixes #218
EOF
)"
```

- Add `-s` / `--signoff` only if `signoff` is enabled or the project requires a DCO
- **Never** use `--no-verify` - if hooks fail, diagnose and fix the underlying issue
- **Never** amend a previous commit unless explicitly asked (and never amend a pushed commit on a shared branch)
- Show the resulting commit hash and one-line summary

### Step 6: Handle Hook Failures

When a pre-commit or commit-msg hook fails:

1. Read the hook output - it names the failing check (lint, format, type-check, test, message format)
2. **Formatting/lint hooks** that auto-fix (Prettier, `ruff --fix`, `gofmt`): the hook may have modified files. Re-stage them (`git add <files>`) and commit again.
3. **Lint/type errors** that don't auto-fix: fix the code, re-stage, retry. Consider `/genskills:lint-fix` or `/genskills:type-check`.
4. **commit-msg format errors** (commitlint): correct the message to match the enforced type/scope rules and retry.
5. **Test failures**: the change broke something. Fix it - do not bypass. Consider `/genskills:debug`.
6. Create a **new** commit after fixing; do not `--amend` unless the failed attempt produced no commit at all (it usually does not - a failed hook aborts before the commit is recorded).

### Step 7: Post-commit

- Show `git log --oneline -5` for context
- Confirm the working tree state with `git status`
- Suggest relevant next steps:
  - "Run `git push` to push to remote" (or `git push -u origin <branch>` for a new branch)
  - "Run `/genskills:pr-create` to open a pull request"
  - "Run `/genskills:changelog-gen` to update the changelog" if the project maintains one
  - Continue committing remaining grouped changes if a split was planned

---

## Common Scenarios and Edge Cases

- **Amending the last commit** (only when asked, and only if unpushed): `git commit --amend` to fix the message, or stage fixes then `git commit --amend --no-edit` to fold them in.
- **Splitting an already-made local commit**: `git reset --soft HEAD~1` to uncommit while keeping changes staged, then re-stage selectively into multiple commits.
- **Empty commit** (e.g. to trigger CI): `git commit --allow-empty -m "ci: trigger pipeline"` - use sparingly.
- **Detached HEAD**: warn the user that a commit here will be orphaned; suggest creating a branch first (`/genskills:branch-manager`).
- **Mid-merge or mid-rebase**: `git status` will say so. Resolve conflicts and stage resolutions before committing; the merge commit message is usually pre-populated.
- **Partial line staging**: `git add -p` then choose `s` to split a hunk or `e` to edit it manually for sub-hunk precision.
- **Binary or large files**: warn if a large binary is being committed; suggest Git LFS for assets that change often.
- **Line-ending churn on Windows**: if the diff is entirely CRLF/LF noise, check `.gitattributes` and `core.autocrlf` before committing whitespace-only changes.

---

## Configuration

Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences:

- `commitFormat`: `"conventional"` | `"angular"` | `"freeform"` - message format to target (default: `"conventional"`)
- `defaultType`: string - fallback commit type when the change is ambiguous (default: `"chore"`)
- `includeScope`: boolean - include a scope in the subject when one is clear (default: `true`)
- `signoff`: boolean - append a `Signed-off-by` line via `-s` (default: `false`)
- `maxSubjectLength`: number - hard limit for the subject line (default: `72`)
- `autoSplit`: boolean - proactively suggest splitting multi-concern changes into separate commits (default: `true`)
- `secretScan`: boolean - screen staged content against `templates/secret-patterns.txt` before committing (default: `true`)
- `coAuthor`: boolean - append a `Co-authored-by` trailer when pairing (default: `false`)

---

## Related Skills

- `/genskills:pr-create` - open a pull request once your commits are ready
- `/genskills:branch-manager` - create or switch branches before committing
- `/genskills:changelog-gen` - turn your commit history into a changelog
- `/genskills:lint-fix` and `/genskills:type-check` - resolve the failures that block a pre-commit hook
