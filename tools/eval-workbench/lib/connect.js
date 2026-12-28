// The parts that need Node.js: keys, connections to real models, and the folders with tests and saved runs.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { geminiModel, openaiStyleModel } from '../../base/models.js';
import { fileStore, readLines } from '../../base/files.js';
import { hash32 } from '../../base/rng.js';
import { checkForm, readForm, testFromForm } from './form.js';
import { pretendModel, pretendNames } from './pretend.js';
import { headOf, planOf, readRun, runTest, settingsFor } from './run-test.js';

const HERE = dirname(fileURLToPath(import.meta.url));
export const FOLDERS = { tests: join(HERE, '../tests'), results: join(HERE, '../results'), envFile: join(HERE, '../../../.env.local') };
const NAME = /^[a-z0-9][a-z0-9-]{0,79}$/;
export const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'test';

// ---- Keys ----
// Read from the environment, or else from .env.local. Only names that end in _KEY can be used, so that a password kept
// there for something else is never sent to a model's address.
const KEY_NAME = /^[A-Za-z][A-Za-z0-9_]*_KEY$/;
function keysIn({ env, envFile }) {
  const all = {};
  if (existsSync(envFile)) for (const l of readFileSync(envFile, 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*(?:export\s+)?([A-Za-z]\w*)\s*=\s*(.*?)\s*$/); if (m) all[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2'); }
  return Object.fromEntries(Object.entries({ ...all, ...env }).filter(([k, v]) => KEY_NAME.test(k) && v));
}
export const keyNames = (where) => Object.keys(keysIn(where)).sort();

// ---- Models ----
// spec: { kind: 'pretend' | 'gemini' | 'openai-style', name, address, thinking, keyEnv }. Gives { model, spec, wait, timeZone }.
export function connect(given, test, where) {
  const { kind } = given ?? {}, clean = (x) => (typeof x === 'string' && x.trim() ? x.trim() : null), name = clean(given?.name);
  if (!name) throw new Error('Give the name of a model.');
  if (kind === 'pretend') { const model = pretendModel(test, name); return { model, spec: { kind, name: model.name }, wait: 0, timeZone: 'UTC' }; }
  if (!['gemini', 'openai-style'].includes(kind)) throw new Error('Pick a kind of model.');
  const thinking = clean(given.thinking), keyEnv = clean(given.keyEnv), key = keyEnv && keysIn(where)[keyEnv];
  // What was typed is not repeated: it could be a key.
  if (keyEnv && !key) throw new Error('No key was found under that name. It must end in _KEY and be set in the environment or in .env.local.');
  if (kind === 'gemini' && !key) throw new Error('A Gemini model needs a key.');
  if (Object.values(keysIn(where)).some((k) => k.length >= 12 && JSON.stringify(given).includes(k))) throw new Error('A key was typed into one of the fields. Give the name it is kept under instead.');
  const model = kind === 'gemini' ? geminiModel({ name, key, thinking, ...(where.geminiAddress && { address: where.geminiAddress }) }) : openaiStyleModel({ name, key, thinking, address: clean(given.address) ?? '' });
  const address = model.settings.address ?? null, host = address && new URL(address).hostname, local = ['localhost', '127.0.0.1', '[::1]'].includes(host);
  return { model, spec: { kind, name, address, thinking, keyEnv }, wait: local ? 0 : 4.5, timeZone: kind === 'gemini' || host?.endsWith('.googleapis.com') ? 'America/Los_Angeles' : 'UTC' };
}

// ---- Tests ----
// Every .json file (made with the form) and .js file (code) in the tests folder. Nothing outside it is ever run.
const testFiles = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => /\.(json|js)$/.test(f) && NAME.test(f.replace(/\.\w+$/, ''))).sort() : []);
export async function loadTest(name, dir) {
  const files = testFiles(dir).filter((f) => f.replace(/\.\w+$/, '') === name);
  if (!files.length) throw new Error('There is no test with that name.');
  if (files.length > 1) throw new Error(`There are two tests called ${name}, a .json and a .js file.`);
  const path = join(dir, files[0]);
  if (files[0].endsWith('.json')) return testFromForm(JSON.parse(readFileSync(path, 'utf8')));
  const test = (await import(`${pathToFileURL(path).href}?changed=${statSync(path).mtimeMs}`)).default;
  if (!test?.title || !Array.isArray(test.versions) || [test.cases, test.play, test.requestsPerCase].some((f) => typeof f !== 'function')) throw new Error(`${files[0]} does not export a test; see tools/README.md.`);
  return test;
}
export async function listTests(dir) {
  const out = [];
  for (const f of testFiles(dir)) {
    const name = f.replace(/\.\w+$/, '');
    try {
      if (f.endsWith('.json')) { const form = readForm(JSON.parse(readFileSync(join(dir, f), 'utf8'))); out.push({ name, title: form.title || name, about: form.about, form, problem: checkForm(form)[0] ?? null }); }
      else { const t = await loadTest(name, dir); out.push({ name, title: t.title, about: t.about ?? '', form: null, settings: t.settings ?? {}, repeats: t.repeats ?? 1, pretend: pretendNames(t) }); }
    } catch (e) { out.push({ name, title: name, about: '', form: null, problem: e.message }); }
  }
  return out;
}
// replace: the name of the test being edited. Without it, a new file is always made.
export function saveForm(raw, dir, replace = null) {
  const form = readForm(raw), files = testFiles(dir);
  if (!form.title) throw new Error('Give the test a name.');
  let name = replace;
  if (replace) { if (!files.includes(`${replace}.json`)) throw new Error('There is no test with that name.'); }
  else { const base = slug(form.title), taken = (n) => files.some((f) => f.replace(/\.\w+$/, '') === n); name = base; for (let i = 2; taken(name); i++) name = `${base}-${i}`; }
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${name}.json`), `${JSON.stringify(form, null, 2)}\n`);
  return name;
}

// ---- Saved runs ----
const LEDGER = 'requests.jsonl';
export const runFiles = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.jsonl') && f !== LEDGER) : []);
export function openRunFile(file, dir) {
  if (!runFiles(dir).includes(file)) throw new Error('There is no saved run with that name.');
  return readRun(readLines(join(dir, file)));
}
export function listRuns(dir) {
  const out = [];
  for (const file of runFiles(dir)) {
    try { const { head, rows, end } = openRunFile(file, dir); out.push({ file, title: head.test.title, model: head.model.name, started: head.started, replies: rows.length, finished: !!end }); } catch { /* not a run of this tool */ }
  }
  return out.sort((a, b) => (a.started < b.started ? 1 : -1));
}
export const runNameOf = (head) => `${slug(head.test.name)}-${slug(head.model.name)}-${hash32(JSON.stringify([head.test, head.settings, head.repeats, { ...head.model, keyEnv: null }])).toString(16).padStart(8, '0')}`;
const positive = (x, what, whole = true) => { const n = Number(x); if (!(n > 0) || (whole && !Number.isInteger(n))) throw new Error(`${what} must be a number above 0.`); return n; };

// Everything needed for a run, worked out before anything is sent. Used by the command and by the page.
//   { test: { name } or { name, form }, settings, repeats, model, wait, cap, perDay, file, fresh }   or, to go on with a saved run,   { file, resume: true, ... }
// fresh: never go on with a run that exists; take a new name instead.
export async function prepare(ask, where) {
  const { tests, results } = where;
  let test, head, connected, file = ask.file ?? null;
  if (file !== null && (!/^[\w.-]+\.jsonl$/.test(file) || file === LEDGER || file.startsWith('.'))) throw new Error('The name of a run may only hold letters, digits, dots and dashes.');
  if (ask.resume) {
    const old = openRunFile(file, results).head;
    test = old.test.form ? testFromForm(old.test.form) : await loadTest(old.test.name, tests);
    connected = connect({ ...old.model, name: old.model.name.replace(/^pretend:/, ''), ...(ask.keyEnv && { keyEnv: ask.keyEnv }) }, test, where);
    head = headOf({ name: old.test.name, test, settings: settingsFor(test, old.settings), repeats: old.repeats, model: connected.spec });
  } else {
    const name = ask.test?.name || null;
    test = ask.test?.form ? testFromForm(ask.test.form) : await loadTest(name, tests);
    connected = connect(ask.model, test, where);
    head = headOf({ name: name ?? slug(test.title), test, settings: settingsFor(test, ask.settings), repeats: Number(ask.repeats ?? test.repeats ?? 1), model: connected.spec });
    if (!file) { const base = runNameOf(head), taken = runFiles(results); file = `${base}.jsonl`; for (let i = 2; ask.fresh && taken.includes(file); i++) file = `${base}-${i}.jsonl`; }
  }
  const given = (x) => x !== undefined && x !== null && x !== '';
  const wait = given(ask.wait) ? Number(ask.wait) : connected.wait;
  if (!(wait >= 0 && wait <= 3600)) throw new Error('The wait between requests must be from 0 to 3600 seconds.');
  const old = runFiles(results).includes(file) ? openRunFile(file, results) : { rows: [], end: null }, sent = readLines(join(results, LEDGER)).filter((c) => c.run === file).length;
  const plan = planOf({ head, rows: old.rows.length, sent, wait });
  const cap = given(ask.cap) ? positive(ask.cap, 'The most requests') : plan.cap, perDay = given(ask.perDay) ? positive(ask.perDay, 'The most requests a day') : Infinity;
  return {
    file, head, real: connected.spec.kind !== 'pretend', finished: !!old.end, plan: { ...plan, cap },
    start: (how) => {
      const store = fileStore({ results: join(results, file), ledger: join(results, LEDGER) });
      return runTest({ test, head, model: connected.model, store, runName: file, cap, perDay, gapMs: wait * 1000, ...(connected.spec.kind === 'pretend' && { retries: 0 }), timeZone: connected.timeZone, ...how });
    },
  };
}
