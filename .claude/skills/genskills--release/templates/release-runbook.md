# Release Runbook

A step-by-step operator's guide for cutting a release. Pair with `release-checklist.md`.

## 0. Inputs
- `VERSION` - the target version (or bump type: `patch` | `minor` | `major` | `prerelease`)
- `BRANCH` - release branch (default `main`)
- `TAG_PREFIX` - default `v`

## 1. Verify environment
```bash
git fetch --all --tags
git switch "$BRANCH" && git pull --ff-only
git status --porcelain            # MUST be empty
git tag -l "v$VERSION"            # MUST be empty (no re-release)
```

## 2. Pre-release gates (all must pass)
```bash
npm ci && npm test && npm run build && npm run lint   # adapt per ecosystem
gh run list --branch "$BRANCH" --limit 1              # confirm CI green
```

## 3. Bump version
Update every manifest that carries the version (see SKILL.md "Step 3" matrix), then
regenerate the lockfile. The `bump-version.sh` helper handles the common cases:
```bash
bash templates/bump-version.sh "$VERSION"
```

## 4. Changelog & notes
```bash
# /genskills:changelog-gen  -> updates CHANGELOG.md
# /genskills:release-notes  -> drafts GitHub release body
```

## 5. Commit, tag, sign
```bash
git add -A
git commit -m "chore(release): v$VERSION"
git tag -s "v$VERSION" -m "Release v$VERSION"   # signed annotated tag
git tag -v "v$VERSION"                          # verify signature
```

## 6. Push & publish (after explicit confirmation)
```bash
git push origin "$BRANCH"
git push origin "v$VERSION"
gh release create "v$VERSION" --title "v$VERSION" --notes-file RELEASE_NOTES.md
# Package registry (only if autoPublish or confirmed):
npm publish --access public          # or: python -m build && twine upload dist/*
                                     # or: cargo publish
                                     # or: docker push <image>:$VERSION
```

## 7. Post-release verification
```bash
# Fresh environment install of the published artifact:
npx --yes <package>@$VERSION --version    # or pip install in a clean venv
```
Confirm the reported version matches, run a smoke test, then announce.

## Rollback
A published tag/release is immutable - you roll FORWARD, you do not rewrite history.
- **npm**: `npm deprecate <pkg>@$VERSION "broken, use <good>"`; within 72h `npm unpublish <pkg>@$VERSION` (last resort).
- **PyPI**: cannot re-upload a version; `yank` it: releases stay installable by pin but are hidden from resolution.
- **GitHub Release**: mark as pre-release or delete the release (the tag can stay); publish a fixed PATCH.
- **Docker**: never reuse a tag; push a new patched tag and update `latest`.
- Always ship a forward fix (`vX.Y.(Z+1)`) rather than mutating the bad version.

## Hotfix flow
```bash
git switch -c hotfix/v$VERSION "v$LAST_GOOD"   # branch from the last good tag
# apply minimal fix, then run this runbook from Step 2 with a PATCH bump
```
