// Asks a model one question at a time and saves every reply. What to ask, and in what order, is up to the test:
//   const run = openRun({ test: 'my-test', testSettings: { seed: 7 }, model, store, runName, cap: 200 });
//   const row = await run.ask({ item: 'item-01', step: 'question', condition: { version: 'A' }, prompt, truth, score });
// Started again with the same store, it gives back the saved answers and only asks what is missing. One run at a time.
//
// store: where things are kept. fileStore() in files.js keeps them in files; memoryStore() below only in memory.
//   rows: one per answer, with
//     test, item, step, condition, model, settings, prompt, reply, truth, score, time
//     and, when the service gives them, thinking, served (the exact model that answered), finish (why it stopped) and usage.
//     toolCalls, toolResults and world are always null: places kept for tests with tools or a pretend world.
//     item + step + condition must be different for every question. To ask one thing twice, put the attempt in condition.
//   calls: one per request, written before it is sent, failed or not. The cap and the daily limit count these.
// This file uses nothing from Node.js, so it also works in a browser.

// Thrown when the run has to stop early. Everything so far is saved.
export class Stop extends Error {}

export function memoryStore() {
  const rows = [], calls = [];
  return { name: 'memory', rows, calls, addRow: (r) => { rows.push(r); }, addCall: (c) => { calls.push(c); }, head: null, end: null, addHead(h) { this.head = h; }, addEnd(e) { this.end = e; } };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const waitFor = (ms, signal) => new Promise((done) => {
  const end = () => { clearTimeout(timer); signal?.removeEventListener('abort', end); done(); };
  const timer = setTimeout(end, ms);
  signal?.addEventListener('abort', end);
  if (signal?.aborted) end();
});

// cap: most requests this run may ever make. perDay: most requests a day to this model, over every run in the store's calls.
// timeZone: where the day starts. gapMs: least time between two requests. signal: an AbortSignal that stops the run.
// retries: how often a failed request, or one that got an empty reply, is sent again; backoffMs: the wait after a failure.
// A service that keeps failing stops the run. A model that keeps giving nothing does not: the empty reply is saved, and the run goes on.
export function openRun({
  test, testSettings = {}, model, store, runName, cap, perDay = Infinity, timeZone = 'UTC', gapMs = 0, retries = 2, backoffMs = 20000,
  signal = null, clock = Date.now, sleep = (ms) => waitFor(ms, signal), say = () => {},
}) {
  if (!(cap > 0)) throw new Error('a run needs a request cap');
  const settings = { model: model.settings, test: testSettings };
  const keyOf = (r) => JSON.stringify([r.item, r.step, r.condition]);
  const saved = new Map();
  for (const r of store.rows) {
    if (r.test !== test || r.model !== model.name || !same(r.settings, settings)) throw new Error(`${store.name} belongs to another run (${r.test}, ${r.model})`);
    saved.set(keyOf(r), r);
  }
  const days = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }), dayOf = (ms) => days.format(ms);
  let sent = 0, last = -Infinity; // requests in this run; when the latest one to this model started
  const perDaySent = new Map();
  const note = (call) => { const ms = Date.parse(call.time), day = dayOf(ms); last = ms; perDaySent.set(day, (perDaySent.get(day) ?? 0) + 1); if (call.run === runName) sent++; };
  for (const c of store.calls) if (c.model === model.name) note(c);
  const goOn = () => { if (signal?.aborted) throw new Stop('stopped by hand'); };

  // score: { reply, thinking } in, score out.
  async function ask({ item, step, condition = null, prompt, truth = null, score }) {
    const where = { item, step, condition }, old = saved.get(keyOf(where));
    if (old) {
      if (!same(old.prompt, prompt)) throw new Error(`the saved answer for ${keyOf(where)} was given to a different prompt`);
      if (!same(old.score, score(old))) throw new Error(`the saved answer for ${keyOf(where)} was scored by different rules`);
      return old;
    }
    for (let attempt = 0; ; attempt++) {
      goOn();
      if (sent >= cap) throw new Stop(`request cap reached (${cap})`);
      const wait = last + gapMs - clock();
      if (wait > 0) { await sleep(wait); goOn(); }
      const now = clock(), today = dayOf(now), time = new Date(now).toISOString();
      if ((perDaySent.get(today) ?? 0) >= perDay) throw new Stop(`daily limit reached (${perDay} on ${today}, ${timeZone} time)`);
      const call = { run: runName, model: model.name, time };
      store.addCall(call); note(call);
      const a = await model.ask(prompt);
      if (a.ok && !a.text.trim() && attempt < retries) { say(`  no reply to ${item}, ${step}; asking again`); continue; }
      if (a.ok) {
        const row = {
          test, ...where, model: model.name, settings, prompt, reply: a.text, truth, score: score({ reply: a.text, thinking: a.thinking }), time,
          thinking: a.thinking, served: a.served, finish: a.finish, usage: a.usage, toolCalls: null, toolResults: null, world: null,
        };
        store.addRow(row); saved.set(keyOf(where), row);
        return row;
      }
      say(`  request failed (${a.status || 'no usable reply'}): ${a.error}`);
      const mayPass = a.status === 0 || a.status === 429 || a.status >= 500;
      if (!mayPass || attempt >= retries) throw new Stop(`request failed (${a.status || 'no usable reply'})`);
      await sleep(backoffMs * (attempt + 1));
    }
  }
  return { ask, requests: () => sent, rows: () => [...saved.values()] };
}
