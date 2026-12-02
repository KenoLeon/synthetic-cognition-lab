// Closed-form model vs Rapier, on every scene (dev orientation) and several action sequences.
// Sets the evidence check's match tolerance. Also: contact normal recovered from the patch vs truth,
// and the Q4 equivalence check (flat floor vs wall A, same actions, same readings).
//   node scripts/validate_model.mjs
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, SCENE_IDS, SCENES, INNER_GAIN, G } from '../src/scenes.js';
import { simulate, normalFromWhere, vec } from '../src/model.js';
import { analyticActions, randomActions } from '../src/policies.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';
import { rotateInverse, quatMul } from '../../gravity-from-touch/src/workbench/quat.js';
const R = await loadRapier();
const q = seededOrientations(1, 20261201)[0];
const deg = (a, b) => Math.acos(Math.min(1, vec.dot(vec.unit(a), vec.unit(b)))) * 180 / Math.PI;
const A = (o) => [o.x, o.y, o.z];

function trueWorld(ep, scene) {
  const t0 = ep.truth[0];
  const sc = SCENES[scene];
  const Gv = sc.mode === 'wallA' ? A(rotateInverse(quatMul({ x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 }, q), { x: -G, y: 0, z: 0 })) : A(t0.gravityBody);
  const ap0 = vec.mul(ep.frames[0].inner, 1 / INNER_GAIN);
  const v0 = vec.sub(A(t0.velRelBody), vec.mul(vec.add(ap0, Gv), 1 / 60));
  return { n: t0.normalBody ? A(t0.normalBody) : null, Gv, mu: 1, k: 2, v0 };
}
const seqs = { analytic: null, rand1: randomActions(1), rand2: randomActions(2), rand3: randomActions(3) };
let worst = { inner: 0, press: 0, slide: 0, contact: 0 }, worstT = { inner: 0, press: 0, slide: 0 };
for (const scene of SCENE_IDS) {
  for (const [name, fixed] of Object.entries(seqs)) {
    const ep = await createEpisodeSim(R, { scene, orientation: q });
    const actions = fixed ?? analyticActions(ep.frames);
    for (const a of actions) ep.act(a);
    const w = trueWorld(ep, scene);
    const plan = ep.marks.map((m) => m.kind === 'window' ? { frames: m.end - m.start } : { frames: m.end - m.start, dir: m.action.direction, effort: m.action.effort, moments: m.action.moments });
    const pred = simulate(w, plan);
    const changes = new Set();
    ep.frames.forEach((f, i) => { if (i && (f.patches.length > 0) !== (ep.frames[i - 1].patches.length > 0)) for (let d = -2; d <= 2; d++) changes.add(i + d); });
    const e = { inner: 0, press: 0, slide: 0, contact: 0 }, eT = { inner: 0, press: 0, slide: 0 };
    ep.frames.forEach((f, i) => {
      const p = pred[i], oc = f.patches.length > 0;
      const press = f.patches.reduce((s, x) => s + x.press, 0);
      const slide = f.patches.reduce((s, x) => vec.add(s, x.slide), [0, 0, 0]);
      const r = { inner: vec.len(vec.sub(f.inner, vec.mul(p.ap, INNER_GAIN))), press: Math.abs(press - p.cn), slide: vec.len(vec.sub(slide, p.ft)) };
      const tgt = changes.has(i) ? eT : e;
      if (!changes.has(i) && oc !== p.contact) e.contact++;
      for (const kk of ['inner', 'press', 'slide']) tgt[kk] = Math.max(tgt[kk], r[kk]);
    });
    for (const kk of Object.keys(e)) worst[kk] = Math.max(worst[kk], e[kk]);
    for (const kk of Object.keys(eT)) worstT[kk] = Math.max(worstT[kk], eT[kk]);
    let nInfo = '';
    if (w.n) { const fc = ep.frames.find((f) => f.patches.length); const { n, residual } = normalFromWhere(fc.patches[0].where); nInfo = `normal from patch vs true ${deg(n, w.n).toFixed(3)}° (raw where ${deg(vec.mul(fc.patches[0].where, -1), w.n).toFixed(2)}°, fit ${residual.toExponential(1)})`; }
    console.log(`${scene.padEnd(12)} ${name.padEnd(8)} frames ${ep.frames.length}  steady: inner ${e.inner.toFixed(4)} press ${e.press.toFixed(4)} slide ${e.slide.toFixed(4)} contact-mismatch ${e.contact}  | near contact changes: inner ${eT.inner.toFixed(3)} press ${eT.press.toFixed(2)} slide ${eT.slide.toFixed(2)}  ${name === 'analytic' ? nInfo : ''}`);
    ep.free();
  }
}
console.log('WORST steady', JSON.stringify(worst), 'near changes', JSON.stringify(worstT));

console.log('\n== Q4 equivalence: flat floor vs wall A, same orientation, same actions (every frame)');
for (const [name, fixed] of Object.entries(seqs)) {
  const a = await createEpisodeSim(R, { scene: 'flat', orientation: q }), b = await createEpisodeSim(R, { scene: 'wallA', orientation: q });
  const acts = fixed ?? analyticActions(a.frames);
  for (const x of acts) { a.act(x); b.act(x); }
  let di = 0, dp = 0, ds = 0, dc = 0;
  a.frames.forEach((f, i) => {
    const g = b.frames[i];
    di = Math.max(di, vec.len(vec.sub(f.inner, g.inner)));
    const pa = f.patches.reduce((s, x) => s + x.press, 0), pb = g.patches.reduce((s, x) => s + x.press, 0);
    dp = Math.max(dp, Math.abs(pa - pb));
    ds = Math.max(ds, vec.len(vec.sub(f.patches.reduce((s, x) => vec.add(s, x.slide), [0, 0, 0]), g.patches.reduce((s, x) => vec.add(s, x.slide), [0, 0, 0]))));
    if ((f.patches.length > 0) !== (g.patches.length > 0)) dc++;
  });
  console.log(`  ${name.padEnd(8)} max |Δinner| ${di.toFixed(4)}  max |Δpress| ${dp.toFixed(3)} N  max |Δslide| ${ds.toFixed(3)} N  contact-state differences ${dc} frames of ${a.frames.length}`);
  a.free(); b.free();
}
