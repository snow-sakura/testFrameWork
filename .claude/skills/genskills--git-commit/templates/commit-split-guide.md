# Commit Split Guide

Decide whether one working tree of changes should become one commit or several,
then separate them cleanly.

## When to split into multiple commits

Split when ANY of these is true:

- The changes serve **two or more distinct purposes** (a bug fix + an unrelated
  refactor; a feature + a dependency bump).
- You would need the word **"and"** to honestly describe the commit.
- Part of the change is **risky** and part is **trivial** - reviewers and future
  reverts benefit from isolating the risky part.
- Different parts have **different types** (a `feat` mixed with a `docs` and a `test`).
- One part could be reverted independently without breaking the other.

## When to keep it as one commit

- All edits exist solely to make one change work (the feature plus the test plus
  the doc string that describes it).
- Splitting would produce a commit that does not build or pass tests on its own
  (each commit should ideally be independently valid).

## Recipe A: separate files into different commits

```bash
git add src/feature.js src/feature.test.js
git commit -m "feat(x): add feature"

git add README.md
git commit -m "docs(x): document the feature"
```

## Recipe B: split changes WITHIN a single file (hunk staging)

```bash
git add -p path/to/file
#   y = stage this hunk
#   n = skip this hunk
#   s = split into smaller hunks
#   e = manually edit the hunk to stage sub-lines
git commit -m "fix(x): the focused change"

git add path/to/file          # stage the remainder
git commit -m "refactor(x): the rest"
```

## Recipe C: set aside unrelated work with stash

```bash
git stash push -m "wip: unrelated experiment" path/to/unrelated.js
# ... make and commit the focused change ...
git stash pop                 # bring the experiment back
```

## Recipe D: undo a commit you already made, then re-split (local only)

```bash
git reset --soft HEAD~1       # uncommit, keep all changes staged
git restore --staged .        # unstage everything
# ... now re-stage selectively into multiple commits ...
```

> Only re-split commits that have NOT been pushed to a shared branch.
