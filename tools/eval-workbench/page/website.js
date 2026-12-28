// The website version's stand-in for the local program: the same actions, in the browser alone. Pretend models and form
// tests only. Tests are kept in this browser, runs only while the page is open.
import { memoryStore } from '../../base/runner.js';
import { checkForm, readForm, testFromForm } from '../lib/form.js';
import { pretendModel } from '../lib/pretend.js';
import { headOf, planOf, readRun, runTest } from '../lib/run-test.js';

const KEPT = 'eval-workbench tests';
export const SAVED = 'saved-example.jsonl';
// saved: the lines of a finished run that the page brings with it.
export function websiteActions(example, saved) {
  let mine = {}, now = null;
  try { mine = JSON.parse(localStorage.getItem(KEPT)) ?? {}; } catch { /* nothing kept */ }
  const { head, rows, end } = readRun(saved), runs = new Map([[SAVED, { store: { head, rows, end } }]]), calls = [];
  const all = () => ({ 'letter-count': example, ...mine });
  return {
    list: async () => ({
      tests: Object.entries(all()).map(([name, raw]) => { const form = readForm(raw); return { name, title: form.title || name, about: form.about, form, problem: checkForm(form)[0] ?? null }; }),
      runs: [...runs].map(([file, r]) => ({ file, title: r.store.head.test.title, model: r.store.head.model.name, started: r.store.head.started, replies: r.store.rows.length, finished: !!r.store.end })).reverse(),
      keys: [], running: now?.running ? now.file : null,
    }),
    async save({ form, name }) {
      const clean = readForm(form);
      if (!clean.title) throw new Error('Give the test a name.');
      const base = clean.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'test';
      let to = name ?? base;
      for (let i = 2; !name && Object.hasOwn(all(), to); i++) to = `${base}-${i}`;
      mine[to] = clean;
      try { localStorage.setItem(KEPT, JSON.stringify(mine)); } catch { throw new Error('This browser does not let the page keep anything. Use Download instead.'); }
      return { name: to };
    },
    async open({ file }) { const { store } = runs.get(file); return { head: store.head, rows: [...store.rows], end: store.end }; },
    async start({ ask }) {
      if (now?.running) throw new Error('A run is already going on. Stop it first, or wait for it to finish.');
      let run, file = ask.file;
      if (ask.resume) { run = runs.get(file); run.gapMs = ask.wait ? Number(ask.wait) * 1000 : run.gapMs; }
      else {
        const test = testFromForm(ask.test.form), model = pretendModel(test, ask.model.name), name = ask.test.name ?? 'test';
        const head = headOf({ name, test, settings: {}, repeats: Number(ask.repeats || test.repeats), model: { kind: 'pretend', name: model.name } });
        run = { test, model, head, store: memoryStore(), gapMs: Number(ask.wait || 0) * 1000 };
        const base = `${name}-${ask.model.name}`; file = `${base}.jsonl`;
        for (let i = 2; runs.has(file); i++) file = `${base}-${i}.jsonl`;
      }
      const control = new AbortController(), state = { file, running: true, stop: () => control.abort(), message: null };
      const sent = calls.filter((c) => c.run === file).length, store = { ...run.store, calls, addCall: (c) => { calls.push(c); }, addHead(h) { run.store.addHead(h); }, addEnd(e) { run.store.addEnd(e); }, head: run.store.head };
      const { cap } = planOf({ head: run.head, rows: run.store.rows.length, sent, wait: 0 }), going = runTest({ test: run.test, head: run.head, model: run.model, store, runName: file, cap, gapMs: run.gapMs, retries: 0, signal: control.signal });
      runs.set(file, run); now = state;
      state.done = going.then(({ stopped }) => { state.message = stopped; }, (e) => { state.message = e.message; }).finally(() => { state.running = false; });
      return { file };
    },
    async stop() { now?.stop(); await now?.done; return {}; },
    async progress({ file, from }) {
      const { store } = runs.get(file), own = now?.file === file ? now : null;
      return { head: store.head, rows: store.rows.slice(from), end: store.end, running: !!own?.running, message: own?.message ?? null, notes: [] };
    },
  };
}
