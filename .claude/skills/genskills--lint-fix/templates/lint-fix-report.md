## Lint Fix Report

### Tools Detected
- <tool> v<version> (<config file>, e.g. eslint.config.js flat config)
- <tool> v<version> (<config file>)
- Source: <project script `npm run lint:fix` | direct invocation>

### Scope
- Target: <files/dirs | --staged | --changed | whole project>
- Files examined: <N>

### Auto-fixed (safe)
- <N> issues resolved by `--fix` across <M> files
- Top rules: <rule> (<count>), <rule> (<count>), ...

### Formatting Changes
- <N> files reformatted by <Prettier | Biome format | Black | ruff format | gofmt>

### Manually Fixed
- [file:line] <rule>: <what changed and why>

### Skipped Unsafe Fixes
- [file:line] <rule>: available as unsafe fix; not applied because <reason - could change behavior>

### Remaining (needs attention)
- [file:line] <rule>: <why it can't be auto-fixed / needs a decision>
- [file:line] <rule>: defer to /genskills:type-check (type-related)

### Rule Conflicts / Config Notes
- <rule> conflicted with the formatter; resolved by <eslint-config-prettier | precedence order>
- <rule> appears consistently wrong for this codebase; flagged for user to adjust config

### Summary
| Metric | Count |
|---|---|
| Total issues found | <N> |
| Auto-fixed (safe) | <N> |
| Manually fixed | <N> |
| Formatting changes | <N> files |
| Unsafe fixes skipped | <N> |
| Remaining | <N> |

### Follow-up
- Run `/genskills:type-check` if type-related lint issues remain
- Run `/genskills:code-review` to confirm fixes preserved behavior
- Consider adding pre-commit hooks (see SKILL.md "Pre-commit Integration")
