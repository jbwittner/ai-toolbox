# View: context

**Question answered**: what is the component connected to, and which inputs and outputs cross its boundary?

## Evidence to read

- Entry points: HTTP controllers, message listeners, scheduled jobs, CLI commands.
- Outbound adapters: HTTP clients, message producers, database and file access, SDK calls.
- Configuration: URLs, queues, topics, buckets, credentials names (never their values).
- Tests that show who calls the component and with what.

## What to draw

- The component as a central black box, surrounded by its real callers (left) and its direct systems (right).
- Arrows labeled with broad exchange families ("orders", "payment status"), without API paths, HTTP codes or table names.
- Supporting infrastructure (logs, metrics, secrets, scheduler) in a secondary band at the bottom.
- A dependency found only in configuration is marked as such.

## What to leave out

- Internal modules, classes and layers (software architecture view).
- Servers, clusters and network details (infrastructure view).
- Call order (sequence view).

## Template

`templates/context-template.svg`
