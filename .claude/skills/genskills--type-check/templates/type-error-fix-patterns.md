# Type-Error Fix Patterns

A cookbook of common type errors and the *correct* fix - the one that
strengthens types rather than silencing the checker. Each entry: the error,
the wrong-but-tempting fix, and the right fix.

---

## TypeScript

### TS2345 - Argument of type 'X' is not assignable to parameter of type 'Y'

The value you pass is the wrong shape, often `string | undefined` into a
`string` slot.

```ts
// Wrong - cast away the problem
fn(value as string);

// Right - narrow first
if (value === undefined) throw new Error("value required");
fn(value); // value is now `string`
```

### TS2322 - Type 'X' is not assignable to type 'Y'

Assignment / return type mismatch. The declared type and the produced value
disagree - usually the value is correct and the annotation is too narrow, or
vice-versa. Decide which is the source of truth and fix that side, do not
`as`-cast the assignment.

```ts
// Wrong
const status: "active" | "idle" = res.status as "active" | "idle";

// Right - validate at the boundary, then the type is earned
function toStatus(s: string): "active" | "idle" {
  if (s === "active" || s === "idle") return s;
  throw new Error(`unexpected status: ${s}`);
}
const status = toStatus(res.status);
```

### TS2339 - Property 'foo' does not exist on type 'T'

The type genuinely lacks the property. Add it to the interface, or narrow a
union, instead of `(obj as any).foo`.

```ts
// Right - discriminated union narrowing
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; side: number };

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return Math.PI * s.radius ** 2; // s.radius is safe
    case "square": return s.side ** 2;             // s.side is safe
  }
}
```

### TS2531 / TS18047 / TS18048 - Object is possibly 'null' | 'undefined'

`strictNullChecks` doing its job. Narrow, don't `!`.

```ts
// Wrong
user!.profile!.name;

// Right
if (!user?.profile) return;
user.profile.name; // narrowed, safe
```

### TS7006 - Parameter 'x' implicitly has an 'any' type

Annotate it. Reach for the real type; use `unknown` only when truly unknown,
never `any`.

```ts
function handle(event: MouseEvent) { /* ... */ }
```

### Narrowing toolkit

```ts
typeof v === "string"      // primitives
v instanceof Error         // class instances
"id" in obj                // property presence
Array.isArray(v)           // arrays
function isCat(a: Animal): a is Cat { return a.kind === "cat"; } // user-defined guard
```

### Generics over casts

```ts
// Wrong - loses the relationship between input and output
function first(arr: any[]): any { return arr[0]; }

// Right - generic preserves the element type
function first<T>(arr: readonly T[]): T | undefined { return arr[0]; }
```

### Third-party modules with no types (TS7016 / TS2307)

1. First try `npm i -D @types/<pkg>` - most popular packages have DefinitelyTyped stubs.
2. If none exist, write a local declaration as a *last resort*:

```ts
// src/types/untyped-lib.d.ts
declare module "untyped-lib" {
  export function doThing(input: string): number;
}
```

Keep the declaration as specific as you can - a typed shim beats `any`.

---

## Python (mypy / pyright)

### error: Argument 1 to "f" has incompatible type "str | None"; expected "str"

```python
# Wrong
f(value)  # value: str | None

# Right - narrow with a guard
if value is None:
    raise ValueError("value required")
f(value)  # value: str
```

### error: Incompatible return value type (got "X", expected "Y")

Fix the annotation or the value, don't `cast`. Use `typing.cast` only when you
know something the checker cannot prove and have validated it at runtime.

### error: Need type annotation for "x"  /  Function is missing a return type annotation

```python
def total(items: list[int]) -> int:
    return sum(items)
```

### error: Item "None" of "Optional[T]" has no attribute "..."

```python
# Right - narrow Optional before use
config = load()
assert config is not None, "config failed to load"
config.timeout  # safe
```

### TypedDict / discriminated handling

```python
from typing import Literal, TypedDict

class Circle(TypedDict):
    kind: Literal["circle"]
    radius: float

class Square(TypedDict):
    kind: Literal["square"]
    side: float

Shape = Circle | Square

def area(s: Shape) -> float:
    if s["kind"] == "circle":
        return 3.14159 * s["radius"] ** 2
    return s["side"] ** 2
```

### Untyped third-party imports (import-untyped / import-not-found)

1. Install stubs: `pip install types-requests` (or `mypy --install-types`).
2. If no stubs exist, scope an override in `mypy.ini` rather than a blanket
   `# type: ignore`:

```ini
[mypy-untyped_pkg.*]
ignore_missing_imports = True
```

---

## Escape hatches - the bar for using them

`as` / `any` / `@ts-ignore` / `# type: ignore` / `cast()` are **last resorts**.
Acceptable only when:

- The error is a provable false positive in a third-party type definition, AND
- You add a comment explaining why, AND
- You scope it as narrowly as possible (`@ts-expect-error` on the single line,
  `# type: ignore[error-code]` with the specific code, never a bare ignore).

`@ts-expect-error` is preferred over `@ts-ignore` because it fails the build if
the underlying error ever disappears - it cannot rot silently.
