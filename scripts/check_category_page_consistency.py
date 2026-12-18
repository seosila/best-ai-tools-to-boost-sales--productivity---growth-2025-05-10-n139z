#!/usr/bin/env python3
"""Compatibility entrypoint for the redesigned multilingual category validator."""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
if __name__ == "__main__":
    try:
        sys.exit(subprocess.run(
            ["node", str(ROOT / "scripts/check-category-page-consistency.cjs")],
            cwd=ROOT, check=False,
        ).returncode)
    except FileNotFoundError:
        sys.exit("ERROR: Node.js is required for category validation.")
