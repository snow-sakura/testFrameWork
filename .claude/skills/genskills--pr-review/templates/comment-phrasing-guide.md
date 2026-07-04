# Inline Comment Phrasing Guide

Feedback only helps if it lands. The same finding can read as an attack or as
help depending on phrasing. Critique the code, propose a fix, and assume good
faith.

## The shape of a good comment

1. **Anchor** - point at the exact line.
2. **Observation** - what you see, neutrally.
3. **Why** - the consequence or risk.
4. **Proposal** - a concrete fix, suggestion block, or genuine question.

> 🔴 **auth.ts:42** - When `session.user` is null this dereferences undefined and
> throws a 500 instead of returning 401. Guard it before reading `.id`:
> ```suggestion
> const userId = session?.user?.id;
> if (!userId) return unauthorized();
> ```

## Before → After

| Blunt / vague | Specific & kind |
|---|---|
| "This is wrong." | "This returns 500 instead of 401 when `user` is null - can we guard it?" |
| "Why would you do this?" | "What's the reason for the manual loop here vs `map`? Want to make sure I'm not missing a constraint." |
| "Bad naming." | "`data` is hard to follow three calls deep - rename to `parsedInvoice`?" |
| "Use a helper." | "This block is duplicated in `foo.ts:88`. Extract a `formatMoney()` shared helper?" |
| "Tests?" | "The `discount > 100` branch isn't covered - can we add a case so it doesn't regress?" |
| "Don't do this." | "This pattern works, but it'll re-render on every keystroke. Memoizing the callback avoids it." |

## Tone rules

- Prefer **questions** when you might be missing context: "Is X intentional?"
- Prefer **"we"** over **"you"**: "Can we guard this?" not "You forgot to guard this."
- State the **why**, always. "It's cleaner" is not a why; "it avoids the N+1" is.
- Separate **must** from **could**. Lead blockers with 🔴; mark optional polish 🔵
  and add "non-blocking" so the author does not over-index on it.
- **Praise sincerely and specifically.** "👍 Nice - the early return flattens the
  nesting and reads much better."

## GitHub suggested-changes syntax

A ` ```suggestion ` fenced block becomes a one-click committable patch for the
commented line range. The block content replaces exactly the lines you comment on.

````markdown
```suggestion
const total = items.reduce((sum, i) => sum + i.cents, 0);
```
````

Rules:
- The block must contain the **full replacement** for the commented lines.
- To replace multiple lines, start the inline comment on the first line and span
  the range when commenting via the API (`start_line` + `line`).
- Keep suggestions surgical - one logical fix per block. Do not bundle a rename
  and a logic change in one suggestion.
- Use suggestions for mechanical fixes (typos, guards, renames); use prose for
  anything requiring judgment or discussion.

## Posting via gh

```bash
# Single inline comment as part of a comment-only review
gh pr review <number> --comment --body "See note on auth.ts."

# Batched inline comments anchored to lines (one review event, many comments)
gh api repos/{owner}/{repo}/pulls/<number>/reviews \
  --method POST \
  -f event=COMMENT \
  -f body="Inline notes attached." \
  -f 'comments[][path]=src/auth.ts' \
  -F 'comments[][line]=42' \
  -f 'comments[][body]=Guard `session.user` before reading `.id`.'
```
