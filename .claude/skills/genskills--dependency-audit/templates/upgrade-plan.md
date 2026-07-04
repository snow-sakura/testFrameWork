## Dependency Upgrade Plan

Order: lowest risk first, one concern per commit, verify and commit between batches so any
regression is bisectable and revertable. Never bundle a major upgrade with anything else.

**Verification command (run after every batch):** `<npm test / npm run build / pytest / go test ./...>`

---

### Batch 1 — Remove unused dependencies (lowest risk)
- [ ] `npm uninstall <pkg> <pkg>`   # confirmed via triage-checklist
- Verify: build + test pass; app starts
- Rollback: `git revert <commit>`

### Batch 2 — Security patches (non-breaking)
- [ ] `npm audit fix`               # patch/minor only, no `--force`
- [ ] Targeted: `npm install <pkg>@<patched>`
- [ ] Transitive overrides for unfixable CVEs: add to `overrides`/`resolutions`/`pnpm.overrides`
- Verify: re-run audit (counts drop), build + test pass
- Rollback: `git revert <commit>`; restore prior lockfile

### Batch 3 — Patch & minor updates (low risk)
- [ ] `npm update`                  # within existing semver ranges
- [ ] Skim changelog for any flagged behavior changes
- Verify: full test suite
- Rollback: `git revert <commit>`

### Batch 4+ — Major upgrades (one package per batch)
For each major upgrade, a dedicated batch:
- Package: `<pkg>  <current> → <target major>`
- [ ] Read migration guide / breaking-change list: <link>
- [ ] Apply: `npm install <pkg>@<target>`
- [ ] Update affected call sites (consider `/genskills:migrate`)
- [ ] Verify: full test suite + manual smoke of affected features
- Rollback: `git revert <commit>`
- Notes / breaking changes addressed: <…>

---

### Deferred / Accepted
- <pkg>: upgrade blocked by <reason>; revisit <when>
- <CVE>: accepted risk — rationale: <not reachable / dev-only / no fix available>
