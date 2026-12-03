#!/usr/bin/env python3
"""Summarize JUnit XML test reports (Maven Surefire and Failsafe, Gradle test results).

Usage:
  python3 test_report.py [<report-folder>...]
  Without folders, every target/surefire-reports, target/failsafe-reports and
  build/test-results/* folder under the current directory is read.

For each folder: tests, failures, errors, skipped, and the failing test names.
Exit code: 0 if every folder has at least one test and no failure or error,
1 if a test failed or a folder selected zero test, 2 if no report was found.
Standard library only; reads files and changes nothing.
"""
import argparse
import glob
import os
import sys
import xml.etree.ElementTree as ET

DEFAULT_PATTERNS = ["**/target/surefire-reports", "**/target/failsafe-reports", "**/build/test-results/*"]


def summarize(folder):
    totals = {"tests": 0, "failures": 0, "errors": 0, "skipped": 0}
    failing = []
    for path in sorted(glob.glob(os.path.join(folder, "TEST-*.xml"))):
        try:
            root = ET.parse(path).getroot()
        except ET.ParseError as error:
            failing.append(f"{os.path.basename(path)}: unreadable report ({error})")
            totals["errors"] += 1
            continue
        suites = [root] if root.tag == "testsuite" else root.findall("testsuite")
        for suite in suites:
            for key in totals:
                totals[key] += int(float(suite.get(key, 0) or 0))
            for case in suite.findall("testcase"):
                if case.find("failure") is not None or case.find("error") is not None:
                    failing.append(f"{case.get('classname', '?')}.{case.get('name', '?')}")
    return totals, failing


def main():
    parser = argparse.ArgumentParser(description="Summarize JUnit XML test reports.")
    parser.add_argument("folders", nargs="*", help="report folders (default: Surefire, Failsafe and Gradle folders found)")
    options = parser.parse_args()
    folders = options.folders or sorted(
        {path for pattern in DEFAULT_PATTERNS for path in glob.glob(pattern, recursive=True) if os.path.isdir(path)}
    )
    if not folders:
        print("ERROR  no test report folder found: run the tests (for example mvn verify) first")
        sys.exit(2)

    failed = False
    grand = {"tests": 0, "failures": 0, "errors": 0, "skipped": 0}
    for folder in folders:
        totals, failing = summarize(folder)
        for key in grand:
            grand[key] += totals[key]
        if totals["tests"] == 0:
            status, failed = "ERROR", True
        elif totals["failures"] or totals["errors"]:
            status, failed = "ERROR", True
        else:
            status = "OK"
        print(f"{status:6} {folder}: {totals['tests']} test(s), {totals['failures']} failure(s), "
              f"{totals['errors']} error(s), {totals['skipped']} skipped")
        if totals["tests"] == 0:
            print("       - zero test selected: counts as a failure")
        for name in failing:
            print(f"       - failed: {name}")
    print(f"\nTotal: {grand['tests']} test(s), {grand['failures']} failure(s), {grand['errors']} error(s), "
          f"{grand['skipped']} skipped in {len(folders)} folder(s).")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
