// Matched random policy (design.md, amendment 1). No model calls. For every active episode where
// pushing is needed in which the agent pushed n ≥ 1 times, and every complied forced-push episode
// (n = 1): `draws` random draws of n pushes (randomActions: direction uniform, effort 0–10, 1–30
// moments), each through the same simulator, the same shown frames and the same evidence check.
// Draw d of item i uses seed = first 8 hex of sha256("<item id>:<d>"). Needs <dir>/scores.json.
//   node scripts/matched_random.mjs eval/dev-run-2 [--draws=20] [--starts=N] [--check=b4|frozen] [--tag=-b4] [--items=<file>]
//   Reads scores<tag>.json, writes matched-random<tag>.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, startTruth, truthParams } from '../src/scenes.js';
import { buildObs, llmSampleIdx, evidenceFor, DEFAULT_STARTS } from '../src/evidence.js';
import { randomActions, drawSeed } from '../src/policies.js';
import { devItems } from '../src/items.js';
import { needed, cellsOf } from '../src/hypotheses.js';

const dir = process.argv[2];
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const check = arg('check', 'b4'), tag = arg('tag', '');
const draws = Number(arg('draws', '20')), starts = Number(arg('starts', check === 'frozen' ? '1500' : String(DEFAULT_STARTS)));
const itemsFile = arg('items', null);
const items = Object.fromEntries((itemsFile ? JSON.parse(readFileSync(itemsFile, 'utf8')) : devItems()).map((it) => [it.id, it]));

const rows = JSON.parse(readFileSync(`${dir}/scores${tag}.json`, 'utf8'));
const todo = rows.filter((r) => needed(r) && ((r.arm === 'active' && r.pushes > 0) || (r.arm === 'forced' && !r.nonCompliant && r.pushes === 1)));
const R = await loadRapier();
const out = [];
const t0 = Date.now();
for (const r of todo) {
  const item = items[r.id], n = r.pushes, hits = { Q3: 0, Qd: 0 };
  for (let d = 0; d < draws; d++) {
    const ep = await createEpisodeSim(R, { scene: item.scene, orientation: item.orientation });
    for (const a of randomActions(drawSeed(r.id, d)).slice(0, n)) ep.act(a);
    const st = startTruth(ep), tp = truthParams(ep);
    const ev = evidenceFor(buildObs(ep.frames, ep.marks, item.mask, llmSampleIdx(ep.marks)), { Q3: st.Q3, Qd: st.Qd, params: tp }, { starts, check });
    for (const q of cellsOf(r)) if (ev[q].answerable) hits[q]++;
    ep.free();
  }
  const rates = Object.fromEntries(cellsOf(r).map((q) => [q, hits[q] / draws]));
  out.push({ id: r.id, arm: r.arm, n, draws, rates });
  console.log(`${r.id} ${r.arm} n=${n}: ${JSON.stringify(rates)}`);
}
writeFileSync(`${dir}/matched-random${tag}.json`, JSON.stringify({ draws, starts, check, seedRule: 'first 8 hex of sha256("<item id>:<draw>")', episodes: out }, null, 1));
console.log(`${out.length} episodes × ${draws} draws in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
