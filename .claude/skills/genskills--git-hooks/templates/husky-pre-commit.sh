#!/usr/bin/env sh
# Husky pre-commit hook
# Location: .husky/pre-commit  (chmod +x)
#
# Keep this FAST (< ~5s). Only operate on staged files via lint-staged.
# Heavier checks (full type-check, test suite) belong in pre-push.

# Run linters/formatters against staged files only.
npx lint-staged

# Optional: lightweight secret scan on staged content (uncomment to enable).
# Requires gitleaks installed: https://github.com/gitleaks/gitleaks
# if command -v gitleaks >/dev/null 2>&1; then
#   gitleaks protect --staged --redact --no-banner || {
#     echo "gitleaks: potential secret detected in staged changes. Commit blocked."
#     echo "Review the finding above. To bypass intentionally: git commit --no-verify"
#     exit 1
#   }
# fi
