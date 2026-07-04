# Highlights Worksheet

Use this to distill a raw changelog / commit list into the 1-3 things users actually care about,
*before* writing the full notes. The Highlights section is the most-read part of any release.

## Step 1: Dump every notable change

| Change | PR | User-visible? | Audience | Impact (1-5) |
|---|---|---|---|---|
| <change> | #NN | yes / no | end-user / developer / both | 4 |
| <change> | #NN | yes / no | end-user / developer / both | 2 |

> Internal-only refactors, CI tweaks, and chores are `User-visible? = no` - they do NOT belong in
> highlights, and usually not in user-facing notes at all.

## Step 2: Rank and pick the top 1-3

Sort by Impact, then pick at most 3. A highlight should:
- Name a concrete capability or outcome ("export to PDF"), not a mechanism ("refactored renderer")
- Be understandable by someone who has never read the code
- Lead with the verb the user performs or the benefit they receive

## Step 3: Write each highlight

For each chosen item:

- **<Feature name>** - <what the user can now do>, <why it matters in one clause>. ([#PR](url))

### Headline sentence (top of the release)

> <One sentence a non-technical reader could repeat. This is the tweet / subject line / card title.>

## Step 4: Classify the remainder for the body

| Bucket | Goes to section |
|---|---|
| New capability, user-visible | What's New |
| Faster / smoother / more reliable | Improvements |
| Something that was broken now works | Bug Fixes |
| Changes a contract consumers depend on | Breaking Changes (+ migration) |
| Vulnerability fix | Security (flag prominently, add CVE) |
| Internal only | Omit from user-facing; leave to CHANGELOG.md |

## Anti-patterns to avoid

- Burying the headline feature in a long alphabetical list
- Restating commit messages verbatim ("fix: null check in handler")
- Listing every dependency bump as a highlight
- Mixing developer-internal changes into an end-user announcement
