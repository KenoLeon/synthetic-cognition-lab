#!/usr/bin/env python3
"""Build the public lab page and keep the track READMEs' experiment lists in sync.

Run from the repo root:  python scripts/build-lab-page.py
The page is written by hand in site/ (index.html, style.css, img/, fonts/); edit it there. This script
copies site/ to dist/lab/ (git-ignored), and rewrites each track README's experiments list (between
<!-- experiments: ... --> and <!-- /experiments -->) from LAB.md's "### Live" and "### Coming up" tables.
Publish gate:            python scripts/build-lab-page.py --check
  writes nothing; exits 1 and lists:
  - every TODO-KENO in README.md, LAB.md, the track READMEs and site/index.html;
  - every visible '—' Public line and every stale README experiments list;
  - every experiment in LAB.md's "### Live" table whose name or lab-site links are missing from the page;
  - every broken internal link (scripts/check-links.py).
  Before a deploy, also run:  python scripts/check-links.py --external
Public line "hidden" -> the row is skipped everywhere. The Archived table is never read.
"""
import pathlib
import re
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
OUT = ROOT / "dist" / "lab"
PAGE = "site/index.html"
SITE_URL = "https://kenoleon.github.io/synthetic-cognition-lab/"
TRACKS = [("Embodiment", "embodiment"), ("Emergent Cognitive Markers", "emergent-cognitive-markers")]
LAB_FILE = "LAB.md"
CARD_TABLES = ["### Live", "### Coming up"]
CARD_COLUMNS = ["Experiment", "Track", "Stage", "Public line"]  # required columns
OPTIONAL_COLUMNS = ["Links"]  # appended to the Public line in track READMEs
EXPERIMENTS_BLOCK = re.compile(r"(<!--\s*experiments:.*?-->)(.*?)(<!--\s*/experiments\s*-->)", re.S)


def read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def plain(text):
    """Cell text without Markdown links: '[Embodiment](embodiment/README.md)' -> 'Embodiment'."""
    return re.sub(r"\[([^\]]+)\]\([^)\s]+\)", r"\1", text).strip()


def split_row(line):
    return [c.strip() for c in line.strip().strip("|").split("|")]


def card_rows(lab, tables=None):
    rows = []
    for heading in tables or CARD_TABLES:
        m = re.search(rf"^{re.escape(heading)}\s*$", lab, flags=re.M)
        if not m:
            sys.exit(f"{LAB_FILE}: missing table heading '{heading}'")
        start = m.start()
        block = lab[start:].split("\n")[1:]
        table = []
        for line in block:
            if line.startswith("#"):
                break
            if line.strip().startswith("|"):
                table.append(line)
        if not table:
            continue  # e.g. "None for now."
        header = split_row(table[0])
        idx = {name: header.index(name) for name in CARD_COLUMNS}  # ValueError if a column is missing
        idx.update({name: header.index(name) for name in OPTIONAL_COLUMNS if name in header})
        for line in table[2:]:
            cells = split_row(line)
            row = {name: cells[i] for name, i in idx.items()}
            row["Track"] = plain(row["Track"])  # the Track cell may link to the track README
            links = row.pop("Links", "")
            if links and row["Public line"] not in ("—", "-", "") and row["Public line"].lower() != "hidden":
                row["Public line"] = f"{row['Public line']} {links}"
            rows.append(row)
    return rows


def readme_list(rows, track, folder):
    """The track README's experiments list (Markdown), from the same rows as the cards."""
    lines = []
    for r in rows:
        if r["Track"] != track or r["Public line"].lower() == "hidden":
            continue
        name = plain(r["Experiment"])
        slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
        found = sorted(p for p in (ROOT / folder).rglob(slug) if p.is_dir() and "node_modules" not in p.parts)
        label = f"[{name}]({found[0].relative_to(ROOT / folder).as_posix()}/)" if found else name
        line = "" if r["Public line"] in ("—", "-", "") else f" — {r['Public line']}"
        lines.append(f"- **{label}** · {r['Stage']}{line}")
    return "\n".join(lines) if lines else "No public experiments yet."


def synced_readme(name, folder, rows):
    """(current, synced) text of the track README."""
    md = read(f"{folder}/README.md")
    new, n = EXPERIMENTS_BLOCK.subn(lambda m: f"{m.group(1)}\n{readme_list(rows, name, folder)}\n{m.group(3)}", md)
    if n != 1:
        sys.exit(f"{folder}/README.md: expected one experiments block (start and end markers), found {n}")
    return md, new


def build():
    rows = card_rows(read(LAB_FILE))
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(SITE, OUT)
    for n, f in TRACKS:
        old, new = synced_readme(n, f, rows)
        if new != old:
            with open(ROOT / f / "README.md", "w", encoding="utf-8", newline="\n") as fh:
                fh.write(new)
            print(f"updated {f}/README.md experiments list")
    files = sum(1 for p in OUT.rglob("*") if p.is_file())
    print(f"wrote {OUT.relative_to(ROOT).as_posix()}/: {files} files copied from site/")


CONTENT_FILES = ["README.md", LAB_FILE, *[f"{folder}/README.md" for _, folder in TRACKS], PAGE]


def check():
    """Publish gate (see the top of this file). Exit 1 if anything is listed."""
    problems = []
    for rel in CONTENT_FILES:
        for n, line in enumerate(read(rel).split("\n"), 1):
            if "TODO-KENO" in line:
                problems.append(f"{rel}:{n}: {line.strip()}")
    lab, page = read(LAB_FILE), read(PAGE)
    rows = card_rows(lab)
    for r in rows:
        if r["Public line"].lower() != "hidden" and r["Public line"] in ("—", "-", ""):
            problems.append(f"{LAB_FILE}: Public line is '—' for {r['Experiment']} ({r['Track']})")
    for r in card_rows(lab, ["### Live"]):
        if r["Public line"].lower() == "hidden":
            continue
        name = plain(r["Experiment"])
        if name not in page:
            problems.append(f"{PAGE}: '{name}' is Live in {LAB_FILE} but not on the page")
        for url in re.findall(r"\]\((" + re.escape(SITE_URL) + r"[^)]+)\)", r["Public line"]):
            if f'href="{url}"' not in page:
                problems.append(f"{PAGE}: no link to {url} ({name})")
    for n, f in TRACKS:
        old, new = synced_readme(n, f, rows)
        if new != old:
            problems.append(f"{f}/README.md: experiments list is out of date with {LAB_FILE} (run the build)")
    links = subprocess.run([sys.executable, str(ROOT / "scripts" / "check-links.py")], cwd=ROOT,
                           capture_output=True, text=True, encoding="utf-8")
    problems += [line for line in links.stdout.split("\n") if line.startswith("FAIL")]
    for p in problems:
        print(p)
    print(f"check: {len(problems)} item(s) to fix before publishing")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252 and mangle "—"
    check() if "--check" in sys.argv[1:] else build()
