---
name: genskills:monorepo
description: >
  Navigate and manage monorepo tooling - pnpm/npm/yarn workspaces, Turborepo, Nx,
  Lerna, Bazel. Affected-only builds, task graphs, caching, changesets versioning.
  Triggers on: "which packages changed", "run tests for affected", "add workspace",
  "monorepo", "workspace", "turbo", "nx", "changeset".
user-invocable: true
argument-hint: "[action: affected|add|deps|graph|version|cache] [package name]"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(npx turbo*), Bash(turbo*), Bash(npx nx*), Bash(nx*), Bash(npx lerna*), Bash(lerna*), Bash(npx changeset*), Bash(pnpm*), Bash(npm*), Bash(npm run*), Bash(yarn*), Bash(yarn workspaces*), Bash(bazel*), Bash(git diff*), Bash(git log*), Bash(git merge-base*)"
genskills-version: "1.5.0"
genskills-category: "workflow"
genskills-depends: []
---

# Monorepo Management

A staff engineer's playbook for operating a multi-package repository: detecting what changed, building only what's affected, keeping the dependency graph clean, and shipping versioned packages without manual bookkeeping.

## Core Principles

Internalize these before touching the workspace:

1. **Single source of truth.** One lockfile, one version policy, one shared toolchain config. Every package inherits from the root; nothing is configured twice. Drift between packages is technical debt that compounds with every new package.
2. **Affected-only by default.** Never build, test, or lint the whole repo when a three-line change touched one leaf package. Compute the affected set from the merge-base and operate on that closure only. Whole-repo runs are reserved for dependency-graph or root-config changes.
3. **The dependency graph is acyclic and explicit.** Inter-package dependencies are declared in `package.json`, never reached through relative `../../other-package` imports. Cycles are always bugs - they break topological build order, caching, and incremental publishing.
4. **Consistent tooling everywhere.** TypeScript, ESLint, Prettier, and test config live at the root and are extended, not copied. A contributor moving between packages should never relearn the toolchain.
5. **Cache aggressively, invalidate precisely.** Task outputs are pure functions of their inputs (source + deps + config + env). Declare those inputs accurately so the cache is correct, then let local and remote caches eliminate redundant work.
6. **Versioning is a graph operation, not a manual edit.** When a package changes, every dependent that ships it must bump too. Use changesets (or the tool's native release flow) so version bumps and changelogs propagate through the graph automatically.

---

## Process

### Step 0: Load Project Context

- Check for `CLAUDE.md` at the repo root - follow any documented monorepo conventions (package naming, release cadence, internal/published split).
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below).
- Detect the default branch (`git symbolic-ref refs/remotes/origin/HEAD` or fall back to `main`/`master`) for affected comparisons.
- Note the package manager from the lockfile: `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`, or a Bazel `MODULE.bazel`/`WORKSPACE`.

### Step 1: Detect the Monorepo Tool

Detection is layered - the package manager defines the workspace; the task runner orchestrates it. A repo commonly has both (e.g. pnpm workspaces + Turborepo).

**Workspace layer (package manager):**
- `pnpm-workspace.yaml` → pnpm workspaces (content-addressable store, strict by default)
- `package.json` `"workspaces"` array + `package-lock.json` → npm workspaces
- `package.json` `"workspaces"` + `yarn.lock` → Yarn workspaces (Classic v1 or Berry v2+)
- `MODULE.bazel` / `WORKSPACE.bazel` → Bazel (polyglot, hermetic)

**Task-runner layer (orchestrator):**
- `turbo.json` → Turborepo (task pipeline + caching, package-manager agnostic)
- `nx.json` → Nx (project graph, generators, computation caching)
- `lerna.json` → Lerna (legacy; modern Lerna delegates to Nx)

**Resolve the package scope** (e.g. `@acme/`) and the package glob (`packages/*`, `apps/*`, `libs/*`) from existing entries. The glob tells you where workspace packages live.

### Step 2: Build the Project Graph

Everything downstream depends on an accurate graph. Construct it once:

1. Enumerate workspace packages by resolving the package globs to directories containing a `package.json`.
2. For each package, read `dependencies`, `devDependencies`, and `peerDependencies`. Any entry whose name matches another workspace package (or uses the `workspace:` protocol in pnpm/Yarn) is an **internal edge**.
3. The internal edges form the dependency DAG. Topological order = build order. Reverse edges = "who depends on me" = the dependents/affected closure.
4. Prefer the tool's native graph over hand-rolling it - it's authoritative and accounts for implicit edges (shared tsconfig references, Nx implicit dependencies):
   - Turborepo: `npx turbo run build --graph` (emits a Graphviz/Mermaid graph)
   - Nx: `npx nx graph` (interactive) or `npx nx graph --file=graph.json`
   - pnpm: `pnpm list --depth -1 --json` per package, or `pnpm -r exec` to walk
   - Bazel: `bazel query 'deps(//...)' --output graph`

### Step 3: Execute Action

Parse `$ARGUMENTS` for the action (default `affected`).

#### `affected` (default)

The core daily operation: determine the minimal set of packages impacted by the working changes.

1. Compute the comparison point. Against a branch use the merge-base, not the tip, to avoid flagging packages changed upstream:
   ```bash
   BASE=$(git merge-base origin/main HEAD)
   git diff --name-only "$BASE"...HEAD
   ```
2. Map each changed file to its owning package by longest-prefix match against package directories. Changes to root config (`turbo.json`, root `tsconfig.json`, lockfile) affect **everything** - treat them as a full-repo trigger.
3. Expand to the **dependent closure**: any package that transitively depends on a directly-changed package is also affected (its build inputs changed).
4. Emit copy-paste run commands scoped to the affected set. Prefer the tool's built-in affected detection - it's faster and graph-aware:

   | Tool | Affected test command |
   |------|----------------------|
   | Turborepo | `npx turbo run test --filter='...[origin/main]'` |
   | Nx | `npx nx affected -t test --base=origin/main` |
   | pnpm | `pnpm --filter '...[origin/main]' test` |
   | Lerna | `npx lerna run test --since origin/main` |
   | Bazel | `bazel test $(bazel query 'rdeps(//..., set(<changed targets>))')` |

   The `...` prefix (Turbo/pnpm) means "this package and everything that depends on it." Omit the prefix to scope to exactly the changed packages.

#### `add`

Scaffold a new workspace package consistent with the existing ones.

1. Parse `$1` as the new package name; derive the directory from the package glob (`packages/<name>`).
2. Copy the structure of a representative sibling package - do not invent a new layout. Match its `tsconfig.json` extends path, build scripts, and entry-point conventions.
3. Create `package.json` with the correct scoped name, the repo's standard version (often `0.0.0` for unpublished or matching the fixed version), and `workspace:*` references for internal deps.

   **Template:** `templates/package.workspace.json`
   Workspace package.json skeleton with scoped name, workspace-protocol deps, build/test/lint scripts, and publish config.

4. Wire it into the workspace config (pnpm-workspace.yaml glob already covers it if it matches; add an explicit entry otherwise).
5. Add a pipeline entry only if the package needs non-default task wiring; otherwise it inherits the root pipeline.
6. Run the package manager install to update the lockfile and link the new package: `pnpm install` / `npm install` / `yarn`.
7. If per-package CI matrices exist, add the package to the matrix; if CI uses affected detection, no change is needed.

#### `deps`

Audit inter-package dependency health.

- Render the internal dependency graph (Step 2).
- **Detect cycles** - run a DFS over internal edges or use the native command (`npx nx graph` highlights them; `pnpm` errors on `workspace:` cycles during certain operations). Report every cycle with its full path; these block topological builds and must be broken.
- Build the **reverse dependency tree** for a target package (`$1`): "if I change `@acme/core`, what else must I retest?"
- Flag **version skew**: the same external dependency pinned to different ranges across packages (e.g. `react@^18` in one, `react@^17` in another). Skew causes duplicate installs, bundle bloat, and subtle runtime bugs. Recommend a single-version policy or syncpack/`pnpm.overrides`.
- Flag **phantom dependencies**: a package importing something it doesn't declare, relying on hoisting. pnpm's strict `node_modules` catches these; npm/Yarn-hoisted repos hide them until a refactor breaks them.

#### `graph`

- Display the package/task graph via the native command (Step 2).
- Print the topological build order.
- Identify high-fan-in packages (many dependents) - these are the riskiest to change and the most valuable to keep stable and well-tested.

#### `version`

Coordinate version bumps and changelogs across the graph.

- **Independent versioning** (default for most JS monorepos): each package versions on its own cadence. Use Changesets:
  ```bash
  npx changeset            # author a changeset: select packages + bump type + summary
  npx changeset version    # consume changesets, bump versions, update CHANGELOGs, bump dependents
  npx changeset publish     # publish bumped packages to the registry
  ```
  **Template:** `templates/changeset-config.json`
  Changesets `.changeset/config.json` with access, base branch, changelog generator, and fixed/linked package groups.

- **Fixed/locked versioning** (all packages share one version, e.g. Babel-style): configure a `fixed` group in the changesets config or use `lerna version` with `--exact`.
- Always bump **dependents**: if `@acme/core` goes `1.2.0 → 1.3.0`, packages depending on `@acme/core@^1.2.0` need a patch bump so the new code ships. Changesets does this automatically; verify it did.
- See `/genskills:changelog-gen` and `/genskills:release-notes` for the human-facing release artifacts.

#### `cache`

Diagnose and tune task caching.

- Verify task **inputs** are declared accurately - under-declaring causes stale cache hits (wrong output served); over-declaring causes needless cache misses.
- Turborepo: confirm `outputs` globs match what each task actually writes; a missing output glob means the cache restores nothing. Inspect with `npx turbo run build --dry=json`.
- Nx: check `cacheableOperations` / `targetDefaults` and `inputs`/`namedInputs` in `nx.json`.
- Confirm **remote cache** is wired for CI (Turbo: `TURBO_TOKEN`/`TURBO_TEAM` or self-hosted; Nx: Nx Cloud or `nx-remotecache-custom`). Remote cache is what makes CI fast - a clean checkout reuses artifacts built by a teammate.
- Ensure non-deterministic inputs (timestamps, absolute paths, `$RANDOM`) are excluded, or caching will be silently wrong.

### Step 4: Report

```
## Monorepo Status

### Tooling
- Workspace: pnpm workspaces (pnpm-lock.yaml)
- Task runner: Turborepo (turbo.json)
- Scope: @acme/  ·  Packages: 24 total

### Affected Packages (since origin/main)
- @acme/core      (direct change - 5 files)
- @acme/api       (depends on @acme/core)
- @acme/web       (depends on @acme/api)

### Run Commands (copy-paste ready)
- Test:  npx turbo run test  --filter='...[origin/main]'
- Build: npx turbo run build --filter='...[origin/main]'
- Lint:  npx turbo run lint  --filter='...[origin/main]'

### Graph Health
- Cycles: none
- Version skew: react ^18.2 vs ^18.3 in @acme/web, @acme/admin
- Phantom deps: none detected

### Pending Releases
- 2 changesets queued: @acme/core (minor), @acme/api (patch)
```

---

## Tooling Reference

### pnpm workspaces

- Strict `node_modules` by default - phantom dependencies fail loudly, which is a feature.
- The `workspace:` protocol (`"@acme/core": "workspace:*"`) links to the local package and is rewritten to a real version on publish.
- Filtering is first-class: `--filter <pkg>`, `--filter '...<pkg>'` (with dependents), `--filter '<pkg>...'` (with dependencies), `--filter '[origin/main]'` (changed since).
- **Template:** `templates/pnpm-workspace.yaml`
  pnpm workspace definition with package globs, catalog for centralized dependency versions, and shared peer-dependency rules.

### npm / Yarn workspaces

- npm: `workspaces` array in root `package.json`; run with `npm run <script> --workspaces` or `-w <pkg>`.
- Yarn Classic (v1): `yarn workspaces run <script>`; hoists aggressively.
- Yarn Berry (v2+): Plug'n'Play by default (no `node_modules`), constraints engine for enforcing consistency, `yarn workspaces foreach`.

### Turborepo

- Package-manager agnostic task runner layered over any workspace. Defines a task pipeline with `dependsOn` (`^build` = "build deps first"), `inputs`, and `outputs`.
- Content-hash caching: a task is skipped if its inputs hash matches a prior run. Local cache plus optional remote cache.
- **Template:** `templates/turbo.json`
  Turborepo pipeline with topological `build`, cached `test`/`lint`, `dev` as a persistent uncached task, and global env/dependency inputs.

### Nx

- Rich project graph with computation caching, code generators, and module-boundary lint rules (`@nx/enforce-module-boundaries`).
- `nx affected` uses the graph + git base to run only impacted projects; `nx graph` visualizes it.
- `targetDefaults` and `namedInputs` in `nx.json` centralize cacheable-task config.

### Lerna

- Legacy orchestrator; modern versions delegate task running to Nx. Still common for `lerna version`/`lerna publish` release flows. New repos should prefer Changesets + Turbo/Nx.

### Bazel

- Hermetic, polyglot, scales to very large repos. Explicit `BUILD` files declare every target's inputs and outputs, enabling precise remote caching and remote execution.
- Heavier setup; justified when the repo spans many languages or needs reproducible hermetic builds. `bazel query`/`rdeps` give exact affected targets.

---

## CI for Monorepos

1. **Fetch enough history.** Affected detection needs the merge-base: `actions/checkout` with `fetch-depth: 0` (or at least enough to reach the base). Shallow clones break `git merge-base`.
2. **Run affected, not everything.** Drive CI from `turbo run ... --filter='...[origin/main]'` / `nx affected` / `pnpm --filter '...[origin/main]'`. PR CI time should scale with the change, not the repo.
3. **Wire the remote cache.** A clean CI runner should restore artifacts built locally or by a prior CI run. This is the single biggest CI speedup in a monorepo.
4. **Concurrency control.** Cancel superseded runs (`concurrency.cancel-in-progress`) so pushes don't pile up redundant builds.
5. **Release on merge.** A `changeset publish` (or `lerna publish`) job on the main branch ships the queued bumps. The Changesets GitHub Action opens a "Version Packages" PR automatically.
6. **Cache the package manager store** (pnpm store, npm/Yarn cache) keyed on the lockfile hash for fast installs, separately from the task cache.

---

## Common Pitfalls

- **Whole-repo CI on every PR** - the most common and most expensive mistake. Switch to affected.
- **Relative cross-package imports** (`../../other-pkg/src`) - bypass the declared graph, break caching and publishing. Always import by package name.
- **Under-declared cache inputs** - a task reads a file not in its `inputs`, serves a stale cached output. Symptom: "works on my machine, wrong in CI."
- **Floating internal versions after publish** - forgetting to bump dependents leaves published packages depending on a version that no longer matches the shipped code.
- **Version skew of shared externals** - duplicate React/lodash/etc. in the bundle and at runtime. Enforce single-version policy.
- **Cycles introduced "temporarily"** - they never get removed and progressively degrade build parallelism.

---

## Configuration

Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (do not create it if absent; fall back to the defaults below):

- `baseBranch`: string - branch to compare against for affected detection (default: auto-detect from `origin/HEAD`, else `"main"`)
- `scope`: string - package scope prefix, e.g. `"@acme"` (default: auto-detect from existing packages)
- `taskRunner`: `"turbo" | "nx" | "lerna" | "pnpm" | "auto"` - preferred orchestrator when multiple are present (default: `"auto"`)
- `packageManager`: `"pnpm" | "npm" | "yarn" | "auto"` - override lockfile detection (default: `"auto"`)
- `packageTemplate`: string - path to a template directory for new packages, overriding `templates/package.workspace.json` (default: `""`)
- `affectedScope`: `"package" | "dependents"` - whether affected means just changed packages or the full dependent closure (default: `"dependents"`)
- `versioning`: `"independent" | "fixed"` - version strategy for the `version` action (default: `"independent"`)
- `remoteCache`: boolean - assume a remote cache is configured and include cache flags in suggested CI commands (default: `false`)

## Related Skills

- `/genskills:changelog-gen` - generate per-package CHANGELOGs from changesets/git history.
- `/genskills:release-notes` - polished release notes for a coordinated monorepo release.
- `/genskills:ci-fix` - diagnose failing monorepo CI (cache misses, affected-detection misconfig).
- `/genskills:migrate` - migrate between tooling (Lerna → Turbo/Nx, npm → pnpm workspaces).
