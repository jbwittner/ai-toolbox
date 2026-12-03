# Architecture: common rules

Read this file for every story, then the file of the component's style: `architecture-hexagonal.md` or `architecture-layered.md` (both for a hybrid component, each for its own area).

## Detect the style

- Hexagonal: `domain`, `api-*` and `spi-*` modules (or a domain package with `*DomainApi` / `*DomainSpi` ports and adapters around it).
- Layered: `apicontrollers`, `services`, `repositories` packages (or close equivalents).
- Hybrid: both in one component; note which area the story touches.

## General rule

- Follow the style already in place, hexagonal or layered. Do not migrate a component to hexagonal for a limited change.
- In a hybrid component, delimit the area the change touches and have any new boundary approved by the user.
- **Reference path**: find a comparable existing path (an endpoint, a consumer, a batch step) and imitate it. Do not add an interface, a module or an adapter only "to make it clean".

## Transactions (both styles)

- A transactional method called from the same class bypasses the proxy: move it to another bean.
- No remote call (HTTP, Kafka send) inside a database transaction unless the plan says why.
- An integration test proves the transaction applies: a failure after a first write leaves no data.
