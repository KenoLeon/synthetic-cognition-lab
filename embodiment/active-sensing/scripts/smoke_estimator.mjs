// Quick look at the estimator's answers on the dev orientation (analytic actions, every frame).
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, SCENE_IDS, startTruth } from '../src/scenes.js';
import { analyticActions } from '../src/policies.js';
import { estimatorAnswers } from '../src/estimator.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';
import { vec } from '../src/model.js';
const R = await loadRapier();
const q = seededOrientations(1, 20261201)[0];
for (const scene of SCENE_IDS) for (const mask of ['PA', 'PSA']) {
  const ep = await createEpisodeSim(R, { scene, orientation: q });
  for (const a of analyticActions(ep.frames)) ep.act(a);
  const st = startTruth(ep), a = estimatorAnswers(ep.frames, ep.marks, mask);
  const err = Array.isArray(a.Qd) && Array.isArray(st.Qd) ? (Math.acos(Math.min(1, vec.dot(a.Qd, st.Qd))) * 180 / Math.PI).toFixed(2) + '°' : a.Qd;
  console.log(scene.padEnd(12), mask.padEnd(3), 'Qd', err, '| Q3', a.Q3, '(truth', st.Q3 + ')', '|', a.notes.join('; '));
  ep.free();
}
