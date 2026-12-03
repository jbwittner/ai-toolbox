# Technical choices

## No build, no dependencies

- The repository is a content plugin: Markdown and JSON files and a few scripts.
- No `package.json`: scripts are standalone Node modules (`.mjs`) or Python scripts that only use the standard library.
- Target Node version: **20 or later** (CI uses Node 22).

## Validator

- The front matter is parsed by a **minimal YAML parser** built into the script, to avoid any dependency. It covers the subset skills need: nested mappings, scalar lists (block or `[a, b]`), plain or quoted strings, `|` and `>` blocks.
- What it rejects on purpose (and what often breaks elsewhere): tab indentation, duplicate keys, unquoted `: ` inside a value, inline `{...}` mappings, anchors and aliases.
- The naming convention (prefix, domains, verbs) is **data** (`references/naming-convention.json` of the meta-skill), not code: extending the vocabulary or changing the prefix does not need a script change. The validator rejects a malformed convention file (exit code 2).
- `--strict` mode: every warning becomes an error. CI enforces it.

## Skill portability

- Only the agentskills.io format is used: a skill works as is on Claude Code, GitHub Copilot and Hermes Agent.
- Platform specifics go in `metadata` (front matter) or in a `references/platform-*.md` note, never in mandatory steps.
- Steps describe **actions** ("read", "run", "ask the user") rather than named tools.

## Encoding and formatting

- UTF-8, LF line endings (enforced by `.gitattributes` and `.editorconfig`), 2-space indentation.
- Diagrams are text SVG files, versionable and readable on GitHub.

## Versioning

- SemVer, initial version `0.1.0`.
- The version is carried by the four manifests (`plugin.json` and `marketplace.json`, in `.claude-plugin/` and `.github/plugin/`); CI checks they match.
- A skill `metadata.version` is informative and follows its own changes.

## Git object format: SHA-256

- The repository uses **SHA-256** hashes (`git rev-parse --show-object-format` returns `sha256`).
- `actions/checkout` creates a SHA-1 repository and cannot fetch these commits ("couldn't find remote ref"). CI therefore fetches the repository itself: `git init --object-format=sha256`, then fetches the exact commit of the run with the workflow token (falls back to the ref if needed).
- Any new action that reads Git history must be checked on this point before being added.
