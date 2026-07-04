# Task Entry Format

A single canonical line format so tasks parse cleanly across `list`, `status`, and `sync`.

## Anatomy

```
- [<status>] [<priority>] [<area>] <outcome> (added: YYYY-MM-DD[, completed: YYYY-MM-DD]) <!-- links -->
```

| Field | Values | Notes |
|---|---|---|
| status | `[ ]` todo, `[~]` in-progress, `[x]` done, `[!]` blocked | One char inside the brackets |
| priority | `[P0]`, `[P1]`, `[P2]`, `[P3]` | See priority guide below |
| area | `[frontend]` `[backend]` `[infra]` `[docs]` `[tests]` `[design]` + custom | Maps to GitHub labels |
| outcome | short, verb-first, **one** deliverable | "Add", "Fix", "Migrate", not "and" lists |
| dates | `added:` always; `completed:` when done | ISO `YYYY-MM-DD` |
| links | HTML comment with `#issue`, `PR #`, `file:line` | Keeps the line clean but traceable |

## Priority guide

| Priority | Meaning | SLA |
|---|---|---|
| P0 | Drop everything — prod down, data loss, active security incident | now |
| P1 | Committed for the current sprint | this sprint |
| P2 | Important, not urgent — next sprint candidate | weeks |
| P3 | Nice-to-have, backlog, ideas | someday |

MoSCoW mapping for stakeholder conversations: **Must** = P0/P1, **Should** = P2, **Could** = P3, **Won't (this time)** = drop / archive.

## Good vs. bad outcomes

- Good: `- [ ] [P1] [backend] Add idempotency key to /payments endpoint (added: 2026-06-16) <!-- #214 -->`
- Bad: `- [ ] Fix payments and also clean up the auth code and write docs` (three outcomes, no priority/area/date)

## Linking rules

- Link to a **GitHub Issue** when the work needs discussion, an assignee, or external visibility.
- Link to a **PR** once code is in flight (`PR #123`).
- Link to **code** (`src/file.ts:42`) when the task is anchored to a specific spot.
- A blocked task must name what blocks it after `— blocked by:`.
