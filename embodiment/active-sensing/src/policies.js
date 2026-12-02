// Action policies: the analytic active estimator's fixed recipe (design.md, Baselines) and the
// random policy. Both see every frame. Actions are { direction: [x,y,z], effort, moments }.
import { createHash } from 'node:crypto';
import { rng } from '../../gravity-from-touch/src/orient.js';
import { normalFromWhere, vec } from './model.js';

// A unit vector in the contact plane, read from the patch (a fixed rule, not tuned to the scene).
export function inPlane(n) {
  const a = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  return vec.unit(vec.sub(a, vec.mul(n, vec.dot(a, n))));
}
// Two opposite gentle pushes along the contact plane (effort 1, 30 moments), then one push straight
// away from the contact at effort 10 (lift-off). No contact: one push in any direction at effort 10.
export function analyticActions(frames) {
  const first = frames[0];
  if (!first.patches.length) return [{ direction: [1, 0, 0], effort: 10, moments: 30 }];
  const { n } = normalFromWhere(first.patches[0].where);
  const e1 = inPlane(n).map((x) => Number(x.toFixed(4)));
  const away = n.map((x) => Number(x.toFixed(4)));
  return [
    { direction: e1, effort: 1, moments: 30 },
    { direction: e1.map((x) => -x), effort: 1, moments: 30 },
    { direction: away, effort: 10, moments: 30 },
  ];
}
// Random policy: 6 actions, direction uniform on the sphere, effort uniform 0–10, 1–30 moments.
export function randomActions(seed) {
  const r = rng(seed * 7919 + 17);
  return Array.from({ length: 6 }, () => {
    const z = 2 * r() - 1, ph = 2 * Math.PI * r(), s = Math.sqrt(1 - z * z);
    return { direction: [s * Math.cos(ph), s * Math.sin(ph), z].map((x) => Number(x.toFixed(4))), effort: Number((10 * r()).toFixed(2)), moments: 1 + Math.floor(30 * r()) };
  });
}
// Matched random policy (design.md, amendment 1): draw d for item id uses this seed.
export const drawSeed = (id, d) => parseInt(createHash('sha256').update(`${id}:${d}`).digest('hex').slice(0, 8), 16);
