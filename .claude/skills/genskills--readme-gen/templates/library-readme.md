# <package-name>

> <one-line description of what the library does and why it exists>

[![npm version](https://img.shields.io/npm/v/<package-name>)](https://www.npmjs.com/package/<package-name>)
[![CI](https://github.com/<owner>/<repo>/actions/workflows/ci.yml/badge.svg)](https://github.com/<owner>/<repo>/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Types](https://img.shields.io/npm/types/<package-name>)](https://www.npmjs.com/package/<package-name>)

<2-3 sentence overview: what problem it solves, who it is for, what makes it different.>

## Features

- <feature derived from a real export / capability>
- <feature derived from a real export / capability>
- Zero dependencies / tree-shakeable / fully typed — only if true

## Installation

```bash
npm install <package-name>
# or
pnpm add <package-name>
```

## Quick Start

```ts
import { <primaryExport> } from '<package-name>';

const result = <primaryExport>(<realistic args>);
console.log(result); // => <actual expected output>
```

## API

### `<primaryExport>(options)`

<What it does — one sentence.>

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `<name>` | `<type>` | `<default>` | <description> |

**Returns:** `<return type>` — <description>

```ts
// Real example pulled from source or tests
```

### `<secondaryExport>(...)`

<Repeat per public export. Omit internal/private symbols.>

## Configuration

<Only if the library accepts config. Document each option with type and default.>

## Compatibility

- Runtime: Node.js >= <version> / browsers / Deno
- Module formats: ESM, CJS — list what `package.json` `exports` actually ships

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Run `<test command>` before opening a PR.

## License

<SPDX id> © <author> — see [LICENSE](LICENSE).
