---
name: genskills:release-notes
description: >
  Generate polished release notes for a version, suitable for GitHub Releases
  or user-facing announcements. Triggers on: "release notes", "write release",
  "create release", "publish release".
user-invocable: true
argument-hint: "[version tag] [--publish] [--prerelease] [--target github|slack|email|blog|in-app]"
allowed-tools: "Read, Write, Grep, Glob, Bash(git log*), Bash(git tag*), Bash(git shortlog*), Bash(git describe*), Bash(git diff*), Bash(gh release*), Bash(gh pr*), Bash(gh api*)"
genskills-version: "1.5.0"
genskills-category: "project-management"
genskills-depends:
  - genskills:changelog-gen
---

# Release Notes

Turn a list of merged changes into a polished, human-facing announcement that tells people *what they can do now and why they should care* - not a diff dump. This skill owns the **narrative**: the highlights, the framing, the upgrade story, the credit. It is the celebratory front door to a release.

It is deliberately distinct from its neighbors and **cross-links rather than duplicates** them:
- `genskills:changelog-gen` maintains the raw, exhaustive `CHANGELOG.md` (every change, Keep-a-Changelog format). Release notes are *curated and editorialized* from it - fewer entries, more story.
- `genskills:release` owns the *mechanics* of shipping (version bump, tagging, building, publishing to registries). It calls this skill for the announcement prose; this skill does not bump versions or publish artifacts.

When in doubt: the changelog is the record, the release notes are the pitch.

## Core Principles

Internalize these before you write a word:

1. **Lead with user value, not code.** Every entry answers "what can the reader do now, or what no longer hurts?" - never "what file changed." If a change has no observable effect on users, it does not belong in user-facing notes.
2. **Highlight the headline, bury nothing.** Readers skim. The top 1-3 features carry the release; surface them first, name them concretely, and let everything else fall into the body. An alphabetical wall of commits is a failure.
3. **Plain language over jargon.** Write for the widest plausible audience for the channel. Expand acronyms, drop internal codenames, prefer the verb the user performs ("export to PDF") over the mechanism ("serialize via the new renderer").
4. **Call out breaking changes loudly, with a migration path.** A breaking change without migration steps is a trap. Flag it prominently, show before/after, and link the full migration guide. Reassure unaffected users explicitly.
5. **Credit contributors generously.** Releases are made by people. List them, welcome first-timers by name, and thank issue reporters where it fits. Generosity here compounds community goodwill.
6. **Match the channel and the existing voice.** A GitHub Release, a blog post, a Slack ping, and an in-app card are different registers. Read prior releases first and match their tone, structure, and emoji conventions.

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow any release/announcement conventions documented there
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below)
- Check for existing releases to match tone and format: `gh release list --limit 5`
- If previous releases exist, read the most recent one to match style, structure, and emoji use: `gh release view <tag>`
- If a `CHANGELOG.md` exists, read its entry for this version first - it is the highest-quality source (already curated)

### Step 1: Parse Arguments & Determine Version
Parse `$ARGUMENTS`:
- First positional: version tag (e.g., `v1.2.0`)
- `--publish`: create the GitHub Release after generating notes
- `--prerelease`: mark as pre-release
- `--draft`: create as draft release
- `--target`: output format - "github" (default) | "slack" | "email" | "blog" | "in-app" | "markdown"
- `--attach`: attach build artifacts from dist/ or build/

If no version provided, analyze changes and suggest based on semver:

| Commit Pattern | Suggested Bump |
|---|---|
| `BREAKING CHANGE:` footer or `!` in type | **major** |
| `feat:` commits present | **minor** |
| Only `fix:` commits | **patch** |

Show current version (from package.json, pyproject.toml, Cargo.toml, or latest tag) and suggested next. (Note: this skill *suggests* a version for naming the notes; actually bumping and tagging is `genskills:release`'s job.)

### Step 2: Gather & Derive Changes
Collect information from multiple sources, then **derive** user-facing entries from them - do not paste raw output.

```bash
# Tag range
git describe --tags --abbrev=0                                    # Previous tag
git log <prev-tag>..HEAD --oneline --no-merges                   # Commits

# PR details (richer, user-facing descriptions than commits)
gh pr list --state merged --base main --limit 200 \
  --json number,title,body,labels,author,mergedAt

# Contributors (see "Generating Contributor Lists" below)
git shortlog -sn --no-merges <prev-tag>..HEAD

# Stats
git diff --stat <prev-tag>..HEAD | tail -1                       # Files, insertions, deletions
```

**Source priority (best to fallback):**
1. `CHANGELOG.md` entries for this version - already curated; editorialize, don't re-derive
2. PR titles and descriptions - user-facing language, linked issues, labels for categorization
3. Commit messages - fallback for changes that landed without a PR

**Deriving entries (the editorial step):**
- Map conventional-commit / PR-label types to sections: `feat` -> What's New, `perf`/`refactor`(user-visible) -> Improvements, `fix` -> Bug Fixes, `!`/`BREAKING CHANGE` -> Breaking Changes, security advisories -> Security.
- **Drop the noise.** Chores, CI tweaks, internal refactors, dependency bumps with no user effect, test-only changes - omit from user-facing notes (they live in the changelog). Rewrite each surviving entry from the user's perspective.
- Use the highlights worksheet to rank and pick the top 1-3 before writing.

**Template:** `templates/highlights-template.md`
Worksheet to distill a raw changelog/commit list into the 1-3 highlights and classify the rest into sections.

### Step 3: Tailor to Audience
The single biggest quality lever is matching the entry to *who reads it*. Most releases have a mixed audience; lead with whichever dominates your channel.

| Audience | They care about | Write it as | Example |
|---|---|---|---|
| **End user / customer** | What they can now do, what stopped breaking | Benefit-first, no jargon, screenshots/GIFs | "You can now export reports to PDF in one click." |
| **Developer / integrator** | API changes, new options, breaking contracts, migration | Precise, code samples, version-pinned, links to docs | "`createClient()` now accepts a `timeout` option (ms)." |
| **Operator / admin** | Config changes, defaults, deployment impact, rollout | Action-oriented, call out required steps | "New `MAX_POOL` env var; defaults preserved if unset." |

Rules of thumb:
- A pure **end-user** channel (blog, in-app, customer email) hides almost all developer-internal detail and links out for depth.
- A **developer** channel (GitHub Release for a library, dev newsletter) keeps API specifics and migration code inline.
- When unsure, write the GitHub Release as the canonical superset, then **derive** lighter channel variants from it.

### Step 4: Structure the Notes
Use this canonical section order; **include only sections that have content.** Skip empty Breaking Changes / Security / Deprecations rather than printing "None."

**Template:** `templates/github-release-notes.md`
Full GitHub Release body: highlights, what's new, improvements, fixes, breaking changes + migration, security, deprecations, dependencies, upgrade guide, contributors, stats, full-changelog link.

1. **Highlights** - 1-3 sentences + the marquee features. The most-read section. Lead here.
2. **What's New** - new user-visible capabilities, each with a PR link and contributor credit where apt.
3. **Improvements** - performance, UX, reliability; quantify when you can ("30% faster cold start").
4. **Bug Fixes** - "Fixed <symptom> when <condition>", past tense, user-observable only.
5. **Breaking Changes** - prominent warning, before/after diff, and a link to the migration guide (see below).
6. **Security** - flag prominently, include CVE IDs and severity when available.
7. **Deprecations** - what's deprecated, the replacement, and the removal version.
8. **Dependencies** - only notable bumps (security/feature/compatibility), not every lockfile change.
9. **Upgrade Guide** - the install/upgrade command and any required migration steps.
10. **Contributors** - thank everyone; welcome first-timers by name.
11. **Stats** + **Full Changelog** compare link.

**Writing rules:**
- Write from the user's perspective - what they can now do, not what code changed.
- Group related changes under descriptive headings; quantify improvements where possible.
- Link PR numbers for traceability; link issues for context.
- Past tense, consistent voice ("Added", "Fixed", "Improved").
- Highlight security fixes prominently with CVE IDs.

### Step 4b: Linking Migration Guides
Breaking changes need a path, not just a warning.

- If the repo has a `MIGRATION.md`, `UPGRADING.md`, or `docs/migrating/<version>.md`, link to it directly and inline only the minimal before/after diff.
- If no guide exists and the break is non-trivial, draft a short migration section inline (before/after code, the error users will see, the fix) and recommend the maintainer promote it to a dedicated doc.
- For framework/API migrations, cross-link `genskills:migrate` for the assisted-migration workflow.
- Always show the **error a stuck user will see** next to its fix - that is what people grep for.

### Step 5: Output for the Target Channel
Generate the requested `--target` variant, derived from the canonical notes.

**Template:** `templates/user-facing-announcement.md`
Channel-specific variants for non-developer audiences: blog post, email, Slack/Discord, and in-app "What's New" card.

- **github** (default): the full structured body from `templates/github-release-notes.md`.
- **blog / email / slack / in-app**: lighter, benefit-led variants from `templates/user-facing-announcement.md`. Strip developer-internal entries, lead with the headline, link out for depth.
- **GitHub Release vs blog vs in-app** - pick by reach and permanence: the GitHub Release is the canonical, permanent, developer-facing record; the blog/email is the marketing narrative for a broad audience; the in-app card is a single-CTA nudge for active users. Generate the GitHub Release first and derive the rest so they never drift.

### Step 6: Generating Contributor Lists
Credit is a core principle, so do it properly.

```bash
# Names + commit counts in the range
git shortlog -sn --no-merges <prev-tag>..HEAD

# Map to GitHub handles via merged PRs (more reliable than email guessing)
gh pr list --state merged --base main --limit 200 \
  --search "merged:><prev-tag-date>" --json author,number \
  --jq '[.[].author.login] | unique'

# First-time contributors: handles in this range absent from prior history
gh api repos/<owner>/<repo>/contributors --paginate --jq '.[].login'
```

- Prefer GitHub `@handles` over raw git names/emails for GitHub Releases.
- De-duplicate identities (same person, multiple emails/handles).
- Detect and **welcome first-time contributors by name** - diff this release's contributors against prior history.
- Exclude bots (`dependabot`, `renovate`, `github-actions`) unless the project credits them.
- Optionally thank issue reporters and reviewers where the project culture values it.

### Step 7: Publish (if --publish or user confirms)
Show the release notes for review first, then ask:
```
Publish this as a GitHub Release for <tag>? (y/n)
```

If confirmed:
```bash
gh release create "<tag>" \
  --title "v1.2.0" \
  --notes "$(cat <<'EOF'
<release-notes-content>
EOF
)"

# Optional flags
--prerelease        # For pre-release versions
--draft             # Save as draft
--target <branch>   # Target branch (default: main)

# Attach artifacts if --attach or artifacts exist
gh release upload "<tag>" dist/*.tar.gz dist/*.zip
```

> If you are running the full ship pipeline (bump -> tag -> build -> publish), prefer `genskills:release`, which calls this skill for the prose and owns the irreversible publish steps.

### Step 8: Report
```
## Release Notes Generated

### Version: <tag>
### Target: <github|blog|email|slack|in-app>

### Content Summary
| Section | Entries |
|---|---|
| Highlights | N |
| What's New | N |
| Improvements | N |
| Bug Fixes | N |
| Breaking Changes | N |
| Security | N |
| Deprecations | N |
| Contributors | N (first-timers: N) |

### Status
- GitHub Release: <created|draft|not published>
- Artifacts attached: <list or none>

### Follow-up
- Update CHANGELOG.md: run `/genskills:changelog-gen <version>`
- For the full ship pipeline (bump, tag, build, publish): run `/genskills:release`
- For breaking-change migration help: run `/genskills:migrate`
- Announce in team/community channels (use the blog/slack/email variants)
- Monitor for post-release issues
```

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (this file is read if present; do not create it):
- `tagPrefix`: string - version tag prefix (default: "v")
- `includeContributors`: boolean - list contributors (default: true)
- `welcomeFirstTimers`: boolean - call out first-time contributors by name (default: true)
- `excludeBots`: boolean - omit dependabot/renovate/bots from credits (default: true)
- `includeStats`: boolean - include commit/file stats (default: true)
- `autoPublish`: boolean - publish to GitHub without confirmation (default: false)
- `prerelease`: boolean - mark as pre-release by default (default: false)
- `defaultTarget`: "github" | "blog" | "email" | "slack" | "in-app" - default output format (default: "github")
- `attachArtifacts`: boolean - auto-attach build artifacts (default: false)
- `highlightSecurity`: boolean - prominently flag security fixes (default: true)
- `maxHighlights`: number - cap on highlighted features (default: 3)
- `migrationGuidePath`: string - path to MIGRATION.md/UPGRADING.md to link for breaking changes (default: auto-detect)
