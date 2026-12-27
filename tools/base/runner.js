// Asks a model one question at a time and saves every reply. What to ask, and in what order, is up to the test:
//   const run = openRun({ test: 'my-test', testSettings: { seed: 7 }, model, results, ledger, runName, cap: 200 });
//   const row = await run.ask({ item: 'item-01', step: 'question', condition: { version: 'A' }, prompt, truth, score });
// Started again with the same files, it gives back the saved answers and only asks what is missing. One run at a time.
//
// results: one JSON line per answer, with
//   test, item, step, condition, model, settings, prompt, reply, truth, score, time
//   and, when the service gives them, thinking, served (the exact model that answered), finish (why it stopped) and usage.
//   item + step + condition must be different for every question. To ask one thing twice, put the attempt in condition.
// ledger: one line per request, written before it is sent, failed or not. The cap and the daily limit count these.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

// Thrown when the run has to stop early. Everything so far is saved.
export class Stop extends Error {}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const append = (path, row) => appendFileSync(path, JSON.stringify(row) + '\n');

// Reads whole lines only; a last line cut off by a crash is removed from the file.
export function readLines(path) {
  if (!existsSync(path)) return [];
  const text = readFileSync(path, 'utf8'), whole = text.slice(0, text.lastIndexOf('\n') + 1);
  if (whole !== text) writeFileSync(path, whole);
  return whole.split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

// cap: most requests this run may ever make. perDay: most requests a day to this model, over every run in the ledger.
// timeZone: where the day starts. gapMs: least time between two requests.
// retries: how often a failed request, or one that got an empty reply, is sent again; backoffMs: the wait after a failure.
// A service that keeps failing stops the run. A model that keeps giving nothing does not: the empty reply is saved, and the run goes on.
export function openRun({
  test, testSettings = {}, model, results, ledger, runName, cap, perDay = Infinity, timeZone = 'UTC', gapMs = 0, retries = 2, backoffMs = 20000,
  clock = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), say = () => {},
}) {
  if (!(cap > 0)) throw new Error('a run needs a request cap');
  for (const p of [results, ledger]) mkdirSync(dirname(p), { recursive: true });
  const settings = { model: model.settings, test: testSettings };
  const keyOf = (r) => JSON.stringify([r.item, r.step, r.condition]);
  const saved = new Map();
  for (const r of readLines(results)) {
    if (r.test !== test || r.model !== model.name || !same(r.settings, settings)) throw new Error(`${results} belongs to another run (${r.test}, ${r.model})`);
    saved.set(keyOf(r), r);
  }
  const days = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }), dayOf = (ms) => days.format(ms);
  let sent = 0, last = -Infinity; // requests in this run; when the latest one to this model started
  const perDaySent = new Map();
  const note = (call) => { const ms = Date.parse(call.time), day = dayOf(ms); last = ms; perDaySent.set(day, (perDaySent.get(day) ?? 0) + 1); if (call.run === runName) sent++; };
  for (const c of readLines(ledger)) if (c.model === model.name) note(c);

  // score: { reply, thinking } in, score out.
  async function ask({ item, step, condition = null, prompt, truth = null, score }) {
    const where = { item, step, condition }, old = saved.get(keyOf(where));
    if (old) {
      if (!same(old.prompt, prompt)) throw new Error(`the saved answer for ${keyOf(where)} was given to a different prompt`);
      if (!same(old.score, score(old))) throw new Error(`the saved answer for ${keyOf(where)} was scored by different rules`);
      return old;
    }
    for (let attempt = 0; ; attempt++) {
      if (sent >= cap) throw new Stop(`request cap reached (${cap})`);
      const wait = last + gapMs - clock();
      if (wait > 0) await sleep(wait);
      const now = clock(), today = dayOf(now), time = new Date(now).toISOString();
      if ((perDaySent.get(today) ?? 0) >= perDay) throw new Stop(`daily limit reached (${perDay} on ${today}, ${timeZone} time)`);
      const call = { run: runName, model: model.name, time };
      append(ledger, call); note(call);
      const a = await model.ask(prompt);
      if (a.ok && !a.text.trim() && attempt < retries) { say(`  no reply to ${item}, ${step}; asking again`); continue; }
      if (a.ok) {
        const row = { test, ...where, model: model.name, settings, prompt, reply: a.text, truth, score: score({ reply: a.text, thinking: a.thinking }), time, thinking: a.thinking, served: a.served, finish: a.finish, usage: a.usage };
        append(results, row); saved.set(keyOf(where), row);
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
