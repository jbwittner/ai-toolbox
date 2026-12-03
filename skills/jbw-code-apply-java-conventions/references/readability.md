# Readability (added or changed code only)

Clarity wins over brevity. Apply these rules to the code the change adds or modifies, not to the whole file.

## Call chains

- More than 2 chained calls: one call per line, unless the formatter joins them; the formatter always wins and is never fought (no manual re-split after `spotless:apply`).
- A builder is always written one call per line, `build()` included.
- No `a.getB().getC().getD()` traversal: name the step, or expose the data on the right object.
- The formatter has the last word: never use `spotless:off` or `@formatter:off`.

## Short blocks

- Method: one intention, about 30 lines at most, steps extracted into private methods with business names.
- Nesting: 2 to 3 levels at most, with early returns (guard clauses).
- Ternary: only for a simple choice, never nested, never with a side effect.
- Streams and `Optional`:
  - one operation per line, lambdas limited to a simple expression;
  - no nested collectors;
  - no `Optional` used as a chain of `if`;
  - prefer a `for` loop when there are side effects or error handling.
- Compound conditions: name them in a boolean variable or a method.
- Magic values: replace them with constants or enums.

## Style choices

Follow the component; when it has no clear habit, use these defaults:
- `var` only when the type is obvious on the same line (`new`, a factory, a literal).
- Records for DTOs, value objects and immutable results; Lombok only if the component already uses it.
- Mapping: the component's tool (MapStruct or hand-written); never mix both in one flow.
- `Optional` only as a return type for "may be absent"; never as a field, parameter or collection element.

## What varies between runs

- Inject what varies between runs instead of calling it statically, so tests can control it:
  - time: a `java.time.Clock` (no `now()` without a clock);
  - identifiers: an id generator (for example a `Supplier<UUID>` or the component's generator), not `UUID.randomUUID()`;
  - randomness: a `RandomGenerator`, not `Math.random()` or a static `Random`;
  - environment: configuration properties, not `System.getenv` or `System.getProperty`;
  - no static singleton or static mutable field holding state.
- Static imports of pure helpers (constants, AssertJ and Mockito in tests) stay allowed.
- Store time as `Instant` or `OffsetDateTime` in UTC (`timestamptz` in PostgreSQL).

## Money

- `BigDecimal` with an explicit scale and `RoundingMode`; never `double` or `float`.
- Compare amounts with `compareTo`, not `equals` (`1.0` and `1.00` are not equal for `equals`).

## Comments

- Comment the why: a business rule with its reference (ticket, criterion), a special case, a rejected alternative, an external workaround, an order that must not change.
- Javadoc on public classes and methods whose contract is not obvious (preconditions, `null`, exceptions).
- No paraphrase of the code, no commented-out code, no `TODO` without a ticket number.
- Update or delete a comment that became wrong.
- Write in the language of the existing comments.

## Derived values

- A derived value is computed in a method of the business object that owns the data: the domain model in hexagonal, `model` in layered.
- Never in a persistence entity.
- With no business object separate from the entity, create a small record or value object for it, without a full model layer.
- The service orchestrates; mappers and DTOs copy the value without computing it again.
- The computation has no side effect and no external access: external data is passed as a parameter.
