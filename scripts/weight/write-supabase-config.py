#!/usr/bin/env python3
"""Write weight/supabase-config.js from the environment.

Reads SUPABASE_URL and SUPABASE_ANON_KEY. The publishable key is what the
browser is allowed to see; a secret key (sb_secret_) is refused.

Do not commit the file this writes. The copy in git must stay empty.
The security check fails the build if a value is committed.
"""
from __future__ import annotations

import base64
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / "weight" / "supabase-config.js"


def is_secret_key(key: str) -> bool:
    """True for a Supabase secret or service-role credential."""
    if key.startswith("sb_secret_") or "service_role" in key:
        return True
    parts = key.split(".")
    if len(parts) < 2:
        return False
    payload = parts[1] + "=" * (-len(parts[1]) % 4)
    try:
        decoded = base64.urlsafe_b64decode(payload).decode("utf-8", "replace")
    except (ValueError, UnicodeError):
        return False
    return "service_role" in decoded


def main() -> int:
    url = os.environ.get("SUPABASE_URL", "").strip()
    key = os.environ.get("SUPABASE_ANON_KEY", "").strip()
    if not url or not key:
        print("Set SUPABASE_URL and SUPABASE_ANON_KEY. Neither value is written when missing.", file=sys.stderr)
        return 1
    if is_secret_key(key):
        print("SUPABASE_ANON_KEY looks like a Supabase secret key. Use the publishable key only.", file=sys.stderr)
        return 1
    if not url.startswith("https://") or "supabase.co" not in url:
        print("SUPABASE_URL must be the https project URL from the Supabase dashboard.", file=sys.stderr)
        return 1
    body = (
        "window.SUPABASE_CONFIG = "
        + json.dumps({"url": url, "anonKey": key}, ensure_ascii=True)
        + ";\n"
    )
    TARGET.write_text(body, encoding="utf-8")
    print(f"Wrote {TARGET.relative_to(ROOT)}. Do not commit this file.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
