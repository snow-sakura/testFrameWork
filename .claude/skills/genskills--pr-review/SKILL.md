---
name: genskills:pr-review
description: >
  Review incoming pull requests via the gh CLI - fetch the diff, understand the
  change, post inline comments, and approve or request changes.
  Triggers on: "review PR", "review pull request", "PR review", "check this PR",
  "review #123".
user-invocable: true
argument-hint: "[PR number or URL] [--approve|--request-changes|--comment] [--post]"
allowed-tools: "Read, Grep, Glob, WebFetch, Bash(gh pr view*), Bash(gh pr diff*), Bash(gh pr checks*), Bash(gh pr review*), Bash(gh pr comment*), Bash(gh api*), Bash(gh run*), Bash(git fetch*), Bash(git log*), Bash(git diff*), Bash(git blame*), Bash(npm test*), Bash(npx *)"
genskills-version: "1.5.0"
genskills-category: "workflow"
genskills-depends: []
---

# PR Review

The reviewer's playbook for turning a pull request into clear, actionable, kind
feedback - and recording the verdict on GitHub. This skill owns the *workflow*:
fetching the PR with `gh`, reading the change in context, posting inline
comments, and submitting an approve / request-changes / comment review.

For the deep, multi-dimensional *analysis* of the code itself (correctness,
security, performance, maintainability), this skill leans on
`/genskills:code-review` rather than re-deriving its dimensions. Think of
pr-review as the envelope and code-review as the letter inside.

## Core Principles

Internalize these before you type a single comment:

1. **Review the intent, the diff, and the tests together.** A diff in isolation
   lies. Read the PR description and linked issue to learn what the author *meant*
   to do, then judge whether the code does it - and whether the tests prove it.
2. **Be specific and be kind.** Every comment points at a line, explains *why*
   it matters, and proposes a concrete fix or question. Critique the code, never
   the coder. Praise good work out loud - reviews are not just gatekeeping.
3. **Block only on real issues.** Reserve "request changes" for correctness bugs,
   security holes, data-loss risk, or broken contracts. Style and taste are
   suggestions or nits, not blockers. Do not hold a PR hostage to personal
   preference.
4. **Verify CI before you opine.** A red pipeline changes the conversation. Check
   `gh pr checks` first - never approve over failing required checks, and read
   the failing logs before assuming the author is at fault.
5. **Distinguish "must fix" from "could improve" explicitly.** Ambiguous feedback
   wastes round-trips. Label every finding with a severity so the author knows
   exactly what gates the merge.
6. **You are a guest in someone else's change.** Default to trusting the author's
   context. Ask questions before asserting bugs; you may be missing why a choice
   was made.

---

## Process

### Step 0: Load Context

- Check `CLAUDE.md` at the repo root for review guidelines, team conventions,
  required checks, and merge standards you MUST honor.
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see
  Configuration below).
- Confirm `gh` is authenticated: `gh auth status`. If not, stop and tell the
  user to run `gh auth login`.
- Identify the tech stack from `package.json`, `pyproject.toml`, `go.mod`, or
  equivalent so you know which test commands and idioms apply.

### Step 1: Fetch the PR

Parse `$ARGUMENTS` for a PR number (`#123` / `123`) or a full URL. If a URL from
another repo, pass it through - `gh` resolves it. If nothing is given, run
`gh pr list` and ask which PR to review.

```bash
# Metadata: title, description, author, branches, files, stats, review state
gh pr view <number> --json title,body,author,baseRefName,headRefName,\
files,additions,deletions,commits,labels,reviewDecision,isDraft,mergeable

# The full unified diff
gh pr diff <number>

# CI / check status
gh pr checks <number>
```

Gather and note:

- **Title, description, and linked issues** - the author's stated intent.
- **Draft status** - if `isDraft` is true, calibrate: the author wants early
  feedback, not a merge gate. Say so.
- **Size** - additions/deletions and file count. A 2000-line PR cannot be
  reviewed as carefully as a 50-line one; flag oversized PRs and consider asking
  for a split.
- **Labels and existing review decision** - has someone already reviewed?

### Step 2: Check CI Status First

```bash
gh pr checks <number>
```

- All green: proceed with confidence.
- Failing required checks: read the logs before judging the diff. A failing
  check may be the most important finding.

```bash
gh run view <run-id> --log-failed       # failed steps only
gh run view <run-id> --job <job-id> --log
```

- If CI is failing for reasons unrelated to the PR (flaky test, infra outage),
  note it so the author is not blamed. If the failure is in the PR's own changes,
  that becomes a blocker regardless of how clean the code reads.
- For diagnosing *why* a pipeline failed in depth, hand off to
  `/genskills:ci-fix`.

### Step 3: Understand the Change

Before critiquing, build a mental model of what changed and why.

- **Read the diff end to end once** without commenting, to grasp the shape.
- **Read the full files** for any non-trivial change, not just the diff hunks -
  context outside the diff often reveals whether a change is correct.
- **Trace the blast radius**: `Grep` for callers of changed functions and
  changed public APIs. A signature change three files away may break consumers
  not in this PR.

```bash
git log --oneline -5 <baseRefName>..<headRefName>   # commit narrative
git diff <baseRefName>...<headRefName> -- <path>    # scoped diff
git blame -L <start>,<end> <file>                    # why this line exists
```

- **Map the diff against the description.** Does every change serve the stated
  goal? Unexplained, unrelated changes ("while I was here...") deserve a question.

### Step 4: Structured Review

Walk the change across the standard review dimensions. **Do not re-derive these
from scratch** - run the deep analysis with `/genskills:code-review --pr <number>`
and fold its findings into the PR review. At minimum, scan for:

- **Correctness** - logic errors, edge cases, null/undefined, race conditions,
  unhandled error paths introduced by the change.
- **Security** - injection, auth/authz gaps, hardcoded secrets, unsafe
  deserialization. For anything non-trivial, escalate to
  `/genskills:security-audit`.
- **Performance** - N+1 queries, unbounded fetches, accidental O(n²), missing
  indexes, leaked listeners/subscriptions.
- **Maintainability** - naming intent, right abstraction level, consistency with
  surrounding code, DRY without premature generalization.
- **Tests** - are the new paths and edge cases covered? Do tests assert behavior
  rather than implementation? Run them when feasible:
  `npm test`, `npx vitest run`, `pytest`, `go test ./...`.
- **Types & contracts** - no gratuitous `any`, API/type changes propagated to
  consumers, breaking changes called out and versioned.

**Template:** `templates/review-checklist.md`
A dimension-by-dimension checklist to run against each PR so nothing is skipped.

Classify every finding so severity is unambiguous:

| Level | Meaning | Marker | Gates merge? |
|---|---|---|---|
| **Blocker** | Bug, security hole, data-loss risk, broken contract | 🔴 | Yes |
| **Suggestion** | Performance or maintainability improvement | 🟡 | No |
| **Nit** | Style or minor polish | 🔵 | No |
| **Question** | Need author's intent before judging | ❓ | Maybe |
| **Praise** | Good pattern worth reinforcing | 👍 | No |

### Step 5: Write the Review

Assemble findings into a structured summary. Lead with the verdict and a one-line
rationale so the author knows the outcome before reading the details.

**Template:** `templates/pr-review-summary.md`
The full PR review write-up: verdict, blockers, suggestions, nits, questions,
praise, and a testing checklist.

When phrasing individual comments, prefer questions and concrete proposals over
verdicts. Tone determines whether feedback lands or bounces.

**Template:** `templates/comment-phrasing-guide.md`
Before/after examples for rewriting blunt comments into specific, kind, actionable
ones - plus the GitHub suggested-changes syntax.

### Step 6: Post Inline Comments

Line-level comments belong on the lines they reference, not buried in a summary.
The most reliable path is a single batched review submission via the API, which
lets you attach multiple inline comments to one review event.

For a quick single inline comment during review:

```bash
# Comment on a specific line of a specific file in the PR
gh pr review <number> --comment \
  --body "Consider extracting this into a helper - it's duplicated in foo.ts:88."
```

For precise line-anchored comments, use the reviews API with a comments array:

```bash
gh api repos/{owner}/{repo}/pulls/<number>/reviews \
  --method POST \
  -f event=COMMENT \
  -f body="See inline notes." \
  -f 'comments[][path]=src/auth.ts' \
  -F 'comments[][line]=42' \
  -f 'comments[][body]=This bypasses the auth check when `userId` is null.'
```

**Suggested changes** let the author accept a fix with one click. Use a
` ```suggestion ` fenced block inside the comment body - the content becomes a
committable patch for that exact line range:

````markdown
```suggestion
const userId = session?.user?.id ?? throwUnauthorized();
```
````

Keep suggestions to the exact lines being replaced; GitHub maps the block onto
the commented range. See the phrasing guide template for the full syntax.

### Step 7: Submit the Verdict

Choose the review event deliberately, honoring Core Principle #3 (block only on
real issues):

```bash
# Approve - no blockers, optionally with praise/nits in the body
gh pr review <number> --approve --body "$(cat review-body.md)"

# Request changes - one or more blockers exist
gh pr review <number> --request-changes --body "$(cat review-body.md)"

# Comment - feedback without a gate (drafts, partial reviews, discussion)
gh pr review <number> --comment --body "$(cat review-body.md)"
```

**Gate the submission on user intent.** Unless `autoPost` is true in config or
the user passed `--post` (or an explicit `--approve` / `--request-changes` /
`--comment` flag), present the drafted review and ask before posting:

```
Drafted review with 1 blocker, 2 suggestions. Post to GitHub? (approve / request-changes / comment / hold)
```

Map the decision: any blocker present → `--request-changes`; clean → `--approve`;
draft PR or partial pass → `--comment`. Never approve over a failing required
check (Core Principle #4).

### Step 8: Offer Follow-up Actions

After posting (or drafting), suggest relevant next steps:

- "Run `/genskills:code-review --pr <number>` for a deeper line-by-line analysis"
  if you kept this pass high-level.
- "Run `/genskills:security-audit` - the auth change in `src/auth.ts` warrants a
  focused security pass."
- "Run `/genskills:ci-fix` to diagnose the failing pipeline" if CI is red.
- "Run `/genskills:test-generator` to cover the untested branches in `parser.ts`."
- Once the author addresses feedback, re-fetch and re-review only the new commits:
  `gh pr diff <number>` after `git fetch`.

---

## Etiquette and Anti-Patterns

A few hard-won rules that separate a helpful review from an annoying one:

- **Do not nitpick a draft.** Match feedback depth to PR intent.
- **Do not rewrite the PR in comments.** If you would redesign it, say so in the
  summary and discuss - do not leave forty inline rewrites.
- **Do not approve what you did not read.** A rubber-stamp "LGTM" on a 1500-line
  PR helps no one and erodes trust in reviews.
- **Do not let bikeshedding gate a merge.** If a linter or formatter could decide
  it, it is a nit at most - or better, automate it (`/genskills:lint-fix`).
- **Resolve, do not relitigate.** When the author responds to a thread and
  addresses it, mark it resolved and move on.
- **One review event, not twenty notifications.** Batch inline comments into a
  single submitted review rather than firing individual comments.

---

## Configuration

Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences:

- `autoPost`: boolean - submit the review to GitHub without asking for
  confirmation (default: `false`).
- `defaultEvent`: `"approve" | "request-changes" | "comment"` - the review event
  to use when severity is ambiguous and the user did not specify (default:
  `"comment"`).
- `focusAreas`: string[] - review dimensions to prioritize, e.g.
  `["security", "tests"]` (default: `[]`, meaning all dimensions).
- `skipNits`: boolean - omit nit-level findings from the review (default:
  `false`).
- `requireGreenCI`: boolean - refuse to approve while required checks are failing
  (default: `true`).
- `maxFileLines`: number - skip files larger than N lines in the line-by-line
  pass, reviewing only their interfaces (default: `1000`).
- `useSuggestedChanges`: boolean - emit ` ```suggestion ` blocks for one-line
  fixes instead of prose (default: `true`).
- `praiseThreshold`: `"off" | "notable" | "generous"` - how readily to leave
  praise comments (default: `"notable"`).

## Related Skills

- `/genskills:code-review` - the deep correctness/security/performance analysis
  this skill delegates to.
- `/genskills:pr-create` - the other side of the workflow: opening a PR.
- `/genskills:ci-fix` - diagnose and fix the failing checks you surface here.
- `/genskills:security-audit` - focused security pass for risky diffs.
- `/genskills:test-generator` - fill the coverage gaps you flag.
