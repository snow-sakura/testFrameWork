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
| Classes documented | N |
| Types/interfaces documented | N |
| Module headers added | N |
| Files modified | N |
| Skipped (already documented) | N |
| Skipped (trivial/self-evident) | N |

### Documentation Style
- Format: <JSDoc | TSDoc | Google | NumPy | reST | GoDoc | Rustdoc>
- Matched from: <existing project conventions | _config.json | --style flag>
- Line width: <80 | 100 | 120>

### Coverage
| Surface | Before | After |
|---|---|---|
| Public API (exports) | N/N (N%) | N/N (N%) |
| Classes / types | N/N (N%) | N/N (N%) |
| Complex private fns | N/N (N%) | N/N (N%) |

> Coverage tooling, if available: `interrogate` (Python), `documentation coverage`
> / `typedoc --validation.notDocumented` (TS/JS), `go doc` presence checks.

### Follow-up
- Run `/genskills:api-docs` to generate an API reference from these docs.
- Run `/genskills:readme-gen` to refresh the project README.
- Generate a static site: `typedoc` / `sphinx-build` / `pdoc` / `cargo doc` / `godoc`.
