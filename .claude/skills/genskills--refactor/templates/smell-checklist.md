# Code Smell Checklist

Scan the target code against these smells. Each maps to one or more refactorings (see `refactoring-catalog.md`). Check what applies, then plan the smallest behavior-preserving change for each.

## Bloaters (code grown too large)
- [ ] **Long Function** (>40 lines, multiple concerns) → Extract Function, Decompose Conditional
- [ ] **Large Class / God Object** (too many fields/methods/responsibilities) → Extract Class, Move Function
- [ ] **Long Parameter List** (>3-4 params) → Introduce Parameter Object, Preserve Whole Object
- [ ] **Data Clumps** (same fields travel together everywhere) → Introduce Parameter Object, Extract Class
- [ ] **Primitive Obsession** (primitives where a small type belongs) → Replace Primitive with Object

## Complexity
- [ ] **Complicated Conditional** (nested >3 levels, tangled boolean logic) → Guard Clauses, Decompose Conditional, Extract Variable
- [ ] **Type-code Switch** (switch/if-else on a type, repeated) → Replace Conditional with Polymorphism
- [ ] **High Cyclomatic Complexity** → Extract Function, split responsibilities
- [ ] **Loops doing too much** → Split Loop, Replace Loop with Pipeline

## Object-Orientation Abusers
- [ ] **Feature Envy** (method uses another object's data more than its own) → Move Function/Field
- [ ] **Inappropriate Intimacy** (modules reaching into each other's internals) → Move Function, Extract Interface
- [ ] **Refused Bequest** (subclass ignores inherited behavior) → Replace Inheritance with Delegation

## Change Preventers
- [ ] **Divergent Change** (one module changed for many unrelated reasons) → Extract Class / split module
- [ ] **Shotgun Surgery** (one change touches many modules) → Move Function/Field to consolidate
- [ ] **Parallel Inheritance Hierarchies** → Move Function/Field to collapse one side

## Dispensables
- [ ] **Duplicated Code** (3+ occurrences) → Extract Function, Pull Up, Consolidate Conditional Fragments
- [ ] **Dead Code** (unreachable/unused) → remove (verify with references first; run `/genskills:dead-code`)
- [ ] **Speculative Generality** (unused hooks/params "for the future") → Inline, Remove Parameter
- [ ] **Comments compensating for unclear code** → Extract Function with an intention name, then drop the comment

## Couplers
- [ ] **Circular Dependencies** → introduce abstraction, invert dependency
- [ ] **Message Chains** (`a.b().c().d()`) → Hide Delegate, extract a method
- [ ] **Middle Man** (class only delegates) → Inline / Remove Middle Man

## Naming & Clarity
- [ ] **Mysterious Name** (unclear/misleading identifiers, `data`/`tmp`/single letters) → Rename (tool-assisted)
- [ ] **Magic Numbers / Strings** (unexplained literals) → Replace with named Constant
- [ ] **Inconsistent conventions** within a file → Rename to match the prevailing style

---

**Before acting on any checked item:** confirm a green test baseline, add characterization tests if coverage is thin, and apply one refactoring at a time, re-testing between each.
