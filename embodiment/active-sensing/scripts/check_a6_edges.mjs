// Re-check of the 4 A6 flips (flat and wall A, PSA, no action, Q3) after adding edge starts to the search.
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, startTruth, truthParams } from '../src/scenes.js';
import { buildObs, llmSampleIdx, evidenceFor, scaledRanges } from '../src/evidence.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';
const R = await loadRapier();
const qs = [seededOrientations(1, 20261201)[0], ...seededOrientations(3, 777)];
for (const scene of ['flat', 'wallA']) for (const [oi, q] of qs.entries()) {
  const ep = await createEpisodeSim(R, { scene, orientation: q });
  const st = startTruth(ep), tp = truthParams(ep);
  const obs = buildObs(ep.frames, ep.marks, 'PSA', llmSampleIdx(ep.marks));
  const row = [];
  for (const f of [1, 0.5, 2]) { const ev = evidenceFor(obs, { Q3: st.Q3, Qd: st.Qd, params: tp }, { R: scaledRanges(tp, f), starts: 1500 }); row.push(`×${f}: Q3 ${ev.Q3.answerable ? 'answerable' : 'no'} ${ev.Q3.counter ? `(counter μ ${ev.Q3.counter.mu})` : ''}`); }
  console.log(scene, `o${oi}`, row.join(' | '));
  ep.free();
}
