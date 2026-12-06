# Sizing rules

Default factors: state them in the answer. A team or repository standard overrides them.

| Value | Rule | Why |
|---|---|---|
| Memory request | p99 working set x 1.15, rounded up to 64Mi | covers normal variation without reserving the rare peak |
| Memory limit | max(peak x 1.25, request), never below the window peak | the limit kills the pod: it must hold the worst seen |
| Memory, fixed heap (JVM with `-Xmx`, Go with `GOMEMLIMIT`) | limit equal to the request, both above heap + off-heap peak | the process will grow to its heap setting anyway |
| Memory with a RAM-backed volume (`emptyDir.medium: Memory`) | request and limit at least `sizeLimit` + process RSS peak | a cache not yet full has not shown its size |
| CPU request | p95 of the 5m rate x 1.2, rounded to 50m | CPU is compressible: a short peak only slows the pod |
| CPU limit | follow the repository (unset stays unset); if set, at least 2 x the request | a tight CPU limit throttles latency-sensitive apps |
| Replicas | keep the count unless the availability need changed; at least 2 for a service that must survive a node loss | a cut that removes redundancy is not a sizing change |

Special cases:

| Situation | Rule |
|---|---|
| Any OOM kill or memory restart in the window | no memory cut; report it first and consider a raise |
| CPU throttling share above 10% with a CPU limit | do not lower the CPU limit; consider removing or raising it |
| Under 7 days of data, recent rollout, known peak outside the window (month end, backup, reindex) | widen the window, or say it and do not recommend |
| New workload with no traffic yet | no factor borrowed from another app: size from a load test or the old platform's measured peak, or keep the chart default and resize after 7 days |
| HPA on `Utilization` for the resource | the target is a % of the request: recompute it after the change |
| Required hostname anti-affinity | node count >= replicas whatever the requests; simulate softening it (`"spread": "soft"`) as its own change |
