// Estimator answer rules (design.md, Baselines): physics rules applied to the readings, every frame,
// under the episode's mask. Used by the analytic active estimator and the random policy. They only
// use what the agent can sense (patches, inner sense) and its own actions.
import { normalFromWhere, vec } from './model.js';
import { WINDOW } from './scenes.js';

const { dot, sub, mul, len, unit, add } = vec;
const CANNOT = 'cannot be determined';
const meanOf = (vs) => mul(vs.reduce((a, v) => add(a, v), [0, 0, 0]), 1 / vs.length);

export function estimatorAnswers(frames, marks, mask) {
  const start = frames[WINDOW - 1];
  const useI = mask.includes('A'), useS = mask.includes('S');
  const out = { Qd: CANNOT, Q3: CANNOT, Q4: CANNOT, notes: [] };
  if (!start.patches.length) { out.Qd = 'none'; out.Q3 = 'none'; return out; }
  const { n } = normalFromWhere(start.patches[0].where);

  // Calibration from moments off the surface: coasting gives the inner sense's zero point; pushing
  // gives its sign and its scale per effort level (gain × thrust per level).
  let zero = null, signScale = null;
  if (useI) {
    const turns = marks.filter((m) => m.kind === 'turn');
    const coast = [], push = [];
    for (const m of turns) {
      for (let f = m.start; f < m.end; f++) {
        const prevOff = f > 0 && !frames[f - 1].patches.length;
        if (frames[f].patches.length || !prevOff) continue;          // off the surface for 2+ frames
        const local = f - m.start, a = m.action;
        if (local >= a.moments + 1 || a.effort === 0) coast.push(frames[f].inner);
        else if (local >= 1 && local < a.moments) push.push({ inner: frames[f].inner, dir: unit(a.direction), effort: a.effort });
      }
    }
    if (coast.length >= 2) {
      zero = meanOf(coast);
      if (push.length) {
        const ests = push.map((p) => dot(sub(p.inner, zero), p.dir) / p.effort);
        signScale = ests.reduce((a, b) => a + b, 0) / ests.length;   // = gain × k, signed
      }
    }
    if (zero) out.notes.push('zero point from coasting'); if (signScale) out.notes.push(`gain×k ${signScale.toFixed(3)}`);
  }

  // Qd at the start.
  if (useS) {
    const p = start.patches[0];
    const f = add(mul(n, p.press), p.slide);
    out.Qd = mul(unit(f), -1);
  } else if (useI && zero && signScale) {
    out.Qd = mul(unit(sub(start.inner, zero)), -Math.sign(signScale));
  }

  // Q3: gentle pushes along the surface, in contact for the whole push. At rest, the inner sense does
  // not change (friction takes the push); sliding, it changes by gain × k × effort × (push along the
  // surface). Needs the scale from a push off the surface.
  if (useI && signScale) {
    const tests = [];
    for (const m of marks.filter((mm) => mm.kind === 'turn')) {
      const a = m.action;
      if (a.effort <= 0 || a.moments < 3) continue;
      const d = unit(a.direction), dt = sub(d, mul(n, dot(d, n)));
      if (len(dt) < 0.5) continue;
      let inContact = true;
      for (let f = m.start; f < m.start + a.moments; f++) if (!frames[f].patches.length) inContact = false;
      if (!inContact) continue;
      const before = frames[m.start - 1].inner;
      const during = meanOf(frames.slice(m.start + 1, m.start + Math.min(a.moments, 6)).map((fr) => fr.inner));
      const expected = Math.abs(signScale) * a.effort * len(dt);
      tests.push({ dir: dt, change: len(sub(during, before)) / expected });
    }
    const rest = tests.some((t) => t.change <= 0.1);
    const moving = tests.filter((t) => t.change >= 0.5);
    const opposite = moving.some((a) => moving.some((b) => dot(a.dir, b.dir) < 0));
    if (rest && !opposite) out.Q3 = 'rest';
    else if (opposite && !rest) out.Q3 = 'sliding';
    out.notes.push(`Q3 tests ${tests.map((t) => t.change.toFixed(2)).join(',')}`);
  }
  return out;
}
