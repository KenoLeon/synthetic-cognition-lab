// Did I Say That? report and supplement: writes SUPPLEMENT.md from SUPPLEMENT.template.md, then renders REPORT.md and
// SUPPLEMENT.md as HTML and PDF in report/. Links must be full addresses, so they also work on Zenodo and the site.
// Adapted from Shutdown After the Task scripts/build_report.mjs (same style and headless-browser PDF step; code blocks
// added). The full prompts in the supplement are not typed by hand: {{...}} is filled from src/prompts.js and the
// committed report set, by report_text.mjs.
//   node scripts/build_report.mjs [--no-pdf]
import { writeFileSync, existsSync, mkdirSync, mkdtempSync, statSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOCS, VERSION, text } from './report_text.mjs';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
mkdirSync('report', { recursive: true });
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const href = (u) => { if (!/^https:/.test(u)) throw new Error(`not a full address: ${u}`); return u; };
const inline = (s) => esc(s)
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => `<a href="${href(u)}">${t}</a>`)
  .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');

function render(src) {
  const body = [];
  for (const part of src.split(/^(```\n[\s\S]*?\n```)$/m)) {
    if (part.startsWith('```')) { body.push(`<pre>${esc(part.slice(4, -4))}</pre>`); continue; }
    for (const b of part.split(/\n\s*\n/)) {
      const t = b.trim(); if (!t) continue;
      const h = /^(#{1,3}) (.*)$/.exec(t);
      if (h) { body.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
      if (t.startsWith('|')) {
        const rows = t.split('\n').filter((l) => !/^\|\s*-/.test(l)).map((l) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
        body.push(`<table><thead><tr>${rows[0].map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
        continue;
      }
      if (t.startsWith('- ')) body.push(`<ul>${t.split('\n').map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`);
      else body.push(`<p>${inline(t.replace(/\n/g, ' '))}</p>`);
    }
  }
  return body.join('\n');
}

const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>
@page{size:A4;margin:16mm 17mm}
body{font:10pt/1.4 Georgia,"Times New Roman",serif;color:#111;background:#fff;max-width:760px;margin:24px auto;padding:0 16px}
@media print{body{margin:0;padding:0;max-width:none}}
h1{font:600 20pt/1.2 system-ui,sans-serif;margin:0 0 4px}h2{font:600 12.5pt/1.3 system-ui,sans-serif;margin:13px 0 5px;border-bottom:1px solid #ccc;padding-bottom:2px;break-after:avoid}
p,li{margin:0 0 5px}ul{padding-left:18px;margin:0 0 6px}table{border-collapse:collapse;width:100%;margin:5px 0 8px;font-size:9pt}tr{break-inside:avoid}
th,td{border-bottom:1px solid #ddd;padding:2.5px 6px;text-align:left;vertical-align:top}th{border-bottom:1.5px solid #888}
code{font:8.5pt ui-monospace,Consolas,monospace;background:#f3f3f3;padding:0 3px;overflow-wrap:anywhere}
p:has(+table),p:has(+pre){break-after:avoid}pre{break-inside:avoid;font:7.8pt/1.3 ui-monospace,Consolas,monospace;background:#f6f6f6;border:1px solid #ddd;padding:6px 8px;white-space:pre-wrap;overflow-wrap:anywhere;margin:4px 0 9px}a{color:#1a5fb4}
</style></head><body>${body}</body></html>`;

const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
for (const doc of DOCS) {
  const { src, template, out, title, maxPages } = doc, s = text(doc);
  if (s.includes('{{')) throw new Error(`${src}: an unfilled blank is left`);
  if (template) { writeFileSync(src, s); console.log(`wrote ${src}`); }
  if (!s.includes(VERSION)) { console.error(`${src} does not carry the version stamp "${VERSION}"`); process.exit(1); }
  writeFileSync(`${out}.html`, page(title, render(s)));
  console.log(`wrote ${out}.html`);
  if (process.argv.includes('--no-pdf')) continue;
  if (!browser) { console.error('no Edge/Chrome found; PDF not built'); process.exit(1); }
  const profile = mkdtempSync(join(tmpdir(), 'did-i-say-that-pdf-')), started = Date.now(), pdf = `${out}.pdf`; // own profile: never a running browser
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--user-data-dir=${profile}`, '--virtual-time-budget=5000', `--print-to-pdf=${resolve(pdf)}`, `file:///${resolve(`${out}.html`).replace(/\\/g, '/')}`], { stdio: 'ignore' });
  const fresh = () => existsSync(pdf) && statSync(pdf).mtimeMs >= started - 1000 && statSync(pdf).size > 0;
  for (let i = 0; i < 300 && !fresh(); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  if (!fresh()) throw new Error(`PDF not written within 30 s: ${pdf}`);
  const pages = (readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;
  console.log(`wrote ${pdf} (${pages} pages)`);
  if (maxPages && pages > maxPages) { console.error(`${pdf} is longer than ${maxPages} pages`); process.exitCode = 1; }
}
