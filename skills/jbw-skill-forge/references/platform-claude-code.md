# Platform notes: Claude Code

## Installing the plugin

```text
/plugin marketplace add jbwittner/ai-toolbox
/plugin install ai-toolbox@ai-toolbox
```

- The marketplace is described by `.claude-plugin/marketplace.json` at the repository root; the plugin by `.claude-plugin/plugin.json`.
- `source: "./"`: the plugin is the repository root. Claude Code automatically discovers every folder under `skills/` that contains a `SKILL.md`.
- Once installed, skills are exposed under the plugin namespace: `ai-toolbox:jbw-<name>`.

## Testing a skill locally

- Without installing the plugin: copy or link the skill folder into `.claude/skills/` of a project, or into `~/.claude/skills/` for the user.
- With the plugin installed locally: `/plugin marketplace add <repository-path>`, then install as above.
- Check triggering with the queries from `tests/test-cases.json` in a new session.

## Specifics

- Claude Code accepts extra front matter keys (e.g. model, manual invocation). They are **not** portable: do not use them in this repository, or only under `metadata` if they are purely informative.
- `allowed-tools` restricts tools while the skill runs under Claude Code; not portable, avoid it.
- Claude Code tool names (read, write, edit, terminal, search...) must not appear in the mandatory steps of a skill: describe the action.
- Instruction memory: Claude Code reads `CLAUDE.md`; a `CLAUDE.md` file containing `@AGENTS.md` shares the repository rules.
