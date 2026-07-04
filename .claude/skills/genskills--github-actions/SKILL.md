---
name: genskills:github-actions
description: >
  Generate and fix GitHub Actions workflows - CI/CD, matrix builds, reusable
  workflows, composite actions, OIDC cloud auth, security hardening.
  Triggers on: "github actions", "github workflow", "CI pipeline", "CD pipeline",
  "create workflow", "actions yaml".
user-invocable: true
argument-hint: "[type] - e.g., 'ci' or 'deploy' or 'release' or 'full'"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(gh *), Bash(git *), Bash(npm *), Bash(act *), Bash(actionlint *), Bash(yamllint *)"
genskills-version: "1.5.0"
genskills-category: "devops"
genskills-depends: []
---

# GitHub Actions

A CI/CD engineer's playbook for authoring, hardening, and debugging GitHub Actions workflows - from a first CI run to multi-environment deployments with OIDC cloud auth and reusable workflow libraries.

## Core Principles

Internalize these before writing a single line of YAML:

1. **Pin actions to a full commit SHA.** Tags and branches are mutable; a compromised tag re-point is a supply-chain attack. Pin `uses:` to the 40-char SHA and annotate with the human tag (`@b4ffde6... # v4.1.1`). Use Dependabot to bump pins.
2. **Least-privilege `GITHUB_TOKEN`.** Default the repo/workflow to `permissions: {}` (deny all), then grant the narrowest scope each job needs (`contents: read`, `id-token: write`, etc.). Never leave the implicit read/write default in place.
3. **Cache aggressively, invalidate correctly.** Cache dependencies keyed on the lockfile hash. A cache that never invalidates is a correctness bug; a cache that never hits is wasted minutes.
4. **Fail fast, surface everything.** Set `timeout-minutes` on every job so hung runs do not burn an hour. Use `concurrency` to cancel superseded runs, but set `fail-fast: false` on matrices so one leg's failure does not hide the others.
5. **No secrets in logs, ever.** Pass secrets via `secrets`/`env`, never interpolate them into `run:` strings that get echoed. Untrusted input (PR titles, branch names, issue bodies) must never be interpolated directly into a `run:` shell line - it is a script-injection vector. Assign to an `env:` var and reference `"$VAR"` instead.
6. **Prefer OIDC over long-lived secrets.** For cloud deploys (AWS/GCP/Azure) and npm publishing, use short-lived OIDC tokens (`id-token: write`) instead of storing static credentials as repo secrets.

---

## Process

### Step 0: Load Context
- Check `CLAUDE.md` for CI/CD conventions, deployment targets, required checks, branch protection rules
- Check `${CLAUDE_SKILL_DIR}/_config.json` for preferences (see Configuration below)
- Inventory existing `.github/workflows/` and `.github/actions/` - never overwrite without asking; prefer editing
- Note org-level reusable workflows (often in `<org>/.github`) that should be called instead of duplicated

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- `ci` - continuous integration (lint, type-check, test, build)
- `deploy` - deployment pipeline (environments, OIDC, approvals)
- `release` - release automation (tags, notes, publish)
- `pr-checks` - PR validation (labels, size, conventional commits)
- `scheduled` - cron-based tasks (dependency updates, audits)
- `reusable` - extract shared logic into a reusable workflow / composite action
- `full` - generate all applicable workflows
- `fix` - diagnose and repair an existing broken workflow

### Step 2: Detect Project Stack
- Language and runtime version (Node.js 20, Python 3.12, Go 1.22, .NET 8, etc.)
- Package manager and lockfile (`package-lock.json`, `pnpm-lock.yaml`, `poetry.lock`, `go.sum`)
- Test framework and command; build command and output directory
- Deployment target (Vercel, AWS, GCP, Azure, Docker registry, npm, GitHub Pages)
- Monorepo structure - affects matrix, path filters, and `paths`/`paths-ignore` triggers

### Step 3: Generate Workflows

#### Workflow Syntax Essentials
A workflow is `name` + `on` (triggers) + optional `permissions`/`concurrency`/`env` + `jobs`. Each job runs on a `runs-on` runner, has `steps` (either `uses:` an action or `run:` a shell command), and may declare `needs:` (dependencies), `if:` (conditions), `strategy.matrix`, `outputs`, and `environment`.

#### Triggers (`on`)
- `push` / `pull_request` - scope with `branches`, `tags`, `paths`, `paths-ignore`
- `pull_request_target` - runs in the base repo's context with secrets; **dangerous** with untrusted PRs - never check out and execute PR head code under it
- `workflow_dispatch` - manual runs with typed `inputs` (`choice`, `boolean`, `string`, `environment`)
- `workflow_call` - makes the workflow reusable (see Reusable Workflows)
- `schedule` - cron (`- cron: '0 6 * * 1'`); note schedules can drift under load and are disabled on inactive repos
- `repository_dispatch` / events like `release`, `issues`, `label`

#### CI Workflow
**Template:** `templates/ci.yml`
Hardened lint -> test (matrix) -> build pipeline with pinned SHAs, least-privilege per-job permissions, dependency caching, and artifact upload.

Tailor to detected stack:
- **Python**: `actions/setup-python`, pip/poetry cache, `pytest`, `ruff`
- **Go**: `actions/setup-go` (`cache: true`), `go test ./...`, `golangci-lint`
- **Rust**: `dtolnay/rust-toolchain`, `Swatinem/rust-cache`, `cargo test`, `clippy`
- **.NET**: `actions/setup-dotnet`, `dotnet test`

#### Matrix Builds
```yaml
strategy:
  fail-fast: false              # let every leg report, don't cancel siblings
  max-parallel: 4
  matrix:
    os: [ubuntu-latest, windows-latest, macos-latest]
    node: [18, 20, 22]
    include:                    # add a one-off combination
      - os: ubuntu-latest
        node: 20
        coverage: true
    exclude:                    # prune unwanted combinations
      - os: macos-latest
        node: 18
```
Reference matrix values as `${{ matrix.os }}`. Gate steps with `if: matrix.coverage`.

#### Reusable Workflows
**Template:** `templates/reusable-workflow.yml`
A `workflow_call` workflow with typed `inputs`, explicit `secrets`, and `outputs` - call it from many repos to centralize CI logic.

Call it from a consumer:
```yaml
jobs:
  ci:
    uses: my-org/.github/.github/workflows/reusable-workflow.yml@v1
    with: { node-version: 20, run-build: true }
    secrets: inherit            # or pass individual secrets explicitly
```

#### Composite Actions
**Template:** `templates/composite-action.yml`
Bundle a repeated step sequence (`runs.using: composite`) into one local action at `.github/actions/<name>/action.yml`, referenced with `uses: ./.github/actions/<name>`.

Reusable workflow vs. composite action: a **reusable workflow** packages whole jobs (runners, matrices, environments); a **composite action** packages steps that run inside one job. Reach for composite when you just need to DRY up a step sequence.

#### Caching
```yaml
- uses: actions/cache@<sha>     # v4
  with:
    path: ~/.npm
    key: ${{ runner.os }}-npm-${{ hashFiles('**/package-lock.json') }}
    restore-keys: ${{ runner.os }}-npm-
```
Most setup actions cache for you (`actions/setup-node` with `cache: npm`). Key on the **lockfile hash** so the cache invalidates on dependency changes; use `restore-keys` for partial-hit fallback. Caches are scoped per-branch with read-down from the default branch; they expire after 7 days of no access and share a per-repo size cap.

#### Artifacts
```yaml
- uses: actions/upload-artifact@<sha>   # v4
  with: { name: build, path: dist/, retention-days: 7 }
# in a later job:
- uses: actions/download-artifact@<sha>  # v4
  with: { name: build }
```
v4 artifacts are immutable and not mergeable across matrix legs - give each leg a unique `name` (e.g. `coverage-${{ matrix.os }}`). Use `actions/upload-artifact/merge` if you must combine.

#### Concurrency
```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true      # false for deploy/release to avoid mid-deploy cancel
```
Cancel superseded PR/CI runs to save minutes; **do not** cancel in-progress deploys or releases - a half-cancelled deploy is worse than a queued one.

#### Deploy Workflow + OIDC
Prefer OIDC (short-lived tokens) over stored cloud credentials:
```yaml
permissions:
  contents: read
  id-token: write               # required to mint the OIDC token
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production      # gates on environment protection rules / approvals
    steps:
      - uses: aws-actions/configure-aws-credentials@<sha>  # v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/gha-deploy
          aws-region: us-east-1
      # GCP: google-github-actions/auth@<sha> with workload_identity_provider
      # Azure: azure/login@<sha> with client-id + tenant-id + subscription-id
```
Configure a trust policy on the cloud side that restricts the OIDC subject to your repo/branch/environment (e.g. `repo:org/name:ref:refs/heads/main`). Use GitHub **Environments** for required reviewers, wait timers, and environment-scoped secrets.

#### Release Workflow
**Template:** `templates/release.yml`
Tag-triggered build + GitHub Release with generated notes + npm publish via OIDC provenance.

#### Other Workflows
- **PR Checks** - `amannn/action-semantic-pull-request@<sha>` for conventional-commit titles; label/size gates
- **Scheduled** - cron dependency audits, stale-issue sweeps, `npm audit`

### Step 4: Security Hardening Checklist
- [ ] All `uses:` pinned to full SHA with a `# vX.Y.Z` comment
- [ ] `permissions: {}` at top, minimal grants per job
- [ ] OIDC (`id-token: write`) instead of long-lived cloud/npm secrets where possible
- [ ] No untrusted input (`github.event.*.title`, branch names) interpolated into `run:` - route through `env:`
- [ ] No `pull_request_target` checking out + executing PR head code
- [ ] `timeout-minutes` on every job; `concurrency` configured
- [ ] Third-party actions reviewed; prefer first-party `actions/*` or vendored composite actions
- [ ] Secrets never `echo`ed; mask dynamic secrets with `::add-mask::`
- [ ] Restrict workflow token defaults org-wide to read-only in repo settings

### Step 5: Self-Hosted Runners
- Use **ephemeral** runners (fresh VM/container per job) - persistent runners leak state and secrets between jobs
- **Never** run self-hosted runners on public repos accepting fork PRs - forks can execute arbitrary code on your infra
- Scope with labels (`runs-on: [self-hosted, linux, gpu]`); use runner groups to limit which repos can target them
- Keep the runner agent and host patched; isolate network egress

### Step 6: Validate
- YAML syntax: `yamllint` or `actionlint .github/workflows/` (catches expression/context errors and shellcheck issues in `run:`)
- Local dry-run: `act -n` (lists jobs) or `act push` (runs in Docker; not 1:1 with GitHub but catches gross errors)
- Verify referenced actions exist at the pinned SHA; verify `npm run` scripts exist in `package.json`
- Confirm every required secret/variable is documented

### Step 7: Debugging Failed Runs
- `gh run list --workflow ci.yml` then `gh run view <id> --log-failed` - jump straight to failed steps
- Re-run with diagnostics: set repo secrets `ACTIONS_RUNNER_DEBUG=true` and `ACTIONS_STEP_DEBUG=true`, then `gh run rerun <id> --failed`
- `gh run watch <id>` - live-tail an in-progress run
- Common failures: cache key never hits (lockfile path wrong); permission denied (missing `permissions` grant); secret empty in fork PR (secrets withheld from forks by design); flaky matrix leg (add `continue-on-error` only to triage, then fix); expression evaluated as literal (`${{ }}` missing or wrong context)
- For a stuck job, check `timeout-minutes` fired vs. a deadlocked external dependency

### Step 8: Report
```
## GitHub Actions Workflows Generated

### Workflows
- ci.yml - Lint -> Test (matrix 18/20/22) -> Build, hardened + cached
- release.yml - Tag-triggered Release + npm publish via OIDC

### Triggers
- Push to main: CI
- Pull request: CI only
- Tag v*: Release
- Manual: Deploy (workflow_dispatch, environment choice)

### Required Secrets / Variables
- (prefer OIDC) AWS_ROLE_ARN / GCP_WIP - cloud auth
- NPM_TOKEN - only if not using npm OIDC trusted publishing

### Setup
1. Add secrets/variables in GitHub -> Settings -> Secrets and variables -> Actions
2. Set default workflow token to read-only (Settings -> Actions -> General)
3. Configure OIDC trust policy on the cloud provider
4. Add branch protection requiring CI to pass

### Next Steps
- Enable Dependabot for actions to keep SHA pins fresh
- Configure deployment environments with required reviewers
- Add status badges to README
```

---

## Configuration

Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (do not create it; document only):
- `runner`: string - "ubuntu-latest" | "self-hosted" (default: "ubuntu-latest")
- `deployTarget`: string - "vercel" | "aws" | "gcp" | "azure" | "docker" | "npm"
- `testMatrix`: boolean - test across multiple runtime versions (default: true)
- `cacheStrategy`: string - "npm" | "pnpm" | "yarn" | "pip" | "go" (default: auto-detect)
- `skipCIPatterns`: string[] - file patterns that skip CI (default: ["*.md", "docs/**"])
- `pinActions`: "sha" | "tag" - action pinning policy (default: "sha")
- `useOIDC`: boolean - prefer OIDC over stored secrets for cloud/npm auth (default: true)
- `defaultPermissions`: "none" | "read" - baseline `GITHUB_TOKEN` scope (default: "none")
