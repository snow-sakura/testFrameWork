## PR Review: #<number> - <title>

### Verdict: ✅ Approve / ⚠️ Request Changes / 💬 Comment
<One-line rationale - e.g. "Solid change; one blocker in the auth path before merge.">

### Summary
<2-3 sentences: what the PR does, whether it achieves its stated intent, and the
overall quality bar. Note PR size and CI status here.>

- CI: <✅ all green | ⚠️ N failing - see below | ⏳ pending>
- Size: <+additions / -deletions across N files>
- Draft: <yes - early feedback only | no>

### Blockers (must fix before merge)
- 🔴 **file.ts:42** - <what is wrong, *why* it matters, and the concrete fix.>

### Suggestions (should fix)
- 🟡 **file.ts:88** - <improvement + recommended approach.>

### Nits (optional)
- 🔵 **file.ts:15** - <minor polish; safe to ignore.>

### Questions
- ❓ **file.ts:60** - <ask about intent before assuming a bug.>

### What I Liked
- 👍 <Specific good pattern, clean abstraction, or thorough test worth naming.>

### Testing Checklist
- [ ] Unit tests cover the new logic
- [ ] Edge cases handled (null, empty, boundary)
- [ ] Integration/contract test for API changes
- [ ] CI is green on required checks
- [ ] Manual testing steps documented in the PR description

### Follow-ups
- <Suggested next action, e.g. "Run /genskills:security-audit on the auth change.">
