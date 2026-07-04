---
name: genskills:branch-manager
description: >
  Manage git branches - create, switch, merge, rebase, clean up stale branches.
  Triggers on: "manage branches", "clean branches", "create branch",
  "merge branch", "rebase", "branch cleanup".
user-invocable: true
argument-hint: "[action: create|switch|merge|rebase|cleanup|status] [branch or base]"
allowed-tools: "Bash(git status*), Bash(git branch*), Bash(git checkout*), Bash(git switch*), Bash(git fetch*), Bash(git pull*), Bash(git merge*), Bash(git rebase*), Bash(git log*), Bash(git for-each-ref*), Bash(git symbolic-ref*), Bash(git remote*), Bash(git push*), Bash(git config*), Bash(gh pr*), Bash(gh repo*), Bash(gh api*), Read, Grep, Glob"
genskills-version: "1.5.0"
genskills-category: "workflow"
genskills-depends: []
---

# Branch Manager

A disciplined git branch operator's playbook - create, switch, merge, rebase, and prune branches without rewriting shared history, orphaning work, or breaking the default branch.

## Core Principles

Internalize these before running a single git command:

1. **Never force-push a shared branch.** A branch is shared the moment it has remote tracking *and* anyone else (or an open PR) may have it checked out. Rewriting its history breaks everyone downstream. Force-push only personal, unshared branches - and even then prefer `--force-with-lease` over `--force`.
2. **The default branch is sacred.** `main`/`master` is never rebased, never force-pushed, never committed to directly when a PR workflow exists. Treat it as append-only via merges/PRs.
3. **Keep history clean and intentional.** Rebase personal feature branches onto the latest base to keep a linear, reviewable history; merge when integrating shared work. Choose deliberately - do not mix strategies mid-branch.
4. **Confirm before anything destructive.** Branch deletion, force-push, and history rewrites require explicit user confirmation. Prefer safe variants first (`git branch -d` before `-D`, `--force-with-lease` before `--force`).
5. **Naming is a contract.** Follow a consistent `<type>/<short-description>` convention so branches are self-documenting and tooling (CI, PR automation) can reason about them.
6. **Fetch before you reason.** Local refs go stale fast. `git fetch --prune` before assessing merged/stale/gone branches so decisions reflect remote reality, not a cached view.

---

## Process

### Step 0: Load Project Context

- Check for `CLAUDE.md` at the project root - follow any branching conventions, protected-branch rules, or naming schemes documented there. Project conventions always override defaults.
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below).
- **Detect the default branch** (do not assume `main`):
  ```bash
  git symbolic-ref refs/remotes/origin/HEAD 2>/dev/null | sed 's@^refs/remotes/origin/@@'
  ```
  If that fails (no `origin/HEAD` set), fall back to whichever of `main` or `master` exists, then to the repository's configured `init.defaultBranch`.
- **Assess branch protection.** Check whether the default branch is protected so you never attempt a direct push or rewrite:
  ```bash
  gh api "repos/:owner/:repo/branches/$DEFAULT/protection" 2>/dev/null
  ```
  A non-error response means the branch is protected - route all changes through PRs.
- Note the working tree state up front: `git status --short`. Most branch operations require a clean (or intentionally stashed) tree.

### Step 1: Determine the Action

Parse `$ARGUMENTS`. `$0` is the action; `$1` is the branch name or base, depending on action.

| `$0` | Meaning | `$1` |
| --- | --- | --- |
| `create` | Create and switch to a new branch | new branch name |
| `switch` | Switch to an existing branch (safely) | target branch |
| `merge` | Merge `$1` into the current branch | branch to merge in |
| `rebase` | Rebase current branch onto `$1` | base branch (default: default branch) |
| `cleanup` | Detect and prune stale/merged/gone branches | (optional) filter |
| `status` | Report branch state (default if no action given) | - |

If `$ARGUMENTS` is empty, run **status** and ask the user what they want to do.

---

### Step 2a: Create

Goal: a correctly named branch, based on the right starting point, with tracking set up.

1. **Pick the base.** Default to the latest default branch, not wherever HEAD happens to be:
   ```bash
   git fetch origin
   git switch --create <branch> origin/<default-branch>
   ```
   Branching off a stale local default is a leading cause of "phantom" merge conflicts. If the user explicitly wants to branch off the current work, honor that instead.
2. **Apply the naming convention.** Use `<type>/<short-description>` in kebab-case. See the convention doc below; respect `branchPrefix` from config if set.
3. **Refuse to clobber.** If a branch with that name already exists locally or remotely, stop and ask whether to switch to it instead of recreating it.
4. **Set up tracking** so push/pull "just work":
   ```bash
   git push -u origin <branch>
   ```
   Suggest this rather than running it silently unless `autoPush` is enabled in config.

**Template:** `templates/branch-naming.md`
Branch naming convention reference - types, format rules, and good/bad examples.

---

### Step 2b: Switch

Goal: move to another branch without losing or smearing uncommitted work.

1. Check the working tree: `git status --short`.
2. If clean, switch directly: `git switch <branch>`.
3. If dirty, do **not** silently carry changes across. Offer the user a choice:
   - Commit the work first (suggest `/genskills:git-commit`).
   - Stash it: `git stash push -u -m "wip: switching to <branch>"` (and remind them with `git stash list`).
   - Abort the switch.
4. For a branch that exists only on the remote, create a tracking branch:
   ```bash
   git switch --track origin/<branch>
   ```

---

### Step 2c: Merge

Goal: integrate `$1` into the current branch, preserving both histories.

1. **Refresh first.** `git fetch origin`, then ensure both the current branch and `$1` are up to date with their remotes. Merging a stale branch produces avoidable conflicts.
2. **Pre-flight the merge** to see what is coming:
   ```bash
   git log --oneline HEAD..<branch>     # commits that will be merged in
   git diff --stat HEAD...<branch>      # files affected
   ```
3. **Choose the merge mode** (see "Merge vs. Rebase" below):
   - `git merge <branch>` - standard, preserves the branch's commit topology.
   - `git merge --no-ff <branch>` - always create a merge commit, keeping the feature branch visible as a unit (good for release/integration branches).
   - `git merge --ff-only <branch>` - refuse to create a merge commit; fail if a fast-forward is not possible (good for keeping linear history).
4. **On conflict**, resolve methodically (see "Conflict Resolution" below). Never blindly `git checkout --theirs/--ours` across the board.
5. **Verify, then clean up.** Suggest running tests. After a successful merge of a feature branch, offer to delete the now-merged branch (deferring to cleanup rules).

---

### Step 2d: Rebase

Goal: replay the current branch's commits on top of a fresh base for a linear history - **only when safe**.

1. **Safety gate - is this branch shared?**
   - Has remote tracking? `git rev-parse --abbrev-ref @{upstream} 2>/dev/null`
   - Has an open PR? `gh pr list --head "$(git branch --show-current)" --state open`
   - Does anyone else have commits on it? Check `git log` authorship.

   If the branch is shared (tracking **and** an open PR or collaborators), **warn explicitly** that rebasing rewrites history and a subsequent push requires `--force-with-lease`, which can disrupt collaborators. Get confirmation before proceeding.
2. **Refresh the base:** `git fetch origin`.
3. **Rebase onto the latest base** (default: the default branch):
   ```bash
   git rebase origin/<base>
   ```
   - Do **NOT** use the `-i` (interactive) flag - it opens an editor and blocks on terminal input that is unavailable here. For non-interactive history edits use `--autosquash` with pre-written `fixup!`/`squash!` commits, or `--exec` for per-commit commands.
4. **On conflict**, resolve the current step, `git add` the files, then `git rebase --continue`. Provide `git rebase --abort` as the escape hatch at every step (see "Conflict Resolution").
5. **Push the rewritten branch** only with explicit confirmation, and only with the lease guard:
   ```bash
   git push --force-with-lease
   ```
   `--force-with-lease` aborts if the remote moved since your last fetch, protecting against clobbering a collaborator's push. Plain `--force` does not - never use it unless the user insists and understands the risk.

**Template:** `templates/rebase-workflow.sh`
Guarded, non-interactive rebase-onto-base workflow with shared-branch detection and `--force-with-lease` push.

---

### Step 2e: Cleanup (Stale & Orphaned Branch Pruning)

Goal: remove branches that are safely mergeable, abandoned, or whose remote is gone - without ever destroying live work.

1. **Sync remote state first** - this is mandatory:
   ```bash
   git fetch --prune
   ```
   `--prune` removes local remote-tracking refs (`origin/*`) for branches deleted upstream, which is what surfaces "gone" branches in the next step.

2. **Classify every local branch.** Collect rich metadata in one pass:
   ```bash
   git for-each-ref --sort=committerdate refs/heads/ \
     --format='%(refname:short) | %(committerdate:relative) | %(upstream:short) | %(upstream:track)'
   ```
   Buckets:
   - **Merged** - already in the default branch; safe to delete:
     ```bash
     git branch --merged <default-branch> | grep -v -E '^\*|<default-branch>'
     ```
   - **Gone (orphaned tracking)** - the upstream was deleted (PR merged & branch removed on the remote). These show `[gone]` in `%(upstream:track)`:
     ```bash
     git for-each-ref --format='%(refname:short) %(upstream:track)' refs/heads/ | grep '\[gone\]'
     ```
   - **Stale** - no commits in `staleDays` days (default 30) and **not** merged. These are the dangerous ones: deleting an unmerged stale branch loses work. Flag, never auto-delete.
   - **Active** - recent commits or current branch. Leave alone.

3. **Guard rails before any deletion:**
   - **Never delete the current branch or the default branch.**
   - **Never delete a branch with an open PR.** Check each candidate:
     ```bash
     gh pr list --head <branch> --state open
     ```
   - **Never force-delete (`-D`) unmerged work without explicit confirmation.** Use safe delete first; `git branch -d` refuses to drop unmerged branches by design - that refusal is a feature.

4. **Propose, then confirm.** Present a categorized summary (merged / gone / stale-unmerged) and the exact delete commands. Only after the user confirms:
   ```bash
   git branch -d <merged-or-gone-branch>          # safe delete
   git push origin --delete <branch>               # remove remote branch (with confirmation)
   git remote prune origin                          # tidy remaining stale remote refs
   ```
   For confirmed-disposable unmerged branches, escalate to `git branch -D <branch>` only after the user explicitly acknowledges the work will be lost.

**Template:** `templates/cleanup-stale-branches.sh`
Dry-run-first stale/merged/gone branch detector and pruner that respects open PRs and the default branch.

---

### Step 2f: Status (default)

A read-only situational report. Run when no action is given, or before any risky operation.

```bash
git branch --show-current                                   # where am I
git status --short --branch                                 # tree state + ahead/behind
git log --oneline -10                                       # recent history
git for-each-ref --sort=-committerdate refs/heads/ \
  --format='%(refname:short) | %(committerdate:relative) | %(upstream:track)'   # all branches at a glance
```

Summarize: current branch, ahead/behind vs. upstream, uncommitted changes, and any branches that look merged/stale/gone (hint that `cleanup` can handle them).

---

## Merge vs. Rebase: Choosing Deliberately

| Situation | Prefer | Why |
| --- | --- | --- |
| Personal feature branch, not yet shared, want linear history | **Rebase** onto base | Clean, bisectable history; no noisy merge commits |
| Branch is shared / has an open PR / collaborators | **Merge** | Rebasing rewrites shared history and forces disruptive force-pushes |
| Integrating a long-lived feature into a release branch | **Merge `--no-ff`** | Preserves the feature as a discrete, revertable unit |
| Pulling upstream changes into your local default | **`pull --ff-only`** | Default branch should never gain merge commits from your local state |
| You want zero merge commits as policy | **Rebase** + `merge --ff-only` | Enforces a strictly linear history |

Rule of thumb: **rebase to integrate (private), merge to publish (shared).** When in doubt on a shared branch, merge.

---

## Conflict Resolution

Whether from a merge or a rebase, resolve conflicts the same disciplined way:

1. **See the battlefield:** `git status` lists conflicted paths; `git diff --name-only --diff-filter=U` isolates just the unmerged files.
2. **Understand both sides per file.** Inspect the conflict markers (`<<<<<<<` ours, `=======`, `>>>>>>>` theirs). During a **rebase**, "ours" is the base you are replaying onto and "theirs" is your commit - the opposite of a merge, which trips people up constantly. Confirm orientation with `git status` wording before choosing a side.
3. **Resolve intent, not just syntax.** Read surrounding code to understand what each side was trying to do; produce a result that satisfies both. Use `git checkout --ours <file>` / `--theirs <file>` only when an entire file should come wholesale from one side.
4. **Stage and continue:**
   - Merge: edit -> `git add <file>` -> repeat -> `git commit` (or let git auto-finish).
   - Rebase: edit -> `git add <file>` -> `git rebase --continue` (repeats per commit).
5. **Know the escape hatch.** `git merge --abort` or `git rebase --abort` returns the tree to its pre-operation state cleanly. Offer it whenever conflicts get hairy rather than digging a deeper hole.
6. **Verify after.** A clean merge is not a correct merge - suggest running the test suite, and for tricky resolutions point to `/genskills:debug`.

---

## Branch Protection Awareness

Before any operation that writes to a shared branch:

- **Detect protection** via `gh api repos/:owner/:repo/branches/<branch>/protection`. A successful response means rules (required reviews, status checks, no force-push) are enforced server-side.
- **On a protected default branch:** never attempt a direct push or rewrite. Create a branch and route through a PR (hand off to `/genskills:pr-create`).
- **Respect required status checks and reviews.** Even if a merge is locally clean, the platform may block it until checks pass - communicate that rather than retrying blindly.
- If `gh` is unavailable or the repo is not on GitHub, fall back to the convention in `CLAUDE.md` and treat the default branch as protected by default.

---

## Follow-Ups & Cross-Links

- Ready to commit work before switching/merging? Use `/genskills:git-commit`.
- Branch is ready to publish? Open a PR with `/genskills:pr-create`.
- Post-merge test failures or conflict-induced bugs? Investigate with `/genskills:debug`.
- CI red after a rebase/merge? Diagnose with `/genskills:ci-fix`.
- Summarizing what landed across merged branches? `/genskills:changelog-gen`.

---

## Configuration

Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences:

- `defaultBranch`: string - default base branch (default: auto-detect via `origin/HEAD`, then `main`/`master`)
- `branchPrefix`: string - custom prefix instead of `<type>/` (e.g., `"username/"` or `"jason/"`); default: `""` (use type prefixes)
- `branchTypes`: string[] - allowed branch type prefixes (default: `["feature", "fix", "chore", "docs", "refactor", "hotfix", "test"]`)
- `staleDays`: number - days of inactivity before a branch is considered stale (default: `30`)
- `autoPush`: boolean - automatically run `git push -u origin <branch>` on create instead of suggesting it (default: `false`)
- `allowForcePush`: boolean - permit `--force-with-lease` pushes after rebase without per-operation confirmation on unshared branches (default: `false`)
- `protectedBranches`: string[] - branch names that must never be deleted, rebased, or force-pushed (default: `["main", "master", "develop"]`)
- `pruneRemote`: boolean - run `git remote prune origin` automatically during cleanup (default: `true`)
- `confirmDeletion`: boolean - require explicit confirmation before any branch deletion (default: `true`)
