# AGENTS.md: rules for the `ai-toolbox` repository

## Scope

- This repository is a **plugin marketplace** with **a single plugin**: `ai-toolbox`.
- It is not an application: no package manifest, no build, no global test runner.
- Skills live directly in `skills/<skill-name>/SKILL.md`; names use the `jbw-<domain>-<verb>[-<object>]` format.
- Target platforms: Claude Code, GitHub Copilot (CLI and VS Code) and Hermes Agent.

## Skill layout

```
skills/jbw-<domain>-<verb>[-<object>]/
  SKILL.md                 # required
  tests/test-cases.json    # required
  references/              # optional: docs loaded on demand
  templates/               # optional: templates
  scripts/                 # optional: executable scripts
```

## Required synchronization

- Keep `.claude-plugin/plugin.json` and `.github/plugin/plugin.json` **identical**.
- Keep `.claude-plugin/marketplace.json` and `.github/plugin/marketplace.json` **identical**.
- Name, version and description must match across `plugin.json` and `marketplace.json` (`metadata` and the `plugins[]` entry).
- Adding, renaming or removing a skill ⇒ update the **skills table** in `README.md`.
- A skill that follows another one during its steps declares it in `metadata.depends-on` (a pointer in "When not to use" does not count) (comma-separated skill names) ⇒ regenerate `docs/diagrams/skill-dependencies.svg` with `node skills/jbw-skill-forge/scripts/skill_dependencies.mjs --write` (CI checks it is up to date).

## Skill writing rules

The full rules are in `skills/jbw-skill-forge/SKILL.md`; the template is `skills/jbw-skill-forge/templates/SKILL-template.md` and the checklist is `skills/jbw-skill-forge/references/checklist.md`. In short:

- `name` = folder name, in the `jbw-<domain>-<verb>[-<object>]` format: domain and verb taken from `skills/jbw-skill-forge/references/naming-convention.json` (closed list, enforced by the validator), object optional. Adding a domain or a verb = edit this file and mention it in the pull request.
- Everything in English, in plain technical English (short sentences, common words). Commit messages too. One exception: quoted user phrasings in a `description` and the `query` of test cases stay in the language users type them in.
- No em dash (U+2014) in any repository file: use ":", ",", parentheses or a plain hyphen (checked by the validator for skills, and by CI for the whole repository).
- Front matter limited to standard keys (`name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`); any non-standard key goes **under `metadata`**.
- `description`: says **what the skill does**, gives **concrete trigger situations** ("Use when...") and ends with the **near misses** ("Not for...", with the sibling skill in parentheses); it says when to use the skill, not how.
- No platform-specific tool names in mandatory steps: describe the action ("read the file", "run the command"), not the tool.
- Paths cited in a skill: **relative to the skill root** (`references/...`, `scripts/...`).
- `tests/test-cases.json`: realistic **positive** cases (the skill must trigger) and **negative** cases (it must not); each case must fail with a weaker or broader description.
- Scripts exit 0 (clean), 1 (findings) or 2 (no verdict: usage error, missing or incomplete input).

## Validation

For each new or changed skill, from the repository root:

```bash
node skills/jbw-skill-forge/scripts/validate_skill.mjs skills/<skill-name> --strict
```

Then go through the manual checklist (`skills/jbw-skill-forge/references/checklist.md`).
CI (`.github/workflows/validate-skills.yml`) runs the validator in `--strict` mode on every skill, checks manifest synchronization, checks that the skill dependency diagram is up to date and rejects any em dash (U+2014).

## Versioning

- Initial version: `0.1.0`, SemVer.
- New skill or visible behavior change ⇒ minor bump; fix ⇒ patch bump.
- Change the version in all **four** manifests at once.
