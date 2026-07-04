#!/usr/bin/env bash
# Detect and prune merged / gone / stale local branches.
# Dry-run by default. Pass --delete to actually remove safe (merged + gone) branches.
# Never touches the current branch, the default branch, or branches with open PRs.
#
# Usage:
#   ./cleanup-stale-branches.sh              # report only
#   ./cleanup-stale-branches.sh --delete     # delete merged + gone branches (after PR check)
#   STALE_DAYS=14 ./cleanup-stale-branches.sh

set -euo pipefail

STALE_DAYS="${STALE_DAYS:-30}"
DO_DELETE=0
[ "${1:-}" = "--delete" ] && DO_DELETE=1

# Refresh remote state; prune deleted upstreams so [gone] branches surface.
git fetch --prune

# Resolve default branch (origin/HEAD -> main -> master).
DEFAULT="$(git symbolic-ref refs/remotes/origin/HEAD 2>/dev/null | sed 's@^refs/remotes/origin/@@' || true)"
[ -z "$DEFAULT" ] && { git show-ref --verify -q refs/heads/main && DEFAULT=main || DEFAULT=master; }
CURRENT="$(git branch --show-current)"

echo "Default branch: $DEFAULT  |  Current: $CURRENT  |  Stale threshold: ${STALE_DAYS}d"
echo

has_open_pr() {
  command -v gh >/dev/null 2>&1 || return 1
  [ -n "$(gh pr list --head "$1" --state open --json number -q '.[].number' 2>/dev/null)" ]
}

cutoff=$(( $(date +%s) - STALE_DAYS * 86400 ))

merged=()  gone=()  stale=()

while IFS='|' read -r name ts track; do
  name="${name// /}"
  [ "$name" = "$CURRENT" ] && continue
  [ "$name" = "$DEFAULT" ] && continue

  if git branch --merged "$DEFAULT" --format='%(refname:short)' | grep -qx "$name"; then
    merged+=("$name")
  elif printf '%s' "$track" | grep -q '\[gone\]'; then
    gone+=("$name")
  elif [ "${ts:-0}" -lt "$cutoff" ]; then
    stale+=("$name")     # unmerged AND inactive -> flag, do not auto-delete
  fi
done < <(git for-each-ref refs/heads/ \
          --format='%(refname:short)|%(committerdate:unix)|%(upstream:track)')

report() { local label=$1; shift; [ $# -eq 0 ] && return
  echo "== $label =="; printf '  %s\n' "$@"; echo; }

report "MERGED (safe to delete)" "${merged[@]:-}"
report "GONE (upstream deleted - safe to delete)" "${gone[@]:-}"
report "STALE & UNMERGED (review manually - deleting LOSES work)" "${stale[@]:-}"

if [ "$DO_DELETE" -ne 1 ]; then
  echo "Dry run. Re-run with --delete to remove MERGED and GONE branches."
  exit 0
fi

for b in "${merged[@]:-}" "${gone[@]:-}"; do
  [ -z "$b" ] && continue
  if has_open_pr "$b"; then
    echo "SKIP $b (open PR)"; continue
  fi
  git branch -d "$b" && echo "deleted $b"
done

git remote prune origin
echo "Done. Stale unmerged branches were left untouched."
