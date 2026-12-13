#!/usr/bin/env python3
"""Refresh local CSS/JS content hashes in index.html before committing."""

import argparse
import hashlib
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "index.html"

# Match only local CSS/JS src/href attributes, preserving their quote style.
# Leave external scripts and other query parameters untouched.
ASSET = re.compile(
    r"(?P<start>\b(?:src|href)\s*=\s*)(?P<quote>['\"])(?P<path>\./assets/(?:css|js)/[A-Za-z0-9_./-]+\.(?:css|js))"
    r"(?:\?v=[A-Za-z0-9_.-]+)?(?P=quote)"
)


def refresh(html):
    def replace(match):
        path = match["path"]
        asset = ROOT / path
        # Normalize text line endings for Git's LF/CRLF checkout conversion.
        digest = hashlib.sha256(asset.read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:16]
        quote = match["quote"]
        return f'{match["start"]}{quote}{path}?v={digest}{quote}'

    return ASSET.sub(replace, html)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if asset versions are stale; do not write")
    args = parser.parse_args()
    try:
        original = INDEX.read_bytes().decode("utf-8")
        updated = refresh(original)
    except (OSError, UnicodeError) as exc:
        print(f"Asset versioning failed: {exc}", file=sys.stderr)
        return 1
    if updated == original:
        print("Asset versions are up to date.")
        return 0
    if args.check:
        print("Stale asset versions. Run: python tools/update_asset_versions.py", file=sys.stderr)
        return 1
    INDEX.write_bytes(updated.encode("utf-8"))
    print("Updated CSS and JavaScript content hashes in index.html.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
