# Branch Naming Convention

Consistent names make branches self-documenting and let CI/PR automation reason about them.

## Format

```
<type>/<short-description>
```

- **`<type>`** - the kind of work (see table below).
- **`<short-description>`** - kebab-case, lowercase, 2-5 words. Describe the change, not the implementation.
- Optionally prefix with an issue/ticket id: `<type>/<id>-<short-description>` (e.g. `fix/PROJ-1234-null-user-crash`).

If `branchPrefix` is set in `_config.json` (e.g. `"jason/"`), prepend it: `jason/feature/add-auth`.

## Types

| Type | Use for |
| --- | --- |
| `feature/` | New user-facing functionality |
| `fix/` | Bug fixes |
| `hotfix/` | Urgent production fixes (branched off the release/default branch) |
| `chore/` | Tooling, deps, config, housekeeping |
| `docs/` | Documentation only |
| `refactor/` | Behavior-preserving code changes |
| `test/` | Adding or fixing tests only |

## Rules

- Lowercase and kebab-case only: `add-user-auth`, never `Add_User_Auth`.
- No spaces, no uppercase, no trailing slashes.
- Keep it short - the description is a hint, not a commit message.
- One concern per branch; if the name needs "and", split the work.

## Examples

| Good | Bad | Why |
| --- | --- | --- |
| `feature/add-oauth-login` | `new-stuff` | No type, vague |
| `fix/PROJ-42-cart-total-rounding` | `fix/Fix-The-Bug` | Vague + wrong case |
| `chore/bump-eslint-9` | `chore/updates` | Non-specific |
| `refactor/extract-payment-service` | `refactor/payment_service_v2` | snake_case + version noise |
| `hotfix/expired-tls-cert` | `temp` | Meaningless |
