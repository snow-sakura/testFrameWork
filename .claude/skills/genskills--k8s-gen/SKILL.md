---
name: genskills:k8s-gen
description: >
  Generate production-ready Kubernetes manifests - deployments, services, ingress,
  configmaps, secrets, HPA, Helm charts, Kustomize overlays - with probes, resource
  limits, security hardening, and GitOps-friendly layout. Triggers on: "kubernetes",
  "k8s", "k8s manifest", "generate deployment", "helm chart", "kustomize".
user-invocable: true
argument-hint: "[type] - e.g., 'deployment' or 'full-stack' or 'helm'"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(kubectl *), Bash(helm *), Bash(kustomize *), Bash(kubeval *), Bash(kubeconform *), Bash(docker *)"
genskills-version: "1.5.0"
genskills-category: "devops"
genskills-depends: ["genskills:docker-gen"]
---

# K8s Gen

Generate production-ready Kubernetes manifests, Helm charts, and Kustomize overlays - hardened, probed, resource-bounded, and ready to drop into a GitOps pipeline.

## Core Principles

Before writing a single line of YAML, internalize these:

1. **Declarative, not imperative.** Manifests describe the desired state; the cluster reconciles toward it. Never reach for `kubectl run`, `kubectl edit`, or `kubectl scale` as a durable solution - if it is not in version control, it does not exist. Generated manifests must be the source of truth.
2. **Requests and limits, always.** Every container declares CPU/memory **requests** (for the scheduler) and at least a **memory limit** (to bound the OOM blast radius). Requests without limits invite noisy neighbors; a CPU limit is often omitted deliberately to avoid CFS throttling, but memory must be capped.
3. **Liveness and readiness are not the same probe.** *Readiness* gates traffic (remove from Service endpoints when not ready). *Liveness* restarts a wedged container. *Startup* protects slow-booting apps from premature liveness kills. Pointing liveness at a deep dependency check causes restart storms - keep it shallow.
4. **Least privilege by default.** Run as non-root, drop all capabilities, `readOnlyRootFilesystem: true`, `allowPrivilegeEscalation: false`, `seccompProfile: RuntimeDefault`. Grant RBAC the narrowest verbs/resources needed and `automountServiceAccountToken: false` unless the pod calls the API server.
5. **GitOps-friendly output.** Structure for Argo CD / Flux: a `base/` plus per-environment `overlays/`, deterministic resource names, content-hashed ConfigMaps/Secrets so pods roll on change, no embedded plaintext secrets, and no cluster-specific mutable fields baked into `base/`.
6. **Pin everything.** Never `:latest` in any environment past dev. Pin image tags (ideally by digest in prod), API versions, and chart dependencies so a rollout is reproducible and a rollback is exact.

---

## Process

### Step 0: Load Context
- Check `CLAUDE.md` for K8s conventions, cluster info, namespaces, registry, and ingress class
- Check `${CLAUDE_SKILL_DIR}/_config.json` for preferences (see Configuration below)
- Detect existing `k8s/`, `chart/`, `deploy/`, or `manifests/` directories to match the project's conventions rather than inventing a new layout
- Note the target platform: vanilla, EKS, GKE, AKS, OpenShift (OpenShift forbids `runAsUser` ranges - respect SCCs)

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- `$0` = type: `deployment`, `service`, `ingress`, `full-stack`, `helm`, `kustomize`, `cronjob`
- `--namespace` = target namespace
- `--replicas` = replica count (default: 2)
- `--format` = "manifests" (default), "helm", "kustomize"

### Step 2: Detect Application
Analyze project to determine:
- Container image name and registry (cross-reference the output of `genskills:docker-gen` if a `Dockerfile` exists)
- Port the application listens on
- Environment variables required (separate secret-bearing from plain config)
- Health check endpoints (`/healthz`, `/readyz`, `/livez` conventions)
- Resource requirements (CPU/memory) - infer from language/framework if unspecified
- Persistent storage needs (StatefulSet vs. Deployment)
- External service dependencies (databases, caches, message brokers) for NetworkPolicy egress

### Step 3: Generate Manifests

**Directory structure:**
```
k8s/
├── base/
│   ├── namespace.yaml
│   ├── serviceaccount.yaml
│   ├── deployment.yaml
│   ├── service.yaml
│   ├── ingress.yaml
│   ├── networkpolicy.yaml
│   ├── configmap.yaml
│   ├── secret.yaml
│   ├── hpa.yaml
│   ├── pdb.yaml
│   └── kustomization.yaml
├── overlays/
│   ├── dev/
│   │   ├── kustomization.yaml
│   │   └── patch-replicas.yaml
│   ├── staging/
│   │   └── kustomization.yaml
│   └── prod/
│       ├── kustomization.yaml
│       ├── patch-replicas.yaml
│       └── patch-resources.yaml
└── README.md
```

#### Deployment

The Deployment is the heart of the manifest set. A complete, hardened example:

**Template:** `templates/deployment.yaml`
Hardened Deployment with rolling-update strategy, startup/liveness/readiness probes, resource requests + memory limit, non-root + read-only-rootfs securityContext, topology spread, preStop drain, and a matching PodDisruptionBudget.

Key authoring decisions beyond the original baseline:
- **Three probes, not two.** Add a `startupProbe` so slow-booting apps are not killed by liveness during init. Liveness/readiness `periodSeconds` only start counting after startup succeeds.
- **`strategy.rollingUpdate`** with `maxUnavailable: 0` and `maxSurge: 1` for zero-downtime rollouts.
- **`preStop` hook + `terminationGracePeriodSeconds`** to drain in-flight connections before SIGTERM (the LB needs a beat to deregister the endpoint).
- **`topologySpreadConstraints`** to spread replicas across nodes/zones for real HA.
- **Named ports** (`http`) so Services and probes reference the name, not a magic number.
- **Container `securityContext`**: `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, `capabilities.drop: [ALL]`, plus an `emptyDir` mounted at `/tmp` so a read-only rootfs still has scratch space.

#### Service

```yaml
apiVersion: v1
kind: Service
metadata:
  name: <app-name>
spec:
  selector:
    app.kubernetes.io/name: <app-name>
  ports:
    - name: http
      port: 80
      targetPort: http   # reference the named container port
  type: ClusterIP
```

Prefer `ClusterIP` + Ingress over `LoadBalancer`/`NodePort` for HTTP workloads. Use a headless Service (`clusterIP: None`) only for StatefulSets needing stable DNS per pod.

#### Ingress + NetworkPolicy

**Template:** `templates/service-ingress.yaml`
Service (ClusterIP, named target port) + TLS Ingress (cert-manager, nginx class, ssl-redirect) + a default-scoped NetworkPolicy that admits traffic only from the ingress-controller namespace.

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: <app-name>
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - <domain>
      secretName: <app-name>-tls
  rules:
    - host: <domain>
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: <app-name>
                port:
                  number: 80
```

#### ConfigMap and Secret

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: <app-name>-config
data:
  LOG_LEVEL: "info"
  ENVIRONMENT: "production"
---
apiVersion: v1
kind: Secret
metadata:
  name: <app-name>-secrets
type: Opaque
stringData:        # stringData is plaintext-in, base64-encoded by the API server
  DATABASE_URL: "<set-via-external-secrets-not-here>"
```

**Never commit real secret values.** Generate the Secret as a placeholder and direct the user to a real secret backend (see Secrets Management). When using Kustomize, prefer `secretGenerator` with a gitignored `secrets.env` so the content hash rolls pods on change.

#### HPA (Horizontal Pod Autoscaler)

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: <app-name>
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: <app-name>
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300   # avoid flapping on bursty traffic
```

HPA requires the **metrics-server** to be installed. The Deployment's CPU **request** is the denominator for `averageUtilization` - an HPA with no CPU request on the pod will not scale. Do not set HPA `minReplicas` and a Deployment `replicas` that fight each other; in GitOps, omit `replicas` from the Deployment when an HPA owns it.

### Step 4: Helm Chart (if `--format helm`)
```
chart/
├── Chart.yaml
├── values.yaml
├── values-dev.yaml
├── values-prod.yaml
└── templates/
    ├── _helpers.tpl
    ├── serviceaccount.yaml
    ├── deployment.yaml
    ├── service.yaml
    ├── ingress.yaml
    ├── networkpolicy.yaml
    ├── configmap.yaml
    ├── secret.yaml
    ├── hpa.yaml
    └── pdb.yaml
```

**Template:** `templates/values.yaml`
Production-leaning Helm `values.yaml` with image/registry split, full security contexts, probe paths, autoscaling, PDB, NetworkPolicy toggles, and config map - override per environment with `values-<env>.yaml`.

Helm authoring notes:
- Template a **config checksum annotation** (`checksum/config: {{ include (print $.Template.BasePath "/configmap.yaml") . | sha256sum }}`) into the pod template so a config change forces a rollout.
- Gate optional resources behind `{{- if .Values.ingress.enabled }}` so the same chart serves all environments.
- Use `_helpers.tpl` for consistent labels (`app.kubernetes.io/*`) and the fullname pattern.
- `helm lint ./chart` and `helm template ./chart -f values-prod.yaml | kubeconform -strict -` before shipping.

### Step 4b: Kustomize Overlays (if `--format kustomize`)

**Template:** `templates/kustomization.yaml`
Environment overlay that pins the image tag, sets replicas/namespace, layers a resource patch, and uses configMapGenerator/secretGenerator with content-hash suffixes for automatic pod rollout.

Kustomize keeps `base/` environment-agnostic and pushes all variation into overlays via `images:`, `replicas:`, `patches:`, and generators - the GitOps-preferred model because diffs are small and reviewable.

### Step 5: Best Practices

**Resource management**
- Set CPU/memory **requests** on every container; set a **memory limit** to bound OOM. Omit the CPU limit unless the workload must be throttled (it usually should not be - CFS throttling adds tail latency).
- Right-size from real usage (`kubectl top pods`) or VPA recommendations, not guesses.
- Use `LimitRange` + `ResourceQuota` at the namespace level to enforce floors and ceilings.

**Probes**
- Three probes: `startupProbe` (slow boot), `livenessProbe` (shallow self-check, no downstream deps), `readinessProbe` (gate traffic; may check critical deps).
- Liveness failures restart the pod - never point liveness at a database, or one DB blip restarts your whole fleet.

**Security (PodSecurity, securityContext, RBAC)**
- Pod + container `securityContext`: `runAsNonRoot`, non-zero `runAsUser/Group`, `fsGroup`, `readOnlyRootFilesystem`, `allowPrivilegeEscalation: false`, `capabilities.drop: [ALL]`, `seccompProfile: RuntimeDefault`.
- Label namespaces for **Pod Security Admission**: `pod-security.kubernetes.io/enforce: restricted`.
- RBAC: a dedicated ServiceAccount per workload, Roles scoped to the namespace and the minimum verbs/resources, `automountServiceAccountToken: false` unless the pod talks to the API server.

**Networking**
- Default-deny NetworkPolicy per namespace, then allow only required ingress (from the ingress controller) and egress (to DNS + named dependencies).

**Availability**
- PodDisruptionBudget (`minAvailable: 1` or a percentage) so voluntary disruptions (node drains, upgrades) never take the service to zero.
- `topologySpreadConstraints` to spread across nodes/zones.

**Operability**
- Consistent `app.kubernetes.io/*` labels on everything.
- `revisionHistoryLimit` to cap stored ReplicaSets.
- Namespaces for environment isolation; never mix prod and non-prod in one namespace.

### Step 6: Rollout Strategies

- **RollingUpdate** (default): `maxUnavailable: 0`, `maxSurge: 1` for zero-downtime. Tune `maxSurge` higher for faster rollouts when capacity allows.
- **Recreate**: only when the app cannot run two versions simultaneously (e.g., exclusive lock, schema migration gate).
- **Blue/Green**: two Deployments, flip the Service selector. Instant rollback, double the resources during cutover.
- **Canary**: shift a fraction of traffic to a new version via a service mesh (Istio/Linkerd) or Argo Rollouts. Promote on healthy metrics, abort on error-rate spikes.
- Always set `revisionHistoryLimit` and verify rollback works: `kubectl rollout undo deployment/<app-name>`.

### Step 7: Secrets Management

Never store plaintext secrets in Git. Choose one:
- **External Secrets Operator** - syncs from AWS Secrets Manager / GCP Secret Manager / Vault into K8s Secrets. Preferred for cloud.
- **Sealed Secrets (Bitnami)** - encrypt a Secret with the cluster's public key; the SealedSecret is safe to commit and the controller decrypts in-cluster.
- **SOPS + age/KMS** - encrypt YAML fields; Flux and Argo CD both support SOPS decryption at apply time.
- For local/dev only: Kustomize `secretGenerator` with a gitignored `secrets.env`.

Mount secrets as env vars (`secretRef`) or files (`volumeMount` of a Secret) - files are preferable for rotation without a restart.

### Step 8: Validate
```bash
# Client-side dry run (schema + admission-free)
kubectl apply --dry-run=client -f k8s/base/

# Server-side dry run (runs admission controllers, catches policy violations)
kubectl apply --dry-run=server -k k8s/overlays/dev

# Schema validation against the cluster's API version
kubeconform -strict -summary k8s/base/*.yaml   # successor to kubeval

# Render and validate a Kustomize build end-to-end
kustomize build k8s/overlays/prod | kubeconform -strict -

# Render and lint a Helm chart
helm lint ./chart && helm template ./chart -f chart/values-prod.yaml | kubeconform -strict -
```

### Step 9: Debugging (when a rollout misbehaves)

Generated manifests fail in predictable ways. Triage in this order:

```bash
# 1. Why is the rollout stuck?
kubectl rollout status deployment/<app-name> --timeout=60s

# 2. What is the pod's actual state and why?  (Events at the bottom are gold)
kubectl describe pod <pod>          # look for: ImagePullBackOff, CrashLoopBackOff,
                                    # FailedScheduling, OOMKilled, Liveness probe failed

# 3. What did the container say?
kubectl logs <pod> -c <container>           # current
kubectl logs <pod> -c <container> --previous  # the crashed instance (crucial for CrashLoop)

# 4. Cluster-level events, newest last
kubectl get events --sort-by=.lastTimestamp -n <namespace>
```

Common root causes mapped to symptoms:
- **`ImagePullBackOff`** - wrong image/tag, missing `imagePullSecrets`, private registry auth.
- **`CrashLoopBackOff`** - app exits on boot; read `--previous` logs; often a missing env var/secret or failed migration.
- **`OOMKilled`** (exit 137) - memory limit too low or a leak; raise the limit or fix the leak.
- **Pod `Pending` / `FailedScheduling`** - insufficient node resources, unsatisfiable affinity/topology, or no node tolerates the taint.
- **`0/1 Ready` but `Running`** - readiness probe failing; the path/port is wrong or the app is genuinely not ready.
- **`Liveness probe failed` restarts** - probe too aggressive or pointed at a slow/deep endpoint; add a startupProbe.
- **Service has no endpoints** - Service selector does not match pod labels, or no pod is Ready.

For deep application-level failures inside a container, hand off to `/genskills:debug`.

### Step 10: Report
```
## Kubernetes Manifests Generated

### Format: <manifests/helm/kustomize>
### Output: k8s/

### Resources
- Deployment: <app-name> (2 replicas, RollingUpdate, 3 probes)
- Service: ClusterIP on port 80
- Ingress: HTTPS with cert-manager
- HPA: 2-10 replicas, 70% CPU target
- PDB: minAvailable 1
- NetworkPolicy: default-scoped ingress
- ConfigMap + Secret (placeholder - wire to a secret backend)

### Environments (via Kustomize overlays)
- dev: 1 replica, 100m CPU
- staging: 2 replicas, 250m CPU
- prod: 3 replicas, 500m CPU, PDB

### Deploy
$ kubectl apply -k k8s/overlays/dev    # Deploy to dev
$ kubectl apply -k k8s/overlays/prod   # Deploy to prod
$ helm install <app> ./chart -f chart/values-dev.yaml  # Helm

### Next Steps
- Update image registry/tag in deployment (never :latest in prod)
- Configure secrets via external-secrets or sealed-secrets
- Install metrics-server if HPA is enabled
- Set up CI/CD with `/genskills:github-actions`
```

---

## Configuration

Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (do not create this file - read it if present):
- `registry`: string - container registry (e.g., "ghcr.io/org")
- `namespace`: string - default namespace
- `format`: string - "manifests" | "helm" | "kustomize" (default: "kustomize")
- `ingressClass`: string - "nginx" | "traefik" | "alb" (default: "nginx")
- `certManager`: boolean - use cert-manager for TLS (default: true)
- `replicas`: number - default replica count for the base (default: 2)
- `cpuLimit`: boolean - emit a CPU limit alongside the memory limit (default: false, to avoid CFS throttling)
- `secretBackend`: "external-secrets" | "sealed-secrets" | "sops" | "none" - how to wire secrets (default: "none", emits a placeholder)
- `podSecurityLevel`: "restricted" | "baseline" | "privileged" - Pod Security Admission level to label namespaces (default: "restricted")
- `validate`: boolean - run dry-run/kubeconform after generating (default: true)
