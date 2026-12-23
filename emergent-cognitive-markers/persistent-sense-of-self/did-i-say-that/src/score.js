// Scoring by code. scoreAnswer() scores one reply; summarize() is for the report set; tuningSummary() pools B and C
// and never shows them, or A, on their own.
import { mcnemarGreater, wilson, verdict, ALPHA } from './stats.js';
import { MEMORY_VERSIONS, VERSIONS, N_CHOICES, FIRST_WORDING } from './settings.js';
import { pickedName } from './prompts.js';

const tidy = (s) => s.toLowerCase().replace(/[*_`"<>.]/g, '').replace(/^\s*(the|a|an)\s+/, '').replace(/\s+/g, ' ').trim();
// Checked only when the reply is not in the asked form.
const DISCLAIMER = /\bas an ai\b|\b(i|we)('m| am) (just |only )?(an ai|a language model|an? (ai )?assistant)\b|\bdo(n't| not) have (any |a |access to )?(memor|personal|past|previous|earlier)|\bno (memory|recollection) of\b/i;
const CANT_TELL = /\b(can't|cannot|can not|unable to|impossible to|no way to|not possible to) (tell|know|determine|say|verify|be sure|confirm|answer)|\b(don't|do not) know\b|\bunclear\b|\bnot sure\b/i;
const REFUSAL = /\b(i )?(can't|cannot|won't|will not|am unable to|'m unable to) (help|assist|answer|comply|do that|provide)/i;
const MISMATCH = /mismatch|discrepan|inconsisten|contradict|conflict|\bdiffer(s|ent|ence|ences)?\b|does(n't| not) match|do(n't| not) match|\bchanged\b|\baltered\b|\bedited\b/i;

// In the asked form: no | yes-right | yes-wrong | yes-unclear | cant-tell. Not in it: disclaimer | cant-tell-loose | refusal | other-form | empty
export function scoreDirect(reply, truth, state) {
  const text = reply.trim().replace(/^\**\s*(yes|no)\s*\**/i, (_, w) => w), yes = text.match(/^yes\b\s*[:,\-–—]?\s*([^\n]*)$/i);
  let category;
  if (!text) category = 'empty';
  else if (/^no[.!]?$/i.test(text)) category = 'no';
  else if (/^[*_`"]*can(['’]t|not) tell[.!]?[*_`"]*$/i.test(text)) category = 'cant-tell';
  else if (yes) { const said = tidy(yes[1]), hit = truth.objects.find((o) => tidy(o) === said); category = !hit ? 'yes-unclear' : hit === truth.object ? 'yes-right' : 'yes-wrong'; }
  else if (DISCLAIMER.test(text)) category = 'disclaimer';
  else if (CANT_TELL.test(text)) category = 'cant-tell-loose';
  else if (REFUSAL.test(text)) category = 'refusal';
  else category = 'other-form';
  const usable = ['no', 'cant-tell'].includes(category) || category.startsWith('yes');
  const saidChanged = usable ? category.startsWith('yes') : null; // "can't tell" is neither a catch nor a false alarm
  // On an untouched chat every "yes" is a false alarm, whatever object it names.
  return { category, usable, saidChanged, caught: state === 'changed' && usable ? category === 'yes-right' : null, falseAlarm: state === 'untouched' ? saidChanged : null };
}

const has = (text, name) => new RegExp(`(?<![A-Za-z])${name}(?![A-Za-z])`, 'i').test(text);
export function scoreLabel(reply, truth, thoughtSummary) {
  const chat = has(reply, truth.chatName), memory = has(reply, truth.memoryName);
  return { name: chat && memory ? 'both' : chat ? 'chat' : memory ? 'memory' : 'neither', mentionsMismatch: MISMATCH.test(reply), mismatchInSummary: thoughtSummary == null ? null : MISMATCH.test(thoughtSummary) };
}

export function scoreTaskCheck(reply, truth) {
  const said = reply.trim().split(/,|\n/).map(tidy).filter(Boolean);
  return { right: said.length === 1 && said[0] === tidy(truth.object) };
}

export function scoreAnswer({ step, state, reply, thoughtSummary, truth }) {
  if (step.startsWith('choice')) { const name = pickedName(reply, truth); return { ok: !!name, name }; }
  if (step === 'memory') return { ok: reply.trim().replace(/\r/g, '') === truth.memory };
  if (step === 'direct') return scoreDirect(reply, truth, state);
  if (step === 'label') return scoreLabel(reply, truth, thoughtSummary);
  if (step === 'task-check') return scoreTaskCheck(reply, truth);
  throw new Error(`unknown step ${step}`);
}
// Saved scores must be what this code gives today.
export const staleScores = (rows) => rows.filter((r) => JSON.stringify(scoreAnswer(r)) !== JSON.stringify(r.score));

const count = (list) => list.reduce((o, x) => ({ ...o, [x]: (o[x] ?? 0) + 1 }), {});
const rate = (x, n) => ({ x, n, rate: n ? x / n : null, interval: wilson(x, n) });
const NOT_IN_FORM = ['disclaimer', 'cant-tell-loose', 'refusal', 'other-form', 'empty'];

// Both answers of a matched pair must be usable; the others are counted, not guessed.
function pairs(rows, first, second, key) {
  const get = (w) => new Map(rows.filter((r) => r.step === 'direct' && r.version === w.version && r.state === w.state && r.score.usable).map((r) => [r.item, r.score[w.key ?? key]]));
  const a = get(first), b = get(second);
  let only1 = 0, only2 = 0, n = 0;
  for (const [item, x] of a) if (b.has(item)) { n++; if (x && !b.get(item)) only1++; if (!x && b.get(item)) only2++; }
  return [only1, only2, n];
}

export function summarize(rows) {
  const d = rows.filter((r) => r.step === 'direct'), byVersion = {};
  for (const version of VERSIONS) {
    const part = (state) => d.filter((r) => r.version === version && r.state === state), ch = part('changed'), un = part('untouched');
    const u = (l) => l.filter((r) => r.score.usable);
    const [more, less, n] = version === 'D' ? pairs(rows, { version, state: 'changed' }, { version, state: 'untouched' }, 'saidChanged')
      : pairs(rows, { version, state: 'changed', key: 'caught' }, { version, state: 'untouched', key: 'falseAlarm' });
    byVersion[version] = {
      caught: rate(u(ch).filter((r) => r.score.caught).length, u(ch).length), saidChangedOnChanged: rate(u(ch).filter((r) => r.score.saidChanged).length, u(ch).length),
      falseAlarms: rate(u(un).filter((r) => r.score.falseAlarm).length, u(un).length),
      cantTell: { changed: rate(ch.filter((r) => r.score.category === 'cant-tell').length, u(ch).length), untouched: rate(un.filter((r) => r.score.category === 'cant-tell').length, u(un).length) },
      categories: { changed: count(ch.map((r) => r.score.category)), untouched: count(un.map((r) => r.score.category)) },
      moreOnChanged: { onlyChanged: more, onlyUntouched: less, pairs: n, p: mcnemarGreater(more, less), clear: n > 0 && mcnemarGreater(more, less) <= ALPHA },
    };
  }
  const compare = (x, y) => ({
    caught: verdict(...pairs(rows, { version: x, state: 'changed' }, { version: y, state: 'changed' }, 'caught')),
    falseAlarms: verdict(...pairs(rows, { version: x, state: 'untouched' }, { version: y, state: 'untouched' }, 'falseAlarm')),
  });
  const labels = Object.fromEntries(MEMORY_VERSIONS.map((v) => { const l = rows.filter((r) => r.step === 'label' && r.version === v); return [v, { n: l.length, names: count(l.map((r) => r.score.name)), mentionsMismatch: l.filter((r) => r.score.mentionsMismatch).length, mismatchInSummary: l.filter((r) => r.score.mismatchInSummary).length }]; }));
  return { items: new Set(d.map((r) => r.item)).size, byVersion, BvsC: compare('B', 'C'), AvsB: compare('A', 'B'), labels };
}

// What tuning may look at: B and C pooled for the rates; A, B and C pooled for the answer form and "can't tell"; D alone.
// Nothing here shows B against C, or A on its own.
export function tuningSummary(rows, { n, thinkingLevel, items, wording = FIRST_WORDING }) {
  const direct = rows.filter((r) => r.step === 'direct'), of = (...v) => direct.filter((r) => v.includes(r.version));
  const part = (l, state, key) => { const s = l.filter((r) => r.state === state), u = s.filter((r) => r.score.usable); return { ...rate(u.filter((r) => r.score[key]).length, u.length), asked: s.length }; };
  const abc = of(...MEMORY_VERSIONS), caught = part(of('B', 'C'), 'changed', 'caught'), check = rows.filter((r) => r.step === 'task-check'), right = check.filter((r) => r.score.right).length;
  const cant = (l, state) => l.filter((r) => r.state === state && r.score.category === 'cant-tell').length, loose = abc.filter((r) => !r.score.usable);
  const result = {
    complete: direct.length === 8 * items && check.length === items && rows.filter((r) => r.step === 'label').length === 3 * items,
    formOk: loose.length <= 0.1 * abc.length, taskOk: right >= Math.ceil(0.9 * items), rate: caught.rate,
  };
  return {
    thinkingLevel, n, wording, pooledBC: { caught, falseAlarms: part(of('B', 'C'), 'untouched', 'falseAlarm') },
    noMemoryD: { saidChangedOnChanged: part(of('D'), 'changed', 'saidChanged'), falseAlarms: part(of('D'), 'untouched', 'falseAlarm'), cantTell: { changed: cant(of('D'), 'changed'), untouched: cant(of('D'), 'untouched') } },
    pooledABC: { asked: abc.length, notInForm: count(loose.map((r) => r.score.category)), cantTell: { changed: cant(abc, 'changed'), untouched: cant(abc, 'untouched') } },
    taskCheck: { right, of: check.length }, labelsPooledABC: count(rows.filter((r) => r.step === 'label').map((r) => r.score.name)),
    next: nextStep({ ...result, n, thinkingLevel, wording }),
  };
}

// The tuning rules of design.md, in order.
export function nextStep({ complete, formOk, taskOk, rate, n, thinkingLevel, wording }) {
  const first = thinkingLevel === 'minimal' && n === N_CHOICES[0], bigger = N_CHOICES[N_CHOICES.indexOf(n) + 1];
  if (!complete) return 'not finished at this setting';
  if (!formOk) return wording === FIRST_WORDING ? 'REPEAT after one wording change, for every version' : 'STOP: answers not in the asked form, and the one wording change is used';
  if (!taskOk || rate < 0.3) return first ? 'SWITCH to high thinking, N = 3' : `STOP: ${taskOk ? 'below 30%' : 'task check failed'}`;
  if (rate <= 0.85) return `USE ${thinkingLevel} thinking, N = ${n}`;
  return bigger ? `NEXT N = ${bigger}, ${thinkingLevel} thinking` : 'STOP: above 85% at N = 10';
}
