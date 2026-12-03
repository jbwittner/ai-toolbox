#!/usr/bin/env python3
"""Check the YAML manifests of a GitOps repository against universal rules.

Usage:
  python3 check_gitops.py [--repo <path>] [--since <revision>] [--exclude <prefix>,...]
  --repo    : Git repository to check (current directory by default).
  --since   : only check YAML files changed since this revision (committed, staged,
              unstaged or untracked); without it, every tracked YAML file is checked.
  --exclude : path prefixes to skip, comma-separated (for example archive/,vendor/).

Errors (exit code 1):
  - plain Secret: kind Secret with data or stringData (use the repository's secret
    mechanism instead); allowed only in files named *.example.* or in a document that
    contains the comment "check-gitops: allow-plain-secret"
  - ArgoCD Application whose source repoURL is this repository and whose path does not exist
  - kustomization.yaml resource or component that does not exist
  - tab character in indentation
Warnings (reported, exit code unchanged):
  - image without a tag, or with the latest tag (not reproducible, not tracked by Renovate),
    unless a kustomization images: entry or another manifest (overlay patch) pins it
  - ArgoCD Application with an unpinned targetRevision (HEAD, *, empty) for a Helm chart
  - plain Secret allowed by the comment above (listed so it stays visible)

Exit code: 0 if no error, 1 if an error was found, 2 on a usage or Git error.
Standard library only. The script reads files and runs read-only Git commands; it
changes nothing and contacts no remote. It never prints secret values.
"""
import argparse
import os
import re
import subprocess
import sys

TOP_KEY = re.compile(r"^([A-Za-z][\w.-]*):\s*(.*?)\s*(#.*)?$")
IMAGE = re.compile(r"^\s*-?\s*image:\s*[\"']?([^\"'\s#]+)")
FIELD = re.compile(r"^\s*-?\s*(repoURL|path|targetRevision|chart):\s*[\"']?([^\"'\s#]*)")
LIST_ITEM = re.compile(r"^\s*-\s+[\"']?([^\"'\s#]+)")
ALLOW_SECRET = "check-gitops: allow-plain-secret"


def git(repo, *args):
    """Run a read-only Git command and return its standard output."""
    result = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True, check=False)
    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or f"git {' '.join(args)} failed")
    return result.stdout


def normalize_url(url):
    """Turn git@host:owner/repo(.git) and https://host/owner/repo(.git) into host/owner/repo."""
    url = url.strip()
    url = re.sub(r"^git@([^:]+):", r"\1/", url)
    url = re.sub(r"^[a-z+]+://([^@/]+@)?", "", url)
    return re.sub(r"\.git/?$", "", url).rstrip("/").lower()


def documents(text):
    """Split a YAML file into documents: list of (first line number, lines)."""
    docs, current, start = [], [], 1
    for number, line in enumerate(text.splitlines(), 1):
        if re.match(r"^---\s*$", line):
            if current:
                docs.append((start, current))
            current, start = [], number + 1
        else:
            current.append(line)
    if current:
        docs.append((start, current))
    return docs


def kustomize_images(repo, names):
    """Image names whose tag or digest is set by an images: entry of any kustomization."""
    found = set()
    for name in names:
        if os.path.basename(name) not in ("kustomization.yaml", "kustomization.yml"):
            continue
        try:
            with open(os.path.join(repo, name), encoding="utf-8", errors="replace") as handle:
                text = handle.read()
        except OSError:
            continue
        section, current = None, None
        for line in text.splitlines():
            match = TOP_KEY.match(line)
            if match:
                section = match.group(1)
                continue
            if section != "images":
                continue
            item = re.match(r"^\s*-?\s*name:\s*[\"']?([^\"'\s#]+)", line)
            if item:
                current = item.group(1)
            elif current and re.match(r"^\s*(newTag|digest|newName):", line):
                found.add(current)
    return found


def pinned_elsewhere(repo, names):
    """Image repositories pinned (tag or digest) somewhere in the repository, for example by an
    overlay patch: an untagged base image of the same repository is then not reported."""
    found = set()
    for name in names:
        if not name.endswith((".yaml", ".yml")):
            continue
        try:
            with open(os.path.join(repo, name), encoding="utf-8", errors="replace") as handle:
                lines = handle.read().splitlines()
        except OSError:
            continue
        for line in lines:
            match = IMAGE.match(line)
            if not match:
                continue
            image = match.group(1)
            last = image.rsplit("/", 1)[-1]
            if "@sha256:" in image or (":" in last and not last.endswith(":latest")):
                found.add(image.split("@")[0].rsplit(":", 1)[0] if ":" in last else image.split("@")[0])
    return found


def check_document(path, start, lines, repo, own_urls, pinned_images, errors, warnings):
    top = {}
    for line in lines:
        match = TOP_KEY.match(line)
        if match:
            top[match.group(1)] = match.group(2)
    kind = top.get("kind", "").strip("\"'")
    api = top.get("apiVersion", "")
    where = f"{path}:{start}"

    if kind == "Secret" and api.strip("\"'") == "v1" and ("data" in top or "stringData" in top):
        if ".example." in os.path.basename(path):
            pass
        elif any(ALLOW_SECRET in line for line in lines):
            warnings.append(f"{where}: plain Secret allowed by an explicit comment")
        else:
            errors.append(f"{where}: plain Secret with data or stringData; use the repository's secret mechanism")

    for number, line in enumerate(lines, start):
        match = IMAGE.match(line)
        if match:
            image = match.group(1)
            if "@sha256:" in image:
                continue
            name = image.rsplit("/", 1)[-1]
            if image.split(":")[0] in pinned_images or image in pinned_images:
                continue
            if ":" not in name or name.endswith(":latest"):
                warnings.append(f"{path}:{number}: image \"{image}\" has no pinned tag")

    if kind in ("Application", "ApplicationSet") and api.startswith("argoproj.io/"):
        fields = {}
        for line in lines:
            match = FIELD.match(line)
            if match and match.group(1) not in fields:
                fields[match.group(1)] = match.group(2)
        repo_url = fields.get("repoURL", "")
        source_path = fields.get("path", "")
        if repo_url and normalize_url(repo_url) in own_urls and source_path and kind == "Application":
            if not os.path.isdir(os.path.join(repo, source_path)):
                errors.append(f"{where}: Application path \"{source_path}\" does not exist in this repository")
        if "chart" in fields and fields.get("targetRevision", "") in ("", "HEAD", "*"):
            warnings.append(f"{where}: Helm chart \"{fields['chart']}\" has an unpinned targetRevision")


def check_kustomization(path, text, repo, errors):
    base = os.path.dirname(os.path.join(repo, path))
    section = None
    for number, line in enumerate(text.splitlines(), 1):
        match = TOP_KEY.match(line)
        if match:
            section = match.group(1)
            continue
        if section not in ("resources", "components"):
            continue
        item = LIST_ITEM.match(line)
        if item:
            target = item.group(1)
            if re.match(r"^[a-z+]+://|^github\.com/|^git@", target):
                continue
            if not os.path.exists(os.path.join(base, target)):
                errors.append(f"{path}:{number}: {section} entry \"{target}\" does not exist")


def main():
    parser = argparse.ArgumentParser(description="Check the YAML manifests of a GitOps repository.")
    parser.add_argument("--repo", default=".", help="Git repository path (default: current directory)")
    parser.add_argument("--since", help="only check YAML files changed since this revision")
    parser.add_argument("--exclude", default="", help="path prefixes to skip, comma-separated")
    options = parser.parse_args()
    excludes = [p.strip() for p in options.exclude.split(",") if p.strip()]

    try:
        repo = git(options.repo, "rev-parse", "--show-toplevel").strip()
        if options.since:
            git(repo, "rev-parse", "--verify", "--quiet", f"{options.since}^{{commit}}")
            names = set(git(repo, "diff", "--name-only", options.since).splitlines())
            names |= set(git(repo, "ls-files", "--others", "--exclude-standard").splitlines())
        else:
            names = set(git(repo, "ls-files").splitlines())
        remotes = git(repo, "remote", "-v").split()
    except RuntimeError as error:
        print(f"ERROR  {error}")
        sys.exit(2)

    own_urls = {normalize_url(word) for word in remotes if "/" in word or ":" in word}
    files = sorted(
        name for name in names
        if name.endswith((".yaml", ".yml"))
        and not any(name.startswith(prefix) for prefix in excludes)
        and os.path.isfile(os.path.join(repo, name))
    )
    if not files:
        print("No YAML file to check.")
        sys.exit(0)

    tracked = git(repo, "ls-files").splitlines() + files
    pinned_images = kustomize_images(repo, tracked) | pinned_elsewhere(repo, tracked)
    error_count = warning_count = 0
    for name in files:
        with open(os.path.join(repo, name), encoding="utf-8", errors="replace") as handle:
            text = handle.read()
        errors, warnings = [], []
        for number, line in enumerate(text.splitlines(), 1):
            if re.match(r"^ *\t", line):
                errors.append(f"{name}:{number}: tab character in indentation")
        for start, lines in documents(text):
            check_document(name, start, lines, repo, own_urls, pinned_images, errors, warnings)
        if os.path.basename(name) in ("kustomization.yaml", "kustomization.yml"):
            check_kustomization(name, text, repo, errors)
        for detail in errors:
            print(f"ERROR  {detail}")
        for detail in warnings:
            print(f"WARN   {detail}")
        error_count += len(errors)
        warning_count += len(warnings)

    print(f"\n{len(files)} YAML file(s) checked: {error_count} error(s), {warning_count} warning(s).")
    sys.exit(1 if error_count else 0)


if __name__ == "__main__":
    main()
