---
name: genskills:task-tracker
description: >
  Track and manage project tasks, create TODO lists, and organize work items.
  Triggers on: "track tasks", "create task", "list tasks", "what's left to do",
  "project status", "task list".
user-invocable: true
argument-hint: "[action: list|add|done|status|clean|sync] [task description or ID] [--priority P0|P1|P2|P3] [--area frontend|backend|infra|docs]"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(git log*), Bash(git diff*), Bash(gh issue*), Bash(gh pr*), Bash(gh project*)"
genskills-version: "1.5.0"
genskills-category: "project-management"
genskills-depends: []
---

# Task Tracker

A lightweight, source-controlled task system that keeps a project's work visible, prioritized, and traceable - from a solo `TODO.md` to a team workflow synced with GitHub Issues.

## Core Principles

Internalize these before adding, listing, or syncing anything:

1. **One task = one outcome.** If a task contains "and", split it. A task is done when a single observable result exists - not "made progress on".
2. **Keep status current.** A stale board lies. Update `[ ] → [~] → [x]` as work moves; a task list nobody trusts gets ignored.
3. **Small, actionable items.** Each task should be completable in roughly a day. Anything larger is an epic - break it into tasks (see Breaking Epics into Tasks).
4. **Single source of truth.** Pick one canonical home per task (task file *or* GitHub Issue), and link the others to it. Never let two sources disagree silently - `sync` reconciles them.
5. **Link tasks to code and PRs.** Every task should point to where it lives: a `file:line`, an Issue `#`, or a `PR #`. Untraceable tasks rot.
6. **Prioritize honestly.** Most things are not P0. Reserve top priority for work that genuinely blocks others or users (see Prioritization).

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow any task-management conventions documented there.
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below).
- Detect existing task tracking:
  - Files: `TODO.md`, `TASKS.md`, `ROADMAP.md`, `BACKLOG.md`
  - GitHub Issues: `gh issue list --limit 1` to check if issues are in use
  - Inline comments: `TODO`, `FIXME`, `HACK`, `XXX` in source
  - Project boards: `gh project list` if applicable
- Establish the **single source of truth**: if both a task file and Issues exist, prefer the one `CLAUDE.md`/`_config.json` names; otherwise ask once and record the choice.

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- `$0`: action - "list" | "add" | "done" | "status" | "clean" | "sync" (default: "list")
- `$1+`: task description, task ID, or search query
- `--priority`: "P0" | "P1" | "P2" | "P3" (legacy aliases: critical→P0, high→P1, medium→P2, low→P3; default: "P2")
- `--area`: "frontend" | "backend" | "infra" | "docs" | "tests" | "design" | custom label
- `--assignee`: assign to a GitHub user (for issue sync)
- `--issue`: create/link a GitHub Issue as the canonical home

---

## Task File Format

The default home is a single markdown file (`TODO.md` or `TASKS.md`) checked into the repo, so history travels with the code.

**Template:** `templates/TODO.md`
Drop-in task file with priority sections, status legend, and a Completed archive.

**Template:** `templates/task-entry-format.md`
The canonical one-line entry format (status, priority, area, outcome, dates, links) used by every action.

### Statuses and Workflow

Each task carries exactly one status, encoded in the checkbox:

| Marker | Status | Meaning |
|---|---|---|
| `[ ]` | todo | Defined, not started |
| `[~]` | in-progress | Actively being worked; should have an owner |
| `[!]` | blocked | Cannot proceed; must name the blocker after `— blocked by:` |
| `[x]` | done | Outcome achieved and verified |

Workflow: `todo → in-progress → done`, with `blocked` as a side state that returns to `in-progress` once unblocked. When marking `done`, add `(completed: YYYY-MM-DD)` and move the line to `## Completed` if `archiveCompleted` is on.

### Prioritization

Two compatible schemes - use P-levels in files, MoSCoW in stakeholder conversations:

| P-level | MoSCoW | Meaning | SLA |
|---|---|---|---|
| P0 | Must | Drop everything - prod down, data loss, active security issue | now |
| P1 | Must/Should | Committed for the current sprint | this sprint |
| P2 | Should | Important, not urgent | weeks |
| P3 | Could | Nice-to-have / backlog | someday |

Rules of thumb: P0 should be near-empty most of the time; if everything is P1, nothing is. When in doubt, default to P2 and let `status` surface what's aging.

### Breaking Epics into Tasks

When a request is too big for one outcome (e.g. "add billing"):
1. Capture the epic as a heading or a tracking Issue (`gh issue create --label epic`).
2. Decompose into tasks that are each ~1 day and independently verifiable.
3. Give each task its own priority/area line; link them back to the epic (`<!-- epic #200 -->`).
4. The epic is done only when all child tasks are `[x]`.

### Linking to Issues, PRs, and Code

Keep every task traceable via the trailing HTML comment:
- Code anchor: `<!-- src/api/auth.ts:42 -->`
- Issue: `<!-- #214 -->`  ·  PR in flight: `<!-- PR #220 -->`
- Epic: `<!-- epic #200 -->`

This keeps the visible line clean while preserving the link for `list`/`sync`.

---

## Actions

### List (`list` or default)
Gather tasks from all sources and present a unified view.

**Scan inline comments:**
- Grep patterns: `TODO`, `FIXME`, `HACK`, `XXX`, `@todo`
- Exclude: `node_modules/`, `dist/`, `build/`, `vendor/`, `.git/`, `*.min.js`, lock files (plus `ignorePaths` from config)

**Scan task files:**
- Read `TODO.md`, `TASKS.md` if they exist
- Parse the status legend: `[ ]` todo, `[~]` in-progress, `[!]` blocked, `[x]` done

**Scan GitHub Issues:**
```bash
gh issue list --limit 50 --json number,title,labels,assignees,state,createdAt
```

**Classify:**

| Source | Priority mapping |
|---|---|
| Inline keywords | `FIXME` = P1, `TODO` = P2, `HACK`/`XXX` = P3 |
| Task file | Read the `[P0]`–`[P3]` prefix |
| GitHub Issues | Labels: `bug`/`P0`/`P1` = high, `enhancement` = P2, `good first issue` = P3 |

**Group by** priority (P0 → P3), then area, then source:

```
## Tasks Overview

### P0 - Critical (N)
- [FIXME] src/api/auth.ts:42 - Token refresh race condition
- [Issue #89] Production error on checkout flow

### P1 - High (N)
- [~] src/db/queries.ts:156 - N+1 query in user listing (in progress)
- [ ] [frontend] Add keyboard trap to Modal for a11y <!-- #92 -->

### P2 - Medium (N)
- [ ] src/utils/format.ts:8 - Support i18n date formatting

### P3 - Low (N)
- [HACK] src/legacy/parser.ts:200 - Temp workaround, refactor after v2

### Summary
- Total open: N (inline: N, task file: N, issues: N)
- By status: todo N, in-progress N, blocked N
- By area: frontend N, backend N, infra N, docs N, tests N
```

### Add (`add`)
Parse `$1+` as the task description. Enforce **one outcome** - if it contains "and", suggest splitting.

Format (see `templates/task-entry-format.md`):
```
- [ ] [<priority>] [<area>] <outcome> (added: YYYY-MM-DD) <!-- links -->
```

**Placement logic:**
1. If `--issue`: create the GitHub Issue as canonical home, then add a linked line to the task file.
   ```bash
   gh issue create --title "<outcome>" --label "<priority>,<area>" --body-file <(...)
   ```
   **Template:** `templates/github-issue-body.md`
   Issue body with summary, context, acceptance criteria, scope, and links - pass via `--body-file`.
2. If a task file exists: append to the matching priority section.
3. If neither: create `TODO.md` from `templates/TODO.md`, then add the task.

**Confirm:**
```
✓ Task added: "<outcome>" [<priority>] [<area>]
  Location: TODO.md line N (or Issue #N)
```

### Done (`done`)
Parse `$1` as a task identifier: task-file line number, description fragment (fuzzy), Issue number (`#123`), or inline location (`src/file.ts:42`).

**Mark complete:**
- Task file: `[ ]`/`[~]` → `[x]`, append `(completed: YYYY-MM-DD)`, move to `## Completed` if `archiveCompleted`.
- GitHub Issue: `gh issue close <number> --reason completed`.
- Inline comment: remove the `TODO`/`FIXME` (confirm with the user first).
- If a linked PR exists, note it: `Closed by PR #220`.

```
✓ Completed: "<outcome>"
  Was: TODO.md line 15 (or Issue #123 closed)
```

### Status (`status`)
Comprehensive project status and progress report:

```
## Project Status

### Task Summary
| Source | Open | In-progress | Blocked | Completed | Total |
|---|---|---|---|---|---|
| Task file | N | N | N | N | N |
| Inline TODOs | N | - | - | - | N |
| GitHub Issues | N | N | N | N | N |
| **Total** | **N** | **N** | **N** | **N** | **N** |

### By Priority
| Priority | Open | Oldest |
|---|---|---|
| P0 | N | YYYY-MM-DD |
| P1 | N | YYYY-MM-DD |
| P2 | N | YYYY-MM-DD |
| P3 | N | YYYY-MM-DD |

### By Area
| Area | Open Tasks |
|---|---|
| Frontend | N |
| Backend | N |
| Infrastructure | N |

### Stale Tasks (> staleThreshold days)
- [TODO] src/old-file.ts:15 - added 45 days ago
- [Issue #45] - created 60 days ago, no activity

### Recent Activity
- Last 5 commits: `git log --oneline -5`
- Recently closed: `gh issue list --state closed --limit 5`

### Velocity (last 30 days)
- Tasks completed: N   |   Issues closed: N   |   Commits: N
- Avg completed/week: N
```

### Recurring & Standup Summaries
On request (or scheduled), emit a concise, paste-ready update for standups, weeklies, or sprint reviews:

**Template:** `templates/sprint-board.md`
Kanban-style board (Todo / In Progress / Blocked / Done) with a burndown table and a paste-ready standup summary.

```
## Standup — YYYY-MM-DD
Yesterday: <completed since last summary, from `git log` + closed issues>
Today:     <in-progress [~] items + next P1>
Blockers:  <blocked [!] items, each naming what's needed>
```
For weekly/sprint summaries, lead with completed count, velocity, and any P0/P1 still open.

### Clean (`clean`)
Remove stale or resolved tasks:
- Inline TODOs in code that was significantly refactored (function removed, file rewritten).
- Task-file entries referencing deleted files or closed issues.
- Duplicate tasks (same outcome in multiple sources).
- Completed tasks older than `staleThreshold` days (archive).

**Confirm before removing:**
```
Found N stale/resolved tasks:
1. [TODO] src/deleted-file.ts:10 - file no longer exists
2. [FIXME] src/api.ts:42 - code was refactored, issue resolved
3. [Issue #45] - closed 90 days ago, still in TODO.md

Remove these? (y/n/select)
```

### Sync (`sync`)
Reconcile sources around the single source of truth:
- Create GitHub Issues from high-priority inline TODOs / task-file items (use `templates/github-issue-body.md`).
- Update the task file from closed GitHub Issues (mark `[x]`).
- Flag inconsistencies (done in file but Issue still open, or vice versa) instead of silently overwriting.

```bash
gh issue list --state all --json number,title,state,labels --limit 100
```
Report discrepancies and propose the reconciling edit before applying.

---

## Report Template
```
## Task Tracker Report

### Action: <action performed>
### Result: <summary>

### Changes Made
- <list of changes>

### Current State
- Open: N (P0 N, P1 N) · In-progress: N · Blocked: N
- Completed today: N

### Suggestions
- N P0/P1 tasks need attention
- N stale tasks could be cleaned up
- Run `/genskills:task-tracker clean` to remove resolved items
```

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (do not create this file; read it if present):
- `taskFile`: string - path to the task file (default: "TODO.md")
- `useGitHubIssues`: boolean - integrate with GitHub Issues (default: auto-detect)
- `sourceOfTruth`: "file" | "issues" - which source wins on conflict (default: "file")
- `ignorePaths`: string[] - paths to skip when scanning for inline TODOs
- `staleThreshold`: number - days before a task is considered stale (default: 30)
- `archiveCompleted`: boolean - move completed tasks to the Completed/archive section (default: true)
- `defaultPriority`: "P0" | "P1" | "P2" | "P3" - default for new tasks (default: "P2")
- `autoSync`: boolean - sync task file with GitHub Issues on list/status (default: false)
- `standupCadence`: "daily" | "weekly" | "off" - default cadence for summary output (default: "off")
