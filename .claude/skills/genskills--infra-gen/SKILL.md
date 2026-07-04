---
name: genskills:infra-gen
description: >
  Generate Infrastructure as Code - Terraform/OpenTofu, Pulumi, AWS CDK,
  CloudFormation. Triggers on: "infra", "terraform", "opentofu", "infrastructure",
  "pulumi", "cloudformation", "cdk", "IaC", "provision cloud".
user-invocable: true
argument-hint: "[provider] [pattern] - e.g., 'aws serverless-api' or 'gcp static-site'"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(terraform *), Bash(tofu *), Bash(pulumi *), Bash(aws *), Bash(gcloud *), Bash(az *), Bash(cdk *), Bash(tflint *), Bash(tfsec *), Bash(checkov *), Bash(infracost *)"
genskills-version: "1.5.0"
genskills-category: "devops"
genskills-depends: []
---

# Infra Gen

A platform engineer's playbook for generating Infrastructure as Code that is
declarative, reproducible, and safe to apply - from a single bucket to a
multi-environment fullstack deployment.

## Core Principles

Internalize these before generating a single resource:

1. **Declarative and idempotent.** Describe desired state, not steps. Applying the
   same config twice with no input change must be a no-op. Never embed imperative
   `local-exec` glue where a resource exists.
2. **Remote state with locking.** State holds resource IDs and sometimes secrets -
   it never belongs in git. Use a versioned, encrypted remote backend with a lock
   (S3+DynamoDB, GCS, azurerm blob lease, or Terraform Cloud) so concurrent applies
   cannot corrupt it.
3. **Least privilege everywhere.** IAM roles, security groups, and network rules
   grant exactly what is needed and nothing more. No `*:*`, no `0.0.0.0/0` on
   anything but intentional public ingress.
4. **Immutable infrastructure.** Replace, do not mutate. Bake images/artifacts and
   roll forward; treat servers as cattle. Avoid in-place hand edits that cause drift.
5. **Plan before apply.** Every change is reviewed as a plan first. A plan that
   shows unexpected destroys is a stop-the-line event. Save the plan and apply
   exactly that artifact.
6. **Secrets out of code and state-aware.** No credentials in `.tf`, `.tfvars`, or
   committed files. Source secrets from a manager (Secrets Manager, SSM, Vault,
   Doppler) and mark sensitive outputs `sensitive = true`.

---

## Process

### Step 0: Load Project Context

- Check for `CLAUDE.md` at the project root - it may document the cloud provider,
  chosen IaC tool, region conventions, naming standards, or account structure.
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration).
- Detect existing IaC: presence of `*.tf`, `Pulumi.yaml`, `cdk.json`,
  `template.yaml`/`*.cfn.yaml`, or `.terraform/` tells you the tool and conventions
  already in play - match them rather than introducing a second tool.
- Identify the target: cloud provider, account/project layout, and whether this is
  greenfield or an addition to existing infrastructure.

### Step 1: Parse Arguments

Parse `$ARGUMENTS`:
- `$0` = cloud provider: `aws`, `gcp`, `azure`, `vercel`, `fly`, `railway`
- `$1` = pattern: `serverless-api`, `static-site`, `container-service`, `fullstack`,
  `database`, `cdn`, `queue`, `network`
- `--tool` = IaC tool: `terraform` (default), `opentofu`, `pulumi`, `cdk`, `cloudformation`
- `--env` = environments: `dev`, `staging`, `prod` (repeatable)
- `--region` = override default region

If provider or pattern is missing and cannot be inferred from context, ask.

### Step 2: Detect Project Needs

Determine the infrastructure surface required:
- **Compute**: serverless (Lambda/Cloud Functions/Functions), containers
  (ECS/Cloud Run/Container Apps), VM, or static hosting.
- **Database**: PostgreSQL, MySQL, MongoDB, DynamoDB, Firestore, Spanner.
- **Cache**: Redis/ElastiCache/Memorystore, Memcached.
- **Storage**: S3/GCS/Blob for uploads and static assets.
- **CDN**: CloudFront/Cloud CDN/Front Door.
- **Queue/Events**: SQS/SNS, Pub/Sub, Service Bus, EventBridge.
- **Auth**: Cognito/Firebase Auth/Auth0/Entra ID.
- **DNS/TLS**: Route53/Cloud DNS, ACM/managed certs.
- **Observability**: log groups, metrics, alarms, dashboards.

### Step 3: Choose the IaC Tool

Match the existing repo first. When greenfield, pick by team fit:

- **Terraform / OpenTofu** (HCL, default): broadest provider coverage, declarative,
  mature module ecosystem. OpenTofu is a drop-in fork - use `tofu` in place of
  `terraform` and keep state/backends identical. Best general-purpose choice.
- **Pulumi** (TypeScript/Python/Go/C#): real programming language, loops and
  abstractions without HCL gymnastics. Good when the team prefers code and tests
  over DSL. State backend works like Terraform (Pulumi Cloud or self-managed S3/GCS).
- **AWS CDK** (TypeScript/Python/Java/Go): synthesizes CloudFormation, AWS-only,
  strong type-safe constructs (L1/L2/L3). Use `cdk synth`/`cdk diff`/`cdk deploy`;
  state is CloudFormation stacks, no separate backend to manage.
- **CloudFormation** (YAML/JSON): AWS-native, no extra tooling, change sets give a
  plan-equivalent. Verbose; prefer CDK on top of it. Use for AWS-shops that mandate
  native tooling or for StackSets across accounts.

### Step 4: Module & Repo Structure

Compose small, single-purpose modules with clear input/output contracts. Avoid one
giant root module.

```
infra/
├── main.tf              # Provider config, module wiring
├── variables.tf         # Root input variables
├── outputs.tf           # Root outputs
├── backend.tf           # Remote state backend + locking
├── versions.tf          # required_version + provider pins
├── environments/
│   ├── dev.tfvars
│   ├── staging.tfvars
│   └── prod.tfvars
├── modules/
│   ├── networking/      # VPC, subnets, security groups, NAT
│   ├── compute/         # ECS/Lambda/Cloud Run
│   ├── database/        # RDS/DynamoDB/Cloud SQL
│   └── storage/         # S3/GCS, CDN
└── README.md
```

Each module gets its own `main.tf` / `variables.tf` / `outputs.tf`:

**Template:** `templates/main.tf`
Terraform/OpenTofu module skeleton with locals, canonical tags, and an encrypted,
versioned, public-access-blocked example resource.

**Template:** `templates/variables.tf`
Typed, validated input variables - validation fails bad input at `plan`, not `apply`.

**Template:** `templates/outputs.tf`
Output contract exposing IDs/ARNs/endpoints, with a `sensitive` example for secrets.

### Step 5: State Management & Backends

State is the source of truth for what exists - protect it.

**Template:** `templates/backend.tf`
Remote S3 backend with DynamoDB locking, plus commented GCS/azurerm/Terraform Cloud
alternatives.

- **Backend choices**: S3 + DynamoDB lock (AWS), GCS native locking (GCP), azurerm
  blob lease (Azure), or Terraform/HCP Cloud (managed state + run history).
- **One state per environment** - never share a single state file across dev/staging/prod.
- **Backend config takes no variables.** Hardcode per-repo, or pass via
  `terraform init -backend-config=backend.hcl`.
- **Recover carefully**: enable bucket versioning; `terraform state` subcommands
  (`mv`, `rm`, `pull`, `push`) are surgical tools - back up state before using them.

### Step 6: Environments & Workspaces

Two viable models - pick one and be consistent:

1. **Directory/tfvars per environment** (recommended for divergent infra): one root,
   `environments/<env>.tfvars` parameterizes sizing, plus a separate backend `key`
   per env. Clearest blast-radius isolation.
2. **Terraform workspaces** (good for near-identical environments): one backend,
   `terraform workspace select|new <env>`, key off `terraform.workspace` in locals.
   Cheaper to manage but easier to apply to the wrong env - guard with explicit
   selection in the deploy script.

Drive sizing from `var.environment`: dev = single AZ/minimal, staging =
production-like reduced capacity, prod = multi-AZ/HA.

### Step 7: Plan / Apply Workflow

Never apply blind. The canonical loop:

```bash
ENV=${1:-dev}
terraform init                                            # or: tofu init
terraform workspace select "$ENV" || terraform workspace new "$ENV"
terraform fmt -recursive && terraform validate
terraform plan -var-file="environments/$ENV.tfvars" -out=plan.out
# REVIEW plan.out. Any unexpected "destroy" or "replace" = stop.
terraform apply plan.out                                  # apply the exact reviewed plan
```

- **Always `-out` the plan and apply that artifact** - re-running `apply` without it
  re-plans and may execute something different from what you reviewed.
- **Read destroys explicitly.** Resource replacement can mean downtime or data loss
  (e.g. a renamed RDS instance). Use `prevent_destroy` lifecycle on stateful resources.
- **Pulumi**: `pulumi preview` then `pulumi up`. **CDK**: `cdk diff` then `cdk deploy`.
  **CloudFormation**: create a change set, review, then execute it.

### Step 8: Drift Detection

Infrastructure drifts when someone clicks in the console. Detect it:

- `terraform plan -detailed-exitcode` - exit `0` = no drift, `2` = drift present,
  `1` = error. Wire this into CI/cron to alert on out-of-band changes.
- `terraform plan -refresh-only` - shows what changed in reality vs. state without
  proposing config changes.
- `pulumi refresh` / `cdk diff` against deployed stacks for the equivalent check.
- **Remediate by code, not console**: re-apply to converge, or import the manual
  change (`terraform import` / `import` blocks) if it should be kept.

### Step 9: Secret Handling

- **Never** put credentials in `.tf`, `.tfvars`, or any committed file.
- Source at runtime from a secrets manager: AWS Secrets Manager / SSM Parameter
  Store, GCP Secret Manager, Azure Key Vault, HashiCorp Vault, or Doppler - reference
  via data sources, not literals.
- Mark sensitive outputs and variables `sensitive = true` so they are redacted from
  plan/apply logs.
- Remember state contains resolved secret values - this is another reason state must
  be encrypted and access-controlled.
- Generate random secrets with `random_password` and write them straight to the
  manager; never echo them.

### Step 10: Tagging, Naming & Cost

- **Canonical tags** on every taggable resource: `Project`, `Environment`,
  `ManagedBy=terraform`, `Owner`, `CostCenter`. Centralize in a `locals.tags` map
  and `merge()` per resource (see `templates/main.tf`).
- **Consistent naming**: `${project}-${environment}-${resource}`. Enforce with TFLint.
- **Cost estimate before apply**: run `infracost breakdown --path .` (or
  `infracost diff`) to surface monthly cost deltas in the plan/PR.

### Step 11: Security Scanning

Scan generated IaC before it ships. Treat findings as blocking unless explicitly
risk-accepted:

- `tflint --init && tflint --recursive` - provider errors, deprecated syntax, naming
  and convention violations that `terraform validate` misses.
  **Template:** `templates/.tflint.hcl`
  TFLint config enabling the recommended preset, the AWS ruleset, and naming/typing/doc rules.
- `tfsec .` - security misconfigurations (open security groups, unencrypted storage,
  public buckets, missing logging).
- `checkov -d .` - 1000+ policy checks across Terraform/CloudFormation/CDK/ARM,
  including CIS benchmarks and compliance frameworks.
- For Pulumi: `pulumi policy` (CrossGuard). For CDK: `cdk-nag`. For CloudFormation:
  `cfn-lint` + `cfn_nag`.

### Step 12: Report

```
## Infrastructure Generated

### Provider / Pattern / Tool: <cloud> / <pattern> / <tool>

### Resources
- <resource inventory by module>

### Environments
- dev / staging / prod sizing summary

### State
- Backend: <s3|gcs|azurerm|cloud>, locking: <yes/no>, one state per env

### Scans
- tflint: <pass/N findings>   tfsec: <pass/N>   checkov: <pass/N>

### Cost (infracost)
- dev ~$XX/mo   prod ~$YY/mo

### Deploy
$ cd infra && terraform init
$ terraform plan -var-file="environments/dev.tfvars" -out=plan.out
$ terraform apply plan.out

### Next Steps
- Configure CI to run fmt/validate/plan + scans on PR
- Add drift-detection cron (terraform plan -detailed-exitcode)
- Wire secrets from <manager>; enable monitoring/alerting
```

---

## Anti-Patterns to Avoid

- **Committing state or `.tfvars` with secrets** - the most common and most damaging mistake.
- **A single monolithic root module** - slow plans, huge blast radius, no reuse.
- **Unpinned providers/modules** - `version = "~> 5.0"`, not floating latest.
- **Applying without reading the plan** - especially the destroy/replace lines.
- **Sharing one state across environments** - one bad apply takes down prod with dev.
- **`0.0.0.0/0` ingress or `*` IAM by default** - widen deliberately, never reflexively.
- **Click-ops on managed resources** - every change goes through code or it is drift.

---

## Configuration

Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (document only - do
not create this file):

- `provider`: string - default cloud provider (default: `"aws"`)
- `tool`: string - `"terraform"` | `"opentofu"` | `"pulumi"` | `"cdk"` | `"cloudformation"` (default: `"terraform"`)
- `region`: string - default region (default: `"us-east-1"`)
- `environments`: string[] - environments to scaffold (default: `["dev", "staging", "prod"]`)
- `stateBackend`: string - remote state backend type (default: `"s3"`)
- `tagPrefix`: string - resource name/tag prefix for cost tracking
- `tags`: object - extra canonical tags merged into every resource
- `securityScan`: boolean - run tflint/tfsec/checkov after generation (default: `true`)
- `costEstimate`: boolean - run `infracost` on the plan (default: `true`)
- `envStrategy`: string - `"tfvars"` | `"workspaces"` (default: `"tfvars"`)
