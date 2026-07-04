#!/usr/bin/env bash
# Guarded, non-interactive rebase of the current branch onto a fresh base.
# Detects whether the branch is shared (tracking + open PR) and refuses to
# auto-force-push in that case. Never uses interactive (-i) rebase.
#
# Usage:
#   ./rebase-workflow.sh [base]        # base defaults to the default branch
#   ./rebase-workflow.sh main
#   PUSH=1 ./rebase-workflow.sh        # force-with-lease push after a clean rebase

set -euo pipefail

CURRENT="$(git branch --show-current)"
[ -z "$CURRENT" ] && { echo "Detached HEAD - checkout a branch first."; exit 1; }

# Refuse to clobber the default branch.
DEFAULT="$(git symbolic-ref refs/remotes/origin/HEAD 2>/dev/null | sed 's@^refs/remotes/origin/@@' || true)"
[ -z "$DEFAULT" ] && { git show-ref --verify -q refs/heads/main && DEFAULT=main || DEFAULT=master; }
BASE="${1:-$DEFAULT}"

if [ "$CURRENT" = "$DEFAULT" ]; then
  echo "Refusing to rebase the default branch ($DEFAULT)."; exit 1
fi

# Require a clean tree.
if [ -n "$(git status --porcelain)" ]; then
  echo "Working tree not clean. Commit or stash first."; exit 1
fi

git fetch origin

# Shared-branch detection.
SHARED=0
if git rev-parse --abbrev-ref '@{upstream}' >/dev/null 2>&1; then
  if command -v gh >/dev/null 2>&1 && \
     [ -n "$(gh pr list --head "$CURRENT" --state open --json number -q '.[].number' 2>/dev/null)" ]; then
    SHARED=1
  fi
fi

echo "Rebasing '$CURRENT' onto 'origin/$BASE' (shared=$SHARED)"

# Non-interactive rebase. On conflict, git pauses; resolve, 'git add', then
# 'git rebase --continue'. Bail out any time with 'git rebase --abort'.
if ! git rebase "origin/$BASE"; then
  echo
  echo "Conflicts. Resolve files, then: git add <files> && git rebase --continue"
  echo "To bail out cleanly:            git rebase --abort"
  exit 1
fi

echo "Rebase clean."

if [ "${PUSH:-0}" = "1" ]; then
  if [ "$SHARED" = "1" ]; then
    echo "Branch is SHARED (open PR + tracking)."
    echo "Force-pushing rewrites history for collaborators - aborting auto-push."
    echo "If you are certain, run manually: git push --force-with-lease"
    exit 1
  fi
  # --force-with-lease aborts if the remote moved since the last fetch.
  git push --force-with-lease
  echo "Pushed with lease guard."
else
  echo "Skipping push. To publish: git push --force-with-lease  (PUSH=1 to automate on unshared branches)"
fi
