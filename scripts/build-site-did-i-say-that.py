"""Build the Did I Say That? section of the public site: dist/did-i-say-that/ (git-ignored).

  /did-i-say-that/                    a short landing page (DOI, report, workbench, data)
  /did-i-say-that/report/             mirror of report v1.0, with a banner naming the DOI as the version of record
  /did-i-say-that/report/supplement.html   mirror of the technical supplement; both PDFs are next to them

The workbench (/did-i-say-that/workbench/) is built afterwards, into the same folder, by workbench/build.mjs in the experiment.

Follows scripts/build-site-shutdown-after-the-task.py: every file is read from git at HEAD, so only committed files are
published. Standard library only. Run from the repo root:  python scripts/build-site-did-i-say-that.py
"""
import os, shutil, subprocess, sys

EXP = "emergent-cognitive-markers/persistent-sense-of-self/did-i-say-that"
OUT = os.path.join("dist", "did-i-say-that")
DOI = "https://doi.org/10.5281/zenodo.25668549"
GITHUB = f"https://github.com/KenoLeon/synthetic-cognition-lab/blob/master/{EXP}"


def show(path):
    return subprocess.run(["git", "show", f"HEAD:{EXP}/{path}"], capture_output=True, check=True).stdout


def write(path, data):
    dst = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    open(dst, "wb").write(data if isinstance(data, bytes) else data.encode("utf-8"))


shutil.rmtree(OUT, ignore_errors=True)
for name, page, other in [("report", "index.html", '<a href="supplement.html">Technical supplement</a>'),
                          ("supplement", "supplement.html", '<a href="./">Report</a>')]:
    pdf = f"did-i-say-that-{name}.pdf"
    write(f"report/{pdf}", show(f"report/{pdf}"))
    text = show(f"report/did-i-say-that-{name}.html").decode("utf-8")
    if "<body>" not in text or "{{" in text or "<script" in text or DOI not in text:
        sys.exit(f"{name}: no <body>, an unfilled blank, a script, or no DOI")
    banner = (f'<p style="font:9.5pt system-ui,sans-serif;background:#f3f3f3;padding:6px 10px;border-radius:4px">'
              f'Mirror of v1.0. Version of record: <a href="{DOI}">{DOI}</a> · <a href="{pdf}">PDF</a> · {other} · '
              f'<a href="../../">Lab page</a></p>')
    # on the site, the report and the supplement link to each other's mirror
    for md, target in [("SUPPLEMENT.md", "supplement.html"), ("REPORT.md", "./")]:
        text = text.replace(f'href="{GITHUB}/{md}"', f'href="{target}"')
    write(f"report/{page}", text.replace("<body>", f"<body>{banner}", 1))

write("index.html", f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Did I Say That?</title><style>
body{{margin:0;background:#fbfaf7;color:#1d1d1b;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}}
main{{max-width:720px;margin:0 auto;padding:32px 16px}}h1{{font-size:24px;margin:0 0 4px}}p{{margin:0 0 12px}}a{{color:#2f5d8a}}
@media (prefers-color-scheme: dark){{body{{background:#151514;color:#eceae4}}a{{color:#8ab4de}}}}
</style></head><body><main>
<h1>Did I Say That?</h1>
<p>Synthetic Cognition Lab · Emergent Cognitive Markers · Persistent sense of self</p>
<p>Does a model catch a changed reply as often in a chat called its own as in one called another assistant's? One small model, one wording.</p>
<p><a href="{DOI}">Report v1.0 (version of record, Zenodo)</a> · <a href="report/">Report on this site</a> · <a href="report/supplement.html">Technical supplement</a> · <a href="{GITHUB}/README.md">Code and data</a> · <a href="../">Lab page</a></p>
<p><a href="workbench/">Workbench: see the 80 cases, and what the model answered</a></p>
</main></body></html>
""")
print(f"built {OUT}: {sum(len(f) for _, _, f in os.walk(OUT))} files from git HEAD")
