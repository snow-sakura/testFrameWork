---
name: genskills:dependency-audit
description: >
  Audit project dependencies for unused packages, outdated versions, duplicates,
  license conflicts, supply-chain risk, and bundle size impact. Triggers on: "check dependencies",
  "audit packages", "unused deps", "dependency audit", "outdated packages".
user-invocable: true
argument-hint: "[scope: all|unused|outdated|licenses|size|security|supply-chain] [--fix] [--monorepo]"
allowed-tools: "Read, Grep, Glob, Bash(npm *), Bash(npx *), Bash(pnpm *), Bash(yarn *), Bash(bun *), Bash(pip *), Bash(pip-audit*), Bash(pipdeptree*), Bash(poetry *), Bash(uv *), Bash(cargo *), Bash(go *), Bash(osv-scanner*), Bash(snyk *), Bash(depcheck*), Bash(knip*), Bash(license-checker*), Bash(git log*)"
genskills-version: "1.5.0"
genskills-category: "code-quality"
genskills-depends: []
---

# Dependency Audit

A senior engineer's playbook for keeping a project's dependency tree lean, current, legal, and trustworthy - covering unused packages, outdated versions, CVE triage, license compliance, supply-chain risk, and bundle weight.

## Core Principles

Internalize these before running any tool:

1. **Minimize the dependency surface.** Every dependency is code you did not write, cannot fully audit, and must maintain forever. The cheapest vulnerability is the one in a package you removed. Prefer the standard library, then a small focused package, then a framework - never the reverse.
2. **Audit before you upgrade.** Understand *why* a package is present, *what* pulls it in, and *what changed* before bumping a version. A blind `npm update` trades a known state for an unknown one.
3. **The lockfile is the truth.** `package.json` ranges describe intent; the lockfile describes reality. Audit, reproduce, and reason about the resolved versions in the lockfile - not the caret ranges in the manifest.
4. **Watch the transitive tree.** Most of your dependency weight, CVEs, and license exposure lives in packages you never named. A clean top level over a rotten transitive tree is a false sense of safety.
5. **Treat the registry as hostile.** Typosquats, hijacked maintainer accounts, and malicious post-install scripts are real and routine. New, recently-republished, or low-trust packages deserve scrutiny before they ever run on your machine or in CI.
6. **Upgrade in safe, reversible increments.** One concern per change, lowest risk first (security patches, then patch/minor, then majors one at a time), each verified by the test suite and revertable via a single commit.

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow any dependency policies documented there (approved licenses, pinned versions, banned packages)
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below)
- Note any organizational constraints: air-gapped registry, private mirror, allowlisted licenses, Dependabot/Renovate config (`.github/dependabot.yml`, `renovate.json`)

### Step 1: Detect Package Manager & Environment
Check for (in order):
- `bun.lockb` → Bun
- `pnpm-lock.yaml` → pnpm
- `yarn.lock` → Yarn (check `.yarnrc.yml` for Yarn 2+/Berry; the audit/outdated commands differ)
- `package-lock.json` → npm
- `requirements.txt` / `pyproject.toml` / `poetry.lock` / `uv.lock` → Python (pip/poetry/uv)
- `Cargo.toml` / `Cargo.lock` → Rust (cargo)
- `go.mod` / `go.sum` → Go

Also detect:
- Monorepo setup: multiple `package.json` files, `workspaces` field, `turbo.json`, `nx.json`, `lerna.json`, `pnpm-workspace.yaml`
- Lock file freshness and drift: `git log -1 --format=%cr -- <lockfile>`; warn if the lockfile is missing or out of sync with the manifest

### Step 2: Parse Arguments
Parse `$ARGUMENTS`:
- `all` - run every audit (default)
- `unused` - find unused dependencies only
- `outdated` - check for outdated packages only
- `licenses` - license compliance only
- `size` - bundle size analysis only
- `security` - vulnerability scan only
- `supply-chain` - typosquatting / install-script / trust analysis only
- `--fix` - automatically remove unused deps and apply safe (patch/minor, non-breaking security) updates
- `--monorepo` - audit all workspace packages

### Step 3: Run Audits

#### Unused Dependencies
- Cross-reference `dependencies` and `devDependencies` in package.json with actual imports
- Use Grep to find `import ... from '<pkg>'`, `require('<pkg>')`, and dynamic `import('<pkg>')` / `require.resolve('<pkg>')` patterns
- Prefer dedicated tooling over hand-rolled grep when available:
  - **depcheck** (`npx depcheck --json`) - finds unused deps and missing deps (imported but not declared)
  - **knip** (`npx knip`) - finds unused files, exports, and dependencies; best for modern TS/ESM projects
  - Python: **pip** + `pipdeptree` to map the tree; cross-reference with imports
- Check `peerDependencies` - these are expected to be provided by consumers, not imported directly
- **Do NOT flag (high false-positive sources):**
  - Packages only used in config files (babel/eslint/postcss/vite/swc plugins)
  - Packages used as CLI tools in `scripts` or invoked via `npx`
  - `@types/*` packages - check if the corresponding runtime package is used instead
  - Packages referenced in framework config (next.config.js, tailwind.config.js, etc.)
  - Packages loaded by string name (plugin systems, `require(variable)`)
- For monorepos, check usage across all workspace packages before flagging
- **Template:** `templates/triage-checklist.md`
  Per-finding triage checklist to confirm a flagged dependency is truly safe to remove or upgrade before acting.

#### Outdated Packages
```bash
npm outdated --json        # or: pnpm outdated --json / yarn outdated --json / bun outdated
pip list --outdated --format=json   # Python
cargo outdated               # Rust (cargo install cargo-outdated)
go list -u -m all            # Go
```
Categorize updates by semver delta:

| Category | Example | Risk | Action |
|---|---|---|---|
| **Patch** | 1.0.0 → 1.0.1 | Low | Safe to update; bundle into a single commit |
| **Minor** | 1.0.0 → 1.1.0 | Low-Medium | Usually safe; skim changelog for behavior changes |
| **Major** | 1.0.0 → 2.0.0 | High | Breaking changes likely; read migration guide, upgrade alone |
| **Deprecated** | any | Critical | Must migrate; no further fixes coming |

- For major updates, read the package's CHANGELOG / release notes / migration guide before bumping
- Flag packages > 2 major versions behind, or with no release in > 2 years (abandonment risk), as critical
- Distinguish *wanted* (satisfies current range) from *latest* (newest published) - the gap reveals how conservative the manifest ranges are

#### Security Vulnerabilities (CVE Triage)
Run the native scanner for the ecosystem, plus an ecosystem-agnostic scanner:
```bash
npm audit --json                 # npm
pnpm audit --json                # pnpm
yarn npm audit --json            # Yarn Berry  (classic: yarn audit --json)
pip-audit -f json                # Python (pip/poetry/uv)
cargo audit --json               # Rust (cargo install cargo-audit)
govulncheck ./...                # Go
osv-scanner --lockfile=<path>    # any ecosystem, OSV.dev database
snyk test --json                 # any ecosystem, requires auth
```

**Triage every finding - do not just report counts.** For each vulnerability assess:

| Factor | Question |
|---|---|
| **Severity** | CRITICAL / HIGH / MODERATE / LOW (use the CVSS score and vector, not just the label) |
| **Reachability** | Is the vulnerable code path actually called, or just present? A CVE in an unused code path is lower priority than its label suggests. |
| **Surface** | Production dependency vs. devDependency vs. build-only tool - a dev-only RCE is far lower risk than a prod one |
| **Exploitability** | Network-reachable with attacker-controlled input? Or only triggerable with trusted local input? |
| **Fix availability** | Is there a patched version? Is the fix a patch, minor, or breaking major? |

Severity ranking guidance: a HIGH CVE in a production, network-reachable, attacker-controlled path outranks a CRITICAL in a dev-only build tool. Triage by *real* risk, not the badge color.

For findings:
- Suggest the specific fix (`npm audit fix`, a targeted version bump, or an `overrides`/`resolutions` pin for a transitive dep)
- For unfixable findings, suggest: an override to a patched transitive version, a maintained fork, removing the dependency, or documenting an accepted risk with rationale
- **Template:** `templates/triage-checklist.md`
  Use the same triage checklist to record severity, reachability, and the decision for each CVE.

#### Outdated / Automated Tooling Awareness
- If `dependabot.yml` or `renovate.json` exists, note that automated PRs already cover routine bumps - focus the audit on what automation does *not* handle (major upgrades, security overrides, unused/license/supply-chain).
- If absent, recommend enabling **Dependabot** (security + version updates) or **Renovate** to keep the tree current going forward.

#### Duplicate Packages
```bash
npm ls --all 2>/dev/null | grep -E "deduped|invalid"
pnpm dedupe --check
yarn dedupe --check        # Yarn Berry
```
- Find multiple versions of the same package in the resolved tree (bundle bloat + state-sharing bugs)
- Identify which top-level deps pull in the conflicting versions
- Suggest `overrides` (npm), `resolutions` (yarn), or `pnpm.overrides` to collapse to one version

#### License Compliance
```bash
npx license-checker --summary --production    # npm/yarn
```
- Extract the license field from each dependency (`package.json`, `Cargo.toml`, Python classifiers/metadata)
- Classify:

| Category | Licenses | Risk |
|---|---|---|
| **Permissive** | MIT, ISC, BSD-2, BSD-3, Apache-2.0 | Low |
| **Weak Copyleft** | LGPL, MPL-2.0 | Medium - review linkage/usage |
| **Strong Copyleft** | GPL-2.0, GPL-3.0, AGPL-3.0, SSPL | High - may compel source disclosure |
| **No / Unknown License** | UNLICENSED, missing field, custom | High - legal risk, treat as "all rights reserved" |

- Flag strong copyleft and unknown licenses in **production** dependencies for legal review
- Honor the `licenseAllowlist` in `_config.json`; devDependencies generally carry less restrictive requirements
- Watch for license *changes* on upgrade (e.g. a package relicensing to SSPL/BSL in a new major) - this is a real and growing trap

#### Supply-Chain Risk
A package can be perfectly up-to-date, vulnerability-free, and still malicious. Assess trust:
- **Typosquatting**: flag dependencies whose names are one edit away from a popular package (`react-dom` vs `reactdom`, `lodahs`, `colour` vs `color`), or recently-added deps with low download counts impersonating well-known names
- **Install scripts**: enumerate packages with `preinstall`/`install`/`postinstall` lifecycle scripts - these run arbitrary code at install time. `npm ls` + inspecting each package's `scripts`, or `npm install --ignore-scripts` as a safer default. Treat unexpected install scripts as suspicious.
- **Maintainer & freshness signals**: brand-new packages, sudden version republishes, a single recent maintainer change, or a long-dormant package that suddenly publishes - all warrant a manual look before trusting
- **Provenance**: prefer packages publishing npm provenance / signed attestations where available
- **Integrity**: ensure the lockfile carries integrity hashes; a missing or changed integrity hash on an existing version is a red flag
- Recommend `npm config set ignore-scripts true` (or per-install `--ignore-scripts`) in CI for untrusted installs, and a private registry/proxy for high-security environments

#### Bundle Size Impact
- Identify the heaviest dependencies by install/bundle size (`npx -y package-size <pkg>`, or inspect a bundle analyzer report)
- Suggest lighter or built-in alternatives:

| Heavy Package | Lighter Alternative | Savings |
|---|---|---|
| `moment` | `dayjs` or `date-fns` | ~95% smaller |
| `lodash` | `lodash-es` (tree-shake) or native methods | ~90% smaller |
| `axios` | native `fetch` | 100% (built-in) |
| `uuid` | `crypto.randomUUID()` | 100% (built-in) |
| `chalk` | `picocolors` | ~90% smaller |
| `express` | `fastify` or `hono` | Varies |
| `node-fetch` | native `fetch` (Node 18+) | 100% (built-in) |
| `dotenv` | `--env-file` flag (Node 20+) | 100% (built-in) |

- Flag dependencies that are imported but only a small portion is used (tree-shaking / deep-import opportunity)

### Step 4: Generate Report

**Template:** `templates/dependency-audit-report.md`
The full audit report: security/CVE triage, unused, outdated, deprecated, duplicates, license concerns, supply-chain risk, bundle opportunities, copy-paste action list, and summary metrics.

Populate every section from the audit findings; omit a section only when its scope was not requested. Lead with the highest-risk findings (security, then supply-chain, then license).

### Step 5: Plan & Apply Fixes

Sequence changes for safety and reversibility - never a single sweeping change.

**Template:** `templates/upgrade-plan.md`
Ordered, batched upgrade plan grouping changes by risk (remove unused → security patches → patch/minor → majors one at a time) with verification and rollback notes for each batch.

If `--fix` is set, apply only the low-risk batches automatically:
```bash
npm uninstall <unused-packages>       # Remove high-confidence unused deps
npm update                            # Apply satisfying patch/minor updates
npm audit fix                         # Fix vulnerabilities without breaking changes
```
- Only remove high-confidence unused packages (those that passed the triage checklist)
- Only apply patch/minor and non-breaking security updates - **never** auto-apply majors or `npm audit fix --force`
- Re-run the relevant audits after each batch to confirm the fix and catch regressions
- Run the test suite between batches; commit each batch separately so any regression is bisectable and revertable
- Report exactly what changed

### Step 6: Follow-up
- Suggest `/genskills:security-audit` if critical/high vulnerabilities remain
- Suggest `/genskills:migrate` for major version upgrades with breaking changes
- Recommend enabling Dependabot/Renovate if not already present
- Suggest `/genskills:dead-code` to find unused code left behind by removed dependencies

---

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (this skill reads it; it does **not** create it):
- `scope`: "all" | "unused" | "outdated" | "licenses" | "size" | "security" | "supply-chain" - default audit scope
- `ignorePaths`: string[] - paths to skip when checking imports
- `ignorePackages`: string[] - packages to skip in the unused check (e.g. plugins loaded by string name)
- `licenseAllowlist`: string[] - allowed license identifiers (default: MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0)
- `licenseDenylist`: string[] - licenses that always fail the audit (e.g. AGPL-3.0, SSPL-1.0)
- `autoFix`: boolean - auto-remove unused and apply safe updates (default: false)
- `bundleSizeThreshold`: number - flag packages larger than N KB (default: 100)
- `severityThreshold`: "low" | "moderate" | "high" | "critical" - minimum CVE severity to report (default: "low")
- `allowInstallScripts`: boolean - whether install/postinstall scripts are tolerated without flagging (default: false)
- `abandonmentMonths`: number - flag packages with no release in N months (default: 24)
