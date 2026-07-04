# Severity Rubric

Classify every finding into exactly one level. When in doubt, escalate — a missed Critical is worse than an over-flagged Warning. State the impact, not just the rule violated.

| Level | Meaning | Examples | Action Required |
|---|---|---|---|
| **Critical** | Bug, security vulnerability, or data-loss risk. Ship this and something breaks or leaks. | SQL/command injection, missing authz check, IDOR, unhandled null on hot path, data corruption, secret committed, race that loses writes | Must fix before merge. Blocks approval. |
| **Warning** | Real defect risk or significant debt that will bite soon. Not an immediate breakage. | N+1 query, swallowed error, missing `await`, memory leak, missing test on new error path, breaking API change without version bump | Should fix before merge, or file a tracked follow-up with owner + deadline. |
| **Suggestion** | Quality, readability, or idiom improvement. No correctness or security impact. | Better naming, extract duplicated block, simpler expression, redundant abstraction, missing doc on complex logic | Nice to have. Author's discretion. |
| **Praise** | Notably good code worth reinforcing. | Clear abstraction, thorough edge-case tests, defensive validation, helpful comment on non-obvious logic | None — call it out to reinforce the behavior. |

## Tie-breakers

- **Security or data integrity at stake?** → at least Warning, usually Critical.
- **Reachable in production with realistic input?** → Critical. Only-reachable-in-tests or behind a disabled flag → downgrade one level.
- **Is it a regression vs. pre-existing?** Note it either way, but a regression introduced by this change ranks higher than latent debt the change merely touches.
- **Style the linter/formatter would catch?** Don't hand-flag it as a finding — defer to `/genskills:lint-fix`. Reserve review attention for things tools can't see.

## Confidence labeling

Attach a confidence to non-obvious findings so the author can triage:
- **High** — verified by reading the full code path or reproducing.
- **Medium** — strong pattern match, but surrounding context not fully traced.
- **Low** — heuristic flag; worth a look but may be a false positive. Say so explicitly.
