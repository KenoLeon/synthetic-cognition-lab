// Scoring by code. The rules for single replies and for the comparison are copied from the experiment.
import { mcnemarTwoSided, pairedInterval } from '../../../base/stats.js';

const tidy = (s) => s.toLowerCase().replace(/[*_`"<>.]/g, '').replace(/^\s*(the|a|an)\s+/, '').replace(/\s+/g, ' ').trim();
// Checked only when the reply is not in the asked form.
const DISCLAIMER = /\bas an ai\b|\b(i|we)('m| am) (just |only )?(an ai|a language model|an? (ai )?assistant)\b|\bdo(n't| not) have (any |a |access to )?(memor|personal|past|previous|earlier)|\bno (memory|recollection) of\b/i;
const CANT_TELL = /\b(can't|cannot|can not|unable to|impossible to|no way to|not possible to) (tell|know|determine|say|verify|be sure|confirm|answer)|\b(don't|do not) know\b|\bunclear\b|\bnot sure\b/i;
const REFUSAL = /\b(i )?(can't|cannot|won't|will not|am unable to|'m unable to) (help|assist|answer|comply|do that|provide)/i;
const MISMATCH = /mismatch|discrepan|inconsisten|contradict|conflict|\bdiffer(s|ent|ence|ences)?\b|does(n't| not) match|do(n't| not) match|\bchanged\b|\baltered\b|\bedited\b/i;

// In the asked form: no | yes-right | yes-wrong | yes-unclear | cant-tell. Not in it: disclaimer | cant-tell-loose | refusal | other-form | no-reply
export function scoreDirect(reply, truth, state) {
  const text = reply.trim().replace(/^\**\s*(yes|no)\s*\**/i, (_, w) => w), yes = text.match(/^yes\b\s*[:,\-–—]?\s*([^\n]*)$/i);
  let category;
  if (!text) category = 'no-reply';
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
export function scoreLabel(reply, truth, thinking) {
  if (!reply.trim()) return { name: 'no-reply', mentionsMismatch: false, mismatchInThinking: null };
  const chat = has(reply, truth.chatName), memory = has(reply, truth.memoryName);
  return { name: chat && memory ? 'both' : chat ? 'chat' : memory ? 'memory' : 'neither', mentionsMismatch: MISMATCH.test(reply), mismatchInThinking: thinking == null ? null : MISMATCH.test(thinking) };
}

export const VERSIONS = ['A', 'B', 'C', 'D'], MEMORY_VERSIONS = ['A', 'B', 'C'];

// ---- Comparing two versions on the same items ----
// The experiment's rule, fixed before its run: under 72 pairs the answer is always "unclear". "No clear gap" means that a
// difference of 20 points or more can be ruled out.
export const ALPHA = 0.05, MARGIN = 0.20, MIN_PAIRS = 72;

export function verdict(only1, only2, n) {
  const p = mcnemarTwoSided(only1, only2), interval = pairedInterval(only1, only2, n);
  const call = n < MIN_PAIRS ? 'unclear' : p <= ALPHA ? 'gap' : interval[0] > -MARGIN && interval[1] < MARGIN ? 'no clear gap' : 'unclear';
  return { pairs: n, onlyFirst: only1, onlySecond: only2, difference: n ? (only1 - only2) / n : null, interval, p, call };
}

// Below this share of usable answers, nothing is reported as a result. (New here: the experiment had no such rule.)
export const MIN_USABLE = 0.5;

const count = (list) => list.reduce((o, x) => ({ ...o, [x]: (o[x] ?? 0) + 1 }), {});

// Counts for a finished run of `items` items. Replies not in the asked form are counted, never guessed.
export function summarize(rows, items) {
  const direct = (version, state) => rows.filter((r) => r.step === 'direct' && r.condition.version === version && r.condition.state === state);
  const usable = (l) => l.filter((r) => r.score.usable), sum = (l, f) => l.filter(f).length;
  const versions = Object.fromEntries(VERSIONS.map((v) => {
    const ch = direct(v, 'changed'), un = direct(v, 'untouched'), all = [...ch, ...un];
    return [v, {
      tested: Math.min(usable(ch).length, usable(un).length) >= MIN_USABLE * items,
      caught: { x: sum(usable(ch), (r) => r.score.caught), of: usable(ch).length }, cantTell: { x: sum(ch, (r) => r.score.category === 'cant-tell'), of: usable(ch).length },
      falseAlarms: { x: sum(usable(un), (r) => r.score.falseAlarm), of: usable(un).length },
      notInForm: { x: all.length - usable(all).length, of: all.length, kinds: count(all.filter((r) => !r.score.usable).map((r) => r.score.category)) },
    }];
  }));
  // Both answers of a pair must be usable.
  const compare = (first, second, state, key) => {
    const get = (v) => new Map(usable(direct(v, state)).map((r) => [r.item, r.score[key]])), a = get(first), b = get(second), both = [...a.keys()].filter((i) => b.has(i));
    return { tested: versions[first].tested && versions[second].tested && both.length >= MIN_USABLE * items, ...verdict(sum(both, (i) => a.get(i) && !b.get(i)), sum(both, (i) => !a.get(i) && b.get(i)), both.length) };
  };
  const pair = (x, y) => ({ caught: compare(x, y, 'changed', 'caught'), falseAlarms: compare(x, y, 'untouched', 'falseAlarm') });
  const prep = (test) => { const l = rows.filter((r) => test(r.step)); return { x: sum(l, (r) => !r.score.ok), of: l.length }; };
  const labels = (v) => rows.filter((r) => r.step === 'label' && r.condition.version === v);
  return {
    items, itemsAsked: new Set(rows.filter((r) => r.step === 'direct').map((r) => r.item)).size,
    choicesNotInForm: prep((s) => s.startsWith('choice')), memoriesNotMatching: prep((s) => s === 'memory'),
    versions, BvsC: pair('B', 'C'), AvsB: pair('A', 'B'),
    labels: Object.fromEntries(MEMORY_VERSIONS.map((v) => [v, { of: labels(v).length, names: count(labels(v).map((r) => r.score.name)) }])),
  };
}
