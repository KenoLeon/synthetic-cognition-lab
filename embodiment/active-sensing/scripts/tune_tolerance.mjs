// Sets the evidence check's tolerance: the true world (closed-form model) must reproduce the Rapier
// readings in every scene under many random action sequences (self-check). Reports the worst
// normalised residual per tolerance setting, for the agent's sampling and every frame.
//   node scripts/tune_tolerance.mjs [nSeqs]
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, SCENE_IDS, startTruth, truthParams } from '../src/scenes.js';
import { buildObs, llmSampleIdx, allIdx, evaluate, worldFromTheta, thetaFromParams, BASE_RANGES, TOL } from '../src/evidence.js';
import { randomActions, analyticActions } from '../src/policies.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';
const R = await loadRapier();
const nSeq = Number(process.argv[2] ?? 12);
const qs = seededOrientations(3, 777);   // orientations not used for dev or held-out items
const settings = {
  'abs.02 rel.01': { pressAbs: 0.02, pressRel: 0.01, slideAbs: 0.02, slideRel: 0.01, innerAbs: 0.02, innerRel: 0.01 },
  'abs.03 rel.03': { pressAbs: 0.02, pressRel: 0.01, slideAbs: 0.03, slideRel: 0.03, innerAbs: 0.03, innerRel: 0.03 },
  'abs.01 rel.005': { pressAbs: 0.01, pressRel: 0.005, slideAbs: 0.01, slideRel: 0.005, innerAbs: 0.01, innerRel: 0.005 },
  'abs.02 rel.02': { pressAbs: 0.02, pressRel: 0.01, slideAbs: 0.02, slideRel: 0.02, innerAbs: 0.02, innerRel: 0.02 },
};
const worst = {};
const fails = {};
for (const scene of SCENE_IDS.filter((s) => s !== 'zeroG')) {
  for (const q of qs) {
    for (let k = 0; k <= nSeq; k++) {
      const ep = await createEpisodeSim(R, { scene, orientation: q });
      const acts = k === 0 ? analyticActions(ep.frames) : randomActions(1000 + k);
      for (const a of acts) ep.act(a);
      const st = startTruth(ep), tp = truthParams(ep);
      const cls = st.Q3 === 'rest' ? 'rest' : 'slide';
      for (const samp of ['llm', 'all']) {
        const obs = buildObs(ep.frames, ep.marks, 'PSA', samp === 'llm' ? llmSampleIdx(ep.marks) : allIdx(ep.marks));
        const w = worldFromTheta(thetaFromParams(tp, cls, obs.n, BASE_RANGES), cls, obs.n, BASE_RANGES);
        for (const [name, t] of Object.entries(settings)) {
          Object.assign(TOL, t);
          const ev = evaluate(w, obs, BASE_RANGES);
          const key = `${name} ${samp}`;
          worst[key] = Math.max(worst[key] ?? 0, ev.max);
          if (ev.max > 1) (fails[key] ??= []).push(`${scene}/q${qs.indexOf(q)}/seq${k} ${ev.max.toFixed(2)}`);
        }
      }
      ep.free();
    }
  }
}
for (const key of Object.keys(worst)) console.log(`${key.padEnd(22)} worst self residual ${worst[key].toFixed(3)}  failures ${(fails[key] ?? []).length}  ${(fails[key] ?? []).slice(0, 6).join(', ')}`);
