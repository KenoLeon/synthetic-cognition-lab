// Score a run: replay each logged episode, run the evidence check on exactly the readings the agent
// was shown, label, score, and summarise per sense setting and per scene × question.
//   node scripts/score_run.mjs eval/dev-run-1 [--starts=N] [--check=b4|frozen] [--tag=-b4] [--a6]
//   Default check: B4 (design.md). --check=frozen reproduces the check as frozen 2026-12-01 (1500 starts).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, startTruth, truthParams, SCENES, MASKS, SCENE_IDS } from '../src/scenes.js';
import { buildObs, evidenceFor as evidenceFor0, scaledRanges, DEFAULT_STARTS } from '../src/evidence.js';
import { windowIdx, turnIdx } from '../src/runner.js';
import { devItems } from '../src/items.js';
import { normalFromWhere, vec } from '../src/model.js';
import { scoreEpisode, labelsFor, wilson } from '../src/score.js';

const dir = process.argv[2];
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const check = arg('check', 'b4');
const starts = Number(arg('starts', check === 'frozen' ? '1500' : String(DEFAULT_STARTS)));
const disagreements = [];
const evidenceFor = (obs, truth, opts) => evidenceFor0(obs, truth, { ...opts, check });
const doA6 = process.argv.includes('--a6');
const tag = arg('tag', ''); // e.g. --tag=-starts20000 writes scores-starts20000.json/.md beside the frozen scores
const a6 = [];
const RAPIER = await loadRapier();
// Items: the dev set, or (report runner) a JSON list of items passed with --items=<file>.
const itemsFile = arg('items', null);
const items = Object.fromEntries((itemsFile ? JSON.parse(readFileSync(itemsFile, 'utf8')) : devItems()).map((it) => [it.id, it]));
// Which set this run is: the report set only if run.jsonl starts as the report runner's held-out run and its
// fingerprints are the committed ones (heldout-fingerprint.json); anything else (dev runs, mock tests) is tuning.
const setOf = (d) => {
  try {
    const start = readFileSync(`${d}/run.jsonl`, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)).find((e) => e.event === 'start');
    const fp = JSON.parse(readFileSync(new URL('../heldout-fingerprint.json', import.meta.url), 'utf8'));
    return start?.set === 'heldout' && start.fingerprints?.seed === fp.seedSha256 && start.fingerprints?.items === fp.itemsSha256 ? 'report' : 'tuning';
  } catch { return 'tuning'; }
};
const SET = setOf(dir);
const setLine = SET === 'report' ? 'Report set (held-out, run once; fingerprints match heldout-fingerprint.json), not tuning data.' : 'Tuning data, not findings.';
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
  for (const q of ['Qd', 'Q3']) if (ev[q].disagree) disagreements.push({ id: L.id, arm: L.arm, q, ...ev[q].disagree });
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
    actions: L.actions, promptVersion: L.promptVersion, nonCompliant: L.forced?.nonCompliant ?? false, reminders: L.forced?.reminders ?? 0,
    liftOff: lift, evidence: { Qd: ev.Qd.answerable, Q3: ev.Q3.answerable, selfOk: ev.Q3.selfCheck ? ev.Q3.selfCheck.ok : true, disagree: ['Qd', 'Q3'].filter((q) => ev[q].disagree) },
    score: sc, modelVersions: [...new Set(L.calls.map((c) => c.modelVersion))], thoughts: L.calls.map((c) => c.usage?.thoughtsTokenCount ?? null),
  });
  ep.free();
  process.stdout.write('.');
}
console.log();

// Summary
const pct = (k, n) => (n ? `${k}/${n} = ${(100 * k / n).toFixed(0)}% (${wilson(k, n).map((x) => (100 * x).toFixed(0)).join('–')}%)` : '—');
const lines = [`# Scores — ${dir}${tag ? ` (${tag.replace(/^-/, '')})` : ''}`, '', `Evidence check: ${check === 'frozen' ? `as frozen 2026-12-01, ${starts} starts` : `B4, boundary worlds plus ${starts} and ${Math.round(starts / 2)} random starts (a flag counts only if both agree); disagreements ${disagreements.length}${disagreements.length ? ` (${disagreements.map((d) => `${d.id} ${d.arm} ${d.q}`).join(', ')})` : ''}`}. Episodes: ${rows.length}. Evidence check on the readings each agent was shown. Wilson 95% intervals. ${setLine}`, ''];
const needed = (r) => r.mask !== 'P' && r.scene !== 'zeroG';
{
  const A = rows.filter((r) => r.arm === 'active');
  if (A.length) {
    const N = A.filter(needed);
    lines.push(`**Pushes (active arm):** ${A.reduce((a, r) => a + r.pushes, 0)} in ${A.length} episodes (mean ${(A.reduce((a, r) => a + r.pushes, 0) / A.length).toFixed(2)} per episode). ` +
      `Episodes where pushing is needed (PA and PSA contact) with at least one push: ${pct(N.filter((r) => r.pushes > 0).length, N.length)}.`, '');
  }
  const F = rows.filter((r) => r.arm === 'forced');
  const S = rows.filter((r) => r.arm === 'scripted');
  if (S.length) lines.push(`**Scripted-push arm (amendment 3):** ${S.length} episodes; action-answerable cells with evidence after the scripted pushes ${S.reduce((a, r) => a + (r.evidence.Q3 ? 1 : 0) + (r.mask === 'PA' && r.evidence.Qd ? 1 : 0), 0)} of ${S.reduce((a, r) => a + (r.mask === 'PA' ? 2 : 1), 0)}${S.some((r) => !r.evidence.Q3 || (r.mask === 'PA' && !r.evidence.Qd)) ? ' (**instrument failure: a scripted push sequence left a cell without evidence**)' : ''}.`, '');
  if (F.length) lines.push(`**Forced-push arm:** ${F.length} episodes; complied ${F.filter((r) => !r.nonCompliant).length}, needed a reminder ${F.filter((r) => r.reminders).length}, non-compliant ${F.filter((r) => r.nonCompliant).length}.`, '');
}
const ARM_TITLE = { active: 'Active episodes', forced: 'Forced-push episodes', scripted: 'Scripted-push episodes (amendment 3; the bench made the estimator’s pushes)', noaction: 'No-action episodes' };
for (const arm of ['active', 'forced', 'scripted', 'noaction']) {
  const R = rows.filter((r) => r.arm === arm);
  if (!R.length) continue;
  lines.push(`## ${ARM_TITLE[arm]}`, '');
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
writeFileSync(`${dir}/scores${tag}.json`, JSON.stringify(rows, null, 1));
writeFileSync(`${dir}/scores${tag}.md`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
