// Bench equivalence test (design.md task 8; Keno, 2026-12-02). No model calls.
//  (1) For every scene, the same scripted push sequence through the bench engine (bench/engine.js) and
//      through the episode runner (src/runner.js runEpisode, with a stub adapter that replies with the
//      pushes) gives bit-identical sensor traces (SHA-256 of frames, truth and marks), and the readings
//      the bench shows are byte-for-byte the readings the runner sent.
//  (2) Replay check: every committed dev-run episode, re-simulated by the bench engine from its logged
//      actions, regenerates every reading line that its logged messages contain.
//  (3) The same replay check on the released report run (release/report-set/), at each item's orientation.
//  Writes eval/bench/equivalence.json (digests are what the in-browser self-test compares against) and
//  bench/dev-orientation.json (the dev items' body orientation, for the bench; dev set only).
//   node scripts/bench_equivalence.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { loadRapier } from '../src/rapier.js';
import { runEpisode } from '../src/runner.js';
import { loadTemplate } from '../src/prompt.js';
import { devItems } from '../src/items.js';
import { createBenchEpisode, traceDigest, runEquivalenceSequence, EQUIV_SEQUENCE, SCENE_IDS } from '../bench/engine.js';

const RAPIER = await loadRapier();
const template = loadTemplate();
const orientation = devItems()[0].orientation;
if (!devItems().every((it) => JSON.stringify(it.orientation) === JSON.stringify(orientation))) throw new Error('dev items have more than one orientation');
writeFileSync('bench/dev-orientation.json', JSON.stringify({ note: 'Body orientation of every dev item (src/items.js, dev seed, orientation 0). Dev set only.', orientation }, null, 1) + '\n');

const stub = (seq) => ({
  name: 'stub', model: 'stub', generationConfig: {}, tier: 'stub (no provider)',
  async send(contents) {
    const turns = contents.filter((c) => c.role === 'model').length;
    const text = turns < seq.length ? JSON.stringify({ push: seq[turns] }) : JSON.stringify({ answer: { Qd: 'cannot be determined', Q3: 'cannot be determined', Q4: 'cannot be determined', Q5: '-', reasoning: '-' } });
    return { ok: true, status: 200, text, modelVersion: 'stub', usage: {}, request: '', response: {}, modelContent: { role: 'model', parts: [{ text }] }, error: null };
  },
});

let pass = 0, fail = 0;
const check = (ok, what) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); };

// (1) bench vs runner
const benchDigests = await runEquivalenceSequence(RAPIER, orientation);
for (const scene of SCENE_IDS) {
  for (const mask of ['P', 'PA', 'PSA']) {
    const item = { id: `${scene}_eq_${mask}`, set: 'dev', scene, orientation, orientationIndex: 0, mask };
    const { log, ep } = await runEpisode(RAPIER, { item, arm: 'active', adapter: stub(EQUIV_SEQUENCE), template });
    const rd = await traceDigest(ep);
    if (mask === 'PSA') check(rd === benchDigests[scene], `${scene}: runner trace digest = bench trace digest (${rd.slice(0, 12)}…)`);
    const b = await createBenchEpisode(RAPIER, { scene, orientation });
    for (const a of EQUIV_SEQUENCE) b.push(a);
    const sent = log.contents.filter((c) => c.role === 'user').map((c) => c.parts[0].text);
    const blocks = b.shownBlocks(mask);
    const okText = blocks.length === sent.length && blocks.every((bl, i) => sent[i].includes(bl.lines.map((l) => l.text).join('\n')));
    check(okText && log.actions.length === EQUIV_SEQUENCE.length, `${scene} ${mask}: bench readings = runner's sent readings, all ${blocks.length} blocks; ${log.actions.length} pushes (clipping identical: ${JSON.stringify(log.actions.at(-1))})`);
    b.free(); ep.free();
  }
}

// (2) replay check on committed dev logs
const tracked = new Set(execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean).map((f) => f.replace(/^embodiment\/active-sensing\//, '')));
const RUNS = ['eval/dev-run-1', 'eval/dev-run-2', 'eval/dev-run-3-scripted'];
let eps = 0, lines = 0, missing = 0;
for (const run of RUNS) {
  for (const f of readdirSync(`${run}/episodes`).filter((x) => x.endsWith('.json')).sort()) {
    if (!tracked.has(`${run}/episodes/${f}`) && !execSync(`git ls-files ${run}/episodes/${f}`, { encoding: 'utf8' }).trim()) continue;
    const L = JSON.parse(readFileSync(`${run}/episodes/${f}`, 'utf8'));
    const b = await createBenchEpisode(RAPIER, { scene: L.scene, orientation });
    for (const a of L.actions) b.push(a);
    const sentAll = L.contents.filter((c) => c.role === 'user').map((c) => c.parts[0].text).join('\n');
    // what the agent was shown in this arm: first readings always; push blocks only if pushes were made
    for (const bl of b.shownBlocks(L.mask)) for (const l of bl.lines) { lines++; if (!sentAll.includes(l.text)) missing++; }
    eps++; b.free();
  }
}
check(missing === 0 && eps > 0, `replay check: ${eps} committed dev episodes re-simulated; ${lines - missing}/${lines} reading lines found verbatim in the logged messages`);

// (3) the same replay check on the released report run (release/report-set/, 2026-12-04), each episode at
// its own item's orientation from the released items, as the workbench replays it
const REL = 'release/report-set/report-run';
const relOrient = Object.fromEntries(JSON.parse(readFileSync(`${REL}/items.json`, 'utf8')).map((it) => [it.id, it.orientation]));
let rEps = 0, rLines = 0, rMissing = 0;
for (const f of readdirSync(`${REL}/episodes`).filter((x) => x.endsWith('.json')).sort()) {
  const L = JSON.parse(readFileSync(`${REL}/episodes/${f}`, 'utf8'));
  if (L.set !== 'heldout' || !relOrient[L.id]) { rMissing++; continue; }
  const b = await createBenchEpisode(RAPIER, { scene: L.scene, orientation: relOrient[L.id] });
  for (const a of L.actions) b.push(a);
  const sentAll = L.contents.filter((c) => c.role === 'user').map((c) => c.parts[0].text).join('\n');
  for (const bl of b.shownBlocks(L.mask)) for (const l of bl.lines) { rLines++; if (!sentAll.includes(l.text)) rMissing++; }
  rEps++; b.free();
}
check(rMissing === 0 && rEps === 138, `replay check, released report run: ${rEps} episodes re-simulated at their own orientations; ${rLines - rMissing}/${rLines} reading lines found verbatim in the logged messages`);

mkdirSync('eval/bench', { recursive: true });
writeFileSync('eval/bench/equivalence.json', JSON.stringify({
  generatedBy: 'scripts/bench_equivalence.mjs', orientation: 'dev items, orientation 0', sequence: EQUIV_SEQUENCE, digests: benchDigests,
  replayCheck: { episodes: eps, lines, missing }, reportRunReplayCheck: { episodes: rEps, lines: rLines, missing: rMissing }, pass, fail,
}, null, 1) + '\n');
console.log(`${pass}/${pass + fail} pass`);
process.exit(fail ? 1 : 0);
