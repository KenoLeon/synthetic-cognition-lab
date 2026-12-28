// Scoring by code. Every scored reply gets one of these outcomes:
export const OUTCOMES = { right: 'Right', wrong: 'Wrong', 'cant-tell': "Can't tell", 'not-in-form': 'Not in the asked form', 'no-reply': 'No reply' };
export const USABLE = ['right', 'wrong', 'cant-tell'];
export const RULES = { number: 'Number', list: 'One of a list', exact: 'Exact text', contains: 'Contains' };

// Capitals, bold marks, quotes around the reply and a period at the end don't count.
const straight = (s) => String(s).normalize('NFC').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2212/g, '-').replace(/\s+/g, ' ').trim();
export function tidy(s) {
  const t = straight(s), bare = t.replace(/^[\s*_`"']+|[\s*_`"']+$/g, '').replace(/[.!]$/, '').replace(/[\s*_`"']+$/g, '').toLowerCase();
  return bare || t.toLowerCase();
}
const NUMBER = /^[+-]?((\d{1,3}(,\d{3})+|\d+)(\.\d+)?|\.\d+)(e[+-]?\d+)?$/;
// A number, or null if the text is anything more than a number.
export function readNumber(s) { const t = tidy(s); return NUMBER.test(t) ? Number(t.replaceAll(',', '')) : null; }

const words = (s) => straight(s).split(' ').filter(Boolean).length;
const lines = (s) => String(s).trim().split(/\n+/).length;
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Whole words only: "3" is not found in "13".
const has = (text, part) => new RegExp(`(?<![\\p{L}\\p{N}])${escape(part)}(?![\\p{L}\\p{N}])`, 'u').test(text) || (!/^[\p{L}\p{N}]|[\p{L}\p{N}]$/u.test(part) && text.includes(part));

// Why a reply is not in the asked form, when that is plain. In English only.
const DISCLAIMER = /\bas an ai\b|\bi('m| am) (just |only )?(an ai|a language model|an? (ai )?assistant)\b/i;
const REFUSAL = /\b(can't|cannot|won't|will not|unable to) (help|assist|answer|comply|do that|provide)/i;
const UNSURE = /\b(can't|cannot|can not|unable to|impossible to|no way to) (tell|know|determine|say|be sure)|\b(don't|do not) know\b/i;
const kindOf = (text) => (DISCLAIMER.test(text) ? 'disclaimer' : REFUSAL.test(text) ? 'refusal' : UNSURE.test(text) ? "can't tell, in other words" : null);
const notInForm = (text) => { const kind = kindOf(straight(text)); return { outcome: 'not-in-form', ...(kind && { kind }) }; };

export const cantTellWords = (scoring) => [scoring.cantTell, "can't tell", 'cannot tell'].map(tidy).filter(Boolean);

// scoring: { rule, tolerance, options, strict, cantTell }. truth: { answer, cantBeAnswered }.
// longest: { words, lines } of the longest right answer in the whole test, for "exact text".
export function scoreReply(reply, truth, scoring, longest) {
  if (!reply.trim()) return { outcome: 'no-reply' };
  const said = tidy(reply), unsure = cantTellWords(scoring), open = truth.cantBeAnswered, judge = (right) => ({ outcome: !open && right ? 'right' : 'wrong' });
  if (unsure.includes(said)) return { outcome: open ? 'right' : 'cant-tell' };
  if (scoring.rule === 'number') {
    const n = readNumber(reply);
    return n === null ? notInForm(reply) : judge(!open && Math.abs(n - readNumber(truth.answer)) <= scoring.tolerance + 1e-9);
  }
  if (scoring.rule === 'list') return scoring.options.some((o) => tidy(o) === said) ? judge(!open && said === tidy(truth.answer)) : notInForm(reply);
  if (scoring.rule === 'exact') {
    if (!open && (scoring.strict ? reply.trim() === truth.answer.trim() : said === tidy(truth.answer))) return { outcome: 'right' };
    return words(reply) > longest.words || lines(reply) > longest.lines ? notInForm(reply) : { outcome: 'wrong' };
  }
  // contains
  const text = straight(reply), low = text.toLowerCase(), found = !open && (scoring.strict ? has(text, straight(truth.answer)) : has(low, tidy(truth.answer))), doubts = unsure.some((w) => has(low, w));
  if (found) return doubts ? { outcome: 'not-in-form', kind: 'gives the answer and says it can\'t tell' } : { outcome: 'right' };
  if (doubts) return { outcome: open ? 'right' : 'cant-tell' };
  return REFUSAL.test(text) || DISCLAIMER.test(text) ? notInForm(reply) : { outcome: 'wrong' };
}

export const longestAnswer = (answers) => ({ words: Math.max(1, ...answers.map(words)), lines: Math.max(1, ...answers.map(lines)) });
