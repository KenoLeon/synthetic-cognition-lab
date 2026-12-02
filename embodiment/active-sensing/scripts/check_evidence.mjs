// Evidence check on the dev orientation, every scene × mask: no-action episodes (safeguard) and the
// analytic estimator's episodes, with the agent's sampling (every 5th frame) and with every frame.
//   node scripts/check_evidence.mjs [--offset=0] [--starts=N]
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, SCENE_IDS, MASKS, startTruth, truthParams } from '../src/scenes.js';
import { buildObs, llmSampleIdx, allIdx, evidenceFor } from '../src/evidence.js';
import { analyticActions } from '../src/policies.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';
const R = await loadRapier();
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const offset = arg('offset', '1') !== '0', starts = Number(arg('starts', '3000'));
const only = arg('scene', null);
const q = seededOrientations(1, 20261201)[0];
const yn = (e) => (e.answerable ? 'YES' : 'no ') + (e.selfCheck && !e.selfCheck.ok ? '(self-check FAIL)' : '');
for (const scene of SCENE_IDS.filter((s) => !only || s === only)) {
  for (const mask of MASKS) {
    const row = [];
    for (const kind of ['no-action', 'analytic']) {
      const ep = await createEpisodeSim(R, { scene, orientation: q });
      if (kind === 'analytic') for (const a of analyticActions(ep.frames)) ep.act(a);
      const st = startTruth(ep), tp = truthParams(ep);
      const truth = { Q3: st.Q3, Qd: st.Qd, params: tp };
      for (const samp of kind === 'no-action' ? ['llm'] : ['llm', 'all']) {
        const t0 = Date.now();
        const obs = buildObs(ep.frames, ep.marks, mask, samp === 'llm' ? llmSampleIdx(ep.marks) : allIdx(ep.marks));
        const ev = evidenceFor(obs, truth, { offset, starts });
        row.push(`${kind}/${samp}: Qd ${yn(ev.Qd)} Q3 ${yn(ev.Q3)} Q4 ${yn(ev.Q4)} [self ${ev.Q3.selfCheck ? ev.Q3.selfCheck.maxResidual.toFixed(2) : '-'}; Q3 counter r ${ev.Q3.counterResidual?.toFixed(2) ?? '-'}; Qd counter r ${ev.Qd.counterResidual?.toFixed(2) ?? '-'}] ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      }
      ep.free();
    }
    console.log(`${scene.padEnd(12)} ${mask.padEnd(3)} | ${row.join(' | ')}`);
  }
}
