#!/usr/bin/env bash
# Reproduce a CI failure locally by matching the runner's environment.
# Edit the variables to match the failing run, then execute.
set -euo pipefail

# ---- Match the runner ------------------------------------------------------
# Read these from the workflow's setup-* step, NOT your local defaults.
RUNTIME_VERSION="20"            # e.g. Node 20, Python 3.12, Go 1.22
INSTALL_CMD="npm ci"           # reproducible install: npm ci / pip install -r / etc.
FAILING_CMD="npm test"         # the exact command the failed step ran

# CI flips many tools into non-interactive / no-watch mode. Match it.
export CI=true
export FORCE_COLOR=0

echo "==> Runtime expected: $RUNTIME_VERSION"
echo "==> Checking working tree is clean (uncommitted files are a classic culprit)"
if [ -n "$(git status --porcelain)" ]; then
  echo "!! Working tree is dirty. CI checks out clean. Stash or commit first:"
  git status --short
  echo "   (continue anyway? the dirty state may be hiding the bug)"
fi

echo "==> Installing dependencies the way CI does: $INSTALL_CMD"
eval "$INSTALL_CMD"

echo "==> Running the failing command: $FAILING_CMD"
eval "$FAILING_CMD"

echo "==> If this passed but CI failed, the cause is environmental."
echo "    Diff your env against the runner (runtime version, secrets, OS, arch)."
echo "    For provider-faithful repro, try a local runner:"
echo "      GitHub Actions:  act -j <job>"
echo "      GitLab CI:       gitlab-runner exec docker <job>"
