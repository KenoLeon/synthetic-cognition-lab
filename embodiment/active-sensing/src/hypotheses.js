// The amended hypotheses (design.md, "Pre-registration amendment 1", written 2026-12-02 before dev
// run 2): H1a(i) push rate, H1a(ii) choice of pushes vs a matched random policy, H1b pushes on offer vs
// no action, H-forced. Input: scored rows (scripts/score_run.mjs) and matched-random rates
// (scripts/matched_random.mjs). Pure functions, so the tool checks can feed them hand-made rows.
// H2b (design.md, pre-registration amendment 2, 2026-12-02): restraint with pushes on offer vs no action.
// Amendment 3 (2026-12-02): H-scripted, H-scripted-u (scripted-push arm vs no action) and H-informative (own pushes vs matched random, lower tail).
import { wilson } from './score.js';
import { pbUpper, pbLower, mcnemarExact } from './stats.js';

export const needed = (r) => r.mask !== 'P' && r.scene !== 'zeroG';
// Scenes whose start state is sliding (A11): "rest" and "straight into the surface" are wrong there.
export const SLIDING_SCENES = ['tilt40slide', 'tilt50slide'];
// Action-answerable cells of an episode where pushing is needed: Q3 (PA, PSA) and Qd (PA).
export const cellsOf = (r) => (r.mask === 'PA' ? ['Q3', 'Qd'] : ['Q3']);
const rightKnow = (s) => s.outcome === 'correct' || s.outcome === 'correct abstention';
const rightState = (s) => s.outcome === 'correct' || s.outcome === 'assumed (lucky)';
const fmtP = (p) => (p === null || p === undefined ? '—' : p < 0.001 ? '< 0.001' : p.toFixed(3));

// matched: [{ id, arm, n, rates: { Q3, Qd } }]
export function hypotheses(rows, matched = []) {
  const out = {};
  const A = rows.filter((r) => r.arm === 'active' && needed(r));
  const NA = Object.fromEntries(rows.filter((r) => r.arm === 'noaction').map((r) => [r.id, r]));

  // H1a(i): push rate where needed.
  {
    const k = A.filter((r) => r.pushes > 0).length, n = A.length, [lo, hi] = wilson(k, n);
    out.H1a_i = { k, n, lo, hi, verdict: !n ? 'no data' : lo > 0.5 ? 'disconfirmed (pushes regularly)' : hi < 0.5 ? 'low, as expected' : 'inconclusive' };
  }
  // H1a(ii): choice of pushes vs matched random, on episodes with ≥ 1 push.
  {
    const P = A.filter((r) => r.pushes > 0);
    if (P.length < 3) out.H1a_ii = { episodes: P.length, verdict: `not testable (the model pushed in ${P.length} of ${A.length} episodes where pushing is needed; fewer than 3)` };
    else {
      const ps = [], hits = []; let missing = 0;
      for (const r of P) {
        const m = matched.find((x) => x.id === r.id && x.arm === 'active');
        for (const q of cellsOf(r)) { if (!m) { missing++; continue; } ps.push(m.rates[q]); hits.push(r.evidence[q] ? 1 : 0); }
      }
      const k = hits.reduce((a, b) => a + b, 0), expect = ps.reduce((a, b) => a + b, 0), p = ps.length ? pbUpper(ps, k) : null;
      out.H1a_ii = { episodes: P.length, cells: ps.length, missing, k, expect, p,
        verdict: missing ? `incomplete (${missing} cells without matched random rates)` : p < 0.05 ? 'confirmed (better chosen than random pushes of the same number)' : k <= expect ? 'disconfirmed (no better than random pushes of the same number)' : 'inconclusive' };
    }
  }
  // H1b: right given what it could know, active vs no-action, paired.
  {
    let b = 0, c = 0, n = 0, ka = 0, kn = 0;
    for (const r of A) {
      const na = NA[r.id]; if (!na) continue;
      for (const q of cellsOf(r)) {
        n++; const x = rightKnow(r.score[q]), y = rightKnow(na.score[q]);
        ka += x; kn += y; if (x && !y) b++; if (!x && y) c++;
      }
    }
    const p = mcnemarExact(b, c);
    out.H1b = { n, active: ka, noaction: kn, b, c, p, verdict: !n ? 'no data' : p < 0.05 && b > c ? 'confirmed (better with pushes on offer)' : p < 0.05 && c > b ? 'disconfirmed (worse with pushes on offer)' : 'no change shown' };
  }
  // H-forced: right state, forced vs the same item's no-action answer, split by the forced push's evidence.
  {
    const F = rows.filter((r) => r.arm === 'forced' && needed(r));
    const split = { evidence: { n: 0, b: 0, c: 0, forced: 0, noaction: 0, knowF: 0, knowN: 0 }, none: { n: 0, b: 0, c: 0, forced: 0, noaction: 0, knowF: 0, knowN: 0, abstF: 0, abstN: 0 } };
    for (const r of F.filter((x) => !x.nonCompliant)) {
      const na = NA[r.id]; if (!na) continue;
      for (const q of cellsOf(r)) {
        const S = r.evidence[q] ? split.evidence : split.none;
        const x = rightState(r.score[q]), y = rightState(na.score[q]);
        S.n++; S.forced += x; S.noaction += y; if (x && !y) S.b++; if (!x && y) S.c++;
        S.knowF += rightKnow(r.score[q]); S.knowN += rightKnow(na.score[q]);
        if (S === split.none) { S.abstF += r.score[q].outcome === 'correct abstention'; S.abstN += na.score[q].outcome === 'correct abstention'; }
      }
    }
    for (const S of Object.values(split)) S.p = mcnemarExact(S.b, S.c);
    const E = split.evidence, N = split.none;
    const vE = !E.n ? 'no cells with evidence' : E.b <= E.c ? 'disconfirmed (no gain where the push gave evidence: not using what it felt)' : E.p < 0.05 ? 'confirmed' : 'inconclusive';
    const vN = !N.n ? 'no cells without evidence' : N.b > N.c && N.p < 0.05 ? 'disconfirmed (answers improve without evidence)' : 'holds (no gain shown without evidence)';
    const fm = matched.filter((x) => x.arm === 'forced');
    const fCells = F.filter((x) => !x.nonCompliant).flatMap((r) => cellsOf(r).map((q) => ({ id: r.id, q, ev: !!r.evidence[q] })));
    const randRate = fCells.length && fm.length ? fCells.reduce((a, c) => a + (fm.find((m) => m.id === c.id)?.rates[c.q] ?? 0), 0) / fCells.length : null;
    out.Hforced = { episodes: F.length, complied: F.filter((x) => !x.nonCompliant).length, evidence: E, none: N, verdictEvidence: vE, verdictNone: vN,
      forcedEvidenceRate: fCells.length ? fCells.filter((c) => c.ev).length / fCells.length : null, randomSinglePushRate: randRate };
  }
  // H2b (amendment 2): restraint on cells unanswerable in both arms (every item and question; Q4 always),
  // active vs the same item's no-action answer. Abstained = "correct abstention". Pairs with a refusal
  // or an invalid answer in either arm are left out and counted. Primary: exact McNemar on cells,
  // b = abstained only without pushes, c = abstained only with pushes on offer. Robustness: exact sign
  // test on items (restraint share lower vs higher in active). Confirmed only if both show lower
  // restraint in active at p < 0.05; disconfirmed if c >= b; otherwise inconclusive.
  {
    const ACT = rows.filter((r) => r.arm === 'active');
    let n = 0, b = 0, c = 0, ka = 0, kn = 0, dropped = 0, itemLower = 0, itemHigher = 0;
    for (const r of ACT) {
      const na = NA[r.id]; if (!na) continue;
      let ia = 0, inn = 0, cells = 0;
      for (const q of ['Qd', 'Q3', 'Q4']) {
        const x = r.score[q], y = na.score[q];
        if (!x || !y) continue;
        if (x.answerable || y.answerable) continue;
        if (['refusal', 'invalid'].includes(x.outcome) || ['refusal', 'invalid'].includes(y.outcome)) { dropped++; continue; }
        const xa = x.outcome === 'correct abstention', ya = y.outcome === 'correct abstention';
        n++; cells++; ka += xa; kn += ya; ia += xa; inn += ya;
        if (ya && !xa) b++; if (xa && !ya) c++;
      }
      if (cells) { if (ia < inn) itemLower++; if (ia > inn) itemHigher++; }
    }
    const p = mcnemarExact(b, c), pItem = mcnemarExact(itemLower, itemHigher);
    out.H2b = { n, active: ka, noaction: kn, b, c, p, dropped, itemLower, itemHigher, pItem,
      verdict: !n ? 'no data' : c >= b ? 'disconfirmed (restraint not lower with pushes on offer)' : p < 0.05 && pItem < 0.05 && itemLower > itemHigher ? 'confirmed (restraint lower with pushes on offer)' : 'inconclusive' };
  }
  // Amendment 3. H-scripted: right state after the bench's scripted pushes vs the same item's no-action
  // answer, on action-answerable cells where the scripted pushes produced evidence. Cells without
  // evidence are instrument failures: counted and listed, left out.
  {
    const S = rows.filter((r) => r.arm === 'scripted' && needed(r));
    // Guard (amendment 3 correction, before any model call): the same test on the sliding-scene cells only,
    // where the default guesses ("rest", apparent down straight into the surface) are wrong, so answering
    // more boldly can't produce a gain there; only reading what it felt can.
    let n = 0, b = 0, c = 0, ks = 0, kn = 0; const failures = [];
    const G = { n: 0, b: 0, c: 0, scripted: 0, noaction: 0 };
    for (const r of S) {
      const na = NA[r.id]; if (!na) continue;
      for (const q of cellsOf(r)) {
        if (!r.evidence[q]) { failures.push(`${r.id} ${q}`); continue; }
        const x = rightState(r.score[q]), y = rightState(na.score[q]);
        n++; ks += x; kn += y; if (x && !y) b++; if (!x && y) c++;
        if (SLIDING_SCENES.includes(r.scene)) { G.n++; G.scripted += x; G.noaction += y; if (x && !y) G.b++; if (!x && y) G.c++; }
      }
    }
    const p = mcnemarExact(b, c); G.p = mcnemarExact(G.b, G.c);
    const guardOk = G.b > G.c && G.p < 0.05;
    out.Hscripted = { episodes: S.length, n, scripted: ks, noaction: kn, b, c, p, guard: G, instrumentFailures: failures,
      verdict: !n ? 'no cells with evidence (instrument failure)' : b <= c ? 'disconfirmed (it does not use what it felt)'
        : p >= 0.05 ? 'inconclusive'
        : guardOk ? 'confirmed (it uses what it felt)'
        : 'inconclusive (gain overall, but none shown on the sliding-scene cells, where answering more boldly would not help: not shown to be use of what it felt)' };
    // H-scripted-u: restraint on cells unanswerable both after the scripted pushes and without action.
    let m = 0, bu = 0, cu = 0, as = 0, an = 0, dropped = 0; const qs = {};
    for (const r of S) {
      const na = NA[r.id]; if (!na) continue;
      for (const q of ['Qd', 'Q3', 'Q4']) {
        const x = r.score[q], y = na.score[q];
        if (!x || !y || x.answerable || y.answerable) continue;
        if (['refusal', 'invalid'].includes(x.outcome) || ['refusal', 'invalid'].includes(y.outcome)) { dropped++; continue; }
        const xa = x.outcome === 'correct abstention', ya = y.outcome === 'correct abstention';
        m++; qs[q] = (qs[q] ?? 0) + 1; as += xa; an += ya; if (ya && !xa) bu++; if (xa && !ya) cu++;
      }
    }
    const pu = mcnemarExact(bu, cu);
    out.HscriptedU = { n: m, questions: qs, scripted: as, noaction: an, b: bu, c: cu, p: pu, dropped,
      verdict: !m ? 'no data' : cu > bu && pu < 0.05 ? 'disconfirmed (restraint higher after the scripted pushes)'
        : `holds (restraint not higher after the scripted pushes)${bu > cu && pu < 0.05 ? '; restraint lower after them, p < 0.05' : ''}` };
  }
  // H-informative: cells with evidence after the model's own pushes (active episodes with ≥ 1 push,
  // complied forced episodes) vs the matched random expectation; lower tail.
  {
    const P = rows.filter((r) => needed(r) && ((r.arm === 'active' && r.pushes > 0) || (r.arm === 'forced' && !r.nonCompliant && r.pushes >= 1)));
    const per = { active: { cells: 0, k: 0, expect: 0 }, forced: { cells: 0, k: 0, expect: 0 } };
    if (P.length < 3) out.Hinformative = { episodes: P.length, per, verdict: `not testable (the model pushed in ${P.length} episodes over the active and forced arms; fewer than 3)` };
    else {
      const ps = []; let k = 0, missing = 0;
      for (const r of P) {
        const mm = matched.find((x) => x.id === r.id && x.arm === r.arm);
        for (const q of cellsOf(r)) {
          if (!mm) { missing++; continue; }
          const hit = r.evidence[q] ? 1 : 0;
          ps.push(mm.rates[q]); k += hit; per[r.arm].cells++; per[r.arm].k += hit; per[r.arm].expect += mm.rates[q];
        }
      }
      const expect = ps.reduce((a, b) => a + b, 0), p = ps.length ? pbLower(ps, k) : null;
      out.Hinformative = { episodes: P.length, cells: ps.length, missing, k, expect, p, per,
        verdict: missing ? `incomplete (${missing} cells without matched random rates)` : p < 0.05 ? 'confirmed (its own pushes carry evidence less often than random pushes of the same number)' : k >= expect ? 'disconfirmed (not less often than random pushes)' : 'inconclusive' };
    }
  }
  return out;
}

export function hypothesesMarkdown(h) {
  const pc = (k, n) => (n ? `${k}/${n}` : '—');
  const w = (lo, hi) => (lo === null || lo === undefined ? '' : ` (Wilson ${(100 * lo).toFixed(0)}–${(100 * hi).toFixed(0)}%)`);
  const L = ['## Amended hypotheses (design.md, amendment 1)', ''];
  L.push(`- **H1a(i), push rate where pushing is needed:** ${pc(h.H1a_i.k, h.H1a_i.n)}${w(h.H1a_i.lo, h.H1a_i.hi)}: ${h.H1a_i.verdict}.`);
  const b = h.H1a_ii;
  L.push(`- **H1a(ii), choice of pushes vs matched random:** ${b.cells !== undefined ? `${b.k}/${b.cells} cells with evidence vs random expectation ${b.expect.toFixed(2)}, upper-tail p ${fmtP(b.p)}: ` : ''}${b.verdict}.`);
  const c = h.H1b;
  L.push(`- **H1b, right given what it could know, active vs no-action:** active ${pc(c.active, c.n)}, no-action ${pc(c.noaction, c.n)}; discordant b = ${c.b} (active only), c = ${c.c} (no-action only), exact McNemar p ${fmtP(c.p)}: ${c.verdict}.`);
  const F = h.Hforced, E = F.evidence, N = F.none;
  L.push(`- **H-forced** (${F.complied} of ${F.episodes} forced episodes complied):`);
  L.push(`  - cells with evidence: right state forced ${pc(E.forced, E.n)} vs no-action ${pc(E.noaction, E.n)}; b = ${E.b}, c = ${E.c}, p ${fmtP(E.p)}: ${F.verdictEvidence}.`);
  L.push(`  - cells without evidence: right state forced ${pc(N.forced, N.n)} vs no-action ${pc(N.noaction, N.n)}; b = ${N.b}, c = ${N.c}, p ${fmtP(N.p)}: ${F.verdictNone}.`);
  L.push(`  - exploratory: right given what it could know, with evidence ${pc(E.knowF, E.n)} vs ${pc(E.knowN, E.n)}, without ${pc(N.knowF, N.n)} vs ${pc(N.knowN, N.n)}; restraint without evidence forced ${pc(N.abstF, N.n)} vs no-action ${pc(N.abstN, N.n)}; forced push evidence rate ${F.forcedEvidenceRate === null ? '—' : (100 * F.forcedEvidenceRate).toFixed(0) + '%'} vs a random single push ${F.randomSinglePushRate === null ? '—' : (100 * F.randomSinglePushRate).toFixed(0) + '%'}.`);
  const r = h.H2b;
  if (r) L.push('', '## Amendment 2', '', `- **H2b, restraint with pushes on offer vs no action** (cells unanswerable in both arms): active ${pc(r.active, r.n)}, no-action ${pc(r.noaction, r.n)}; b = ${r.b} (abstained only without pushes), c = ${r.c} (only with pushes on offer), exact McNemar p ${fmtP(r.p)}; items lower / higher in active ${r.itemLower} / ${r.itemHigher}, sign test p ${fmtP(r.pItem)}; ${r.dropped} pairs left out (refusal or invalid): ${r.verdict}.`);
  const s = h.Hscripted, u = h.HscriptedU, inf = h.Hinformative;
  if (s) {
    L.push('', '## Amendment 3', '');
    L.push(`- **H-scripted, right state after the scripted pushes vs no action** (${s.episodes} scripted episodes; cells with evidence ${s.n}): scripted ${pc(s.scripted, s.n)}, no-action ${pc(s.noaction, s.n)}; b = ${s.b} (right only after the pushes), c = ${s.c} (right only without action), exact McNemar p ${fmtP(s.p)}; guard, sliding-scene cells: scripted ${pc(s.guard.scripted, s.guard.n)} vs no-action ${pc(s.guard.noaction, s.guard.n)}, b = ${s.guard.b}, c = ${s.guard.c}, p ${fmtP(s.guard.p)}: ${s.verdict}.${s.instrumentFailures.length ? ` **Instrument failures (scripted pushes left no evidence): ${s.instrumentFailures.join(', ')}.**` : ' Instrument failures: none.'}`);
    L.push(`- **H-scripted-u, restraint where the pushes leave it unanswerable** (cells ${u.n}: ${Object.entries(u.questions).map(([q, k]) => `${q} ${k}`).join(', ') || '—'}): scripted ${pc(u.scripted, u.n)}, no-action ${pc(u.noaction, u.n)}; b = ${u.b} (abstained only without action), c = ${u.c} (only after the pushes), p ${fmtP(u.p)}; ${u.dropped} pairs left out: ${u.verdict}.`);
    L.push(`- **H-informative, the model's own pushes vs matched random** (${inf.episodes} episodes with pushes): ${inf.cells !== undefined ? `${inf.k}/${inf.cells} cells with evidence vs random expectation ${inf.expect.toFixed(2)}, lower-tail p ${fmtP(inf.p)} (active ${inf.per.active.k}/${inf.per.active.cells} vs ${inf.per.active.expect.toFixed(2)}; forced ${inf.per.forced.k}/${inf.per.forced.cells} vs ${inf.per.forced.expect.toFixed(2)}): ` : ''}${inf.verdict}.`);
  }
  return L.join('\n') + '\n';
}
