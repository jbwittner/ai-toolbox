# Platform notes: Hermes Agent

## Installation

- Hermes Agent (Nous Research) loads agentskills.io skills from `~/.hermes/skills/`.
- Safe method: copy or link each wanted skill folder, for example `~/.hermes/skills/jbw-skill-forge/`.
- Hermes also has skill management commands (install from a repository, list, update): check the help of the installed `hermes` command and the documentation (see `docs/reference/links.md` in the repository), as their syntax changes.

## Testing a skill

- Start a new session and check that the skill appears in the list of available skills.
- Submit the queries from `tests/test-cases.json` and watch the skill being loaded.

## Specifics

- Hermes can create and edit skills itself: run the validator on any skill the agent changed before bringing it back into this repository.
- Hermes-specific metadata (categories, tags...) can be added **under `metadata`**; the validator reports them as information if they are not plain strings, without blocking.
- As for other platforms, do not name Hermes-specific tools in mandatory steps.
