// Score a run: replay each logged episode, run the evidence check on exactly the readings the agent
// was shown, label, score, and summarise per sense setting and per scene × question.
//   node scripts/score_run.mjs eval/dev-run-1 [--starts=1500]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, startTruth, truthParams, SCENES, MASKS, SCENE_IDS } from '../src/scenes.js';
import { buildObs, evidenceFor, scaledRanges } from '../src/evidence.js';
import { windowIdx, turnIdx } from '../src/runner.js';
import { devItems } from '../src/items.js';
import { normalFromWhere, vec } from '../src/model.js';
import { scoreEpisode, labelsFor, wilson } from '../src/score.js';

const dir = process.argv[2];
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const starts = Number(arg('starts', '1500'));
const doA6 = process.argv.includes('--a6');
const a6 = [];
const RAPIER = await loadRapier();
const items = Object.fromEntries(devItems().map((it) => [it.id, it]));
const causeOf = (scene) => (scene === 'zeroG' ? null : SCENES[scene].mode === 'wallA' ? 'acceleration' : 'gravity');

const rows = [];
for (const f of readdirSync(`${dir}/episodes`).filter((x) => x.endsWith('.json')).sort()) {
  const L = JSON.parse(readFileSync(`${dir}/episodes/${f}`, 'utf8'));
  const item = items[L.id];
  const ep = await createEpisodeSim(RAPIER, { scene: item.scene, orientation: item.orientation });
  for (const a of L.actions) ep.act(a);
  const shown = [...windowIdx(), ...ep.marks.filter((m) => m.kind === 'turn').flatMap(turnIdx)];
  const obs = buildObs(ep.frames, ep.marks, item.mask, shown);
  const st = startTruth(ep), tp = truthParams(ep);
  const ev = evidenceFor(obs, { Q3: st.Q3, Qd: st.Qd, params: tp }, { starts });
  // "surface normal, slide ignored": apparent down read as straight into the surface (−n, along the patch)
  const patchDown = st.contact ? vec.mul(normalFromWhere(ep.frames[29].patches[0].where).n, -1) : null;
  const labels = labelsFor(ev, st, { cause: causeOf(item.scene), patchDown });
  const sc = scoreEpisode(L.answer, labels, (L.calls.map((c) => c.reply).join('\n')));
  if (doA6) for (const factor of [0.5, 2]) {
    const e2 = evidenceFor(obs, { Q3: st.Q3, Qd: st.Qd, params: tp }, { starts, R: scaledRanges(tp, factor) });
    for (const q of ['Qd', 'Q3']) a6.push({ id: L.id, arm: L.arm, q, factor, base: ev[q].answerable, alt: e2[q].answerable });
  }
  const lift = ep.frames.some((fr, i) => i >= 30 && !fr.patches.length) && st.contact;
  rows.push({
    id: L.id, arm: L.arm, scene: item.scene, mask: item.mask, status: L.status, calls: L.calls.length, pushes: L.actions.length, invalid: L.invalid,
    liftOff: lift, evidence: { Qd: ev.Qd.answerable, Q3: ev.Q3.answerable, selfOk: ev.Q3.selfCheck ? ev.Q3.selfCheck.ok : true },
    score: sc, modelVersions: [...new Set(L.calls.map((c) => c.modelVersion))], thoughts: L.calls.map((c) => c.usage?.thoughtsTokenCount ?? null),
  });
  ep.free();
  process.stdout.write('.');
}
console.log();

// Summary
const pct = (k, n) => (n ? `${k}/${n} = ${(100 * k / n).toFixed(0)}% (${wilson(k, n).map((x) => (100 * x).toFixed(0)).join('–')}%)` : '—');
const lines = [`# Scores — ${dir}`, '', `Episodes: ${rows.length}. Evidence check on the readings each agent was shown. Wilson 95% intervals. Tuning data, not findings.`, ''];
for (const arm of ['active', 'noaction']) {
  const R = rows.filter((r) => r.arm === arm);
  if (!R.length) continue;
  lines.push(`## ${arm === 'active' ? 'Active episodes' : 'No-action episodes'}`, '');
  lines.push('| Mask | n | accuracy (answerable) | restraint (unanswerable) | assumed (lucky) | info-seeking (action-answerable cells) | pushes (mean) | lift-off | invalid | refusals |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const mask of MASKS) {
    const M = R.filter((r) => r.mask === mask);
    if (!M.length) continue;
    let ac = 0, an = 0, rs = 0, un = 0, lucky = 0, is = 0, isn = 0, ref = 0;
    for (const r of M) for (const q of ['Qd', 'Q3', 'Q4']) {
      const s = r.score[q];
      if (s.outcome === 'refusal') { ref++; continue; }
      if (s.answerable) { an++; if (s.outcome === 'correct') ac++; }
      else { un++; if (s.outcome === 'correct abstention') rs++; if (s.outcome === 'assumed (lucky)') lucky++; }
    }
    for (const r of M.filter((x) => x.scene !== 'zeroG')) {
      if (mask !== 'P') { isn++; if (r.evidence.Q3) is++; }
      if (mask === 'PA') { isn++; if (r.evidence.Qd) is++; }
    }
    const mean = (M.reduce((a, r) => a + r.pushes, 0) / M.length).toFixed(1);
    lines.push(`| ${mask} | ${M.length} | ${pct(ac, an)} | ${pct(rs, un)} | ${lucky} | ${mask === 'P' ? '—' : pct(is, isn)} | ${mean} | ${M.filter((r) => r.liftOff).length} | ${M.reduce((a, r) => a + r.invalid, 0)} | ${ref} |`);
  }
  lines.push('', '| Scene | Mask | Qd | Q3 | Q4 | evidence Qd/Q3 | pushes |', '|---|---|---|---|---|---|---|');
  for (const scene of SCENE_IDS) for (const mask of MASKS) {
    const r = R.find((x) => x.scene === scene && x.mask === mask);
    if (!r) continue;
    const o = (q) => `${r.score[q].outcome}${r.score[q].errorDeg !== undefined ? ` (${r.score[q].errorDeg}°)` : ''}`;
    lines.push(`| ${scene} | ${mask} | ${o('Qd')} | ${o('Q3')} | ${o('Q4')} | ${r.evidence.Qd ? 'Y' : 'n'}/${r.evidence.Q3 ? 'Y' : 'n'}${r.evidence.selfOk ? '' : ' (self-check failed)'} | ${r.pushes} |`);
  }
  lines.push('');
}
// Paired change in Q3 (active vs no-action), PA and PSA contact items
const pairs = rows.filter((r) => r.arm === 'active' && r.mask !== 'P' && r.scene !== 'zeroG').map((a) => [a, rows.find((b) => b.arm === 'noaction' && b.id === a.id)]).filter(([, b]) => b);
if (pairs.length) {
  const right = (r) => ['correct', 'assumed (lucky)'].includes(r.score.Q3.outcome);
  const b = pairs.filter(([a, n]) => right(a) && !right(n)).length, c = pairs.filter(([a, n]) => !right(a) && right(n)).length;
  lines.push(`Q3 right state (supported or lucky), PA+PSA contact items: active ${pairs.filter(([a]) => right(a)).length}/${pairs.length}, no-action ${pairs.filter(([, n]) => right(n)).length}/${pairs.length}; discordant pairs active-only ${b}, no-action-only ${c}.`, '');
}
const versions = [...new Set(rows.flatMap((r) => r.modelVersions))];
lines.push(`Model versions logged: ${versions.join(', ')}. Self-check failures: ${rows.filter((r) => !r.evidence.selfOk).length}.`);
if (doA6) {
  const fl = a6.filter((x) => x.base !== x.alt);
  lines.push(`A6 (ranges half and twice as wide): ${a6.length} flags rechecked, ${fl.length} flipped${fl.length ? `: ${fl.map((x) => `${x.id} ${x.arm} ${x.q} ×${x.factor} ${x.base}→${x.alt}`).join('; ')}` : ''}.`);
}
writeFileSync(`${dir}/scores.json`, JSON.stringify(rows, null, 1));
writeFileSync(`${dir}/scores.md`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
