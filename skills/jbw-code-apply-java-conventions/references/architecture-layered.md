# Architecture: layered

Read after `architecture-common.md` when the component (or the area the story touches) is layered.

## Packages and names

| Package | Classes |
|---|---|
| `apicontrollers` | `*ApiController` |
| `services` | `*Service` |
| `repositories` | `*Repository` |
| `apiconsumers` | `*ApiConsumer` (outbound HTTP clients, Feign if in place) |
| `model` | singular names, no suffix |

- Do not create interfaces for every controller or service if the component does not have them.

## Transactions

- `@Transactional` on service methods, never on controllers.
- `readOnly = true` on read paths.
