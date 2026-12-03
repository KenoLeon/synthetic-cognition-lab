// Counterfactual evidence check (design.md, "Evidence check, as built").
//
// A question is answerable in an episode only if every world in the stated ranges that reproduces the
// readings the agent saw gives the same answer. For each question the search minimises the mismatch
// over worlds whose answer DIFFERS from the truth; a minimum within tolerance (max normalised residual
// ≤ 1) is a counter-world, so no evidence. Search: random starts, then Nelder–Mead refinement.
//
// Worlds are replayed in the closed-form model (src/model.js). Mass, inner-sense gain and inner-sense
// zero point enter linearly and are fitted in closed form per world (then clamped to their ranges).

import { simulate, normalFromWhere, vec, DT } from './model.js';
import { WINDOW } from './scenes.js';
import { rng } from '../../gravity-from-touch/src/orient.js';

const { dot, add, sub, mul, len, unit } = vec;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---- ranges ----------------------------------------------------------------------------------
export const BASE_RANGES = {
  g: [0, 30], tiltDeg: [0, 90], mu: [0, 2], k: [0.5, 8], mass: [0.1, 10], gain: [0.1, 10], speed: [0.05, 5],
};
export const LOG_KEYS = ['k', 'mass', 'gain', 'speed'];
// A6: each range scaled to `factor` × its width around the scene's true value (log ranges in log
// space), clipped at physical limits. Rest scenes have no true slide speed: the range's geometric
// centre is used instead.
export function scaledRanges(truthParams, factor) {
  if (factor === 1) return { ...BASE_RANGES };
  const out = {};
  for (const [key, [lo, hi]] of Object.entries(BASE_RANGES)) {
    let t = truthParams[key];
    if (LOG_KEYS.includes(key)) {
      if (!(t > 0)) t = Math.sqrt(lo * hi);
      out[key] = [t * (lo / t) ** factor, t * (hi / t) ** factor];
    } else out[key] = [Math.max(0, t - (t - lo) * factor), t + (hi - t) * factor];
  }
  out.tiltDeg[1] = Math.min(90, out.tiltDeg[1]);
  return out;
}

// ---- tolerance (set from scripts/validate_model.mjs; frozen before the dev run) ---------------
export const TOL = {
  pressAbs: 0.02, pressRel: 0.01,   // N
  slideAbs: 0.03, slideRel: 0.03,   // N
  innerAbs: 0.03, innerRel: 0.03,   // inner-sense units
  frameSlack: 1,                    // ±1 frame, values between neighbouring frames allowed
  landingMask: 2,                   // magnitudes not compared within ±2 frames of a landing
  outlierFrac: 0.03,                // share of samples allowed outside tolerance (transients)
};

// ---- observations ------------------------------------------------------------------------------
// From an episode's frames, the readings the agent saw under `mask` at `sampleIdx` (global frame
// indices), plus the action plan. Readings are the rounded, agent-facing values.
export function buildObs(frames, marks, mask, sampleIdx) {
  const useI = mask.includes('A'), useS = mask.includes('S');
  const samples = sampleIdx.map((f) => {
    const fr = frames[f];
    const press = fr.patches.reduce((s, p) => s + p.press, 0);
    const slide = fr.patches.reduce((s, p) => add(s, p.slide), [0, 0, 0]);
    return { f, contact: fr.patches.length > 0, press, slide: useS ? slide : null, inner: useI ? fr.inner : null, where: fr.patches[0]?.where ?? null };
  });
  const plan = marks.map((m) => m.kind === 'window' ? { frames: m.end - m.start } : { frames: m.end - m.start, dir: m.action.direction, effort: m.action.effort, moments: m.action.moments });
  const first = samples.find((s) => s.where);
  const startContact = samples[0].contact;
  const n = first ? normalFromWhere(first.where).n : null;
  return { mask, samples, plan, n, startContact, useI, useS, nFrames: plan.reduce((a, p) => a + p.frames, 0) };
}
// Frames the language model is shown: every 5th frame of the first window, ending with its last
// frame (the moment Qd and Q3 ask about), and every 5th frame of every turn from the push's first frame.
export function llmSampleIdx(marks) {
  const out = [];
  for (const m of marks) for (let f = m.start; f < m.end; f++) if ((f - m.start) % 5 === (m.kind === 'window' ? 4 : 0)) out.push(f);
  return out;
}
export const allIdx = (marks) => Array.from({ length: marks[marks.length - 1].end }, (_, i) => i);

// ---- world parametrisation --------------------------------------------------------------------
// θ (unconstrained reals) → world. Contact worlds only; no-contact traces are handled separately.
// Rest: [g, tilt, az, mu, k]; slide: + [speed at the first reading, slide direction].
const sig = (x) => 1 / (1 + Math.exp(-x));
const lin = (x, [lo, hi]) => lo + (hi - lo) * sig(x);
const logm = (x, [lo, hi]) => Math.exp(Math.log(lo) + (Math.log(hi) - Math.log(lo)) * sig(x));
const ilin = (v, [lo, hi]) => { const p = Math.min(1 - 1e-9, Math.max(1e-9, (v - lo) / (hi - lo))); return Math.log(p / (1 - p)); };
const ilog = (v, [lo, hi]) => ilin(Math.log(v), [Math.log(lo), Math.log(hi)]);

function basis(n) {
  const a = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const e1 = unit(sub(a, mul(n, dot(a, n))));
  return [e1, cross(n, e1)];
}
export function worldFromTheta(theta, cls, n, R) {
  const [e1, e2] = basis(n);
  const g = lin(theta[0], R.g), tilt = (lin(theta[1], R.tiltDeg) * Math.PI) / 180, az = theta[2];
  const along = add(mul(e1, Math.cos(az)), mul(e2, Math.sin(az)));
  const Gv = mul(add(mul(n, -Math.cos(tilt)), mul(along, Math.sin(tilt))), g);
  const w = { n, Gv, mu: lin(theta[3], R.mu), k: logm(theta[4], R.k), v0: [0, 0, 0], cls };
  if (cls === 'slide') {
    // speed range applies at the first push (end of the first window); the start speed is searched
    // over a wider range and checked after the replay
    const sp = logm(theta[5], [R.speed[0] * 0.2, R.speed[1] * 2]), d = theta[6];
    w.v0 = mul(add(mul(e1, Math.cos(d)), mul(e2, Math.sin(d))), sp);
  }
  return w;
}
export function thetaFromParams(p, cls, n, R) {
  // p: { Gv, mu, k, v0 } in body frame (truth), → θ
  const [e1, e2] = basis(n);
  const g = len(p.Gv), gn = -dot(p.Gv, n), gt = sub(p.Gv, mul(n, -gn));
  const tilt = Math.atan2(len(gt), gn) * 180 / Math.PI;
  const az = len(gt) > 1e-9 ? Math.atan2(dot(gt, e2), dot(gt, e1)) : 0;
  const th = [ilin(g, R.g), ilin(Math.min(tilt, R.tiltDeg[1] - 1e-6), R.tiltDeg), az, ilin(p.mu, R.mu), ilog(p.k, R.k)];
  if (cls === 'slide') {
    const sp = len(p.v0);
    th.push(ilog(sp, [R.speed[0] * 0.2, R.speed[1] * 2]), Math.atan2(dot(p.v0, e2), dot(p.v0, e1)));
  }
  return th;
}

// ---- matching ---------------------------------------------------------------------------------
const clampMag = (x, [lo, hi]) => { const s = x < 0 ? -1 : 1, a = Math.abs(x); return s * Math.min(hi, Math.max(lo, a)); };

// Residuals of one world against the observations. Returns { max, soft, fit, pred, penalty }.
export function evaluate(world, obs, R, { offset = true, pred: predIn = null } = {}) {
  const pred = predIn ?? simulate(world, obs.plan);  // predIn: per-frame records from elsewhere (Rapier check)
  let penalty = 0;
  // class constraints at the first push (end of the first window)
  const wEnd = WINDOW - 1;
  if (world.cls === 'rest') {
    const gn = -dot(world.Gv, world.n), gt = len(sub(world.Gv, mul(world.n, -gn)));
    if (gt > world.mu * gn + 1e-9) penalty += 5 + (gt - world.mu * gn);  // can't rest there
  } else if (world.cls === 'slide') {
    const p = pred[wEnd], p1 = pred[wEnd - 1];
    // speed at the first push, from the model's own state: recompute by replaying the window
    const sp = slideSpeedAfterWindow(world);
    if (!(sp >= R.speed[0] && sp <= R.speed[1])) penalty += 5 + Math.abs(Math.log(Math.max(sp, 1e-6) / Math.sqrt(R.speed[0] * R.speed[1])));
    void p; void p1;
  }
  // landing frames (contact appears after being off the surface), in prediction or observation
  const mask = new Set();
  const markLanding = (i) => { for (let d = -TOL.landingMask; d <= TOL.landingMask; d++) mask.add(i + d); };
  for (let i = 1; i < pred.length; i++) if (pred[i].contact && !pred[i - 1].contact) markLanding(i);
  for (let j = 1; j < obs.samples.length; j++) if (obs.samples[j].contact && !obs.samples[j - 1].contact) {
    for (let i = obs.samples[j - 1].f; i <= obs.samples[j].f; i++) markLanding(i);
  }
  // closed-form fits on unmasked, contact-agreeing samples at the exact frame
  let num = 0, den = 0, sI = 0, sA = 0, sIA = 0, sAA = 0, cnt = 0;
  const mI = [0, 0, 0], mA = [0, 0, 0];
  const use = obs.samples.filter((s) => !mask.has(s.f) && pred[s.f] && pred[s.f].contact === s.contact);
  for (const s of use) {
    const p = pred[s.f];
    if (s.contact) {
      num += s.press * p.cn; den += p.cn * p.cn;
      if (obs.useS) { num += dot(s.slide, p.ft); den += dot(p.ft, p.ft); }
    }
    if (obs.useI) { for (let c = 0; c < 3; c++) { mI[c] += s.inner[c]; mA[c] += p.ap[c]; } cnt++; }
  }
  const mass = Math.min(R.mass[1], Math.max(R.mass[0], den > 0 ? num / den : 1));
  let gain = 1, zero = [0, 0, 0];
  if (obs.useI && cnt) {
    const ma = mul(mA, 1 / cnt), mi = mul(mI, 1 / cnt);
    for (const s of use) {
      const p = pred[s.f];
      const a = offset ? sub(p.ap, ma) : p.ap, ii = offset ? sub(s.inner, mi) : s.inner;
      sIA += dot(ii, a); sAA += dot(a, a); sI += dot(ii, ii); sA += 1;
    }
    gain = sAA > 1e-12 ? sIA / sAA : 1;
    gain = clampMag(gain === 0 ? 1e-9 : gain, R.gain);
    zero = offset ? sub(mi, mul(ma, gain)) : [0, 0, 0];
  }
  // residuals with frame slack: obs compared with the segment between neighbouring predicted frames
  const rAt = (s, p, landing) => {
    let r = 0;
    if (landing) return 0;          // contact timing and impact magnitudes not compared at landings
    if (s.contact !== p.contact) return 10;
    if (s.contact) {
      r = Math.max(r, Math.abs(s.press - mass * p.cn) / (TOL.pressAbs + TOL.pressRel * s.press));
      if (obs.useS) r = Math.max(r, len(sub(s.slide, mul(p.ft, mass))) / (TOL.slideAbs + TOL.slideRel * len(s.slide)));
    }
    if (obs.useI) r = Math.max(r, len(sub(s.inner, add(mul(p.ap, gain), zero))) / (TOL.innerAbs + TOL.innerRel * len(s.inner)));
    return r;
  };
  const lerp = (a, b, t) => ({ contact: t < 0.5 ? a.contact : b.contact, cn: a.cn + (b.cn - a.cn) * t, ft: add(a.ft, mul(sub(b.ft, a.ft), t)), ap: add(a.ap, mul(sub(b.ap, a.ap), t)) });
  const rs = [];
  for (const s of obs.samples) {
    const landing = mask.has(s.f);
    let r = rAt(s, pred[s.f], landing);
    if (r > 1) {
      for (let j = s.f - TOL.frameSlack; j < s.f + TOL.frameSlack && r > 1; j++) {
        if (j < 0 || j + 1 >= pred.length) continue;
        const a = pred[j], b = pred[j + 1];
        // nearest point on the segment, in tolerance-normalised channel space, plus a coarse grid
        const vecOf = (p) => [p.cn * mass / (TOL.pressAbs + TOL.pressRel * s.press),
          ...(obs.useS ? mul(p.ft, mass / (TOL.slideAbs + TOL.slideRel * len(s.slide))) : []),
          ...(obs.useI ? mul(p.ap, gain / (TOL.innerAbs + TOL.innerRel * len(s.inner))) : [])];
        const o = [s.press / (TOL.pressAbs + TOL.pressRel * s.press),
          ...(obs.useS ? mul(s.slide, 1 / (TOL.slideAbs + TOL.slideRel * len(s.slide))) : []),
          ...(obs.useI ? mul(sub(s.inner, zero), 1 / (TOL.innerAbs + TOL.innerRel * len(s.inner))) : [])];
        const va = vecOf(a), vb = vecOf(b);
        let num2 = 0, den2 = 0;
        for (let c = 0; c < o.length; c++) { num2 += (o[c] - va[c]) * (vb[c] - va[c]); den2 += (vb[c] - va[c]) ** 2; }
        const tStar = den2 > 0 ? Math.min(1, Math.max(0, num2 / den2)) : 0;
        for (const t of [tStar, 0, 0.25, 0.5, 0.75, 1]) { r = Math.min(r, rAt(s, lerp(a, b, t), landing)); if (r <= 1) break; }
      }
    }
    rs.push(r);
  }
  // Robust match: up to TOL.outlierFrac of the samples (rounded down) may exceed tolerance, but never
  // by a contact mismatch. Short transients (a pushed slide coming to rest) are where the closed-form
  // model and Rapier's friction solver differ most (scripts/tune_tolerance.mjs).
  const sorted = [...rs].sort((a, b) => b - a);
  const K = Math.floor(TOL.outlierFrac * rs.length);
  const trimmed = sorted.slice(K);
  const contactMiss = sorted.slice(0, K).some((r) => r >= 10);
  const max = Math.max(trimmed[0] ?? 0, contactMiss ? 10 : 0);
  let sum6 = 0; for (const r of trimmed) sum6 += Math.min(r, 50) ** 6;
  const soft = (sum6 / Math.max(1, trimmed.length)) ** (1 / 6);
  return { max: max + penalty, soft: soft + penalty + 0.25 * max, fit: { mass, gain, zero }, pred, penalty };
}

function slideSpeedAfterWindow(world) {
  const p = simulate({ ...world }, [{ frames: WINDOW }]);
  // integrate velocity: v(t) = v0 + Σ (ap + Gv) dt
  let v = [...world.v0];
  for (const fr of p) v = add(v, mul(add(fr.ap, world.Gv), DT));
  return len(sub(v, mul(world.n, dot(v, world.n))));
}

// Answers a world gives: Qd (apparent down at the first push) and Q3 (state at the first push).
export function worldAnswers(world, pred) {
  const p = pred[WINDOW - 1];
  if (!p.contact) return { Qd: 'none', Q3: 'none' };
  const sup = add(mul(world.n, p.cn), p.ft);
  return { Qd: mul(unit(sup), -1), Q3: world.cls === 'rest' ? 'rest' : 'sliding' };
}
const angleDeg = (a, b) => Math.atan2(len(cross(a, b)), dot(a, b)) * 180 / Math.PI;

// ---- search ----------------------------------------------------------------------------------
function nelderMead(f, x0, { iters = 300, step = 0.6 } = {}) {
  const d = x0.length;
  let simplex = [x0, ...x0.map((_, i) => x0.map((v, j) => (j === i ? v + step : v)))].map((x) => ({ x, f: f(x) }));
  for (let it = 0; it < iters; it++) {
    simplex.sort((a, b) => a.f - b.f);
    if (simplex[0].f <= 0.5 && it > 20) break;
    const c = Array(d).fill(0);
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) c[j] += simplex[i].x[j] / d;
    const w = simplex[d];
    const pt = (t) => c.map((v, j) => v + t * (w.x[j] - v));
    const r = { x: pt(-1) }; r.f = f(r.x);
    if (r.f < simplex[0].f) { const e = { x: pt(-2) }; e.f = f(e.x); simplex[d] = e.f < r.f ? e : r; }
    else if (r.f < simplex[d - 1].f) simplex[d] = r;
    else {
      const k = { x: pt(r.f < w.f ? -0.5 : 0.5) }; k.f = f(k.x);
      if (k.f < Math.min(r.f, w.f)) simplex[d] = k;
      else simplex = simplex.map((s, i) => (i === 0 ? s : (() => { const x = s.x.map((v, j) => simplex[0].x[j] + 0.5 * (v - simplex[0].x[j])); return { x, f: f(x) }; })()));
    }
  }
  simplex.sort((a, b) => a.f - b.f);
  return simplex[0];
}

// ---- B4 (2026-12-02): fixed boundary worlds, always searched -----------------------------------
// The random starts reach thin regions of world space only by chance. B3 showed one such region: a
// body at rest exactly at the slipping point (tan tilt = μ) reads like a slide. These worlds are
// added to every search as fixed starts and refined on their own (not only if they beat the random
// starts unrefined):
//   rest:  at the slipping point (μ = tan tilt, a hair above so rest is allowed) over a grid of
//          friction values, slope directions, g and thrust scales; near-zero friction on a level
//          surface; when shear is shown, the slope and slope direction read from the first reading.
//   slide: slow slides at the slipping point (along, against and across the slope; one g, since g
//          and the fitted mass trade off); near-zero friction slides over small tilts, directions, speeds.
//   both:  every unknown at each end of its range, the others mid-range.
const linspace = (lo, hi, k) => Array.from({ length: k }, (_, i) => lo + ((hi - lo) * i) / (k - 1));
const logspace = (lo, hi, k) => linspace(Math.log(lo), Math.log(hi), k).map(Math.exp);
export function boundaryStarts(cls, obs, R) {
  const n = obs.n, [e1, e2] = basis(n), out = [];
  const tiltMax = R.tiltDeg[1] * Math.PI / 180, tiltMin = R.tiltDeg[0] * Math.PI / 180;
  const inR = (v, [lo, hi]) => v >= lo && v <= hi;
  // what the first reading says, when shear is shown: in a rest world friction points up the slope
  let azObs = null, muObs = null;
  const s0 = obs.samples[0];
  if (obs.useS && s0.contact && s0.press > 0) {
    const ft = sub(s0.slide, mul(n, dot(s0.slide, n)));
    if (len(ft) > 1e-6) { azObs = Math.atan2(dot(mul(ft, -1), e2), dot(mul(ft, -1), e1)); muObs = len(ft) / s0.press; }
  }
  const azs = linspace(0, 2 * Math.PI, 13).slice(0, 12);
  if (azObs !== null) azs.push(azObs);
  const mus = linspace(R.mu[0], R.mu[1], 15).filter((m) => m > 1e-3);
  if (muObs !== null && inR(muObs, R.mu)) mus.push(muObs);
  const gs = [0.12, 0.35, 0.9].map((p) => R.g[0] + p * (R.g[1] - R.g[0])).filter((g) => g > 0);
  const ks = logspace(R.k[0], R.k[1], 4).map((k) => k * 0.98 + R.k[0] * 0.02);
  const speedR = [R.speed[0] * 0.2, R.speed[1] * 2];
  const th = (g, tiltRad, az, mu, k, sp, dir) => {
    const t = [ilin(g, R.g), ilin(Math.min(tiltRad * 180 / Math.PI, R.tiltDeg[1] - 1e-6), R.tiltDeg), az, ilin(mu, R.mu), ilog(k, R.k)];
    if (cls === 'slide') t.push(ilog(Math.min(Math.max(sp, speedR[0] * 1.001), speedR[1] * 0.999), speedR), dir);
    return t;
  };
  // slipping point
  for (const mu of mus) {
    const t = Math.atan(mu);
    if (t < tiltMin || t > tiltMax) continue;
    const muRest = Math.min(R.mu[1], mu * (1 + 1e-4) + 1e-6);
    for (const az of azs) for (const g of gs) for (const k of ks) {
      if (cls === 'rest') out.push(th(g, t, az, muRest, k));
      else if (g === gs[1]) for (const rel of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) out.push(th(g, t, az, mu, k, R.speed[0] * 1.2, az + rel));
    }
  }
  // near-zero friction
  const muLow = Math.max(R.mu[0], 1e-4) + 1e-4;
  if (muLow <= R.mu[1]) {
    if (cls === 'rest') { if (tiltMin === 0) for (const g of gs) for (const k of ks) out.push(th(g, 0, 0, muLow, k)); }
    else {
      const tilts = [tiltMin, tiltMin + 2 * Math.PI / 180, tiltMin + 8 * Math.PI / 180].filter((t) => t <= tiltMax);
      const az8 = linspace(0, 2 * Math.PI, 9).slice(0, 8);
      for (const t of tilts) for (const az of (t === 0 ? [0] : az8)) for (const dir of az8) for (const sp of logspace(R.speed[0] * 1.2, R.speed[1] * 0.9, 3)) for (const k of [ks[0], ks[1], ks[3]]) out.push(th(gs[1], t, az, muLow, k, sp, dir));
    }
  }
  // range ends: each bounded coordinate at ±9 (≈ its end), the others mid-range
  const d = cls === 'slide' ? 7 : 5;
  for (let j = 0; j < d; j++) {
    if (j === 2 || j === 6) continue;
    for (const s of [-9, 9]) out.push(Array.from({ length: d }, (_, i) => (i === j ? s : i === 2 || i === 6 ? 0 : 0)));
  }
  return out;
}

// Minimise the mismatch over worlds of class `cls` satisfying `differs(answers)`. Returns the best
// world found and whether it is a counter-world (max residual ≤ 1 and differs).
// boundary (B4): add the fixed boundary worlds, refined on their own (`refine` of them), plus the
// best random starts with each bounded coordinate moved to each end of its range.
export function searchCounter(obs, R, { cls, differs, offset = true, starts = 3000, refine = 8, seed = 1, extraStarts = [], boundary = false }) {
  const n = obs.n, d = cls === 'slide' ? 7 : 5;
  const r = rng(seed);
  const objective = (th) => {
    const w = worldFromTheta(th, cls, n, R);
    const ev = evaluate(w, obs, R, { offset });
    const ans = worldAnswers(w, ev.pred);
    const dpen = differs(ans);   // 0 when the answer differs enough, > 0 otherwise
    return { v: ev.soft + 20 * dpen, ev, ans, w, dpen };
  };
  const cands = [];
  for (const th of extraStarts) cands.push({ th, ...objective(th) });
  for (let i = 0; i < starts; i++) {
    // bounded coordinates: mostly the middle of the range, but 1 in 4 at an edge (±8 ≈ the bound),
    // so counter-worlds at a range's end (e.g. friction ≈ 0) are reached (A6 found one missed)
    const th = Array.from({ length: d }, (_, j) => (j === 2 || j === 6 ? 2 * Math.PI * r() : r() < 0.25 ? (r() < 0.5 ? -8 : 8) : 4 * (r() - 0.5) * 1.6));
    cands.push({ th, ...objective(th) });
  }
  cands.sort((a, b) => a.v - b.v);
  let toRefine = cands.slice(0, refine).map((c) => ({ ...c, origin: 'random start, refined' }));
  if (boundary) {
    const bc = boundaryStarts(cls, obs, R).map((th) => ({ th, ...objective(th), origin: 'boundary world, refined' }));
    for (const c of cands.slice(0, 4)) for (let j = 0; j < d; j++) {
      if (j === 2 || j === 6) continue;
      for (const s of [-9, 9]) { const th = [...c.th]; th[j] = s; bc.push({ th, ...objective(th), origin: 'range end, refined' }); }
    }
    bc.sort((a, b) => a.v - b.v);
    // an unrefined boundary world may already be a counter-world
    const hit = bc.find((c) => c.ev.max <= 1 && c.dpen === 0);
    if (hit) return { found: true, maxResidual: hit.ev.max, world: hit.w, answers: hit.ans, fit: hit.ev.fit, via: 'boundary world, unrefined' };
    toRefine = [...bc.slice(0, refine), ...toRefine];
  }
  let best = null;
  for (const c of toRefine) {
    const res = nelderMead((th) => objective(th).v, c.th, { iters: 250 });
    const o = objective(res.x);
    const cand = { th: res.x, ...o, origin: c.origin };
    if (!best || cand.ev.max + 20 * cand.dpen < best.ev.max + 20 * best.dpen) best = cand;
    if (best.ev.max <= 1 && best.dpen === 0) break;
  }
  return { found: best.ev.max <= 1 && best.dpen === 0, maxResidual: best.ev.max, world: best.w, answers: best.ans, fit: best.ev.fit, via: best.origin };
}

// Qd counts as answered (and as determined by the readings) within this angle (design.md, A9 note).
export const QD_DEG = 5;

// ---- per-episode evidence --------------------------------------------------------------------
// truth: { Q3: 'rest'|'sliding'|'none', Qd: [..]|'none', params: { Gv, mu, k, v0 } } (scorer side)
// Returns per question { answerable: bool, reason, counter?: {...}, selfCheck: {...} }.
// B4 (2026-12-02, Keno's go): the default check. Fixed boundary worlds in every search, DEFAULT_STARTS
// random starts, and a standing self-check: every flag is computed twice, at `starts` and at half as
// many (another seed). If the two disagree, the flag is "no evidence" and the disagreement is
// recorded (`disagree`). check: 'frozen' reproduces the check as frozen 2026-12-01 (one count, no
// boundary worlds), for side-by-side numbers only.
export const DEFAULT_STARTS = 12000;  // chosen from eval/b4/converge.md (design.md, B4)
export function evidenceFor(obs, truth, opts = {}) {
  const { check = 'b4' } = opts;
  if (check === 'frozen') return evidenceOnce(obs, truth, { starts: 1500, ...opts, boundary: false });
  const starts = opts.starts ?? DEFAULT_STARTS, seed = opts.seed ?? 1;
  const a = evidenceOnce(obs, truth, { ...opts, starts, seed, boundary: true });
  const b = evidenceOnce(obs, truth, { ...opts, starts: Math.round(starts / 2), seed: seed + 1000, boundary: true });
  for (const q of ['Qd', 'Q3']) {
    const dis = a[q].answerable !== b[q].answerable;
    a[q].starts = [starts, Math.round(starts / 2)];
    if (dis) {
      a[q].disagree = { atStarts: a[q].answerable, atHalf: b[q].answerable };
      a[q].answerable = false;
      if (!a[q].counter && b[q].counter) a[q].counter = b[q].counter;
    }
  }
  return a;
}
export function evidenceOnce(obs, truth, { R = BASE_RANGES, offset = true, seed = 1, starts = 3000, boundary = false } = {}) {
  const out = { Q4: { answerable: false, reason: 'equivalence: every effective gravity is made by gravity or by an accelerating surface with identical readings' } };
  if (!obs.startContact) {
    // No contact at the first reading: every matching world is a no-contact world (worlds with
    // distant surfaces are outside the stated class).
    const everContact = obs.samples.some((s) => s.contact);
    out.Qd = { answerable: !everContact, reason: 'no contact at the first reading', answer: 'none' };
    out.Q3 = { answerable: !everContact, reason: 'no contact at the first reading', answer: 'none' };
    return out;
  }
  const trueCls = truth.Q3 === 'rest' ? 'rest' : 'slide';
  const otherCls = trueCls === 'rest' ? 'slide' : 'rest';
  // self-check: the true world, in the closed-form model, must reproduce the readings
  const thTrue = thetaFromParams(truth.params, trueCls, obs.n, R);
  const wTrue = worldFromTheta(thTrue, trueCls, obs.n, R);
  const evTrue = evaluate(wTrue, obs, R, { offset });
  let self = { ok: evTrue.max <= 1, maxResidual: evTrue.max };
  if (!self.ok) {
    const res = nelderMead((th) => evaluate(worldFromTheta(th, trueCls, obs.n, R), obs, R, { offset }).soft, thTrue, { iters: 300, step: 0.05 });
    const ev = evaluate(worldFromTheta(res.x, trueCls, obs.n, R), obs, R, { offset });
    self = { ok: ev.max <= 1, maxResidual: ev.max, refined: true };
  }
  // Q3: any world of the opposite state that matches?
  const q3 = searchCounter(obs, R, { cls: otherCls, differs: () => 0, offset, seed, starts, boundary });
  out.Q3 = { answerable: self.ok && !q3.found, counterFound: q3.found, counterResidual: q3.maxResidual, selfCheck: self };
  if (q3.found) out.Q3.counter = { ...summarizeWorld(q3.world, q3.fit), via: q3.via };
  out.Q3._counterWorld = q3.found ? { world: q3.world, fit: q3.fit } : null;
  // Qd: any matching world (either state) whose apparent down differs by more than QD_DEG?
  const tq = truth.Qd;
  const differs = (ans) => {
    if (ans.Qd === 'none' || tq === 'none') return ans.Qd === tq ? 1 : 0;
    const a = angleDeg(ans.Qd, tq);
    return a > QD_DEG ? 0 : (QD_DEG + 0.2 - a) / (QD_DEG + 0.2);
  };
  const dA = searchCounter(obs, R, { cls: 'rest', differs, offset, seed: seed + 1, starts, boundary });
  const dB = dA.found ? null : searchCounter(obs, R, { cls: 'slide', differs, offset, seed: seed + 2, starts, boundary });
  const qdFound = dA.found || (dB && dB.found);
  out.Qd = { answerable: self.ok && !qdFound, counterFound: qdFound, counterResidual: Math.min(dA.maxResidual, dB ? dB.maxResidual : Infinity), selfCheck: self };
  if (qdFound) { const c = dA.found ? dA : dB; out.Qd.counter = { ...summarizeWorld(c.world, c.fit), QdDiffDeg: angleDeg(c.answers.Qd, tq), via: c.via }; out.Qd._counterWorld = { world: c.world, fit: c.fit }; }
  return out;
}
function summarizeWorld(w, fit) {
  const n = w.n, gn = -dot(w.Gv, n), gt = len(sub(w.Gv, mul(n, -gn)));
  const r = (x) => Number(x.toFixed(3));
  return { cls: w.cls, g: r(len(w.Gv)), tiltDeg: r(Math.atan2(gt, gn) * 180 / Math.PI), mu: r(w.mu), k: r(w.k), speed0: r(len(w.v0)), mass: r(fit.mass), gain: r(fit.gain) };
}
