// Run episodes through an adapter. No-action call and active episode interleaved per item (A3).
// Resumable: rerun the same command; finished episodes are skipped, partial ones resume by replay.
//   node scripts/run.mjs --set=dev --adapter=mock --policy=analytic --out=eval/mock-e2e
//   node scripts/run.mjs --set=dev --adapter=gemini --cap=200 --out=eval/dev-run-2
// Arms per item, in order: no-action, active, forced push (forced only on PA/PSA contact items).
// The report set (held-out) is refused unless its fingerprints match (A7) AND ACTIVE_SENSING_REPORT_GO
// is set to the date of Keno's recorded go. Not authorised in the build session.
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { loadRapier } from '../src/rapier.js';
import { devItems, armApplies, FORCED_MAX_CALLS } from '../src/items.js';
import { loadTemplate, PROMPT_VERSION } from '../src/prompt.js';
import { runEpisode } from '../src/runner.js';
import { geminiAdapter, mockAdapter, loadKey } from '../src/adapters.js';
import { MAX_TURNS } from '../src/scenes.js';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const set = arg('set', 'dev'), adapterName = arg('adapter', 'mock'), out = arg('out', null), cap = Number(arg('cap', '120'));
const only = arg('ids', null)?.split(','), arms = arg('arms', 'noaction,active,forced').split(',');
if (!out) { console.error('--out=<dir> required'); process.exit(1); }
if (set !== 'dev') {
  console.error('Only the dev set can be run from this script in the build session. The report run needs Keno\'s go recorded in STATE.md, then scripts/run_report.mjs (not written yet).');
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
mkdirSync(`${out}/episodes`, { recursive: true });
const runLog = `${out}/run.jsonl`;
const note = (o) => writeFileSync(runLog, JSON.stringify({ at: new Date().toISOString(), ...o }) + '\n', { flag: 'a' });
const callsSoFar = () => readdirSync(`${out}/episodes`).filter((f) => f.endsWith('.json'))
  .reduce((a, f) => a + JSON.parse(readFileSync(`${out}/episodes/${f}`, 'utf8')).calls.length, 0);
let calls = callsSoFar();
note({ event: 'start', set, adapter: adapter.name, model: adapter.model, keySha256First8, promptVersion: PROMPT_VERSION, cap, callsSoFar: calls, items: items.length, arms });
console.log(`${adapter.model}: ${items.length} items × ${arms.join('+')}, cap ${cap} calls, ${calls} already used`);
let stop = null;
outer: for (const item of items) {
  for (const arm of arms) {
    if (!armApplies(arm, item)) continue;
    const path = `${out}/episodes/${item.id}__${arm}.json`;
    const prev = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
    if (prev?.status === 'done') continue;
    const need = (arm === 'active' ? MAX_TURNS + 1 : arm === 'forced' ? FORCED_MAX_CALLS : 1) - (prev?.calls.length ?? 0);
    if (calls + need > cap) { stop = `call cap ${cap} reached`; break outer; }
    const res = await runEpisode(RAPIER, {
      item, arm, adapter, template, log: prev, gapMs,
      onCall: (c, L) => { calls++; writeFileSync(path, JSON.stringify(L, null, 1)); console.log(`  ${item.id} ${arm} call ${c.i}: HTTP ${c.status} ${c.modelVersion ?? ''} ${c.parsed?.kind ?? ''}${c.parsed?.kind === 'push' ? ` e${c.parsed.action.effort}×${c.parsed.action.moments}` : ''} thoughts ${c.usage?.thoughtsTokenCount ?? '-'}`); },
      onWait: (s, w) => console.log(`  HTTP ${s}, retry in ${w / 1000}s`),
    });
    writeFileSync(path, JSON.stringify(res.log, null, 1));
    res.ep.free();
    if (res.stop) { stop = res.stop; break outer; }
    if (gapMs) await new Promise((r) => setTimeout(r, gapMs));
  }
}
note({ event: 'end', calls, stop });
console.log(`done: ${calls} calls in total${stop ? `; stopped: ${stop}` : ''}`);
