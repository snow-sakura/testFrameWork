## Dependency Triage Checklist

Run this per flagged finding before acting. The goal is to avoid both false removals
(breaking the build) and false reassurance (shipping a real vulnerability).

**Finding:** `<package@version>`  |  **Type:** unused | outdated | CVE | license | supply-chain

---

### If flagged UNUSED — confirm it is truly safe to remove
- [ ] No `import` / `require` / dynamic `import()` anywhere in src (grep + depcheck/knip agree)
- [ ] Not referenced in any config file (eslint/babel/postcss/vite/swc/tailwind/next config)
- [ ] Not invoked as a CLI in `scripts` or via `npx`
- [ ] Not loaded by string name (plugin registries, `require(variable)`)
- [ ] Not a `@types/*` for a package that *is* used
- [ ] Not a peerDependency expected to be provided by consumers
- [ ] Unused across **all** workspace packages (monorepo)
- → Decision: REMOVE / KEEP — reason: <…>

### If flagged for a CVE — triage by real risk
- [ ] Severity (CVSS score + vector, not just label): <…>
- [ ] Surface: production | devDependency | build-only tool
- [ ] Reachability: is the vulnerable code path actually called? <yes/no/unknown>
- [ ] Exploitability: network-reachable + attacker-controlled input? <yes/no>
- [ ] Fix available? version <…> — patch | minor | breaking major
- → Decision: FIX NOW / SCHEDULE / OVERRIDE TRANSITIVE / ACCEPT (rationale) — <…>

### If flagged OUTDATED — assess before bumping
- [ ] Semver delta: patch | minor | major
- [ ] Changelog / migration guide reviewed for breaking changes
- [ ] Maintained? last release within abandonment threshold
- [ ] License unchanged in target version
- → Decision: bundle into safe batch / dedicated major batch / defer — <…>

### If flagged SUPPLY-CHAIN — verify trust
- [ ] Name is not a typosquat of a popular package
- [ ] Install/postinstall scripts reviewed (or `--ignore-scripts` viable)
- [ ] Maintainer/freshness signals normal (no surprise republish, recent maintainer change)
- [ ] Lockfile integrity hash present and unchanged; provenance present if available
- → Decision: TRUST / REPLACE / REMOVE / ESCALATE — <…>

### If flagged LICENSE — assess obligation
- [ ] License identifier and category (permissive / weak / strong copyleft / unknown)
- [ ] Production or dev dependency?
- [ ] On allowlist? On denylist?
- → Decision: OK / LEGAL REVIEW / REPLACE — <…>
