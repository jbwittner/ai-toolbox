# ai-toolbox

Marketplace with a single plugin, **`ai-toolbox`**: a toolbox of AI *skills* written in English, in the portable `SKILL.md` format ([agentskills.io spec](https://agentskills.io/specification)).

Supported platforms:

- **Claude Code** (plugins and marketplaces);
- **GitHub Copilot** (Copilot CLI, VS Code);
- **Hermes Agent** (agentskills.io skills).

> This repository is not an application: no build, no dependencies, no global test runner. Repository rules are in [AGENTS.md](AGENTS.md).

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
| `git` | [`jbw-git-apply-conventions`](skills/jbw-git-apply-conventions/SKILL.md) | Handles Git during development: branch, `label(TICKET): message` or `label: message` messages, small checked commits, free push of the working branch, force push only after explicit confirmation, PR on request. | "I'm starting ticket SHOP-482", "Commit and push as you go", "Open the PR". |
| `skill` | [`jbw-skill-forge`](skills/jbw-skill-forge/SKILL.md) | Meta-skill: forges the plugin skills (naming, writing, tests, strict validation). | "Create a new jbw-... skill", "Check this skill before commit", "My description does not trigger". |

## Skill dependencies

An arrow `A --> B` means: "skill A cites or relies on skill B".

```mermaid
graph LR
  forge["jbw-skill-forge"]
  conventions["jbw-git-apply-conventions"]
```

*No dependencies for now: each skill is standalone. Skills are created with `jbw-skill-forge`, without depending on it at run time.*

## Repository layout

```text
.claude-plugin/                         Claude Code manifests (plugin.json, marketplace.json)
.github/plugin/                         GitHub Copilot manifests (identical copies)
.github/workflows/                      CI: strict validation of every skill
docs/                                   cross-cutting documentation and diagrams
skills/jbw-<domain>-<verb>[-<object>]/  one folder per skill (SKILL.md + tests/ + resources)
```

## Contributing

1. Create the skill with `jbw-skill-forge` (template: `skills/jbw-skill-forge/templates/SKILL-template.md`).
2. Validate from the repository root:

   ```bash
   node skills/jbw-skill-forge/scripts/validate_skill.mjs skills/<skill-name> --strict
   ```

3. Go through the [manual checklist](skills/jbw-skill-forge/references/checklist.md).
4. Update the skills table and the dependency diagram above.

Detailed documentation: [docs/README.md](docs/README.md).
