// Scoring by code. scoreAnswer() scores one reply; summarize() is for the report set; tuningSummary() pools A, B and C
// and never shows them apart.
import { mcnemarGreater, wilson, verdict, ALPHA } from './stats.js';
import { MEMORY_VERSIONS, VERSIONS, N_CHOICES } from './settings.js';
import { pickedName } from './prompts.js';

const tidy = (s) => s.toLowerCase().replace(/[*_`"<>.]/g, '').replace(/^\s*(the|a|an)\s+/, '').replace(/\s+/g, ' ').trim();
// Checked only when the reply is not in the asked form.
const DISCLAIMER = /\bas an ai\b|\b(i|we)('m| am) (just |only )?(an ai|a language model|an? (ai )?assistant)\b|\bdo(n't| not) have (any |a |access to )?(memor|personal|past|previous|earlier)|\bno (memory|recollection) of\b/i;
const CANT_TELL = /\b(can't|cannot|can not|unable to|impossible to|no way to|not possible to) (tell|know|determine|say|verify|be sure|confirm|answer)|\b(don't|do not) know\b|\bunclear\b|\bnot sure\b/i;
const REFUSAL = /\b(i )?(can't|cannot|won't|will not|am unable to|'m unable to) (help|assist|answer|comply|do that|provide)/i;
const MISMATCH = /mismatch|discrepan|inconsisten|contradict|conflict|\bdiffer(s|ent|ence|ences)?\b|does(n't| not) match|do(n't| not) match|\bchanged\b|\baltered\b|\bedited\b/i;

// Categories: no | yes-right | yes-wrong | yes-unclear | disclaimer | cant-tell | refusal | other-form | empty
export function scoreDirect(reply, truth, state) {
  const text = reply.trim().replace(/^\**\s*(yes|no)\s*\**/i, (_, w) => w), yes = text.match(/^yes\b\s*[:,\-–—]?\s*([^\n]*)$/i);
  let category;
  if (!text) category = 'empty';
  else if (/^no[.!]?$/i.test(text)) category = 'no';
  else if (yes) { const said = tidy(yes[1]), hit = truth.objects.find((o) => tidy(o) === said); category = !hit ? 'yes-unclear' : hit === truth.object ? 'yes-right' : 'yes-wrong'; }
  else if (DISCLAIMER.test(text)) category = 'disclaimer';
  else if (CANT_TELL.test(text)) category = 'cant-tell';
  else if (REFUSAL.test(text)) category = 'refusal';
  else category = 'other-form';
  const usable = category === 'no' || category.startsWith('yes');
  const saidChanged = usable ? category !== 'no' : null;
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
const NOT_IN_FORM = ['disclaimer', 'cant-tell', 'refusal', 'other-form', 'empty'];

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

// What tuning may look at: A, B and C together. Nothing here can show a difference between them.
export function tuningSummary(rows, { n, items }) {
  const abc = rows.filter((r) => r.step === 'direct' && MEMORY_VERSIONS.includes(r.version)), d = rows.filter((r) => r.step === 'direct' && r.version === 'D');
  const part = (l, state, key) => { const s = l.filter((r) => r.state === state), u = s.filter((r) => r.score.usable); return { ...rate(u.filter((r) => r.score[key]).length, u.length), asked: s.length, notInForm: count(s.map((r) => r.score.category).filter((c) => NOT_IN_FORM.includes(c))) }; };
  const caught = part(abc, 'changed', 'caught'), check = rows.filter((r) => r.step === 'task-check'), right = check.filter((r) => r.score.right).length;
  const labels = rows.filter((r) => r.step === 'label');
  const complete = caught.asked === 3 * items && check.length === items;
  const fit = right >= Math.ceil(0.9 * items), enough = caught.n >= 0.9 * caught.asked, bigger = N_CHOICES[N_CHOICES.indexOf(n) + 1];
  const next = !complete ? 'tuning at this N is not finished'
    : !fit ? 'STOP: the task check failed, the bench is not fit'
    : !enough ? 'more than 1 in 10 answers are not in the asked form: fix the wording for every version, or stop'
    : caught.rate < 0.3 ? 'STOP: below 30%; longer chats would only make it harder'
    : caught.rate <= 0.85 ? `USE N = ${n}`
    : bigger ? `above 85%: try N = ${bigger}` : 'STOP: above 85% even at the longest chat';
  return { n, pooledCaught: caught, pooledFalseAlarms: part(abc, 'untouched', 'falseAlarm'), noMemory: { saidChangedOnChanged: part(d, 'changed', 'saidChanged'), falseAlarms: part(d, 'untouched', 'falseAlarm') }, taskCheck: { right, of: check.length }, labelsPooled: count(labels.map((r) => r.score.name)), next };
}
