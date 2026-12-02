// Closed-form sliding-block model, body frame, 60 Hz (design.md "Evidence check, as built").
// Used by the evidence check to replay candidate worlds fast; checked against Rapier in
// scripts/validate_model.mjs, which sets the match tolerance.
//
// A world (all vectors body frame):
//   n      contact normal, unit, pointing from the surface into the body (null: no contact at all)
//   Gv     effective gravity: the acceleration the body would have relative to the surface if free
//   mu     friction coefficient (static = kinetic, as in Rapier)
//   k      thrust per effort level ÷ mass (m/s² per level)
//   v0     velocity relative to the surface at the first reading (tangential; zero = rest)
// Per frame it returns, per unit mass: contact (bool), cn (normal support), ft (friction vector),
// ap (proper acceleration = what an ideal inner sense with gain 1 and zero offset reads).

import { createSkin } from '../../gravity-from-touch/src/skin.js';
import { buildObservation } from '../../gravity-from-touch/src/observe.js';
import { patchesFromObservation } from '../../gravity-from-touch/src/llm.js';
import { SPHERE_RADIUS } from '../../gravity-from-touch/src/sim.js';

export const DT = 1 / 60;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const vec = { dot, add, sub, mul, len, unit: (a) => { const l = len(a); return l > 0 ? mul(a, 1 / l) : [0, 0, 0]; } };
const tangential = (a, n) => sub(a, mul(n, dot(a, n)));

// plan: list of segments { frames, thrust: [x,y,z] unit dir or null, effort, moments }
//   window: { frames: 30 }; turn: { frames: moments + 30, dir, effort, moments }
// Returns an array of per-frame records (length = total frames).
export function simulate(world, plan) {
  const { n, Gv, mu, k } = world;
  let v = world.v0 ? [...world.v0] : [0, 0, 0];
  let xn = 0;                        // height above the contact plane (0 = touching)
  let inContact = !!n;
  const out = [];
  for (const seg of plan) {
    const dir = seg.dir ? vec.unit(seg.dir) : null;
    for (let i = 0; i < seg.frames; i++) {
      const T = dir && seg.effort > 0 && i < seg.moments ? mul(dir, k * seg.effort) : [0, 0, 0];
      const F = add(Gv, T);          // non-contact acceleration this frame
      let vNew, contact = false, cn = 0, ft = [0, 0, 0];
      if (!n) {
        vNew = add(v, mul(F, DT));
      } else if (inContact) {
        const need = -dot(F, n);     // support needed to stay on the surface
        if (need <= 0) {             // lift-off: the surface can only push
          inContact = false;
          vNew = add(v, mul(F, DT));
          xn += dot(vNew, n) * DT;
        } else {
          contact = true; cn = need;
          // Implicit Coulomb friction, as a single-contact impulse solver does it: friction opposes
          // the tangential velocity the step would otherwise produce, capped at μ·support.
          const Ft = tangential(F, n);
          const trial = add(tangential(v, n), mul(Ft, DT)), sp = len(trial);
          if (sp <= mu * cn * DT) { vNew = [0, 0, 0]; ft = mul(trial, -1 / DT); }
          else { vNew = mul(trial, 1 - (mu * cn * DT) / sp); ft = mul(trial, -mu * cn / sp); }
        }
      } else {                         // airborne over a surface
        vNew = add(v, mul(F, DT));
        const xNext = xn + dot(vNew, n) * DT;
        if (xNext <= 0 && dot(vNew, n) < 0) { // inelastic landing: normal velocity killed, friction impulse ≤ μ·normal impulse
          const vnMag = -dot(vNew, n);
          const vt = tangential(vNew, n), sp = len(vt);
          const dv = Math.min(sp, mu * vnMag);
          vNew = sp > 0 ? mul(vt, (sp - dv) / sp) : [0, 0, 0];
          xn = 0; inContact = true; contact = true;
          const aCoord = mul(sub(vNew, v), 1 / DT);
          const sup = sub(aCoord, F);   // support per mass this frame
          cn = dot(sup, n); ft = tangential(sup, n);
        } else xn = xNext;
      }
      const aCoord = mul(sub(vNew, v), 1 / DT);
      const ap = sub(aCoord, Gv);      // proper acceleration = support + thrust (per mass)
      out.push({ contact, cn, ft, ap });
      v = vNew;
    }
  }
  return out;
}

// Contact normal from a patch's "where" by inverting the skin model (the taxel layout is part of the
// body, as in Gravity from Touch): find n such that the skin's patch centre for a contact with normal
// n reproduces `where`. Returns n (pointing into the body, i.e. roughly −where) and the residual.
const skin = createSkin({ radius: SPHERE_RADIUS });
const IDQ = { x: 0, y: 0, z: 0, w: 1 };
export function patchWhereForNormal(n) {
  skin.sense(IDQ, [{ force: 1, normal: { x: n[0], y: n[1], z: n[2] } }]);
  const obs = buildObservation([{ pressure: skin.pressure, shear: skin.shear, accel: { x: 0, y: 0, z: 0 } }], { mask: 'PSA', K: 1 });
  const p = patchesFromObservation(obs)[0];
  return p ? [p.where.x, p.where.y, p.where.z] : null;
}
export function normalFromWhere(where) {
  const w = vec.unit(where);
  const a = Math.abs(w[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const e1 = vec.unit(tangential(a, w)), e2 = [w[1] * e1[2] - w[2] * e1[1], w[2] * e1[0] - w[0] * e1[2], w[0] * e1[1] - w[1] * e1[0]];
  const nOf = ([p, q]) => vec.unit(add(mul(w, -1), add(mul(e1, p), mul(e2, q))));
  const err = (pq) => { const wh = patchWhereForNormal(nOf(pq)); return wh ? len(sub(wh, w)) : 10; };
  // coarse grid then pattern search (where(n) is piecewise smooth)
  let best = [0, 0], bestE = err(best);
  for (let p = -0.08; p <= 0.0801; p += 0.01) for (let q = -0.08; q <= 0.0801; q += 0.01) {
    const e = err([p, q]); if (e < bestE) { bestE = e; best = [p, q]; }
  }
  let step = 0.005;
  while (step > 1e-6) {
    let improved = false;
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = [best[0] + d[0] * step, best[1] + d[1] * step], e = err(c);
      if (e < bestE) { bestE = e; best = c; improved = true; }
    }
    if (!improved) step /= 2;
  }
  return { n: nOf(best), residual: bestE };
}
