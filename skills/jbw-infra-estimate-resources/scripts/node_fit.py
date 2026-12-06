#!/usr/bin/env python3
"""Estimate how many nodes a Kubernetes cluster needs before and after a resources change.

Usage:
  python3 node_fit.py --nodes nodes.json --pods pods.json [--changes changes.json]
                      [--fill 0.85] [--group-labels label1,label2]

Inputs:
  nodes.json : output of `kubectl get nodes -o json`
  pods.json  : output of `kubectl get pods -A -o json`
  changes.json (optional), keyed by "<namespace>/<owner>" (Deployment, StatefulSet, ...):
    {"apps/api": {"cpu": "250m", "memory": "512Mi", "replicas": 3, "spread": "soft"}}
    Every key is optional. "cpu" and "memory" are the new requests of one pod (sum of
    its containers). "spread": "soft" drops a required hostname anti-affinity.

Model:
  - A node group is the set of schedulable nodes that share the values of --group-labels
    (default: kubernetes.io/arch) and the same NoSchedule/NoExecute taints. A pod stays
    in the group of the node it runs on today: this is how nodeSelector, affinity,
    tolerations and architecture are honored without parsing them.
  - Room per node: the median allocatable of the group, minus the DaemonSet requests of
    one node, times --fill (real schedulers never pack perfectly).
  - Pods are packed first-fit decreasing; a required hostname anti-affinity puts at
    most one pod of that workload on a node.
  - "Model today" must match "Nodes today" before the "After" column can be trusted.

Output: one table per node group, then the nodes saved by each change alone.

Exit codes: 0 estimate printed, 2 no verdict (bad or incomplete input: unreadable file,
no schedulable node, a change whose workload is not found, a pod that fits no node).
Standard library only. Reads files, changes nothing, contacts nothing.
"""
import argparse
import json
import re
import statistics
import sys
from collections import defaultdict

HASH_SUFFIX = re.compile(r"-[a-z0-9]{5,10}$")
UNITS = (("Ki", 2**10), ("Mi", 2**20), ("Gi", 2**30), ("Ti", 2**40),
         ("k", 1e3), ("M", 1e6), ("G", 1e9), ("T", 1e12))


class NoVerdict(Exception):
    """Input that does not allow an estimate."""


def cpu(value):
    """Kubernetes CPU quantity to cores."""
    if value in (None, ""):
        return 0.0
    text = str(value)
    if text.endswith("m"):
        return float(text[:-1]) / 1000
    return float(text)


def memory(value):
    """Kubernetes memory quantity to GiB."""
    if value in (None, ""):
        return 0.0
    text = str(value)
    for unit, factor in UNITS:
        if text.endswith(unit):
            return float(text[: -len(unit)]) * factor / 2**30
    return float(text) / 2**30


def pod_requests(spec):
    """Effective requests of a pod: sum of containers, or the largest init container."""
    total_cpu = total_mem = 0.0
    for container in spec.get("containers", []):
        requests = container.get("resources", {}).get("requests", {})
        total_cpu += cpu(requests.get("cpu"))
        total_mem += memory(requests.get("memory"))
    for container in spec.get("initContainers", []):
        requests = container.get("resources", {}).get("requests", {})
        total_cpu = max(total_cpu, cpu(requests.get("cpu")))
        total_mem = max(total_mem, memory(requests.get("memory")))
    return total_cpu, total_mem


def owner_of(pod):
    """Return (kind, name) of the workload that owns the pod."""
    refs = pod["metadata"].get("ownerReferences") or []
    if not refs:
        return "Pod", pod["metadata"]["name"]
    kind, name = refs[0]["kind"], refs[0]["name"]
    if kind == "ReplicaSet":
        template_hash = pod["metadata"].get("labels", {}).get("pod-template-hash")
        if template_hash and name.endswith("-" + template_hash):
            return "Deployment", name[: -len(template_hash) - 1]
        return "Deployment", HASH_SUFFIX.sub("", name)
    if kind == "Job":
        return "Job", name
    return kind, name


def hard_hostname_spread(spec):
    """True if the pod has a required anti-affinity on the hostname topology."""
    terms = (spec.get("affinity", {}).get("podAntiAffinity", {})
             .get("requiredDuringSchedulingIgnoredDuringExecution", []))
    return any(term.get("topologyKey") == "kubernetes.io/hostname" for term in terms)


def group_key(node, labels):
    """Group of a node: chosen label values plus scheduling taints."""
    node_labels = node["metadata"].get("labels", {})
    values = [f"{label}={node_labels.get(label, '-')}" for label in labels]
    taints = sorted(
        f"{t['key']}={t.get('value', '')}:{t['effect']}"
        for t in node["spec"].get("taints", [])
        if t.get("effect") in ("NoSchedule", "NoExecute")
    )
    return ", ".join(values + (taints or ["no taint"]))


def pack(items, room_cpu, room_mem):
    """First-fit decreasing. items: list of (cpu, mem, workload, one_per_node).

    Returns the node count, or raises NoVerdict if an item fits no empty node.
    """
    order = sorted(items, key=lambda i: max(i[0] / room_cpu, i[1] / room_mem), reverse=True)
    nodes = []  # each: [cpu_left, mem_left, set of one-per-node workloads]
    for pod_cpu, pod_mem, workload, one_per_node in order:
        if pod_cpu > room_cpu or pod_mem > room_mem:
            raise NoVerdict(f"a pod of {workload} ({pod_cpu:.2f} CPU, {pod_mem:.2f} GiB) "
                            "is larger than the room of one node: lower --fill or check the change")
        for node in nodes:
            if node[0] >= pod_cpu and node[1] >= pod_mem and not (one_per_node and workload in node[2]):
                break
        else:
            node = [room_cpu, room_mem, set()]
            nodes.append(node)
        node[0] -= pod_cpu
        node[1] -= pod_mem
        if one_per_node:
            node[2].add(workload)
    return len(nodes)


def load_json(path):
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, json.JSONDecodeError) as error:
        raise NoVerdict(f"cannot read {path}: {error}") from error


def build(nodes_doc, pods_doc, labels):
    """Return groups: key -> {nodes, room, workloads}, and the unscheduled pod count."""
    nodes = {}
    for node in nodes_doc.get("items", []):
        if node["spec"].get("unschedulable"):
            continue
        nodes[node["metadata"]["name"]] = node
    if not nodes:
        raise NoVerdict("no schedulable node in the nodes file")

    groups = defaultdict(lambda: {"nodes": [], "daemon": defaultdict(lambda: [0.0, 0.0]), "workloads": {}})
    node_group = {}
    for name, node in nodes.items():
        key = group_key(node, labels)
        node_group[name] = key
        groups[key]["nodes"].append(node)

    unscheduled = 0
    for pod in pods_doc.get("items", []):
        phase = pod.get("status", {}).get("phase")
        if phase in ("Succeeded", "Failed"):
            continue
        spec = pod["spec"]
        node_name = spec.get("nodeName")
        if node_name not in node_group:
            unscheduled += 1
            continue
        group = groups[node_group[node_name]]
        kind, owner = owner_of(pod)
        pod_cpu, pod_mem = pod_requests(spec)
        if kind == "DaemonSet":
            per_node = group["daemon"][node_name]
            per_node[0] += pod_cpu
            per_node[1] += pod_mem
            continue
        key = f"{pod['metadata']['namespace']}/{owner}"
        workload = group["workloads"].setdefault(
            key, {"kind": kind, "pods": [], "one_per_node": False})
        workload["pods"].append((pod_cpu, pod_mem))
        workload["one_per_node"] = workload["one_per_node"] or hard_hostname_spread(spec)

    for group in groups.values():
        alloc_cpu = statistics.median(cpu(n["status"]["allocatable"]["cpu"]) for n in group["nodes"])
        alloc_mem = statistics.median(memory(n["status"]["allocatable"]["memory"]) for n in group["nodes"])
        daemon_cpu = max((v[0] for v in group["daemon"].values()), default=0.0)
        daemon_mem = max((v[1] for v in group["daemon"].values()), default=0.0)
        group["alloc"] = (alloc_cpu, alloc_mem)
        group["daemon_per_node"] = (daemon_cpu, daemon_mem)
    return groups, unscheduled


def items_for(group, changes):
    """Pods to pack in a group after applying changes."""
    items = []
    for key, workload in group["workloads"].items():
        change = changes.get(key, {})
        pods = workload["pods"]
        count = int(change.get("replicas", len(pods)))
        one_per_node = workload["one_per_node"] and change.get("spread") != "soft"
        for index in range(count):
            base_cpu, base_mem = pods[index % len(pods)]
            pod_cpu = cpu(change["cpu"]) if "cpu" in change else base_cpu
            pod_mem = memory(change["memory"]) if "memory" in change else base_mem
            items.append((pod_cpu, pod_mem, key, one_per_node))
    return items


def totals(items):
    return sum(i[0] for i in items), sum(i[1] for i in items)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--nodes", required=True, help="kubectl get nodes -o json")
    parser.add_argument("--pods", required=True, help="kubectl get pods -A -o json")
    parser.add_argument("--changes", help="JSON of changes keyed by namespace/owner")
    parser.add_argument("--fill", type=float, default=0.85,
                        help="share of a node's room that packing may use (default 0.85)")
    parser.add_argument("--group-labels", default="kubernetes.io/arch",
                        help="comma-separated node labels that split node groups")
    args = parser.parse_args(argv)

    try:
        if not 0.1 <= args.fill <= 1.0:
            raise NoVerdict("--fill must be between 0.1 and 1.0")
        labels = [label for label in args.group_labels.split(",") if label]
        groups, unscheduled = build(load_json(args.nodes), load_json(args.pods), labels)
        changes = load_json(args.changes) if args.changes else {}
        known = {key for group in groups.values() for key in group["workloads"]}
        missing = sorted(set(changes) - known)
        if missing:
            raise NoVerdict(f"workload(s) not found in the pods file: {', '.join(missing)} "
                            "(key format: namespace/owner name)")

        print(f"Fill: {args.fill:.2f}. Group labels: {', '.join(labels) or 'none'}.")
        if unscheduled:
            print(f"WARNING: {unscheduled} pod(s) not on a schedulable node (Pending or cordoned "
                  "node): they are left out, so the model may be low.")
        saved_alone = defaultdict(int)
        total_today = total_after = 0
        for key in sorted(groups):
            group = groups[key]
            alloc_cpu, alloc_mem = group["alloc"]
            daemon_cpu, daemon_mem = group["daemon_per_node"]
            room_cpu = (alloc_cpu - daemon_cpu) * args.fill
            room_mem = (alloc_mem - daemon_mem) * args.fill
            if room_cpu <= 0 or room_mem <= 0:
                raise NoVerdict(f"group [{key}]: DaemonSets use the whole node")
            today_items = items_for(group, {})
            after_items = items_for(group, changes)
            model_today = pack(today_items, room_cpu, room_mem)
            model_after = pack(after_items, room_cpu, room_mem)
            for change_key in changes:
                if change_key in group["workloads"]:
                    alone = pack(items_for(group, {change_key: changes[change_key]}), room_cpu, room_mem)
                    saved_alone[change_key] += model_today - alone
            nodes_today = len(group["nodes"])
            total_today += nodes_today
            total_after += nodes_today - (model_today - model_after)
            req_today, req_after = totals(today_items), totals(after_items)
            print(f"\nGroup [{key}]")
            print(f"  Nodes today: {nodes_today} (allocatable per node: {alloc_cpu:.2f} CPU, "
                  f"{alloc_mem:.1f} GiB; DaemonSets: {daemon_cpu:.2f} CPU, {daemon_mem:.1f} GiB)")
            print(f"  Requests today: {req_today[0]:.2f} CPU, {req_today[1]:.1f} GiB; "
                  f"after: {req_after[0]:.2f} CPU, {req_after[1]:.1f} GiB")
            print(f"  Model today: {model_today} node(s); model after: {model_after} node(s); "
                  f"saved: {model_today - model_after}")
            if model_today != nodes_today:
                print(f"  CALIBRATION: the model says {model_today} but the group has {nodes_today}: "
                      "explain the gap (spread rules, other constraints, autoscaler lag, --fill) "
                      "before trusting the saving.")
        if changes:
            print("\nNodes saved by each change alone:")
            for change_key in sorted(changes):
                print(f"  {change_key}: {saved_alone[change_key]}")
        print(f"\nTotal: {total_today} node(s) today, about {total_after} after.")
        return 0
    except NoVerdict as error:
        print(f"No verdict: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
