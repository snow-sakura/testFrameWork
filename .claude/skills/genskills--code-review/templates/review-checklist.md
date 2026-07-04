# Review Checklist

A pre-flight sweep for the reviewer. Not every item applies to every change — skip what's irrelevant, but consciously. Tailor depth to the `--mode` and to the blast radius of the change.

## Correctness
- [ ] Logic matches stated intent (PR title/description, ticket, comments)
- [ ] Edge cases handled: empty, null/undefined, zero, negative, single element, very large input
- [ ] Off-by-one / boundary conditions in loops and slices
- [ ] Async: every promise awaited or deliberately fire-and-forget; no unhandled rejections
- [ ] Error paths return/throw correctly; no fallthrough to success on failure
- [ ] No dead, unreachable, or commented-out code left behind

## Security
- [ ] No injection surface: SQL, shell, template, XSS, path traversal
- [ ] Auth + authz enforced on every new entry point; no IDOR
- [ ] No secrets, keys, tokens, or PII hardcoded or logged
- [ ] User input validated/sanitized at the boundary
- [ ] No unsafe `eval`, deserialization, or prototype pollution
- [ ] Dependencies added are reputable, pinned, and necessary

## Performance
- [ ] No N+1 queries; loops don't hide per-iteration I/O
- [ ] No accidental O(n²) where O(n) is reachable
- [ ] Resources released: connections, file handles, listeners, subscriptions, timers
- [ ] Large result sets paginated/streamed, not loaded whole
- [ ] Hot paths don't block the event loop / main thread

## Maintainability
- [ ] Names convey intent; no cryptic abbreviations
- [ ] Functions reasonably sized (<50 lines warning, <100 critical); nesting <3 deep
- [ ] No copy-paste duplication (3+ occurrences → extract)
- [ ] No premature abstraction or speculative generality
- [ ] Non-obvious business logic is commented (the *why*, not the *what*)

## Types & Contracts
- [ ] No unjustified `any`, unsafe `as` cast, or non-null `!` without a guard
- [ ] Request/response types match the actual data shape
- [ ] Public API changes are backward compatible or version-bumped
- [ ] Correct HTTP status codes; validation (zod/joi/class-validator) present where expected

## Tests & Project Fit
- [ ] Changed logic has corresponding tests; new error paths covered
- [ ] Existing test suite passes locally
- [ ] Follows project conventions in `CLAUDE.md` and neighboring files
- [ ] Imports, file structure, and naming match the surrounding code
