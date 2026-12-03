# Application checklist

The usual pieces of an application in an ArgoCD GitOps repository. Keep only the pieces the model application or the repository's docs use; ask about each optional piece only if the request leaves it open.

| Piece | Typical files | Question if missing | Default |
|---|---|---|---|
| ArgoCD Application | `<name>.app.yaml` (or an entry picked up by an app-of-apps or ApplicationSet) | none | same project, sync policy and labels as the model |
| Namespace | `namespace.yaml` | namespace name? | the application name |
| Workload | `deployment.yaml` or `statefulset.yaml` | image and pinned tag? port? replicas? | 1 replica, model's probes and resources |
| Service | `service.yaml` | none if a port is given | ClusterIP on the container port |
| Exposure | `httproute.yaml` or `ingress.yaml`, relay or DNS entry for another cluster | hostname, or no exposure? | no exposure |
| Authentication | OIDC client entry, forward auth | protect it with the identity provider? | as the model |
| Secrets | `externalsecret.yaml`, sealed secret, `*.example.*` | which secret names and keys? | none |
| Configuration | ConfigMap, env file, values file | non-secret settings? | none |
| Database | database operator resource (for example a CloudNativePG `Cluster`), credentials secret | database? size? | none |
| Volume | PVC or volume claim template | persistent data? size? | none |
| Backups | object store, scheduled backup, volume backup schedule | backups? retention? | same as the model if it has a database or volume |
| Monitoring | ServiceMonitor, PodMonitor, dashboard | metrics endpoint? | as the model |
| Image pull | pull secret label or reference | private registry? | as the model |
| Inventory and docs | README row, `doc/<name>.md`, docs index link | none | always, if the repository has them |

Manual actions to list in the report when they apply: values to create in the secret store, DNS records, cloud buckets or identity federation managed in another repository, first login or admin setup.
