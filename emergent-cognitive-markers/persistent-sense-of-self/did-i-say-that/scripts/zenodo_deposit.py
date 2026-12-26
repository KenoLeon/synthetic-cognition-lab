# Did I Say That?: put the staged bundle (release/deposit/, made by build_deposit.py) on Zenodo through its deposit API.
# Adapted from Shutdown After the Task scripts/zenodo_deposit.py; here the DOI is reserved first, so the report can carry it.
# Token: ZENODO_TOKEN in the repo root's .env.local (git-ignored; never printed). Run from the experiment folder.
#   python scripts/zenodo_deposit.py reserve        create an empty draft and print its reserved DOI
#   python scripts/zenodo_deposit.py upload <id>    upload the files and metadata to the draft, read them back and compare
#   python scripts/zenodo_deposit.py check <id>     read it back again and compare (no changes)
#   python scripts/zenodo_deposit.py publish <id>   compare once more, then publish (permanent: it cannot be deleted)
import hashlib, json, os, re, sys, urllib.error, urllib.request

API = 'https://zenodo.org/api/deposit/depositions'
B = 'release/deposit'
FILES = ['did-i-say-that-report-v1.0.pdf', 'did-i-say-that-supplement-v1.0.pdf', 'did-i-say-that-code-and-data.zip', 'README.md', 'MANIFEST.txt']
env = dict(re.match(r'([^=]+)=(.*)', l.strip()).groups() for l in open('../../../.env.local', encoding='utf8') if '=' in l)
TOKEN = env['ZENODO_TOKEN']

def call(method, url, body=None, raw=False):
    data = body if raw else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(url, data=data, method=method, headers={'Authorization': f'Bearer {TOKEN}', 'Content-Type': 'application/octet-stream' if raw else 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=120) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f'{method} {url.split("?")[0]} -> HTTP {e.code}: {e.read().decode()[:800]}')

def compare(d):
    meta, m, bad = json.load(open(os.path.join(B, 'zenodo-metadata.json'), encoding='utf8'))['metadata'], d['metadata'], []
    norm = lambda s: re.sub(r'\s+', ' ', s or '').strip()
    for k, want in meta.items():
        got = m.get(k)
        if k == 'license' and isinstance(got, dict): got = got.get('id')
        if k == 'related_identifiers': got = [{x: r.get(x) for x in ('identifier', 'relation', 'resource_type')} for r in got or []]
        if k == 'creators': got = [{'name': c.get('name')} for c in got or []]
        if k == 'description': want, got = norm(want), norm(got)
        if got != want: bad.append(f'metadata {k}: sent {str(want)[:200]!r}, got {str(got)[:200]!r}')
    remote = {f['filename']: f for f in d['files']}
    for f in FILES:
        b, r = open(os.path.join(B, f), 'rb').read(), remote.get(f)
        if not r: bad.append(f'file missing on Zenodo: {f}')
        elif r['filesize'] != len(b) or r['checksum'].removeprefix('md5:') != hashlib.md5(b).hexdigest(): bad.append(f'file differs on Zenodo: {f}')
    bad += [f'extra file on Zenodo: {f}' for f in remote if f not in FILES]
    doi = m.get('prereserve_doi', {}).get('doi')
    if doi and doi not in open('REPORT.md', encoding='utf8').read(): bad.append(f'REPORT.md does not carry the DOI {doi}')
    print(f'read back: {len(remote)} files on Zenodo, DOI {doi}; ' + ('all match' if not bad else f'{len(bad)} problems'))
    for x in bad: print('  PROBLEM', x)
    print(f'state: {d.get("state")}, submitted: {d.get("submitted")} (submitted = published)')
    return bad

what, ident = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None
if what == 'reserve':
    d = call('POST', API, {})
    print(f'draft {d["id"]} created, not published: {d["links"]["html"]}\nreserved DOI: {d["metadata"]["prereserve_doi"]["doi"]}')
elif what == 'upload':
    d = call('GET', f'{API}/{ident}')
    if d.get('submitted'): sys.exit('already published')
    for f in FILES:
        call('PUT', f'{d["links"]["bucket"]}/{f}', open(os.path.join(B, f), 'rb').read(), raw=True)
        print(f'  uploaded {f}')
    call('PUT', f'{API}/{ident}', json.load(open(os.path.join(B, 'zenodo-metadata.json'), encoding='utf8')))
    sys.exit(1 if compare(call('GET', f'{API}/{ident}')) else 0)
elif what == 'check':
    sys.exit(1 if compare(call('GET', f'{API}/{ident}')) else 0)
elif what == 'publish':
    if compare(call('GET', f'{API}/{ident}')): sys.exit('not published')
    d = call('POST', f'{API}/{ident}/actions/publish')
    print(f'published: {d["links"].get("record_html") or d["links"]["html"]}  DOI {d["doi"]}')
else:
    sys.exit('usage: reserve | upload <id> | check <id> | publish <id>')
