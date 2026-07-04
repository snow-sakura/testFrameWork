---
name: genskills:release
description: >
  End-to-end release workflow - semver decisioning, pre-release verification, version bump,
  signed tagging, building artifacts, and publishing to npm/PyPI/crates.io/Docker/GitHub Releases.
  Triggers on: "release", "cut release", "publish release", "bump version",
  "new release", "release version", "tag release".
user-invocable: true
argument-hint: "[patch|minor|major|prerelease|X.Y.Z] [--dry-run] [--no-publish] [--prerelease <id>]"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(npm version*), Bash(npm publish*), Bash(npm test*), Bash(npm run*), Bash(npm ci*), Bash(npm install*), Bash(npm audit*), Bash(npx *), Bash(git status*), Bash(git log*), Bash(git tag*), Bash(git add*), Bash(git commit*), Bash(git push*), Bash(git switch*), Bash(git fetch*), Bash(git pull*), Bash(git diff*), Bash(gh release*), Bash(gh run*), Bash(gh pr*), Bash(python -m build*), Bash(python -m twine*), Bash(twine *), Bash(cargo *), Bash(docker build*), Bash(docker push*), Bash(bash templates/*)"
genskills-version: "1.5.0"
genskills-category: "workflow"
genskills-depends: ["genskills:changelog-gen", "genskills:release-notes"]
---

# Release

The end-to-end release workflow: turn a verified, reproducible build into an immutable, published version - safely, and with a way back. This skill owns the *mechanics* of shipping (versioning, gates, tagging, building, publishing). It defers prose to `genskills:changelog-gen` (the CHANGELOG.md) and `genskills:release-notes` (the human-facing announcement) rather than duplicating them.

## Core Principles

Internalize these before you bump a single byte:

1. **Semver is a contract, not a vibe.** PATCH fixes behavior, MINOR adds backward-compatible surface, MAJOR breaks consumers. The bump type is dictated by what changed, never by how the maintainer feels about the release.
2. **Reproducible builds or no build.** The artifact you publish must be reproducible from a committed, tagged state with a committed lockfile - never from a dirty tree, uncommitted local edits, or "it works on my machine" state.
3. **Tags and published versions are immutable.** Once `vX.Y.Z` exists on the remote or a registry, you never rewrite it. You roll *forward* with a new version. Treat history as append-only.
4. **Verify before you publish, verify after.** Every release passes the same gates (tests, build, lint, audit, CI) beforehand, and every release is smoke-tested *from the published artifact* afterward. Publishing is not the finish line.
5. **Every release has a rollback plan.** Before you push, you know the last-good version and the deprecate/yank/forward-fix procedure for each registry. A release you cannot recover from is a release you should not cut.
6. **Confirm at the irreversible boundary.** Local bumps and commits are cheap and revertible; pushing tags and publishing to registries are not. Always pause for explicit human confirmation at that boundary unless `autoPublish` is set.

---

## Process

### Step 0: Load Context

- Read `CLAUDE.md` at the project root for release conventions: protected branches, approval requirements, signing policy, registry, and any release freeze windows.
- Read `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see [Configuration](#configuration)).
- Detect the ecosystem from manifests present: `package.json` (Node), `pyproject.toml`/`setup.py` (Python), `Cargo.toml` (Rust), `go.mod` (Go), `Dockerfile` (container).
- Capture starting state: current branch, `git status --porcelain`, latest tag (`git describe --tags --abbrev=0`).
- If `--dry-run` is in `$ARGUMENTS`, perform every step except `git push`, `gh release create`, and any `publish` - report what *would* happen.

### Step 1: Semver Decisioning

Parse `$ARGUMENTS`:
- `major` / `minor` / `patch` - semver bump from the current version.
- `premajor` / `preminor` / `prepatch` / `prerelease` (optionally with `--prerelease <id>` like `beta`, `rc`) - pre-release versions, e.g. `2.1.0-rc.0`.
- `X.Y.Z` (or `X.Y.Z-id.N`) - an explicit version. Validate it is strictly greater than the current version.

Detect the current version from the ecosystem manifest, falling back to the latest git tag.

**If no bump type is given, derive it from the commits since the last tag** (`git log <lastTag>..HEAD`):

| Signal in commits | Bump |
|---|---|
| `BREAKING CHANGE:` footer, or `feat!`/`fix!` | **major** |
| `feat:` commits (no breaking) | **minor** |
| only `fix:` / `perf:` / `chore:` / `docs:` | **patch** |

Pre-`1.0.0` projects are special: breaking changes go in the MINOR slot by convention (`0.Y` is the "major"). State the decision and the evidence, then confirm:

```
Suggested bump: MINOR (1.4.2 -> 1.5.0)
Evidence: 3 feat commits, 0 breaking changes, 5 fixes since v1.4.2.
```

### Step 2: Pre-Release Verification (Gates)

Run the gates **in order**; stop at the first failure. These are non-negotiable - a release is only as trustworthy as its weakest gate.

1. **Clean tree** - `git status --porcelain` is empty.
2. **Correct branch** - on the configured `releaseBranch` (or a `release/*`/`hotfix/*` branch).
3. **Synced** - `git fetch --all --tags` then `git pull --ff-only`; no divergence from remote.
4. **No collision** - `git tag -l "v<version>"` is empty. You are not re-releasing.
5. **Tests pass** - `npm test` / `pytest` / `cargo test` / `go test ./...`.
6. **Build succeeds** - `npm run build` (or ecosystem equivalent) produces the expected artifacts.
7. **Lint & types clean** - delegate to `/genskills:lint-fix` and `/genskills:type-check`.
8. **Dependency audit** - `npm audit` / `pip-audit` / `cargo audit`; surface (don't auto-fix) high/critical advisories.
9. **CI green** - `gh run list --branch <branch> --limit 1` confirms the release commit passed CI (when `requireCI`).

On any failure, report precisely and **stop**:

```
Pre-release gate failed (step 5: tests):
  2 failing tests in src/api.test.ts
Fix and re-run /genskills:release. Nothing was bumped.
```

**Template:** `templates/release-checklist.md`
A copy-paste pre-flight checklist for the release issue/PR - every gate, version decision, tag step, and post-release item as checkboxes.

### Step 3: Bump Version

Update the version in **every** manifest that carries it, then regenerate the lockfile so the build stays reproducible.

**Node.js:**
- `package.json` -> `version`
- `package-lock.json` / `pnpm-lock.yaml` / `yarn.lock` -> regenerate (`npm version` does package.json + lockfile)

**Python:**
- `pyproject.toml` -> `[project] version` (or `[tool.poetry] version`)
- `<pkg>/__init__.py` -> `__version__`
- `setup.py`/`setup.cfg` -> version (if present)

**Rust:**
- `Cargo.toml` -> `[package] version`
- `Cargo.lock` -> regenerate (`cargo check`)

**Go:**
- No manifest version field; the **tag is the version**. Ensure module path major-version suffix (`/v2`) matches a MAJOR bump.

**Other / monorepo:**
- Any file matching `version = "X.Y.Z"`; in this repo also bump `skills.json` / `CHANGELOG.json` if present.
- For workspaces, decide fixed vs. independent versioning and bump the affected packages consistently.

**Template:** `templates/bump-version.sh`
Ecosystem-detecting helper that bumps the manifest and regenerates the lockfile without touching git - run it, then review the diff.

### Step 4: Changesets & Monorepos

If the repo uses [Changesets](https://github.com/changesets/changesets) (a `.changeset/` directory exists):
- `npx changeset version` consumes the pending `.changeset/*.md` files, bumps each package per its declared bump, and writes per-package CHANGELOGs. **Prefer this over manual bumping** when present - it is the source of truth.
- `npx changeset publish` (later, in Step 7) tags and publishes each bumped package.
- For independent versioning, every package gets its own tag (`pkg-a@1.2.0`); for fixed versioning, one shared version. Respect the existing `.changeset/config.json` mode.

If no changesets tooling exists, proceed with the manual bump from Step 3.

### Step 5: Changelog & Release Notes

Do **not** hand-write these here - delegate to the dedicated skills so format and history stay consistent:
- **CHANGELOG.md** - run `/genskills:changelog-gen <version>` to categorize commits (Keep a Changelog / conventional) and prepend the new version section.
- **Release notes** - run `/genskills:release-notes <version>` to draft the human-facing GitHub Release body.

**Template:** `templates/github-release-body.md`
A categorized GitHub Release body (Highlights / Added / Changed / Fixed / Security / Breaking / Upgrade) for `gh release create --notes-file`; release-notes can populate it.

### Step 6: Commit, Tag, and Sign

```bash
git add -A
git commit -m "chore(release): v<version>"
git tag -s "v<version>" -m "Release v<version>"   # -s = GPG/SSH signed annotated tag
git tag -v "v<version>"                            # verify the signature
```

- Prefer **signed annotated tags** (`-s`). Fall back to `-a` (annotated, unsigned) only if no signing key is configured; never use lightweight tags for releases.
- The tag name uses `tagPrefix` (default `v`). For monorepos with independent versions, tag per package (`<pkg>@<version>`).
- This commit + tag are still **local and revertible** (`git reset`, `git tag -d`). The point of no return is the next step.

### Step 7: Push and Publish

**Confirm at the irreversible boundary** (unless `autoPublish`):

```
Ready to release v<version> (from <old> on branch <branch>):
  - manifests bumped: package.json, package-lock.json
  - CHANGELOG.md updated, release notes drafted
  - signed tag v<version> created locally

Push branch + tag, create the GitHub Release, and publish to npm? (y/n)
```

**Push:**
```bash
git push origin <branch>
git push origin "v<version>"
```

**GitHub Release:**
```bash
gh release create "v<version>" --title "v<version>" --notes-file RELEASE_NOTES.md
# add --prerelease for -alpha/-beta/-rc tags; attach build artifacts with --
gh release create "v<version>" ... -- dist/*.tgz
```

**Publish the package** (only if applicable, and `autoPublish` or confirmed):

| Target | Command | Notes |
|---|---|---|
| npm | `npm publish --access public` | use `--tag next` for pre-releases so they don't become `latest` |
| PyPI | `python -m build && twine upload dist/*` | upload to TestPyPI first for big releases |
| crates.io | `cargo publish` | irreversible; only `yank` afterward |
| Docker | `docker build -t <img>:<version> . && docker push <img>:<version>` | also push/update `latest` *after* verification |
| Go | (tag push is sufficient) | consumers fetch by tag; no registry publish |
| Changesets | `npx changeset publish` | publishes every bumped package + creates tags |

### Step 8: Post-Release Verification

Publishing succeeded != the artifact works. Verify **from the registry**, in a clean environment:

```bash
npx --yes <package>@<version> --version        # Node: fresh install, check version
python -m venv /tmp/v && /tmp/v/bin/pip install "<package>==<version>"   # Python
```

- Confirm the installed artifact reports the expected version.
- Run a minimal smoke test against the published artifact (not your working tree).
- Confirm the GitHub Release renders correctly and assets downloaded are intact.
- Only after this passes do you update mutable tags (Docker `latest`, npm `latest` dist-tag).

### Step 9: Report

```
## Release v<version> Complete

Version:   <old> -> <version>  (<bump-type>)
Included:  <N> features, <N> fixes, <N> other  (<M> commits since v<old>)

Published:
  - Git tag:        v<version> (signed)
  - GitHub Release: <url>
  - npm:            <package>@<version>

Verified:  fresh install reports v<version>, smoke test PASS
Rollback:  last-good v<old>; `npm deprecate` available within window

What's next:
  - Monitor issues / error rates for regressions
  - Announce (/genskills:release-notes already drafted the copy)
  - Open the next development cycle
```

---

## Hotfix & Rollback

### Hotfix flow
A hotfix targets a *released* version, not whatever is on `main`:
```bash
git switch -c hotfix/v<patch> "v<last-good>"   # branch FROM the released tag
# apply the minimal fix only
```
Then run this skill from **Step 2** with a **PATCH** bump. Merge/cherry-pick the fix back to `main` afterward so it isn't lost.

### Rollback (you roll forward; you never rewrite)
A published version is immutable. To recover:
- **npm**: `npm deprecate <pkg>@<bad> "use <good>"`; `npm unpublish <pkg>@<bad>` only within 72h and as a last resort (it breaks anyone who pinned it).
- **PyPI**: you cannot re-upload a version - **yank** it (stays installable by exact pin, hidden from resolution), then publish a fixed patch.
- **crates.io**: `cargo yank --vers <bad>`; publish a fixed patch.
- **Docker**: never reuse a tag - push a patched tag and re-point `latest`.
- **GitHub Release**: mark as pre-release or delete the *release* (the tag may remain), then publish the fixed patch.
- In all cases the real fix is a **forward** release (`vX.Y.(Z+1)`), captured via the hotfix flow above.

See `templates/release-runbook.md` for the full operator's sequence including these recovery commands.

**Template:** `templates/release-runbook.md`
A linear operator's runbook (verify -> gate -> bump -> tag -> publish -> verify) with copy-paste commands and a Rollback/Hotfix section.

---

## Configuration

Read `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (do not create it if absent - fall back to defaults):

| Key | Type | Default | Purpose |
|---|---|---|---|
| `releaseBranch` | string | `"main"` | Branch releases may be cut from |
| `tagPrefix` | string | `"v"` | Prefix for git tags (`v1.5.0`) |
| `registry` | string | `"auto"` | Target registry; `auto` detects from manifest |
| `requireCI` | boolean | `true` | Require green CI on the release commit before tagging |
| `signTags` | boolean | `true` | Create GPG/SSH-signed tags (`git tag -s`) |
| `autoPublish` | boolean | `false` | Skip the confirmation prompt and publish automatically |
| `runAudit` | boolean | `true` | Run dependency audit as a pre-release gate |
| `changelogStyle` | string | `"keep-a-changelog"` | `"keep-a-changelog"` \| `"conventional"`; passed to changelog-gen |
| `prereleaseId` | string | `"rc"` | Default identifier for `prerelease` bumps (`-rc.0`) |
| `monorepo` | boolean | `false` | Enable per-package (changesets) versioning/tagging |

---

## Related Skills

- `/genskills:changelog-gen` - maintains `CHANGELOG.md` (invoked in Step 5).
- `/genskills:release-notes` - drafts the human-facing announcement (invoked in Step 5).
- `/genskills:git-commit` - the conventional-commit history this skill reads for semver decisioning.
- `/genskills:ci-fix` - when a pre-release CI gate (Step 2) is red.
- `/genskills:lint-fix` and `/genskills:type-check` - the lint/type gates in Step 2.
