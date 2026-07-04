## CI Fix Report

### Failure
- Provider: <GitHub Actions | GitLab CI | CircleCI | Jenkins | other>
- Run: <run id / URL>
- Branch / commit: <...>
- Failed job / step: <job> / <step>
- Matrix cell (if any): <os / runtime>
- Exit code: <...>

### Failure Class
- Class: <dependency | cache | env/config | flaky | OOM | timeout | build | matrix | permissions>
- Flaky vs. real: <flaky | real> - <evidence: rerun passed / failed deterministically>

### Root Cause
<Why it failed - the underlying defect or drift, not just the error text.>

### Fix Applied
- [file:line] <description of change>
- Scope: <minimal | moderate | significant>
- Symptom patches deliberately avoided: <e.g. did NOT add retry / bump timeout / continue-on-error>

### Local Verification
- Runtime matched: <version>
- Command: `<exact failing command>` - PASS/FAIL
- Adjacent gates: `<build / lint / typecheck>` - PASS/FAIL
- Flaky stability loop (if applicable): <N runs, all passed>

### Follow-up
- Push and watch: `gh run watch`
- Missing secret/var to add (if any): <NAME, where to set it>
- Quarantined test to revisit (if any): <test, tracking note>
- Deeper code defect to chase: run `/genskills:debug <file:line>`
- Recurring lint/type noise: `/genskills:lint-fix` or `/genskills:type-check`
