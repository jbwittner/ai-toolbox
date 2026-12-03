# Platform notes: GitHub Copilot

## Copilot CLI (plugin)

```bash
copilot plugin marketplace add jbwittner/ai-toolbox
```

```bash
copilot plugin install ai-toolbox@ai-toolbox
```

- Copilot CLI reads `.github/plugin/marketplace.json`, then `.github/plugin/plugin.json`. These files are **identical copies** of the ones in `.claude-plugin/` (checked by CI).
- Skills are discovered in `skills/` at the plugin root.

## Copilot in VS Code and the Copilot coding agent

- Project skills: copy or link the skill folder into `.github/skills/` of the target repository.
- Personal skills: `~/.copilot/skills/`.
- Copilot also reads repository instructions from `AGENTS.md` and `.github/copilot-instructions.md`.
- Depending on the VS Code version, skill support may need a setting to be enabled: check the current documentation (see `docs/reference/links.md` in the repository).

## Testing a skill

- Open a new conversation in agent mode and submit the queries from `tests/test-cases.json`.
- Check that the skill is loaded for positive cases and ignored for negative cases.

## Specifics

- Only `name` and `description` drive triggering: the description must carry the concrete situations.
- Copilot tool names (file editing, terminal, search...) vary by host: do not cite them in mandatory steps.
