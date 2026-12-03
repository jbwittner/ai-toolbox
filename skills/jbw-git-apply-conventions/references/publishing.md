# Publishing: push and pull request on request

Read this only when the user **explicitly** asks to push the branch or to create a pull request (or merge request). Without such a request, stop at the summary and give the push command for the user to run.

## 1. Confirm before acting

Ask in a single question, and wait for a clear answer:

- **source branch**: the working branch (`git branch --show-current`);
- **target branch**: `develop` if it exists, otherwise the default branch; use the target the user named, if any;
- **remote**: name and URL (`git remote -v`);
- **two separate approvals**: "push the branch" and "create the pull request". Approval to push is not approval to create the pull request, and the other way around.

If something does not match what the user described (other repository, other target), say so and ask again.

Before pushing, run `scripts/check_commits.py` again on the session range: do not publish while errors remain.

## 2. Push the branch

```bash
git push <remote> <branch>:<branch>
```

- Only the named branch: never `--all`, `--mirror` or `--tags`.
- Never `--force` or `--force-with-lease`.
- No `--set-upstream` (`-u`): do not configure an upstream automatically.
- If the push is rejected (diverged remote branch, server hook), stop and report: do not force, merge or rebase without a request.

## 3. Create the pull request

Depending on the host and the available tool:

- GitHub: `gh pr create --base <target> --head <branch> --title "<title>" --body "<body>"`;
- GitLab: `glab mr create --target-branch <target> --source-branch <branch> --title "<title>" --description "<body>"`;
- no tool available: give the user the pull request creation URL printed by the push, without inventing it.

Title: same format as commit messages (`label(TICKET): message` or `label: message`), summing up the whole change. Body: the goal in one or two sentences, then the list of commits of the session.

## 4. Check the real URL

After creation, read the URL returned by the host (for example `gh pr view <branch> --json url` or `glab mr view <branch>`) and share only that checked URL. Never build or guess a pull request URL.

## 5. Report

Say what was done (push, pull request), on which repository, from which branch to which target, and the checked URL.
