# View: functional flow

**Question answered**: for each operation, what comes in, what the component does, what goes out and to whom, and which storage changes?

## Evidence to read

- Entry points and the services they call.
- Business rules: validations, thresholds, limits, state transitions (check the real values in the code).
- Data read and written, with the exact table, API or queue.
- Error handling: what happens when a step fails.
- For batches and workflows: the job or flow configuration (order, parallelism, conditions).

## What to draw

- The layout follows the real behavior: horizontal "Input → Action → Output" rows for a facade, a sequential chain, an asynchronous flow or a lifecycle.
- Each operation shows who provides the input, what the component does, what goes out and to whom, and whether storage changes.
- Only the rules that explain an output or a state change, next to the action they affect.
- Failure behavior as an orange card next to the step that fails.
- Batch order and parallel lanes as described in `references/drawing-rules.md`.

## What to leave out

- Storage reads shown as writes: never.
- Infrastructure, deployment and internal code structure.

## Template

`templates/functional-flow-template.svg`
