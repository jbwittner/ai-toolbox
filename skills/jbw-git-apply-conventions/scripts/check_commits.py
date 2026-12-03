#!/usr/bin/env python3
"""Check the commit messages of a range against the Git conventions of the skill.

Usage:
  python3 check_commits.py --since <revision> [--repo <path>] [--scope <ticket>]
                           [--labels feat,fix,test,refactor,docs,chore]
  --since  : start revision, excluded; the checked range is <revision>..HEAD,
             merge commits excluded.
  --repo   : Git repository to check (current directory by default).
  --scope  : ticket identifier, as given by the user. With this option, every
             message must be "label(TICKET): message"; without it, every message
             must be "label: message", with no scope.
  --labels : allowed labels, comma-separated.

A breaking marker "!" before the colon is accepted (feat!: ..., feat(TICKET)!: ...),
and subjects written by git revert (Revert "...") are accepted as they are.

Exit code: 0 if everything is valid, 1 if a message is invalid,
2 on a usage or Git error.
It also warns when a commit is already pushed (fixing it would need a force push)
and when the current branch tracks a remote branch with another name.
Standard library only. No command changes the repository or contacts a remote:
only the remote references already known locally are read.
"""
import argparse
import re
import subprocess
import sys

DEFAULT_LABELS = "feat,fix,test,refactor,docs,chore"
SCOPED_PATTERN = re.compile(r"^(?P<label>[a-z]+)\((?P<scope>[^()\s]+)\)!?: (?P<text>\S.*)$")
UNSCOPED_PATTERN = re.compile(r"^(?P<label>[a-z]+)!?: (?P<text>\S.*)$")
REVERT_PATTERN = re.compile(r'^Revert ".+"$')
MAX_SUBJECT_LENGTH = 100


def git(repo, *args, allow_failure=False):
    """Run a read-only Git command and return its standard output."""
    result = subprocess.run(
        ["git", "-C", repo, *args],
        capture_output=True, text=True, check=False,
    )
    if result.returncode != 0:
        if allow_failure:
            return None
        raise RuntimeError(result.stderr.strip() or f"git {' '.join(args)} failed")
    return result.stdout


def check_message(subject, labels, expected_scope):
    """Return (errors, warnings) for the first line of a message."""
    errors, warnings = [], []
    if REVERT_PATTERN.match(subject):
        return errors, warnings
    pattern = SCOPED_PATTERN if expected_scope else UNSCOPED_PATTERN
    match = pattern.match(subject)
    if not match:
        scoped = SCOPED_PATTERN.match(subject)
        if not expected_scope and scoped:
            errors.append(f"unexpected scope \"{scoped['scope']}\": no ticket for this session,"
                          " expected format \"label: message\"")
        else:
            expected_format = "\"label(TICKET): message\"" if expected_scope else "\"label: message\""
            errors.append(f"expected format {expected_format}")
        return errors, warnings
    if match["label"] not in labels:
        errors.append(f"label \"{match['label']}\" not allowed ({', '.join(sorted(labels))})")
    if expected_scope and match["scope"] != expected_scope:
        errors.append(f"scope \"{match['scope']}\" instead of \"{expected_scope}\"")
    if match["text"].rstrip().endswith("."):
        errors.append("remove the final period")
    if len(subject) > MAX_SUBJECT_LENGTH:
        warnings.append(f"first line is {len(subject)} characters ({MAX_SUBJECT_LENGTH} max recommended)")
    return errors, warnings


def main():
    parser = argparse.ArgumentParser(description="Check the commit messages of a <revision>..HEAD range.")
    parser.add_argument("--since", required=True, help="start revision, excluded")
    parser.add_argument("--repo", default=".", help="Git repository path (default: current directory)")
    parser.add_argument("--scope", help="ticket identifier, as given; without this option,"
                                        " no message may have a scope")
    parser.add_argument("--labels", default=DEFAULT_LABELS,
                        help=f"allowed labels, comma-separated (default: {DEFAULT_LABELS})")
    options = parser.parse_args()
    labels = {label.strip() for label in options.labels.split(",") if label.strip()}
    expected_scope = options.scope.strip() if options.scope else None

    try:
        git(options.repo, "rev-parse", "--verify", "--quiet", f"{options.since}^{{commit}}")
        raw = git(options.repo, "log", "--no-merges", "--format=%H%x1f%s", f"{options.since}..HEAD")
    except RuntimeError as error:
        print(f"ERROR  {error}")
        print(f"Check that \"{options.since}\" is a revision of this repository.")
        sys.exit(2)

    commits = [line.split("\x1f", 1) for line in raw.splitlines() if line.strip()]
    if not commits:
        print(f"No commit to check in {options.since}..HEAD.")
        sys.exit(0)

    error_count = warning_count = 0
    for sha, subject in reversed(commits):
        errors, warnings = check_message(subject, labels, expected_scope)
        remotes = git(options.repo, "branch", "-r", "--contains", sha, allow_failure=True)
        names = [name.strip() for name in (remotes or "").splitlines()
                 if name.strip() and "->" not in name]
        if names:
            warnings.append(f"already pushed ({', '.join(names)}): amending it needs a force push,"
                            " which needs the user's explicit confirmation")
        status = "ERROR" if errors else ("WARN" if warnings else "OK")
        print(f"{status:6} {sha[:10]} {subject}")
        for detail in errors + warnings:
            print(f"       - {detail}")
        error_count += len(errors)
        warning_count += len(warnings)

    branch = (git(options.repo, "branch", "--show-current", allow_failure=True) or "").strip()
    upstream = (git(options.repo, "rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}",
                    allow_failure=True) or "").strip()
    if branch and upstream and upstream.split("/", 1)[-1] != branch:
        print(f"WARN   the branch {branch} tracks {upstream}, a remote branch with another name:"
              f" never run a bare git push, always name the remote and the branch.")
        warning_count += 1

    print(f"\n{len(commits)} commit(s) checked: {error_count} error(s), {warning_count} warning(s).")
    sys.exit(1 if error_count else 0)


if __name__ == "__main__":
    main()
