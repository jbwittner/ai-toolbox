# PromQL for workload sizing

Run every query as an instant query against the Prometheus-compatible API (for example `curl -G <api>/api/v1/query --data-urlencode 'query=...'`, `promtool query instant <api> '...'`, or the Explore view of Grafana). Replace `N` with `namespace="<ns>"` and `X` with `container="<container>"` (and add `cluster="<cluster>"` when the store holds several clusters). Use `[14d]` instead of `[7d]` for a weekly cycle.

## 1. Discover the series

An empty result means a wrong series name, label or data source, never zero usage.

```promql
count by (__name__) ({__name__=~"container_(cpu_usage_seconds_total|memory_working_set_bytes|memory_rss)|kube_pod_container_.*", N})
```

Some stores keep only recording rules (pod-level CPU rate, memory usage) and drop the raw series: if the project documents them, use them and drop the inner `rate()` on a rate rule.

Oldest point of the window (the result is a Unix timestamp):

```promql
min_over_time(timestamp(container_memory_working_set_bytes{N,X})[30d:1h])
```

## 2. Measure

| Signal | Query |
|---|---|
| Memory peak per pod | `max by (pod, container) (max_over_time(container_memory_working_set_bytes{N,X}[7d]))` |
| Memory p99 | `max by (container) (quantile_over_time(0.99, container_memory_working_set_bytes{N,X}[7d]))` |
| Memory RSS peak (memory-mapped workloads) | `max by (container) (max_over_time(container_memory_rss{N,X}[7d]))` |
| CPU p95 of the 5m rate | `max by (container) (quantile_over_time(0.95, rate(container_cpu_usage_seconds_total{N,X}[5m])[7d:5m]))` |
| CPU peak of the 5m rate | `max by (container) (max_over_time(rate(container_cpu_usage_seconds_total{N,X}[5m])[7d:5m]))` |
| Current requests | `max by (container, resource) (kube_pod_container_resource_requests{N,X})` |
| Current limits | `max by (container, resource) (kube_pod_container_resource_limits{N,X})` |
| OOM kills | `max by (pod) (max_over_time(kube_pod_container_status_last_terminated_reason{N,X,reason="OOMKilled"}[7d]))` |
| Restarts | `max by (pod) (increase(kube_pod_container_status_restarts_total{N,X}[7d]))` |
| CPU throttling share | `sum(rate(container_cpu_cfs_throttled_periods_total{N,X}[7d])) / sum(rate(container_cpu_cfs_periods_total{N,X}[7d]))` |

Filter out the empty `container=""` and `container="POD"` series of cAdvisor: they are the pod cgroup and the pause container.

Compare with the live spec: `kubectl -n <ns> get <kind> <name> -o jsonpath='{.spec.template.spec.containers[*].resources}'`.
