## Refactoring Report

### Target
- Scope: <file / function / module>
- Type(s): <extract | simplify | rename | dedup | modernize | decouple>
- Requested scope: <minimal | moderate | aggressive>

### Smells Addressed
- <smell> at [file:line] → <refactoring applied>
- <smell> at [file:line] → <refactoring applied>

### Refactorings Applied (one per step)
1. [file:line] <refactoring name> - <what moved/changed>
2. [file:line] <refactoring name> - <what moved/changed>
3. [file:line] <refactoring name> - <what moved/changed>

### Metrics
| Metric | Before | After |
|---|---|---|
| Lines of code | N | N |
| Functions | N | N |
| Max function length | N lines | N lines |
| Max nesting depth | N | N |
| Duplicated patterns | N | N |
| Cyclomatic complexity (hotspot) | N | N |

### Verification
- Baseline tests (before): PASS (N tests)
- Tests re-run per step: <yes | no>
- Final tests: PASS/FAIL (N tests)
- Type check: <PASS | FAIL | n/a> (`tsc --noEmit` / `mypy` / `cargo check`)
- Lint: <PASS | FAIL | n/a>
- Behavior changes: NONE (refactoring is behavior-preserving)
- Public API: <unchanged | changed - see note>

### Diff Summary
- Files modified: N
- Net line change: <+/- N>
- `git diff --stat`: <paste or summarize>

### Follow-up Suggestions
- Additional smells found but left out of scope: <list>
- Run `/genskills:test-generator <file>` if coverage around the change is thin
- Run `/genskills:dead-code` to find code orphaned by this refactoring
- Consider extracting/decoupling further: <note>
