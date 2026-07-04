# Test Plan: <target file or function>

## Target Under Test
- File: `<path>`
- Function(s)/Component(s): `<names>`
- Type: unit | integration | e2e
- Framework: <jest | vitest | pytest | go test | junit>

## Behavior Contract
| Input | Expected Output / Effect |
|---|---|
| <normal input> | <expected result> |
| <alternate valid input> | <expected result> |

## Dependencies & Mocking
| Dependency | Real or Mock | Strategy |
|---|---|---|
| <HTTP client> | mock | msw / nock / responses |
| <database> | mock or test container | in-memory / transaction rollback |
| <pure helper> | real | do not mock internal logic |

## Test Cases
### Happy Path
- [ ] <normal case 1>
- [ ] <normal case 2 - different valid shape>

### Edge Cases
- [ ] Empty input (`""`, `[]`, `{}`)
- [ ] Null / undefined / zero
- [ ] Boundary values (min, max, off-by-one)
- [ ] Large / deeply nested input
- [ ] Unicode / special characters

### Error Cases
- [ ] Invalid type -> raises <ErrorType>
- [ ] Missing required field -> raises <ErrorType>
- [ ] Downstream failure -> rejected/propagated correctly

### Async / Concurrency (if applicable)
- [ ] Resolves on success
- [ ] Rejects on failure
- [ ] Concurrent calls do not interfere

### State / Integration (if applicable)
- [ ] State before/after transition
- [ ] Cleanup runs on teardown
- [ ] Transaction rolls back on error

## Coverage Goal
- Target: <N>% statements / branches (meaningful paths, not vanity %)
- Known uncovered (with justification): <list>

## Determinism Checklist
- [ ] No reliance on wall-clock time (clock is faked)
- [ ] No reliance on network / external state
- [ ] No test order dependence
- [ ] Random seeds fixed
