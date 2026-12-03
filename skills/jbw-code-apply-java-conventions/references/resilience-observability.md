# Resilience and observability

## Failures

- Assess dependency failures, timeouts, retries and circuit breakers.
- Do not stack two retry strategies, and do not hide a business error in a fallback.
- Timeouts and retries must match the idempotence of the operation.

## Database and events

- Writing to the database and publishing an event in the same operation needs a transactional outbox (or the platform's equivalent); never publish inside the transaction and never publish after commit without a way to retry.
- Consumers are idempotent (deduplicate by event id or by a business key) since delivery is at least once.

## Logs

- Logs are useful to operate the service, with no token, personal data or sensitive content.
- Log identifiers (order id, event id), never request or response bodies.
- Keep trace correlation, including in asynchronous processing: propagate the trace context to async executors, `@Async` and Kafka listeners with Micrometer context propagation (or the platform's setup); never copy the MDC by hand.

## Asynchronous flows

- Define the schema contract, partition key, ordering, acknowledgment, duplicates, replay, and transient versus permanent errors.
- Never assume exactly-once delivery.
