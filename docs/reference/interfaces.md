# Interfaces

## Command-line validator

Script: `skills/jbw-skill-forge/scripts/validate_skill.mjs` (Node >= 20, no dependencies).

```bash
node skills/jbw-skill-forge/scripts/validate_skill.mjs <skill-dir>... [--strict] [--convention <file>]
```

| Option | Effect |
|---|---|
| `<skill-dir>...` | One or more skill folders (e.g. `skills/*/`). |
| `--strict` | Warnings become blocking. Mode used by CI. |
| `--convention <f>` | Naming convention file. Default: `skills/jbw-skill-forge/references/naming-convention.json` of the current Git working copy, else the one next to the validator. |
| `--help`, `-h` | Shows the help. |

Exit codes: `0` valid, `1` at least one invalid skill, `2` usage error or invalid convention file.

Checks:

- `SKILL.md` present with valid YAML front matter (YAML subset: mappings, simple lists, scalars, `|` and `>` blocks);
- keys limited to the agentskills.io spec (others must go under `metadata`);
- `name`: format, length, equal to the folder, `jbw-<domain>-<verb>[-<object>]` convention with domain and verb from the vocabulary;
- `description`: present, length, no angle brackets, trigger phrasing ("Use when..."), vague terms, third person;
- non-empty body, reasonable length;
- cited files (Markdown links and `references/...`, `templates/...`, `scripts/...`, `tests/...`, `assets/...` paths) exist;
- files in `references/` and `templates/` are actually cited;
- absolute paths or paths from the repository root; platform-specific tool names;
- `tests/test-cases.json`: present, valid JSON, correct structure, positive and negative cases;
- no em dash (U+2014) in the skill text files (blocking error, with file and lines).

## Skill dependency diagram

Script: `skills/jbw-skill-forge/scripts/skill_dependencies.mjs` (Node >= 20, no dependencies). It reads `metadata.depends-on` in every `skills/*/SKILL.md` and writes `docs/diagrams/skill-dependencies.svg`.

```bash
node skills/jbw-skill-forge/scripts/skill_dependencies.mjs (--write | --check) [--root <repo>] [--output <file>]
```

Default root: the top of the current Git working copy (run it from the ai-toolbox working copy, not from an installed plugin).

Exit codes: `0` written or up to date, `1` out of date (`--check`) or dependency cycle, `2` usage or read error.

## Use by the platforms

| Platform | Entry point | Skill discovery |
|---|---|---|
| Claude Code | `.claude-plugin/marketplace.json` then `.claude-plugin/plugin.json` | `skills/` folder at the plugin root. |
| GitHub Copilot CLI | `.github/plugin/marketplace.json` then `.github/plugin/plugin.json` | `skills/` folder at the plugin root. |
| Copilot in VS Code | Skill folders copied into `.github/skills/` or `~/.copilot/skills/` | `SKILL.md` of each folder. |
| Hermes Agent | Skill folders copied into `~/.hermes/skills/` | `SKILL.md` of each folder. |

All of them first load `name` and `description` (to decide triggering), then the `SKILL.md` body, then support files on demand (progressive disclosure).

## Continuous integration

Workflow: `.github/workflows/validate-skills.yml`, on `push` to `main` and on every pull request.

1. No em dash (U+2014) in files tracked by git, including outside skills.
2. `.claude-plugin/` and `.github/plugin/` copies are identical.
3. Name, version and description match between `plugin.json` and `marketplace.json`.
4. `--strict` validation of every `skills/*/` folder.
5. Every skill is listed in the `README.md` table.
6. `docs/diagrams/skill-dependencies.svg` is up to date (`skill_dependencies.mjs --check`).
