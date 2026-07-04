# Rollback Runbook

## Decision tree

```
Is the bad behavior behind a feature flag?
  └─ YES → flip the kill-switch off. DONE. (fastest, surgical)
  └─ NO  → Is a fix-forward safe & < 10 min away?
             └─ YES → ship the fix forward (only if low-risk and tested)
             └─ NO  → ROLL BACK to the previous good release now.
```

Roll back first, debug later. A live broken release costs more than a clean revert.

## Per-platform rollback commands

**Vercel** — re-promote the previous production deployment
```bash
vercel ls --prod                       # find the prior good deployment URL
vercel rollback <previous-deployment-url>
```

**Netlify**
```bash
netlify rollback                       # reverts to the previous published deploy
```

**Kubernetes** — revert to the previous ReplicaSet
```bash
kubectl rollout history deployment/<name>
kubectl rollout undo deployment/<name>                 # previous revision
kubectl rollout undo deployment/<name> --to-revision=<n>
kubectl rollout status deployment/<name>
```

**Helm**
```bash
helm history <release>
helm rollback <release> <previous-revision>
```

**Docker / Compose** — redeploy the prior image tag (never `latest`)
```bash
docker pull <repo>:<previous-sha>
docker compose up -d                   # with image pinned to previous-sha
```

**Fly.io**
```bash
fly releases --app <app>               # list versions
fly deploy --app <app> --image <previous-image>
```

**AWS ECS / CodeDeploy**
```bash
aws ecs update-service --cluster <c> --service <s> --task-definition <prev-taskdef-arn>
# or stop an in-flight CodeDeploy blue-green and let it auto-rollback
```

**Git-push platforms (Heroku, etc.)**
```bash
git revert <bad-sha>
git push <remote> main                 # triggers redeploy of the reverted state
```

## Post-rollback checklist

- [ ] Smoke test passes against the restored version
- [ ] Error rate / latency back to baseline
- [ ] Incident noted; root cause handed to `/genskills:debug`
- [ ] Bad release tagged/blocked so it cannot be re-promoted by mistake
