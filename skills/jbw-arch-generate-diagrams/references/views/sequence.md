# View: sequence

**Question answered**: for one key scenario, who calls whom, in which order, and what happens on failure?

## Evidence to read

- The entry point of the scenario, then each call it makes, followed in the code in execution order.
- Synchronous calls versus messages sent asynchronously (queues, events, callbacks).
- Transactions, retries, timeouts and error branches on the path.
- Tests that exercise the scenario end to end.

## What to draw

- One scenario per diagram. Ask the user which scenario if it is not clear; propose the main one found in the code.
- Participants left to right in order of first appearance: caller, component parts (only the ones that matter), external systems.
- Messages numbered in the real call order. Solid arrows for calls and messages, dashed arrows for returns, and say so in the legend.
- Asynchronous messages labeled as such.
- Error branches in an orange frame labeled with the condition, at the point where they start.
- Stop at the component boundary: do not draw the internals of external systems.

## What to leave out

- Every getter and helper call: keep calls that cross a part boundary or change state.
- Several scenarios merged in one diagram: make one file per scenario.

## Template

`templates/sequence-template.svg` (file name: `<component>-sequence-<scenario>.svg`)
