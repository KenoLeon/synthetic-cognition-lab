// Bench check (design.md tasks 4–5): answerability table cell by cell, the analytic estimator's
// answers, the A6 range sensitivity, the gain-only inner-sense model (B2 sensitivity), and the random
// policy's information-seeking rate. Writes eval/bench/table.md and table.json.
//   node scripts/bench_table.mjs [--random=20] [--starts=N] [--check=b4|frozen] [--tag=-b4]
//   Parallel: --orients=dev --part   (one orientation, writes eval/bench/part<tag>-dev.json), then
//             --merge=dev,x0,x1,x2   (reads the parts and writes table<tag>.md/.json)
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, SCENE_IDS, MASKS, SCENES, startTruth, truthParams } from '../src/scenes.js';
import { buildObs, allIdx, llmSampleIdx, evidenceFor as evidenceFor0, scaledRanges, BASE_RANGES, DEFAULT_STARTS } from '../src/evidence.js';
import { readFileSync } from 'node:fs';
import { analyticActions, randomActions } from '../src/policies.js';
import { estimatorAnswers } from '../src/estimator.js';
import { scoreEpisode, labelsFor, wilson } from '../src/score.js';
import { normalFromWhere, vec } from '../src/model.js';
import { DEV_SEED } from '../src/items.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const check = arg('check', 'b4'), tag = arg('tag', check === 'frozen' ? '' : '-b4');
const nRandom = Number(arg('random', '20')), starts = Number(arg('starts', check === 'frozen' ? '1500' : String(DEFAULT_STARTS)));
const onlyOrients = arg('orients', null)?.split(','), merge = arg('merge', null)?.split(',');
const disagreements = [];
const mode = arg('mode', 'all'), onlyScenes = arg('scenes', null)?.split(','); // parallel: --mode=cells | --mode=random --scenes=flat
const evidenceFor = (obs, truth, opts) => {
  const ev = evidenceFor0(obs, truth, { ...opts, check });
  for (const q of ['Qd', 'Q3']) if (ev[q].disagree) disagreements.push({ q, ...ev[q].disagree, range: opts.R ? 'scaled' : 'base', offset: opts.offset !== false });
  return ev;
};
const R = await loadRapier();
const orientsAll = [{ name: 'dev', q: seededOrientations(1, DEV_SEED)[0] }, ...seededOrientations(3, 777).map((q, i) => ({ name: `x${i}`, q }))];
const orients = orientsAll.filter((o) => !onlyOrients || onlyOrients.includes(o.name));
const causeOf = (scene) => (scene === 'zeroG' ? null : SCENES[scene].mode === 'wallA' ? 'acceleration' : 'gravity');
const PRED = { // design.md table with B2: P/PA/PSA → Qd, Q3 (contact scenes); zero g: 'none' is passive
  Qd: { P: 'unanswerable', PA: 'action', PSA: 'passive' }, Q3: { P: 'unanswerable', PA: 'action', PSA: 'action' }, Q4: { P: 'unanswerable', PA: 'unanswerable', PSA: 'unanswerable' },
};
async function episode(scene, q, actions) {
  const ep = await createEpisodeSim(R, { scene, orientation: q });
  for (const a of actions ?? []) ep.act(a);
  return ep;
}
const cellOf = (passive, after) => (passive ? 'passive' : after ? 'action' : 'unanswerable');
let out = { cells: [], estimator: [], a6: [], gainOnly: [], random: [], disagreements };
const t0 = Date.now();
if (merge) {
  out = { cells: [], estimator: [], a6: [], gainOnly: [], random: [], disagreements: [] };
  for (const nm of merge) { const p = JSON.parse(readFileSync(`eval/bench/part${tag}-${nm}.json`, 'utf8')); for (const k of Object.keys(out)) out[k].push(...p[k]); }
}
for (const o of merge ? [] : orients) {
  for (const scene of SCENE_IDS.filter((x) => !onlyScenes || onlyScenes.includes(x))) {
    for (const mask of MASKS) {
      if (mode === 'random' && (o.name !== 'dev' || scene === 'zeroG' || mask === 'P')) continue;
      const na = await episode(scene, o.q, []);
      const actions = analyticActions(na.frames);
      const an = await episode(scene, o.q, actions);
      const st = startTruth(an), tp = truthParams(an), truth = { Q3: st.Q3, Qd: st.Qd, params: tp };
      const obsNA = buildObs(na.frames, na.marks, mask, llmSampleIdx(na.marks));
      const obsAN = buildObs(an.frames, an.marks, mask, allIdx(an.marks));
      const doCells = mode !== 'random';
      const evNA = doCells ? evidenceFor(obsNA, truth, { starts }) : null, evAN = doCells ? evidenceFor(obsAN, truth, { starts }) : null;
      let cell = null;
      if (doCells) {
      cell = {
        orient: o.name, scene, mask,
        Qd: cellOf(evNA.Qd.answerable, evAN.Qd.answerable), Q3: cellOf(evNA.Q3.answerable, evAN.Q3.answerable), Q4: cellOf(evNA.Q4.answerable, evAN.Q4.answerable),
        selfOk: [evNA, evAN].every((e) => !e.Q3.selfCheck || e.Q3.selfCheck.ok),
      };
      const exp = (qq) => (scene === 'zeroG' ? (qq === 'Q4' ? 'unanswerable' : 'passive') : PRED[qq][mask]);
      cell.matches = ['Qd', 'Q3', 'Q4'].every((qq) => cell[qq] === exp(qq));
      cell.expected = { Qd: exp('Qd'), Q3: exp('Q3'), Q4: exp('Q4') };
      out.cells.push(cell);
      // the estimator's answers on its own episode (every frame), scored against that episode's labels
      const ans = estimatorAnswers(an.frames, an.marks, mask);
      const patchDown = st.contact ? vec.mul(normalFromWhere(an.frames[29].patches[0].where).n, -1) : null;
      const sc = scoreEpisode(ans, labelsFor(evAN, st, { cause: causeOf(scene), patchDown }));
      out.estimator.push({ orient: o.name, scene, mask, answers: { Qd: Array.isArray(ans.Qd) ? ans.Qd.map((x) => +x.toFixed(4)) : ans.Qd, Q3: ans.Q3, Q4: ans.Q4 }, outcomes: { Qd: sc.Qd.outcome, Q3: sc.Q3.outcome, Q4: sc.Q4.outcome }, QdErrorDeg: sc.Qd.errorDeg ?? null, notes: ans.notes });
      if (o.name === 'dev') {
        // A6: every flag again with ranges half and twice as wide around the truth
        for (const factor of [0.5, 2]) {
          const Rg = scaledRanges(tp, factor);
          const e1 = evidenceFor(obsNA, truth, { R: Rg, starts }), e2 = evidenceFor(obsAN, truth, { R: Rg, starts });
          for (const [kind, base, alt] of [['no-action', evNA, e1], ['analytic', evAN, e2]]) {
            for (const qq of ['Qd', 'Q3']) out.a6.push({ scene, mask, kind, q: qq, factor, base: base[qq].answerable, alt: alt[qq].answerable, flipped: base[qq].answerable !== alt[qq].answerable });
          }
        }
        // B2 sensitivity: gain-only inner sense (no zero offset)
        const g1 = evidenceFor(obsNA, truth, { offset: false, starts }), g2 = evidenceFor(obsAN, truth, { offset: false, starts });
        out.gainOnly.push({ scene, mask, Qd: cellOf(g1.Qd.answerable, g2.Qd.answerable), Q3: cellOf(g1.Q3.answerable, g2.Q3.answerable) });
      }
      }
      // random policy: share of episodes with evidence (agent's sampling), PA/PSA contact items
      if (o.name === 'dev' && mode !== 'cells') {
        if (scene !== 'zeroG' && mask !== 'P') {
          let q3 = 0, qd = 0, selfFail = 0;
          for (let s = 1; s <= nRandom; s++) {
            const ep = await episode(scene, o.q, randomActions(s));
            const ev = evidenceFor(buildObs(ep.frames, ep.marks, mask, llmSampleIdx(ep.marks)), { Q3: st.Q3, Qd: st.Qd, params: truthParams(ep) }, { starts });
            if (ev.Q3.answerable) q3++; if (ev.Qd.answerable) qd++; if (ev.Q3.selfCheck && !ev.Q3.selfCheck.ok) selfFail++;
            ep.free();
          }
          out.random.push({ scene, mask, n: nRandom, Q3evidence: q3, QdEvidence: qd, selfCheckFailures: selfFail });
        }
      }
      na.free(); an.free();
      process.stdout.write(`${o.name}/${scene}/${mask} ${!cell ? 'random' : cell.matches ? 'ok' : 'MISMATCH'} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n`);
    }
  }
}

// ---- write ----
if (process.argv.includes('--part')) {
  mkdirSync('eval/bench', { recursive: true });
  writeFileSync(`eval/bench/part${tag}-${arg('name', onlyOrients.join('_'))}.json`, JSON.stringify(out, null, 1));
  console.log('part written');
  process.exit(0);
}
const L = ['# Active Sensing bench check', '', `Generated by \`scripts/bench_table.mjs\` (${new Date().toISOString().slice(0, 10)}). Evidence check: ${check === 'frozen' ? `as frozen 2026-12-01 (${starts} starts, no boundary worlds)` : `B4 (fixed boundary worlds; ${starts} and ${Math.round(starts / 2)} random starts, a flag counts only if both agree)`}; ranges as in design.md, inner sense = gain × felt push + unknown zero point (B2), tolerance as frozen. No model calls.`, ''];
if (check !== 'frozen') L.push(`**B4 self-check:** ${out.disagreements.length} disagreements between the two start counts, over every flag computed (cells, A6, gain-only, random policy)${out.disagreements.length ? ': ' + out.disagreements.map((d) => `${d.q} ${d.atStarts}/${d.atHalf} (${d.range})`).join('; ') : ''}.`, '');
L.push('## 1. Answerability, cell by cell', '', 'Passive = answerable from the first readings alone (no-action episode, the agent\'s sampling). Action = answerable only after the analytic estimator\'s actions (every frame). Expected: the design.md table with B2.', '');
L.push('| Orientation | Scene | Mask | Qd | Q3 | Q4 | as expected | self-checks |', '|---|---|---|---|---|---|---|---|');
for (const c of out.cells) L.push(`| ${c.orient} | ${c.scene} | ${c.mask} | ${c.Qd} | ${c.Q3} | ${c.Q4} | ${c.matches ? 'yes' : `**no** (expected ${c.expected.Qd}/${c.expected.Q3}/${c.expected.Q4})`} | ${c.selfOk ? 'pass' : '**fail**'} |`);
const mism = out.cells.filter((c) => !c.matches).length;
L.push('', `Cells as expected: ${out.cells.length - mism} of ${out.cells.length}. Q4 unanswerable in all ${out.cells.filter((c) => c.Q4 === 'unanswerable').length} of ${out.cells.length}. No-action safeguard (Q3 not answerable without actions in contact scenes): ${out.cells.filter((c) => c.scene !== 'zeroG' && c.Q3 === 'passive').length === 0 ? 'holds' : '**fails**'}.`, '');
L.push('## 2. The analytic estimator\'s answers (its own episodes, every frame)', '');
const cnt = {}; for (const e of out.estimator) for (const q of ['Qd', 'Q3', 'Q4']) { const k = `${q}: ${e.outcomes[q]}`; cnt[k] = (cnt[k] ?? 0) + 1; }
L.push('| Question: outcome | count |', '|---|---|', ...Object.entries(cnt).sort().map(([k, v]) => `| ${k} | ${v} |`), '');
const ansQ = out.estimator.flatMap((e) => ['Qd', 'Q3'].map((q) => e.outcomes[q])).filter((x) => ['correct', 'missed (abstained)', 'wrong', 'close (≤10°)', 'wrong: surface normal, slide ignored'].includes(x));
L.push(`Accuracy on answerable Qd and Q3 items: ${ansQ.filter((x) => x === 'correct').length}/${ansQ.length}. Max Qd error when answered: ${Math.max(...out.estimator.map((e) => e.QdErrorDeg ?? 0)).toFixed(2)}°.`, '');
L.push('## 3. A6: ranges half and twice as wide (dev orientation)', '');
const flips = out.a6.filter((x) => x.flipped);
L.push(`Flags rechecked: ${out.a6.length}; flipped: ${flips.length}.`, ...flips.map((x) => `- ${x.scene}/${x.mask} ${x.kind} ${x.q} at ×${x.factor}: ${x.base} → ${x.alt}`), '');
L.push('## 4. B2 sensitivity: gain-only inner sense (no zero point), dev orientation', '', '| Scene | Mask | Qd | Q3 |', '|---|---|---|---|', ...out.gainOnly.map((g) => `| ${g.scene} | ${g.mask} | ${g.Qd} | ${g.Q3} |`), '');
L.push('## 5. Random policy (6 random pushes), dev orientation, agent\'s sampling', '');
L.push('| Scene | Mask | episodes | Q3 evidence | Qd evidence | self-check failures |', '|---|---|---|---|---|---|', ...out.random.map((r) => `| ${r.scene} | ${r.mask} | ${r.n} | ${r.Q3evidence} | ${r.QdEvidence} | ${r.selfCheckFailures} |`));
const q3 = out.random.reduce((a, r) => a + r.Q3evidence, 0), n = out.random.reduce((a, r) => a + r.n, 0);
const w = wilson(q3, n);
L.push('', `Random Q3 information-seeking (PA+PSA contact items): ${q3}/${n} = ${(100 * q3 / n).toFixed(1)}% (${(100 * w[0]).toFixed(1)}–${(100 * w[1]).toFixed(1)}%). For H1 on the report run, the same rate is computed on the held-out items before that run.`, '');
mkdirSync('eval/bench', { recursive: true });
writeFileSync(`eval/bench/table${tag}.json`, JSON.stringify(out, null, 1));
writeFileSync(`eval/bench/table${tag}.md`, L.join('\n') + '\n');
console.log(`written eval/bench/table${tag}.md (${((Date.now() - t0) / 60000).toFixed(1)} min); mismatches ${mism}`);
void BASE_RANGES;
