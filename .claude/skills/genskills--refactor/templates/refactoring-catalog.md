# Refactoring Catalog

A reference for the named refactorings this skill applies. Each entry lists the smell it targets, when to use it, the step-by-step mechanics (each step keeps tests green), and a short before/after. Apply one refactoring at a time and re-run tests after each.

---

## Extract Function / Method
**Targets:** Long Function, Duplicated Code, Comment-explaining-a-block.
**When:** A fragment of code can be grouped under an intention-revealing name.
**Mechanics:**
1. Create a new function named for *what* it does, not *how*.
2. Copy the fragment into it; pass referenced locals as parameters, return what the caller needs.
3. Replace the original fragment with a call. Run tests.

```js
// Before
function printOwing(invoice) {
  let outstanding = 0;
  for (const o of invoice.orders) outstanding += o.amount;
  console.log(`name: ${invoice.customer}`);
  console.log(`amount: ${outstanding}`);
}

// After
function printOwing(invoice) {
  const outstanding = calculateOutstanding(invoice);
  printDetails(invoice, outstanding);
}
function calculateOutstanding(invoice) {
  return invoice.orders.reduce((sum, o) => sum + o.amount, 0);
}
function printDetails(invoice, outstanding) {
  console.log(`name: ${invoice.customer}`);
  console.log(`amount: ${outstanding}`);
}
```

---

## Inline Function
**Targets:** Needless indirection, a function body as clear as its name.
**When:** The function adds no value over its single-line body.
**Mechanics:** Verify it is not polymorphic/overridden, replace each call with the body, delete the function. Run tests.

---

## Extract Variable
**Targets:** Complicated Expression.
**When:** A sub-expression needs a name to reveal intent.
```js
// Before
return order.quantity * order.itemPrice - Math.max(0, order.quantity - 500) * order.itemPrice * 0.05;
// After
const basePrice = order.quantity * order.itemPrice;
const volumeDiscount = Math.max(0, order.quantity - 500) * order.itemPrice * 0.05;
return basePrice - volumeDiscount;
```

---

## Rename (Variable / Function / Field)
**Targets:** Mysterious Name.
**When:** An identifier does not convey intent.
**Mechanics:** Use a reference-aware tool (IDE/LSP rename) so every reference updates. Run tests. Never hand-edit a rename across many files without a tool.

---

## Move Function / Field
**Targets:** Feature Envy, Inappropriate Intimacy.
**When:** A function uses another module/class's data more than its own.
**Mechanics:** Move to the host that owns the data, update callers, adjust visibility, fix imports. Run tests.

---

## Introduce Parameter Object
**Targets:** Long Parameter List, Data Clumps.
**When:** The same group of parameters travels together repeatedly.
```ts
// Before
function bookFlight(origin, dest, departDate, returnDate, passengers) {}
// After
interface FlightRequest { origin: string; dest: string; departDate: Date; returnDate: Date; passengers: number; }
function bookFlight(req: FlightRequest) {}
```

---

## Decompose Conditional
**Targets:** Complicated Conditional.
**When:** A condition and its branches are hard to read.
```js
// Before
if (date.before(SUMMER_START) || date.after(SUMMER_END)) charge = qty * winterRate + winterFee;
else charge = qty * summerRate;
// After
if (notSummer(date)) charge = winterCharge(qty);
else charge = summerCharge(qty);
```

---

## Replace Conditional with Polymorphism
**Targets:** Switch/if-else on a type code, repeated in multiple places.
**When:** Behavior varies by a type and the same switch recurs.
**Mechanics:** Create a subtype/strategy per case, move each branch into the matching subtype's method, replace the switch with a polymorphic call. Run tests after each branch is moved.

---

## Replace Nested Conditional with Guard Clauses
**Targets:** Arrow code (deep nesting).
```js
// Before
function pay(employee) {
  let result;
  if (employee.isSeparated) result = separatedAmount();
  else { if (employee.isRetired) result = retiredAmount(); else result = normalPay(); }
  return result;
}
// After
function pay(employee) {
  if (employee.isSeparated) return separatedAmount();
  if (employee.isRetired) return retiredAmount();
  return normalPay();
}
```

---

## Replace Magic Number / String with Constant
**Targets:** Mysterious literals.
```js
const GRAVITY = 9.81;            // was: 9.81 scattered in formulas
const ROLE_ADMIN = "admin";      // was: "admin" repeated in checks
```

---

## Consolidate Duplicate Conditional Fragments
**Targets:** Duplicated Code inside every branch.
**When:** The same statement runs at the end (or start) of all branches - hoist it out.

---

## Split Loop / Replace Loop with Pipeline
**Targets:** A loop computing several unrelated things.
**Mechanics:** Split into one loop per concern (or map/filter/reduce). Each loop now has a single, nameable purpose.

---

## Extract Class
**Targets:** Large Class / God Object.
**When:** A class has multiple responsibilities or subsets of data+methods that hang together.
**Mechanics:** Identify a cohesive cluster of fields and methods, create a new class, move them, delegate from the old class, then update callers. Move one cluster at a time, testing between moves.
