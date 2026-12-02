import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, startTruth, truthParams, INNER_GAIN } from '../src/scenes.js';
import { buildObs, allIdx, evaluate, worldFromTheta, thetaFromParams, BASE_RANGES } from '../src/evidence.js';
import { randomActions } from '../src/policies.js';
import { simulate, vec } from '../src/model.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';
const R = await loadRapier();
const [scene, qi, seq] = process.argv.slice(2);
const q = seededOrientations(3, 777)[Number(qi)];
const ep = await createEpisodeSim(R, { scene, orientation: q });
const acts = randomActions(1000 + Number(seq));
for (const a of acts) ep.act(a);
console.log(JSON.stringify(acts));
const st = startTruth(ep), tp = truthParams(ep);
const cls = st.Q3 === 'rest' ? 'rest' : 'slide';
const obs = buildObs(ep.frames, ep.marks, 'PSA', allIdx(ep.marks));
const w = worldFromTheta(thetaFromParams(tp, cls, obs.n, BASE_RANGES), cls, obs.n, BASE_RANGES);
const pred = simulate(w, obs.plan);
const f3 = (a) => a.map((x) => x.toFixed(2)).join(',');
let shown = 0;
obs.samples.forEach((s, i) => {
  const p = pred[s.f];
  const ei = vec.len(vec.sub(s.inner, vec.mul(p.ap, INNER_GAIN)));
  const bad = s.contact !== p.contact || ei > 0.05;
  if (bad && shown++ < 30) {
    const m = ep.marks.find((mm) => s.f >= mm.start && s.f < mm.end);
    console.log(`f${s.f} seg${ep.marks.indexOf(m)}+${s.f - m.start} c ${+s.contact}/${+p.contact} P ${s.press.toFixed(2)}/${p.cn.toFixed(2)} inner [${f3(s.inner)}]/[${f3(vec.mul(p.ap, INNER_GAIN))}] slide [${f3(s.slide)}]/[${f3(p.ft)}] speed ${ep.truth[s.f].speedRel.toFixed(3)}`);
  }
});
