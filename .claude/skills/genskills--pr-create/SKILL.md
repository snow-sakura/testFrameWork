---
name: genskills:pr-create
description: >
  Create pull requests with AI-generated titles, descriptions, and test plans.
  Triggers on: "create PR", "open PR", "pull request", "make PR", "submit PR".
user-invocable: true
argument-hint: "[base branch, defaults to main]"
allowed-tools: "Read, Grep, Glob, Bash(git status*), Bash(git log*), Bash(git diff*), Bash(git push*), Bash(git rev-parse*), Bash(git branch*), Bash(git remote*), Bash(git merge-base*), Bash(gh pr*), Bash(gh auth*), Bash(gh repo*), Bash(gh api*)"
genskills-version: "1.5.0"
genskills-category: "workflow"
genskills-depends:
  - genskills:git-commit
---

# PR Create

A reviewer-first playbook for opening pull requests that get merged quickly - clear intent, a description grounded in the actual diff, and a test plan a reviewer can actually run.

## Core Principles

Internalize these before you type `gh pr create`:

1. **Write for the reviewer, not the author.** The PR exists to make review fast and safe. Lead with intent and risk, not a commit-by-commit replay the reviewer can already see in the diff.
2. **The diff is the source of truth.** Generate the description from `git diff`, never from memory or the branch name. If the description claims something the diff does not show, the description is wrong.
3. **Small PRs merge; big PRs rot.** A PR that touches 40 files across 3 concerns should be three PRs. Flag scope creep early - it is cheaper to split now than after review starts.
4. **Every PR ships a test plan.** "It works on my machine" is not a test plan. State the exact commands and the observable results a reviewer should expect.
5. **Never open from the default branch.** A PR from `main` into `main` is always a mistake. Refuse and explain.
6. **The PR is a contract about risk.** Name the blast radius and the rollback path. A merged PR you can't safely revert is a liability.

---

## Process

### Step 0: Load Project Context

- Check for `CLAUDE.md` at the project root - follow any documented PR conventions (title format, required labels, reviewer rotation, branch naming).
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below).
- Look for a PR template the platform will auto-apply:
  - `.github/pull_request_template.md`
  - `.github/PULL_REQUEST_TEMPLATE.md`
  - `.github/PULL_REQUEST_TEMPLATE/` (a directory of named templates)
  - GitLab: `.gitlab/merge_request_templates/`
- Detect the host platform - `gh` targets GitHub. For GitLab use `glab`, for Bitbucket use the web UI or `bb`. The rest of this skill assumes GitHub/`gh`.

### Step 1: Pre-flight Checks

These guardrails prevent the most common PR mistakes. Do not skip them.

- **Authentication**: `gh auth status` - if not logged in, instruct the user to run `gh auth login`. Do not attempt to create a PR against an unauthenticated CLI; it fails opaquely.
- **Repo context**: `gh repo view --json nameWithOwner,defaultBranchRef` confirms you are in a GitHub repo and reveals the real default branch (it may be `develop`, `trunk`, or `master`, not `main`).
- **Current branch**: `git rev-parse --abbrev-ref HEAD`. If it is the default branch, **refuse** - PRs must come from a feature branch. Offer to create one: `git switch -c <name>`.
- **Clean tree**: `git status --porcelain`. If there are uncommitted changes, warn. Offer to run `/genskills:git-commit` to commit them first, or proceed knowing they will NOT be in the PR.
- **Base branch**: resolve from `$ARGUMENTS`, else `_config.json` `baseBranch`, else the repo's actual default branch. Confirm it exists: `git rev-parse --verify origin/<base>`.
- **Up to date with base**: `git fetch origin <base>` then `git log HEAD..origin/<base> --oneline`. If the base has moved ahead, the branch is behind - warn that the PR may show conflicts and suggest rebasing or merging the base in.

### Step 2: Analyze the Branch

Build a complete, accurate picture of what changed. Use the merge-base, not a two-dot range, so the diff reflects only this branch's work.

- `git merge-base HEAD origin/<base>` - the fork point.
- `git log <base>..HEAD --oneline` - **all** commits on the branch (the title must summarize all of them, not just `HEAD`).
- `git diff <base>...HEAD --stat` - files changed, insertions, deletions. The three-dot form diffs against the merge-base and excludes unrelated base commits.
- `git diff <base>...HEAD` - the full diff. Read it. Read the changed files for context the diff hunks omit.
- Categorize the change: feature / fix / refactor / chore / docs / perf / test. This drives the title prefix and labels.

**Scope check**: if the diff spans unrelated concerns (e.g. a bug fix bundled with a dependency bump and a refactor), surface this. Recommend splitting before opening. A focused PR is reviewed in minutes; a sprawling one sits for days.

### Step 3: Generate PR Content

If a PR template exists, fill it in faithfully - reviewers and bots may require its sections. Otherwise use the bundled template.

**Template:** `templates/pr-description.md`
Full PR body with Summary, Changes, Test Plan, Screenshots, Breaking Changes, Risk/Rollback, and Related sections.

**Title** - the highest-leverage line in the whole PR:
- Imperative mood, under ~70 characters (`Add retry logic to webhook dispatcher`, not `Added retries` or `webhook stuff`).
- Summarizes the branch's *net effect*, derived from all commits, not the last one.
- If the repo uses Conventional Commits or a `[JIRA-123]` prefix convention, match it.

**Test Plan** - when the change is non-trivial, generate a standalone plan:

**Template:** `templates/test-plan.md`
Structured test plan with automated checks, manual verification steps, regression surface, and environments exercised.

Ground every claim in the diff. If you cannot point to the hunk that justifies a bullet, delete the bullet.

### Step 4: Push and Create

**Template:** `templates/pr-create-workflow.sh`
Runnable end-to-end gh-CLI workflow with guardrails, branch survey, push, and PR creation.

1. **Push the branch** (set upstream on first push):
   ```bash
   git push -u origin "$(git rev-parse --abbrev-ref HEAD)"
   ```
   If the remote rejects with non-fast-forward, the branch diverged - rebase (`git pull --rebase origin <branch>`) and resolve before retrying. Never `--force` push a shared branch without confirming nobody else is working on it; prefer `--force-with-lease` if a force is genuinely needed.

2. **Create the PR**, passing the body via `--body-file` (a temp file) rather than inline `--body`. Multi-line markdown, backticks, and `$` survive a file but get mangled by shell quoting:
   ```bash
   gh pr create \
     --base "<base>" \
     --title "<imperative title>" \
     --body-file /tmp/pr-body.md
   ```
   Add `--draft` when `_config.json` `draft` is true or the work is unfinished.

3. **Labels** (only those the repo already defines - creating labels here is out of scope):
   ```bash
   gh pr edit --add-label "bug,needs-review"
   ```
   Listing available labels: `gh label list`.

4. **Reviewers** from config or inferred (see Step 5):
   ```bash
   gh pr edit --add-reviewer "alice,bob"
   ```

5. **Respect the template**: if a repo PR template was applied, ensure every required section is filled - CI checks and merge bots often block on empty sections.

#### Failure Modes & Edge Cases

- **"No commits between base and head"**: the branch has no unique commits - you are trying to PR an empty diff. Check you committed your work and are on the right branch.
- **A PR already exists for this branch**: `gh pr create` errors. Use `gh pr view` to inspect it, or `gh pr edit` to update title/body instead of creating a duplicate.
- **Fork-based workflow**: when contributing to an upstream you don't own, the head is `<your-fork>:<branch>`. `gh pr create` usually detects this; if not, pass `--head <owner>:<branch>` and `--repo <upstream>`.
- **Detached HEAD**: `gh` cannot infer a branch - create a branch first.
- **Base branch protected with required checks**: the PR opens but cannot merge until checks pass. Note this in the report so the user isn't surprised.
- **Windows line endings**: if the repo enforces LF and your shell produces CRLF in the body file, normalize it. The bundled workflow heredoc avoids this.

### Step 5: Report

- Print the **PR URL** (`gh pr view --json url -q .url`, or open with `gh pr view --web`).
- **Suggested reviewers**: infer from authorship of the changed files - `git log <base>..HEAD --name-only` to find touched files, then `git log -n 5 --format='%an' -- <file>` to find recent authors. Exclude the PR author.
- Note any **unfilled template sections** or **failing required checks** the reviewer will need.
- Suggest next steps:
  - Self-review first: "Run `/genskills:code-review` before requesting reviews."
  - If CI is red after opening: "Run `/genskills:ci-fix` to diagnose."
  - To regenerate the changelog entry: "Run `/genskills:changelog-gen`."

---

## Follow-up Cross-links

- **Before the PR**: `/genskills:git-commit` to stage and commit cleanly; `/genskills:branch-manager` to rebase or tidy the branch.
- **After opening**: `/genskills:code-review` for a self-review pass; `/genskills:ci-fix` if pipelines fail; `/genskills:security-audit` for sensitive changes.
- **At release time**: `/genskills:changelog-gen` and `/genskills:release-notes` consume merged PRs.

---

## Configuration

Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences:

- `baseBranch`: string - default base branch when none is given (default: "main")
- `draft`: boolean - create PRs as drafts by default (default: false)
- `labels`: string[] - labels to add to every PR (default: [])
- `reviewers`: string[] - reviewers to request by default (default: [])
- `titleConvention`: "plain" | "conventional" | "jira" - title prefix style (default: "plain")
- `requireTestPlan`: boolean - block PR creation until a test plan is filled (default: true)
- `autoPush`: boolean - push the branch automatically vs. ask first (default: true)
- `openInBrowser`: boolean - run `gh pr view --web` after creating (default: false)
