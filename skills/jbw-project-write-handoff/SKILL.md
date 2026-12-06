---
name: jbw-project-write-handoff
description: Writes a short handoff file of the current agent session (goal, state, open items, decisions, background work, skills to load) so a fresh session can continue the work, and resumes from such a file. Use when the user asks for a handoff, says "fais un handoff", "je fais une pause, résume la session pour la reprendre", "prepare a handoff before clearing the context", wants to continue the work in a new session, or points to a handoff file and asks to resume from it. Not for meeting minutes, a pull request description (jbw-git-apply-conventions) or a summary of a document.
metadata:
  author: jbwittner
  version: "0.1.0"
---

# Session handoff

Writes what a fresh session needs to pick up the work, and nothing else, then tells the user how to start that session. A long session costs more to keep than to restart from a good summary, and a summary written now, while the context is complete, beats one rebuilt later from memory. All paths cited are relative to the root of this skill.

## When to use

- "Fais un handoff, je reprends demain."
- "I'm going to clear the context, write what the next session needs."
- "Le contexte est énorme, on repart dans une session propre."
- "Read ~/.agent-handoffs/2026-12-06-1730-store-memory.md and continue."

## When not to use

- Minutes of a meeting, a status report for a team, or a ticket comment: these are written for people, not for the next session.
- The description of a pull request: follow `jbw-git-apply-conventions`.
- A summary of a document, a log or a diff that the user pasted.

## Expected inputs

- **Next task** (optional): what the next session will do. If given, keep only what that task needs.
- **Location**: by default the `.agent-handoffs` folder of the home directory. If the home folder does not survive the session (temporary cloud container), ask the user where to write the file, or give its content in the answer.

## Steps: write a handoff

1. **Collect the facts** from the session: the user's goal, finished work with its proof (branch, commit hashes, pull request and ticket URLs, absolute file paths), what is left, decisions made, anything still running. Run `git status` and `git log -n 5 --oneline` in each repository touched, so the state is checked, not remembered.
2. **Write the file** `<location>/<YYYY-MM-DD-HHMM>-<slug>.md` from `templates/handoff.md` (create the folder if missing), in English, at most 60 lines. Link artifacts, never copy their content: the next session can read them.
3. **Redact**: no token, password, secret value or customer data. Name where a secret lives, never its value, because the file outlives the session and may be shared.
4. **Hand over**: give the user the absolute path and this resume line, on its own: `Read <absolute path> and continue from "Open".` If a clipboard command is available (`pbcopy`, `wl-copy`, `xclip -selection clipboard`, `clip.exe`), copy the line to the clipboard. Tell the user to start a new session or clear the context, then paste the line.

## Steps: resume from a handoff

1. **Read the file** the user points to. If it does not exist, list the most recent files of the default location and ask which one.
2. **Check that the state still holds**: current branch, `git status`, last commits, status of the pull requests and background work listed. Report any difference before acting, because work may have moved since the handoff.
3. **Load the skills** listed under "Skills to load", then continue with the first item of "Open". Do not reopen the decisions listed under "Decisions" unless the user asks.

## Expected output

After writing:

```text
Handoff written: /home/user/.agent-handoffs/2026-12-06-1730-store-memory.md (38 lines)
Copied to the clipboard. Start a new session and paste:
Read /home/user/.agent-handoffs/2026-12-06-1730-store-memory.md and continue from "Open".
```

After resuming: one line on what still holds, the differences found, then the first action of "Open".

## Pitfalls

- A handoff that narrates the session is useless: write the state and the next action, not the history.
- Open questions to the user are the first thing lost between sessions: list every one under "Open".
- Do not write the handoff in a tracked folder of a repository: it would end up in a commit.

## Resources

- `templates/handoff.md`: structure of the handoff file; read at step 2 of "write a handoff".
- `tests/test-cases.json`: trigger cases for this skill.
