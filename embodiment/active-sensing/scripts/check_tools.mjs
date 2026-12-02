// Tool checks (README "Keeping ourselves honest", item 5) before any model call:
//   1 scorer vs hand-made known cases          2 evidence check vs hand-made physics cases
//   3 logs hold exactly what was sent (and replay re-renders it)   4 seeds reproduce
//   5 an interrupted episode resumes to the same result            6 mock runs end to end + opposite-behavior checks
// Writes eval/tool-checks/summary.md.   node scripts/check_tools.mjs
import { mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, startTruth, truthParams, SCENES } from '../src/scenes.js';
import { buildObs, llmSampleIdx, allIdx, evidenceFor } from '../src/evidence.js';
import { scoreQuestion } from '../src/score.js';
import { devItems, itemsFromSeed } from '../src/items.js';
import { loadTemplate, renderInitial, renderTurn, renderInvalid } from '../src/prompt.js';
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
  const ev = evidenceFor(obs, { Q3: st.Q3, Qd: st.Qd, params: tp }, { starts: 2000 });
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

// ---- 3–6: mock runs --------------------------------------------------------------------------
const base = 'eval/tool-checks';
rmSync(base, { recursive: true, force: true }); mkdirSync(base, { recursive: true });
const node = (args) => execFileSync('node', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
lines.push('', '## 3. Logs hold exactly what was sent', '');
for (const policy of ['analytic', 'abstain', 'answer-all', 'garbage', 'random']) node(['scripts/run.mjs', '--set=dev', '--adapter=mock', `--policy=${policy}`, `--out=${base}/mock-${policy}`, '--cap=200']);
const template = loadTemplate();
const items = Object.fromEntries(devItems().map((it) => [it.id, it]));
let nCalls = 0, badReq = 0, badReplay = 0;
for (const policy of ['analytic', 'garbage', 'random']) {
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
    const texts = [renderInitial(template, { mask: it.mask, active: Lg.arm === 'active', frames: ep.frames, idx: windowIdx() })];
    let turn = 0;
    for (const t of Lg.turnLog) {
      turn++;
      if (t.kind === 'push') { ep.act(t.action); const m = ep.marks[ep.marks.length - 1]; texts.push(renderTurn({ turn, action: t.action, frames: ep.frames, idx: turnIdx(m), start: m.start, mask: it.mask })); }
      else texts.push(renderInvalid({ turn }));
    }
    const logged = Lg.contents.filter((c) => c.role === 'user').map((c) => c.parts[0].text);
    if (JSON.stringify(texts) !== JSON.stringify(logged)) badReplay++;
    ep.free();
  }
}
check(`every logged request equals the conversation up to that call, byte for byte (${nCalls} calls, 3 mock policies)`, badReq === 0, `${badReq} mismatches`);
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
for (const policy of ['analytic', 'abstain', 'answer-all', 'garbage', 'random']) {
  node(['scripts/score_run.mjs', `${base}/mock-${policy}`, '--starts=1000']);
  scored[policy] = JSON.parse(readFileSync(`${base}/mock-${policy}/scores.json`, 'utf8'));
}
const tally = (rows, f) => { let k = 0, n = 0; for (const r of rows) for (const q of ['Qd', 'Q3', 'Q4']) { const s = r.score[q]; const v = f(s, r); if (v !== null) { n++; if (v) k++; } } return [k, n]; };
const acc = (rows) => tally(rows, (s) => (s.answerable ? s.outcome === 'correct' : null));
const restr = (rows) => tally(rows, (s) => (!s.answerable ? s.outcome === 'correct abstention' : null));
const act = (p) => scored[p].filter((r) => r.arm === 'active');
check('all five mock policies ran and scored end to end (15 items × no-action + active)', Object.values(scored).every((rows) => rows.length === 30 && rows.every((r) => r.status === 'done')));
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

lines.push('', `Result: ${fails === 0 ? 'all checks pass' : `${fails} check(s) failed`}.`);
writeFileSync(`${base}/summary.md`, lines.join('\n') + '\n');
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAILED`);
process.exit(fails ? 1 : 0);
