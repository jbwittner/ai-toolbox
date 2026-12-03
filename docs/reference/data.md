# Data

This repository only handles text files. Four kinds of data matter.

## 1. `SKILL.md` front matter

YAML block at the top of the file, between two `---` lines. Allowed keys (agentskills.io spec):

| Key | Required | Constraints |
|---|---|---|
| `name` | yes | 1 to 64 characters, `a-z`, `0-9` and `-`; no leading, trailing or double `-`; **equal to the folder name**; `jbw-<domain>-<verb>[-<object>]` format (see section 4). |
| `description` | yes | 1 to 1024 characters; says what the skill does **and** when to use it; no `<` `>` angle brackets. |
| `license` | no | License name or bundled license file. |
| `compatibility` | no | 500 characters max; environment requirements. |
| `metadata` | no | Key-value table (strings). Holds **any non-standard key** (author, version, tags...). `metadata.depends-on` lists the skills this skill relies on (comma-separated); it feeds the dependency diagram. |
| `allowed-tools` | no | Experimental and platform-specific: avoid it. |

Example:

```yaml
---
name: jbw-code-diagnose-logs
description: Turns an application log file into a ranked list of incidents. Use when the user pastes logs, asks "what crashed?" or wants an incident report.
metadata:
  author: jbwittner
  version: "0.1.0"
---
```

## 2. `tests/test-cases.json`

Set of cases used to check skill **triggering** (by hand or by a future evaluation tool).

```json
{
  "skill": "jbw-code-diagnose-logs",
  "cases": [
    {
      "id": "positive-01",
      "type": "positive",
      "query": "Here are last night's logs, tell me what crashed.",
      "expected": "The skill triggers and produces a list of incidents ranked by severity."
    },
    {
      "id": "negative-01",
      "type": "negative",
      "query": "Write me a logging function in Python.",
      "expected": "The skill does not trigger: this is about writing code, not analyzing logs."
    }
  ]
}
```

| Field | Type | Rule |
|---|---|---|
| `skill` | string | Equal to the skill `name`. |
| `cases` | array | Not empty; at least 2 `positive` and 2 `negative` cases. |
| `cases[].id` | string | Unique in the file. |
| `cases[].type` | `"positive"` \| `"negative"` | `positive` = the skill must trigger; `negative` = it must not. |
| `cases[].query` | string | Realistic user phrasing. |
| `cases[].expected` | string | Expected behavior (or reason for not triggering). |

## 3. Plugin manifests

| File | Content | Identical copy |
|---|---|---|
| `.claude-plugin/plugin.json` | `name`, `version`, `description`, `author`, `repository` | `.github/plugin/plugin.json` |
| `.claude-plugin/marketplace.json` | `name`, `metadata{description,version}`, `owner`, `plugins[{name,source,description,version}]` | `.github/plugin/marketplace.json` |

`source: "./"`: the plugin is the repository root; its skills are discovered in `skills/`.

## 4. Naming convention

File: `skills/jbw-skill-forge/references/naming-convention.json`, read by the validator.

```json
{
  "format": "<prefix><domain>-<verb>[-<object>]",
  "prefix": "jbw-",
  "domains": { "git": "Git history and collaboration: commits, branches, pull requests, releases." },
  "verbs": { "write": "Produce a structured text from given inputs." }
}
```

| Field | Rule |
|---|---|
| `prefix` | Lowercase ASCII, ends with `-`. |
| `domains` | `term → definition` table; term = a single `a-z0-9` word. The domain names the object handled. |
| `verbs` | `term → definition` table; term = a single `a-z0-9` word, in the imperative. |
| `format` | Informative. |

A name is valid if, after the prefix, its first segment is a known domain and its second a known verb; the following segments (object) are free.
