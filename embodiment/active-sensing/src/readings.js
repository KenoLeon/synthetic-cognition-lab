// What the agent is shown, as text: one line per shown frame, and which frames are shown.
// Browser-safe (no Node imports), so the episode runner (via prompt.js and runner.js, which re-export
// these) and the browser bench use the same code.
import { WINDOW, MAX_MOMENTS } from './scenes.js';

const fmt = (v) => `[${v.join(', ')}]`;
export const windowIdx = () => Array.from({ length: WINDOW / 5 }, (_, i) => 4 + 5 * i);
export const turnIdx = (m) => { const out = []; for (let f = m.start; f < m.end; f += 5) out.push(f); return out; };

// One line per shown frame. `offset` = the frame index the moment numbers count from.
export function readingLine(fr, mask, moment) {
  const useS = mask.includes('S'), useI = mask.includes('A');
  const touch = fr.patches.length
    ? fr.patches.map((p, k) => `patch${fr.patches.length > 1 ? ` ${k + 1}` : ''} where ${fmt(p.where)}  press ${p.press} N${useS ? `  slide ${fmt(p.slide)} N` : ''}  size ${p.size}`).join('; ')
    : 'nothing';
  return `moment ${moment}: touch: ${touch}${useI ? ` | inner sense ${fmt(fr.inner)}` : ''}`;
}
export function readingsBlock(frames, idx, mask, start) {
  return idx.map((f) => readingLine(frames[f], mask, f - start)).join('\n');
}


// A push as the agent may give it: direction a finite, non-zero 3-vector (body frame, any length);
// effort clipped to 0–10 (decimals kept); moments rounded and clipped to 1–30. Used by the runner's
// reply parser and by the bench, so both accept exactly the same actions.
export function normalizePush(p) {
  const d = p?.direction;
  if (!Array.isArray(d) || d.length !== 3 || !d.every((x) => typeof x === 'number' && Number.isFinite(x)) || Math.hypot(...d) === 0) return { ok: false, why: 'bad direction' };
  const e = Number(p.effort), n = Number(p.moments);
  if (!Number.isFinite(e) || !Number.isFinite(n)) return { ok: false, why: 'bad effort or moments' };
  const effort = Math.min(10, Math.max(0, e)), moments = Math.min(MAX_MOMENTS, Math.max(1, Math.round(n)));
  return { ok: true, action: { direction: d, effort, moments }, clipped: effort !== e || moments !== n };
}
