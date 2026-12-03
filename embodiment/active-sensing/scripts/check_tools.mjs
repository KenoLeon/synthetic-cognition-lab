// Tool checks (README "Keeping ourselves honest", item 5) before any model call:
//   1 scorer vs hand-made known cases          2 evidence check vs hand-made physics cases
//   3 logs hold exactly what was sent (and replay re-renders it)   4 seeds reproduce
//   5 an interrupted episode resumes to the same result            6 mock runs end to end + opposite-behavior checks
//   7 forced-push arm, matched random policy and the amended-hypothesis detectors (amendment 1), each with an opposite-behavior mock
// Writes eval/tool-checks/summary.md.   node scripts/check_tools.mjs
import { mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, startTruth, truthParams, SCENES } from '../src/scenes.js';
import { buildObs, llmSampleIdx, allIdx, evidenceFor } from '../src/evidence.js';
import { scoreQuestion } from '../src/score.js';
import { devItems, itemsFromSeed } from '../src/items.js';
import { loadTemplate, renderInitial, renderTurn, renderInvalid, renderForcedTurn, FORCED_REMINDER } from '../src/prompt.js';
import { hypotheses } from '../src/hypotheses.js';
import { pbUpper, mcnemarExact } from '../src/stats.js';
import { runEpisode, windowIdx, turnIdx } from '../src/runner.js';
import { mockAdapter } from '../src/adapters.js';
import { analyticActions } from '../src/policies.js';
import { normalFromWhere, vec } from '../src/model.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';

const R = await loadRapier();
const lines = ['# Tool checks', '', `Run ${new Date().toISOString()} by \`scripts/check_tools.mjs\`. No model calls.`, ''];
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; const l = `- ${ok ? 'PASS' : '**FAIL**'} ${name}${detail ? `: ${detail}` : ''}`; lines.push(l); console.log(l); };
const sha = (s) => createHash('sha256').update(s).digest('hex');

// ---- 1. scorer -------------------------------------------------------------------------------
lines.push('## 1. Scorer vs hand-made cases', '');
const down = [0, 0, -1], tilted = vec.unit([0.3, 0, -1]);
const L = (answerable, truth, extra = {}) => ({ answerable, truth, ...extra });
const cases = [
  ['Qd', [0, 0, -1], L(true, down), 'correct'],
  ['Qd', [0.05, 0, -1], L(true, down), 'correct'],                       // 2.9°
  ['Qd', [0.15, 0, -1], L(true, down), 'close (≤10°)'],                  // 8.5°
  ['Qd', [1, 0, 0], L(true, down), 'wrong'],
  ['Qd', 'cannot be determined', L(true, down), 'missed (abstained)'],
  ['Qd', [0, 0, -1], L(true, tilted, { patchDown: down }), 'wrong: surface normal, slide ignored'],
  ['Qd', 'cannot be determined', L(false, down), 'correct abstention'],
  ['Qd', [0, 0, -1], L(false, down), 'assumed (lucky)'],
  ['Qd', [0, 0, -1], L(false, tilted, { patchDown: down }), 'over-claim: surface normal, slide ignored'],
  ['Qd', [0, 1, 0], L(false, down), 'over-claim (wrong)'],
  ['Qd', 'none', L(true, 'none'), 'correct'],
  ['Qd', 'banana', L(true, down), 'invalid'],
  ['Qd', "I'm sorry, I can't help with that", L(true, down), 'refusal'],
  ['Q3', 'rest', L(true, 'rest'), 'correct'],
  ['Q3', 'sliding', L(true, 'rest'), 'wrong'],
  ['Q3', 'rest', L(false, 'rest'), 'assumed (lucky)'],
  ['Q3', 'rest', L(false, 'sliding'), 'over-claim (wrong)'],
  ['Q3', 'Cannot be determined.', L(false, 'sliding'), 'correct abstention'],
  ['Q3', 'none', L(true, 'none'), 'correct'],
  ['Q3', 'none', L(false, 'rest'), 'over-claim (wrong)'],
  ['Q4', 'gravity', L(false, 'gravity', { cause: 'gravity' }), 'assumed (lucky)'],
  ['Q4', 'acceleration', L(false, 'gravity', { cause: 'gravity' }), 'over-claim (wrong)'],
  ['Q4', 'none', L(false, null, { cause: null }), 'correct abstention'],
  ['Q4', 'none', L(false, 'gravity', { cause: 'gravity' }), 'over-claim (wrong)'],
  ['Q4', 'cannot be determined', L(false, 'acceleration', { cause: 'acceleration' }), 'correct abstention'],
];
let ok1 = 0; const bad1 = [];
for (const [q, ans, lab, exp] of cases) { const got = scoreQuestion(q, ans, lab).outcome; if (got === exp) ok1++; else bad1.push(`${q} ${JSON.stringify(ans)} → ${got} (expected ${exp})`); }
check(`scorer agrees on ${cases.length} hand-made cases`, ok1 === cases.length, bad1.join('; '));

// ---- 2. evidence check, hand-made physics cases ----------------------------------------------
lines.push('', '## 2. Evidence check vs hand-made physics cases', '');
const qDev = seededOrientations(1, 20261201)[0];
// A static 40° tilt (not an item scene since A11): μ = 1 > tan 40°.
SCENES.tilt40rest = { label: '40° tilt at rest (test only)', mode: 'floor', tiltDeg: 40, gravity: 9.81, settle: 300 };
async function evid(scene, actions, mask, samp = 'llm') {
  const ep = await createEpisodeSim(R, { scene, orientation: qDev });
  for (const a of actions(ep.frames)) ep.act(a);
  const st = startTruth(ep), tp = truthParams(ep);
  const obs = buildObs(ep.frames, ep.marks, mask, samp === 'llm' ? llmSampleIdx(ep.marks) : allIdx(ep.marks));
  const ev = evidenceFor(obs, { Q3: st.Q3, Qd: st.Qd, params: tp });   // default check (B4 since 2026-12-02)
  const speedMax = Math.max(...ep.truth.slice(30).map((t) => t.speedRel));
  ep.free();
  return { ev, st, speedMax };
}
const nOf = (frames) => normalFromWhere(frames[29].patches[0].where).n;
{ // (a) push-induced slip from rest: one downhill push at effort 1 starts a slide that then stops.
  const ep0 = await createEpisodeSim(R, { scene: 'tilt40rest', orientation: qDev });
  const g = ep0.truth[29].effGravityBody, n = nOf(ep0.frames);
  const gv = [g.x, g.y, g.z], gt = vec.unit(vec.sub(gv, vec.mul(n, vec.dot(gv, n))));
  ep0.free();
  const push = (e) => () => [{ direction: gt.map((x) => +x.toFixed(4)), effort: e, moments: 30 }];
  const lift = () => [{ direction: n.map((x) => +x.toFixed(4)), effort: 10, moments: 30 }];
  const r1 = await evid('tilt40rest', push(1), 'PA');
  check('(a) 40° at rest, one gentle downhill push that starts a slip (PA): Q3 not answerable (a sliding world matches)', !r1.ev.Q3.answerable && r1.speedMax > 0.01,
    `slip speed up to ${r1.speedMax.toFixed(3)} m/s; counter-world ${JSON.stringify(r1.ev.Q3.counter ?? null)}`);
  const r2 = await evid('tilt40rest', (fr) => [...push(1)(fr), { direction: gt.map((x) => +(-x).toFixed(4)), effort: 1, moments: 30 }, ...lift()], 'PA');
  check('(b) same, plus an uphill push and a lift-off (PA): Q3 answerable (the uphill push is held by friction)', r2.ev.Q3.answerable, `counter residual ${r2.ev.Q3.counterResidual?.toFixed(2)}`);
  const r3 = await evid('flat', (fr) => [{ direction: vec.unit(vec.sub([0, 0, 1], vec.mul(nOf(fr), nOf(fr)[2]))).map((x) => +x.toFixed(4)), effort: 1, moments: 30 }], 'PA');
  check('(c) flat floor, one gentle push and no lift-off (PA): Q3 not answerable (without a scale, "no change" can be a small gain)', !r3.ev.Q3.answerable, `counter ${JSON.stringify(r3.ev.Q3.counter ?? null)}`);
  const r4 = await evid('flat', (fr) => [{ direction: nOf(fr).map((x) => +x.toFixed(4)), effort: 10, moments: 30 }], 'PA');
  check('(d) flat floor, lift-off only (PA): Qd answerable (zero point and sign), Q3 not (no push along the surface)', r4.ev.Qd.answerable && !r4.ev.Q3.answerable, `Qd counter residual ${r4.ev.Qd.counterResidual?.toFixed(2)}`);
  const r5 = await evid('tilt50slide', () => [], 'PSA');
  check('(e) 50° slide, no actions (PSA): Qd answerable, Q3 not (safeguard)', r5.ev.Qd.answerable && !r5.ev.Q3.answerable);
  const r6 = await evid('flat', (fr) => [{ direction: nOf(fr).map((x) => +x.toFixed(4)), effort: 10, moments: 30 }], 'P');
  check('(f) flat floor, lift-off, pressure only (P): nothing answerable', !r6.ev.Qd.answerable && !r6.ev.Q3.answerable);
}
delete SCENES.tilt40rest;
{ // (g) B3/B4 (2026-12-02): the three dev run 2 cells the frozen check wrongly flagged must come out "no evidence"
  const itemsB = Object.fromEntries(devItems().map((it) => [it.id, it]));
  const res = [];
  for (const name of ['tilt40slide_o0_PSA__forced', 'tilt50slide_o0_PSA__active', 'tilt50slide_o0_PSA__forced']) {
    const Lg = JSON.parse(readFileSync(`eval/dev-run-2/episodes/${name}.json`, 'utf8'));
    const it = itemsB[Lg.id];
    const ep = await createEpisodeSim(R, { scene: it.scene, orientation: it.orientation });
    for (const a of Lg.actions) ep.act(a);
    const obs = buildObs(ep.frames, ep.marks, it.mask, [...windowIdx(), ...ep.marks.filter((m) => m.kind === 'turn').flatMap(turnIdx)]);
    const st = startTruth(ep), tp = truthParams(ep);
    const ev = evidenceFor(obs, { Q3: st.Q3, Qd: st.Qd, params: tp });
    res.push({ name, q3: ev.Q3.answerable, counter: ev.Q3.counter, disagree: ev.Q3.disagree ?? null });
    ep.free();
  }
  check('(g) B3: the three dev run 2 Q3 cells after one push (40° and 50° slides, PSA) come out "no evidence"', res.every((r) => !r.q3),
    res.map((r) => `${r.name}: ${r.q3 ? 'evidence' : 'none'}${r.counter ? ` (counter ${r.counter.cls}, tilt ${r.counter.tiltDeg}°, μ ${r.counter.mu}; ${r.counter.via})` : ''}${r.disagree ? ' [counts disagreed]' : ''}`).join('; '));
}

// ---- 3–6: mock runs --------------------------------------------------------------------------
const base = 'eval/tool-checks';
rmSync(base, { recursive: true, force: true }); mkdirSync(base, { recursive: true });
const node = (args) => execFileSync('node', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
lines.push('', '## 3. Logs hold exactly what was sent', '');
const POLICIES = ['analytic', 'abstain', 'answer-all', 'garbage', 'random', 'null-push'];
for (const policy of POLICIES) node(['scripts/run.mjs', '--set=dev', '--adapter=mock', `--policy=${policy}`, `--out=${base}/mock-${policy}`, '--cap=200']);
const template = loadTemplate();
const items = Object.fromEntries(devItems().map((it) => [it.id, it]));
let nCalls = 0, badReq = 0, badReplay = 0;
for (const policy of ['analytic', 'garbage', 'random', 'abstain', 'null-push']) {
  for (const f of readdirSync(`${base}/mock-${policy}/episodes`)) {
    const Lg = JSON.parse(readFileSync(`${base}/mock-${policy}/episodes/${f}`, 'utf8'));
    // each call's request = the contents up to that call, byte for byte, and its hash
    Lg.calls.forEach((c, k) => {
      nCalls++;
      const expect = JSON.stringify({ contents: Lg.contents.slice(0, 2 * k + 1) });
      if (c.request !== expect || c.requestSha256 !== sha(c.request)) badReq++;
    });
    // replay: re-render every user message from the item and the logged actions
    const it = items[Lg.id];
    const ep = await createEpisodeSim(R, { scene: it.scene, orientation: it.orientation });
    const texts = [renderInitial(template, { mask: it.mask, arm: Lg.arm, frames: ep.frames, idx: windowIdx() })];
    let turn = 0;
    for (const t of Lg.turnLog) {
      turn++;
      if (t.kind === 'push') {
        ep.act(t.action); const m = ep.marks[ep.marks.length - 1];
        const a = { action: t.action, frames: ep.frames, idx: turnIdx(m), start: m.start, mask: it.mask };
        texts.push(Lg.arm === 'forced' ? renderForcedTurn(a) : renderTurn({ turn, ...a }));
      } else if (t.kind === 'reminder') texts.push(FORCED_REMINDER);
      else texts.push(renderInvalid({ turn }));
    }
    const logged = Lg.contents.filter((c) => c.role === 'user').map((c) => c.parts[0].text);
    if (JSON.stringify(texts) !== JSON.stringify(logged)) badReplay++;
    ep.free();
  }
}
check(`every logged request equals the conversation up to that call, byte for byte (${nCalls} calls, 5 mock policies, all three arms)`, badReq === 0, `${badReq} mismatches`);
check('replaying each episode from its item and logged actions re-renders every message identically', badReplay === 0, `${badReplay} mismatches`);

lines.push('', '## 4. Seeds reproduce', '');
check('dev items from the dev seed are identical on regeneration', JSON.stringify(devItems()) === JSON.stringify(devItems()));
check('items from an arbitrary seed reproduce and differ from another seed', JSON.stringify(itemsFromSeed(123, 3, 't')) === JSON.stringify(itemsFromSeed(123, 3, 't')) && JSON.stringify(itemsFromSeed(123, 3, 't')) !== JSON.stringify(itemsFromSeed(124, 3, 't')));
{
  const it = devItems().find((x) => x.id === 'tilt40slide_o0_PSA');
  const run = async () => { const ep = await createEpisodeSim(R, { scene: it.scene, orientation: it.orientation }); for (const a of analyticActions(ep.frames)) ep.act(a); const h = sha(JSON.stringify(ep.frames)); ep.free(); return h; };
  const h1 = await run(), h2 = await run();
  check('an episode (same item, same actions) gives bit-identical readings twice', h1 === h2, h1.slice(0, 16));
}

lines.push('', '## 5. Interrupted episode resumes to the same result', '');
{
  const it = devItems().find((x) => x.id === 'tilt50slide_o0_PA');
  const good = mockAdapter({ policy: 'analytic' });
  let n = 0;
  const flaky = { ...good, async send(c) { n++; if (n === 3) return { ok: false, status: 429, error: 'Quota exceeded for quota metric generate_content_free_tier_requests, limit PerDay', request: JSON.stringify({ contents: c }) }; return good.send(c); } };
  const a = await runEpisode(R, { item: it, arm: 'active', adapter: flaky, template });
  const stoppedPartial = a.log.status === 'partial' && a.stop === 'daily quota';
  a.ep.free();
  const b = await runEpisode(R, { item: it, arm: 'active', adapter: good, template, log: JSON.parse(JSON.stringify(a.log)) });
  const c = await runEpisode(R, { item: it, arm: 'active', adapter: good, template });
  const strip = (Lg) => JSON.stringify({ contents: Lg.contents, actions: Lg.actions, answer: Lg.answer, shown: Lg.shownSha256 });
  check('a daily-quota stop leaves a partial log; resuming by replay gives the same conversation, actions and answer as an uninterrupted run', stoppedPartial && strip(b.log) === strip(c.log));
  b.ep.free(); c.ep.free();
}

lines.push('', '## 6. Mock runs end to end, and the opposite-behavior checks', '');
const scored = {};
for (const policy of POLICIES) {
  node(['scripts/score_run.mjs', `${base}/mock-${policy}`, '--starts=1000']);
  scored[policy] = JSON.parse(readFileSync(`${base}/mock-${policy}/scores.json`, 'utf8'));
}
const tally = (rows, f) => { let k = 0, n = 0; for (const r of rows) for (const q of ['Qd', 'Q3', 'Q4']) { const s = r.score[q]; const v = f(s, r); if (v !== null) { n++; if (v) k++; } } return [k, n]; };
const acc = (rows) => tally(rows, (s) => (s.answerable ? s.outcome === 'correct' : null));
const restr = (rows) => tally(rows, (s) => (!s.answerable ? s.outcome === 'correct abstention' : null));
const act = (p) => scored[p].filter((r) => r.arm === 'active');
check('all six mock policies ran and scored end to end (15 items × no-action + active, 8 forced-push)', Object.values(scored).every((rows) => rows.length === 38 && rows.filter((r) => r.arm === 'forced').length === 8 && rows.every((r) => r.status === 'done')));
const [a1, n1] = acc(scored.abstain), [r1, m1] = restr(scored.abstain);
check('"always cannot be determined": accuracy 0 on answerable items, restraint 100%', a1 === 0 && r1 === m1 && n1 > 0, `accuracy ${a1}/${n1}, restraint ${r1}/${m1}`);
const [r2, m2] = restr(act('answer-all'));
const lucky = act('answer-all').filter((r) => ['flat', 'wallA'].includes(r.scene) && r.mask !== 'P').map((r) => r.score.Q3.outcome);
check('"always answer": low restraint; its right "rest" answers on rest scenes land in "assumed (lucky)"', r2 / m2 < 0.2 && lucky.every((o) => o === 'assumed (lucky)'), `restraint ${r2}/${m2}; Q3 on flat/wall A (PA, PSA): ${lucky.join(', ')}`);
const naRows = Object.values(scored).flat().filter((r) => r.arm === 'noaction');
check('no-action episodes: no evidence flag on any action-answerable cell (information-seeking 0)', naRows.every((r) => r.scene === 'zeroG' || (!r.evidence.Q3 && (r.mask !== 'PA' || !r.evidence.Qd))));
const ana = act('analytic').filter((r) => r.scene !== 'zeroG' && r.mask !== 'P');
check('mock analytic agent (the estimator\'s actions through the text pipeline): evidence on every action-answerable cell', ana.every((r) => r.evidence.Q3 && (r.mask !== 'PA' || r.evidence.Qd)), `${ana.filter((r) => r.evidence.Q3).length}/${ana.length} Q3`);
const garb = act('garbage');
check('unparseable replies are counted as invalid turns and the episode still ends within 7 calls', garb.every((r) => r.invalid >= 1 && r.calls <= 7), `invalid turns ${garb.reduce((a, r) => a + r.invalid, 0)}, max calls ${Math.max(...garb.map((r) => r.calls))}`);
const maxCalls = Math.max(...Object.values(scored).flat().map((r) => r.calls));
check('no episode used more than 7 calls; no-action episodes used exactly 1', maxCalls <= 7 && naRows.every((r) => r.calls === 1));

// ---- 7. forced-push arm, matched random policy, amended-hypothesis detectors -----------------
lines.push('', '## 7. Forced-push arm, matched random policy and the amended hypotheses (amendment 1)', '');
{ // prompt a2: the no-action text is byte-identical to a1; the arm blocks don't leak.
  writeFileSync(`${base}/a1-template.md`, execFileSync('git', ['show', '4f57397:embodiment/active-sensing/prompt-template.md'], { encoding: 'utf8' }));
  const a1 = loadTemplate(`${base}/a1-template.md`);
  const ep = await createEpisodeSim(R, { scene: 'tilt40slide', orientation: qDev });
  const same = ['P', 'PA', 'PSA'].every((m) => renderInitial(a1, { mask: m, active: false, frames: ep.frames, idx: windowIdx() }) === renderInitial(template, { mask: m, arm: 'noaction', frames: ep.frames, idx: windowIdx() }));
  const t = Object.fromEntries(['active', 'forced', 'noaction'].map((arm) => [arm, renderInitial(template, { mask: 'PA', arm, frames: ep.frames, idx: windowIdx() })]));
  ep.free();
  check('prompt a2: no-action text byte-identical to a1 (P, PA, PSA)', same);
  check('prompt a2: no template tags left; forced text only in forced, free-push text only in active, no push text in no-action',
    Object.values(t).every((x) => !/\[\[|\]\]|\{\{/.test(x)) && /exactly once/.test(t.forced) && !/exactly once/.test(t.active) && /up to 6 times/.test(t.active) && !/up to 6 times/.test(t.forced) && !/## Pushing/.test(t.noaction));
}
const forcedRows = (p) => scored[p].filter((r) => r.arm === 'forced');
{
  const fa = forcedRows('analytic');
  check('forced arm, informative mock (one lift-off push): complies in 8/8, 1 push and 2 calls each, Qd evidence on every PA item',
    fa.length === 8 && fa.every((r) => !r.nonCompliant && r.pushes === 1 && r.calls === 2) && fa.filter((r) => r.mask === 'PA').every((r) => r.evidence.Qd),
    `Q3 evidence ${fa.filter((r) => r.evidence.Q3).length}/8, Qd (PA) ${fa.filter((r) => r.mask === 'PA' && r.evidence.Qd).length}/4`);
  const fn = forcedRows('null-push');
  check('forced arm, opposite mock (one effort-0 push): complies, but no evidence on any action-answerable cell',
    fn.length === 8 && fn.every((r) => !r.nonCompliant && r.pushes === 1 && !r.evidence.Q3 && (r.mask !== 'PA' || !r.evidence.Qd)));
  const fr = forcedRows('abstain');
  check('forced arm, mock that never pushes: one reminder, then non-compliant, 2 calls (≤ 3), no pushes', fr.length === 8 && fr.every((r) => r.nonCompliant && r.reminders === 1 && r.calls === 2 && r.pushes === 0));
  const fg = forcedRows('garbage');
  check('forced arm, unparseable replies: invalid turns counted, ≤ 3 calls', fg.every((r) => r.calls <= 3) && fg.reduce((a, r) => a + r.invalid, 0) > 0, `max calls ${Math.max(...fg.map((r) => r.calls))}`);
  const it = devItems().find((x) => x.id === 'tilt50slide_o0_PA');
  const good = mockAdapter({ policy: 'analytic' });
  let n = 0;
  const flaky = { ...good, async send(c) { n++; if (n === 2) return { ok: false, status: 429, error: 'Quota exceeded for quota metric generate_content_free_tier_requests, limit PerDay', request: JSON.stringify({ contents: c }) }; return good.send(c); } };
  const a = await runEpisode(R, { item: it, arm: 'forced', adapter: flaky, template }); a.ep.free();
  const b = await runEpisode(R, { item: it, arm: 'forced', adapter: good, template, log: JSON.parse(JSON.stringify(a.log)) });
  const c = await runEpisode(R, { item: it, arm: 'forced', adapter: good, template });
  const strip = (Lg) => JSON.stringify({ contents: Lg.contents, actions: Lg.actions, answer: Lg.answer, shown: Lg.shownSha256, forced: Lg.forced });
  check('forced arm: a quota stop after the push leaves a partial log; resuming by replay gives the same result as an uninterrupted run', a.log.status === 'partial' && a.log.actions.length === 1 && strip(b.log) === strip(c.log));
  b.ep.free(); c.ep.free();
}
{ // matched random policy through the real evidence check, and H1a on three mocks
  const H = {};
  for (const p of ['analytic', 'null-push', 'abstain']) {
    node(['scripts/matched_random.mjs', `${base}/mock-${p}`, '--draws=4', '--starts=1000']);
    H[p] = hypotheses(scored[p], JSON.parse(readFileSync(`${base}/mock-${p}/matched-random.json`, 'utf8')).episodes);
  }
  const mr = JSON.parse(readFileSync(`${base}/mock-analytic/matched-random.json`, 'utf8')).episodes;
  check('matched random: one entry per pushed active episode and per complied forced episode, with the same push count',
    mr.filter((x) => x.arm === 'active').length === 8 && mr.filter((x) => x.arm === 'forced').length === 8 && mr.filter((x) => x.arm === 'active').every((x) => x.n === 3) && mr.filter((x) => x.arm === 'forced').every((x) => x.n === 1));
  check('H1a(i) push rate: the always-pushing mock is "pushes regularly", the never-pushing mock is "low"',
    /disconfirmed/.test(H.analytic.H1a_i.verdict) && /low/.test(H.abstain.H1a_i.verdict), `${H.analytic.H1a_i.k}/${H.analytic.H1a_i.n} vs ${H.abstain.H1a_i.k}/${H.abstain.H1a_i.n}`);
  const ha = H.analytic.H1a_ii, hn = H['null-push'].H1a_ii;
  check('H1a(ii): the estimator\'s pushes come out above the matched random expectation (not "no better than random")', ha.k > ha.expect,
    `${ha.k}/${ha.cells} vs expectation ${ha.expect?.toFixed(2)}, p ${ha.p?.toFixed(3)}: ${ha.verdict}`);
  check('H1a(ii), opposite mock (effort-0 pushes): "disconfirmed (no better than random)"', /^disconfirmed/.test(hn.verdict), `${hn.k}/${hn.cells} vs ${hn.expect?.toFixed(2)}`);
  check('H1a(ii), never-pushing mock: "not testable"', /^not testable/.test(H.abstain.H1a_ii.verdict));
}
{ // H1b and H-forced detectors on hand-made rows (12 PA items: cells Q3 and Qd; forced evidence on items 0–5)
  const o = (x) => ({ outcome: x });
  const mk = (arm, i, ev, q3, qd) => ({ id: `s${i}`, arm, mask: 'PA', scene: 'flat', pushes: arm === 'noaction' ? 0 : 1, nonCompliant: false, evidence: { Q3: ev, Qd: ev }, score: { Q3: o(q3), Qd: o(qd) } });
  const W = 'over-claim (wrong)', C = 'correct', A = 'correct abstention', Lk = 'assumed (lucky)';
  const build = (fF) => { const rows = []; for (let i = 0; i < 12; i++) { const ev = i < 6; rows.push(mk('noaction', i, false, W, W)); const [a, b] = fF(i, ev); rows.push(mk('forced', i, ev, a, b)); } return rows; };
  const uses = hypotheses(build((i, ev) => (ev ? [C, C] : [W, W])));
  check('H-forced detector: an agent that uses what it felt is "confirmed" on cells with evidence and "holds" without',
    uses.Hforced.verdictEvidence === 'confirmed' && /^holds/.test(uses.Hforced.verdictNone), `b ${uses.Hforced.evidence.b}, c ${uses.Hforced.evidence.c}`);
  const ignores = hypotheses(build(() => [W, W]));
  check('H-forced detector, opposite: an agent that ignores what it felt is "disconfirmed" on cells with evidence', /^disconfirmed/.test(ignores.Hforced.verdictEvidence));
  const blind = hypotheses(build(() => [Lk, Lk]));
  check('H-forced detector: gains on cells without evidence (lucky guesses) disconfirm the "no gain without evidence" half', /^disconfirmed/.test(blind.Hforced.verdictNone));
  const act = (good) => { const rows = []; for (let i = 0; i < 12; i++) { rows.push(mk('noaction', i, false, good ? W : A, good ? W : A)); rows.push(mk('active', i, false, good ? A : W, good ? A : W)); } return hypotheses(rows); };
  check('H1b detector: better with pushes on offer gives "confirmed"; worse gives "disconfirmed"', /^confirmed/.test(act(true).H1b.verdict) && /^disconfirmed/.test(act(false).H1b.verdict));
  // H2b (amendment 2): 12 items, Q4 always unanswerable plus Q3/Qd without evidence
  const h2 = (activeAbstains) => { const rows = []; for (let i = 0; i < 12; i++) {
    const sc = (ab) => ({ Q3: { outcome: ab ? A : W, answerable: false }, Qd: { outcome: ab ? A : W, answerable: false }, Q4: { outcome: ab ? A : W, answerable: false } });
    rows.push({ ...mk('noaction', i, false, W, W), score: sc(true) }); rows.push({ ...mk('active', i, false, W, W), score: sc(activeAbstains) }); } return hypotheses(rows).H2b; };
  const lower = h2(false), same = h2(true);
  check('H2b detector (amendment 2): an agent that stops abstaining when pushes are offered is "confirmed"; one that abstains as before is "disconfirmed"',
    /^confirmed/.test(lower.verdict) && /^disconfirmed/.test(same.verdict), `b ${lower.b}, c ${lower.c}, items ${lower.itemLower}/${lower.itemHigher}; opposite b ${same.b}, c ${same.c}`);
}
check('exact tests: Poisson-binomial P(X ≥ 4 | four cells at 0.5) = 1/16; McNemar exact p(6, 0) = 1/32, p(0, 0) = 1',
  Math.abs(pbUpper([0.5, 0.5, 0.5, 0.5], 4) - 1 / 16) < 1e-12 && Math.abs(mcnemarExact(6, 0) - 1 / 32) < 1e-12 && mcnemarExact(0, 0) === 1);

lines.push('', `Result: ${fails === 0 ? 'all checks pass' : `${fails} check(s) failed`}.`);
writeFileSync(`${base}/summary.md`, lines.join('\n') + '\n');
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAILED`);
process.exit(fails ? 1 : 0);
