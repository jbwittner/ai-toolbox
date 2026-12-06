# Pull request on request

Read this only when the user **explicitly** asks to create a pull request (or merge request). Pushing the working branch does not need this file: follow the "Push rules" of `SKILL.md`.

## 1. Confirm before acting

Ask in a single question, and wait for a clear answer:

- **source branch**: the working branch (`git branch --show-current`);
- **target branch**: `develop` if it exists, otherwise the default branch; use the target the user named, if any;
- **remote**: name and URL (`git remote -v`).

If something does not match what the user described (other repository, other target), say so and ask again. Approval to create the pull request never counts as approval to force-push.

Before asking, look for a pull request already open for the source branch (`gh pr list --head <branch> --state open`, `glab mr list --source-branch <branch>`). If one exists, do not open a second one: say so, push the new commits to the branch, and update its description to cover them (`gh pr edit <number> --body-file <file>`, `glab mr update <iid> --description "<body>"`).

Several related changes: prefer independent pull requests, each branched from the target. Stack one on another only when it cannot build alone; then state the merge order in both descriptions.

## 2. Make sure the branch is pushed

- Run `scripts/check_commits.py` on the session range: do not open the pull request while errors remain.
- If local commits are not pushed yet, push the working branch with a normal push (`git push <remote> <branch>`): asking for a pull request counts as asking for that push (see "Push rules"). If the repository has no remote, say a pull request is not possible and stop.
- If the push is rejected, stop and report: never force-push to get the pull request through.

## 3. Create the pull request

Depending on the host and the available tool:

- GitHub: `gh pr create --base <target> --head <branch> --title "<title>" --body "<body>"`;
- GitLab: `glab mr create --target-branch <target> --source-branch <branch> --title "<title>" --description "<body>"`;
- no tool available: give the user the pull request creation URL printed by the push, without inventing it.

Title: same format as commit messages (`label(TICKET): message` or `label: message`), summing up the whole change. Body: the goal in one or two sentences, then the list of commits of the session. Write the body to a temporary file and pass it with `--body-file` (GitHub) when the tool allows it, so newlines and backticks survive the shell.

## 4. Check the real URL

After creation, read the URL returned by the host (for example `gh pr view <branch> --json url` or `glab mr view <branch>`) and share only that checked URL. Never build or guess a pull request URL.

## 5. Report

Say what was done, on which repository, from which branch to which target, and the checked URL.
