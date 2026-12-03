// Report run (held-out set, once). Refuses to start unless:
//   1. --keno-go=YYYY-MM-DD is passed (a valid date, not in the future);
//   2. for real calls: STATE.md has a line that starts exactly "Report-run go (Keno): YYYY-MM-DD" with that
//      date (Keno's go, recorded; src/goline.js; any looser line is refused);
//   3. the held-out set reproduces the committed fingerprints (A7, src/heldout.js);
//   4. real calls use the real held-out set and the committed fingerprint file (no other paths).
// Resumes after a quota stop: rerun the same command; finished episodes are skipped, partial ones are
// rebuilt by replaying their logged actions. Logs go to private/ by default (the set stays unpublished
// while in use).
//   node scripts/run_report.mjs --keno-go=2026-12-03 --adapter=gemini [--cap=480]   (amendment 3: four arms, worst case 456 calls)
//   node scripts/run_report.mjs --keno-go=2026-12-02 --adapter=mock --policy=analytic \
//        --heldout-dir=<throwaway> --fingerprint=<throwaway>/fp.json --out=<dir>   (tests only)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { loadRapier } from '../src/rapier.js';
import { loadTemplate, PROMPT_VERSION } from '../src/prompt.js';
import { geminiAdapter, mockAdapter, loadKey } from '../src/adapters.js';
import { verifyHeldout, HELDOUT_DIR, FINGERPRINT_FILE } from '../src/heldout.js';
import { ARMS } from '../src/items.js';
import { runBatch } from '../src/batch.js';
import { reportRunGoOk, validDate, GO_PREFIX } from '../src/goline.js';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const refuse = (why) => { console.error(`REFUSED: ${why}`); process.exit(3); };
const go = arg('keno-go', null), adapterName = arg('adapter', null), cap = Number(arg('cap', '480'));
const dir = resolve(arg('heldout-dir', HELDOUT_DIR)), fpFile = resolve(arg('fingerprint', FINGERPRINT_FILE));
const out = resolve(arg('out', fileURLToPath(new URL('../../../private/active-sensing/report-run', import.meta.url))));

if (!go || !validDate(go)) refuse('--keno-go=YYYY-MM-DD (the date of Keno\'s recorded go) is required');
if (Date.parse(go) > Date.now()) refuse(`--keno-go date ${go} is in the future`);
if (!['gemini', 'mock'].includes(adapterName)) refuse('--adapter=gemini|mock is required');
const real = adapterName === 'gemini';
if (real) {
  if (dir !== resolve(HELDOUT_DIR) || fpFile !== resolve(FINGERPRINT_FILE)) refuse('real calls only on the real held-out set and the committed fingerprint file');
  const state = readFileSync(fileURLToPath(new URL('../STATE.md', import.meta.url)), 'utf8');
  if (!reportRunGoOk(state, go)) refuse(`STATE.md has no line starting exactly "${GO_PREFIX}${go}"`);
}
const RAPIER = await loadRapier();
const v = await verifyHeldout(RAPIER, { dir, fingerprintFile: fpFile });
if (!v.ok) refuse(v.why);

let adapter, gapMs = 0, keySha256First8 = null;
if (real) {
  const key = loadKey();
  if (!key) refuse('GEMINI_API_KEY not set (repo root .env.local)');
  adapter = geminiAdapter({ model: arg('model', 'gemini-3.5-flash-lite'), key });
  keySha256First8 = createHash('sha256').update(key).digest('hex').slice(0, 8);
  gapMs = Math.ceil(60000 / 15) + 500;
} else {
  adapter = mockAdapter({ policy: arg('policy', 'abstain'), seed: Number(arg('seed', '1')) });
  // tests only: simulate a daily-quota stop on the Nth call of this invocation
  const quotaAt = Number(arg('mock-quota-after', '0'));
  if (quotaAt) {
    let n = 0; const base = adapter;
    adapter = { ...base, async send(c) { n++; if (n === quotaAt) return { ok: false, status: 429, error: 'Quota exceeded for quota metric generate_content_free_tier_requests, limit PerDay', request: JSON.stringify({ contents: c }) }; return base.send(c); } };
  }
}
mkdirSync(out, { recursive: true });
if (!existsSync(`${out}/items.json`)) writeFileSync(`${out}/items.json`, JSON.stringify(v.items));
const runLog = `${out}/run.jsonl`;
const note = (o) => writeFileSync(runLog, JSON.stringify({ at: new Date().toISOString(), ...o }) + '\n', { flag: 'a' });
note({ event: 'start', set: 'heldout', kenoGo: go, adapter: adapter.name, model: adapter.model, keySha256First8, promptVersion: PROMPT_VERSION, cap, fingerprints: { seed: v.seedSha, items: v.itemsSha256 }, items: v.items.length, arms: ARMS });
console.log(`report run (${adapter.model}): ${v.items.length} items, fingerprints match, go ${go}, cap ${cap}`);
const { calls, stop } = await runBatch(RAPIER, { items: v.items, arms: ARMS, adapter, template: loadTemplate(), out, cap, gapMs, note });
note({ event: 'end', calls, stop });
console.log(`done: ${calls} calls in total${stop ? `; stopped: ${stop} (rerun the same command to resume)` : ''}`);
process.exit(stop && !/call cap/.test(stop) ? 4 : 0);
