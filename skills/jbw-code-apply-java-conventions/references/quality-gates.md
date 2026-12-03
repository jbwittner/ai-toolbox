# Quality gates and review

A gate that cannot be run is reported as **not verified**, never as passed.

## Tests

- Run the integration tests through the `verify` lifecycle (for example `mvn verify`, or the Gradle task that runs them).
- Read the XML reports with `scripts/test_report.py` (Surefire and Failsafe report folders).
- Zero test selected counts as a failure.
- A failure that existed before the change is documented separately, with proof: run the failing test alone on the base revision in a temporary worktree (`git worktree add <tmp> <base>`), then remove it (`git worktree remove <tmp>`).
- Never use `-DskipTests` or `-Dspotless.skip`.

## Coverage of added lines

- At least 80 percent of the executable lines added by the change (new and existing files), not of the whole project.
- Computation: covered added executable lines divided by added executable lines, unit and integration reports combined, no average of percentages.
- No favorable rounding: 79.9 percent fails.
- Give the numerator, the denominator, the report sources and the diff reference: `scripts/added_line_coverage.py --base <revision> --reports <jacoco.xml>...` prints them.
- No executable line added: "not applicable".
- Check that integration tests are measured (`prepare-agent-integration` and `report-integration`, or a merged report). If they are not, report the coverage as unit-only and say so; do not add the plugin without the user's agreement.
- With Lombok, coverage needs `lombok.addLombokGeneratedAnnotation = true`; otherwise say generated lines may skew the result.
- The script also prints the branch coverage of the added lines; report it. It blocks only if the user asks for a branch threshold (`--branch-threshold`).
- Never exclude code, remove assertions or lower thresholds.

## Sonar

- Zero new issue on the added code, all severities, including security hotspots to review.
- Never work around it with suppressions or exclusions. A suspected false positive is reported to the user with the rule key and the reason; it is suppressed (`// NOSONAR` with the reason, or a Sonar resolution) only with the user's explicit agreement.
- Without access to the server analysis: "Sonar not verified".

## Spotless (if configured)

- `spotless:apply` before each commit, `spotless:check` before the final verification.
- Files reformatted outside the change go into a dedicated commit or are restored.
- If the plugin is missing, do not add it without the user's agreement.

## Review checklist

- Model: invariants, nullability, time zones, rounding.
- Business: rules in the right place, no duplication in adapters.
- Persistence: transactions, constraints, pagination, indexes, no N+1 queries.
- Operations: logs without secrets, metrics, behavior when a dependency is down.
- Also: event schema compatibility, volumes, data protection, delivery order between teams.

A topic without impact gets a one-sentence reason; never add code just to tick it.
