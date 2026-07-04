---
name: genskills:readme-gen
description: >
  Generate or update a comprehensive README.md for the project.
  Triggers on: "generate README", "create README", "update README",
  "write README", "project README".
user-invocable: true
argument-hint: "[style: minimal|standard|detailed] [--update] [--badges] [--no-toc]"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(git remote*), Bash(git log*), Bash(npm run*), Bash(npm ls*), Bash(node *), Bash(cat *), Bash(gh repo*), Bash(npx markdown-link-check*)"
genskills-version: "1.5.0"
genskills-category: "documentation"
genskills-depends: []
---

# README Generator

Generate a README that a stranger can read in two minutes and a contributor can rely on for years - derived from what the project actually is, not from a generic template.

## Core Principles

Internalize these before writing a single line:

1. **Lead with what + why, then the working quickstart.** The first screenful must answer "what is this and why should I care?" The second must get the reader from zero to a running example. Everything else is reference material that follows.
2. **Derive every claim from the repo.** Names, commands, versions, and examples come from `package.json`/`pyproject.toml`/source/tests - never from imagination. A README that documents a `start` script the project does not have is worse than no README.
3. **The quickstart must actually run.** Use the real package manager, the real entry point, the real env vars. Copy-paste-and-it-works is the bar. If you cannot verify a command, say so rather than inventing output.
4. **Structure for scanning, not reading.** Headings, tables, and code fences let a reader jump to the section they need. Prose walls hide information. A table of contents earns its place once the document exceeds ~5 sections.
5. **Keep badges and links honest.** A badge is a claim - only add a CI badge if CI exists, an npm badge if it is published, a coverage badge if coverage is measured. Broken or aspirational badges destroy trust faster than missing ones.
6. **Match depth to the project type.** A library README is API-first; a CLI README is command-first; an app README is setup-first. Do not force one shape onto another (see Project-Type Playbooks).

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow any documentation conventions documented there
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below)
- Check for existing README.md - **never overwrite without showing a diff first**

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- First positional: style - "minimal" | "standard" | "detailed" (default: "standard")
- `--update`: update existing README preserving user-written content
- `--badges`: auto-generate shields.io badges
- `--no-toc`: skip table of contents
- `--section <name>`: only regenerate a specific section
- `--lang <code>`: primary language for examples (default: auto-detect)

### Step 2: Analyze Project

The quality of the README is bounded by the quality of this analysis. Gather facts from the manifest, the source, and the surrounding files - then cross-check them.

**Project metadata (the source of truth for name/description/version/license):**

| Manifest | Fields to extract |
|---|---|
| `package.json` | `name`, `description`, `version`, `license`, `bin`, `main`/`module`/`exports`, `engines`, `scripts`, `type` |
| `pyproject.toml` / `setup.cfg` | `name`, `description`, `version`, `license`, `requires-python`, `scripts`/`console_scripts`, `dependencies` |
| `Cargo.toml` | `name`, `description`, `version`, `license`, `[[bin]]`, `[dependencies]` |
| `go.mod` | module path, Go version, `require` block |
| `*.csproj` | `<PackageId>`, `<Version>`, `<Description>`, `<TargetFramework>` |
| `LICENSE` | License type (read the header line) |
| `git remote -v` / `gh repo view` | Repository URL, owner/repo, homepage, description |

**Deriving content from source (do not stop at the manifest):**
- **Public API**: read the entry point (`main`/`exports`/`__init__.py`/`lib.rs`) and enumerate exported symbols. Each public export deserves an API entry; private/internal symbols do not.
- **Real examples**: prefer examples that already exist in the repo - `examples/`, `README` of subpackages, doctests, or the `*.test.*`/`test_*.py` files. A snippet copied from a passing test is guaranteed correct.
- **Quickstart command**: confirm the entry point. For a CLI, read the `bin` target. For an app, find the dev script. For a library, find the primary export.
- **Features**: infer from exported capabilities and dependency signals - not from wishful thinking.

**Tech stack & environment detection:**

| Source | Information |
|---|---|
| `package.json` dependencies | Frameworks, libraries, runtime |
| `tsconfig.json` / `jsconfig.json` | TypeScript config, path aliases |
| `.nvmrc` / `.node-version` / `.python-version` | Runtime versions |
| Lockfile (`pnpm-lock.yaml`, `yarn.lock`, `bun.lockb`, `uv.lock`) | **Authoritative package manager** |
| `Dockerfile` / `docker-compose.yml` | Container setup, services |
| `.env.example` / `.env.sample` | Required environment variables |
| `.github/workflows/` | CI/CD pipeline (gates the CI badge) |
| `pnpm-workspace.yaml` / `packages/*` / `apps/*` | Monorepo - triggers monorepo playbook |
| Directory structure | Architecture pattern (monorepo, src/, app/) |

**Classify the project type early** - it drives template selection and section emphasis:

| Signal | Project type | Template |
|---|---|---|
| `bin` field / `console_scripts` / `[[bin]]` | **CLI tool** | `templates/cli-readme.md` |
| `exports`/`main` library entry, no `bin`, published | **Library/package** | `templates/library-readme.md` |
| Dev server, framework deps (Next/Vite/Django/Rails), `.env.example` | **Application** | `templates/app-readme.md` |
| Workspace config + multiple `packages/`/`apps/` | **Monorepo** | per-package, see playbook |

**Existing README analysis (if updating):**
- Parse existing sections and their content
- Identify user-written sections to preserve
- Identify badges, custom HTML, images to keep
- Flag stale content (references to removed deps, wrong commands, dead links)

### Step 3: Determine Style & Sections

| Style | Sections | Best For |
|---|---|---|
| **minimal** | Name, description, install, usage | Simple packages, libraries |
| **standard** | All essential sections | Most projects |
| **detailed** | Full docs with architecture, API, contributing | Open-source, team projects |

**Section selection (include only if relevant):**

| Section | minimal | standard | detailed | Condition |
|---|---|---|---|---|
| Title + Description | ✓ | ✓ | ✓ | Always |
| Badges | - | ✓ | ✓ | If `--badges` or CI exists |
| Table of Contents | - | ✓ | ✓ | If >5 sections, unless `--no-toc` |
| Features | - | ✓ | ✓ | If identifiable features |
| Prerequisites | ✓ | ✓ | ✓ | If specific runtime/tools needed |
| Installation | ✓ | ✓ | ✓ | Always |
| Quick Start | ✓ | ✓ | ✓ | Always |
| Usage / Examples | - | ✓ | ✓ | If exports/CLI/API available |
| API Reference | - | - | ✓ | If public API / endpoints exist |
| Configuration | - | ✓ | ✓ | If .env.example or config files |
| Project Structure | - | ✓ | ✓ | If non-trivial structure |
| Architecture | - | - | ✓ | If docs/architecture exists |
| Development | - | ✓ | ✓ | If dev scripts exist |
| Testing | - | ✓ | ✓ | If test scripts exist |
| Deployment | - | - | ✓ | If deploy config exists |
| Contributing | - | - | ✓ | For open-source projects |
| License | ✓ | ✓ | ✓ | If LICENSE file exists |

### Step 4: Generate README

Select the matching template, then fill every placeholder with derived facts. **A placeholder left as `<...>` is a bug** - either resolve it from the repo or delete the line.

**Project-type templates:**

**Template:** `templates/library-readme.md`
API-first README for a published package: badges, install, quick start, per-export API table, compatibility, contributing.

**Template:** `templates/cli-readme.md`
Command-first README for a CLI tool: install/npx, command table, global options, real example invocations, exit codes.

**Template:** `templates/app-readme.md`
Setup-first README for an application: overview, tech stack, prerequisites, clone-to-running getting started, env var table, structure, scripts, deployment.

**Badges (each badge is a verifiable claim):**
```markdown
[![CI](https://github.com/owner/repo/actions/workflows/ci.yml/badge.svg)](https://github.com/owner/repo/actions)
[![npm version](https://img.shields.io/npm/v/package-name)](https://npmjs.com/package/package-name)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://typescriptlang.org)
```
Badge gating: CI badge only if `.github/workflows/` has a workflow; npm/PyPI version badge only if published; coverage badge only if coverage is actually produced. Order: build status, version, coverage, license, language/runtime.

**Section structure for the README body** (top to bottom): title + tagline → badges → one-paragraph what/why → table of contents (if earned) → features → prerequisites → installation → quick start → usage/API → configuration → project structure → development/testing → deployment → contributing → license. Keep the high-value sections (what/why, install, quickstart) above the fold.

**Quick Start - the section that must actually run:**
- Use the package manager proven by the lockfile, not a guess.
- For a library: import the real primary export and call it with realistic arguments; show the actual return shape.
- For a CLI: show a real command and its real output (`$ tool build src/`).
- For an app: clone → install → copy `.env.example` → run dev → state the URL/port.
- If a step needs a value the reader must supply (API key, DB URL), point to the Configuration section rather than faking it.

**Content generation rules:**
- Only include sections relevant to the project - don't add empty or placeholder sections
- Use **actual commands** from the project (not generic `npm install` if it uses pnpm/bun)
- Include **real examples** from the codebase, not generic placeholder text
- Detect and use the correct package manager commands:

| Manager | Install | Run | Execute |
|---|---|---|---|
| npm | `npm install` | `npm run` | `npx` |
| yarn | `yarn` | `yarn` | `yarn dlx` |
| pnpm | `pnpm install` | `pnpm` | `pnpm dlx` |
| bun | `bun install` | `bun run` | `bunx` |
| pip | `pip install` | `python -m` | - |
| uv | `uv pip install` | `uv run` | `uvx` |
| cargo | `cargo build` | `cargo run` | - |

- For the **API Reference**: one entry per public export. Show signature, a parameter table (name/type/default/description), the return type, and a short example. Omit anything not exported.
- For **Configuration**: extract variables from `.env.example` into a table (variable / required / description / default). Never print real secret values.
- For **Project Structure**: a tree view of key directories only - not every file. Annotate each line with its purpose.
- For **Development**: derive from actual `scripts` in the manifest - present them as a command table.
- For **Testing**: include the actual test command and how to read coverage.

**Table of Contents:**
```markdown
## Table of Contents
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Usage](#usage)
- [Configuration](#configuration)
- [Development](#development)
- [License](#license)
```
Auto-generate from the actual sections present, with anchors matching the rendered headings. Skip if `--no-toc` or fewer than ~5 sections.

### Step 4b: Project-Type Playbooks

**Library / package** - reader wants to know what it does and how to call it.
- Emphasis: tagline → install → quick start → **full API reference** → compatibility.
- Show import + call + return for the primary export. Document every public symbol.
- State module formats actually shipped (ESM/CJS) from `exports`, and the `engines` runtime floor.

**CLI tool** - reader wants to run a command immediately.
- Emphasis: install/`npx` → quick start → **command + options reference** → examples → exit codes.
- Document each subcommand and global flag in tables. Show real invocations with real output.
- Note config file discovery (e.g. `.toolrc`) and honored env vars.

**Application** - reader wants to get it running locally.
- Emphasis: overview → tech stack → prerequisites → **getting started (clone→run)** → configuration → deployment.
- The getting-started block must be copy-pasteable end to end, including `.env` setup and the resulting URL/port.
- Derive deployment notes from `Dockerfile`/`vercel.json`/`fly.toml`/workflows.

**Monorepo** - reader needs the map, then per-package detail.
- Root README: what the workspace is, the package/app inventory table (path → purpose → published name), shared tooling, and how to bootstrap the whole repo.
- Each publishable package gets its own README via the matching playbook above. Do not cram per-package API into the root.
- Show the workspace-aware commands (`pnpm -r build`, `turbo run test`, `cargo build --workspace`).

### Step 5: Write
**If README.md exists (`--update` mode):**
1. Parse existing sections
2. Identify which sections are stale vs. user-written
3. Show a diff of proposed changes
4. Ask for confirmation before applying
5. Preserve: badges, custom HTML, images, links, user-written prose sections

**If README.md is new:**
- Create the file with all applicable sections
- Show the generated content for review

**Merge strategy for updates:**
- User-written prose → always preserve
- Generated sections (install, dev, structure) → update with current data
- Badges → update URLs, preserve custom badges
- Custom sections (not in template) → always preserve in original position

**Before finishing, validate:**
- No unresolved `<placeholder>` tokens remain.
- Every command uses the package manager the lockfile proves.
- Every badge corresponds to something that exists.
- Internal anchors in the ToC resolve to real headings.
- Optionally verify links: `npx markdown-link-check README.md`.

### Step 6: Report
```
## README Generation Report

### Style: <minimal|standard|detailed>
### Project type: <library|cli|app|monorepo>
### Template: <templates/...>
### Action: <created|updated>

### Sections
| Section | Status |
|---|---|
| Title + Description | ✓ generated |
| Badges | ✓ 4 badges added |
| Features | ✓ 5 features listed |
| Installation | ✓ pnpm commands |
| Quick Start | ✓ with code example |
| API Reference | ✓ 6 exports documented |
| Configuration | ✓ 8 env vars documented |
| Project Structure | ✓ tree view |
| Development | ✓ from package.json scripts |
| License | ✓ MIT |

### Preserved (from existing README)
- Custom "Acknowledgements" section
- 2 user-written badges
- Architecture diagram embed

### Verification
- Placeholders resolved: yes
- Package manager: pnpm (from pnpm-lock.yaml)
- Link check: <ran | skipped>

### Follow-up
- Run `/genskills:api-docs` if the project has API endpoints
- Run `/genskills:doc-gen` for inline code documentation
- Run `/genskills:architecture-diagram` to add visual architecture
- Add to CI: verify README links with `npx markdown-link-check README.md`
```

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (this file is read if present; do not create it):
- `style`: "minimal" | "standard" | "detailed" - default style (default: "standard")
- `preserveSections`: string[] - section names to never modify (e.g., ["Acknowledgements", "Sponsors"])
- `includeBadges`: boolean - auto-generate shields.io badges (default: true for standard/detailed)
- `includeToc`: boolean - include table of contents (default: true for standard/detailed)
- `packageManager`: string - override detected package manager for commands
- `customSections`: string[] - additional sections to include in template
- `badgeStyle`: "flat" | "flat-square" | "for-the-badge" - shields.io style (default: "flat")
- `checkLinks`: boolean - run `markdown-link-check` after generating (default: false)
- `projectType`: "auto" | "library" | "cli" | "app" | "monorepo" - override type detection (default: "auto")
