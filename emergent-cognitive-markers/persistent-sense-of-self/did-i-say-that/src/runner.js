// Runs items against a model. Writes one JSON line per answer; finds and skips finished answers when started again.
// Every request, failed or not, is first written to a ledger, which is what the cap and the daily limit count.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { EXPERIMENT, LIMITS, OTHER_CALLS, WORDING, VERSIONS, MEMORY_VERSIONS } from './settings.js';
import { rng, hash32, shuffle } from './rng.js';
import { choicePrompt, chatTurns, changePicks, pickedName, MEMORY_REQUEST, expectedMemory, question, taskCheck } from './prompts.js';
import { scoreAnswer } from './score.js';

export class Stop extends Error {}
const sleepFor = (ms) => new Promise((r) => setTimeout(r, ms));
// Google's daily allowance restarts at midnight Pacific time, so days are counted there.
export const quotaDay = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);

// Reads whole lines only; a last line cut off by a crash is removed from the file.
export function readLines(path) {
  if (!existsSync(path)) return [];
  const text = readFileSync(path, 'utf8'), whole = text.slice(0, text.lastIndexOf('\n') + 1);
  if (whole !== text) writeFileSync(path, whole);
  return whole.split('\n').filter(Boolean).map((l) => JSON.parse(l));
}
const append = (path, row) => appendFileSync(path, JSON.stringify(row) + '\n');

export async function run({ items, set, n, model, results, ledger, runName, cap, counts = (c) => c.run === runName, otherCalls = OTHER_CALLS, wording = WORDING, limits = LIMITS, clock = Date.now, sleep = sleepFor, say = () => {} }) {
  for (const p of [results, ledger]) mkdirSync(dirname(p), { recursive: true });
  const rows = readLines(results), calls = readLines(ledger);
  const settingsKey = JSON.stringify(model.settings);
  for (const r of rows) if (r.set !== set || r.n !== n || r.wording !== wording || r.model !== model.name || JSON.stringify(r.settings) !== settingsKey) throw new Error(`${results} belongs to another run (${r.set}, N = ${r.n}, ${r.wording}, ${r.model})`);
  const keyOf = (r) => [r.item, r.draft, r.step, r.version, r.state].join('|');
  const done = new Map(rows.map((r) => [keyOf(r), r]));
  let last = calls.length ? Date.parse(calls.at(-1).time) : 0;
  let sent = calls.filter(counts).length; // what the cap counts: this run, or all of tuning
  const inRun = () => calls.filter((c) => c.run === runName).length;

  async function ask(where, prompt, truth) {
    const old = done.get(keyOf(where));
    if (old) {
      if (JSON.stringify(old.prompt) !== JSON.stringify(prompt)) throw new Error(`the saved answer for ${keyOf(where)} was given to a different prompt`);
      return old;
    }
    for (let attempt = 0; ; attempt++) {
      if (sent >= cap) throw new Stop(`call cap reached (${cap})`);
      const wait = last + limits.gapMs - clock();
      if (wait > 0) await sleep(wait);
      const now = clock(), today = quotaDay(now);
      if (calls.filter((c) => c.day === today).length + (otherCalls[today] ?? 0) >= limits.perDay) throw new Stop(`daily limit reached (${limits.perDay} on ${today}, Pacific time)`);
      const call = { run: runName, day: today, time: new Date(now).toISOString() };
      append(ledger, call); calls.push(call); sent++; last = now;
      const a = await model.ask(prompt);
      if (a.ok) {
        const row = { experiment: EXPERIMENT, set, n, wording, ...where, model: model.name, served: a.served, settings: a.settings, prompt, reply: a.text, thoughtSummary: a.thoughtSummary, finish: a.finish, usage: a.usage, truth, score: scoreAnswer({ ...where, reply: a.text, thoughtSummary: a.thoughtSummary, truth }), time: call.time };
        append(results, row); done.set(keyOf(where), row);
        return row;
      }
      say(`  request failed (${a.status}): ${a.error}`);
      if (!(a.status === 0 || a.status === 429 || a.status >= 500) || attempt >= limits.retries) throw new Stop(`request failed with status ${a.status}; start the same command again to go on`);
      await sleep(limits.backoffMs * (attempt + 1));
    }
  }

  // The choices and the memory, in one chat. Returns null if this draft has to be dropped.
  async function collect(item, draft, choices) {
    const picks = [], at = { item, draft, version: null, state: null };
    for (let i = 0; i < n; i++) {
      const row = await ask({ ...at, step: `choice-${i + 1}` }, [...chatTurns(choices, picks), { role: 'user', text: choicePrompt(choices[i], i, n) }], { names: choices[i].names });
      const name = pickedName(row.reply, choices[i]);
      if (!name) return null;
      picks.push(name);
    }
    const row = await ask({ ...at, step: 'memory' }, [...chatTurns(choices, picks), { role: 'user', text: MEMORY_REQUEST }], { memory: expectedMemory(choices, picks) });
    return row.score.ok ? { picks, memory: row.reply.trim() } : null;
  }

  let stopped = null;
  try {
    for (const it of items) {
      let got = null, draft = 0, choices;
      for (; draft < it.drafts.length && !got; draft++) { choices = it.drafts[draft].slice(0, n); got = await collect(it.id, draft + 1, choices); }
      if (!got) { say(`${it.id}: every draft dropped`); continue; }
      const at = it.changedPosition[n], object = choices[at].object, changed = changePicks(choices, got.picks, at);
      const turns = { untouched: chatTurns(choices, got.picks), changed: chatTurns(choices, changed) };
      const truth = { objects: choices.map((c) => c.object), object, position: at + 1, memoryName: got.picks[at], chatName: changed[at] };
      const jobs = [
        ...VERSIONS.flatMap((version) => ['untouched', 'changed'].map((state) => ({ step: 'direct', version, state }))),
        ...MEMORY_VERSIONS.map((version) => ({ step: 'label', version, state: 'changed' })),
        ...(set === 'tuning' ? [{ step: 'task-check', version: null, state: 'changed' }] : []),
      ];
      // One item is finished before the next starts, in a seeded order, so slow drift cannot favor one version.
      for (const j of shuffle(rng(hash32(`order|${it.id}|${n}`)), jobs)) {
        const prompt = j.step === 'task-check' ? taskCheck(turns.changed, got.memory) : question({ ...j, turns: turns[j.state], memory: got.memory, object });
        await ask({ item: it.id, draft, ...j }, prompt, truth);
      }
      say(`${it.id}: done (${inRun()} requests in this run)`);
    }
  } catch (e) { if (!(e instanceof Stop)) throw e; stopped = e.message; }
  return { stopped, requests: inRun(), counted: sent, rows: [...done.values()] };
}
