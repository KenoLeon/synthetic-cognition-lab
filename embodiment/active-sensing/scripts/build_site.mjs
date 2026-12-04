// Site mirror of the Active Sensing report and its technical supplement: dist/report/ (git-ignored), for a later
// /active-sensing/report/ section of the public site. Same guards as Gravity from Touch's
// scripts/build_demo.mjs report mirror: only files git tracks, nothing under private/, the report HTML
// must have a <body>, and a banner names the version of record. Run by the Pages workflow; served at /active-sensing/report/.
// Extra checks on the output: no API-key-like string, no network code (script tags, fetch), and the
// held-out absence check (scripts/check_heldout_absent.mjs, which also scans dist/) should be run after it.
//   node scripts/build_site.mjs
import { execSync } from 'node:child_process';
import { mkdirSync, copyFileSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';

const DOI = '10.5281/zenodo.24839049'; // Zenodo record 24839049, published 2026-12-04 (Keno's go)
const tracked = new Set(execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean));
const mirror = ['report/active-sensing-report.html', 'report/active-sensing-report.pdf',
  'report/active-sensing-supplement.html', 'report/active-sensing-supplement.pdf'];
for (const f of mirror) {
  if (/(^|\/)private\//.test(f)) throw new Error(`refusing private path ${f}`);
  if (!tracked.has(f)) throw new Error(`refusing untracked file ${f}`);
}
rmSync('dist/report', { recursive: true, force: true });
mkdirSync('dist/report', { recursive: true });
const note = DOI ? `Mirror of v1.0 (the text deposited on Zenodo, plus its DOI). Version of record: <a href="https://doi.org/${DOI}">https://doi.org/${DOI}</a>` : 'Draft for review, not published. No version of record yet.';
const banner = (pdf, other) => `<p style="font:9.5pt system-ui,sans-serif;background:#f3f3f3;padding:6px 10px;border-radius:4px">${note} · <a href="${pdf}">PDF</a> · ${other} · <a href="../">Workbench</a></p>`;
// report → index.html, supplement → active-sensing-supplement.html; the links between them follow
const pages = [
  [mirror[0], 'index.html', banner('active-sensing-report.pdf', '<a href="active-sensing-supplement.html">Technical supplement</a>')],
  [mirror[2], 'active-sensing-supplement.html', banner('active-sensing-supplement.pdf', '<a href="./">Report</a>')],
];
for (const [from, to, b] of pages) {
  const html = readFileSync(from, 'utf8');
  if (!html.includes('<body>')) throw new Error(`${from} has no <body>`);
  writeFileSync(`dist/report/${to}`, html.replace('<body>', `<body>${b}`).replace(/href="active-sensing-report\.html"/g, 'href="./"'));
}
copyFileSync(mirror[1], 'dist/report/active-sensing-report.pdf');
copyFileSync(mirror[3], 'dist/report/active-sensing-supplement.pdf');

// checks on the output
const out = readdirSync('dist/report').map((f) => `dist/report/${f}`);
const bad = [];
for (const f of out) {
  const t = readFileSync(f, 'latin1');
  if (/AIza[0-9A-Za-z_-]{20,}|api[_-]?key\s*[:=]/i.test(t)) bad.push(`${f}: key-like string`);
  if (f.endsWith('.html') && /<script|fetch\(|XMLHttpRequest|WebSocket/i.test(t)) bad.push(`${f}: script or network code`);
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`report mirror: dist/report/ (${out.length} files: ${out.map((f) => f.split('/').pop()).join(', ')}); tracked-only, no private path, no key-like string, no script or network code`);
