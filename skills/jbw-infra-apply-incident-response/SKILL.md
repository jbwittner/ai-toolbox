---
name: jbw-infra-apply-incident-response
description: Runs a production incident with a fixed loop (impact first, one evidence-backed hypothesis at a time, mitigation before root cause, evidence saved before any destructive action, stability declared on metrics) and writes the postmortem that follows. Use when a production service is down, degraded or erroring, an alert fires on a live service, a recent deploy or merge looks like the trigger, "c'est down en prod", "le site renvoie des 502 depuis le déploiement", or when the user asks for the postmortem of an incident. Not for one ArgoCD app out of sync with no user impact (jbw-infra-diagnose-argocd), a local bug with no production impact, or a planned change.
metadata:
  author: jbwittner
  version: "0.1.0"
  depends-on: "jbw-infra-diagnose-argocd, jbw-git-apply-conventions"
---

# Incident response

Guides a live production incident from the first alert to the postmortem. Stop the bleeding first, find the root cause second: users care about the service coming back, not about the explanation. All paths cited are relative to the root of this skill.

## When to use

- "C'est down en prod, le site ne répond plus."
- "Error rate jumped to 20% right after the 14:05 deploy."
- "The alert on the API latency fires since 10 minutes."
- "Write the postmortem of yesterday's outage."

## When not to use

- One ArgoCD application OutOfSync or Degraded with no user impact: use `jbw-infra-diagnose-argocd`.
- A bug seen locally or in a test environment, with no production impact: debug it as a normal task.
- A planned change or maintenance: follow the normal review flow.

## Expected inputs

- **Symptom**: what is seen (alert, error, user report) and since when. Ask if missing.
- **Access**: the kube contexts, dashboards and logs available. Read-only commands need no approval; every change does.

## Steps

1. **First response, in one message**: the symptom, the impact (who and what is affected, since when, severity), and the changes inside the incident window (deploys, merges, configuration or certificate changes, node events). Start the timeline now: one timestamped line per observation and action, because the timeline is the backbone of the postmortem.
2. **Investigate one hypothesis at a time**, each backed by evidence (a metric, a log line, an event), with read-only commands. When the failing part is an ArgoCD application, follow `jbw-infra-diagnose-argocd` for the drill-down. State which evidence would disprove the current hypothesis before looking for more support.
3. **Propose mitigations and wait for approval**: give the options with their impact and how to undo each, then run only the one the user picks.
   - A deploy or merge inside the incident window: propose the revert by default, before a forward fix, unless it migrated data (a revert would not undo the migration). The revert is a Git change, made with `jbw-git-apply-conventions`.
   - Before an action that destroys state (pod restart or delete, rollback, node drain), save the evidence first: previous container logs, `describe` output, events, and a link to the metrics over the incident window.
   - Before an action that touches more than one cluster or is not trivially reversible, have it reviewed by a fresh context (a subagent if the platform offers one, otherwise a teammate through the user): give it the command and the expected impact, not the hypothesis, and ask what it breaks and how to undo it. One round only; skip it for a single pod restart or a feature flag.
4. **Declare stable on metrics**: the symptom metric is back at its pre-incident level for 15 minutes, and every action of the timeline is timestamped. A green dashboard alone is not enough, because the alert may lag or the dashboard may not show the failing path.
5. **Write the postmortem** from `templates/postmortem.md` once stable, or when the user asks: blameless, facts from the timeline, root cause with its evidence, and prevention items with an owner. The last section is always the prevention items.

## Expected output

During the incident, short messages with exact commands:

```text
14:12 Impact: checkout API returns 502 for about 30% of requests since 14:06 (all users). Severity: high.
14:12 Change in window: deploy of checkout v2.4.1 at 14:05 (merge a1b2c3d).
14:14 Hypothesis: v2.4.1 fails its readiness probe on 2 of 3 pods. Evidence: events "Readiness probe failed: 503".
14:15 Proposal: revert a1b2c3d (undo: re-merge). Evidence saved: logs --previous, describe, Grafana link 13:50-14:15.
```

After the incident: the postmortem file, then one line with its path.

## Allowed and forbidden actions

- Allowed without asking: read-only commands (`get`, `describe`, `logs`, `events`, metric and log queries, `git log`).
- Ask first, one action at a time, saying what it changes and how to undo it: restart, delete, scale, rollback, revert, sync, drain, feature flag.
- Never: print secret values, change a resource managed by GitOps directly on the cluster (self-heal reverts it and hides the cause), or declare stable without the metric check.

## Pitfalls

- Root cause hunting while users are still impacted: mitigate first.
- Several changes at once: each action must be traceable to its effect in the timeline.
- A restart that "fixes" the issue also deletes its evidence: save it first.

## Resources

- `templates/postmortem.md`: postmortem structure, ending with prevention items; read at step 5.
- `tests/test-cases.json`: trigger cases for this skill.
