// Active Sensing report and technical supplement: check every number in report/active-sensing-report.md and
// report/active-sensing-supplement.md against the committed source files, then render HTML and PDF for each (same Markdown subset, style and PDF route as Gravity from Touch's
// scripts/build_report.mjs; copied, because that script runs on import and can't be imported).
//   node scripts/build_report.mjs [--no-pdf]
// Number check: every number in the prose (outside links, URLs and code) must appear in a source file:
//   - "a/b" or "a of b" must appear as "a/b" or "a of b";
//   - any other number must appear as a token (0.76 also matches 0.760);
//   - labels (Q3, H1a, B4, k = 1 …), dates and the 95% interval convention are skipped.
// Exit 1 on any number not found.
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const DOCS = ['report/active-sensing-report', 'report/active-sensing-supplement'];
const SOURCES = [
  ...readdirSync('eval/report-run').filter((f) => f.endsWith('.md')).map((f) => `eval/report-run/${f}`),
  'design.md', 'HISTORY.md', 'prompt-template.md', 'eval/scripted/rapier-second-orientation.md', 'eval/b4/push-map.md',
  '../reading-notes/active-sensing-prior-art.md', '../gravity-from-touch/report/gravity-from-touch-report.md',
];
const src = SOURCES.map((f) => readFileSync(f, 'utf8')).join('\n').replace(/\u2009/g, ' ');

let failed = false;
for (const OUT of DOCS) {
const md = readFileSync(`${OUT}.md`, 'utf8');
// ---- number check
let prose = md.replace(/\]\([^)]*\)/g, ']').replace(/<https?:[^>]*>/g, '').replace(/`[^`]*`/g, '');
const SKIP = [/\b(?:Q[d345]|H\d[a-z]?(?:\([iv]+\))?|B[1-4]|A\d{1,2}|v\d(?:\.\d)+)\b/g, /\b20\d\d-\d\d-\d\d\b/g, /95% (?:interval|intervals)/g,
  /gemini-3\.5-flash-lite/g, /\bAmendment [1-3]\b|\bamendments? [1-3](?:–[1-3])?\b/gi, /\bk = 1\b/g];
for (const re of SKIP) prose = prose.replace(re, ' ');
const has = (re) => re.test(src);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fails = [], checked = [];
// fractions first ("a/b", "a of b", "a of the b"), then removed
prose = prose.replace(/\b(\d+)\s*(?:\/|of(?: the)?)\s*(\d+)\b/g, (m, a, b) => {
  checked.push(m);
  if (!has(new RegExp(`(?<![\\d.])${a}\\s*(?:/|of(?: the)?)\\s*${b}(?![\\d.])`))) fails.push(m);
  return ' ';
});
// ranges "a–b" (with % or ° or units after)
prose = prose.replace(/\b(\d+(?:\.\d+)?)–(\d+(?:\.\d+)?)/g, (m) => {
  checked.push(m);
  if (!has(new RegExp(`(?<![\\d.])${esc(m)}(?![\\d])`))) fails.push(m);
  return ' ';
});
for (const m of prose.matchAll(/(?<![\w.])(\d+(?:[.,]\d+)?)(?![\w])/g)) {
  const n = m[1].replace(',', '');
  checked.push(n);
  const pat = n.includes('.') ? `${esc(n)}0*` : esc(n);
  if (!has(new RegExp(`(?<![\\d.])${pat}(?![\\d])`))) fails.push(`${n}  …${prose.slice(Math.max(0, m.index - 30), m.index + 20).replace(/\s+/g, ' ')}…`);
}
if (fails.length) { for (const f of fails) console.error(`${OUT}.md: not found in sources: ${f}`); failed = true; continue; }
console.log(`${OUT}.md number check: ${checked.length} numbers, all found in ${SOURCES.length} source files`);

// ---- HTML (small Markdown subset: headings, paragraphs, lists, tables, links, emphasis, code)
const h = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => h(s)
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, t, u) => `<a href="${u.replace(/^(active-sensing-(?:report|supplement))\.md$/, '$1.html')}">${t}</a>`)
  .replace(/&lt;(https?:[^&]+)&gt;/g, '<a href="$1">$1</a>')
  .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
const body = [];
for (const b of md.split(/\n\s*\n/)) {
  const t = b.trim(); if (!t) continue;
  const hd = /^(#{1,3}) (.*)$/.exec(t);
  if (hd) { body.push(`<h${hd[1].length}>${inline(hd[2])}</h${hd[1].length}>`); continue; }
  if (t.startsWith('|')) {
    const rows = t.split('\n').filter((l) => !/^\|\s*-/.test(l)).map((l) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
    body.push(`<table><thead><tr>${rows[0].map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
    continue;
  }
  if (/^- /.test(t)) { body.push(`<ul>${t.split(/\n(?=- )/).map((li) => `<li>${inline(li.replace(/^- /, '').replace(/\n\s*/g, ' '))}</li>`).join('')}</ul>`); continue; }
  body.push(`<p>${inline(t.replace(/\n/g, ' '))}</p>`);
}
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${h(/^# (.*)$/m.exec(md)?.[1] ?? 'Active Sensing')}</title><style>
@page{size:A4;margin:18mm 18mm 18mm 18mm}
body{font:11pt/1.45 Georgia,"Times New Roman",serif;color:#111;max-width:760px;margin:24px auto;padding:0 16px}
h1{font:600 22pt/1.2 system-ui,sans-serif;margin:0 0 4px}h2{font:600 13pt/1.3 system-ui,sans-serif;margin:18px 0 6px;border-bottom:1px solid #ccc;padding-bottom:2px}
p,li{margin:0 0 6px}ul{padding-left:20px;margin:0 0 8px}table{border-collapse:collapse;width:100%;margin:6px 0 10px;font-size:9.5pt}
th,td{border-bottom:1px solid #ddd;padding:3px 6px;text-align:left;vertical-align:top}th{border-bottom:1.5px solid #888}
code{font:9pt ui-monospace,Consolas,monospace;background:#f3f3f3;padding:0 3px}a{color:#1a5fb4}
</style></head><body>${body.join('\n')}</body></html>`;
writeFileSync(`${OUT}.html`, html);

// ---- PDF (Edge or Chrome headless), with a page count
if (!process.argv.includes('--no-pdf')) {
  const browsers = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter((b) => existsSync(b));
  if (!browsers.length) console.log('no Edge/Chrome found; PDF skipped (HTML written)');
  else {
    const profile = resolve('report/.pdf-profile');
    const started = Date.now();
    execFileSync(browsers[0], ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--user-data-dir=${profile}`, '--virtual-time-budget=5000', `--print-to-pdf=${resolve(`${OUT}.pdf`)}`, `file:///${resolve(`${OUT}.html`).replace(/\\/g, '/')}`], { stdio: 'ignore' });
    const fresh = () => existsSync(`${OUT}.pdf`) && statSync(`${OUT}.pdf`).mtimeMs >= started - 1000 && statSync(`${OUT}.pdf`).size > 0;
    for (let i = 0; i < 300 && !fresh(); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    if (!fresh()) throw new Error(`PDF not written within 30 s: ${OUT}.pdf`);
    const pages = (readFileSync(`${OUT}.pdf`, 'latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;
    console.log(`wrote ${OUT}.html and .pdf (${pages} pages)`);
  }
}
}
if (failed) process.exit(1);
