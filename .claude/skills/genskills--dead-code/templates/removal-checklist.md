# Safe Dead-Code Removal Checklist

Work this checklist **once per category** (orphan files, then exports, then deps, ...).
Each category is its own commit so any single removal can be reverted in isolation.

## Before removing
- [ ] Confidence is **High** (two independent signals: tool report + manual grep, or zero coverage + no string refs).
- [ ] Symbol is **not** a public-API surface (not reachable from `package.json` `main`/`module`/`exports`/`bin`).
- [ ] Checked for dynamic usage: `import()`, `require(variable)`, `require.context`, reflection (`getattr`/`Reflect`), string-keyed registries.
- [ ] Checked for framework/DI usage: decorators, DI containers, convention files (`middleware.ts`, route files, `conftest.py`).
- [ ] Surrounding area has meaningful test coverage (so a green suite is real evidence).
- [ ] Working tree is clean (`git status`) so this removal is an isolated diff.

## Remove (one category)
- [ ] Orphan files: `git rm <file>`
- [ ] Unused exports: drop `export` if used internally, else delete the symbol.
- [ ] Unused deps: `npm uninstall <pkg>` (or `pnpm remove` / `yarn remove`).
- [ ] Dead flags: delete the dead branch **and** the flag check together.
- [ ] Remove now-empty barrel files.

## Verify (in order - stop and roll back on first failure)
- [ ] Type-check passes: `npx tsc --noEmit` (or `mypy` / `go build ./...`).
- [ ] Lint passes (no new unreachable/unused warnings).
- [ ] Test suite passes: `npm test` (or `pytest` / `go test ./...`).
- [ ] Production build / tree-shake succeeds and the symbol is gone from output.

## Commit
- [ ] Commit this category alone with a clear message, e.g. `chore: remove unused exports in api/`.
- [ ] Move to the next category and repeat.

## Rollback (if any verify step fails)
- [ ] `git restore --staged --worktree <path>` (or `git revert <commit>` if already committed).
- [ ] Reclassify the finding to **Low** confidence in the report.
- [ ] Record it as a false positive (note the dynamic/reflective/API reason) so it is not re-flagged.
- [ ] Do **not** lower the proof bar to force the removal through.
