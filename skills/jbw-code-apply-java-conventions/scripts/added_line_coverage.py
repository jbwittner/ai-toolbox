#!/usr/bin/env python3
"""Coverage of the lines added by a change, from JaCoCo XML reports and the Git diff.

Usage:
  python3 added_line_coverage.py --base <revision> [--reports <jacoco.xml>...]
                                 [--threshold 80] [--repo <path>] [--source-root src/main/java]
  --base        : revision the change is compared with (for example the merge base with main);
                  the diff covers commits, staged and unstaged changes, and untracked files.
  --reports     : JaCoCo XML reports, unit and integration combined (default: every
                  jacoco*.xml under target/site and build/reports in the repository).
  --threshold   : minimum percentage (default 80); compared exactly, no rounding.
  --source-root : production source folder name inside each module (default src/main/java).
  --branch-threshold : optional minimum percentage of covered branches on added lines;
                  branches are always reported, and only block when this is given.

An added line is executable if a report lists it; it is covered if any report counts a
covered instruction on it. Reports are matched to modules (the folder before target/ or
build/), so two modules with the same package and file name are not mixed. Result: numerator, denominator, percentage (truncated to two
decimals), report sources, diff reference, and the uncovered lines.
Exit code: 0 at or above the threshold, or no executable line added (not applicable);
1 below the threshold; 2 usage, Git or report error; 3 not verifiable (a changed source
file is missing from every report).
Standard library only; reads files and runs read-only Git commands.
"""
import argparse
import glob
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

HUNK = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@")


def git(repo, *args):
    result = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True, check=False)
    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or f"git {' '.join(args)} failed")
    return result.stdout


def added_lines(repo, base, source_root):
    """Map repository path -> set of added line numbers, for production Java files."""
    added = {}
    current = None
    for line in git(repo, "diff", "--unified=0", "--no-color", "--no-renames", "--no-ext-diff",
                    "--src-prefix=a/", "--dst-prefix=b/", base, "--", "*.java").splitlines():
        if line.startswith("+++ "):
            path = line[4:]
            current = path[2:] if path.startswith("b/") else None
            continue
        match = HUNK.match(line)
        if match and current:
            start, count = int(match.group(1)), int(match.group(2) or "1")
            added.setdefault(current, set()).update(range(start, start + count))
    for path in git(repo, "ls-files", "--others", "--exclude-standard", "--", "*.java").splitlines():
        with open(os.path.join(repo, path), encoding="utf-8", errors="replace") as handle:
            added[path] = set(range(1, sum(1 for _ in handle) + 1))
    marker = f"/{source_root.strip('/')}/"
    return {path: lines for path, lines in added.items() if marker in f"/{path}" and lines}


def source_key(path, source_root):
    """repository path -> (module, package path, file name); module is the folder before the source root."""
    module, relative = f"/{path}".split(f"/{source_root.strip('/')}/", 1)
    package, _, name = relative.rpartition("/")
    return module.strip("/"), package, name


def report_module(report, repo):
    """Module of a report: the folder before its target/ or build/ folder ('' at the root)."""
    relative = "/" + os.path.relpath(report, repo).replace(os.sep, "/")
    for marker in ("/target/", "/build/"):
        if marker in relative:
            return relative.split(marker, 1)[0].strip("/")
    return None


def load_reports(paths, repo):
    """(module, package, file) -> {line: [covered?, missed branches, covered branches]}, merged over
    all reports: a line is covered if any report covers it; covered branches is the highest count
    seen (reports do not say which branch, so unit and integration branches are not added up)."""
    lines = {}
    for path in paths:
        try:
            root = ET.parse(path).getroot()
        except (ET.ParseError, OSError) as error:
            raise RuntimeError(f"cannot read report {path}: {error}") from error
        module = report_module(path, repo)
        for package in root.iter("package"):
            for source in package.findall("sourcefile"):
                key = (module, package.get("name", ""), source.get("name", ""))
                entry = lines.setdefault(key, {})
                for line in source.findall("line"):
                    number = int(line.get("nr"))
                    covered = int(line.get("ci", "0")) > 0
                    total = int(line.get("mb", "0")) + int(line.get("cb", "0"))
                    branches = int(line.get("cb", "0"))
                    previous = entry.get(number, [False, total, 0])
                    entry[number] = [previous[0] or covered, max(previous[1], total), max(previous[2], branches)]
    return lines


def find_lines(coverage, key):
    """Report lines for a source file: same module first, then any report with no known module,
    then a unique match on package and file name."""
    module, package, name = key
    if (module, package, name) in coverage:
        return coverage[(module, package, name)]
    if (None, package, name) in coverage:
        return coverage[(None, package, name)]
    matches = [lines for (m, p, n), lines in coverage.items() if p == package and n == name]
    return matches[0] if len(matches) == 1 else None


def main():
    parser = argparse.ArgumentParser(description="Coverage of the lines added by a change.")
    parser.add_argument("--base", required=True, help="revision the change is compared with")
    parser.add_argument("--reports", nargs="*", help="JaCoCo XML reports (default: found in the repository)")
    parser.add_argument("--threshold", type=float, default=80.0, help="minimum percentage (default 80)")
    parser.add_argument("--repo", default=".", help="Git repository path (default: current directory)")
    parser.add_argument("--source-root", default="src/main/java", help="production source folder (default src/main/java)")
    parser.add_argument("--branch-threshold", type=float, help="optional minimum percentage of covered branches on added lines")
    options = parser.parse_args()

    try:
        repo = git(options.repo, "rev-parse", "--show-toplevel").strip()
        git(repo, "rev-parse", "--verify", "--quiet", f"{options.base}^{{commit}}")
        added = added_lines(repo, options.base, options.source_root)
        reports = options.reports or sorted(
            set(glob.glob(os.path.join(repo, "**", "target", "site", "**", "jacoco*.xml"), recursive=True))
            | set(glob.glob(os.path.join(repo, "**", "build", "reports", "**", "jacoco*.xml"), recursive=True))
        )
        if not reports:
            raise RuntimeError("no JaCoCo XML report found: run the tests with JaCoCo (for example mvn verify) or pass --reports")
        coverage = load_reports(reports, repo)
    except RuntimeError as error:
        print(f"ERROR  {error}")
        sys.exit(2)

    covered = executable = branches_total = branches_covered = 0
    uncovered, missing = [], []
    for path in sorted(added):
        lines = find_lines(coverage, source_key(path, options.source_root))
        if lines is None:
            missing.append(path)
            continue
        for number in sorted(added[path]):
            if number in lines:
                executable += 1
                line_covered, total, branch_hits = lines[number]
                branches_total += total
                branches_covered += branch_hits
                if line_covered:
                    covered += 1
                else:
                    uncovered.append(f"{path}:{number}")

    labels = [os.path.relpath(report, repo) for report in reports]
    print(f"Diff: {options.base} to working tree, {len(added)} production Java file(s) with added lines")
    print(f"Reports: {', '.join(labels)}")
    for path in missing:
        print(f"NOT VERIFIED  {path}: not in any report (file not compiled or not covered by the reports given)")
    if executable == 0:
        print("Coverage of added lines: not applicable (no executable line added)" if not missing
              else "Coverage of added lines: not verified")
        sys.exit(3 if missing else 0)

    percent = int(covered * 10000 / executable) / 100
    passed = covered * 100 >= options.threshold * executable
    print(f"Coverage of added lines: {covered}/{executable} = {percent:.2f} % "
          f"({'>=' if passed else '<'} {options.threshold:g} %)")
    for line in uncovered:
        print(f"       - not covered: {line}")
    branch_passed = True
    if branches_total:
        branch_percent = int(branches_covered * 10000 / branches_total) / 100
        print(f"Branches on added lines: {branches_covered}/{branches_total} = {branch_percent:.2f} %"
              + ("" if options.branch_threshold is None else f" (threshold {options.branch_threshold:g} %)"))
        if options.branch_threshold is not None:
            branch_passed = branches_covered * 100 >= options.branch_threshold * branches_total
    else:
        print("Branches on added lines: none")
    if missing:
        sys.exit(3)
    sys.exit(0 if passed and branch_passed else 1)


if __name__ == "__main__":
    main()
