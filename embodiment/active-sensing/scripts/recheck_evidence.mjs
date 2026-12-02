// Recheck the evidence flags of chosen logged episodes with more search starts (instrument check
// after A6 flips that should not happen: narrower ranges can only remove counter-worlds).
//   node scripts/recheck_evidence.mjs eval/dev-run-2 <id>__<arm> ... [--starts=1500,6000,20000]
import { readFileSync } from 'node:fs';
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, startTruth, truthParams } from '../src/scenes.js';
import { buildObs, evidenceFor, scaledRanges } from '../src/evidence.js';
import { windowIdx, turnIdx } from '../src/runner.js';
import { devItems } from '../src/items.js';

const [dir, ...rest] = process.argv.slice(2);
const names = rest.filter((x) => !x.startsWith('--'));
const startsList = (rest.find((x) => x.startsWith('--starts=')) ?? '--starts=1500,6000,20000').slice(9).split(',').map(Number);
const R = await loadRapier();
const items = Object.fromEntries(devItems().map((it) => [it.id, it]));
for (const name of names) {
  const L = JSON.parse(readFileSync(`${dir}/episodes/${name}.json`, 'utf8'));
  const item = items[L.id];
  const ep = await createEpisodeSim(R, { scene: item.scene, orientation: item.orientation });
  for (const a of L.actions) ep.act(a);
  const obs = buildObs(ep.frames, ep.marks, item.mask, [...windowIdx(), ...ep.marks.filter((m) => m.kind === 'turn').flatMap(turnIdx)]);
  const st = startTruth(ep), tp = truthParams(ep);
  for (const starts of startsList) for (const f of [1, 0.5]) {
    const ev = evidenceFor(obs, { Q3: st.Q3, Qd: st.Qd, params: tp }, { starts, ...(f !== 1 ? { R: scaledRanges(tp, f) } : {}) });
    console.log(`${name} starts ${starts} ranges ×${f}: Q3 ${ev.Q3.answerable ? 'evidence' : 'none'} (counter residual ${ev.Q3.counterResidual?.toFixed(3) ?? '-'}${ev.Q3.counter ? ', counter ' + JSON.stringify(ev.Q3.counter) : ''})`);
  }
  ep.free();
}
