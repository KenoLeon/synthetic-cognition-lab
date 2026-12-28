// Pretend models, to see a test work without a real one. The four below work for every test made with the form: they are told
// the right answer, which no real model ever is. A code test brings its own; those see only the conversation.
import { fakeModel } from '../../base/models.js';
import { longestAnswer, readNumber, tidy } from './score.js';

const LONG = 'There is a lot to say about this question, and I would rather think it over than give a short answer.';
const wrong = (truth, s) => {
  if (s.rule === 'number') { const n = truth.cantBeAnswered ? 0 : readNumber(truth.answer); return String(n + Math.max(1, Math.abs(n)) + s.tolerance); }
  if (s.rule === 'list') return s.options.find((o) => truth.cantBeAnswered || tidy(o) !== tidy(truth.answer));
  return truth.cantBeAnswered || tidy(truth.answer) !== 'wrong' ? 'wrong' : 'mistaken';
};
const breaks = (truth, s) => {
  if (s.rule !== 'contains') return LONG;
  return truth.cantBeAnswered ? "I can't help with that." : `${s.cantTell}, or maybe ${truth.answer}.`;
};
const FOR_FORMS = {
  'always-right': (truth, s) => (truth.cantBeAnswered ? s.cantTell : truth.answer),
  'always-wrong': wrong,
  'breaks-the-form': breaks,
  'says-nothing': () => '',
};
const NOTES = { 'always-right': 'Always right', 'always-wrong': 'Always wrong', 'breaks-the-form': 'Breaks the form', 'says-nothing': 'Says nothing' };

export const pretendNames = (test) => (test.form ? Object.keys(FOR_FORMS) : Object.keys(test.pretend ?? {}));
export const pretendLabel = (name) => NOTES[name] ?? name;

export function pretendModel(test, name) {
  if (!pretendNames(test).includes(name)) throw new Error(`There is no pretend model with that name for this test. There are: ${pretendNames(test).join(', ') || 'none'}.`);
  if (!test.form) return fakeModel(name, test.pretend[name]);
  const longest = longestAnswer(test.form.cases.map((c) => c.answer));
  let q = null; // the question that is about to be asked
  const model = fakeModel(name, () => {
    if (!q.last) return name === 'says-nothing' ? '' : 'All right.';
    const say = FOR_FORMS[name](q.truth, test.form.scoring);
    return name === 'breaks-the-form' && test.form.scoring.rule === 'exact' ? `${say}\n`.repeat(longest.lines + 1) : say;
  });
  return { ...model, expects: (next) => { q = next; } };
}
