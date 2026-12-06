---
name: jbw-code-apply-java-conventions
description: "Develops a user story in a Java and Spring Boot service following the team's conventions: scoping with numbered acceptance criteria, a test matrix and an approved plan, the component's architecture style (hexagonal or layered), REST, errors and security, Flyway migrations, resilience, readable code, unit and integration test conventions, and quality gates (tests through verify, 80 percent coverage of added lines, Sonar, Spotless). Use when the user asks to implement, develop or fix a user story, ticket or feature in a Java or Spring Boot codebase, to add an endpoint, a Kafka consumer, a Feign client or a Flyway migration, to write unit or integration tests in Java, or to check that a Java change is done. Not for code in another language, a JDK or Spring Boot upgrade, or Git work alone (jbw-git-apply-conventions)."
metadata:
  author: jbwittner
  version: "0.1.1"
  depends-on: "jbw-git-apply-conventions"
---

# Java development conventions

Develops a user story in a Java and Spring Boot service the way the team expects: scope first, test matrix and plan approved before any code, the smallest complete path in the component's existing style, tests that prove each acceptance criterion, and quality gates measured, not assumed. All paths cited are relative to the root of this skill.

## When to use

- "Implement SHOP-412: add an endpoint to cancel an order."
- "Add a Kafka consumer for the payment events, with retries."
- "We need a Flyway migration to split the address column."
- "Write the integration tests for the Feign client of the pricing API."
- "Is my change done? Check the coverage of the added lines and the tests."

## When not to use

- Code in another language or framework (Python, Kotlin-only, Node): these conventions do not apply.
- Upgrading the JDK, Spring Boot or the shared platform: that is a migration task, never part of a story.
- A question about Java or Spring with no change to make: answer directly.
- Branch, commit and push handling alone: use `jbw-git-apply-conventions`.

## Expected inputs

- **Story**: the ticket text, its acceptance criteria and any linked spec. If they are missing, ask for them; never invent the meaning of a criterion.
- **Component**: the service and module concerned; default: the current repository.
- **Ticket identifier**, if any, for the plan and the commit messages.

## Steps

0. **Size the change.** A local fix (one class, no new endpoint, schema or event, under about 50 changed lines) takes the short path: criteria in one line each, a failing test first, a three-line plan shown to the user, then the same quality gates. Anything else takes the full path (steps 1 to 8). When in doubt, ask.
1. **Scope.** Rephrase the need, number the acceptance criteria (`CA-1`, `CA-2`...), list error cases and exclusions. Ask every blocking question and code nothing while one is open. Record each non-blocking assumption with its impact and the user's agreement.
2. **Explore the component**, read-only:
   - architecture style (hexagonal, layered or hybrid) and a comparable existing path to imitate: read `references/architecture-common.md`, then `references/architecture-hexagonal.md` or `references/architecture-layered.md` for the style found (both for a hybrid component);
   - what to reuse before writing anything: shared platform dependencies, exceptions, validators, Feign configurations, utilities;
   - build and tooling: Maven or Gradle, Surefire and Failsafe, JaCoCo, Spotless, Testcontainers, WireMock, existing test layout.
3. **Build the test matrix**: for each criterion, the path, the code touched, the unit tests, the integration tests and the configuration. Consider: nominal, limits, invalid input, absence, duplicate, rights, external failure, concurrency, transactional rollback. A criterion that cannot be tested is clarified with the user.
4. **Write the plan and get it approved** before changing any code, from `templates/story-plan.md`: scope, assumptions, matrix, and numbered steps to tick, one commit per step. Keep it in `.story/<TICKET>-plan.md` and add `.story/` to `.git/info/exclude` (local only, no change to `.gitignore`), and update it after each step so the work can resume.
5. **Implement step by step**, the smallest complete path that meets the criteria, with no opportunistic refactoring. For each step:
   - follow the architecture files read at step 2, `references/rest-errors-security.md`, `references/data-and-migrations.md`, `references/resilience-observability.md` and `references/readability.md` for what the step touches;
   - write its tests with it, following `references/tests.md` and the templates `templates/unit-test-template.java` and `templates/integration-test-template.java`;
   - run `spotless:apply` if Spotless is configured, then commit following the `jbw-git-apply-conventions` skill (no push unless asked); tick the step in the plan.
6. **Run the quality gates** of `references/quality-gates.md`:
   - tests through the `verify` lifecycle, then `scripts/test_report.py` on the Surefire and Failsafe reports (zero test selected is a failure);
   - coverage of the added lines with `scripts/added_line_coverage.py` (80 percent, no favorable rounding), with the base `git merge-base HEAD <remote>/<default-branch>` (fetch first), given in the report;
   - Sonar on new code if the analysis is reachable, `spotless:check` if Spotless is configured.

   Run the scripts with Python 3 (`python3`, or `python` / `py` on Windows). A gate that cannot run is reported as "not verified", never as passed.
7. **Review the change** with the review checklist of `references/quality-gates.md`; for each topic without impact, give a one-sentence reason instead of adding code.
8. **Report** (format below).

## Optional companion skills

If these skills are available in the session, use them at the step shown. This skill's rules win on any conflict: plan location (`.story/`), commit conventions (`jbw-git-apply-conventions`), no push without a request, and the quality gates of `references/quality-gates.md`.

| Step | Companion skill | How to use it here |
|---|---|---|
| 1. Scope | brainstorming | only for open design questions; no design document committed |
| 4. Plan | writing-plans | its plan format, saved in `.story/<TICKET>-plan.md` |
| 5. Implement | test-driven-development | a failing test first for each step (fits the short path too) |
| 5. Implement | subagent-driven-development or executing-plans | one commit per plan step, with this skill's commit rules |
| Failing test or bug | systematic-debugging | before changing any code to make a test pass |
| 6. Quality gates | verification-before-completion | evidence (command output, numbers) before claiming a gate passed |
| 7. Review | requesting-code-review | in addition to the review checklist, not instead of it |

Do not use a companion skill that pushes, merges or opens a pull request without the user's request (for example a branch-finishing skill): the user decides.

## Expected output

```text
Story SHOP-412: cancel an order (plan: .story/SHOP-412-plan.md, 4/4 steps done)
CA-1 cancel a pending order        -> CancelTest (unit), OrderControllerIT.cancel (integration)
CA-2 refuse a shipped order (409)  -> CancelTest.shipped, OrderControllerIT.cancelShipped
CA-3 forbidden without ORDER_WRITE -> OrderControllerIT.cancelForbidden, cancelUnauthenticated
Tests: verify OK, 42 unit + 11 integration, 0 failure (target/surefire-reports, target/failsafe-reports)
Coverage of added lines: 57/64 = 89.06 % (jacoco.xml + jacoco-it.xml, diff main...HEAD) >= 80 %
Sonar: not verified (no access to the server analysis)
Spotless: check OK
Assumptions: refund handled by the payment service (agreed)
```

## Pitfalls

- Never use `-DskipTests`, `-Dspotless.skip`, coverage exclusions, removed assertions or lowered thresholds to pass a gate.
- Never disable security to simplify a test, and never invent a role or scope.
- Never modify a migration already applied; never replace PostgreSQL with H2 in integration tests.
- Do not migrate a component to hexagonal for a small change, and do not add interfaces, modules or adapters "to make it clean".
- If Docker or another prerequisite is missing, give the prerequisite and the command not run; do not turn an integration test into a unit test.

## Resources

- `references/architecture-common.md`: style detection, general rule, reference path, transaction pitfalls; read at step 2.
- `references/architecture-hexagonal.md`: dependencies, naming, transactions by domain annotation, architecture tests; read at step 2 for a hexagonal component.
- `references/architecture-layered.md`: packages, naming, transactions on services; read at step 2 for a layered component.
- `references/rest-errors-security.md`: HTTP exposure, OpenAPI, errors, outbound calls, rights; read when the step touches them.
- `references/data-and-migrations.md`: Flyway compatibility and migration steps; read when the step touches the schema.
- `references/resilience-observability.md`: failures, retries, idempotence, logs, asynchronous flows; read when the step touches them.
- `references/readability.md`: rules for added or changed code; read before writing code.
- `references/tests.md`: unit and integration test conventions; read before writing tests.
- `references/quality-gates.md`: definition of done and review checklist; read at steps 6 and 7.
- `templates/story-plan.md`: plan and test matrix; used at step 4.
- `templates/unit-test-template.java` and `templates/integration-test-template.java`: test skeletons with the Given, When, Then markers; used at step 5.
- `templates/archunit-hexagonal-test.java`: ArchUnit rules for a hexagonal component; proposed only with the user's agreement (see `references/architecture-hexagonal.md`).
- `scripts/test_report.py`: summary of Surefire and Failsafe reports; run at step 6.
- `scripts/added_line_coverage.py`: coverage of the added lines from JaCoCo reports and the diff; run at step 6.
- `tests/test-cases.json`: trigger cases for this skill.
