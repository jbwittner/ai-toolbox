# Test conventions

## Naming and layout

| Kind | Class suffix | Plugin | Package |
|---|---|---|---|
| Unit test | `*Test` | Surefire | `...unittest.<layer>` |
| Integration test | `*IT` | Failsafe | `...integrationtest.<layer>` |

With Gradle, integration tests live in their own source set and task (for example `integrationTest`), wired into `check`; follow the project's setup.

- Follow the test layout the component already uses; default: one test class per tested public method, in a sub-package named after the production class in lowercase. Example: `MetierService.execute` gives `unittest/services/metierservice/ExecuteTest.java`. A component that groups tests with `@Nested` keeps doing so.
- Shared fixtures live in a `TestFixtures` class: do not move them, and never put test code in the production artifact.
- Tools: JUnit 5, Mockito, AssertJ, Awaitility.
- Every scenario uses these three exact comments:

```java
// ⚙️ Given
// 👉 When
// ✅ Then
```

## Unit tests

- Hexagonal: call the domain API, use test doubles for the SPIs, do not start a Spring context for a pure rule (test split by module: see `architecture-hexagonal.md`).
- Layered: isolate the dependencies of the tested service or validator. Controller tests with a Spring slice are named as such, not as integration tests.
- Check the result, the error and the useful side effects. Add discriminating cases that would fail without the feature.
- Control the clock, randomness and identifiers.
- No tests of constants or accessors, and no tests without functional purpose written only to raise coverage.

## Integration tests

- State the boundary (what is real, what is a double):
  - entry adapter: real exposure, serialization, validation and security; the domain port may be a double;
  - exit adapter: real implementation and protocol; the external server is simulated;
  - full component: everything real except external dependencies; no mocks of internal services.
- Use a real, representative database (same engine, migrations applied) through Testcontainers or Docker Compose. Never replace PostgreSQL with H2 to dodge an SQL incompatibility.
- External HTTP: WireMock or the existing setup.
- Check wiring, properties, the response or event and the persisted effect, not only the startup.
- Cover contract errors, rights and the absence of side effects.
- Reset data and doubles between scenarios, with no dependency on test order. Use Awaitility for asynchronous code, never fixed sleeps.
- Keep the suite fast: reuse containers (a shared static container or the project's base test class), no `@DirtiesContext` without a reason in a comment, and the same set of `@MockitoBean` per test base class so Spring contexts stay cached.
- If Docker or a dependency is missing, state the prerequisite and the command not run. Never turn the integration test into a unit test.
