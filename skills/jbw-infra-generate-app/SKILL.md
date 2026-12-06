---
name: jbw-infra-generate-app
description: "Generates a new application in an ArgoCD GitOps repository by following the pattern of the closest existing application: ArgoCD Application, namespace, workload, service, route, secrets through the repository's mechanism, optional database, volumes and backups, monitoring, inventory and docs, then checks the result. Use when the user asks to add, deploy or onboard a new application or service in their GitOps repository, for example: deploy this image on the worker cluster, or add a Postgres-backed app. Not for checking an existing change (jbw-infra-check-gitops), a live failure (jbw-infra-diagnose-argocd), or cluster bootstrap."
metadata:
  author: jbwittner
  version: "0.1.1"
  depends-on: "jbw-infra-check-gitops, jbw-git-apply-conventions"
---

# New GitOps application

Adds a new application to an ArgoCD GitOps repository by copying the structure of the closest existing application, so the new one looks like it was always there. It writes files only; it never applies anything to a cluster. All paths cited are relative to the root of this skill.

## When to use

- "Deploy Uptime Kuma on the worker cluster, behind the gateway."
- "Add a new app `invoices` with its own Postgres database and nightly backups."
- "Onboard this image `ghcr.io/me/tool:1.4.2` in the GitOps repo, no exposure, one secret."

## When not to use

- Checking an existing change: use `jbw-infra-check-gitops`.
- Fixing a live failure on the cluster: use `jbw-infra-diagnose-argocd`.
- Installing a cluster, a CNI or the GitOps tool itself (bootstrap), or writing infrastructure code outside the GitOps repository (Terraform, cloud buckets).

## Expected inputs

Ask only for what is missing, in **one** question, with defaults taken from the model application (see `references/app-checklist.md`):

- name, target cluster or environment, namespace;
- image with a pinned tag or digest (never `latest`), container port, replicas;
- exposure: hostname or none, authentication in front if the repository uses it;
- secrets: names and keys only, never values;
- database, persistent volume, backups, monitoring: yes or no, with sizes.

## Steps

1. **Read the repository's conventions**: `README.md`, `AGENTS.md` or `CLAUDE.md`, the docs index and the pages about adding or exposing an application, and the docs language. Note the rules with their source.
2. **Pick the model application**: the existing application closest to the request (same cluster, same features: database, route, volume). List its files and what each one does. If none is close enough, say so and pick the simplest one.
3. **Propose the plan and wait for a go**: the inputs (asked and defaulted), the tree of files to create, and the files to modify (inventory, relays on other clusters, docs, backup schedules). Nothing is written before the user agrees.
4. **Generate the files** by copying the model's structure and style (comments, language, file names, labels, sync waves), replacing the names and values:
   - secrets: only the repository's secret objects (for example `ExternalSecret`, sealed secret template, example file) with key names; never write or invent a value;
   - image, chart and operator versions pinned like the model, in a form the update tool can track;
   - nothing copied from the model that does not apply (its own hostnames, database names, bucket paths, backup schedules).
5. **Update the cross-cutting files** the repository requires: inventory table in the README, doc page and docs index, route or relay entries on other clusters, backup schedules, monitoring objects.
6. **Check the result**: follow the `jbw-infra-check-gitops` skill on the change (its script and the convention review) and fix what it reports. Render with `kubectl kustomize` or `helm template` only if the tool is already installed.
7. **Report** (format below), including every manual action left to the user.
8. **Commit only if the user asks**, following the `jbw-git-apply-conventions` skill. Never push unless asked.

## Expected output

```text
Model: clusters/worker/filon (database, route, backups)
Created (9 files): clusters/worker/invoices/invoices.app.yaml, manifests/{namespace,deployment,service,httproute,externalsecret,database,objectstore,kustomization}.yaml
Changed: README.md (inventory row), clusters/infra/external-services/manifests/invoices.yaml (relay), doc/invoices.md
Check: check_gitops.py 0 error, conventions OK, kustomize render OK
Left to you: create secret invoices/app (keys: api-key) in the secret store; create the backup bucket folder (Terraform repo); nothing applied, ArgoCD will sync after merge
```

## Pitfalls

- Never apply, sync or delete anything on a cluster: ArgoCD deploys after the merge.
- Never write secret values, even sample ones that look real; list the keys the user must create.
- Copying the model blindly brings its hostnames, buckets and schedules along: search the new files for the model's name before reporting.
- Infrastructure outside the repository (DNS records, cloud buckets, identity federation) is listed as a manual action, not invented.

## Resources

- `references/app-checklist.md`: the usual pieces of an application and the question to ask for each; read at steps 2 and 3.
- `tests/test-cases.json`: trigger cases for this skill.
