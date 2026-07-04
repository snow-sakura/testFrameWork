# Security Audit Report

**Target:** <file / directory / "full project">
**Date:** <YYYY-MM-DD>
**Auditor:** <name / automated>
**Scope:** <focus areas: owasp | secrets | infra | supply-chain | all>
**Commit / Ref:** <git SHA or branch>

---

## Executive Summary

<2-4 sentence overview: overall posture, most urgent finding, whether the
target is safe to deploy. Lead with the worst news.>

| Severity | Count | Must-fix before release? |
|----------|-------|--------------------------|
| Critical | N     | Yes                      |
| High     | N     | Yes                      |
| Medium   | N     | Recommended              |
| Low      | N     | Backlog                  |

Files scanned: N | Secret patterns checked: N | Dependencies audited: N | Tools run: <list>

---

## Critical Vulnerabilities

> Actively exploitable, data-breach or RCE risk. Fix immediately and rotate any exposed credentials.

- **[CRITICAL] [CWE-89] [OWASP A03] `file:line`** — SQL injection via string concatenation
  - **Evidence:** `db.query("SELECT * FROM users WHERE id = " + req.params.id)`
  - **Impact:** Full read/write access to the database; data exfiltration.
  - **Fix:** Use parameterized queries — `db.query('SELECT * FROM users WHERE id = $1', [id])`
  - **Verify:** Re-run injection payload (`1 OR 1=1`) and confirm it is treated as a literal.

## High Risk

> Exploitable with some effort; significant impact.

- **[HIGH] [CWE-79] [OWASP A03] `file:line`** — Stored XSS via `dangerouslySetInnerHTML`
  - **Fix:** Sanitize with `DOMPurify.sanitize(html)` or render as text.

## Medium Risk

> Requires specific preconditions; moderate impact.

- **[MEDIUM] [CWE-352] [OWASP A01] `file:line`** — Missing CSRF token on state-changing POST.
  - **Fix:** Enable CSRF middleware and validate the token server-side.

## Low Risk / Informational

- **[LOW] [OWASP A05] `file:line`** — Missing `X-Content-Type-Options: nosniff` header.

---

## Dependency Vulnerabilities

| Package@Version | Severity | CVE / Advisory | Fixed In | Direct/Transitive | Action |
|-----------------|----------|----------------|----------|-------------------|--------|
| lodash@4.17.15  | High     | CVE-2021-23337 | 4.17.21  | Direct            | `npm install lodash@4.17.21` |

Tool output: `npm audit` / `pip-audit` / `cargo audit` / `trivy fs .` — <summary>

---

## Secrets & Credentials

- **N potential secrets found** (values redacted below):
  - `[CWE-798] file:line` — <type, e.g. AWS access key> — **Rotate immediately**, then remove from source + history.
- `.gitignore` coverage: complete / **missing**: `<patterns>`
- `.env.example` contains real values: yes / no
- Secrets in git history: `git log --all -p -S '<token-fragment>'` — <findings>

---

## Infrastructure & Configuration

- Docker: runs as root / non-root; secrets in build args: yes / no; base image CVEs: <count>
- Security headers present: CSP / HSTS / X-Frame-Options / Permissions-Policy — <which missing>
- Cookie flags: `httpOnly` / `secure` / `sameSite` — <which missing>
- TLS: HTTPS enforced; minimum version <TLS 1.2+>

---

## Supply Chain

- Postinstall scripts in dependencies: N (<packages>)
- Lock file integrity: consistent / missing hashes
- GitHub Actions pinned to SHA: yes / no
- Dependency-confusion / typosquat risks: <findings>

---

## Recommendations (Prioritized)

1. **[Quick fix]** Rotate the exposed credential and move it to a secret manager.
2. **[Quick fix]** Convert raw SQL to parameterized queries.
3. **[Moderate]** Add authorization middleware to admin routes.
4. **[Significant]** Roll out a Content-Security-Policy across the application.

## Follow-up

- Run `/genskills:test-generator` to add security regression tests for each fixed finding.
- Run `/genskills:code-review` on the remediation PR.
- Re-audit after fixes: `/genskills:security-audit --changed`
