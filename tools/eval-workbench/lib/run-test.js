// Runs one test on one model, the same way for the command, the page on your computer and the page on a website.
// A test is an object with:
//   title, about, versions: [{ name, label }], parts (optional: names for the kinds of question asked in every version)
//   settings (optional: whole numbers that can be changed, with their defaults), requestsPerCase(settings)
//   cases(settings): a list of { id, ... }
//   play({ case, index, repeat, settings, ask }): asks the questions of one case, with
//     ask({ step, version, part, prompt, truth, score }), which gives back the saved row, with its `reply` and `score`.
//     score({ reply, thinking }) gives { outcome, ... }, with an outcome from score.js, or null for a reply that is not scored.
//   pretend (optional): { name: (conversation) => reply }
// Every version and part that is scored is expected once for every case. What is missing at the end counts as not usable.
import { openRun, Stop } from '../../base/runner.js';
import { OUTCOMES } from './score.js';

export const RUN = 'eval-workbench run 1';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function settingsFor(test, given = {}) {
  const known = test.settings ?? {}, out = { ...known };
  for (const [k, v] of Object.entries(given)) {
    if (!Object.hasOwn(known, k)) throw new Error(`This test has no setting called ${k}.${Object.keys(known).length ? ` It has: ${Object.keys(known).join(', ')}.` : ''}`);
    if (!Number.isInteger(Number(v)) || Number(v) < 0 || v === '') throw new Error(`${k} must be a whole number, 0 or more.`);
    out[k] = Number(v);
  }
  return out;
}

// The first line of a saved run. It holds all that is needed to show and to go on with the run.
export function headOf({ name, test, settings, repeats, model }) {
  const cases = test.cases(settings);
  if (!cases.length || new Set(cases.map((c) => c.id)).size !== cases.length) throw new Error('A test needs at least one case, and every case needs an id of its own.');
  if (!(Number.isInteger(repeats) && repeats >= 1 && repeats <= 100)) throw new Error('"Times each question is asked" must be from 1 to 100.');
  return {
    kind: 'run', format: RUN,
    test: { name, title: test.title, about: test.about ?? '', versions: test.versions, parts: test.parts ?? null, form: test.form ?? null },
    settings, repeats, cases: cases.length, requests: cases.length * repeats * test.requestsPerCase(settings), model,
  };
}
const identity = ({ test, settings, repeats, cases, model }) => ({ test, settings, repeats, cases, model: { ...model, keyEnv: null } });

// Gives back why it stopped early, or null when it is finished. Every answer is in the store.
export async function runTest({ test, head, model, store, onRow = () => {}, now = () => new Date().toISOString(), ...how }) {
  if (store.head && !same(identity(store.head), identity(head))) throw new Error('This saved run belongs to another test, or the test or model has changed since it was started.');
  if (!store.head) store.addHead({ ...head, started: now() });
  if (store.end) return { stopped: null, requests: 0 };
  const { settings, repeats } = head, known = new Set(store.rows.map((r) => JSON.stringify([r.item, r.step, r.condition])));
  const run = openRun({ test: head.test.name, testSettings: { ...settings, repeats }, model, store, ...how });
  let rested = Date.now();
  // A scored reply must have a known outcome, and belong to a version and part that the test lists.
  const checked = (s, version, part) => {
    if (s?.outcome === undefined) return s;
    if (!Object.hasOwn(OUTCOMES, s.outcome)) throw new Error(`The test gave an unknown outcome: ${s.outcome}`);
    if (!test.versions.some((v) => v.name === version) || (test.parts ? !test.parts.includes(part) : part !== null)) throw new Error(`The test scored a version or part it does not list: ${version}, ${part}`);
    return s;
  };
  const askFor = (c, repeat) => async ({ step, version = null, part = null, prompt, truth = null, last = true, score }) => {
    model.expects?.({ truth, last, prompt });
    const condition = { version, part, repeat };
    const row = await run.ask({ item: c.id, step, condition, prompt, truth, score: (a) => checked(score?.(a) ?? null, version, part) });
    if (!known.has(JSON.stringify([c.id, step, condition]))) onRow(row);
    if (Date.now() - rested > 30) { await new Promise((r) => setTimeout(r)); rested = Date.now(); } // lets a page, and Stop, get a turn
    return row;
  };
  try {
    for (let repeat = 1; repeat <= repeats; repeat++) for (const [index, c] of test.cases(settings).entries()) await test.play({ case: c, index, repeat, settings, ask: askFor(c, repeat) });
  } catch (e) { if (!(e instanceof Stop)) throw e; return { stopped: e.message, requests: run.requests() }; }
  store.addEnd({ kind: 'end', time: now(), requests: run.requests() });
  return { stopped: null, requests: run.requests() };
}

// Splits the lines of a saved file. Throws if it is something else.
export function readRun(lines) {
  const head = lines[0];
  if (head?.kind !== 'run' || head.format !== RUN || !Array.isArray(head.test?.versions)) throw new Error('This file is not a saved run of the Eval Workbench.');
  return { head, rows: lines.filter((l) => !l.kind), end: lines.find((l) => l.kind === 'end') ?? null };
}

// How much is left to ask, and how long that takes at least. sent: requests already made for this run.
export function planOf({ head, rows = 0, sent = 0, wait }) {
  const requests = Math.max(0, head.requests - rows);
  return { requests, cap: sent + Math.max(1, Math.ceil((requests * 4) / 3)), minutes: (requests * wait) / 60 };
}
