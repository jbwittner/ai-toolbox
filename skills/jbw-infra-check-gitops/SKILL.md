---
name: jbw-infra-check-gitops
description: Checks a change in an ArgoCD GitOps repository (Kustomize, Helm, plain manifests) before it is merged, with a script for universal rules (plain secrets, missing paths, unpinned images and charts, broken kustomizations) and a review against the repository's own documented conventions. Use when the user asks to check, validate or review a GitOps change, a new application or a manifest before a commit, merge or pull request, or asks whether the GitOps repository is consistent. Not for creating an application (jbw-infra-generate-app) or a live failure on the cluster (jbw-infra-diagnose-argocd).
metadata:
  author: jbwittner
  version: "0.1.1"
---

# GitOps change check

Reviews a change in an ArgoCD GitOps repository before it reaches the clusters: universal rules checked by a script, then the conventions the repository documents for itself. It reports; it changes nothing unless the user asks. All paths cited are relative to the root of this skill.

## When to use

- "Check my GitOps change before I merge it."
- "I added the n8n app, is everything consistent?"
- "Review this branch of the homelab repo against our conventions."
- "Is there any plain secret or broken path in the repo?"

## When not to use

- Creating a new application: use `jbw-infra-generate-app` (it calls this check at the end).
- A live problem on the cluster (out of sync, crashing pod): use `jbw-infra-diagnose-argocd`.
- Reviewing application source code, or applying anything to a cluster.

## Expected inputs

- **Repository**: the GitOps working copy; default: the current one.
- **Range**: the change to check. Default: from the merge base with the default branch (`git merge-base HEAD <default-branch>`) to the working tree, including untracked files. "Check the whole repo" means every tracked YAML file.
- **Excluded folders**: archives or vendored code, from the repository's docs or obvious names (`archive/`, `vendor/`); confirm them in the report.

## Steps

1. **Read the repository's conventions.** Read its `README.md`, `AGENTS.md` or `CLAUDE.md`, the docs index and the pages about adding or exposing an application. List each explicit rule with its source (file and section). Then look at two or three existing applications of the same kind and note the patterns they all share: these are **observed patterns**, weaker than written rules.
2. **Run the script**: `scripts/check_gitops.py` with Python 3 (`python3`, or `python` / `py` on Windows), `--repo <repository>`, `--since <revision>` for a range, and `--exclude <prefixes>`. It checks plain secrets, ArgoCD paths, kustomization entries, unpinned images and charts, and tabs.
3. **Review against the conventions** with `references/convention-checks.md`: only the rules found at step 1, each finding tied to its rule and source.
4. **Render if a tool is already installed** (never install one): `kubectl kustomize <folder>` for each changed kustomization, `helm template` for a changed chart with local values. These commands read files only; never use a command that contacts a cluster (`apply`, `diff` against a server, `argocd app ...`).
5. **Report** (format below). Do not change files. If the user asks for fixes, make them, then run steps 2 to 4 again.

## Expected output

```text
Range: main...HEAD + working tree (6 YAML files), excluded: archive/
Errors
- clusters/b/filon/manifests/secret.yaml:1 plain Secret (rule: secrets go through ESO, doc/secrets.md)
Warnings
- clusters/b/filon/manifests/deployment.yaml:19 image without pinned tag (script)
Convention gaps
- README inventory has no row for filon (README.md, "Deployed")
- no external-services relay on the infra cluster for a worker-cluster hostname (doc/exposure.md)
Observed patterns not followed (lower confidence)
- other apps declare a ServiceMonitor; filon does not
Not checked: Helm render (helm not installed)
```

## Pitfalls

- Never print secret values: for a plain Secret, name the file, the Secret and its keys only.
- A rule the repository does not document is an observed pattern, not an error: label it as such.
- A plain Secret that is safe on purpose (for example an ArgoCD cluster entry with no credential) is allowed with the comment `check-gitops: allow-plain-secret` in its document; suggest it only if the content is really not sensitive, and let the user decide.

## Resources

- `scripts/check_gitops.py`: universal checks on YAML manifests (Python standard library, read-only, `--help` for the rules); run at step 2.
- `references/convention-checks.md`: what to look for in the repository's own conventions; read at step 3.
- `tests/test-cases.json`: trigger cases for this skill.
