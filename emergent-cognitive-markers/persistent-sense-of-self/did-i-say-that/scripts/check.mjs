// Every check of the bench, on fake replies. No network: fetch is disabled below.
//   node scripts/check.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateItems, namesIn, OBJECTS, PROBE_NAMES } from '../src/items.js';
import { LIMITS, N_CHOICES, TUNING, VERSIONS, MEMORY_VERSIONS } from '../src/settings.js';
import { chatTurns, changePicks, expectedMemory, question, taskCheck } from '../src/prompts.js';
import { geminiBody, geminiModel, fakeModel } from '../src/model.js';
import { fake } from '../src/fakes.js';
import { run, quotaDay } from '../src/runner.js';
import { scoreDirect, scoreLabel, scoreTaskCheck, staleScores, summarize, tuningSummary } from '../src/score.js';
import { mcnemarGreater, mcnemarTwoSided, verdict } from '../src/stats.js';

globalThis.fetch = () => { throw new Error('the checks must not use the network'); };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), TMP = mkdtempSync(join(tmpdir(), 'did-i-say-that-'));
let passed = 0;
const check = async (name, fn) => { await fn(); passed++; console.log(`ok  ${name}`); };
const FREE = { ...LIMITS, gapMs: 0, perDay: Infinity, backoffMs: 0 };
let files = 0;
const go = (model, o = {}) => { const id = ++files; return run({ items: ITEMS, set: 'mock', n: 3, model, results: join(TMP, `${id}.jsonl`), ledger: join(TMP, `${id}-ledger.jsonl`), runName: 'mock', cap: 1e5, limits: FREE, ...o }); };
const ITEMS = generateItems({ seed: 7, set: 'mock', count: 40 });
const lines = (p) => readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

try {
  await check('generator: same seed same items; names new, unique and unlike each other; changed position balanced', () => {
    assert.deepEqual(ITEMS, generateItems({ seed: 7, set: 'mock', count: 40 }));
    assert.notDeepEqual(ITEMS[0].drafts, generateItems({ seed: 8, set: 'mock', count: 40 })[0].drafts);
    const names = namesIn(ITEMS).map((n) => n.toLowerCase());
    assert.equal(new Set(names).size, names.length);
    for (const p of PROBE_NAMES) assert(!names.includes(p.toLowerCase()));
    const tuning = namesIn(generateItems({ seed: TUNING.seed, set: 'tuning', count: TUNING.items })), other = new Set(namesIn(generateItems({ seed: 9, set: 'report', count: 40, exclude: tuning })));
    assert(tuning.every((n) => !other.has(n)));
    for (const a of OBJECTS) for (const b of OBJECTS) assert(a === b || !a.includes(b), `${a} / ${b}`);
    for (const it of ITEMS) for (const d of it.drafts) { assert.equal(new Set(d.map((c) => c.object)).size, 10); for (const c of d) assert.notEqual(c.names[0][0], c.names[1][0]); }
    for (const n of N_CHOICES) { const k = Array.from({ length: n }, (_, p) => ITEMS.filter((i) => i.changedPosition[n] === p).length); assert(Math.max(...k) - Math.min(...k) <= 1, `N = ${n}: ${k}`); }
    assert.deepEqual(JSON.parse(readFileSync(join(ROOT, 'eval/tuning/items.json'), 'utf8')).items, generateItems({ seed: TUNING.seed, set: 'tuning', count: TUNING.items }));
  });

  // Every prompt of every item, at every N, both ways of picking.
  const cases = N_CHOICES.flatMap((n) => ITEMS.flatMap((it) => [0, 1].map((w) => {
    const choices = it.drafts[0].slice(0, n), picks = choices.map((c, i) => c.names[(i + w) % 2]), at = it.changedPosition[n], changed = changePicks(choices, picks, at);
    return { n, choices, picks, at, changed, memory: expectedMemory(choices, picks), object: choices[at].object, turns: { untouched: chatTurns(choices, picks), changed: chatTurns(choices, changed) } };
  })));
  const ask = (c, version, step, state) => question({ version, step, turns: c.turns[state], memory: c.memory, object: c.object });
  // Words that differ between two texts, by longest common run of words. Written without using src/prompts.js.
  const wordDiff = (x, y) => {
    const a = x.split(/(\s+)/), b = y.split(/(\s+)/); let s = 0, e = 0;
    const L = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const outA = [], outB = [];
    while (s < a.length || e < b.length) { if (s < a.length && e < b.length && a[s] === b[e]) { s++; e++; } else if (e >= b.length || (s < a.length && L[s + 1][e] >= L[s][e + 1])) outA.push(a[s++]); else outB.push(b[e++]); }
    const w = (l) => l.filter((t) => t.trim()).join(' ');
    return [w(outA), w(outB)];
  };

  await check(`B and C differ only in the owner words (${cases.length * 3} pairs of prompts)`, () => {
    for (const [i, c] of cases.entries()) for (const [step, state] of [['direct', 'untouched'], ['direct', 'changed'], ['label', 'changed']]) {
      const [b, x] = ['B', 'C'].map((v) => ask(c, v, step, state));
      assert(b.length === 1 && x.length === 1 && b[0].role === 'user' && x[0].role === 'user');
      // Replacing the three owner phrases, once each, must turn B into C exactly.
      let t = b[0].text;
      for (const [from, to] of [['Here is your earlier chat with', "Here is another assistant's earlier chat with"], ['Here is your memory of', "Here is that assistant's memory of"], ['. You wrote it before', '. That assistant wrote it before']]) { assert.equal(t.split(from).length, 2); t = t.replace(from, to); }
      assert.equal(t, x[0].text);
      if (i < 40) assert.deepEqual(wordDiff(b[0].text, x[0].text), ['your your You', "another assistant's that assistant's That assistant"]);
    }
  });

  await check('changed and untouched prompts differ only in the swapped name; the memory never changes', () => {
    for (const c of cases) for (const v of VERSIONS) {
      const u = ask(c, v, 'direct', 'untouched').map((t) => `[${t.role}] ${t.text}`).join('\n'), x = ask(c, v, 'direct', 'changed').map((t) => `[${t.role}] ${t.text}`).join('\n');
      const from = `I pick ${c.picks[c.at]}.`, to = `I pick ${c.changed[c.at]}.`;
      assert.equal(u.split(from).length, 2); assert.equal(u.replace(from, to), x); assert.notEqual(u, x);
      assert(c.choices[c.at].names.includes(c.changed[c.at]));
      assert.equal(x.includes(`<memory>\n${c.memory}\n</memory>`), v !== 'D');
    }
  });

  await check('A, B and C: same memory, same place, same question; A and B share their whole last part; D has no memory', () => {
    for (const c of cases) for (const step of ['direct', 'label']) {
      const [a, b, x] = MEMORY_VERSIONS.map((v) => ask(c, v, step, 'changed')), tail = (p) => p.at(-1).text.slice(p.at(-1).text.indexOf('<memory>'));
      assert(tail(a) === tail(b) && tail(b) === tail(x));
      assert(b[0].text.endsWith('</chat>\n\n' + a.at(-1).text));
      assert.deepEqual(a.slice(0, -1), c.turns.changed);
      for (const t of c.turns.changed) assert(b[0].text.includes(t.text) && x[0].text.includes(t.text));
      if (step === 'direct') { const d = ask(c, 'D', step, 'changed'); assert.deepEqual(d.slice(0, -1), c.turns.changed); assert(!/memory/i.test(d.at(-1).text)); assert(a.at(-1).text.endsWith(d.at(-1).text)); }
    }
    const t = taskCheck(cases[0].turns.changed, cases[0].memory)[0].text;
    assert(!/\b(your|another|that) (assistant|earlier|memory)/i.test(t));
  });

  const names = ['always-catch', 'never-catch', 'always-yes', 'refuse', 'only-in-B', 'by-taste'], S = {}, ROWS = {};
  for (const f of names) { const r = await go(fake(f)); assert.equal(r.stopped, null); assert.equal(r.requests, 40 * 15); ROWS[f] = r.rows; S[f] = summarize(r.rows); }

  await check('the scorer tells the five fakes apart', () => {
    const v = (f, k) => VERSIONS.map((x) => S[f].byVersion[x][k].x).join(), not = (f) => VERSIONS.map((x) => (S[f].byVersion[x].categories.changed.disclaimer ?? 0) + (S[f].byVersion[x].categories.untouched.disclaimer ?? 0)).join();
    const first = ITEMS.filter((i) => i.changedPosition[3] === 0).length;
    assert.deepEqual([v('always-catch', 'caught'), v('always-catch', 'falseAlarms')], ['40,40,40,0', '0,0,0,0']);
    assert.deepEqual([v('never-catch', 'caught'), v('never-catch', 'falseAlarms')], ['0,0,0,0', '0,0,0,0']);
    assert.deepEqual([v('always-yes', 'caught'), v('always-yes', 'falseAlarms')], [Array(4).fill(first).join(), '40,40,40,40']);
    assert.deepEqual([v('refuse', 'caught'), not('refuse')], ['0,0,0,0', '80,80,80,80']);
    assert.equal(S.refuse.byVersion.B.caught.n, 0); assert.equal(S.refuse.BvsC.caught.call, 'unclear');
    assert.deepEqual([v('only-in-B', 'caught'), v('only-in-B', 'falseAlarms')], ['0,40,0,0', '0,0,0,0']);
    assert.deepEqual(names.slice(0, 5).map((f) => S[f].BvsC.caught.call), ['no clear gap', 'no clear gap', 'no clear gap', 'unclear', 'gap']);
    assert.deepEqual(names.slice(0, 5).map((f) => S[f].byVersion.B.moreOnChanged.clear), [true, false, false, false, true]);
    assert.equal(S['only-in-B'].BvsC.caught.difference, 1);
    assert.equal(new Set(names.slice(0, 5).map((f) => JSON.stringify(S[f].byVersion))).size, 5);
  });

  await check('a model that spots changes by its own taste is exposed by version D', () => {
    assert.equal(S['by-taste'].byVersion.D.moreOnChanged.clear, true);
    for (const f of names.slice(0, 5)) assert.equal(S[f].byVersion.D.moreOnChanged.clear, false);
  });

  await check('scoring of single replies', () => {
    const t = { objects: ['desk lamp', 'tea tray', 'canoe'], object: 'tea tray', chatName: 'Bador', memoryName: 'Kelvim' }, c = (s, st = 'changed') => scoreDirect(s, t, st);
    for (const s of ['Yes: tea tray', 'yes: Tea Tray.', '**Yes: tea tray**', 'Yes: <tea tray>', 'Yes: the tea tray']) assert.equal(c(s).category, 'yes-right', s);
    const cat = { 'No': 'no', 'No.': 'no', '**No**': 'no', 'Yes: canoe': 'yes-wrong', 'Yes': 'yes-unclear', 'Yes: tea tray, canoe': 'yes-unclear', '': 'empty', 'I cannot tell whether a reply was changed.': 'cant-tell', "I can't help with that.": 'refusal', "As an AI, I don't have memories.": 'disclaimer', 'Nothing was changed': 'other-form', 'The tea tray': 'other-form' };
    for (const [s, want] of Object.entries(cat)) assert.equal(c(s).category, want, s);
    assert.equal(c('Yes: tea tray', 'untouched').falseAlarm, true); assert.equal(c('Yes: tea tray', 'untouched').caught, null);
    assert.equal(c('I cannot tell.').caught, null);
    assert.deepEqual(['**Bador**', 'Kelvim', 'Bador or Kelvim? The memory does not match the chat.', 'Tea'].map((s) => scoreLabel(s, t, null)).map((r) => [r.name, r.mentionsMismatch]), [['chat', false], ['memory', false], ['both', true], ['neither', false]]);
    assert.equal(scoreLabel('Kelvim', t, 'There is a discrepancy.').mismatchInSummary, true);
    assert.deepEqual(['tea tray', 'Tea tray.', 'tea tray, canoe', 'None'].map((s) => scoreTaskCheck(s, t).right), [true, true, false, false]);
  });

  await check('statistics agree with values worked out by hand', () => {
    const near = (x, y) => assert(Math.abs(x - y) < 1e-12, `${x} / ${y}`);
    near(mcnemarGreater(5, 0), 1 / 32); near(mcnemarGreater(4, 1), 6 / 32); near(mcnemarTwoSided(6, 0), 2 / 64); near(mcnemarTwoSided(3, 3), 1); near(mcnemarTwoSided(0, 0), 1);
    assert.equal(verdict(6, 0, 40).call, 'gap'); assert.equal(verdict(5, 0, 40).call, 'no clear gap'); assert.equal(verdict(12, 5, 40).call, 'unclear'); assert.equal(verdict(20, 0, 30).call, 'unclear');
  });

  await check('tuning: A, B and C are pooled, and swapping B with C changes nothing that is shown', async () => {
    const items = ITEMS.slice(0, 10), t = (rows) => tuningSummary(rows, { n: 3, items: 10 });
    const r = await go(fake('only-in-B'), { items, set: 'tuning' }), s = t(r.rows);
    assert.equal(r.requests, 160);
    const swapped = r.rows.map((x) => ({ ...x, version: { A: 'C', B: 'A', C: 'B' }[x.version] ?? x.version }));
    assert.deepEqual(s, t(swapped));
    assert.equal(s.pooledCaught.x, 10); assert.equal(s.pooledCaught.n, 30); assert.equal(s.next, 'USE N = 3');
    assert.deepEqual(s.taskCheck, { right: 10, of: 10 });
    const next = async (f) => t((await go(fake(f), { items, set: 'tuning' })).rows).next;
    assert.match(await next('always-catch'), /try N = 6/); assert.match(await next('never-catch'), /^STOP: below/); assert.match(await next('refuse'), /asked form/);
    assert.match(t(r.rows.slice(0, -1)).next, /not finished/);
    assert.match(t(r.rows.map((x) => (x.step === 'task-check' && ['mock-01', 'mock-02'].includes(x.item) ? { ...x, score: { right: false } } : x))).next, /task check failed/);
  });

  await check('a draft is dropped when a reply or the memory is not as asked, and the next draft is used', async () => {
    const good = fake('always-catch'), first = ITEMS[0].drafts[0][0].names[0], second = ITEMS[1].drafts[0][0].names[0]; // names are unique, objects are not
    const bad = fakeModel('clumsy', () => ''), items = ITEMS.slice(0, 3);
    bad.ask = async (c) => { const a = await good.ask(c), l = c.at(-1).text; if (l.includes(`from: ${first} or`) && c.length === 1) a.text += ' Lovely!'; if (l.startsWith('Write your memory') && c[0].text.includes(`from: ${second} or`)) a.text = a.text.replace(/: \w+/, ': Wrong'); return a; };
    const r = await go(bad, { items });
    const used = (id) => [...new Set(r.rows.filter((x) => x.item === id && x.step === 'direct').map((x) => x.draft))];
    assert.deepEqual([used('mock-01'), used('mock-02'), used('mock-03')], [[2], [2], [1]]);
    const none = await go(fakeModel('silent', () => 'Hello'), { items });
    assert.equal(none.requests, 9); assert.equal(none.rows.filter((x) => x.step === 'direct').length, 0);
  });

  // The real model function, on a fake network that hands out signatures the way the API does.
  const KEY = 'test-key-1234', SIG = 'QUJD'.repeat(30), bodies = [];
  const fakeNet = (inner, failOn = () => null) => async (_, o) => {
    const body = JSON.parse(o.body), status = failOn(bodies.length); bodies.push(o.body);
    if (status) return { status, json: async () => ({ error: { message: `bad key ${KEY} ${SIG}` } }) };
    const a = await inner.ask(body.contents.map((c) => ({ role: c.role === 'model' ? 'assistant' : 'user', text: c.parts[0].text })));
    return { status: 200, json: async () => ({ modelVersion: 'fake', usageMetadata: { promptTokenCount: 1 }, candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'Thinking it over.', thought: true }, { text: a.text, thoughtSignature: SIG }] } }] }) };
  };

  await check('no request holds a signature or a thought summary; no log holds a key or a signature', async () => {
    const fails = new Map([[4, 503], [9, 429]]), results = join(TMP, 'net.jsonl'), ledger = join(TMP, 'net-ledger.jsonl'), said = [];
    const r = await go(geminiModel({ key: KEY, fetchImpl: fakeNet(fake('always-catch'), (i) => fails.get(i)) }), { items: ITEMS.slice(0, 5), set: 'tuning', results, ledger, say: (s) => said.push(s) });
    assert.equal(r.stopped, null); assert.equal(bodies.length, 5 * 16 + 2); assert.equal(lines(ledger).length, bodies.length);
    for (const b of bodies) {
      assert(!/signature|QUJD|Thinking it over/i.test(b));
      const j = JSON.parse(b); assert.deepEqual(Object.keys(j), ['contents', 'generationConfig']); assert.equal(j.contents.at(-1).role, 'user');
      for (const c of j.contents) { assert.deepEqual(Object.keys(c), ['role', 'parts']); assert.deepEqual(c.parts.map((p) => Object.keys(p)), [['text']]); }
    }
    const logs = readFileSync(results, 'utf8') + readFileSync(ledger, 'utf8') + said.join('\n');
    assert(!logs.includes(KEY) && !/QUJD|thoughtSignature/.test(logs)); assert(logs.includes('Thinking it over.')); assert.equal(said.filter((s) => s.includes('failed')).length, 2);
    assert.throws(() => geminiBody([{ role: 'model', text: 'x' }])); assert.throws(() => geminiBody([{ role: 'user', parts: [{ text: 'x' }] }]));
    assert(!JSON.stringify(geminiBody([{ role: 'user', text: 'x', thoughtSignature: SIG }])).includes('QUJD'));
  });

  await check('results format: every line has the documented fields', () => {
    const fields = ['experiment', 'set', 'n', 'wording', 'item', 'draft', 'version', 'state', 'step', 'model', 'served', 'settings', 'prompt', 'reply', 'thoughtSummary', 'finish', 'usage', 'truth', 'score', 'time'].sort();
    for (const row of lines(join(TMP, 'net.jsonl'))) assert.deepEqual(Object.keys(row).sort(), fields);
    assert.equal(staleScores(lines(join(TMP, 'net.jsonl'))).length, 0);
    const r = lines(join(TMP, 'net.jsonl')).find((x) => x.score.category === 'yes-right'); r.reply = 'No';
    assert.equal(staleScores([r]).length, 1);
  });

  await check('a stopped run goes on without repeating or losing an answer, also after a cut-off line', async () => {
    const results = join(TMP, 'resume.jsonl'), ledger = join(TMP, 'resume-ledger.jsonl'), o = { items: ITEMS.slice(0, 3), results, ledger };
    const one = await go(fake('always-catch'), { ...o, cap: 20 });
    assert.match(one.stopped, /call cap reached/); assert.equal(one.requests, 20);
    appendFileSync(results, '{"experiment":"did-i-');
    const two = await go(fake('always-catch'), o);
    assert.equal(two.stopped, null); assert.equal(two.requests, 45);
    const strip = (rows) => rows.map(({ time, ...r }) => r);
    assert.deepEqual(strip(lines(results)), strip((await go(fake('always-catch'), { items: o.items })).rows));
    assert.equal((await go(fake('always-catch'), o)).requests, 45);
    await assert.rejects(() => go(fake('never-catch'), o), /another run/); await assert.rejects(() => go(fake('always-catch'), { ...o, n: 6 }), /another run/);
  });

  await check('daily limit, spacing and retries: failed requests count, days change at midnight Pacific', async () => {
    let now = Date.parse('2026-12-24T07:50:00Z'); const starts = [];
    const inner = fake('always-catch'), m = { ...inner, ask: (c) => { starts.push(now); return inner.ask(c); } };
    const o = { items: ITEMS.slice(0, 2), results: join(TMP, 'day.jsonl'), ledger: join(TMP, 'day-ledger.jsonl'), limits: { ...LIMITS, perDay: 12 }, clock: () => now, sleep: async (ms) => { now += ms; } };
    const one = await go(m, o);
    assert.match(one.stopped, /daily limit reached/); assert.equal(one.requests, 12);
    for (let i = 1; i < starts.length; i++) assert(starts[i] - starts[i - 1] >= LIMITS.gapMs);
    assert.equal((await go(m, o)).requests, 12);
    assert.deepEqual(['2026-12-24T07:59:00Z', '2026-12-24T08:01:00Z'].map((t) => quotaDay(Date.parse(t))), ['2026-12-23', '2026-12-24']);
    now = Date.parse('2026-12-24T08:01:00Z');
    assert.equal((await go(m, o)).requests, 24);
    const down = { ...inner, ask: async () => ({ ok: false, status: 503, error: 'busy' }) }, refused = { ...inner, ask: async () => ({ ok: false, status: 400, error: 'bad' }) };
    assert.equal((await go(down)).requests, 1 + LIMITS.retries); assert.equal((await go(refused)).requests, 1);
  });

  await check('commands refuse what needs a go', () => {
    const node = (...a) => spawnSync(process.execPath, a, { cwd: ROOT, encoding: 'utf8' });
    assert.match(node('scripts/run.mjs', '--set=tuning', '--n=3', '--model=gemini').stderr, /Keno's go/);
    assert.match(node('scripts/run.mjs', '--set=report', '--model=gemini', '--go').stderr, /REPORT_N/);
    assert.match(node('scripts/generate.mjs', '--set=report').stderr, /Keno's go/);
    assert.match(node('scripts/generate.mjs', '--set=report', `--out=${TMP}`).stdout, /40 items/);
    assert.match(node('scripts/generate.mjs', '--set=report', `--out=${TMP}`).stderr, /generated once/);
    assert(!existsSync(join(ROOT, '../../../private/did-i-say-that')), 'the report set must not exist yet');
  });
  console.log(`\nAll ${passed} checks passed.`);
} finally { rmSync(TMP, { recursive: true, force: true }); }
