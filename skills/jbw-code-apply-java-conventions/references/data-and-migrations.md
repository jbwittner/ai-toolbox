# Data and migrations

## Compatibility

- Flyway migrations are versioned with the code.
- The new schema must stay compatible with the previous version of the application: rolling back the application does not roll back the schema.

## Existing migrations

- Never modify a migration that has already been applied.
- Split breaking changes into steps: add, transition, then delayed removal (in a later release).

## Points to check

- Constraints, data backfill, default values, indexes.
- Lock duration on large tables (a long lock blocks the running application).
- `CREATE INDEX CONCURRENTLY` cannot run in a transaction: put it alone in a migration with `executeInTransaction=false` (Flyway script config).
- Set `lock_timeout` in migrations that alter a large table.
- Backfill large tables in batches (by id range), never in one `UPDATE`.
- Version numbers: follow the component's scheme; with parallel branches, prefer timestamps (`V20261203_1530__...`) to avoid collisions.

## Queries

- Keep `spring.jpa.open-in-view=false` if the component sets it; load associations with fetch joins or entity graphs.
- A new repository query that loads a collection gets a test asserting the number of SQL statements, if the component has such a helper.
