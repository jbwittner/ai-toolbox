# <TICKET>: <story title>

Plan approved by the user before any code change. Update it after each step so the work can resume.

## Need

<The need in two or three sentences, in your own words.>

## Acceptance criteria

- CA-1: <criterion>
- CA-2: <criterion>

Error cases: <list>. Exclusions: <what this story does not do>.

## Assumptions

| Assumption | Impact | Agreed by the user |
|---|---|---|
| <non-blocking assumption> | <what changes if it is wrong> | <yes / pending> |

## Component

Style: <hexagonal / layered / hybrid: area touched>. Reference path: <existing path imitated>. Reused: <exceptions, validators, Feign configuration, utilities>.

## Test matrix

| Criterion | Path | Code touched | Unit tests | Integration tests | Configuration |
|---|---|---|---|---|---|
| CA-1 | <entry point to output> | <classes> | <test classes and cases> | <boundary and cases> | <properties, migration> |

Cases considered: nominal, limits, invalid input, absence, duplicate, rights, external failure, concurrency, transactional rollback (keep the relevant ones, say why the others do not apply).

## Steps (one commit each)

- [ ] 1. <step>
- [ ] 2. <step>
- [ ] 3. Quality gates: verify, test reports, coverage of added lines, Sonar, Spotless

## Gate results

<Filled at the end: numbers, report sources, "not verified" items.>
