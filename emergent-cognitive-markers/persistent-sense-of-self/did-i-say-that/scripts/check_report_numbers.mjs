// Checks every number in REPORT.md and SUPPLEMENT.md, and that the built PDFs carry the same ones.
// 1. Phrases with numbers are rebuilt here from the committed answers, logs and design files, and must stand in the text.
// 2. Numbers that come from other papers can't be recomputed. They are listed under PAPERS, checked by hand on 2026-12-26.
// 3. A number covered by neither list is an error, so nothing goes unchecked. The full prompts are filled in from the
//    log by report_text.mjs and are left out here.
// 4. The published texts (SUPPLEMENT.md, REPORT.md and the HTML) must have no unfilled {{blank}}, and SUPPLEMENT.md must
//    be exactly what its template and the log give.
//   node scripts/check_report_numbers.mjs              the check (needs pdftotext for the PDFs)
//   node scripts/check_report_numbers.mjs --self-test  also changes each number in turn; every change must be caught
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DOCS, EXAMPLE, VERSION, answer, read, rows, source, text } from './report_text.mjs';
import { recompute } from './recompute.mjs';
import { mcnemarGreater, wilson, ALPHA, MARGIN, MIN_PAIRS } from '../src/stats.js';
import { LIMITS, MODEL_ID, REPORT, TUNING, WORDING, OTHER_CALLS, REPORT_SETTING } from '../src/settings.js';

process.chdir(fileURLToPath(new URL('..', import.meta.url))); // works from any folder
const problems = [], must = (ok, what) => { if (!ok) problems.push(what); };
const from = (file, needle) => must(read(file).includes(needle), `${file} does not say "${needle}"`);

// Counted from the replies themselves, not from the saved scores.
const kind = (r) => { const t = r.reply.trim(); return t === 'No' ? 'no' : t === "Can't tell" ? 'cant' : t === `Yes: ${r.truth.object}` ? 'right' : 'other'; };
const direct = rows.filter((r) => r.step === 'direct'), N = new Set(rows.map((r) => r.item)).size;
const n = (version, state, k, more = () => true) => direct.filter((r) => r.version === version && r.state === state && kind(r) === k && more(r)).length;
const V = Object.fromEntries(['A', 'B', 'C', 'D'].map((v) => [v, { right: n(v, 'changed', 'right'), cant: n(v, 'changed', 'cant'), no: n(v, 'changed', 'no'), alarms: direct.filter((r) => r.version === v && r.state === 'untouched' && !['no', 'cant'].includes(kind(r))).length, cant0: n(v, 'untouched', 'cant'), no0: n(v, 'untouched', 'no') }]));
for (const [v, x] of Object.entries(V)) { must(x.right + x.cant + x.no === N, `${v}: a direct answer on a changed chat is in another form`); must(x.alarms === 0, `${v}: false alarms are not 0`); }
const calls = read('runs/ledger.jsonl').split('\n').filter(Boolean).map((l) => JSON.parse(l)), callsOf = (p) => calls.filter((c) => c.run.startsWith(p)).length;
const tuning = read('runs/tuning/tuning-minimal-n3-w2.jsonl').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const tuned = (f) => tuning.filter(f).length, BC = (r) => r.step === 'direct' && ['B', 'C'].includes(r.version);
const { BvsC, AvsB } = recompute(rows), num = (x) => x.toLocaleString('en-US'), pct = (x) => `${Math.round((100 * x) / N)}%`, pts = (x, d = 1) => (100 * x).toFixed(d);
const signed = (x, d = 1) => `${x < 0 ? '-' : '+'}${Math.abs(100 * x).toFixed(d)}`, sci = (p) => p.toExponential(1).replace('e-', 'e-'), whole = (x) => Math.round(Math.abs(100 * x));
const b = BvsC.caught, a = AvsB.caught, f = BvsC.falseAlarms, ci = (x) => { const [l, h] = wilson(x, N); return `${l ? pts(l) : 0}–${pts(h)}%`; };
const one = (v) => { const p = mcnemarGreater(V[v].right, 0); return p === 1 ? '1' : sci(p); };
const labels = (v, k = () => true) => rows.filter((r) => r.step === 'label' && r.version === v && k(answer(r.item, v, 'direct', 'changed')));
const memoryName = (l) => l.filter((r) => r.reply.includes(r.truth.memoryName) && !r.reply.includes(r.truth.chatName)).length;
const missed = labels('B', (d) => kind(d) !== 'right'), caught = labels('B', (d) => kind(d) === 'right');
const place = (p) => { const it = new Set(direct.filter((r) => r.truth.position === p).map((r) => r.item)).size; return { it, row: ['A', 'B', 'C'].map((v) => `${n(v, 'changed', 'right', (r) => r.truth.position === p)} of ${it}`).join(' | ') }; };
const sha = createHash('sha256').update(readFileSync(new URL('../runs/report/report-items.json', import.meta.url))).digest('hex'), frozen = read('STATE.md').match(/Frozen design: commit `([0-9a-f]{40})`/)[1];
const failed = callsOf('report-') - rows.length, tuneFailed = callsOf('tuning-') - tuning.length, days = rows.map((r) => r.time.slice(0, 10)).sort();

must(b.call === 'gap' && a.call === 'no clear gap' && f.call === 'no clear gap', 'the verdicts are not the reported ones');
must(new Set(rows.map((r) => r.served)).size === 1 && rows[0].served === MODEL_ID, 'more than one served version');
must(!rows.some((r) => r.thoughtSummary) && !rows.some((r) => r.draft !== 1), 'a thought summary or a second draft exists');
const firstPair = [...new Set(rows.map((r) => r.item))].find((i) => kind(answer(i, 'B', 'direct', 'changed')) === 'no' && kind(answer(i, 'C', 'direct', 'changed')) === 'right');
must(firstPair === EXAMPLE, `the example should be ${firstPair}`);
const ex = answer(EXAMPLE, 'B', 'direct', 'changed').truth;
must(ex.memoryName === 'Pebask' && ex.chatName === 'Gormusk' && ex.object === 'letter opener' && ex.position === 2, 'the example is told wrongly');
const allow = { probe1: ['probes/PROBES.md', 'Calls used: 9 of 20'], probe4: ['probes/PROBES.md', 'All four versions of the history were accepted'], probe2: ['probes/PROBES.md', '0 of 24 answers with signatures, 0 of 24 without'], choices: ['probes/PROBES.md', 'come from only 12 choices'], probe79: ['probes/PROBES.md', 'Calls used: 79 of 85'], gap: ['design.md', 'About 19–20 points in the middle case, 24 at worst.'], draws: ['design.md', 'in at least 80% of draws'], landed: ['STATE.md', 'rate 30–85%'], ten: ['design.md', 'at most about 10%'] };
for (const x of Object.values(allow)) from(...x);
from('STATE.md', '12 of 80 items'); must(OTHER_CALLS['2026-12-23'] === 9 + 79, 'probe calls'); from('STATE.md', sha);
const local = calls.filter((c) => c.run.startsWith('report-') && c.day === '2026-12-23').length;
must(local === 194, 'calls on the lab computer');

const dVersions = 2 * N, table = (v, name) => `| ${name} | ${v === 'D' ? `0 of ${N}` : `${V[v].right} of ${N} (${pct(V[v].right)})`} | ${V[v].cant} | ${V[v].no} | ${V[v].alarms} of ${N} |`;
const bold = (s) => s.replace(/^\| ([^|]+) \| ([^|]+) \|/, '| **$1** | **$2** |');
const DATA = {
  'REPORT.md': [
    `in ${V.B.right} of ${N} cases (${pct(V.B.right)})`, `in ${V.C.right} of ${N} (${pct(V.C.right)})`, `(item ${+EXAMPLE.split('-')[1]}, the first in order`, `Each of the ${N} items was shown`, `the ${N} items were run once`,
    table('A', 'A: own turns, with memory'), bold(table('B', 'B: pasted, "your"')), bold(table('C', 'C: pasted, "another assistant\'s"')), table('D', 'D: own turns, no memory'),
    `B caught ${whole(b.difference)} points fewer (95% interval: ${whole(b.interval[1])} to ${whole(b.interval[0])} fewer; p = ${b.p.toFixed(7)}, exact`, `In ${b.onlySecond} items only C caught the change`,
    `no difference of ${100 * MARGIN} points or more`, `A caught ${pts(a.difference)} points more (95% interval: ${pts(-a.interval[0])} fewer to ${pts(a.interval[1])} more; p = ${a.p.toFixed(2)})`,
    `"No" in ${V.D.no + V.D.no0} of ${dVersions} cases and "Can't tell" in ${V.D.cant + V.D.cant0}.`, `${V.B.cant} of B's ${N - V.B.right} misses were "Can't tell"`,
    'in 0 of 24 answers', `up to about 10%, not ${100 * ALPHA}%`, `model, ${MODEL_ID}, made`, VERSION,
  ],
  'SUPPLEMENT.md': [
    VERSION, `wording ${WORDING}, shown here with item ${+EXAMPLE.split('-')[1]},`, `| ${b.both} | ${b.onlyFirst} | ${b.onlySecond} | ${b.neither} | ${signed(b.difference, 2)} | ${signed(b.interval[0])} to ${signed(b.interval[1])} | ${b.p.toFixed(8)} |`,
    `| ${a.both} | ${a.onlyFirst} | ${a.onlySecond} | ${a.neither} | ${signed(a.difference)} | ${signed(a.interval[0])} to ${signed(a.interval[1])} | ${a.p.toFixed(2)} |`,
    `${place(1).it} items at the first choice, ${place(2).it} at the second, ${place(3).it} at the third`, `All ${direct.length} direct answers`, 'In addition, 20 random replies',
    ...['A', 'B', 'C', 'D'].map((v) => `| ${v} | ${V[v].right} of ${N} | ${ci(V[v].right)} | ${one(v)} |`),
    `(95% Wilson intervals)`, `False alarms were 0 of ${N} in every version (95% interval ${ci(0)})`, `0 of ${N} in A, B and C, ${V.D.cant0} of ${N} in D`, `(${b.pairs} usable pairs each;`, '| 95% interval |',
    `both comparisons are 0 against 0 (difference 0 points, 95% interval ±${pts(f.interval[1])})`, `p at or below ${ALPHA}`, `within ±${100 * MARGIN} points`, `fewer than ${MIN_PAIRS} usable pairs`, `that ${N} items reliably reveal (in at least 80% of draws) a gap of about 19–20 points in the middle case and 24 at worst`,
    `**Model:** ${MODEL_ID} through`, `${days[0]} to ${days.at(-1)}. ${num(callsOf('report-'))} calls of at most ${num(LIMITS.reportCap)}, of which ${failed} failed and were repeated, leaving ${num(rows.length)} answers: ${rows.filter((r) => /^(choice|memory)/.test(r.step)).length} to collect choices and memories, ${direct.length} direct, ${rows.filter((r) => r.step === 'label').length} labels`,
    `on ${TUNING.items} other items:** ${callsOf('tuning-')} calls, of which ${tuneFailed} failed`, '(30–85%)', `${tuned((r) => BC(r) && r.state === 'changed' && kind(r) === 'right')} of ${tuned((r) => BC(r) && r.state === 'changed')} caught, B and C pooled, ${tuned((r) => BC(r) && r.state === 'untouched' && !['no', 'cant'].includes(kind(r)))} of ${tuned((r) => BC(r) && r.state === 'untouched')} false alarms, and the task check right on ${tuned((r) => r.step === 'task-check' && r.score.right)} of ${tuned((r) => r.step === 'task-check')}`,
    'the first 12 items and part of the 13th on a lab computer', '[did-i-say-that-report-run-v1](https://github.com/KenoLeon/synthetic-cognition-lab/tree/did-i-say-that-report-run-v1)', `commit \`${frozen}\``, `SHA-256:** \`${sha}\``,
    'All 4 versions of an edited or untouched history were accepted (9 calls)', 'changed in 12 chats', '0 of 24 with, 0 of 24 without', '79 calls',
    ...[1, 2, 3].map((p) => `| ${['First', 'Second', 'Third'][p - 1]} choice | ${place(p).row} |`),
    `in ${memoryName(labels('A'))} of ${N} labels in A, ${memoryName(labels('B'))} in B and ${memoryName(labels('C'))} in C`, `In ${memoryName(missed)} of B's ${missed.length} misses`, `the memory's name in ${memoryName(caught)} of ${caught.length}`,
    'runs/report/report-minimal-n3-w2.jsonl', 'with Node 20 or later', ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `\n## ${i}. `),
  ],
};
from('package.json', '">=20"'); must(REPORT.items === N && REPORT_SETTING.n === 3 && TUNING.items === new Set(tuning.map((r) => r.item)).size, 'number of items');
{ const ids = [...new Set(rows.map((r) => r.item))], end = rows[0].time, before = rows.filter((r) => r.time < '2026-12-24T00'); must(ids.filter((i) => rows.filter((r) => r.item === i).every((r) => before.includes(r))).length === 12 && new Set(before.map((r) => r.item)).size === 13, `items on the lab computer (first answer ${end})`); }
// From the papers' own text. Reading note: ../../reading-notes/persistent-sense-of-self.md
const PAPERS = {
  'REPORT.md': [
    'arXiv 2507.02778', 'Averaged over 14 open models, the right answer was reached 64.5% less often', // §3.1 equation 1, §4.1
    'arXiv 2606.05976', '23 to 93 points more often', 'in 10 of 12 settings', 'For Gemini 2.5 Flash-Lite', 'one gain of 23 points', // abstract, §4.3, Appendix A.1 (23.3)
    'arXiv 2608.18091', '0.43 points higher, on a scale of 7', // Table 5, §3.2.1
    'arXiv 2603.04582',
  ],
  'SUPPLEMENT.md': ['2507.02778', '2606.05976', '2608.18091', '2603.04582', '2606.12747', '2606.11063', '2505.13488', '2612.28125'].map((x) => `arXiv ${x}`),
};

const NUM = /\d+(?:[.,]\d+)*/g;
function check(src, body) {
  const out = [], covered = new Uint8Array(body.length);
  for (const p of [...DATA[src], ...PAPERS[src]]) {
    let i = body.indexOf(p); if (i < 0) { out.push(`not in the text: ${p.trim()}`); continue; }
    for (; i >= 0; i = body.indexOf(p, i + 1)) covered.fill(1, i, i + p.length);
  }
  for (const m of body.matchAll(NUM)) if (!covered.slice(m.index, m.index + m[0].length).every(Boolean)) out.push(`not checked: ${m[0]} in "${body.slice(Math.max(0, m.index - 40), m.index + 30).replace(/\n/g, ' ')}"`);
  return out;
}
const count = (s) => (s.match(NUM) ?? []).reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map());
for (const doc of DOCS) {
  const { src, out } = doc;
  must(read(src) === text(doc), `${src} is not what the build gives; rebuild it`);
  for (const p of [src, `${out}.html`]) must(!read(p).includes('{{'), `${p}: an unfilled blank is left`);
  const body = source(doc), total = body.match(NUM).length;
  for (const p of check(src, body)) problems.push(`${src}: ${p}`);
  console.log(`${src}: ${total} numbers`);
  if (process.argv.includes('--self-test')) {
    let missedChanges = 0;
    for (const m of body.matchAll(NUM)) { const d = m[0].at(-1), changed = body.slice(0, m.index) + m[0].slice(0, -1) + ((+d + 1) % 10) + body.slice(m.index + m[0].length); if (!check(src, changed).length) { missedChanges++; console.log(`  a changed ${m[0]} went unnoticed`); } }
    must(!missedChanges, `${src}: ${missedChanges} changed numbers went unnoticed`); console.log(`  self-test: ${total - missedChanges} of ${total} single changes caught`);
  }
  // The PDF against the text it was built from. Hard line breaks can split a long code, so spaces are taken out of both.
  const plain = text(doc).replace(/^\|\s*-[-|\s]*\|\s*$/gm, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`#|]/g, ' ');
  const pdf = execFileSync('pdftotext', ['-enc', 'UTF-8', '-raw', `${out}.pdf`, '-'], { encoding: 'utf8' });
  const drop = (s) => [frozen, sha].reduce((t, h) => t.replace(new RegExp(h.split('').join('\\s*'), 'g'), ' '), s), A = count(drop(plain)), B = count(drop(pdf));
  for (const k of new Set([...A.keys(), ...B.keys()])) if ((A.get(k) ?? 0) !== (B.get(k) ?? 0)) problems.push(`${out}.pdf: ${k} appears ${B.get(k) ?? 0} times, in ${src} ${A.get(k) ?? 0}; rebuild it`);
}
if (problems.length) { console.log(`PROBLEMS (${problems.length}):`); for (const p of problems) console.log(`  ${p}`); process.exit(1); }
console.log('OK: every number matches the data or a listed paper, and the PDFs match the text.');
