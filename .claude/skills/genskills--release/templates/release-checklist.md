# Release Checklist - v<VERSION>

> Copy this checklist into your release issue/PR. Check each box before publishing.
> Anything unchecked is a reason to STOP.

## Pre-flight (before bumping anything)
- [ ] On the correct release branch (`main` / `release/*`) and up to date with remote
- [ ] Working tree is clean (`git status --porcelain` is empty)
- [ ] No release already exists for this version (`git tag -l "v<VERSION>"` is empty)
- [ ] CI is green on the release commit
- [ ] Tests pass locally (`npm test` / `pytest` / `cargo test` / `go test ./...`)
- [ ] Lint and type checks pass (`/genskills:lint-fix`, `/genskills:type-check`)
- [ ] Build succeeds and produces expected artifacts (`npm run build`)
- [ ] Dependency audit reviewed (`npm audit` / `pip-audit` / `cargo audit`)
- [ ] Migration / breaking-change notes drafted (if MAJOR)

## Version decision
- [ ] Bump type chosen per semver: PATCH (fixes) / MINOR (features) / MAJOR (breaking)
- [ ] Pre-release identifier decided if applicable (`-alpha.0`, `-beta.1`, `-rc.0`)
- [ ] Version updated in ALL manifest files (see runbook for the list)
- [ ] Lockfile regenerated and committed

## Changelog & notes
- [ ] CHANGELOG.md updated for `v<VERSION>` (`/genskills:changelog-gen`)
- [ ] Release notes drafted (`/genskills:release-notes`)
- [ ] Contributors credited

## Tag & publish
- [ ] Release commit created (`chore(release): v<VERSION>`)
- [ ] Annotated, signed tag created (`git tag -s v<VERSION>`)
- [ ] Tag verified (`git tag -v v<VERSION>`)
- [ ] Branch and tag pushed
- [ ] GitHub Release created from `templates/github-release-body.md`
- [ ] Package published (npm / PyPI / crates.io / Docker) - only if `autoPublish` or explicit confirm

## Post-release verification
- [ ] Published artifact installs cleanly from the registry in a fresh environment
- [ ] Version reported by the installed artifact matches `v<VERSION>`
- [ ] Smoke test of the released artifact passes
- [ ] Release announced (Slack / email / docs)
- [ ] Next development cycle opened (e.g. bump to `-dev`)

## Rollback readiness
- [ ] Previous good version recorded: `v<PREVIOUS>`
- [ ] Rollback / deprecation procedure understood (see runbook "Rollback")
