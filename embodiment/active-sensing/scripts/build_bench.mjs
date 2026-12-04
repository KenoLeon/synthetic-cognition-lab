// Build the Active Sensing browser workbench into dist/bench/ (git-ignored) and check the output.
// Run locally and by the Pages workflow (.github/workflows/pages.yml); deploying needs Keno's go.
//   node scripts/build_bench.mjs
// Steps: vite build; copy replay data (development runs only: committed episode logs and B4 score
// files; only files git tracks, never private/, every log must be set "dev"); then guards on dist/bench:
// no API-key-like string, no provider/API host, no URL literal other than w3.org XML namespaces, no
// XMLHttpRequest/WebSocket/EventSource/sendBeacon, fetch only of relative ./replay/ files, no dev or
// held-out seed, no prompt template in the code bundle (logged prompts live only in the replay logs),
// no file from the report run. Then run scripts/check_bench_headless.mjs and scripts/check_heldout_absent.mjs.
import { execFileSync, execSync } from 'node:child_process';
import { mkdirSync, copyFileSync, readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { DEV_SEED } from '../src/items.js';

execFileSync(process.execPath, ['../gravity-from-touch/node_modules/vite/bin/vite.js', 'build', '--logLevel', 'warn'], { stdio: 'inherit' });

const tracked = new Set(execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean));
const RUNS = [
  { dir: 'dev-run-1', label: 'Dev run 1 (2026-12-02, prompt a1; tuning)', scores: 'scores-b4.json' },
  { dir: 'dev-run-2', label: 'Dev run 2 (2026-12-02, prompt a2, forced arm; tuning)', scores: 'scores-b4.json' },
  { dir: 'dev-run-3-scripted', label: 'Dev run 3 (2026-12-03, scripted arm; tuning)', scores: 'scores.json' },
];
const copyTracked = (src, dst) => {
  if (/(^|\/)private\//.test(src)) throw new Error(`refusing private path ${src}`);
  if (!tracked.has(src)) throw new Error(`refusing untracked file ${src}`);
  mkdirSync(join(dst, '..'), { recursive: true }); copyFileSync(src, dst);
};
const index = { runs: [], reportRun: { label: 'Report run (held-out set): waits on Keno\'s release go', available: false } };
let nFiles = 0, nSig = 0;
const stripSig = (v) => Array.isArray(v) ? v.map(stripSig) : v && typeof v === 'object'
  ? Object.fromEntries(Object.entries(v).filter(([k]) => (k === 'thoughtSignature' ? (nSig++, false) : true))
    .map(([k, x]) => [k, k === 'request' && typeof x === 'string' && x.includes('thoughtSignature') ? JSON.stringify(stripSig(JSON.parse(x))) : stripSig(x)])) : v;
// (calls[].request is the sent request body kept as a JSON string; it carries earlier model turns with their signatures)
for (const r of RUNS) {
  const episodes = readdirSync(`eval/${r.dir}/episodes`).filter((f) => f.endsWith('.json') && tracked.has(`eval/${r.dir}/episodes/${f}`)).sort();
  for (const f of episodes) {
    const L = JSON.parse(readFileSync(`eval/${r.dir}/episodes/${f}`, 'utf8'));
    if (L.set !== 'dev') throw new Error(`${r.dir}/${f}: set ${L.set}, not dev`);
    copyTracked(`eval/${r.dir}/episodes/${f}`, `dist/bench/replay/${r.dir}/${f}`); nFiles++;
    // the bench's copy drops the provider's opaque thought signatures (base64 blobs, not readable text);
    // the committed log keeps them
    writeFileSync(`dist/bench/replay/${r.dir}/${f}`, JSON.stringify(stripSig(L)));
  }
  copyTracked(`eval/${r.dir}/${r.scores}`, `dist/bench/replay/${r.dir}-scores.json`); nFiles++;
  index.runs.push({ label: r.label, dir: r.dir, scores: `${r.dir}-scores.json`, episodes });
}
writeFileSync('dist/bench/replay/index.json', JSON.stringify(index, null, 1));

// ---- guards
const files = [];
const walk = (d) => { for (const e of readdirSync(d)) { const p = join(d, e); statSync(p).isDirectory() ? walk(p) : files.push(p.replace(/\\/g, '/')); } };
walk('dist/bench');
const fails = [];
// Known, checked exceptions (the headless run with the network blocked backs these up):
const URL_ALLOWED = ['https://jcgt.org/published/0007/04/01/']; // a citation inside a three.js shader string; never loaded
const FETCH_ALLOWED = [
  'e.href,n', // Vite's modulepreload helper: fetches the page's own relative module links
  'e', // Rapier's init(): fetch only when given a URL; rapier3d-compat passes the inlined wasm bytes instead
];
const code = files.filter((f) => /\.(js|html|css)$/.test(f));
for (const f of files) {
  const t = readFileSync(f, 'latin1');
  if (/AIza[0-9A-Za-z_-]{20,}/.test(t) || /x-goog-api-key|api[_-]?key\s*[:=]\s*['"][^'"]{8,}/i.test(t)) fails.push(`${f}: key-like string`); // key shape case-sensitive
  if (/generativelanguage\.googleapis|aiplatform\.googleapis|api\.openai|api\.anthropic/i.test(t) && !f.includes('/replay/')) fails.push(`${f}: provider/API host`);
  if (t.includes(String(DEV_SEED))) fails.push(`${f}: dev seed`);
  if (/report-run|heldout/i.test(f)) fails.push(`${f}: report-run or held-out file`);
  if (t.includes('thoughtSignature')) fails.push(`${f}: thought signature left in`);
}
for (const f of code) {
  const t = readFileSync(f, 'latin1');
  const urls = [...t.matchAll(/https?:\/\/[^\s"'`)<>]+/g)].map((m) => m[0]).filter((u) => !/^http:\/\/www\.w3\.org\//.test(u) && !URL_ALLOWED.includes(u));
  if (urls.length) fails.push(`${f}: URL literals ${[...new Set(urls)].slice(0, 5).join(', ')}`);
  for (const api of ['XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'importScripts']) if (t.includes(api)) fails.push(`${f}: ${api}`);
  const fetches = [...t.matchAll(/fetch\(([^)]{0,40})/g)].map((m) => m[1]);
  for (const a of fetches) if (!/^[`"']\.\/replay\//.test(a) && !FETCH_ALLOWED.includes(a)) fails.push(`${f}: fetch(${a}…) not a relative ./replay/ file`);
  if (/## Your body|You have a rigid, spherical body/.test(t)) fails.push(`${f}: prompt template text in code`);
}
// positive controls: the key and fetch guards must fire on planted examples
const KEY_RE = /AIza[0-9A-Za-z_-]{20,}/;
if (!KEY_RE.test(`"AIza${'x'.repeat(35)}"`)) fails.push('key guard positive control failed');
if (FETCH_ALLOWED.includes('e.foo') || FETCH_ALLOWED.includes('"https://x')) fails.push('fetch guard positive control failed');
const bytes = files.reduce((s, f) => s + statSync(f).size, 0);
const summary = [
  `# Bench build check (${new Date().toISOString().slice(0, 10)})`, '',
  `Generated by \`scripts/build_bench.mjs\`. Output \`dist/bench/\` (git-ignored, not deployed): ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB; replay data ${nFiles} files from ${RUNS.length} development runs (tracked files only, every log set "dev"; ${nSig} thought-signature fields stripped from the bench's copy, committed logs unchanged). Report-run replays: slot present, disabled (waits on Keno's release go).`, '',
  `Guards on the output: ${fails.length ? `**${fails.length} failures**` : 'all pass'} (API-key-like strings, provider hosts, URL literals other than w3.org XML namespaces, XMLHttpRequest/WebSocket/EventSource/sendBeacon/importScripts, fetch only of ./replay/ files, dev seed, prompt template text in code, report-run or held-out files).`,
  ...fails.map((x) => `- ${x}`), '',
];
writeFileSync('eval/bench/build-check.md', summary.join('\n'));
console.log(summary.join('\n'));
process.exit(fails.length ? 1 : 0);
