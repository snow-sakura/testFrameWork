#!/usr/bin/env bash
# bump-version.sh - bump the project version across common manifests.
# Usage: bash bump-version.sh <X.Y.Z | patch | minor | major | prerelease>
# Detects the ecosystem and updates manifest + lockfile. Does NOT commit, tag, or push.
set -euo pipefail

TARGET="${1:?usage: bump-version.sh <version|bump-type>}"

bump_node() {
  echo "node: bumping package.json -> $TARGET"
  # npm version updates package.json + lockfile; --no-git-tag-version leaves git untouched
  npm version "$TARGET" --no-git-tag-version
}

bump_python() {
  echo "python: edit version in pyproject.toml / __init__.py manually or via tooling"
  if command -v hatch >/dev/null 2>&1; then
    hatch version "$TARGET"
  elif command -v bump-my-version >/dev/null 2>&1; then
    bump-my-version bump "$TARGET"
  else
    echo "  no hatch/bump-my-version found - update [project].version by hand" >&2
    return 1
  fi
}

bump_rust() {
  echo "rust: bumping Cargo.toml -> $TARGET"
  if command -v cargo-set-version >/dev/null 2>&1; then
    cargo set-version "$TARGET"
  else
    echo "  install cargo-edit (cargo install cargo-edit) or edit Cargo.toml by hand" >&2
    return 1
  fi
  cargo check >/dev/null   # refresh Cargo.lock
}

if [[ -f package.json ]]; then
  bump_node
elif [[ -f pyproject.toml || -f setup.py ]]; then
  bump_python
elif [[ -f Cargo.toml ]]; then
  bump_rust
else
  echo "No recognized manifest (package.json / pyproject.toml / Cargo.toml) found." >&2
  exit 1
fi

echo "Done. Review the diff, then commit + tag via the runbook."
