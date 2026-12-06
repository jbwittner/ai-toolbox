---
name: jbw-infra-estimate-resources
description: Estimates CPU and memory requests, limits and replicas of a Kubernetes workload from its measured usage (peak and quantiles over a representative window, plus headroom), checks OOM kills and restarts, and simulates how many nodes the change saves before proposing it in the GitOps repository. Use when the user asks to size or resize a workload, before editing a resources block in Helm values or manifests, "on peut réduire la RAM de cette app ?", "combien consomme n8n ?", "il a déjà été OOMKilled ?", "combien de nodes on gagne ?", or wants to free nodes in a cluster. Not for a live OOM incident (jbw-infra-apply-incident-response), a pod that does not start (jbw-infra-diagnose-argocd) or CI runner sizing.
metadata:
  author: jbwittner
  version: "0.1.0"
  depends-on: "jbw-infra-check-gitops, jbw-git-apply-conventions"
---

# Kubernetes resources estimate

Turns measured usage into requests, limits and replicas, and checks that the change is worth it. A recommendation is the peak of real usage over a representative window plus headroom: never the average, never a number copied from another app. A requests cut is only worth a change if it frees nodes, because the bill and the capacity are nodes, not requests. All paths cited are relative to the root of this skill.

## When to use

- "On peut réduire la RAM de Paperless ? Elle demande 4Gi."
- "How much does n8n really use, and was it ever OOMKilled?"
- "Le cluster worker a trois nodes à moitié vides, qu'est-ce qu'on peut serrer ?"
- "Size the new app before I write its values."

## When not to use

- A pod OOMKilled right now in production: use `jbw-infra-apply-incident-response`, sizing comes after.
- A pod Pending, in CrashLoopBackOff or ImagePullBackOff: use `jbw-infra-diagnose-argocd`.
- CI runners, batch jobs that run a few minutes, or JVM heap tuning inside the container.

## Expected inputs

- **Workload**: namespace and owner (Deployment, StatefulSet). Ask if missing.
- **Metrics source**: a Prometheus-compatible API (Prometheus, Thanos, VictoriaMetrics, Grafana data source) with cAdvisor and kube-state-metrics series. Without one, say that `kubectl top` gives an instant value only and is not enough to recommend a cut; offer to size only from a load test or after metrics exist.
- **Cluster access**: the kube context, for the live spec and the node snapshot.

## Steps

1. **Find the series and the window.** Check which series exist for the target before any real query (`references/promql.md`): an empty result means a wrong series or data source, not zero usage. The window starts when the workload took its real traffic (after a migration or a ramp-up, find that date first); default 7 days, 14 days for a weekly cycle. Check the oldest data point: retention may be shorter than the window.
2. **Measure** with the queries of `references/promql.md`, always filtered on namespace and container: memory p99 and peak, CPU p95 and peak of the 5 minute rate, current requests and limits, OOM kills and restarts over the window. For workloads that map files in memory (Prometheus, Thanos, databases, search engines), size memory on RSS, not the working set, and say so on the first line: the working set counts page cache that the kernel can reclaim.
3. **Recommend** with the rules of `references/sizing-rules.md`, stating the factors used. Any OOM kill or memory restart in the window blocks a memory cut: report it first. Under 7 days of data, after a recent rollout, or with a known peak outside the window, widen the window or do not recommend.
4. **Simulate the node impact.** Take a snapshot (`kubectl get nodes -o json`, `kubectl get pods -A -o json`), write the changes as JSON keyed by `namespace/owner`, and run `scripts/node_fit.py` (Python 3, standard library). "Model today" must equal "Nodes today" for each group before the saving can be trusted: explain any gap first. Simulate structural changes (replicas, required anti-affinity) alone, then add the requests cuts. A change that saves 0 nodes alone gets no change proposal: report it as "no gain" unless the user wants it anyway (for example to free room for a new app). If the script exits 2, report its message: there is no verdict.
5. **Challenge a production memory cut** before proposing it: give a fresh context (a subagent if the platform offers one, otherwise the user) the changes table, the metric used and the window, not the conclusion, and ask which change may OOM and which load is missing from the window. Sort its points into actionable, trade-off or noise.
6. **Propose the change**, only after the user agrees: edit the `resources` block (and replicas) in the GitOps repository, run `jbw-infra-check-gitops`, and commit following `jbw-git-apply-conventions`, one workload per commit. Offer to re-measure after 7 days of the new values (usage, OOM kills, node count).

## Expected output

```text
Workload apps/paperless, cluster worker, window 2026-11-22 to 2026-12-06 (14 days, since the migration), pod-level, working set.
| Container | Mem p99 | Mem peak | CPU p95 | CPU peak | Req CPU/Mem now | Limit Mem now | Req CPU/Mem after | Limit Mem after |
| paperless | 1.1Gi   | 1.4Gi    | 120m    | 900m     | 500m / 4Gi      | 4Gi           | 150m / 1344Mi     | 1792Mi          |
OOM kills: 0. Restarts: 0.
Nodes (node_fit.py, fill 0.85): group amd64 4 today, model today 4, after 3; this change alone saves 1.
Rejected: apps/homepage memory cut, 0 node saved alone.
```

## Pitfalls

- An unfiltered range query over many days can overload the metrics store: always filter on namespace and container.
- With an HPA on `Utilization`, the target is a percentage of the request: lowering the request scales the workload out. Recompute the target.
- A required hostname anti-affinity sets a floor of one node per replica, whatever the requests: it is often the biggest lever.
- Lower requests do not move running pods: the node count drops only when pods are rescheduled or the autoscaler drains nodes.

## Resources

- `references/promql.md`: series discovery and measurement queries; read at steps 1 and 2.
- `references/sizing-rules.md`: default factors and special cases; read at step 3.
- `scripts/node_fit.py`: node count before and after a change, per node group (`--help` for the input format); run at step 4.
- `tests/test-cases.json`: trigger cases for this skill.
