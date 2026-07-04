# PR Review Checklist

Run top to bottom on every PR. Skip a section only when the diff cannot touch it.
For the deep dive on any dimension, delegate to `/genskills:code-review --pr <n>`.

## 0. Context
- [ ] Read the PR title, description, and linked issue - intent is clear
- [ ] PR is not a draft (or, if it is, calibrate feedback to "early")
- [ ] PR size is reviewable (consider asking for a split if >~500 lines)
- [ ] `CLAUDE.md` review conventions and required checks accounted for

## 1. CI Status (do this first)
- [ ] `gh pr checks` reviewed
- [ ] Required checks are green - or failures investigated, not assumed
- [ ] Failing checks attributable to the PR (not flake/infra) treated as blockers

## 2. Correctness
- [ ] Logic does what the description claims
- [ ] Edge cases: null/undefined, empty collections, boundaries, zero/negative
- [ ] Error paths handled; no swallowed exceptions
- [ ] Async: awaits present, no races, rejections handled
- [ ] No unrelated/unexplained changes sneaked in

## 3. Security
- [ ] No hardcoded secrets, keys, or tokens
- [ ] Inputs validated; no injection (SQL, command, XSS, template)
- [ ] Auth/authz checks present on new endpoints/paths
- [ ] No unsafe deserialization or `eval`
- [ ] Risky diff escalated to `/genskills:security-audit`

## 4. Performance
- [ ] No N+1 queries or unbounded fetches introduced
- [ ] No accidental O(n²) where O(n) is available
- [ ] New queries have supporting indexes
- [ ] Listeners/subscriptions/connections cleaned up

## 5. Maintainability
- [ ] Names convey intent
- [ ] Abstraction level fits (not over/under-engineered)
- [ ] Consistent with surrounding code and project patterns
- [ ] DRY without premature generalization

## 6. Tests
- [ ] New code paths and edge cases are tested
- [ ] Tests assert behavior, not implementation details
- [ ] Test suite run locally where feasible and passing
- [ ] Snapshots updated intentionally, not blindly

## 7. Types & Contracts
- [ ] No gratuitous `any` / unchecked casts
- [ ] API/type changes propagated to all consumers (grep for callers)
- [ ] Breaking changes called out and versioned

## 8. Verdict
- [ ] Every finding labeled: 🔴 Blocker / 🟡 Suggestion / 🔵 Nit / ❓ Question / 👍 Praise
- [ ] Event chosen: blocker present → request-changes; clean → approve; draft/partial → comment
- [ ] Will not approve over a failing required check
