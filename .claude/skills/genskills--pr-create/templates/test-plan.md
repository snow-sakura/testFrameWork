## Test Plan

> Reviewers should be able to reproduce every check below from a clean checkout.

### Automated

- [ ] Unit tests: `<command>`
- [ ] Integration tests: `<command>`
- [ ] Lint / format: `<command>`
- [ ] Type check: `<command>`
- [ ] Build: `<command>`

### Manual Verification

For each scenario, state the action and the expected observable result.

1. **Happy path**
   - Action: <do X>
   - Expected: <Y happens>
2. **Edge case**
   - Action: <boundary / empty / large input>
   - Expected: <graceful handling>
3. **Failure mode**
   - Action: <trigger the error condition>
   - Expected: <correct error, no crash, no data loss>

### Regression Surface

- [ ] Features that share code with this change still work: <list>
- [ ] No new console errors / warnings
- [ ] Performance unchanged for the hot path (if applicable)

### Environments Exercised

- [ ] Local
- [ ] CI
- [ ] Staging / preview deploy (if available)
