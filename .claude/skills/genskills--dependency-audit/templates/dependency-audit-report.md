## Dependency Audit Report

**Project:** <name> | **Package manager:** <npm|pnpm|yarn|bun|pip|cargo|go> | **Date:** <date>
**Scope:** <all|unused|outdated|licenses|size|security|supply-chain> | **Lockfile age:** <e.g. 3 weeks>

### Security Vulnerabilities (triaged by real risk)
| Severity | Package@version | CVE / advisory | Surface | Reachable? | Fix |
|---|---|---|---|---|---|
| CRITICAL | pkg@1.2.3 | CVE-… (CVSS 9.8) | prod | yes | `npm audit fix` / bump to 1.2.4 |
| HIGH | pkg@4.0.0 | GHSA-… | dev only | no | override transitive to 4.0.1 |
- Counts: <N critical, N high, N moderate, N low>

### Supply-Chain Risk
- <package> - install/postinstall script runs at install time - review before trusting
- <package> - possible typosquat of <popular-package> (low downloads, recently published)
- <package> - missing/changed integrity hash, or no provenance attestation

### Unused Dependencies (safe to remove after triage)
- <package> - no imports found (confirmed via depcheck/knip + manual checklist) - `npm uninstall <package>`

### Outdated - Breaking Changes (major)
- <package>: <current> → <latest> (migration guide: <link>)

### Outdated - Safe to Update (minor/patch)
- <package>: <current> → <latest>

### Deprecated / Abandoned Packages
- <package> - deprecated since <date> / no release in <N> months - recommended alternative: <pkg>

### Duplicates
- <package>: v1 (via dep-a), v2 (via dep-b) - add override/resolution to collapse

### License Concerns
- <package> - <license> - in production deps - requires legal review
- <package> - relicensed to <SSPL/BSL> in latest major - do not upgrade without review

### Bundle Size Opportunities
- <package> (<X> KB) → <alternative> (<Y> KB) - estimated savings: <Z>%

### Recommended Actions (copy-paste ready, ordered by risk)
1. `npm uninstall <unused packages>`
2. `npm audit fix` (non-breaking security fixes)
3. `npm update` (safe minor/patch updates)
4. Review for breaking changes before bumping: <major-updates>

### Summary
- Dependencies: <N> total (<N> prod, <N> dev)
- Unused: <N> (estimated <N> KB savings)
- Outdated: <N> major, <N> minor, <N> patch
- Vulnerabilities: <N> critical, <N> high, <N> moderate, <N> low
- Supply-chain flags: <N> | License issues: <N>
