#!/usr/bin/env python3
"""Fail the build on patterns that become XSS or a committed Supabase key.

Run from the repository root:

    python scripts/security/check.py

innerHTML assignments that already exist are listed in
scripts/security/innerhtml-baseline.txt. A new assignment fails this check.
"""
from __future__ import annotations

import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASELINE = Path(__file__).resolve().parent / "innerhtml-baseline.txt"
CODE_SUFFIXES = {".js", ".mjs", ".html", ".yml", ".yaml", ".py", ".j2"}
JS_URL_SUFFIXES = {".js", ".mjs", ".html", ".yml", ".yaml", ".j2"}
SKIP_DIRS = {".git", "ai-daily", "node_modules", ".venv"}

EVAL_RE = re.compile(r"\beval\s*\(")
FUNCTION_RE = re.compile(r"\bnew\s+Function\s*\(")
WRITE_RE = re.compile(r"\bdocument\.write\s*\(")
JS_URL_RE = re.compile(r"(?:^|[^A-Za-z])javascript\s*:", re.I)
INNER_RE = re.compile(r"\.innerHTML\s*\+?=")
CONFIG_RE = re.compile(r"(url|anonKey)\s*:\s*\"([^\"]*)\"")


def iter_code():
    for path in ROOT.rglob("*"):
        if not path.is_file():
            continue
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        if path.suffix.lower() not in CODE_SUFFIXES:
            continue
        if path == Path(__file__).resolve():
            continue
        yield path


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def inner_sites():
    """Count identical innerHTML lines per file, and remember one location."""
    counts: Counter[str] = Counter()
    where: dict[str, str] = {}
    for path in iter_code():
        text = path.read_text(encoding="utf-8", errors="replace")
        name = rel(path)
        for lineno, line in enumerate(text.splitlines(), 1):
            stripped = line.strip()
            if not INNER_RE.search(stripped):
                continue
            key = f"{name}\t{stripped}"
            counts[key] += 1
            where.setdefault(key, f"{name}:{lineno}")
    return counts, where


def load_baseline() -> Counter[str]:
    counts: Counter[str] = Counter()
    if not BASELINE.exists():
        return counts
    for raw in BASELINE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        count, key = line.split("\t", 1)
        counts[key] = int(count)
    return counts


def check_banned() -> list[str]:
    errors = []
    rules = (
        (
            EVAL_RE,
            "eval() runs a string as code. Untrusted text becomes code execution. Call a function instead.",
        ),
        (
            FUNCTION_RE,
            "new Function() runs a string as code. Untrusted text becomes code execution. Call a function instead.",
        ),
        (
            WRITE_RE,
            "document.write() parses a string as HTML. Untrusted text becomes XSS. Use DOM APIs instead.",
        ),
        (
            JS_URL_RE,
            "A javascript: URL runs script when the browser navigates to it. Use an http(s) URL or a relative path.",
        ),
    )
    for path in iter_code():
        text = path.read_text(encoding="utf-8", errors="replace")
        for lineno, line in enumerate(text.splitlines(), 1):
            for pattern, reason in rules:
                if pattern is JS_URL_RE and path.suffix.lower() not in JS_URL_SUFFIXES:
                    continue
                if pattern.search(line):
                    errors.append(f"{rel(path)}:{lineno}: {reason}")
    return errors


def check_inner() -> list[str]:
    current, where = inner_sites()
    known = load_baseline()
    errors = []
    for key, count in sorted(current.items()):
        if count <= known[key]:
            continue
        _path, code = key.split("\t", 1)
        errors.append(
            f"{where[key]}: innerHTML parses the string as HTML, so unescaped data becomes XSS. "
            f"This line is not in the reviewed baseline ({code}). "
            "Use textContent or DOM APIs. If the HTML is static or escaped, regenerate "
            "scripts/security/innerhtml-baseline.txt with --write-baseline after review."
        )
    return errors


def check_supabase() -> list[str]:
    path = ROOT / "weight" / "supabase-config.js"
    text = path.read_text(encoding="utf-8")
    filled = [name for name, value in CONFIG_RE.findall(text) if value.strip()]
    if not filled:
        return []
    return [
        "weight/supabase-config.js has a Supabase URL or key in git. "
        "Set SUPABASE_URL and SUPABASE_ANON_KEY in the environment and run "
        "scripts/weight/write-supabase-config.py locally. Do not commit the result. "
        "The previous key is still in git history and must be rotated."
    ]


def write_baseline() -> None:
    counts, _where = inner_sites()
    lines = [f"{counts[key]}\t{key}" for key in sorted(counts)]
    header = (
        "# count<TAB>path<TAB>source line\n"
        "# Line numbers are omitted so an edit above an existing use does not fail the check.\n"
        "# A new or repeated innerHTML line fails until this file is regenerated after review.\n"
    )
    BASELINE.write_text(header + "\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
    print(f"Wrote {len(lines)} innerHTML lines to {BASELINE.relative_to(ROOT)}")


def main() -> int:
    if "--write-baseline" in sys.argv:
        write_baseline()
        return 0
    errors = check_banned() + check_inner() + check_supabase()
    if errors:
        print("Security check failed:", file=sys.stderr)
        for error in errors:
            print(f"- {error}", file=sys.stderr)
        return 1
    print("Security check passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
