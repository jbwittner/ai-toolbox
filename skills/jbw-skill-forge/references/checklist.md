# Skill checklist

Go through it after a clean run of the validator in strict mode. Fix every unchecked item, or justify it to the user.

## Automatic checks (reminder)

The validator already checks: valid front matter, standard keys, `name` = folder, `jbw-<domain>-<verb>[-<object>]` format with domain and verb from the vocabulary, `description` present, long enough and with triggers, cited files exist, support files are cited, relative paths, presence and structure of `tests/test-cases.json`, no em dash (U+2014). The items below need human judgment.

## Name and description

- [ ] The domain matches the object handled (not the tool used) and the verb is the most precise one available.
- [ ] The object, if present, removes a real ambiguity; if absent, the name is still clear.
- [ ] The name does not overlap an existing skill.
- [ ] Any term added to `references/naming-convention.json` has a clear definition, overlaps no existing term and is mentioned in the pull request.
- [ ] The description starts with what the skill does (action verb + object + result).
- [ ] It cites at least three concrete, realistic trigger situations.
- [ ] It would not trigger the skill on the negative cases of the test file.
- [ ] It is written in the third person, in plain technical English, without needless jargon.

## `SKILL.md` body

- [ ] The "When to use" and "When not to use" sections match the description.
- [ ] Steps are numbered, imperative, verifiable and in the right order.
- [ ] No mandatory step names a platform-specific tool.
- [ ] The expected output format is explicit.
- [ ] Missing information has a rule (ask, default value, stop).
- [ ] The body stays short: details are in `references/`, and the skill says when to read them.
- [ ] No personal data, secret, machine path or internal URL.
- [ ] All text is in English.

## Resources

- [ ] Every file in `references/`, `templates/`, `scripts/` is useful and cited from `SKILL.md`.
- [ ] Scripts run without external dependencies, have a help option and English messages.
- [ ] Templates contain clear `<...>` placeholders to replace.

## Test cases

- [ ] At least two positive **and** two negative cases.
- [ ] Queries look like real requests (tone, length, vagueness).
- [ ] Negative cases are **close**: same vocabulary, different intent.
- [ ] Each `expected` is verifiable (what must happen, or why nothing must happen).
- [ ] The cases were tried at least once on a target platform.

## Repository

- [ ] Skill row added or updated in the skills table of `README.md`.
- [ ] Skills this one follows during its steps are listed in `metadata.depends-on`, and `skill_dependencies.mjs --write` was run.
- [ ] Version updated in the four manifests if the change is released.

## `tests/test-cases.json` format

```json
{
  "skill": "jbw-<domain>-<verb>[-<object>]",
  "cases": [
    {
      "id": "positive-01",
      "type": "positive",
      "query": "<realistic request that must trigger the skill>",
      "expected": "<expected behavior, verifiable>"
    },
    {
      "id": "negative-01",
      "type": "negative",
      "query": "<close request that must not trigger the skill>",
      "expected": "<why the skill must not trigger, and what fits instead>"
    }
  ]
}
```

Rules:

- `skill` equals the skill `name`.
- `cases` has at least two entries of each `type` (`positive`, `negative`).
- `id` is unique; convention: `positive-NN`, `negative-NN`.
- `query` and `expected` are non-empty strings, in English.
