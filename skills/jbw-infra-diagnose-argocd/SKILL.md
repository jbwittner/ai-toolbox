---
name: jbw-infra-diagnose-argocd
description: Diagnoses why an ArgoCD application is out of sync, degraded, failing to sync or why its pods do not start, using read-only kubectl and argocd commands, traces the cause to the manifest in the GitOps repository, and proposes a fix in Git without applying it. Use when the user reports an ArgoCD app OutOfSync, Degraded, Progressing forever or with a sync error, a pod in CrashLoopBackOff, ImagePullBackOff or Pending, an ExternalSecret, certificate or route not ready, or a service unreachable after a GitOps change. Not for a pre-merge check (jbw-infra-check-gitops), creating an application (jbw-infra-generate-app), or node and cluster bootstrap failures.
metadata:
  author: jbwittner
  version: "0.1.1"
  depends-on: "jbw-infra-check-gitops, jbw-git-apply-conventions"
---

# ArgoCD diagnosis

Finds the cause of a failing ArgoCD application with read-only commands, links it to the manifest in the GitOps repository, and proposes a fix in Git. It never changes the cluster on its own: with self-heal on, manual changes are reverted anyway, so the fix belongs in Git. All paths cited are relative to the root of this skill.

## When to use

- "ArgoCD shows filon OutOfSync and I don't know why."
- "n8n is Degraded since this morning, the pod restarts in a loop."
- "The new app is stuck in Progressing, the ExternalSecret says SecretSyncedError."
- "The sync fails with 'one or more objects failed to apply'."
- "Since my last merge, the hostname returns 404."

## When not to use

- Checking a change before merge: use `jbw-infra-check-gitops`.
- Creating a new application: use `jbw-infra-generate-app`.
- Cluster installation or bootstrap, node or network failures outside ArgoCD applications, or clusters managed by another GitOps tool (Flux).

## Expected inputs

- **Application** name; if missing, list applications that are not Synced and Healthy and ask which one.
- **Clusters**: the kube contexts available (`kubectl config get-contexts`). ArgoCD may run on one cluster and deploy to another: read the Application on the ArgoCD cluster, and its workloads on the destination cluster. If the right context is not clear, ask.
- **GitOps repository**: the working copy; default: the current one.

## Steps

1. **Read the application state** on the ArgoCD cluster: `kubectl -n <argocd-namespace> get application <app> -o yaml` (sync status, health, conditions, operation state message, resources with their status), or `argocd app get <app>` if the CLI is already logged in.
2. **Drill down by symptom** with `references/common-failures.md`: for each resource that is not Synced or Healthy, on the destination cluster, read `kubectl describe`, `kubectl get events -n <namespace> --sort-by=.lastTimestamp`, pod logs (`kubectl logs <pod> -c <container> --previous` for a restart loop), and the status conditions of related resources (ExternalSecret, Certificate, HTTPRoute or Ingress, PVC, database cluster).
3. **Trace it to the repository**: find the manifest of the failing resource (search the application's source path for its kind and name), compare it with what the cluster reports, and read the recent changes to it (`git log -n 5 -p -- <path>`).
4. **Conclude** with the cause, the evidence (short quotes of command output, never secret values), a confidence level, and the fix as a diff of the repository files. If the evidence is not enough, say what is missing and which read-only command would settle it.
5. **Apply only on request**: edit the repository files the user agreed to, run the `jbw-infra-check-gitops` check if available, and commit only if asked, following the `jbw-git-apply-conventions` skill (no push unless asked).

## Allowed and forbidden commands

- Allowed without asking: `get`, `describe`, `logs`, `events`, `kubectl kustomize`, `argocd app get`, `argocd app diff`, `argocd app manifests`, `git log`, `git diff`.
- Ask first, one command at a time, saying what it changes: `argocd app sync`, `argocd app terminate-op`, `kubectl delete pod`, `kubectl rollout restart`, `kubectl annotate` (for example a force-sync annotation).
- Never: `kubectl apply`, `kubectl edit`, `kubectl patch` or deleting a resource managed by ArgoCD (self-heal reverts it and it hides the cause), and never printing secret values.

## Expected output

```text
App: invoices (ArgoCD on cluster infra, workloads on cluster worker)
State: OutOfSync, Degraded; pod invoices-7d9 CrashLoopBackOff
Cause (high confidence): the container reads DATABASE_URL from secret invoices-db-app, key "uri", but the ExternalSecret maps it to "url"
Evidence: logs "missing env DATABASE_URL"; ExternalSecret invoices-db target keys: url
Fix: clusters/worker/invoices/manifests/externalsecret.yaml, rename key url -> uri (diff below)
Not applied. ArgoCD will sync after the merge.
```

## Pitfalls

- Never print secret values: to list the keys of a Secret, use a template that prints keys only (`kubectl get secret <name> -o go-template='{{range $k, $v := .data}}{{$k}} {{end}}'`); quote logs with care, as they may contain credentials.
- OutOfSync with self-heal looping is often a field changed by a controller or webhook, not a bad manifest: check `argocd app diff` before blaming the repository.
- A resource "missing" in ArgoCD may be pruned on purpose or excluded: read the Application's sync options before proposing to recreate it.

## Resources

- `references/common-failures.md`: symptom, where to look, usual causes and fix in Git; read at step 2.
- `tests/test-cases.json`: trigger cases for this skill.
