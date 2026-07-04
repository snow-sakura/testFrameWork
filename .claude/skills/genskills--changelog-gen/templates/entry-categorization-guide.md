# Entry Categorization Guide

How to route a commit or PR into the right Keep a Changelog category, and how to
turn a commit subject into a release-quality entry.

## Precedence

When signals disagree, resolve in this order:

1. **Explicit breaking marker** (`!` after type, or `BREAKING CHANGE:` footer) → breaking handling, regardless of type.
2. **PR label** (`breaking`, `security`, `deprecation`) → overrides commit-type inference.
3. **Conventional commit type** → the default mapping below.
4. **Manual judgement** → if none of the above fit, read the diff and decide from the user's perspective.

## Type → Category map (Keep a Changelog)

| Commit type / signal | Category | Notes |
|---|---|---|
| `feat:`, `feature:` | **Added** | New capability the user can now do |
| `feat:` that changes existing behavior | **Changed** | If it modifies rather than adds |
| `perf:` | **Changed** | "Faster X" — user-visible improvement |
| `refactor:` | *(skip)* unless behavior changes → **Changed** | Pure internal refactor is noise |
| `fix:`, `bugfix:` | **Fixed** | State the symptom that's now gone |
| `revert:` | **Fixed** or **Removed** | Depends on what was reverted |
| `deprecate:` / `deprecation` label | **Deprecated** | Name the replacement + removal version |
| `remove:` / deleted feature | **Removed** | This is a breaking change → MAJOR |
| `security:` / `security` label / CVE | **Security** | Include severity + CVE id |
| `docs:` | *(skip)* unless `--include-internal` | |
| `chore:`, `ci:`, `build:`, `style:`, `test:` | *(skip)* | Internal churn |

## Conventional Changelog format equivalents

| Signal | Section |
|---|---|
| `feat:` | Features |
| `fix:` | Bug Fixes |
| `perf:` | Performance Improvements |
| `revert:` | Reverts |
| `!` / `BREAKING CHANGE:` | ⚠ BREAKING CHANGES (own top section) |

## Breaking changes

Every breaking entry must answer three questions:

- **What** broke (the API/flag/behavior that changed)
- **Why** (the reason, briefly)
- **How to migrate** (the concrete fix the consumer applies)

> **BREAKING:** `config.timeout` is now milliseconds instead of seconds, so the
> field maps cleanly to the underlying timer API. Multiply existing values by 1000.

Breaking changes force a **MAJOR** version bump (or **MINOR** on a 0.x project).

## Rewriting commit subjects into entries

The commit log is written for reviewers; the changelog is written for consumers.

| Commit subject | Changelog entry |
|---|---|
| `fix(parser): handle empty buffer` | Fixed a crash when parsing empty input |
| `feat(cli): add --json flag` | Added `--json` output for machine-readable results |
| `perf(db): cache prepared statements` | Database queries are noticeably faster under load |
| `refactor(auth): extract token helper` | *(skip — no user-visible change)* |
| `feat!: drop Node 16 support` | **BREAKING:** Dropped support for Node 16; upgrade to Node 18+ |

## Deduplication

If three commits (`feat: scaffold export`, `feat: export to csv`, `fix: export header`)
all build one feature, emit **one** entry:

> Added data export to CSV and JSON ([#142](.../pull/142))

Combine, link the PR that delivered the whole thing, and drop the intermediate noise.
