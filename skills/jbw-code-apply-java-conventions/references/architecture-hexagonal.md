# Architecture: hexagonal

Read after `architecture-common.md` when the component (or the area the story touches) is hexagonal.

## Modules

- Separate Maven modules:
  - `domain`: model, ports (`*DomainApi`, `*DomainSpi`), `*Service`, `Facade*` / `UseCase*`, domain exceptions, validation, the transaction annotation; no framework dependency;
  - `api-*`: adapters that enter the domain through a `*DomainApi` (for example `api-rest` with `*Controller`, `api-kafka` with `*Consumer`);
  - `spi-*`: adapters that leave the domain by implementing a `*DomainSpi` (for example `spi-jpa`, `spi-kafka` with `*Producer`, `spi-<target>` for an outbound HTTP client);
  - the module that assembles everything (Spring Boot entry point, bean configuration of the domain classes, transaction advisor), named as in the component.
- `api-*` and `spi-*` modules depend on `domain` only, never on each other.
- Never add Spring, JPA, Feign or a transport library to the domain module's `pom.xml`: the build is the first boundary check.
- Dependencies go from the adapters to the domain; the domain has no dependency on transport DTOs.

## Naming

| Role | Name |
|---|---|
| Domain entry port | `*DomainApi` |
| Domain exit port | `*DomainSpi` |
| Domain logic | `*Service` |
| Orchestration | `Facade*` or `UseCase*` |
| REST adapter | `*Controller`, with `*Input` and `*Output` |
| Kafka adapters | `*Consumer`, `*Producer` |
| Persistence adapter | `*JpaEntity`, `*AdapterJpa`, `*RepositoryJpa` |

Use the orchestration name the component already uses (`Facade*` or `UseCase*`); if it has none, ask once and keep the answer for the whole story.

## Orchestration

- `*Service` implements `*DomainApi` and calls the `*DomainSpi` it needs.
- `Facade*` / `UseCase*` exist only when a use case spans several domain APIs: it calls them in order and holds no business rule of its own.

## Validation

- All validation lives in the domain: the model refuses an invalid state (constructor or factory), and the `*Service` checks the rules that need more context; both throw domain exceptions.
- No Bean Validation on `*Input`: the REST adapter only converts; malformed requests (unreadable JSON, wrong types) are still rejected by the framework and mapped by the global handler.
- The global handler maps the domain's validation exception to a 400 response with the field names, in the existing error format.

## Events (Kafka)

- Publishing: the domain calls a `*DomainSpi`; a `*Producer` in a `spi-*` module implements it. When the same use case also writes to the database, that implementation goes through the outbox (see `resilience-observability.md`).
- Consuming: a `*Consumer` in an `api-*` module converts the message and calls a `*DomainApi`; it holds no business rule.

## Models and mapping

- The domain knows only its own model.
- Conversions live on the adapter side, following the component: in adapter mappers, or on the adapter objects themselves (for example `*Input.toDomain()`, `*Output.from(model)`, `*JpaEntity.from(model)` and `toDomain()`).
- No conversion code in the domain, and no business logic in a conversion: derived values come from the domain model and are copied (see `readability.md`).

## Errors

- The domain throws its own exceptions, without HTTP status or framework type (for example one for a broken business rule, one for a missing resource).
- The global error handler in the REST adapter maps them to statuses, in the existing error format.
- Never throw `ResponseStatusException` or another HTTP-aware exception from the domain.
- Outbound adapters translate technical failures (HTTP client, JPA) into domain exceptions when the domain must react, or let them propagate as technical errors; never swallow them.

## Transactions

The domain stays free of Spring. It marks use case entry points with its own annotation, on the method the adapter calls (the `Facade*` / `UseCase*` method if there is one, else the `*Service` method implementing the domain API), and the application module applies Spring's transaction semantics to it through AOP:

- reuse the component's annotation and its advisor if they exist; never add a second mechanism;
- if there is none, propose one to the user before adding it (it is a new boundary): a domain annotation (for example `@DomainTransactional` with `readOnly`) and an advisor that plugs Spring's `TransactionInterceptor` on it, rather than a hand-written `@Around` aspect;
- domain classes are declared as beans in a configuration of the application module, otherwise no proxy is created and the annotation silently does nothing;
- a transaction port (`TransactionSpi`) only if the component already uses one.

Example advisor (adapt it to the component and its Spring version):

```java
@Bean
Advisor domainTransactionAdvisor(TransactionManager transactionManager) {
    TransactionAttributeSource source = (method, targetClass) -> {
        DomainTransactional annotation = AnnotatedElementUtils.findMergedAnnotation(method, DomainTransactional.class);
        if (annotation == null && targetClass != null) {
            annotation = AnnotatedElementUtils.findMergedAnnotation(targetClass, DomainTransactional.class);
        }
        if (annotation == null) {
            return null;
        }
        RuleBasedTransactionAttribute attribute = new RuleBasedTransactionAttribute();
        attribute.setReadOnly(annotation.readOnly());
        return attribute;
    };
    Pointcut pointcut = new ComposablePointcut(AnnotationMatchingPointcut.forMethodAnnotation(DomainTransactional.class))
        .union(new AnnotationMatchingPointcut(DomainTransactional.class, true));
    return new DefaultPointcutAdvisor(pointcut, new TransactionInterceptor(transactionManager, source));
}
```

## Tests by module

- `domain`: unit tests in plain JUnit, `*DomainSpi` doubled, no Spring context.
- Each `api-*` module: its own integration tests, with real exposure, serialization and security, and the `*DomainApi` doubled.
- Each `spi-*` module: its own integration tests, with the real protocol (database through Testcontainers, broker, WireMock for HTTP).
- The assembling module: integration tests of the full component, everything real except external dependencies.

## Architecture tests

- If the component has ArchUnit tests, keep them passing and extend them when the story adds a package or a port.
- If it has none, propose the test of the skill template `archunit-hexagonal-test.java` (in its `templates/` folder) to the user; add it only with their agreement, with the component's real package names, in the application module (the only one that sees every module).
- Architecture tests are the one exception to "one test class per tested public method" and to the Given, When, Then markers: they declare rules, not scenarios.
