---
name: jbw-<domain>-<verb>[-<object>]
description: <Action verb> <object> to <result>. Use when <concrete situation 1>, <concrete situation 2> or <concrete situation 3>. Not for <close request> (<sibling skill>).
metadata:
  author: <author>
  version: "0.1.0"
  # depends-on: "jbw-<other-skill>"  (only skills this one follows during its steps)
---

<!--
How to use this template (remove from the final skill):
- Replace every <...>; the skill folder has exactly the same name as `name`.
- Domain and verb: taken from references/naming-convention.json of jbw-skill-forge; object optional.
- The description is the only text read to decide triggering: action + concrete situations + near misses ("Not for..."). Say when, not how. Keep quoted user phrasings in the language they are typed in.
- No platform-specific tool name in the steps: describe the action.
- Paths relative to the skill root; remove unused "Resources" entries.
- Also create tests/test-cases.json (format: jbw-skill-forge checklist).
-->

# <Readable skill title>

<One or two sentences: what the skill does and for whom.>

## When to use

- <Concrete situation, ideally phrased the way the user would say it.>
- <Concrete situation.>
- <Concrete situation.>

## When not to use

- <Close request that belongs to another skill or to no skill, and why.>

## Expected inputs

- <Required information or file; what to do if it is missing (ask the user, default value).>

## Steps

1. <Imperative, verifiable action.>
2. <Imperative, verifiable action.>
3. <Check the result: objective criterion.>

## Expected output

<Output format: structure, length, language, short example if useful.>

## Pitfalls

- <Common trap and how to avoid it.>

## Resources

- `references/<file>.md`: <content>; read when <condition>.
- `scripts/<script>`: <role>; run when <condition>.
