---
name: genskills:doc-gen
description: >
  Generate documentation for code - inline comments, JSDoc/docstrings, module docs.
  Triggers on: "document this", "add docs", "generate documentation",
  "add comments", "write docstrings".
user-invocable: true
argument-hint: "[file or directory] [--style jsdoc|tsdoc|google|numpy|sphinx] [--scope public|all] [--update]"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(git diff*), Bash(git log*), Bash(npx typedoc*), Bash(npx jsdoc*), Bash(sphinx-build*), Bash(pdoc*), Bash(go doc*), Bash(cargo doc*), Bash(interrogate*)"
genskills-version: "1.5.0"
genskills-category: "documentation"
genskills-depends: []
---

# Documentation Generator

A disciplined approach to writing documentation that earns its place - inline comments, docstrings, JSDoc/TSDoc, module headers, and the conventions each language and doc generator expects. The goal is documentation a future reader thanks you for, not noise they learn to skim past.

## Core Principles

Before writing a single comment, internalize these:

1. **Document *why*, not *what*.** The code already says what it does. Good docs explain intent, trade-offs, edge cases, and the non-obvious - why this caching strategy, why this order, why this exists at all. `/** Gets the user */` on `getUser()` is pure noise.
2. **Examples beat prose.** One copy-pasteable usage example teaches more than three paragraphs. For any non-trivial API, show the call.
3. **Keep docs next to the code.** Docstrings and doc comments live with the thing they describe so they are read - and updated - in the same edit. Out-of-band docs rot; co-located docs survive.
4. **Match the existing style exactly.** A codebase has one documentation voice, format, tense, and density. Detect it and conform. Introducing NumPy docstrings into a Google-style project is a regression even if each docstring is "better."
5. **Do not over-document the obvious.** Trivial getters, self-explanatory one-liners, and code whose name + signature already tell the whole story should be left alone. Every comment is a maintenance liability; only add ones that pay rent.
6. **Never let docs drift from code.** A wrong comment is worse than no comment. When updating, reconcile params, return types, and thrown errors with the actual signature. Only modify documentation - never the code itself.

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow any documentation style/conventions documented there
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below)
- Find existing documented functions in the project to match the established style exactly
- Check for doc generation tooling and its config, since the chosen tags must parse cleanly:
  - **TypeScript/JS**: `typedoc.json` / `tsconfig.json`, `jsdoc.json`, `api-extractor.json`
  - **Python**: `docs/conf.py` (Sphinx + napoleon?), `pdoc`, `mkdocstrings` in `mkdocs.yml`
  - **Go**: `godoc` / `pkg.go.dev` conventions (no config; comments are the contract)
  - **Rust**: `cargo doc`, `#![warn(missing_docs)]` in `lib.rs`
  - **Other**: `dokka` (Kotlin), `doxygen` (`Doxyfile`), `yard` (Ruby)

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- First positional: file or directory to document
- `--style`: override doc style - "jsdoc" | "tsdoc" | "google" | "numpy" | "sphinx" | "godoc" | "rustdoc"
- `--scope`: what to document - "public" (exports only, default) | "all" (include private)
- `--update`: update existing docs (add missing params, fix outdated descriptions)
- `--changed`: only document recently changed code (`git diff --name-only HEAD~1`)
- `--module`: also generate module-level documentation headers
- `--examples`: always include usage examples, even for simpler APIs

If no arguments, ask the user what to document.

### Step 2: Detect Language & Convention
Auto-detect from file extension and existing docs:

| Language | Doc Format | Convention |
|---|---|---|
| TypeScript/JavaScript | JSDoc (`/** */`) | Check if project uses TSDoc variant (`@remarks`, `@typeParam`, `@defaultValue`) |
| Python | Docstrings (`"""..."""`) | Detect: Google, NumPy, or Sphinx (reST) from existing docs |
| Go | GoDoc (`//` above declarations) | Sentence starts with the symbol name; `Deprecated:` / `Example` conventions |
| Rust | `///` doc comments | Markdown with `# Examples`, `# Panics`, `# Errors`, `# Safety` sections |
| Java/Kotlin | Javadoc/KDoc (`/** */`) | `@param`, `@return`, `@throws` |
| C# | XML doc (`/// <summary>`) | `<param>`, `<returns>`, `<exception>` |
| PHP | PHPDoc (`/** */`) | `@param`, `@return`, `@throws` |
| Ruby | YARD (`# @param`) | `@param`, `@return`, `@raise` |
| Swift | `///` or `/** */` | Markdown with `- Parameters:`, `- Returns:`, `- Throws:` |

**Match existing style exactly** - if the project uses Google-style Python docstrings, don't switch to NumPy. When the existing style is ambiguous or absent, pick the default for the ecosystem (TSDoc for TS, JSDoc for JS, Google for Python) and stay consistent.

#### Distinguishing JSDoc vs. TSDoc
- **JavaScript** has no types in the signature, so put them in tags: `@param {string} name`, `@returns {Promise<User>}`. Editors and `jsdoc` rely on these.
- **TypeScript** already has types in the signature - **do not** repeat them in tags. Use TSDoc: `@param name - meaning`, `@remarks`, `@typeParam T`, `@defaultValue`, `{@link Other}`. `typedoc` and `api-extractor` parse TSDoc.

#### Detecting Python docstring style
- **Google**: indented `Args:` / `Returns:` / `Raises:` section headers.
- **NumPy**: section headers underlined with dashes (`Parameters` over `----------`).
- **reST/Sphinx**: inline field lists `:param name:` / `:returns:` / `:raises:`.

**Template:** `templates/python-docstring-styles.py`
Side-by-side Google, NumPy, and reST docstrings for functions, classes, and module attributes - copy the block matching the project's detected style.

**Template:** `templates/jsdoc-template.js`
Annotated JSDoc and TSDoc blocks for functions, generics, classes, and deprecations - shows which tags belong in JS (typed) vs. TS (untyped) docs.

### Step 3: Identify What Needs Documentation
Scan target files and classify documentation needs:

| Priority | What | When to Document |
|---|---|---|
| **1 - Critical** | Exported/public functions and classes | Always - this is the API surface |
| **2 - High** | Type definitions, interfaces, enums | Always - explain shape and purpose |
| **3 - Medium** | Complex private functions | When logic isn't self-evident (>20 lines, complex branching) |
| **4 - Medium** | Module-level headers | When `--module` flag or no existing header |
| **5 - Low** | Configuration constants, magic numbers | When meaning isn't obvious from name |

**Skip (do NOT document):**
- Simple getters/setters with obvious purpose (`getName()` → `string`)
- Functions whose name + signature already explain everything (`function add(a: number, b: number): number`)
- One-line utility functions with clear names
- Test files (unless explicitly requested)
- Generated code (`.generated.ts`, `*.g.cs`, `*_pb2.py`)
- Already well-documented functions (unless `--update` flag)

### Step 4: Generate Documentation
For each function/class/type, generate appropriate documentation.

**Function documentation includes:**
- **Description**: What it does and **why** (not how it's implemented)
- **Parameters**: name, type, description, default values, constraints, valid ranges
- **Returns**: type and description of what's returned, including edge cases (empty, null, sentinel)
- **Throws/Raises**: specific error types and conditions that trigger them
- **Examples**: usage examples for complex or non-obvious APIs (when `--examples` or complex API)
- **Deprecation**: `@deprecated` with migration path if applicable
- **See also**: related functions or documentation links

**Class documentation includes:**
- Purpose and responsibility of the class
- Usage pattern (singleton, factory, instantiate directly)
- Lifecycle and invariants the caller must uphold (thread-safety, init order)
- Key methods overview and generic type parameter descriptions

**Interface/Type documentation includes:**
- What the shape represents in the domain
- When to use this type vs. alternatives
- Required vs. optional field explanations

**Module/package documentation includes:**
- What the module does and its role in the system (the WHY of the boundary)
- Key exports and their relationships
- One copy-pasteable usage example
- Invariants, init requirements, and what callers must not do

**Template:** `templates/module-doc-template.md`
Language-agnostic module-header structure plus rendered forms for TS (`@packageDocumentation`), Python module docstring, Go (`doc.go`), and Rust (`//!`).

**JSDoc example:**
```typescript
/**
 * Resolves a user's permissions based on their role and team membership.
 *
 * Combines role-based permissions with team-level overrides, applying
 * the most permissive grant. Results are cached for the session duration.
 *
 * @param userId - The user's unique identifier
 * @param options - Resolution options
 * @param options.includeInherited - Include permissions inherited from parent teams (default: true)
 * @param options.scope - Limit to a specific resource scope
 * @returns Resolved permission set with grant sources for audit
 * @throws {UserNotFoundError} If the user ID doesn't exist
 * @throws {PermissionServiceError} If the permission backend is unavailable
 *
 * @example
 * const perms = await resolvePermissions('usr_123', { scope: 'billing' });
 * if (perms.has('billing:write')) { ... }
 *
 * @see {@link RoleService} for role management
 */
```

**Python docstring example (Google style):**
```python
def resolve_permissions(user_id: str, include_inherited: bool = True) -> PermissionSet:
    """Resolve a user's permissions based on role and team membership.

    Combines role-based permissions with team-level overrides, applying
    the most permissive grant. Results are cached for the session duration.

    Args:
        user_id: The user's unique identifier.
        include_inherited: Include permissions inherited from parent teams.
            Defaults to True.

    Returns:
        Resolved permission set with grant sources for audit.

    Raises:
        UserNotFoundError: If the user ID doesn't exist.
        PermissionServiceError: If the permission backend is unavailable.

    Example:
        >>> perms = resolve_permissions("usr_123")
        >>> perms.has("billing:write")
        True
    """
```

**Go doc comment example:**
```go
// Resolve returns the effective permissions for userID, combining role-based
// grants with team overrides and taking the most permissive result. It
// returns ErrUserNotFound if the user does not exist. The comment begins with
// the symbol name, per godoc convention, and a Deprecated: line (if any) must
// be its own paragraph.
func Resolve(ctx context.Context, userID string) (PermissionSet, error) {}
```

**Rustdoc example:**
```rust
/// Resolves the effective permissions for `user_id`.
///
/// Combines role-based grants with team overrides, taking the most
/// permissive result.
///
/// # Examples
/// ```
/// let perms = resolve(user_id)?;
/// assert!(perms.has("billing:write"));
/// ```
///
/// # Errors
/// Returns [`Error::UserNotFound`] if the user does not exist.
///
/// # Panics
/// Never panics.
pub fn resolve(user_id: &str) -> Result<PermissionSet, Error> {}
```

**Writing rules:**
- Write documentation that **adds value** beyond what the code already says
- Don't restate the function name: `/** Gets the user */` on `getUser()` is worthless
- Be specific about edge cases: what happens with null input, empty arrays, boundary values
- Document **why** the function exists, not just what it does (when the "why" isn't obvious)
- Match the existing documentation voice, tense, and level of detail
- Preserve all existing documentation - only add where missing or enhance where outdated
- For `--update` mode: fix outdated param names, add missing params, update return types

#### Inline Comment Best Practices
Inline comments (`//`, `#`) are not docstrings - apply them sparingly and deliberately:
- Explain **why** a line is surprising, not **what** it does. `i++ // increment i` is noise.
- Flag intentional oddities: workarounds, browser/OS quirks, off-by-one boundaries, "don't reorder these."
- Use recognized markers consistently: `TODO(owner):`, `FIXME:`, `HACK:`, `SAFETY:` (Rust unsafe), `NOTE:`.
- Prefer making code self-documenting (better names, extracted functions) over commenting around it.
- Delete commented-out code; version control already remembers it.

### Step 5: Apply Documentation
- Add documentation comments using the Edit tool
- Only modify documentation, **never change the code itself**
- For module-level docs, add at the top of the file (after imports/license headers; Python module docstring must be the *first* statement)
- Preserve formatting: respect line width conventions (80/100/120 chars)
- Respect import ordering - don't add docs between import groups
- Verify generated tags parse: run the project's doc generator if available (`typedoc`, `sphinx-build`, `pdoc`, `cargo doc`, `go doc`) to catch malformed tags

### Step 6: Report

**Template:** `templates/doc-coverage-report.md`
Structured report covering files touched, per-surface coverage before/after, detected style, and follow-up doc-generation commands.

```
## Documentation Report

### Files Documented
| File | Functions | Types | Module Header |
|---|---|---|---|
| src/services/auth.ts | 5 added | 2 added | added |
| src/utils/format.ts | 3 added | 1 added | - |

### Summary
| Metric | Count |
|---|---|
| Functions documented | N |
| Types documented | N |
| Module headers added | N |
| Files modified | N |
| Skipped (already documented) | N |
| Skipped (trivial) | N |

### Documentation Style
- Format: JSDoc / TSDoc / Google docstring / ...
- Matched from: existing project conventions

### Coverage After
- Public API: N/N documented (N%)
- Complex private functions: N/N documented (N%)

### Follow-up
- Run `/genskills:api-docs` to generate API reference documentation
- Run `/genskills:readme-gen` to update project README
- Run typedoc/jsdoc/sphinx to generate static documentation site
```

---

## Generated API Docs (Static Sites)

When the goal is a browsable reference site, well-formed doc comments are the input. Match tags to the generator:

| Ecosystem | Tool | Reads | Notes |
|---|---|---|---|
| TypeScript | **typedoc** | TSDoc | `typedoc --validation.notDocumented` flags undocumented exports |
| TS (libraries) | **api-extractor** | TSDoc + release tags | Enforces `@public`/`@beta`/`@internal`; emits `.api.md` reports |
| JavaScript | **jsdoc** | JSDoc (typed tags) | Needs `@param {type}` since there are no signature types |
| Python | **Sphinx** | reST natively; Google/NumPy via `napoleon` | `autodoc` pulls docstrings; `conf.py` config |
| Python | **pdoc** / **mkdocstrings** | any docstring style | Zero/low config; pdoc renders from live introspection |
| Go | **godoc** / pkg.go.dev | package + symbol comments | No tags - the prose *is* the doc; first word = symbol name |
| Rust | **rustdoc** (`cargo doc`) | `///` Markdown | `#![warn(missing_docs)]` enforces coverage; doctests run on `cargo test` |
| Kotlin/Java | **dokka** / **javadoc** | KDoc / Javadoc | Standard `@param`/`@return`/`@throws` |

Guidance:
- Write docs that the project's actual generator can parse - malformed tags silently drop from the rendered site.
- Prefer the generator's coverage check to estimate completeness rather than guessing.
- Keep examples runnable where the tool executes them (Rust doctests, Python doctest) so docs cannot silently rot.

---

## Documentation Coverage

Treat coverage as a measurable surface, not a feeling:
- **Python**: `interrogate -v .` reports docstring coverage and can fail CI below a threshold.
- **TypeScript**: `typedoc --validation.notDocumented` lists undocumented exports; api-extractor reports missing release tags.
- **Rust**: `#![warn(missing_docs)]` (or `deny`) turns undocumented public items into warnings/errors.
- **Go**: every exported identifier should have a comment; linters like `revive`'s `exported` rule enforce it.
- Prioritize the **public API surface** to 100% before spending effort on private internals - the API is the contract consumers depend on.

---

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (this skill reads the file; it does not create it):
- `style`: "jsdoc" | "tsdoc" | "google" | "numpy" | "sphinx" - override doc style
- `includeExamples`: boolean - always include @example blocks (default: false, only for complex APIs)
- `includePrivate`: boolean - document private functions too (default: false)
- `includeModule`: boolean - add module-level headers (default: false)
- `lineWidth`: number - max line width for doc comments (default: from editorconfig or 100)
- `updateExisting`: boolean - update outdated existing docs (default: false)
- `inlineComments`: boolean - add explanatory inline comments for complex logic (default: false)
- `runGenerator`: boolean - run the project's doc generator to validate tags after writing (default: false)
