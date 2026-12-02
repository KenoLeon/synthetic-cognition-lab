import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, SCENES, INNER_GAIN, G } from '../src/scenes.js';
import { simulate, vec } from '../src/model.js';
import { analyticActions, randomActions } from '../src/policies.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';
import { rotateInverse, quatMul } from '../../gravity-from-touch/src/workbench/quat.js';
const R = await loadRapier();
const q = seededOrientations(1, 20261201)[0];
const [scene, seqName, thr = '0.05'] = process.argv.slice(2);
const A = (o) => [o.x, o.y, o.z];
const ep = await createEpisodeSim(R, { scene, orientation: q });
const actions = seqName === 'analytic' ? analyticActions(ep.frames) : randomActions(Number(seqName.slice(4)));
for (const a of actions) ep.act(a);
console.log(JSON.stringify(actions));
const t0 = ep.truth[0];
const Gv = SCENES[scene].mode === 'wallA' ? A(rotateInverse(quatMul({ x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 }, q), { x: -G, y: 0, z: 0 })) : A(t0.gravityBody);
const ap0 = vec.mul(ep.frames[0].inner, 1 / INNER_GAIN);
const w = { n: t0.normalBody ? A(t0.normalBody) : null, Gv, mu: 1, k: 2, v0: vec.sub(A(t0.velRelBody), vec.mul(vec.add(ap0, Gv), 1 / 60)) };
const plan = ep.marks.map((m) => m.kind === 'window' ? { frames: m.end - m.start } : { frames: m.end - m.start, dir: m.action.direction, effort: m.action.effort, moments: m.action.moments });
const pred = simulate(w, plan);
const f3 = (a) => a.map((x) => x.toFixed(3)).join(',');
let shown = 0;
ep.frames.forEach((f, i) => {
  const p = pred[i];
  const err = vec.len(vec.sub(f.inner, vec.mul(p.ap, INNER_GAIN)));
  if (err > Number(thr) && shown < 40) {
    shown++;
    const m = ep.marks.find((mm) => i >= mm.start && i < mm.end);
    console.log(`f${i} (seg ${ep.marks.indexOf(m)} +${i - m.start}) err ${err.toFixed(3)} obs inner [${f3(f.inner)}] pred [${f3(vec.mul(p.ap, INNER_GAIN))}] obsP ${f.patches.reduce((s, x) => s + x.press, 0).toFixed(3)} predP ${p.cn.toFixed(3)} c ${f.patches.length}/${p.contact} speed ${ep.truth[i].speedRel.toFixed(3)}`);
  }
});
