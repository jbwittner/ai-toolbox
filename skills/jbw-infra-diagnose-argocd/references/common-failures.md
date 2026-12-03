# Common ArgoCD failures

For each symptom: where to look (read-only), the usual causes, and where the fix goes. The fix almost always belongs in the GitOps repository, not on the cluster.

| Symptom | Where to look | Usual causes | Fix in Git |
|---|---|---|---|
| `ComparisonError`, manifest generation failed | Application conditions; `kubectl kustomize <path>` or `helm template` locally | broken kustomization (missing file, bad patch target), Helm values error, chart version not found | fix the kustomization, values or chart version |
| Sync failed: CRD or kind not found | operation state message | custom resource synced before its CRD or operator | sync wave on the CRD or operator Application, or a retry policy |
| Sync failed: webhook denied or invalid field | operation state message, events | admission webhook not ready yet, field rejected by the API version | sync wave after the webhook, fix the field or API version |
| OutOfSync forever with self-heal | `argocd app diff <app>` | a controller or webhook mutates a field (defaults, injected sidecars, replicas from an autoscaler) | `ignoreDifferences` with a written reason, or set the field to the value the controller writes |
| Resource missing after merge | Application resources, sync options | wrong path, file not listed in the kustomization, namespace not created | add the file to the kustomization, create the namespace |
| `ImagePullBackOff` | `kubectl describe pod`, events | wrong tag, private registry without pull secret, rate limit | fix the tag, add the pull secret or its label |
| `CrashLoopBackOff` | `kubectl logs --previous`, `describe` (exit code, OOMKilled) | missing env or secret key, bad config, OOM, probe too strict | fix the secret mapping, config, resources or probe |
| Pod `Pending` | `describe` (scheduling events), PVC status | no storage class or volume group on the node, node selector or taint, resources too large | fix storage class, selector, tolerations or requests |
| PVC `Pending` | `kubectl describe pvc`, provisioner logs | storage class name, local volume pinned to a node that is down | fix the storage class; for local volumes, check the node |
| ExternalSecret `SecretSyncedError` | `kubectl describe externalsecret`, store status | wrong path or key in the secret store, store auth failing, value not created yet | fix path or key; tell the user to create the value in the store |
| Certificate not ready | `kubectl describe certificate`, challenges, issuer | DNS-01 token or zone, issuer name, rate limit | fix issuer or zone; token problems are manual actions |
| Route or Ingress not working (404, 503, TLS) | route status conditions (accepted, resolved refs), gateway listeners | wrong parent or hostname not allowed by the listener, backend service or port name wrong, relay missing on the other cluster | fix parent, hostname, backend; add the relay entry |
| Database cluster not ready | operator resource status, operator logs | storage, credentials secret, backup object store misconfigured | fix the cluster spec or object store |
| `Progressing` forever | health of each resource | a Deployment that never becomes available, a Job that never completes, a custom health check | follow the resource that is not healthy |
