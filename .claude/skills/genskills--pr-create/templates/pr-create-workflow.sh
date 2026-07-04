#!/usr/bin/env bash
# pr-create-workflow.sh
# End-to-end PR creation with the gh CLI. Adapt the placeholders, then run.
# Safe to source step-by-step rather than running blind.
set -euo pipefail

BASE="${1:-main}"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"

# --- Guardrails -------------------------------------------------------------
if [ "$BRANCH" = "$BASE" ] || [ "$BRANCH" = "main" ] || [ "$BRANCH" = "master" ]; then
  echo "Refusing to open a PR from the default branch ($BRANCH)." >&2
  exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "Working tree is dirty. Commit or stash before opening a PR." >&2
  git status --short
  exit 1
fi

# --- Authentication ---------------------------------------------------------
gh auth status >/dev/null 2>&1 || { echo "Run 'gh auth login' first." >&2; exit 1; }

# --- Survey the branch ------------------------------------------------------
echo "Commits on $BRANCH not in $BASE:"
git log "$BASE..HEAD" --oneline
echo
echo "Diffstat vs $BASE:"
git diff "$BASE...HEAD" --stat

# --- Push -------------------------------------------------------------------
git push -u origin "$BRANCH"

# --- Create the PR ----------------------------------------------------------
# Body is written to a temp file so multi-line markdown survives intact.
BODY_FILE="$(mktemp)"
trap 'rm -f "$BODY_FILE"' EXIT
cat > "$BODY_FILE" <<'EOF'
## Summary
<fill in>

## Changes
- <fill in>

## Test Plan
- [ ] <fill in>
EOF

gh pr create \
  --base "$BASE" \
  --head "$BRANCH" \
  --title "<imperative title under 70 chars>" \
  --body-file "$BODY_FILE"
  # --draft                       # uncomment for a draft PR
  # --label "needs-review"        # repeatable
  # --reviewer "alice,bob"        # comma-separated

# --- Report -----------------------------------------------------------------
gh pr view --web
