---
name: genskills:deploy
description: >
  Guide safe deployment workflows - pre-flight checks, build verification,
  zero-downtime release strategies (blue-green, canary, rolling), smoke tests,
  and rollback. User-invocable only for safety. Triggers on: "deploy",
  "ship to production", "release", "roll out", "promote to prod".
user-invocable: true
disable-model-invocation: true
argument-hint: "[environment: staging|production] [strategy: rolling|canary|blue-green]"
allowed-tools: "Read, Grep, Glob, Bash(git status), Bash(git fetch*), Bash(git log*), Bash(git rev-parse*), Bash(git tag*), Bash(npm run *), Bash(npm test*), Bash(npm audit*), Bash(npm ci*), Bash(npx *), Bash(pnpm *), Bash(yarn *), Bash(pip audit*), Bash(vercel *), Bash(netlify *), Bash(fly *), Bash(flyctl *), Bash(docker *), Bash(kubectl *), Bash(helm *), Bash(aws *), Bash(gcloud *), Bash(terraform *), Bash(gh *), Bash(curl *)"
genskills-version: "1.5.0"
genskills-category: "workflow"
genskills-depends: []
---

# Deploy

A release engineer's playbook for shipping code safely - from a single Vercel preview to a multi-region canary rollout on Kubernetes. The goal is not just to deploy, but to deploy in a way that is reversible, observable, and low-blast-radius.

**Note**: This skill is user-invocable only (not auto-triggered) for safety. Every command that mutates a remote environment requires explicit user confirmation. Production deploys require double confirmation.

## Core Principles

Internalize these before touching any environment:

1. **Every deploy must be reversible.** Know the rollback command *before* you ship. A deploy you cannot undo is a gamble, not a release. Capture the current version/revision/digest first.
2. **Verify before you promote.** A green CI build is necessary but not sufficient. Smoke-test the artifact in a staging environment that mirrors production before promoting it.
3. **Minimize blast radius.** Prefer strategies that expose a new version to a fraction of traffic first (canary, blue-green) over flipping 100% of traffic at once. A bug should hurt 1% of users, not all of them.
4. **Zero-downtime by default.** Use rolling updates, health-gated readiness, and connection draining so users never see an error during a release. Never `stop && start`.
5. **Production is sacred.** Confirm explicitly, deploy from the right branch/tag, and never deploy on Friday afternoon or during an active incident unless the deploy *is* the fix.
6. **Observe the release, don't fire-and-forget.** A deploy is not "done" when the CLI exits 0. It is done when error rates, latency, and saturation are confirmed nominal in the post-deploy window.

---

## Process

### Step 0: Load Project Context

- Read `CLAUDE.md` at the project root - follow any deployment runbook, environment names, or release approval process documented there.
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see [Configuration](#configuration)).
- Identify the deploy platform, the environments that exist (dev/staging/prod, regions), and the promotion path between them.
- Note the observability stack (Datadog, Sentry, CloudWatch, Grafana, New Relic) - you will need it for Step 6.

### Step 1: Resolve Target & Strategy

Parse `$ARGUMENTS`:
- **Environment**: `staging` (default) or `production`. Production requires double confirmation.
- **Strategy**: `rolling` (default), `canary`, or `blue-green`. If unspecified, infer from the platform (serverless platforms are effectively blue-green; k8s defaults to rolling).

Confirm the resolved target and strategy back to the user before proceeding.

### Step 2: Pre-flight Checks

Run each and report pass/fail. **If any check fails, stop and report. Do NOT proceed.**

**Template:** `templates/preflight-checklist.md`
Copy-paste pre-deploy gate covering git state, tests, build, security, and migrations - fill it in per release.

- [ ] **Clean working tree** - `git status --porcelain` returns empty
- [ ] **Correct ref** - on the release branch/tag, not a random feature branch; for prod, ideally a tagged release (`git describe --tags`)
- [ ] **Up to date with remote** - `git fetch && git rev-parse HEAD` matches `origin/<branch>`
- [ ] **Tests green** - `npm test` / `pytest` / `go test ./...` (skip only if `requireTests: false`)
- [ ] **Build succeeds locally** - `npm run build` or platform build, with the *production* env/config
- [ ] **No high/critical vulns** - `npm audit --audit-level=high` / `pip audit`
- [ ] **Migrations reviewed** - DB migrations are backward-compatible (additive); destructive changes are split across releases (expand → migrate → contract)
- [ ] **Env/secrets present** - required env vars and secrets exist in the target environment
- [ ] **Changelog / release notes ready** - cross-link: `/genskills:changelog-gen` and `/genskills:release-notes`

### Step 3: Identify Deploy Method

Detect in this order (prefer explicit project scripts over inferred platform commands):

| Signal | Platform | Deploy command |
| --- | --- | --- |
| `deploy` / `deploy:staging` / `deploy:prod` in `package.json` | **Project script (prefer)** | `npm run deploy:<env>` |
| `vercel.json` / `.vercel/` | **Vercel** | `vercel` (preview) / `vercel --prod` |
| `netlify.toml` | **Netlify** | `netlify deploy` / `netlify deploy --prod` |
| `fly.toml` | **Fly.io** | `fly deploy` |
| `Dockerfile` / `docker-compose.yml` | **Docker** | `docker build` + registry push + run |
| k8s manifests / `kustomization.yaml` | **Kubernetes** | `kubectl apply` / `kubectl rollout` |
| `Chart.yaml` | **Helm** | `helm upgrade --install` |
| `samconfig.toml` / CDK / CloudFormation | **AWS** | `sam deploy` / `cdk deploy` / `aws cloudformation deploy` |
| `app.yaml` / `gcloud` config | **Google Cloud** | `gcloud app deploy` / `gcloud run deploy` |
| `terraform/` / `*.tf` | **Terraform** | `terraform plan` → `terraform apply` |
| `.github/workflows/deploy*` | **GitHub Actions** | `gh workflow run deploy.yml` |
| `Procfile` | **Heroku** | `git push heroku main` |

### Step 4: Capture Rollback Anchor (BEFORE deploying)

Record the current good state so you can revert instantly:

```bash
# Generic
git rev-parse HEAD > /tmp/deploy-prev-sha            # current SHA
git describe --tags --abbrev=0 > /tmp/deploy-prev-tag

# Vercel - note current production deployment
vercel ls --prod | head -3

# Kubernetes - rollout history gives revision numbers
kubectl rollout history deployment/<name>

# Docker - the currently-running image digest
docker inspect <container> --format '{{.Image}}'

# Fly - current release version
fly releases --app <app> | head -3
```

**Template:** `templates/rollback-runbook.md`
Per-platform rollback commands plus a decision tree for when to roll back vs. roll forward vs. feature-flag off.

### Step 5: Execute Deploy

**Always confirm the exact command with the user before running it.** For `production`, show the command and ask: *"Are you sure you want to deploy to PRODUCTION?"*

Choose the rollout per strategy:

#### Rolling (default for k8s / fleets)
Replace instances incrementally, gated on readiness probes. No downtime, gradual exposure.
```bash
# Kubernetes
kubectl set image deployment/<name> <container>=<image>:<tag>
kubectl rollout status deployment/<name> --timeout=120s   # blocks until healthy
# maxSurge/maxUnavailable in the Deployment spec control pace
```

#### Blue-Green (atomic cutover, instant rollback)
Stand up the new version (green) alongside the old (blue), smoke-test green, then flip the router. Rollback is flipping back.
```bash
# k8s via service selector
kubectl apply -f green-deployment.yaml
kubectl rollout status deployment/<name>-green
# (run smoke tests against green's internal endpoint)
kubectl patch service <name> -p '{"spec":{"selector":{"version":"green"}}}'
# Serverless platforms (Vercel/Netlify) are inherently blue-green: each deploy is
# an immutable build; "promote to production" is the atomic flip.
```

#### Canary (graduated traffic, lowest blast radius)
Route a small slice of traffic to the new version, watch metrics, then ramp 5% → 25% → 50% → 100%.
```bash
# Argo Rollouts / service mesh weight, or two deployments + weighted Ingress
kubectl argo rollouts set image <rollout> app=<image>:<tag>
kubectl argo rollouts promote <rollout>     # advance to next step after metrics pass
# AWS: CodeDeploy canary, or ALB weighted target groups
```

For **Terraform/IaC**, always `plan` and have the user review the diff before `apply`.

### Step 6: Smoke Test & Post-deploy Verification

Do not declare success until the running deployment is verified.

**Template:** `templates/smoke-test.sh`
Parameterized smoke-test script: probes health endpoint, checks status code/latency/body, and exits non-zero to gate the release (CI- and rollback-friendly).

- Confirm the platform reports a healthy/ready state (`kubectl rollout status`, `vercel inspect`, `fly status`).
- Hit the health/readiness endpoint and a couple of critical user paths:
  ```bash
  curl -fsS -o /dev/null -w "%{http_code} %{time_total}s\n" https://<url>/healthz
  ```
- Watch the **post-deploy observation window** (default 5 min, see config): error rate, p95 latency, CPU/memory saturation, and any new exceptions in Sentry/Datadog.
- Compare against the pre-deploy baseline. A canary should be *auto-rolled-back* if metrics regress.

### Step 7: Roll Back If Needed

If smoke tests fail or metrics regress, roll back immediately - do not debug in production with a broken release live:

```bash
kubectl rollout undo deployment/<name>                 # k8s -> previous ReplicaSet
vercel rollback <previous-deployment-url>              # Vercel
fly releases --app <app>; fly deploy --image <prev>    # Fly
helm rollback <release> <previous-revision>            # Helm
git revert <sha> && <redeploy>                         # git-push-based platforms
```

Prefer a **feature flag kill-switch** over a redeploy when the bad behavior is gated behind a flag - it is faster and surgical. Cross-link: `/genskills:debug` to find the root cause once traffic is safe.

### Step 8: Report

```
## Deployment Report

### Target: <staging | production>   Strategy: <rolling | canary | blue-green>
### Method: <Vercel | k8s | Docker | ...>
### Status: SUCCESS / ROLLED BACK / FAILED

### Released
- Ref/Tag: <git tag or sha>
- Image/Build: <digest or build id>
- URL: https://...

### Pre-flight
- [x] Tests / [x] Build / [x] Clean tree / [x] Audit / [x] Migrations

### Smoke Test
- /healthz -> 200 (123ms)
- critical path -> OK

### Observation Window (5 min)
- Error rate: nominal | regressed
- p95 latency: <baseline ±%>

### Rollback
- Anchor: <previous tag/revision>
- Command: <exact platform rollback command>

### Monitoring
- Logs: <platform log command>
- Dashboard: <link>
```

---

## Platform Quick Reference

**Vercel / Netlify (serverless, immutable builds)**
- Every build is immutable; "deploy" creates a preview, "promote" flips production. Rollback = re-promote a prior deployment. No partial rollout natively (use edge config / flags for canary behavior).

**Docker**
- `docker build -t <repo>:<tag> .` → push to registry → `docker run`/compose up with the new tag. Tag with the git SHA, never rely on `latest` in production. Keep the previous tag for instant rollback.

**Kubernetes**
- Readiness probes gate rolling updates. `kubectl rollout status` blocks until healthy; `kubectl rollout undo` reverts. Use `maxSurge`/`maxUnavailable`, PodDisruptionBudgets, and `preStop` + `terminationGracePeriodSeconds` for connection draining (zero-downtime).

**Fly.io**
- `fly deploy` does a rolling release by default (`--strategy bluegreen` / `canary` available). `fly status` and `fly releases` for state; redeploy a prior image to roll back.

**AWS**
- ECS/CodeDeploy support blue-green and canary natively; Lambda aliases + weighted routing give canary for free. Always `cloudformation deploy --no-execute-changeset` to review the change set, or `sam deploy` with a changeset confirmation.

**Terraform**
- Infra is not app code: `plan` is mandatory, the diff must be human-reviewed, and `apply` should target a workspace per environment. State drift = stop and reconcile before deploying.

---

## Configuration

Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences:

- `defaultEnvironment`: `"staging" | "production"` - default deploy target when `$ARGUMENTS` omits it (default: `"staging"`)
- `defaultStrategy`: `"rolling" | "canary" | "blue-green"` - default rollout strategy (default: `"rolling"`)
- `deployScript`: string - custom deploy command override that bypasses platform detection (default: `null`)
- `requireTests`: boolean - require all tests to pass before deploy (default: `true`)
- `requireCleanWorkdir`: boolean - require no uncommitted changes (default: `true`)
- `requireProdConfirmation`: boolean - demand explicit double confirmation for production (default: `true`)
- `healthCheckUrl`: string - URL probed by the smoke test (default: `null`, derived from deploy output)
- `observationWindowMinutes`: number - minutes to watch metrics post-deploy before declaring success (default: `5`)
- `autoRollbackOnSmokeFail`: boolean - automatically roll back if the smoke test exits non-zero (default: `false`)

---

## Related Skills

- `/genskills:ci-fix` - when the pre-flight build or CI pipeline is failing
- `/genskills:changelog-gen` and `/genskills:release-notes` - prepare release artifacts before shipping
- `/genskills:debug` - investigate a regression surfaced by a deploy, safely, after rollback
- `/genskills:security-audit` - deeper check than `npm audit` when the dependency gate trips
