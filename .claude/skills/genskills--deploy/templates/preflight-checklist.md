# Pre-deploy Checklist

**Release:** <version / tag>  **Target:** <staging | production>  **Strategy:** <rolling | canary | blue-green>
**Date:** <YYYY-MM-DD>  **Operator:** <name>

## Gate (all must pass before deploy)

- [ ] Working tree clean (`git status --porcelain` empty)
- [ ] On the correct release branch/tag (`git describe --tags`)
- [ ] Local HEAD matches `origin/<branch>` (`git fetch` then compare)
- [ ] Tests green (`npm test` / `pytest` / `go test ./...`)
- [ ] Production build succeeds (`npm run build` with prod config)
- [ ] No high/critical vulnerabilities (`npm audit --audit-level=high` / `pip audit`)
- [ ] DB migrations are backward-compatible (expand → migrate → contract)
- [ ] Required env vars / secrets present in target environment
- [ ] Changelog / release notes prepared
- [ ] Staging deploy tested (production only)
- [ ] No active incident; appropriate deploy window (production only)

## Rollback anchor (capture BEFORE deploying)

- Previous SHA / tag: ____________________
- Previous image digest / revision: ____________________
- Rollback command: ____________________

## Sign-off

- Approver: ____________________   Time: __________
