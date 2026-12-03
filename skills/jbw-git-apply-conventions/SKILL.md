---
name: jbw-git-apply-conventions
description: "Applies Git conventions during a development task: picks or creates the branch (feature/, fix/, hotfix/), writes messages as label(TICKET): message with a ticket or label: message without one, commits in small steps, checks messages with a script, and publishes only on request. Use when the user starts development in a Git repository, asks to create a branch for a ticket or a fix, to commit their work, to check the commit messages of the session, or to push the branch and open a pull request at the end."
metadata:
  author: jbwittner
  version: "0.2.0"
---

# Git conventions

Sets how the agent handles Git in a repository: branch, commit messages, commit split, then publishing. The result is a readable local history; the decision to publish always stays with the user. All paths cited are relative to the root of this skill.

## When to use

- "I'm starting the fix for the VAT rounding bug, ticket SHOP-482."
- "Add the CSV export and commit as you go."
- "Create a branch for this hotfix."
- "Check that my commits from this session follow the conventions."
- "Looks good, push the branch and open the PR to develop."

## When not to use

- Explaining how Git or a command works (merge, rebase, reflog): answer directly.
- Resolving merge or rebase conflicts.
- Interactive rebase, squashing or reordering commits, rewriting history.
- Reviewing the content of an existing pull request.

## Expected inputs

- **Ticket**: optional. If the user gives an identifier (`SHOP-482`, `1234`, `#42`), use it **as is** as the scope in every message of the session. If the user gives none and has not ruled it out, ask once; an answer such as "none" or "no ticket" means: messages **without a scope**. Never invent a ticket and never reuse one from older commits.
- **Kind of work**: feature, fix or urgent fix; infer it from the request, otherwise ask together with the branch choice.

## Steps

1. **Read the repository state without changing anything.** Run read-only: `git status --short --branch` (current branch, working tree), `git branch --list`, `git branch -r`, `git symbolic-ref --short refs/remotes/origin/HEAD` (default branch; otherwise `git remote show origin`), then check whether `develop` exists locally or on the remote. Also note the language and style of recent messages (`git log --format=%s -n 20`) and of existing branch names. If the working tree is not clean, say so and ask what to do.
2. **Ask for the setup** in a single question: new branch or current branch; linked ticket or not (if not already known). For a new branch, propose:
   - the base: `develop` if it exists, otherwise the default branch;
   - a name that matches existing ones: `feature/...`, `fix/...` or `hotfix/...`, with the ticket if there is one (for example `fix/SHOP-482-vat-rounding`, or `feature/csv-export` without a ticket).
3. **Refuse `main` and `master` when `develop` exists**, unless the user explicitly asks for it after being reminded of the rule.
4. **Create the branch** if asked, without `pull` and without remote tracking: `git fetch <remote> <base>` then `git switch --no-track -c <name> <remote>/<base>` (or `git switch --no-track -c <name> <base>` if the base only exists locally). Do not use `git stash`, `git reset` or `git clean` without explicit consent.
5. **Record the start revision** with `git rev-parse HEAD`, tell the user and keep it: it is used for checks and for the final summary.
6. **Commit as you go**, one meaningful unit per commit (see "Commit split"), as soon as it is done and verified:
   - stage each path explicitly (`git add <path>`), never `git add -A`, `git add .` or `git commit -a` blindly;
   - read `git diff --cached --stat` then `git diff --cached` and unstage any secret (`.env` files, keys, tokens, passwords), generated file, build folder (`target/`, `dist/`, `build/`, `node_modules/`) or IDE file (`.idea/`, `.vscode/`);
   - write the message using the format below;
   - never bypass Git hooks (`--no-verify`): if a hook fails, fix the cause and commit again.
7. **Check after each commit**: run `python3 scripts/check_commits.py --since <start-revision> --repo <repository>`, adding `--scope <TICKET>` only if there is a ticket. Exit code 1: fix the message of the last commit with `git commit --amend`, only if it is newer than the start revision and not on any remote branch; otherwise, tell the user and do not rewrite. Never change a commit older than the session.
8. **Summarize** at the end of the work: run the script again, list the commits (`git log --oneline <start-revision>..HEAD`), give the state (`git status --short --branch`), then the push command for the user to run: `git push <remote> <branch>`. Push nothing.
9. **Publish only on explicit request** (push or pull request): then read `references/publishing.md` and follow it, confirmations included.

## Message format

- With a ticket: `label(TICKET): message`. Without a ticket: `label: message`.
- Allowed labels, lowercase:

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

Examples: `fix(SHOP-482): fix VAT rounding on discounts`, `feat: add CSV export for orders`.

## Commit split

- One commit = one meaningful unit: a business rule, an exposure (API, UI), persistence, configuration, documentation, formatting.
- Tests stay in the same commit as the code they check; `test` is only for tests added on their own.
- Bulk formatting goes in a separate commit, never mixed with a functional change.
- No single commit at the end of the task: commit as soon as a unit is ready.

## Expected output

Short final summary:

```text
Branch: fix/SHOP-482-vat-rounding (base origin/develop, start a1b2c3d)
Commits created:
  1f2e3d4 fix(SHOP-482): fix VAT rounding on discounts
  5a6b7c8 docs(SHOP-482): document the rounding rule
Message check: 2 commit(s), 0 error
State: clean working tree, no upstream configured
To publish: git push origin fix/SHOP-482-vat-rounding
```

## Pitfalls

- Without a ticket, no message has a scope: the script checks it and reports any unexpected scope.
- The script contacts no remote: the "already on a remote branch" warning relies on the references known locally.
- An "upstream configured" warning means a push could go out by mistake: do not push, and remind the user that publishing is their call.
- If the user switches ticket during the session, record a new start revision for the rest.

## Resources

- `scripts/check_commits.py`: checks the messages of the range `<revision>..HEAD` (format, label, scope, final period, length, upstream, presence on a remote); read-only, Python standard library, help with `--help`; run at steps 7 and 8.
- `references/publishing.md`: confirmations, push and pull request creation; read only at step 9.
- `tests/test-cases.json`: trigger cases for this skill.
