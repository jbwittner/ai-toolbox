# ai-toolbox repository documentation

Cross-cutting documentation for the repository. Operational rules (for humans and agents) are in [AGENTS.md](../AGENTS.md); how to write a skill is described by the [`jbw-skill-forge`](../skills/jbw-skill-forge/SKILL.md) skill.

## Contents

| Document | Content |
|---|---|
| [reference/data.md](reference/data.md) | Data handled: `SKILL.md` front matter, `test-cases.json`, manifests, naming convention. |
| [reference/interfaces.md](reference/interfaces.md) | Interfaces: command-line validator, use by each platform, CI. |
| [reference/links.md](reference/links.md) | External reference links (specs, platform docs). |
| [reference/technical.md](reference/technical.md) | Technical choices and constraints (Node with no dependencies, encoding, versioning). |

## Diagrams

### Context

Who produces what, and which platforms consume the plugin.

![Context diagram](diagrams/context.svg)

### Skill dependencies

Which skill follows which during its steps, generated from `metadata.depends-on` by `skills/jbw-skill-forge/scripts/skill_dependencies.mjs`.

![Skill dependencies](diagrams/skill-dependencies.svg)

### Functional flow: skill lifecycle

From idea to release, through strict validation and CI.

![Functional flow](diagrams/functional-flow.svg)
