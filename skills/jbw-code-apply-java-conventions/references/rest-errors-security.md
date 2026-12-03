# REST, errors and security

## HTTP exposure

- HTTP exposure stays in the entry layer.
- Choose verbs, URIs, formats and status codes explicitly, and keep existing consumers compatible.
- Update the OpenAPI description with the feature: schemas, examples and error responses.
- Never expose a persistence entity.
- Breaking changes: removing or renaming a field, making an input field required, changing a type or a status code, adding an enum value returned to clients that reject unknown values. Ask before any of them.
- List endpoints are paginated with a maximum page size.

## Input validation

- Layered: validate `*Input` with Bean Validation (`@Valid` on the parameter, constraints on the fields); business rules stay in the service.
- Hexagonal: all validation lives in the domain, with no Bean Validation on `*Input` (see `architecture-hexagonal.md`).
- Validation errors go through the global handler, with the field names, in the existing error format.

## Errors

- Use the error mechanism and the global handler of the framework or the shared platform; never add a second error format.
- If the component has no global error handler, ask the user which error format to use before writing one.
- Separate business error, missing resource and technical error.
- Never turn a technical error into an empty response or a success.

## Outbound calls

- Use the HTTP client of the component or platform (Feign if it is the one in place; for a component with none, ask: HTTP interfaces with `RestClient` are the current Spring default), with one configuration per target system.
- Externalize URLs in configuration.
- Separate OAuth2 configurations and scopes per target; never share rights between targets.
- Set timeouts and retries per client.

## Rights

- Use the existing authentication and authorization mechanisms (`@Secured`, roles, scopes). Never invent a role or a scope.
- Test missing rights and missing authentication.
- Never disable security to simplify tests.
- In tests, use `spring-security-test` (`@WithMockUser`, `jwt()` or `oauth2Login()` request post-processors) with the real security configuration loaded.
