# Module / Package Documentation Template

A module-level doc header answers questions a reader has *before* reading any
function: what is this file for, how do I use it, and what should I not touch?
Place it at the very top of the file (after a license header, before imports).
Adapt the comment syntax to the language - the structure below is the target.

---

## Structure (language-agnostic)

```
<One-line summary of what this module provides.>

<1-3 paragraphs: the module's role in the system, the problem it solves, and
the mental model a consumer needs. Explain WHY this boundary exists.>

Key exports:
  - <Name>  - <one-line purpose>
  - <Name>  - <one-line purpose>

Usage:
  <The single most common call pattern, copy-pasteable.>

Notes / invariants:
  - <Thread-safety, ordering guarantees, side effects, init requirements.>
  - <What callers must NOT do.>

See also: <related module> for <reason>.
```

---

## Per-language rendering

### TypeScript / JavaScript (`@module` / `@packageDocumentation`)

```ts
/**
 * @packageDocumentation
 * Permission resolution for the authorization layer.
 *
 * Translates roles + team membership into a flat {@link PermissionSet}.
 * This is the only sanctioned way to ask "can user X do Y?" - do not read
 * the `roles` table directly elsewhere.
 *
 * @example
 * ```ts
 * import { resolvePermissions } from './permissions';
 * const perms = await resolvePermissions(userId);
 * ```
 */
```

### Python (module docstring - first statement in the file)

```python
"""Permission resolution for the authorization layer.

Translates roles and team membership into a flat ``PermissionSet``. This is
the only sanctioned entry point for "can user X do Y?" questions.

Typical usage::

    from auth.permissions import resolve_permissions
    perms = resolve_permissions(user_id)

Note:
    Resolvers are not thread-safe; create one per request scope.
"""
```

### Go (package doc comment - immediately above `package`, in `doc.go`)

```go
// Package permissions resolves roles and team membership into a flat
// permission set. It is the single sanctioned entry point for authorization
// checks; callers must not query the roles store directly.
//
// Usage:
//
//	perms, err := permissions.Resolve(ctx, userID)
//	if err != nil { ... }
//	if perms.Has("billing:write") { ... }
package permissions
```

### Rust (crate/module doc - `//!` at top of `lib.rs` or `mod.rs`)

```rust
//! Permission resolution for the authorization layer.
//!
//! Translates roles and team membership into a flat [`PermissionSet`].
//!
//! # Examples
//!
//! ```
//! let perms = permissions::resolve(user_id)?;
//! assert!(perms.has("billing:write"));
//! ```
//!
//! # Panics
//! Never panics; all failure modes return [`Result`].
```

---

## Checklist before committing a module header

- [ ] First line is a single sentence, no trailing period needed if it is a title-style summary (follow project style).
- [ ] Explains WHY the module exists, not just a list of its functions.
- [ ] Lists the primary public exports a newcomer should start from.
- [ ] Includes one copy-pasteable usage example.
- [ ] States any invariants, init order, or thread/async-safety constraints.
- [ ] Renders correctly under the project's doc generator (typedoc/sphinx/pdoc/godoc/rustdoc).
