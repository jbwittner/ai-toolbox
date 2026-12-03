# Convention checks

Check only the rules the repository documents (README, `AGENTS.md`, `CLAUDE.md`, docs), plus patterns shared by all similar applications, reported as "observed". For each item, say what the repository expects, where it says so, and what the change does.

## Naming and layout

- Folder of the application: where applications live per cluster or environment, and how base and overlays are split.
- ArgoCD Application name (for example `<component>-<cluster>`), its namespace, its project and its destination (cluster name, namespace).
- File names (`*.app.yaml`, `manifests/`, `values.yaml`) and labels or annotations every Application carries.

## Sync behavior

- Sync policy (automated, prune, self-heal, retry) matching the other Applications.
- Sync waves or hooks when the change creates a CRD and its custom resources, or a secret store and its secrets.
- `ignoreDifferences` only with a reason written next to it.

## Secrets

- The secret mechanism the repository uses (External Secrets, Sealed Secrets, SOPS): new secrets use it, with the store and path conventions of the other applications.
- Example files (`*.example.*`) next to sealed files, if the repository keeps them.
- No credential in values files, ConfigMaps, comments or environment variables.

## Exposure

- Route or ingress object, parent gateway or ingress class, hostname pattern, TLS.
- Extra entries the repository needs when a service runs on another cluster (relay, DNS rewrite, external service).
- Authentication in front of the service if the repository requires it (OIDC client, forward auth).

## Data and storage

- Storage class, volume size and access mode like similar applications.
- Database operator conventions (cluster name, bootstrap, credentials secret) and backups (object store, schedule, retention).
- Backup schedules for volumes if the repository backs them up.

## Observability and updates

- Monitoring objects (ServiceMonitor, PodMonitor, dashboards, alerts) if similar applications have them.
- Versions and image tags in a form the update tool (Renovate, image updater) can track.

## Inventory and docs

- Inventory table in the README (one row per component, cluster columns, access links).
- A doc page per application if the repository has them, and links to it from the docs index.
- Decision records if the change departs from a documented decision.
