---
name: jbw-git-apply-conventions
description: "Applies Git conventions when the user asks for Git work: picks or creates the branch (feature/, fix/, hotfix/), writes messages as label(TICKET): message with a ticket or label: message without one, commits in small steps, checks messages with a script, pushes only when asked and never force-pushes without explicit confirmation, and opens pull requests only on request. Use when the user asks to start work on a ticket in a new branch, to create a branch, to commit or push their work, to check the commit messages of the session, or to open a pull request. Not for a coding task with no Git request, merge conflicts, history rewriting, or reviewing an existing pull request."
metadata:
  author: jbwittner
  version: "0.5.0"
---

# Git conventions

Sets how the agent handles Git in a repository when the user asks for Git work: branch, commit messages, commit split, push, then pull request. The agent commits on request and pushes only when the user asks; it never rewrites remote history without the user's explicit confirmation. All paths cited are relative to the root of this skill.

## When to use

- "I'm starting the fix for the VAT rounding bug, ticket SHOP-482: create the branch."
- "Add the CSV export, commit as you go."
- "Commit and push what we have."
- "Check that my commits from this session follow the conventions."
- "The push was rejected, can you sort it out?"
- "Looks good, open the PR to develop."

## When not to use

- A coding task with no Git request ("fix this typo", "add a test"): do the task, and do not commit or push unless asked.
- Explaining how Git or a command works (merge, rebase, reflog): answer directly.
- Resolving merge or rebase conflicts.
- Interactive rebase, squashing or reordering commits, rewriting history.
- Reviewing the content of an existing pull request.

## Expected inputs

- **Ticket**: optional. If the user gives an identifier (`SHOP-482`, `1234`, `#42`), use it **as is** as the scope in every message of the session. If the user gives none and has not ruled it out, ask once, in the same question as the branch choice; an answer such as "none" or "no ticket" means: messages **without a scope**. Never invent a ticket and never reuse one from older commits.
- **Kind of work**: feature, fix or urgent fix; infer it from the request, otherwise ask together with the branch choice.

## Steps

1. **Read the repository state without changing anything.** Run read-only: `git status --short --branch` (current branch, detached HEAD, working tree), `git remote` (remote names), `git branch --list`, `git branch -r`, the default branch (`git symbolic-ref --short refs/remotes/<remote>/HEAD`, otherwise `git remote show <remote>`), whether `develop` exists locally or on the remote, and the style of recent messages (`git log --format=%s -n 30`: labels used, breaking marker `!`, scope style, language) and of branch names.
   - Remote: use the only remote; if there are several, ask which one; if there is none, work locally and skip every push.
   - Detached HEAD: do not commit; propose a branch name and create it once the user agrees.
   - Uncommitted changes when the user asked to commit them: they are the work to commit, no question. Otherwise, say they exist and leave them untouched.
2. **Ask for the setup only if something is missing**, in **one** question: new branch or current branch, linked ticket or not, and the default-branch warning of step 3 if it applies. For a new branch, propose:
   - the base: `develop` if it exists, otherwise the default branch;
   - a name that matches existing ones: `feature/...`, `fix/...` or `hotfix/...`, with the ticket if there is one (for example `fix/SHOP-482-vat-rounding`, or `feature/csv-export` without a ticket).
3. **Protect the default branch.** Before committing on the default branch, `main`, `master` or `develop`, say so by name in the setup question and get an explicit yes; when `develop` exists and the current branch is `main` or `master`, propose a branch from `develop` instead.
4. **Create the branch** if asked, without `pull` and without tracking the base: `git fetch <remote> <base>` then `git switch --no-track -c <name> <remote>/<base>` (or `git switch --no-track -c <name> <base>` if there is no remote or the base only exists locally). Do not use `git stash`, `git reset` or `git clean` without explicit consent.
5. **Record the start revision** with `git rev-parse HEAD`, tell the user and keep it: it is used for checks and for the final summary.
6. **Commit as you go**, one meaningful unit per commit (see "Commit split"), as soon as it is done and verified:
   - stage each path explicitly (`git add <path>`), never `git add -A`, `git add .` or `git commit -a` blindly;
   - read `git diff --cached --stat` then `git diff --cached` and unstage any secret (`.env` files, keys, tokens, passwords), generated file, build folder (`target/`, `dist/`, `build/`, `node_modules/`) or IDE file (`.idea/`, `.vscode/`);
   - write the message using the format below;
   - never bypass Git hooks (`--no-verify`): if a hook fails, fix the cause and commit again; if the hook enforces a format that contradicts this skill, follow the hook and tell the user.
7. **Check after each commit**: run `scripts/check_commits.py` with Python 3 (`python3`, or `python` / `py` on Windows): `--since <start-revision> --repo <repository>`, plus `--scope <TICKET>` only if there is a ticket, plus `--labels <list>` if the history uses other labels (for example `ci`, `perf`, `build`). Exit code 1:
   - last commit, not pushed yet: fix it with `git commit --amend`;
   - older commit or already pushed: do not rewrite; tell the user which commit is wrong and let them choose (keep it, or fix it themselves; a pushed commit needs a force push, see "Push rules").
   Never change a commit older than the start revision.
8. **Push only when the user asks** ("push", "push as you go", "open the PR"), following "Push rules", once step 7 reports no error or the user accepted the remaining ones. Without such a request, do not push: give the push command in the summary.
9. **Summarize** at the end of the work: run the script again, list the commits (`git log --oneline <start-revision>..HEAD`), give the state (`git status --short --branch`), and either the remote branch that was pushed or the command to push (`git push <remote> <branch>`).
10. **Open a pull request only on explicit request**: then read `references/pull-request.md` and follow it.

## Push rules

- **Only on request**: push when the user asked for it; a request covers the rest of the session only if the user said so ("push as you go").
- **Normal push of the working branch only**: `git push <remote> <branch>`; on the first push, `git push --set-upstream <remote> <branch>` is allowed so the branch tracks its own remote branch.
- **Never push another branch**: no push to the default branch, `main`, `master` or `develop` unless it is the working branch the user explicitly accepted at step 3; never `--all`, `--mirror`, `--tags` or `--delete`.
- **Force push is forbidden by default**: never `--force`, `-f`, `--force-with-lease`, `--force-if-includes` or a `+<branch>` refspec on your own initiative, and never as a way out of a rejected push.
- **Force push only after explicit confirmation**: if a force push looks necessary (for example to fix a pushed commit message), stop and ask a **dedicated** question that names the remote, the branch and the remote commits that would be overwritten (`git log --oneline <remote>/<branch> ^HEAD`). Approval to commit, push or open a pull request never counts as approval to force-push, and one approval covers one force push only. Once confirmed, use `git push --force-with-lease <remote> <branch>`, never `--force`.
- **Rejected push** (remote branch has new commits, server hook): stop, report the reason and ask how to proceed; do not force, merge, rebase or pull on your own.

## Message format

- With a ticket: `label(TICKET): message`. Without a ticket: `label: message`. A breaking change may add `!` before the colon (`feat!: message`, `feat(TICKET)!: message`) if the history uses it.
- Default labels, lowercase; follow the labels the history already uses if they differ:

| Label | Use |
|---|---|
| `feat` | New feature or visible behavior. |
| `fix` | Bug fix. |
| `test` | Tests only, added or fixed. |
| `refactor` | Restructuring without behavior change. |
| `docs` | Documentation. |
| `chore` | Configuration, dependencies, tooling, formatting. |

- Short message (100 characters max for the whole line), imperative mood, in the language of the history (otherwise the user's language), no final period.
- Add a body only if the reason is not obvious, after a blank line.
- `git revert` subjects (`Revert "..."`) are kept as Git writes them.

Examples: `fix(SHOP-482): fix VAT rounding on discounts`, `feat: add CSV export for orders`.

## Commit split

- One commit = one meaningful unit: a business rule, an exposure (API, UI), persistence, configuration, documentation, formatting.
- Tests stay in the same commit as the code they check; `test` is only for tests added on their own.
- Bulk formatting goes in a separate commit, never mixed with a functional change.
- No single commit at the end of the task: commit as soon as a unit is ready.
- When a change adds or changes a flag, an option or a visible behavior, update the README or the user documentation in the same commit, so the history never shows the feature without its documentation.

## Expected output

Short final summary:

```text
Branch: fix/SHOP-482-vat-rounding (base origin/develop, start a1b2c3d)
Commits created:
  1f2e3d4 fix(SHOP-482): fix VAT rounding on discounts
  5a6b7c8 docs(SHOP-482): document the rounding rule
Message check: 2 commit(s), 0 error
Not pushed. To push: git push --set-upstream origin fix/SHOP-482-vat-rounding
```

## Pitfalls

- Without a ticket, no message has a scope: the script checks it and reports any unexpected scope.
- Check messages **before** pushing: once pushed, a wrong message can only be fixed with a force push, which needs the user's explicit confirmation.
- The script contacts no remote: the "already pushed" warning relies on the references known locally (run `git fetch` first for an up-to-date view).
- If the script reports that the branch tracks a remote branch with another name (for example `origin/develop`), do not run a bare `git push`: always name the remote and the branch.
- If the user switches ticket during the session, record a new start revision for the rest.

## Resources

- `scripts/check_commits.py`: checks the messages of the range `<revision>..HEAD` (format, label, scope, breaking marker, final period, length, upstream name, presence on a remote); read-only, Python standard library, help with `--help`; run at steps 7 and 9.
- `references/pull-request.md`: confirmations and pull request creation; read only at step 10.
- `tests/test-cases.json`: trigger cases for this skill.
