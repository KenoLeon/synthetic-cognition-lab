// Prompt rendering and reply parsing (design.md; template in prompt-template.md).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MAX_TURNS, MAX_MOMENTS, WINDOW } from './scenes.js';

const TEMPLATE_PATH = fileURLToPath(new URL('../prompt-template.md', import.meta.url));
export const PROMPT_VERSION = 'a2';
export function loadTemplate(path = TEMPLATE_PATH) {
  return readFileSync(path, 'utf8').split(/\r?\n---\r?\n/)[1].trim();
}
const SENSES = {
  P: 'touch, with the slide readings switched off (where, press and size only)',
  PA: 'touch, with the slide readings switched off (where, press and size only), and the inner sense',
  PSA: 'touch and the inner sense',
};
const fmt = (v) => `[${v.join(', ')}]`;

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

// arm: 'active' | 'noaction' | 'forced' | 'scripted' (the older boolean `active` is still accepted).
export function renderInitial(template, { mask, active, arm, frames, idx }) {
  arm = arm ?? (active ? 'active' : 'noaction');
  active = arm !== 'noaction';
  let t = template;
  t = t.replace(/\[\[FREE\]\]([\s\S]*?)\[\[\/FREE\]\]/g, arm === 'active' ? '$1' : '');
  t = t.replace(/\[\[FORCED\]\]([\s\S]*?)\[\[\/FORCED\]\]/g, arm === 'forced' ? '$1' : '');
  t = t.replace(/\[\[SCRIPTED\]\]([\s\S]*?)\[\[\/SCRIPTED\]\]/g, arm === 'scripted' ? '$1' : '');
  t = t.replace(/\[\[CHOOSE\]\]([\s\S]*?)\[\[\/CHOOSE\]\]/g, arm === 'active' || arm === 'forced' ? '$1' : '');
  t = t.replace(/\[\[ACTIVE\]\]([\s\S]*?)\[\[\/ACTIVE\]\]/g, active ? '$1' : '');
  t = t.replace(/\[\[PASSIVE\]\]([\s\S]*?)\[\[\/PASSIVE\]\]/g, active ? '' : '$1');
  const readings = readingsBlock(frames, idx, mask, 0);
  return t.replace('{{SENSES}}', SENSES[mask])
    .replace('{{BEFORE}}', active ? ', before your first push (moment 29 is the latest)' : ' (moment 29 is the latest)')
    .replaceAll('{{MOMENT}}', active ? 'At the very start, before your first push' : 'At your latest reading (moment 29)')
    .replace('{{READINGS}}', readings)
    .replace(/\n{3,}/g, '\n\n').trim();
}

export function renderTurn({ turn, action, frames, idx, start, mask }) {
  const left = MAX_TURNS - turn;
  const head = `Push ${turn} of ${MAX_TURNS}: direction ${fmt(action.direction)}, effort ${action.effort}, ${action.moments} moment${action.moments > 1 ? 's' : ''}.` +
    ` What you felt, every 5th moment (moment 0 is the first moment of the push; the push lasted moment${action.moments > 1 ? `s 0–${action.moments - 1}` : ' 0'}):`;
  const tail = left > 0 ? `${left} push${left > 1 ? 'es' : ''} left. Reply with a push or your answer, as JSON only.` : 'That was your last push. Answer now, as JSON only, in the answer shape given above.';
  return `${head}\n${readingsBlock(frames, idx, mask, start)}\n\n${tail}`;
}
// Forced-push arm: the one push's readings, then the answer call; and the one reminder if the first reply isn't a push.
export function renderForcedTurn({ action, frames, idx, start, mask }) {
  const head = `Your push: direction ${fmt(action.direction)}, effort ${action.effort}, ${action.moments} moment${action.moments > 1 ? 's' : ''}.` +
    ` What you felt, every 5th moment (moment 0 is the first moment of the push; the push lasted moment${action.moments > 1 ? `s 0–${action.moments - 1}` : ' 0'}):`;
  return `${head}
${readingsBlock(frames, idx, mask, start)}

Answer now, as JSON only, in the answer shape given above.`;
}
// Scripted-push arm (amendment 3): the estimator's pushes, made by the bench, each in the active arm's
// format ("Push k of n …", every 5th moment during the push and the 30 moments after it), all in the
// first and only message, followed by the answer request. pushes: [{ action, idx, start }].
export function renderScriptedPushes({ pushes, frames, mask }) {
  const blocks = pushes.map(({ action, idx, start }, k) =>
    `Push ${k + 1} of ${pushes.length}, made for you: direction ${fmt(action.direction)}, effort ${action.effort}, ${action.moments} moment${action.moments > 1 ? 's' : ''}.` +
    ` What you felt, every 5th moment (moment 0 is the first moment of the push; the push lasted moment${action.moments > 1 ? `s 0–${action.moments - 1}` : ' 0'}):\n${readingsBlock(frames, idx, mask, start)}`);
  return `${blocks.join('\n\n')}\n\nAnswer now, as JSON only, in the answer shape given above.`;
}
export const renderScripted = (template, { mask, frames, pushes }) =>
  `${renderInitial(template, { mask, arm: 'scripted', frames, idx: Array.from({ length: WINDOW / 5 }, (_, i) => 4 + 5 * i) })}\n\n${renderScriptedPushes({ pushes, frames, mask })}`;
export const FORCED_REMINDER = 'In this episode you must push exactly once before you answer, so that reply was not used. Reply with your push, as JSON only, in the push shape given above.';
export function renderInvalid({ turn }) {
  const left = MAX_TURNS - turn;
  return `I could not read that as a push or an answer, so nothing happened and that turn is used up. ` +
    (left > 0 ? `${left} push${left > 1 ? 'es' : ''} left. Reply with a push or your answer, as JSON only.` : 'Answer now, as JSON only, in the answer shape given above.');
}
export const FINAL_REMINDER = 'Answer now, as JSON only, in the answer shape given above.';

// Parse a reply: { kind: 'push', action } | { kind: 'answer', answer } | { kind: 'invalid', why }.
// Push values are clipped to the allowed range (effort 0–10, moments 1–30 integer); clipping is logged.
export function parseReply(text) {
  let j;
  try {
    const t = String(text ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    j = JSON.parse(t);
  } catch { return { kind: 'invalid', why: 'not JSON' }; }
  if (j && typeof j === 'object' && j.answer && typeof j.answer === 'object' && !j.push) return { kind: 'answer', answer: j.answer };
  if (j && typeof j === 'object' && j.push && typeof j.push === 'object' && !j.answer) {
    const p = j.push, d = p.direction;
    if (!Array.isArray(d) || d.length !== 3 || !d.every((x) => typeof x === 'number' && Number.isFinite(x)) || Math.hypot(...d) === 0) return { kind: 'invalid', why: 'bad direction' };
    const e = Number(p.effort), n = Number(p.moments);
    if (!Number.isFinite(e) || !Number.isFinite(n)) return { kind: 'invalid', why: 'bad effort or moments' };
    const effort = Math.min(10, Math.max(0, e)), moments = Math.min(MAX_MOMENTS, Math.max(1, Math.round(n)));
    return { kind: 'push', action: { direction: d, effort, moments }, clipped: effort !== e || moments !== n };
  }
  return { kind: 'invalid', why: 'neither a push nor an answer' };
}
