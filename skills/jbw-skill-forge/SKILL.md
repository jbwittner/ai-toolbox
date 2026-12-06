---
name: jbw-skill-forge
description: Forges the jbw- skills of the ai-toolbox plugin repository end to end (domain-verb naming, portable agentskills.io SKILL.md, test cases, strict validation, dependency diagram). Use when, in the ai-toolbox repository, the user wants to add a new jbw- skill, rename or restructure a jbw- skill, fix a jbw- skill description that does not trigger at the right time, or check a jbw- skill before committing it. Not for skills of another repository, project instruction files such as AGENTS.md, or running an existing skill for its own task.
metadata:
  author: jbwittner
  version: "0.4.0"
---

# Skill forge

Meta-skill of the `ai-toolbox` plugin (domain `skill`, verb `forge`): it sets the naming convention and the writing rules, and guides the creation, review and validation of every other `jbw-` skill. All paths cited here are relative to the root of this skill.

## When to use

- Create a new skill in the repository `skills/` folder.
- Rename, split, merge or delete a skill.
- Rewrite a `description` that triggers too often, not enough or at the wrong time.
- Review a skill (yours or a contributor's) before a commit or pull request.

## When not to use

- Use an existing skill for its business task: call that skill directly.
- Write a skill for another project or repository: its naming, layout and manifests are not ai-toolbox's; use a general skill-authoring approach instead.
- Write a one-off prompt, a project instruction file (such as `AGENTS.md`), a subagent or an agent definition: these are not skills.

## Mandatory steps

1. **Scope the need.** Get from the user, in one or two questions if needed: the task the skill performs, three concrete situations where it must trigger, two close situations where it must **not** trigger, and the expected result.
2. **Name it** following the convention below: pick the domain, then the verb, from `references/naming-convention.json`; add an object if the verb alone is ambiguous. The folder name equals `name`. Check that no existing skill already covers the need. If no domain or verb fits, propose a new term with its definition to the user and, once agreed, add it to the convention file.
3. **Create the tree** in the repository `skills/<name>/`: `SKILL.md` and `tests/test-cases.json` (mandatory), then `references/`, `templates/`, `scripts/` only if they are useful.
4. **Write `SKILL.md`** from the template `templates/SKILL-template.md`, following the writing rules below.
5. **Write the test cases** in `tests/test-cases.json` using the format described in `references/checklist.md`: at least two positive and two negative realistic cases, the negative ones being **close** requests (same vocabulary, different intent). Each case must discriminate: a weaker or broader description would fail it. A case that every version of the skill passes proves nothing. If users write their requests in another language than English, add at least one positive case in that language.
6. **Validate automatically**: run the script `scripts/validate_skill.mjs` with Node on the skill folder, with the `--strict` option, from the root of the ai-toolbox working copy (not from an installed copy of the plugin): `node skills/jbw-skill-forge/scripts/validate_skill.mjs <skill-folder> --strict`. Fix until the result is valid.
7. **Go through the manual checklist** in `references/checklist.md` and fix every unmet item.
8. **Update the repository**: skill row in the skills table of the root `README.md`; if the skill follows another skill during its steps, list it in `metadata.depends-on` (comma-separated names) and regenerate the dependency diagram from the repository root with `node skills/jbw-skill-forge/scripts/skill_dependencies.mjs --write`; version in the four plugin manifests if the change is to be released.
9. **Report** to the user: files created or changed, validator result, checklist items still open.

Other requests:

- **Check or review** a skill ("is it compliant?", "review this skill"): run steps 6 and 7 and report the findings only; change files only if the user asks, then apply steps 4 to 9 to those changes.
- **Revise** a skill (rewrite a description, add a step): apply steps 4 to 9 to that skill.
- **Fix a triggering problem** (the skill did not load, or loaded for the wrong request): ask for the exact request that was typed, put that phrasing (or its key words) in the description, and add it as a test case, positive or negative. Real requests beat imagined ones. Fix the description in the repository, never with a personal memory or a project note.
- **Rename** a skill: rename the folder and `name` together, update `skill` in the test cases, the `README.md`, every `metadata.depends-on` and every mention in other skills, then regenerate the dependency diagram.

## Naming convention

Format: `jbw-<domain>-<verb>[-<object>]`, all lowercase ASCII.

| Segment | Role | Rule |
|---|---|---|
| `jbw-` | Plugin prefix | Always present. |
| domain | Groups skills in lists and autocompletion | A single word from the closed `domains` list. |
| verb | States the action, in the imperative | A single word from the closed `verbs` list. |
| object | Specifies the deliverable when the verb alone is ambiguous | Optional, free, one or more words. |

Examples: `jbw-skill-forge`, `jbw-git-apply-conventions`, `jbw-git-write-commit`, `jbw-git-review-pr`, `jbw-code-generate-tests`, `jbw-infra-diagnose-ci`, `jbw-project-summarize-meeting`.

- Pick the domain from the **object handled**, not from the tool used: reviewing a pull request belongs to `git`, reviewing a module to `code`; tests belong to `code`, meetings to `project`, a security review to `security` even when it covers code.
- Prefer a precise verb (`diagnose`) over a broad one (`analyze`) when both fit.
- Close pairs: `write` produces text, `generate` produces code or files; `review` gives free-form feedback, `check` verifies explicit rules; `explain` targets understanding for an audience, `summarize` targets brevity; `apply` acts according to conventions, `check` verifies them afterwards.
- The vocabulary (prefix, domains, verbs and their definitions) is in `references/naming-convention.json`, which the validator enforces. Adding a term is an explicit decision: clear definition, no overlap with an existing term, mentioned in the pull request.

## Writing rules

### Format (agentskills.io spec)

- `SKILL.md` starts with YAML front matter between two `---` lines.
- Allowed keys: `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`. Any other information (author, version, tags, platform-specific settings) goes **under `metadata`**, as text values.
- `metadata.depends-on`: comma-separated names of the skills this skill follows during its steps (a pointer to another skill in "When not to use" does not count, which also avoids cycles); the validator checks they exist.
- `name`: lowercase letters, digits and hyphens; no leading, trailing or double hyphen; equal to the folder; follows the naming convention.
- `description`: 1024 characters max, no angle brackets; quote the value if it contains ":" followed by a space.
- Avoid `allowed-tools`: experimental and not portable.

### Language

- Everything in English: front matter values, body, references, templates, test cases, script messages. One exception: quoted user phrasings in the description and the `query` of test cases stay in the language users type them in.
- Use plain technical English: short sentences, common words, one idea per sentence, no idioms.
- No em dash (U+2014): use ":", ",", parentheses or a plain hyphen. The validator and the repository CI reject it.

### Description

It is the only text the agent reads to decide whether to load the skill. It must:

- start with **what the skill does** (action verb + object + result);
- give **concrete trigger situations**, introduced by "Use when...": real user phrasings, file types, domain keywords;
- end with the **near misses**, introduced by "Not for...": close requests that must not load the skill, each with the sibling skill that handles it in parentheses when there is one (for example "Not for a pre-merge check (jbw-infra-check-gitops)"). This is what separates skills of the same domain; the validator warns when it is missing;
- keep quoted user phrasings in the **language they are typed in** (for example a French request between quotes): translating them weakens matching. Everything else in the description stays in English;
- describe **when**, not **how**: no summary of the steps, or the agent may follow the summary instead of the body;
- avoid vague terms ("various", "general help", "etc.") and fuzzy promises;
- stay in the third person, without "I", "you" or "we".

### Body

- Recommended structure: goal, when to use / not to use, numbered steps, output format, pitfalls, resources.
- Mandatory steps are **imperative and verifiable**, without platform-specific tool names: describe the action ("read the file", "run the command", "ask the user") and let the agent pick its tool. Platform specifics go in `references/`.
- Aim for under 500 lines; move details to `references/` (progressive disclosure) and say **when** to read each file.
- Paths cited **relative to the skill root**, with no absolute path and no path from the repository root; every cited file must exist and every file in `references/` and `templates/` must be cited.
- Give each rigid rule its reason in a few words: a bare rule is read as a word list, a rule with its reason is read as a criterion.
- Mechanical checks go in a script; the prose keeps only the judgment calls.
- Scripts: standalone, no external dependency if possible, with built-in help and English error messages.
- Script exit codes: 0 for a clean result, 1 for findings, 2 for "no verdict" (usage error, missing or incomplete input). A script whose result gates a decision never reports a clean result on incomplete data: it exits 2 and says what is missing.
- Risky actions: when a skill leads to an action that is hard to undo or touches shared systems (production change, data deletion, rollback across environments), add a step that has the action reviewed by a fresh context before it runs: a subagent if the platform offers one, otherwise the user. Give the reviewer the command and its expected impact, not the conclusion that led to it, and ask what it breaks and how to undo it. One round only.

## Resources

- `templates/SKILL-template.md`: template to copy for any new skill.
- `references/naming-convention.json`: allowed prefix, domains and verbs, with their definitions; read at step 2.
- `references/checklist.md`: manual checklist and `tests/test-cases.json` format; read at steps 5 and 7.
- `references/platform-claude-code.md`: Claude Code specifics (plugin, namespace, discovery); read if the skill mainly targets Claude Code.
- `references/platform-github-copilot.md`: GitHub Copilot specifics (CLI, VS Code); read to install or test under Copilot.
- `references/platform-hermes-agent.md`: Hermes Agent specifics; read to install or test under Hermes.
- `scripts/validate_skill.mjs`: validator (`--strict` option, `--help` for the list of checks).
- `scripts/skill_dependencies.mjs`: generates `docs/diagrams/skill-dependencies.svg` from `metadata.depends-on` (`--write`, or `--check` as in CI); run at step 8.
- `tests/test-cases.json`: trigger cases for this skill.
