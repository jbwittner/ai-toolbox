#!/usr/bin/env python3
"""Structural check of diagram SVG files.

Usage:
  python3 check_svg.py [--lang <code>] [--allow-placeholders] <file.svg>...
  --lang                expected xml:lang value on the root (for example fr or en).
  --allow-placeholders  accept [[...]] placeholders (to check the templates themselves).

Errors (exit code 1):
  - malformed XML, root element is not an SVG element
  - missing viewBox, width or height
  - missing xml:lang, or a value other than --lang
  - missing or empty <title> / <desc>, or not referenced by aria-labelledby
  - duplicate id, or a url(#id) / href="#id" reference to an unknown id
  - marker without markerUnits="userSpaceOnUse"
  - <script>, <foreignObject>, @import, or any href or style url() other than #id or data:
  - leftover [[...]] placeholder (unless --allow-placeholders)
Warnings (reported, exit code unchanged):
  - missing role="img" on the root
  - width outside 1400 to 1600, or not in pixels
  - font size below 16 (attribute or style, in px; em and % are not checked)

Exit code: 0 if every file passes, 1 if a file has an error, 2 on a usage error.
Standard library only. Reads the files and changes nothing.
"""
import argparse
import re
import sys
import xml.etree.ElementTree as ET

SVG_NS = "http://www.w3.org/2000/svg"
XML_LANG = "{http://www.w3.org/XML/1998/namespace}lang"
XLINK_HREF = "{http://www.w3.org/1999/xlink}href"
URL_REF = re.compile(r"url\(\s*#([^)\s]+)\s*\)")
EXTERNAL = re.compile(r"(https?:)?//", re.IGNORECASE)
STYLE_URL = re.compile(r"url\(\s*['\"]?([^'\")\s]+)", re.IGNORECASE)
STYLE_FONT_SIZE = re.compile(r"font-size\s*:\s*([0-9.]+)(px)?\s*(;|$)", re.IGNORECASE)
PLACEHOLDER = re.compile(r"\[\[[^\]]*\]\]")
MIN_WIDTH, MAX_WIDTH = 1400, 1600
MIN_FONT_SIZE = 16


def local(tag):
    """Return the tag name without its namespace."""
    return tag.rsplit("}", 1)[-1]


def number(value):
    """Return the number of a plain or px attribute value, or None for other units (em, %)."""
    match = re.fullmatch(r"\s*([0-9.]+)\s*(px)?\s*", value or "")
    return float(match.group(1)) if match else None


def check_file(path, lang, allow_placeholders):
    """Return (errors, warnings) for one SVG file."""
    errors, warnings = [], []
    try:
        tree = ET.parse(path)
    except (ET.ParseError, OSError) as error:
        return [f"cannot parse XML: {error}"], warnings
    root = tree.getroot()
    if root.tag != f"{{{SVG_NS}}}svg":
        return [f"root element is {root.tag}, expected an SVG element in the {SVG_NS} namespace"], warnings

    for attribute in ("viewBox", "width", "height"):
        if not root.get(attribute):
            errors.append(f"missing {attribute} on the root")
    width = number(root.get("width"))
    if root.get("width") and width is None:
        warnings.append(f"width \"{root.get('width')}\" is not in pixels")
    elif width is not None and not MIN_WIDTH <= width <= MAX_WIDTH:
        warnings.append(f"width is {width:g}, recommended {MIN_WIDTH} to {MAX_WIDTH}")

    root_lang = root.get(XML_LANG)
    if not root_lang:
        errors.append("missing xml:lang on the root")
    elif lang and root_lang != lang and not (allow_placeholders and PLACEHOLDER.fullmatch(root_lang)):
        errors.append(f"xml:lang is \"{root_lang}\", expected \"{lang}\"")
    if root.get("role") != "img":
        warnings.append("missing role=\"img\" on the root")

    children = {local(child.tag): child for child in root}
    labelled_by = (root.get("aria-labelledby") or "").split()
    for name in ("title", "desc"):
        element = children.get(name)
        if element is None or not "".join(element.itertext()).strip():
            errors.append(f"missing or empty <{name}> as a direct child of the root")
        elif not element.get("id") or element.get("id") not in labelled_by:
            errors.append(f"<{name}> needs an id listed in aria-labelledby on the root")

    ids, references = {}, []
    for element in root.iter():
        name = local(element.tag)
        if name in ("script", "foreignObject"):
            errors.append(f"<{name}> is not allowed")
        if name == "marker" and element.get("markerUnits") != "userSpaceOnUse":
            errors.append(f"marker \"{element.get('id')}\" needs markerUnits=\"userSpaceOnUse\"")
        if name == "style" and element.text and ("@import" in element.text or EXTERNAL.search(element.text)):
            errors.append("<style> loads an external resource")
        element_id = element.get("id")
        if element_id:
            ids[element_id] = ids.get(element_id, 0) + 1
        font_size = number(element.get("font-size"))
        if font_size is not None and font_size < MIN_FONT_SIZE:
            warnings.append(f"font-size {font_size:g} on <{name}> is below {MIN_FONT_SIZE}")
        for key, value in element.attrib.items():
            references.extend(URL_REF.findall(value))
            if key in ("href", XLINK_HREF):
                if value.startswith("#"):
                    references.append(value[1:])
                elif not value.startswith("data:"):
                    errors.append(f"reference \"{value}\" is not allowed: only #id or data: (no local, file, remote or javascript link)")
            if key == "style":
                for target in STYLE_URL.findall(value):
                    if target.startswith("#"):
                        references.append(target[1:])
                    elif not target.startswith("data:"):
                        errors.append(f"style loads \"{target}\": only #id or data: are allowed")
                for size in STYLE_FONT_SIZE.findall(value):
                    if float(size[0]) < MIN_FONT_SIZE:
                        warnings.append(f"font-size {size[0]} in a style attribute is below {MIN_FONT_SIZE}")
            if not allow_placeholders and PLACEHOLDER.search(value):
                errors.append(f"placeholder left in attribute {local(key)}: \"{value}\"")
        if not allow_placeholders:
            for text in (element.text, element.tail):
                if text and PLACEHOLDER.search(text):
                    errors.append(f"placeholder left in text: \"{text.strip()}\"")

    for element_id, count in ids.items():
        if count > 1:
            errors.append(f"id \"{element_id}\" is used {count} times")
    for reference in sorted(set(references)):
        if reference not in ids:
            errors.append(f"reference to unknown id \"{reference}\"")
    return errors, warnings


def main():
    parser = argparse.ArgumentParser(description="Structural check of diagram SVG files.")
    parser.add_argument("files", nargs="+", help="SVG files to check")
    parser.add_argument("--lang", help="expected xml:lang value (for example fr or en)")
    parser.add_argument("--allow-placeholders", action="store_true",
                        help="accept [[...]] placeholders (to check the templates)")
    options = parser.parse_args()

    failed = 0
    for path in options.files:
        errors, warnings = check_file(path, options.lang, options.allow_placeholders)
        status = "ERROR" if errors else ("WARN" if warnings else "OK")
        print(f"{status:6} {path}")
        for detail in errors + warnings:
            print(f"       - {detail}")
        failed += bool(errors)
    print(f"\n{len(options.files)} file(s) checked, {failed} with errors.")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
