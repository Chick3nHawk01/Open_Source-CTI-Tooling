#!/usr/bin/env python3
"""Check every bookmark URL. Exits 1 only if a page is clearly gone.

Many CTI sites block automated clients, so 403, 429, timeouts and similar are
reported as "check by hand", never as dead.
"""
from __future__ import annotations

import concurrent.futures
import json
import socket
import ssl
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data" / "bookmarks.json"
UA = {
    "User-Agent": (
        "Mozilla/5.0 (compatible; OpenSourceCTIBookmarks-LinkCheck/2.0; "
        "+https://github.com/Chick3nHawk01/Open_Source-CTI-Tooling)"
    )
}
GONE = {404, 410}


def urls() -> list[str]:
    pillars = json.loads(DATA.read_text(encoding="utf-8"))["pillars"]
    return sorted({l["url"] for p in pillars for c in p["categories"] for l in c["links"]})


def fetch(url: str, method: str) -> tuple[str, str]:
    """Return (status, detail), where status is ok, gone or unsure."""
    try:
        req = urllib.request.Request(url, method=method, headers=UA)
        with urllib.request.urlopen(req, timeout=15, context=ssl.create_default_context()) as resp:
            return "ok", str(resp.status)
    except urllib.error.HTTPError as err:
        return ("gone" if err.code in GONE else "unsure"), f"HTTP {err.code}"
    except urllib.error.URLError as err:
        no_host = isinstance(err.reason, socket.gaierror) and err.reason.errno == socket.EAI_NONAME
        return ("gone" if no_host else "unsure"), str(err.reason)[:120]
    except Exception as err:  # e.g. a reset or a malformed response
        return "unsure", (str(err) or type(err).__name__)[:120]


def check(url: str) -> tuple[str, str, str]:
    status, detail = fetch(url, "HEAD")
    if status != "ok":  # Some servers reject HEAD or answer it wrongly.
        status, detail = fetch(url, "GET")
    if status == "gone":  # Overloaded sites can return a stray 404, so confirm it.
        time.sleep(10)
        status, second = fetch(url, "GET")
        if status != "gone":
            status, detail = "unsure", f"{detail}, then {second}"
    return url, status, detail


def main() -> int:
    todo = urls()
    print(f"Checking {len(todo)} URLs", file=sys.stderr)
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        results = list(pool.map(check, todo))
    for status, title in (("gone", "Gone: fix or remove"), ("unsure", "Check by hand")):
        rows = [r for r in results if r[1] == status]
        print(f"\n## {title} ({len(rows)})\n")
        for url, _, detail in rows:
            print(f"- {detail}: {url}")
    gone = sum(r[1] == "gone" for r in results)
    print(f"\n{sum(r[1] == 'ok' for r in results)} of {len(results)} responded normally.")
    return 1 if gone else 0


if __name__ == "__main__":
    sys.exit(main())
