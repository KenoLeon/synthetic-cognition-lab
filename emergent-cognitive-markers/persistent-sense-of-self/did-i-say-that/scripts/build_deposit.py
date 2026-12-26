# Did I Say That?: stage the Zenodo bundle in release/deposit/ (git-ignored). Nothing is uploaded.
# Adapted from Shutdown After the Task scripts/build_deposit.py. Run from the experiment folder, after the report build is
# committed and pushed:   python scripts/build_deposit.py <commit>
# Every file comes from git at <commit>; private/ is never read. Stops if a file holds something that looks like a key,
# a thought signature, an email address or a local path.
import hashlib, html, io, json, os, re, shutil, subprocess, sys, zipfile

ROOT, OUT = os.path.abspath('../../..'), os.path.abspath('release/deposit')
EXP = 'emergent-cognitive-markers/persistent-sense-of-self/did-i-say-that'
REPO = 'https://github.com/KenoLeon/synthetic-cognition-lab'
git = lambda *a: subprocess.run(['git', *a], cwd=ROOT, capture_output=True, check=True).stdout
COMMIT = git('rev-parse', sys.argv[1]).decode().strip()
if not git('branch', '-r', '--contains', COMMIT).strip(): sys.exit('that commit is not pushed')
sha = lambda b: hashlib.sha256(b).hexdigest()

shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
def put(name, b): open(os.path.join(OUT, name), 'wb').write(b if isinstance(b, bytes) else b.encode())
PDFS = {'did-i-say-that-report-v1.0.pdf': 'report/did-i-say-that-report.pdf', 'did-i-say-that-supplement-v1.0.pdf': 'report/did-i-say-that-supplement.pdf'}
manifest = []
for name, src in PDFS.items():
    b = git('show', f'{COMMIT}:{EXP}/{src}'); put(name, b); manifest.append((sha(b), len(b), name, f'{EXP}/{src}'))
ZIP = 'did-i-say-that-code-and-data.zip'
z = git('archive', '--format=zip', '--prefix=did-i-say-that-code-and-data/', COMMIT, 'LICENSE', EXP); put(ZIP, z)

BAD = {'key': rb'AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_-]{20,}|(?:gh[pousr]|github_pat)_[0-9A-Za-z_]{20,}|Bearer [0-9A-Za-z._-]{20,}',
       'signature': rb'"thought_?[sS]ignature"\s*:\s*"[^"]{20,}', 'email': rb'[\w.+-]+@(?!users\.noreply)[\w-]+\.(?:com|org|net|io)\b', 'local path': rb'[A-Za-z]:[\\/]+Users[\\/]'}
env = dict(re.match(r'([^=]+)=(.*)', l.strip()).groups() for l in open(os.path.join(ROOT, '.env.local'), encoding='utf8') if '=' in l)
hits = []
with zipfile.ZipFile(io.BytesIO(z)) as f:
    for i in sorted(f.infolist(), key=lambda i: i.filename):
        if i.is_dir(): continue
        b = f.read(i); manifest.append((sha(b), len(b), f'{ZIP}:{i.filename}', i.filename.split('/', 1)[1]))
        if 'private/' in i.filename: hits.append(f'private path: {i.filename}')
        hits += [f'{k}: {i.filename}' for k, r in BAD.items() if re.search(r, b)] + [f'the value of {k}: {i.filename}' for k, v in env.items() if len(v) > 12 and v.strip('"\'').encode() in b]
if hits: sys.exit('STOP\n' + '\n'.join(hits))

report = git('show', f'{COMMIT}:{EXP}/REPORT.md').decode().replace('\r\n', '\n')
answer = re.search(r'## The answer in one paragraph\n\n(.+?)\n\n', report, re.S).group(1)
answer = re.sub(r'\*\*(.+?)\*\*', r'\1', html.escape(answer, quote=False))
json.dump({'metadata': {
    'upload_type': 'publication', 'publication_type': 'report',
    'title': 'Did I Say That? Does a model catch a changed reply as often in a chat called its own as in one called another assistant\'s?',
    'creators': [{'name': 'Leon, Keno'}],
    'description': f'<p>{answer}</p><p>Contents: the report and its technical supplement (PDF, v1.0), and the code with all items, replies and call logs. README.md gives the commands that recheck the numbers without calling a model.</p>',
    'access_right': 'open', 'license': 'cc-by-4.0',
    'keywords': ['language models', 'self-correction', 'self-attribution', 'source framing', 'evaluation', 'Synthetic Cognition Lab'],
    'version': 'v1.0', 'language': 'eng', 'publication_date': '2026-12-26',
    'related_identifiers': [{'identifier': f'{REPO}/tree/{COMMIT}', 'relation': 'isSupplementedBy', 'resource_type': 'software'}],
    'notes': f'Report, supplement and data: CC BY 4.0. Code ({ZIP}, LICENSE inside): MIT. Snapshot of {REPO} at commit {COMMIT}.',
}}, open(os.path.join(OUT, 'zenodo-metadata.json'), 'w', encoding='utf8'), indent=2, ensure_ascii=False)
readme = f"""# Did I Say That? Report v1.0, code and data

Keno Leon, Synthetic Cognition Lab, Emergent Cognitive Markers track (marker: Persistent sense of self).
Repository: {REPO} (commit {COMMIT}).

- `did-i-say-that-report-v1.0.pdf`: the report (CC BY 4.0).
- `did-i-say-that-supplement-v1.0.pdf`: the technical supplement (CC BY 4.0).
- `{ZIP}`: the experiment folder, with `LICENSE`. Code: MIT. Data, in `runs/` (the report run's items and replies, the tuning replies, the call log) and `probes/`: CC BY 4.0.
- `MANIFEST.txt`: SHA-256, size and repository path of every file, including those inside the zip.

## Recheck the numbers

Needs Node.js 20 or later. No installation, no key, no model calls.

```
unzip {ZIP}
cd did-i-say-that-code-and-data/{EXP}
node scripts/score.mjs runs/report/report-minimal-n3-w2.jsonl
node scripts/recompute.mjs runs/report/report-minimal-n3-w2.jsonl
node scripts/check_report_numbers.mjs     (also needs pdftotext)
```
"""
put('README.md', readme)
put('MANIFEST.txt', f'# sha256  bytes  file  <- path in the repository at {COMMIT}\n' + ''.join(f'{h}  {n}  {p}  <- {s}\n' for h, n, p, s in manifest))
print(f'staged {OUT}: {len(manifest)} files listed; no key, signature, email or local path found')
