// Run episodes through an adapter. No-action call and active episode interleaved per item (A3).
// Resumable: rerun the same command; finished episodes are skipped, partial ones resume by replay.
//   node scripts/run.mjs --set=dev --adapter=mock --policy=analytic --out=eval/mock-e2e
//   node scripts/run.mjs --set=dev --adapter=gemini --cap=200 --out=eval/dev-run-2
// Arms per item, in order: no-action, active, forced push, scripted push (the last two only on PA/PSA contact items).
// The report set (held-out) is run only by scripts/run_report.mjs (fingerprints, A7, and Keno's recorded go).
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadRapier } from '../src/rapier.js';
import { devItems, ARMS } from '../src/items.js';
import { loadTemplate, PROMPT_VERSION } from '../src/prompt.js';
import { runBatch, callsIn } from '../src/batch.js';
import { geminiAdapter, mockAdapter, loadKey } from '../src/adapters.js';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const set = arg('set', 'dev'), adapterName = arg('adapter', 'mock'), out = arg('out', null), cap = Number(arg('cap', '120'));
const only = arg('ids', null)?.split(','), arms = arg('arms', ARMS.join(',')).split(',');
if (!out) { console.error('--out=<dir> required'); process.exit(1); }
if (set !== 'dev') {
  console.error('Only the dev set can be run from this script. The report run uses scripts/run_report.mjs (needs Keno\'s go recorded in STATE.md).');
  process.exit(1);
}
const items = devItems().filter((it) => !only || only.includes(it.id));
let adapter, gapMs = 0, keySha256First8 = null;
if (adapterName === 'gemini') {
  const key = loadKey();
  if (!key) { console.error('GEMINI_API_KEY not set (repo root .env.local)'); process.exit(1); }
  adapter = geminiAdapter({ model: arg('model', 'gemini-3.5-flash-lite'), key });
  keySha256First8 = (await import('node:crypto')).createHash('sha256').update(key).digest('hex').slice(0, 8);
  gapMs = Math.ceil(60000 / 15) + 500; // free tier 15 requests/min for flash-lite (re-checked in the probe)
} else adapter = mockAdapter({ policy: arg('policy', 'abstain'), seed: Number(arg('seed', '1')) });

const RAPIER = await loadRapier();
const template = loadTemplate();
mkdirSync(out, { recursive: true });
const runLog = `${out}/run.jsonl`;
const note = (o) => writeFileSync(runLog, JSON.stringify({ at: new Date().toISOString(), ...o }) + '\n', { flag: 'a' });
note({ event: 'start', set, adapter: adapter.name, model: adapter.model, keySha256First8, promptVersion: PROMPT_VERSION, cap, callsSoFar: callsIn(out), items: items.length, arms });
console.log(`${adapter.model}: ${items.length} items × ${arms.join('+')}, cap ${cap} calls, ${callsIn(out)} already used`);
const { calls, stop } = await runBatch(RAPIER, { items, arms, adapter, template, out, cap, gapMs, note });
note({ event: 'end', calls, stop });
console.log(`done: ${calls} calls in total${stop ? `; stopped: ${stop}` : ''}`);
