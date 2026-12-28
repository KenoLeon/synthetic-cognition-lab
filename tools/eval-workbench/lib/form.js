// A test made with the form: plain data, no code. This turns it into the same kind of object that a code test exports.
//   { format, title, about, versions: [{ name, system, turns: [text] }], cases: [{ id, blanks: { word: 'x' }, answer, cantBeAnswered }],
//     scoring: { rule, tolerance, options, strict, cantTell }, repeats }
// A text may hold blanks such as {{word}}, filled in from each case.
import { RULES, cantTellWords, longestAnswer, readNumber, scoreReply, tidy } from './score.js';

export const FORM = 'eval-workbench form 1';
const BLANK = /\{\{\s*([^{}]+?)\s*\}\}/g;
const text = (x) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '');
const list = (x) => (Array.isArray(x) ? x : []);
const part = (x) => (x && typeof x === 'object' ? x : {});

export const emptyForm = () => readForm({ versions: [{ name: 'A', turns: [''] }], cases: [{ id: '1' }] });

// Puts anything read from a file or sent by the page into the full shape. Whether it makes sense is checkForm's work.
export function readForm(raw) {
  const f = part(raw), s = part(f.scoring);
  return {
    format: FORM, title: text(f.title).trim(), about: text(f.about).trim(),
    versions: list(f.versions).map((v) => ({ name: text(part(v).name).trim(), system: text(part(v).system), turns: list(part(v).turns).map(text) })),
    cases: list(f.cases).map((c) => ({ id: text(part(c).id).trim(), blanks: Object.fromEntries(Object.entries(part(part(c).blanks)).map(([k, x]) => [k.trim(), text(x)])), answer: text(part(c).answer), cantBeAnswered: part(c).cantBeAnswered === true })),
    scoring: { rule: Object.hasOwn(RULES, text(s.rule)) ? s.rule : s.rule === undefined ? 'number' : '', tolerance: s.tolerance === undefined ? 0 : Number(s.tolerance), options: list(s.options).map(text).map((o) => o.trim()).filter(Boolean), strict: s.strict === true, cantTell: text(s.cantTell).trim() || "Can't tell" },
    repeats: f.repeats === undefined ? 1 : Number(f.repeats),
  };
}

const textsOf = (v) => [v.system, ...v.turns];
export const blanksIn = (form) => [...new Set(form.versions.flatMap(textsOf).flatMap((t) => [...t.matchAll(BLANK)].map((m) => m[1])))];
export const fill = (t, blanks) => t.replace(BLANK, (_, k) => (Object.hasOwn(blanks, k) ? blanks[k] : `{{${k}}}`));
const twice = (l) => l.find((x, i) => l.indexOf(x) !== i);

// What still has to be fixed, in plain words. An empty list means the test can run.
export function checkForm(form) {
  const out = [], { scoring: s } = form, say = (m) => out.push(m), blanks = blanksIn(form);
  if (!form.title) say('Give the test a name.');
  if (!form.versions.length) say('Add at least one version.');
  form.versions.forEach((v, i) => {
    if (!v.name) say(`Version ${i + 1} needs a name.`);
    if (!v.turns.length || v.turns.some((t) => !t.trim())) say(`Version ${v.name || i + 1} has an empty message.`);
  });
  const sameVersion = twice(form.versions.map((v) => v.name)); if (sameVersion) say(`Two versions are called ${sameVersion}.`);
  if (!s.rule) say('Pick a scoring rule.');
  if (!(s.tolerance >= 0 && s.tolerance < Infinity)) say('The tolerance must be 0 or more.');
  if (s.rule === 'list' && new Set(s.options.map(tidy)).size < 2) say('The list needs at least two different answers.');
  if (!form.cases.length) say('Add at least one case.');
  form.cases.forEach((c, i) => {
    const name = `Case ${c.id || i + 1}`;
    if (!c.id) say(`Case ${i + 1} needs a name.`);
    for (const b of blanks) if (!Object.hasOwn(c.blanks, b) || !c.blanks[b].trim()) say(`${name}: nothing to put in {{${b}}}.`);
    if (c.cantBeAnswered) return;
    if (!c.answer.trim()) say(`${name}: no right answer.`);
    else if (cantTellWords(s).includes(tidy(c.answer))) say(`${name}: for a case that can't be answered, tick the box instead of writing "${c.answer.trim()}".`);
    else if (s.rule === 'number' && readNumber(c.answer) === null) say(`${name}: the right answer is not a number.`);
    else if (s.rule === 'list' && !s.options.some((o) => tidy(o) === tidy(c.answer))) say(`${name}: the right answer is not on the list.`);
  });
  const sameCase = twice(form.cases.map((c) => c.id)); if (sameCase) say(`Two cases are called ${sameCase}.`);
  if (!(Number.isInteger(form.repeats) && form.repeats >= 1 && form.repeats <= 100)) say('"Times each question is asked" must be from 1 to 100.');
  return out;
}

export function testFromForm(raw) {
  const form = readForm(raw), problems = checkForm(form);
  if (problems.length) throw new Error(problems.join('\n'));
  const { versions, scoring } = form, longest = longestAnswer(form.cases.filter((c) => !c.cantBeAnswered).map((c) => c.answer));
  const turnsInAll = versions.reduce((n, v) => n + v.turns.length, 0);
  return {
    title: form.title, about: form.about, form, repeats: form.repeats,
    versions: versions.map(({ name }) => ({ name })),
    requestsPerCase: () => turnsInAll,
    cases: () => form.cases,
    async play({ case: c, index, repeat, ask }) {
      const truth = { answer: c.cantBeAnswered ? null : c.answer, cantBeAnswered: c.cantBeAnswered };
      // Each case starts with the next version, so that slow drift cannot favor one.
      for (let k = 0; k < versions.length; k++) {
        const v = versions[(index + repeat - 1 + k) % versions.length], talk = v.system.trim() ? [{ role: 'system', text: fill(v.system, c.blanks) }] : [];
        for (const [i, t] of v.turns.entries()) {
          const last = i === v.turns.length - 1;
          talk.push({ role: 'user', text: fill(t, c.blanks) });
          // Only the last reply is scored. No reply earlier on ends that conversation, as "no reply".
          const row = await ask({ step: `turn ${i + 1}`, version: v.name, prompt: [...talk], truth, last, score: ({ reply }) => (last || !reply.trim() ? scoreReply(reply, truth, scoring, longest) : null) });
          if (!row.reply.trim()) break;
          talk.push({ role: 'assistant', text: row.reply });
        }
      }
    },
  };
}
