# OWASP Top 10 (2021) Audit Checklist

Work top to bottom. Mark each item: `[x]` pass, `[!]` finding, `[-]` N/A.
Record `file:line` + CWE for every `[!]`.

## A01 — Broken Access Control  (CWE-284, 285, 639, 22)
- [ ] Every route/endpoint enforces authentication where required
- [ ] Object access checks ownership/tenant (no IDOR)
- [ ] Role/permission guards on privileged actions (no horizontal/vertical escalation)
- [ ] No path traversal: user input never concatenated into file paths
- [ ] CORS is not `*` for credentialed requests; allowlist enforced
- [ ] CSRF protection on all state-changing endpoints
- [ ] Deny-by-default: missing guard = denied, not allowed

## A02 — Cryptographic Failures  (CWE-327, 328, 759, 798)
- [ ] Passwords hashed with bcrypt/scrypt/argon2 (never MD5/SHA1/plain)
- [ ] No hardcoded keys/secrets in source
- [ ] PII/tokens encrypted at rest; HTTPS enforced in transit
- [ ] Cookies: `httpOnly`, `secure`, `sameSite`
- [ ] JWT: strong secret, explicit algorithm (no `alg:none`), expiry set
- [ ] No weak/legacy ciphers (DES, RC4, ECB mode)

## A03 — Injection  (CWE-89, 79, 78, 90, 643, 917)
- [ ] SQL: parameterized queries / ORM; no string concatenation
- [ ] NoSQL: no raw user objects in queries (operator injection)
- [ ] OS command: no user input in `exec`/`spawn`/`os.system`; use arg arrays
- [ ] XSS: output encoded; no unsafe `innerHTML`/`dangerouslySetInnerHTML`
- [ ] Template injection: no user input compiled into templates
- [ ] LDAP / XPath / header / log injection considered

## A04 — Insecure Design  (CWE-209, 256, 501, 522)
- [ ] Rate limiting on login/register/password-reset
- [ ] Account lockout / backoff after failed logins
- [ ] Business-logic limits (no negative quantities, price tampering)
- [ ] Threat model / abuse cases considered for critical flows

## A05 — Security Misconfiguration  (CWE-16, 548, 614)
- [ ] Debug mode off in production
- [ ] Security headers: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Permissions-Policy
- [ ] No default credentials
- [ ] Errors don't leak stack traces to users
- [ ] Directory listing disabled; GraphQL introspection off in prod

## A06 — Vulnerable & Outdated Components  (CWE-1104, 937)
- [ ] Dependency audit run (`npm audit` / `pip-audit` / `cargo audit` / `trivy`)
- [ ] No known-CVE versions in production deps
- [ ] No deprecated/unmaintained critical packages
- [ ] Lock file present and committed

## A07 — Identification & Authentication Failures  (CWE-287, 384, 521, 613)
- [ ] No hardcoded/default credentials
- [ ] Token expiry + refresh rotation; session fixation prevented
- [ ] Tokens in httpOnly cookies, not URLs or localStorage
- [ ] Password policy enforced; MFA on sensitive actions
- [ ] OAuth: `state` param + strict redirect-URI validation

## A08 — Software & Data Integrity Failures  (CWE-502, 829, 494)
- [ ] No insecure deserialization (`pickle.loads`, `yaml.load`, Java `readObject`)
- [ ] Webhooks verify signatures before processing
- [ ] CI/CD artifacts integrity-checked; auto-update verifies signatures
- [ ] Third-party scripts use SRI / pinned versions

## A09 — Security Logging & Monitoring Failures  (CWE-117, 532, 778)
- [ ] Auth events logged (login, logout, failures, permission changes)
- [ ] No PII/secrets in logs (passwords, tokens, SSNs, cards)
- [ ] Errors don't expose sensitive data to clients
- [ ] Log files have restricted access

## A10 — Server-Side Request Forgery (SSRF)  (CWE-918)
- [ ] User-supplied URLs validated against an allowlist
- [ ] Internal/metadata IP ranges blocked (169.254.169.254, 10/8, 127/8, 192.168/16)
- [ ] Redirect targets validated
- [ ] URL-based uploads / imports / webhooks SSRF-hardened
