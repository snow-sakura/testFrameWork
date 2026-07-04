## Dead Code Analysis

### Summary
- Scope analyzed: <directory / "full">
- Tools used: <knip | ts-prune | depcheck | vulture | deadcode | coverage | manual>
- <N> orphan files (no importers)
- <N> unused exports
- <N> unused dependencies
- <N> unreachable / unused-local findings
- <N> dead feature flags
- <N> commented-out code blocks
- ~<N> lines of removable code

### High Confidence (two independent signals; safe to remove)

#### Orphan Files
- `src/utils/old-helper.ts` - 0 importers; last modified 6 months ago

#### Unused Exports
- `src/api/client.ts: formatLegacyResponse` - 0 import sites (tool + grep confirmed)

#### Unused Dependencies
- `moment` - 0 import sites; not in scripts or build config

#### Unreachable / Unused Code
- `src/parse.ts:88` - code after `return`, unreachable

### Medium Confidence (remove with parent / on review)
- `src/api/client.ts: legacyAdapter` - referenced only by `formatLegacyResponse` (itself dead)

### Low Confidence (human review required - do NOT auto-remove)
- `src/plugins/index.ts: registerPlugin` - reachable via dynamic `import(\`./plugins/${name}\`)`
- `src/services/AuthService.ts` - wired via DI container, no static import

### False-Positive Notes
- <symbol> skipped: part of published package API (`package.json` exports)
- <symbol> skipped: framework convention file (`middleware.ts`)
- <symbol> skipped: referenced by reflection / string key

### Verification Plan
- Type-check: `<npx tsc --noEmit | mypy | go build ./...>`
- Tests: `<npm test | pytest | go test ./...>`
- Build / tree-shake check: `<npm run build>`

### Next Step
To remove High-confidence findings (one category per commit): `/genskills:dead-code --fix`
