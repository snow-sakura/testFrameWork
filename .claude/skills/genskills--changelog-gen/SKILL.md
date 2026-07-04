---
name: genskills:changelog-gen
description: >
  Generate and maintain a CHANGELOG.md from git history, following Keep a Changelog format.
  Triggers on: "generate changelog", "update changelog", "what changed", "changelog".
user-invocable: true
argument-hint: "[version or 'unreleased'] [--since <tag|date>] [--format keep-a-changelog|conventional]"
allowed-tools: "Read, Write, Edit, Bash(git log*), Bash(git tag*), Bash(git diff*), Bash(git describe*), Bash(git shortlog*), Bash(git remote*), Bash(gh pr*), Bash(gh issue*), Bash(git-cliff*), Bash(conventional-changelog*)"
genskills-version: "1.5.0"
genskills-category: "project-management"
genskills-depends:
  - genskills:git-commit
---

# Changelog Generator

Turn raw git history into a changelog humans actually read - a curated record of what changed and why it matters, not a commit dump.

## Core Principles

Before generating a single entry, internalize these:

1. **Write for humans, not for git.** A changelog is for the people who *consume* the software - users, integrators, operators. If an entry only makes sense to someone who wrote the code, rewrite it. "Refactored the retry helper" is noise; "Failed uploads now retry automatically up to 3 times" is signal.
2. **Keep a Changelog is the contract.** Reverse-chronological order, one section per version, dated `YYYY-MM-DD`, an `[Unreleased]` section at the top, and the six canonical categories. Consistency is what makes a changelog scannable across years of releases.
3. **Group by the kind of change, not by author or commit.** Readers ask "what was *added*? what was *fixed*?" - they never ask "what did Alice commit?". Categorize ruthlessly into Added / Changed / Deprecated / Removed / Fixed / Security.
4. **Surface breaking changes prominently.** A breaking change buried in a bullet is a production incident waiting to happen. Call it out with a **BREAKING** marker, explain the migration path, and tie it to the major version bump it forces.
5. **Link everything to its source of truth.** Every entry should be traceable: link the PR, link the issue, link the version-comparison diff. A reader who wants the full story should be one click away from it.
6. **Curate, don't transcribe.** Deduplicate, merge related commits into one entry, drop internal churn (chore/ci/build/test), and reword commit subjects into release-quality prose. The git log is the raw material; the changelog is the edit.

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow any changelog conventions documented there
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below)
- Check for existing `CHANGELOG.md` to preserve its format, style, heading depth, and link-reference conventions
- Detect the version scheme already in use (SemVer `1.4.2`, CalVer `2026.06`, or a `v`-prefixed variant) and match it
- Detect repo shape: single package vs. monorepo (presence of `packages/`, `apps/`, workspace config, or per-package `CHANGELOG.md` files)

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- First positional: version number (e.g., `1.2.0`) or `unreleased`
- `--since`: starting point - tag name, commit SHA, or date (default: last tag)
- `--until`: ending point - tag, SHA, or `HEAD` (default: `HEAD`)
- `--format`: output format - "keep-a-changelog" | "conventional" (default: "keep-a-changelog")
- `--include-internal`: include chore/ci/build commits (default: false)
- `--package <name>`: in a monorepo, scope generation to one package
- `--dry-run`: show what would be generated without writing

If no version specified, update the `[Unreleased]` section.

### Step 2: Determine the Comparison Range
The changelog for a version covers everything between the *previous* release and *this* one. Get the range right or entries leak across versions.

```bash
git describe --tags --abbrev=0                      # most recent tag (default --since)
git tag --sort=-version:refname | head -5           # recent tags, newest first
git tag --sort=-creatordate --merged HEAD | head -5 # tags reachable from HEAD, by date
```

**Choosing endpoints:**
- New release `X.Y.Z`: range is `<previous-tag>..<X.Y.Z tag or HEAD>`
- `Unreleased`: range is `<latest-tag>..HEAD`
- Explicit `--since`/`--until`: use those verbatim
- First release (no prior tags): range is the root commit `..HEAD` - use `git log` with no lower bound

**Comparing two arbitrary tags:**
```bash
git log v1.3.0..v1.4.0 --oneline --no-merges        # commits introduced between two tags
git log v1.3.0..v1.4.0 --merges --oneline           # the PRs merged in that window
```

### Step 3: Gather Changes from Every Source
Cross-reference commits, merge commits, and PR metadata - each fills gaps in the others.

```bash
# Raw commits in range (squash + rebase workflows live here)
git log <range> --no-merges --pretty=format:'%H%x09%s%x09%an'

# Merge commits - the PR-number source of truth for merge-commit workflows
git log <range> --merges --oneline

# Full PR metadata - titles, labels, and bodies carry the real intent
gh pr list --state merged --base main --limit 200 --json number,title,labels,body,mergedAt,author

# Contributors in range
git shortlog -sn --no-merges <range>

# Detect the remote for building links
git remote get-url origin
```

**Parse each commit / PR for:**
- **Conventional commit type and scope**: `feat(auth): add SSO support` → type `feat`, scope `auth`
- **PR number**: `(#123)` in the subject, or the merge-commit `Merge pull request #123`
- **Breaking-change markers**: `!` after the type (`feat!:`) or a `BREAKING CHANGE:` footer
- **Issue references**: `Fixes #456`, `Closes #789`, `Refs #42`
- **PR labels**: labels like `breaking`, `security`, `deprecation` override commit-type inference
- **Squash-merged PRs**: prefer the PR title over the noisy individual commit subjects

### Step 4: Categorize Changes
Group entries by the *kind* of change. When commit type and PR label disagree, the explicit label wins.

**Template:** `templates/entry-categorization-guide.md`
Decision rules mapping conventional-commit types, PR labels, and breaking markers to Keep a Changelog categories, with rewrite examples.

**Keep a Changelog format** (the six canonical categories, always in this order):

| Category | Maps from | Meaning for the reader |
|---|---|---|
| **Added** | `feat:`, `feature:` | New features and capabilities |
| **Changed** | `refactor:`, `perf:`, behavior changes, non-breaking API changes | Changes to existing functionality |
| **Deprecated** | `deprecate:`, `deprecation` label | Still works, but slated for removal - migrate away |
| **Removed** | `remove:`, deleted features/endpoints | Gone - will break callers that still use it |
| **Fixed** | `fix:`, `bugfix:` | Bug fixes |
| **Security** | `security:`, CVE fixes, `security` label | Vulnerability fixes - flag severity and CVE id |

**Conventional Changelog format** (when `--format conventional`):

| Category | Commit Types |
|---|---|
| **Features** | `feat:` |
| **Bug Fixes** | `fix:` |
| **Performance Improvements** | `perf:` |
| **Reverts** | `revert:` |
| **BREAKING CHANGES** | `!` or `BREAKING CHANGE:` footer (always its own top section) |
| **Documentation** | `docs:` (only if `--include-internal`) |

**Breaking changes get special handling regardless of format:**
- Collect them into a dedicated, top-of-version block (a `### ⚠ BREAKING CHANGES` heading in conventional format, or **BREAKING** prefixed bullets under their normal category in Keep a Changelog format)
- Each breaking entry must state: *what* broke, *why*, and the *migration path*
- Breaking changes force a major version bump (`X` in SemVer) - flag this in the Step 7 report if the proposed version does not reflect it

**Curation rules:**
- Skip internal commits by default: `chore:`, `ci:`, `build:`, `style:`, `test:`, `docs:` (unless `--include-internal`)
- Rewrite from the **user's perspective** - what changed for them, not how it was implemented
- Deduplicate: fold multiple commits for one feature into a single entry
- When a category has 5+ entries, optionally add descriptive sub-headings or group by scope
- Preserve existing entry formatting when updating an existing changelog

### Step 5: Map Changes to Semantic Versioning
The changes you categorized *determine* the next version - don't accept a version number that contradicts them.

| Highest-impact change in range | Required bump | Example |
|---|---|---|
| Any breaking change / removal | **MAJOR** | `1.4.2` → `2.0.0` |
| Any new feature (Added), non-breaking | **MINOR** | `1.4.2` → `1.5.0` |
| Only fixes / security / internal | **PATCH** | `1.4.2` → `1.4.3` |

- For `0.x.y` (pre-1.0), the rules shift down a level: breaking changes bump the **minor**, features/fixes bump the **patch**. Note this when the project is pre-1.0.
- Deprecations alone are a **MINOR** bump (you added a deprecation notice); the actual **Removed** entry that follows later is the MAJOR bump.
- If the user passed an explicit version that is *lower* than the change set requires, warn them in the report rather than silently complying.

### Step 6: Generate / Update CHANGELOG.md

**Template:** `templates/CHANGELOG.md`
A ready-to-use Keep a Changelog 1.1.0 skeleton with `[Unreleased]`, dated version sections, all six categories, and comparison link references - copy this verbatim when no changelog exists.

**If CHANGELOG.md exists:**
- Parse existing content to understand structure, heading depth, and link-reference style
- Promote the `[Unreleased]` section to the new version with today's date (`YYYY-MM-DD`) when cutting a release, then leave a fresh empty `[Unreleased]` above it
- Insert any new version section directly below the header block, above the previous newest version
- Update the `[Unreleased]` comparison link to point from the new tag to `HEAD`, and add a link reference for the new version
- Preserve all existing entries untouched

**If CHANGELOG.md doesn't exist:** copy `templates/CHANGELOG.md` and populate it.

**Link references** (the maintainable way to handle URLs):
- Auto-detect the repo URL from `git remote get-url origin` (normalize `git@github.com:owner/repo.git` → `https://github.com/owner/repo`)
- Generate comparison links between adjacent versions: `[1.5.0]: https://github.com/owner/repo/compare/v1.4.2...v1.5.0`
- The `[Unreleased]` link compares the newest tag to `HEAD`
- Link PR numbers to `/pull/<n>` and issue numbers to `/issues/<n>`

### Step 7: Handle Monorepos
Monorepos need either a single aggregate changelog or one per package - decide early and stay consistent.

- **Per-package changelogs** (most common): scope the git range to a path and write into that package's own file.
  ```bash
  git log <range> --no-merges -- packages/ui          # only commits touching this package
  ```
  Use the conventional-commit *scope* (`feat(ui): ...`) to route an entry to the right package when paths are ambiguous.
- **Single aggregate changelog**: keep one root `CHANGELOG.md` and add a sub-heading per package within each version section. Enable via `groupByScope` in config.
- **Independent vs. fixed versioning**: with independent versioning (Lerna/Changesets/Nx style) each package has its own version line and range; with fixed versioning all packages share one version and one range. Detect which from the tooling config and don't mix them.

### Step 8: Automate (Optional)
For repos with disciplined conventional commits, generation can be tool-driven. Use these to *bootstrap*, then apply the curation rules above - generated output is a draft, not a release.

**Template:** `templates/cliff.toml`
A `git-cliff` configuration: conventional-commit parsers, Keep a Changelog grouping, and link postprocessors - drop into the repo root and run `git-cliff`.

- **git-cliff** (language-agnostic, config-driven):
  ```bash
  git cliff --tag v1.5.0 -o CHANGELOG.md        # full regenerate up to a tag
  git cliff --unreleased --prepend CHANGELOG.md # prepend just the unreleased section
  ```
- **conventional-changelog** (Node ecosystem):
  ```bash
  npx conventional-changelog -p conventionalcommits -i CHANGELOG.md -s
  ```
- **Changesets** (monorepo, intent-based): contributors write `.changeset/*.md` files; `changeset version` consumes them. Respect existing `.changeset/` entries rather than re-deriving from git.

When automation is configured, prefer it for the mechanical pass and reserve manual editing for wording, breaking-change callouts, and grouping.

### Step 9: Validate
- Markdown is well-formed; headings nest correctly
- No duplicate entries within or across categories
- Version sections are in reverse-chronological order (newest first)
- Every link reference resolves and every inline `[#n]` has a matching definition
- Dates are `YYYY-MM-DD` and consistent
- The chosen version matches the SemVer impact from Step 5

### Step 10: Report
```
## Changelog Update

### Version: <version or Unreleased>  (SemVer bump: MAJOR|MINOR|PATCH)
### Period: <from-tag> → <to> (<N> commits, <N> PRs)

### Entries Generated
| Category | Count |
|---|---|
| Added | N |
| Changed | N |
| Deprecated | N |
| Removed | N |
| Fixed | N |
| Security | N |
| Total | N |

### Breaking Changes
- <none | list each with migration note>

### Skipped (internal)
- N chore/ci/build/test/docs commits excluded

### Contributors
- @user1 (N commits)
- @user2 (N commits)

### Next Steps
- Review entries for accuracy and user-facing wording
- Run `/genskills:git-commit` to commit the changelog update
- Run `/genskills:release-notes` to generate user-facing release notes
```

---

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences:
- `format`: "keep-a-changelog" | "conventional" - changelog format (default: "keep-a-changelog")
- `versionScheme`: "semver" | "calver" - how to interpret and propose version numbers (default: "semver")
- `tagPrefix`: string - tag prefix to strip/apply, e.g. `"v"` (default: `"v"`)
- `includeInternal`: boolean - include chore/ci/build/test/docs commits (default: false)
- `skipTypes`: string[] - commit types to always skip (default: `["chore","ci","build","style","test"]`)
- `linkPRs`: boolean - link PR numbers to the host (default: true)
- `linkIssues`: boolean - link issue references to the host (default: true)
- `breakingFirst`: boolean - hoist breaking changes to the top of each version section (default: true)
- `groupByScope`: boolean - sub-group entries by scope/package in monorepos (default: false)
- `monorepoMode`: "aggregate" | "per-package" - how to lay out changelogs in a monorepo (default: "aggregate")
- `contributors`: boolean - include contributor list in the report (default: true)
