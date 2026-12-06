# ai-toolbox

Marketplace with a single plugin, **`ai-toolbox`**: a toolbox of AI *skills* written in English, in the portable `SKILL.md` format ([agentskills.io spec](https://agentskills.io/specification)).

Supported platforms:

- **Claude Code** (plugins and marketplaces);
- **GitHub Copilot** (Copilot CLI, VS Code);
- **Hermes Agent** (agentskills.io skills).

> This repository is not an application: no build, no dependencies, no global test runner. Repository rules are in [AGENTS.md](AGENTS.md).

## Overview

Who writes the skills, where they live, and which platforms load them.

![ai-toolbox plugin: context view](docs/diagrams/context.svg)

## Installation

### Claude Code

```text
/plugin marketplace add jbwittner/ai-toolbox
/plugin install ai-toolbox@ai-toolbox
```

Skills are then available under the plugin namespace (e.g. `ai-toolbox:jbw-skill-forge`).

### GitHub Copilot CLI

```bash
copilot plugin marketplace add jbwittner/ai-toolbox
```

```bash
copilot plugin install ai-toolbox@ai-toolbox
```

### GitHub Copilot in VS Code

Copy (or link) the wanted `skills/` folders into `.github/skills/` of a project, or into `~/.copilot/skills/` for personal use. See [the Copilot notes](skills/jbw-skill-forge/references/platform-github-copilot.md).

### Hermes Agent

Copy (or link) the wanted `skills/` folders into `~/.hermes/skills/`. See [the Hermes notes](skills/jbw-skill-forge/references/platform-hermes-agent.md).

## Skills

Naming convention: `jbw-<domain>-<verb>[-<object>]`, with domain and verb taken from a [closed vocabulary](skills/jbw-skill-forge/references/naming-convention.json) (e.g. `jbw-git-write-commit`). Skills are grouped by domain.

| Domain | Skill | Role | Typical trigger |
|---|---|---|---|
| `arch` | [`jbw-arch-generate-diagrams`](skills/jbw-arch-generate-diagrams/SKILL.md) | Generates SVG architecture diagrams of a component from code evidence only, in the project's language: context, functional flow, software architecture, infrastructure, sequence. | "Draw the context diagram of this service", "Make an infrastructure diagram from our Helm charts", "Regenerate the diagrams in docs/". |
| `code` | [`jbw-code-apply-java-conventions`](skills/jbw-code-apply-java-conventions/SKILL.md) | Develops a Java/Spring Boot user story with the team's conventions: numbered criteria, test matrix and approved plan, architecture style, REST and security, Flyway, readable code, unit and integration tests, quality gates (80 % of added lines). | "Implement SHOP-412", "Add a Kafka consumer", "Is my Java change done?". |
| `git` | [`jbw-git-apply-conventions`](skills/jbw-git-apply-conventions/SKILL.md) | Handles Git during development: branch, `label(TICKET): message` or `label: message` messages, small checked commits, push only on request, force push only after explicit confirmation, PR on request. | "Create the branch for ticket SHOP-482", "Commit and push as you go", "Open the PR". |
| `infra` | [`jbw-infra-apply-incident-response`](skills/jbw-infra-apply-incident-response/SKILL.md) | Runs a production incident: impact first, one evidence-backed hypothesis at a time, mitigation before root cause (revert by default), evidence saved before destructive actions, stability on metrics, then a blameless postmortem. | "C'est down en prod", "502 since the deploy", "Write the postmortem". |
| `infra` | [`jbw-infra-check-gitops`](skills/jbw-infra-check-gitops/SKILL.md) | Checks a GitOps change before merge: script for plain secrets, missing paths, unpinned images and charts, broken kustomizations, plus the repository's own conventions. Report only. | "Check my GitOps branch before I merge", "Did I forget anything for the new app?". |
| `infra` | [`jbw-infra-diagnose-argocd`](skills/jbw-infra-diagnose-argocd/SKILL.md) | Diagnoses an ArgoCD app out of sync, degraded or with failing pods, with read-only commands, and proposes the fix in Git without applying it. | "ArgoCD shows X OutOfSync", "The pod is in CrashLoopBackOff since the merge". |
| `infra` | [`jbw-infra-estimate-resources`](skills/jbw-infra-estimate-resources/SKILL.md) | Estimates requests, limits and replicas of a Kubernetes workload from measured usage, checks OOM kills, and simulates the nodes saved before proposing the change in Git. | "On peut réduire la RAM de cette app ?", "Was it ever OOMKilled?", "How many nodes do we save?". |
| `infra` | [`jbw-infra-generate-app`](skills/jbw-infra-generate-app/SKILL.md) | Generates a new application in an ArgoCD GitOps repository from the closest existing one (workload, route, secrets by key name, database, backups, inventory, docs), then checks it. | "Deploy Uptime Kuma on the worker cluster", "Add an app with its own Postgres". |
| `project` | [`jbw-project-write-handoff`](skills/jbw-project-write-handoff/SKILL.md) | Writes a short handoff of the agent session (goal, state, open items, decisions) so a fresh session can continue, and resumes from it. | "Fais un handoff", "I'm clearing the context", "Read this handoff and continue". |
| `skill` | [`jbw-skill-forge`](skills/jbw-skill-forge/SKILL.md) | Meta-skill: forges the jbw- skills of this repository (naming, writing, tests, strict validation, dependency diagram); review requests get a report only. | "Create a new jbw-... skill", "Check this skill before commit", "My description does not trigger". |

## Skill dependencies

![Skill dependencies](docs/diagrams/skill-dependencies.svg)

An arrow from A to B means: "skill A follows skill B during its steps" (a pointer in "When not to use" does not count). The diagram is generated from the `metadata.depends-on` field of each `SKILL.md`; do not edit it by hand:

```bash
node skills/jbw-skill-forge/scripts/skill_dependencies.mjs --write
```

Skills are created with `jbw-skill-forge`, without depending on it at run time.

## Repository layout

```text
.claude-plugin/                         Claude Code manifests (plugin.json, marketplace.json)
.github/plugin/                         GitHub Copilot manifests (identical copies)
.github/workflows/                      CI: strict validation of every skill
docs/                                   cross-cutting documentation and diagrams
skills/jbw-<domain>-<verb>[-<object>]/  one folder per skill (SKILL.md + tests/ + resources)
```

## Contributing

The lifecycle of a skill, from the need to the release:

![Skill lifecycle: functional view](docs/diagrams/functional-flow.svg)

1. Create the skill with `jbw-skill-forge` (template: `skills/jbw-skill-forge/templates/SKILL-template.md`).
2. Validate from the repository root:

   ```bash
   node skills/jbw-skill-forge/scripts/validate_skill.mjs skills/<skill-name> --strict
   ```

3. Go through the [manual checklist](skills/jbw-skill-forge/references/checklist.md).
4. Update the skills table above, declare dependencies in `metadata.depends-on` and regenerate the dependency diagram (`skill_dependencies.mjs --write`).

Detailed documentation: [docs/README.md](docs/README.md).

## Credits

`jbw-infra-apply-incident-response`, `jbw-infra-estimate-resources`, `jbw-project-write-handoff`, the near-miss and test-case rules of `jbw-skill-forge` and the open pull request check of `jbw-git-apply-conventions` were inspired by [PixiBixi/claude-skills](https://github.com/PixiBixi/claude-skills) (Apache-2.0). The text and the scripts were rewritten for this repository.
