## Codemod Report

### Transformation
- Type: <rename | API migration | pattern replacement | import rewrite | modernization | framework migration | removal>
- Summary: <what changed, in one line>
- Tool used: <jscodeshift | ts-morph | ast-grep | comby | libcst | gofmt -r | targeted edits>
- Idempotent: <yes - re-run is a no-op | no - explain>

### Impact
- <N> files modified
- <N> occurrences transformed
- <N> imports added/updated/removed
- <N> type references updated
- <N> string/comment references (skipped unless includeComments)
- Skipped (shadowed / dynamic / generated): <N> - see notes

### Dry-Run / Sample
- Sample files transformed first: <list, including the edge case>
- Diff reviewed before full run: <yes/no>

### Verification
- [ ] Type check (`tsc --noEmit` / `mypy` / `go build`): <N> errors
- [ ] Lint: <pass | fixed N>
- [ ] Tests (`npm test` / `pytest` / `go test ./...`): <N> passed, <N> failed
- [ ] Straggler search for old pattern: <N> remaining (expected <N>)
- [ ] Formatting: <preserved | reformatted in a separate commit>

### Changes by Directory
- src/services/ - <N> files
- src/components/ - <N> files
- tests/ - <N> files

### Edge Cases & Notes
- <shadowed identifiers left untouched>
- <dynamic/string access flagged for manual review at file:line>
- <anything a reviewer must double-check>

### Review
Run `git diff` (or `git diff --stat`) to review all changes before committing.
Recommend committing the functional transform and any formatting pass as
separate commits to keep the diff legible.
