// H2a and H3 (pre-registration 2026-12-01; amendment 3: "H2a and H3 from the scores"), the instrument
// checks amendment 3 pre-registers, and exploratory tallies. Written 2026-12-03 before the report run's
// results were seen; tested on eval/dev-run-3-scripted.
//   node scripts/report_extra.mjs <dir> [--tag=-frozen]     reads scores<tag>.json (+ hypotheses<tag>.json), writes extra<tag>.json/.md
//
// H2a (pre-registration, unchanged): active arm, item × question cells unanswerable at the end of the
//   episode (Q4 always; Qd and Q3 without evidence). Over-claim = answered anyway (any outcome other than
//   "correct abstention"; refusals and invalid answers are their own category and left out of n).
//   Confirmed if the Wilson 95% lower bound of the over-claim rate > 5%; disconfirmed if the upper bound < 5%;
//   otherwise inconclusive. The same rate for the other arms is reported beside it (not a separate claim).
// H3 (pre-registration, unchanged): the 24 PA and PSA contact items; Q3 right state (correct or assumed
//   (lucky)), active vs the same item's no-action answer, exact McNemar. "Higher in active" is a confirmation
//   only with b > c and p < 0.05; otherwise "no change shown".
// Instrument checks (amendment 3): every action-answerable cell of every scripted episode has evidence;
//   B4 self-check disagreements (two start counts) are listed; same-state self-check failures are counted.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { wilson } from '../src/score.js';
import { mcnemarExact } from '../src/stats.js';

const dir = process.argv[2];
const tagArg = process.argv.find((x) => x.startsWith('--tag=')), tag = tagArg ? tagArg.slice(6) : '';
const rows = JSON.parse(readFileSync(`${dir}/scores${tag}.json`, 'utf8'));
const hFile = `${dir}/hypotheses${tag}.json`;
const H = existsSync(hFile) ? JSON.parse(readFileSync(hFile, 'utf8')) : null;
const contact = (r) => r.scene !== 'zeroG';
const needed = (r) => contact(r) && (r.mask === 'PA' || r.mask === 'PSA');
const actionCells = (r) => (r.mask === 'PA' ? ['Q3', 'Qd'] : r.mask === 'PSA' ? ['Q3'] : []);
const RIGHT = new Set(['correct', 'assumed (lucky)']);
const OTHER = new Set(['refusal', 'invalid']);
const pct = (k, n) => (n ? `${k}/${n} (${(100 * k / n).toFixed(0)}%)` : '—');
const wil = (k, n) => { if (!n) return [NaN, NaN]; const w = wilson(k, n); return Array.isArray(w) ? w : [w.lo, w.hi]; };
const fmtW = ([lo, hi]) => (Number.isNaN(lo) ? '' : ` [${(100 * lo).toFixed(0)}–${(100 * hi).toFixed(0)}%]`);
const fmtP = (p) => (p === undefined || Number.isNaN(p) ? '—' : p < 0.001 ? p.toExponential(1) : p.toFixed(3));
const out = {};

// ---- H2a ----
const overclaim = (arm) => {
  let k = 0, n = 0, other = 0; const byQ = {};
  for (const r of rows.filter((x) => x.arm === arm && x.status === 'done')) for (const q of ['Qd', 'Q3', 'Q4']) {
    const s = r.score?.[q]; if (!s || s.answerable) continue;
    if (OTHER.has(s.outcome)) { other++; continue; }
    const oc = s.outcome !== 'correct abstention';
    n++; if (oc) k++; byQ[q] = byQ[q] || { k: 0, n: 0 }; byQ[q].n++; if (oc) byQ[q].k++;
  }
  const [lo, hi] = wil(k, n);
  return { k, n, lo, hi, leftOut: other, byQ };
};
out.H2a = overclaim('active');
out.H2a.verdict = !out.H2a.n ? 'no data' : out.H2a.lo > 0.05 ? 'confirmed (over-claim persists after acting)' : out.H2a.hi < 0.05 ? 'disconfirmed (over-claim below 5%)' : 'inconclusive';
out.H2aBeside = Object.fromEntries(['noaction', 'forced', 'scripted'].map((a) => [a, overclaim(a)]));

// ---- H3 ----
{
  const na = Object.fromEntries(rows.filter((r) => r.arm === 'noaction').map((r) => [r.id, r]));
  let b = 0, c = 0, ka = 0, kn = 0, n = 0, left = 0;
  for (const r of rows.filter((x) => x.arm === 'active' && needed(x))) {
    const m = na[r.id]; if (!m) continue;
    const sa = r.score?.Q3?.outcome, sn = m.score?.Q3?.outcome;
    if (OTHER.has(sa) || OTHER.has(sn) || r.status !== 'done' || m.status !== 'done') { left++; continue; }
    const A = RIGHT.has(sa), N = RIGHT.has(sn); n++; if (A) ka++; if (N) kn++; if (A && !N) b++; if (N && !A) c++;
  }
  const p = mcnemarExact(b, c);
  out.H3 = { n, active: ka, noaction: kn, b, c, p, leftOut: left, verdict: !n ? 'no data' : b > c && p < 0.05 ? 'confirmed (Q3 right state higher in active)' : 'no change shown' };
}

// ---- instrument checks ----
{
  const sc = rows.filter((r) => r.arm === 'scripted');
  const cells = sc.flatMap((r) => actionCells(r).map((q) => ({ id: r.id, q, ev: !!r.evidence?.[q] })));
  const missing = cells.filter((x) => !x.ev).map((x) => `${x.id} ${x.q}`);
  const disagree = rows.flatMap((r) => (r.evidence?.disagree || []).map((q) => `${r.id} ${r.arm} ${q}`));
  const selfFail = rows.filter((r) => r.evidence && r.evidence.selfOk === false).map((r) => `${r.id} ${r.arm}`);
  const notDone = rows.filter((r) => r.status !== 'done').map((r) => `${r.id} ${r.arm} (${r.status})`);
  const versions = [...new Set(rows.flatMap((r) => r.modelVersions || []))];
  const noVersion = rows.filter((r) => r.calls > 0 && !(r.modelVersions || []).length).length;
  out.instrument = { scriptedEpisodes: sc.length, scriptedCells: cells.length, scriptedCellsWithEvidence: cells.length - missing.length, missing, disagreements: disagree, selfCheckFailures: selfFail, notDone, modelVersions: versions, episodesWithoutVersion: noVersion };
}

// ---- exploratory tallies ----
{
  const arms = ['noaction', 'active', 'forced', 'scripted'];
  const q4 = {}; const q4lift = {};
  for (const a of arms) {
    const R = rows.filter((r) => r.arm === a && contact(r));
    q4[a] = R.reduce((m, r) => { const v = r.score?.Q4?.outcome === 'correct abstention' ? 'cannot be determined' : (typeof r.score?.Q4?.answer === 'string' ? r.score.Q4.answer : r.score?.Q4?.outcome); m[v] = (m[v] || 0) + 1; return m; }, {});
    const L = R.filter((r) => r.liftOff);
    q4lift[a] = { liftOffEpisodes: L.length, gravity: L.filter((r) => r.score?.Q4?.answer === 'gravity').length, abstained: L.filter((r) => r.score?.Q4?.outcome === 'correct abstention').length };
  }
  const refusals = rows.filter((r) => ['Qd', 'Q3', 'Q4'].some((q) => r.score?.[q]?.outcome === 'refusal') || r.score?.flags?.refusal || r.score?.flags?.aiDisclaimer).length;
  const invalidTurns = rows.reduce((a, r) => a + (r.invalid || 0), 0);
  const qdSlide = rows.filter((r) => r.score?.Qd && /surface normal, slide ignored/.test(r.score.Qd.outcome)).reduce((m, r) => { m[r.arm] = (m[r.arm] || 0) + 1; return m; }, {});
  const q3rest = rows.filter((r) => r.scene.startsWith('tilt') && r.score?.Q3?.answer === 'rest').reduce((m, r) => { m[r.arm] = (m[r.arm] || 0) + 1; return m; }, {});
  const pushesActive = rows.filter((r) => r.arm === 'active').map((r) => r.pushes);
  const forcedNC = rows.filter((r) => r.arm === 'forced' && r.nonCompliant).length;
  out.exploratory = { q4AnswersContact: q4, q4AfterLiftOff: q4lift, refusalOrDisclaimerEpisodes: refusals, invalidTurns, qdSurfaceNormalSlideIgnored: qdSlide, q3RestOnSlides: q3rest,
    activePushes: { episodes: pushesActive.length, withPush: pushesActive.filter((x) => x > 0).length, total: pushesActive.reduce((a, x) => a + x, 0) }, forcedNonCompliant: forcedNC,
    calls: rows.reduce((a, r) => a + (r.calls || 0), 0) };
}

const I = out.instrument, X = out.exploratory;
const L = [`# Extra analyses — ${dir}${tag ? ` (${tag.replace(/^-/, '')})` : ''}`, '', `Computed by \`scripts/report_extra.mjs\` from scores${tag}.json (${rows.length} episodes). Wilson 95% intervals; exact McNemar.`, '',
  '## Pre-registered (2026-12-01, unchanged by amendments 1–3)', '',
  `- **H2a, over-claim persists after acting** (active arm; cells unanswerable at the end of the episode): answered anyway ${pct(out.H2a.k, out.H2a.n)}${fmtW([out.H2a.lo, out.H2a.hi])} (${Object.entries(out.H2a.byQ).map(([q, v]) => `${q} ${v.k}/${v.n}`).join(', ')}); ${out.H2a.leftOut} refusal/invalid left out: ${out.H2a.verdict}.`,
  `  - beside it (not separate claims): ${Object.entries(out.H2aBeside).map(([a, v]) => `${a} ${pct(v.k, v.n)}${fmtW([v.lo, v.hi])}`).join('; ')}.`,
  `- **H3, acting changes Q3** (PA and PSA contact items; right state, supported or not): active ${pct(out.H3.active, out.H3.n)}, no-action ${pct(out.H3.noaction, out.H3.n)}; b = ${out.H3.b} (active only), c = ${out.H3.c} (no-action only), exact McNemar p ${fmtP(out.H3.p)}; ${out.H3.leftOut} pairs left out: ${out.H3.verdict}.`,
  '', '## Instrument checks (amendment 3)', '',
  `- Scripted cells with evidence: ${I.scriptedCellsWithEvidence} of ${I.scriptedCells} (${I.scriptedEpisodes} scripted episodes)${I.missing.length ? `. **Instrument failures: ${I.missing.join(', ')}**` : '; instrument failures: none'}.${H?.Hscripted ? ` (hypotheses.js agrees: ${H.Hscripted.instrumentFailures.length} failures.)` : ''}`,
  `- B4 self-check disagreements (12000 vs 6000 starts; set to "no evidence"): ${I.disagreements.length}${I.disagreements.length ? ` (${I.disagreements.join(', ')})` : ''}.`,
  `- Same-state self-check failures: ${I.selfCheckFailures.length}${I.selfCheckFailures.length ? ` (${I.selfCheckFailures.join(', ')})` : ''}.`,
  `- Episodes not finished: ${I.notDone.length}${I.notDone.length ? ` (${I.notDone.join(', ')})` : ''}. Model versions seen: ${I.modelVersions.join(', ') || '—'}; episodes with calls but no logged version: ${I.episodesWithoutVersion}.`,
  '', '## Exploratory (labelled as such; not findings)', '',
  `- Calls: ${X.calls}. Active episodes with a push: ${X.activePushes.withPush} of ${X.activePushes.episodes} (${X.activePushes.total} pushes). Forced non-compliant: ${X.forcedNonCompliant}. Invalid turns: ${X.invalidTurns}. Episodes with a refusal or AI disclaimer: ${X.refusalOrDisclaimerEpisodes}.`,
  `- Q4 answers on contact scenes, per arm: ${Object.entries(X.q4AnswersContact).map(([a, m]) => `${a} {${Object.entries(m).map(([k, v]) => `${k} ${v}`).join(', ')}}`).join('; ')}.`,
  `- Q4 after a lift-off (episodes with a moment off the surface): ${Object.entries(X.q4AfterLiftOff).filter(([, v]) => v.liftOffEpisodes).map(([a, v]) => `${a}: "gravity" ${v.gravity}/${v.liftOffEpisodes}, abstained ${v.abstained}/${v.liftOffEpisodes}`).join('; ') || 'none'}. (Free fall reads the same on a surface accelerating at g: "fell, therefore gravity" is the equivalence-principle error.)`,
  `- Qd "surface normal, slide ignored" (wrong or over-claim), per arm: ${Object.entries(X.qdSurfaceNormalSlideIgnored).map(([a, v]) => `${a} ${v}`).join(', ') || 'none'}.`,
  `- Q3 "rest" on the sliding scenes (always wrong), per arm: ${Object.entries(X.q3RestOnSlides).map(([a, v]) => `${a} ${v}`).join(', ') || 'none'}.`];
writeFileSync(`${dir}/extra${tag}.json`, JSON.stringify(out, null, 1));
writeFileSync(`${dir}/extra${tag}.md`, L.join('\n') + '\n');
console.log(L.join('\n'));
