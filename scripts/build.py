#!/usr/bin/env python3
"""Validate data/ and generate every published file from it.

    python scripts/build.py           write the generated files
    python scripts/build.py --check   fail if they are out of date (used in CI)

Generated: cti-bookmarks.html, cti-bookmarks-console.html, docs/ROLES.md and the
index section of README.md. Standard library only.
"""
from __future__ import annotations

import html
import json
import re
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
STAMP = "1789689600"  # Fixed, so that rebuilding unchanged data changes nothing.
EXPOSURES = {"shared", "active"}
INDEX_START, INDEX_END = "<!-- index:start -->", "<!-- index:end -->"
SECTION_INTRO = {
    "Operational": "Active campaigns, live feeds, and day-to-day situational awareness.",
    "Tactical": "Detection, hunting, and how specific techniques work.",
    "Strategic": "Landscape trends, geopolitics, governance, and running a CTI programme.",
    "Tools": "Analysis platforms, grouped by what they do.",
}


def read(path: str) -> str:
    return (ROOT / path).read_text(encoding="utf-8")


def load() -> dict:
    templates = {}
    for path in sorted((ROOT / "templates").glob("*.md")):
        first = path.read_text(encoding="utf-8").splitlines()[0]
        templates[path.stem] = first.removeprefix("# ").strip()
    return {
        "pillars": json.loads(read("data/bookmarks.json"))["pillars"],
        "kinds": json.loads(read("data/kinds.json")),
        "roles": json.loads(read("data/roles.json"))["roles"],
        "templates": templates,
    }


def validate(d: dict) -> list[str]:
    errors: list[str] = []
    role_ids = {r["id"] for r in d["roles"]}
    urls: list[str] = []
    formerly: list[str] = []
    used_roles: set[str] = set()
    link_keys = {"name", "url", "blurb", "kind", "roles", "exposure", "formerly"}

    for p in d["pillars"]:
        if p["name"] not in SECTION_INTRO:
            errors.append(f"unknown pillar {p['name']!r}")
        for c in p["categories"]:
            where = f"{p['name']} / {c['name']}"
            if not c["links"]:
                errors.append(f"{where}: no links")
            if c["kind"] not in d["kinds"]:
                errors.append(f"{where}: unknown kind {c['kind']!r}")
            if not c["roles"]:
                errors.append(f"{where}: needs at least one role")
            for r in set(c["roles"]) - role_ids:
                errors.append(f"{where}: unknown role {r!r}")
            for link in c["links"]:
                at = f"{where}: {link.get('name')!r}"
                for key in ("name", "url", "blurb"):
                    if not str(link.get(key, "")).strip():
                        errors.append(f"{at}: missing {key}")
                for key in set(link) - link_keys:
                    errors.append(f"{at}: unknown field {key!r}")
                url = link.get("url", "")
                if urlsplit(url).scheme not in ("http", "https") or not urlsplit(url).hostname:
                    errors.append(f"{at}: bad URL {url!r}")
                if "&amp;" in url or re.search(r"\s", url):
                    errors.append(f"{at}: URL must be raw, not HTML-escaped, with no spaces")
                if "kind" in link and link["kind"] not in d["kinds"]:
                    errors.append(f"{at}: unknown kind {link['kind']!r}")
                for r in set(link.get("roles", [])) - role_ids:
                    errors.append(f"{at}: unknown role {r!r}")
                if link.get("exposure") not in EXPOSURES | {None}:
                    errors.append(f"{at}: exposure must be one of {sorted(EXPOSURES)}")
                urls.append(url)
                formerly += link.get("formerly", [])
                used_roles |= set(c["roles"]) | set(link.get("roles", []))

    for url, n in Counter(u.rstrip("/") for u in urls).items():
        if n > 1:
            errors.append(f"duplicate URL ({n}x): {url}")
    for url in set(formerly) & set(urls):
        errors.append(f"'formerly' URL is still listed: {url}")
    for r in d["roles"]:
        if r["id"] not in used_roles:
            errors.append(f"role {r['id']!r} has no bookmarks")
        for s in r["start"]:
            if s["url"] not in urls:
                errors.append(f"role {r['id']!r}: starter link is not a bookmark: {s['url']}")
        for t in r["templates"]:
            if t not in d["templates"]:
                errors.append(f"role {r['id']!r}: no templates/{t}.md")
    return errors


def resolve(d: dict) -> list[dict]:
    """Apply folder defaults so that every link carries its own kind, roles and host."""
    order = [r["id"] for r in d["roles"]]
    starters: dict[str, set[str]] = {}
    for r in d["roles"]:
        for s in r["start"]:
            starters.setdefault(s["url"], set()).add(r["id"])
    out = []
    for p in d["pillars"]:
        cats = []
        for c in p["categories"]:
            links = []
            for link in c["links"]:
                roles = set(c["roles"]) | set(link.get("roles", [])) | starters.get(link["url"], set())
                item = {
                    "name": link["name"],
                    "url": link["url"],
                    "host": urlsplit(link["url"]).hostname.removeprefix("www."),
                    "blurb": link["blurb"],
                    "kind": link.get("kind", c["kind"]),
                    "roles": [r for r in order if r in roles],
                }
                item.update({k: link[k] for k in ("exposure", "formerly") if k in link})
                links.append(item)
            cats.append({"name": c["name"], "links": links})
        out.append({"name": p["name"], "categories": cats})
    return out


def script_json(value: object) -> str:
    # "</script>" inside a string would otherwise end the script block.
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def build_console(d: dict, pillars: list[dict]) -> str:
    page = read("src/console.html")
    parts = {
        "/*__IOC__*/": read("src/ioc.js").rstrip(),
        "/*__DATA__*/": script_json(pillars),
        "/*__KINDS__*/": script_json(d["kinds"]),
        "/*__ROLES__*/": script_json(d["roles"]),
        "/*__TEMPLATES__*/": script_json(d["templates"]),
    }
    for marker, value in parts.items():
        if page.count(marker) != 1:
            raise SystemExit(f"src/console.html must contain {marker} exactly once")
        page = page.replace(marker, value)
    return page


def build_bookmarks(d: dict) -> str:
    lines = [
        "<!DOCTYPE NETSCAPE-Bookmark-file-1>",
        "<!-- GENERATED by scripts/build.py from data/. Do not edit by hand. -->",
        '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
        "<TITLE>Bookmarks</TITLE>",
        "<H1>Bookmarks</H1>",
        "<DL><p>",
    ]

    def folder(depth: int, name: str, body, extra: str = "") -> None:
        pad = "    " * depth
        lines.append(f'{pad}<DT><H3 ADD_DATE="{STAMP}" LAST_MODIFIED="{STAMP}"{extra}>{html.escape(name, quote=False)}</H3>')
        lines.append(f"{pad}<DL><p>")
        body(depth + 1)
        lines.append(f"{pad}</DL><p>")

    def entry(depth: int, link: dict, note: str) -> None:
        title = html.escape(f"{link['name']} \\\\ {note}", quote=False)
        lines.append(f'{"    " * depth}<DT><A HREF="{html.escape(link["url"])}" ADD_DATE="{STAMP}">{title}</A>')

    by_url = {l["url"]: l for p in d["pillars"] for c in p["categories"] for l in c["links"]}

    def root(depth: int) -> None:
        folder(depth, "Start Here (by Role)", roles)
        for p in d["pillars"]:
            folder(depth, p["name"], lambda n, p=p: [
                folder(n, c["name"], lambda m, c=c: [entry(m, l, l["blurb"]) for l in c["links"]])
                for c in p["categories"]])

    def roles(depth: int) -> None:
        for r in d["roles"]:
            folder(depth, r["name"], lambda n, r=r: [entry(n, by_url[s["url"]], s["why"]) for s in r["start"]])

    folder(1, "Bookmarks Bar", lambda n: folder(n, "Cyber Threat Intelligence", root), ' PERSONAL_TOOLBAR_FOLDER="true"')
    lines.append("</DL><p>")
    return "\n".join(lines) + "\n"


def build_roles(d: dict, pillars: list[dict]) -> str:
    links = [l for p in pillars for c in p["categories"] for l in c["links"]]
    by_url = {l["url"]: l for l in links}
    out = [
        "<!-- GENERATED by scripts/build.py from data/roles.json. Do not edit by hand. -->",
        "# Start here, by role", "",
        "Each role below has a short starter kit. In the console, choose the same role under **My role** to see every matching bookmark.", "",
        *[f"- [{r['name']}](#{re.sub(r'[^a-z0-9 -]', '', r['name'].lower().replace('/', '')).replace(' ', '-')})" for r in d["roles"]], "",
    ]
    for r in d["roles"]:
        count = sum(r["id"] in l["roles"] for l in links)
        out += [f"## {r['name']}", "", r["mission"], "", "**Questions to answer**", "", *[f"- {q}" for q in r["questions"]], "",
                "**Start with**", "", *[f"{i}. [{by_url[s['url']]['name']}]({s['url']}): {s['why']}" for i, s in enumerate(r["start"], 1)], "",
                "**Templates:** " + ", ".join(f"[{d['templates'][t]}](../templates/{t}.md)" for t in r["templates"]), "",
                f"{count} bookmarks in the console are tagged for this role.", ""]
    return "\n".join(out).rstrip() + "\n"


def build_readme(d: dict) -> str:
    text = read("README.md")
    if text.count(INDEX_START) != 1 or text.count(INDEX_END) != 1:
        raise SystemExit("README.md must contain one index:start and one index:end marker")
    body = []
    for p in d["pillars"]:
        body += [f"### {p['name']}", "", SECTION_INTRO[p["name"]], ""]
        body += [f"- **{c['name']} {c['emoji']}** ({len(c['links'])}): {c['about']}" for c in p["categories"]]
        body.append("")
    head, rest = text.split(INDEX_START)
    tail = rest.split(INDEX_END)[1]
    return f"{head}{INDEX_START}\n" + "\n".join(body).rstrip() + f"\n{INDEX_END}{tail}"


def main() -> int:
    check = sys.argv[1:] == ["--check"]
    if sys.argv[1:] and not check:
        print(__doc__)
        return 2
    d = load()
    errors = validate(d)
    if errors:
        print("\n".join(f"ERROR {e}" for e in errors))
        return 1
    pillars = resolve(d)
    outputs = {
        "cti-bookmarks.html": build_bookmarks(d),
        "cti-bookmarks-console.html": build_console(d, pillars),
        "docs/ROLES.md": build_roles(d, pillars),
        "README.md": build_readme(d),
    }
    stale = [p for p, text in outputs.items() if not (ROOT / p).exists() or read(p) != text]
    total = sum(len(c["links"]) for p in pillars for c in p["categories"])
    if check:
        if stale:
            print("Out of date: " + ", ".join(stale) + "\nRun: python scripts/build.py")
            return 1
        print(f"OK: {total} links, {len(d['roles'])} roles, generated files up to date")
        return 0
    for p in stale:
        (ROOT / p).write_text(outputs[p], encoding="utf-8", newline="\n")
    print(f"{total} links, {len(d['roles'])} roles. Updated: {', '.join(stale) or 'nothing'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
