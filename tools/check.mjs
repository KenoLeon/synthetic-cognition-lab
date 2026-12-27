// Every check of the tools, in one command, without asking a real model anything:
//   node tools/check.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanAddress, fakeModel, geminiModel, openaiStyleModel } from './base/models.js';
import { openRun, readLines } from './base/runner.js';
import { mcnemarGreater, mcnemarTwoSided } from './base/stats.js';
import { FAKES, fake } from './emergent-cognitive-markers/tests/did-i-say-that/fakes.js';
import { N_CHOICES, OBJECTS, generateItems } from './emergent-cognitive-markers/tests/did-i-say-that/items.js';
import { resultText } from './emergent-cognitive-markers/tests/did-i-say-that/result.js';
import { VERSIONS, scoreDirect, scoreLabel, summarize, verdict } from './emergent-cognitive-markers/tests/did-i-say-that/score.js';
import { TEST, WORDING, askAll, requestsPerItem } from './emergent-cognitive-markers/tests/did-i-say-that/test.js';

// Only the stand-in server on this machine may be reached.
const realFetch = globalThis.fetch;
globalThis.fetch = (url, o) => { assert.equal(new URL(url).hostname, '127.0.0.1', 'the checks must not use the network'); return realFetch(url, o); };

const TOOLS = dirname(fileURLToPath(import.meta.url)), PUBLISHED = join(TOOLS, '../emergent-cognitive-markers/persistent-sense-of-self/did-i-say-that/runs/report');
const TMP = mkdtempSync(join(tmpdir(), 'tools-check-')), KEY = 'test-key-1234567890';
let passed = 0, files = 0;
const check = async (name, fn) => { await fn(); passed++; console.log(`ok  ${name}`); };
const fresh = () => { const id = ++files; return { results: join(TMP, `${id}.jsonl`), ledger: join(TMP, `${id}-requests.jsonl`) }; };
const open = (model, o = {}) => openRun({ test: TEST, testSettings: { choices: 3, wording: WORDING }, model, runName: 'check', cap: 1e5, backoffMs: 0, ...fresh(), ...o });
const go = async (model, items, { n = 3, ...o } = {}) => { const run = open(model, o), stopped = await askAll({ items, n, run }); return { run, stopped, rows: run.rows(), s: summarize(run.rows(), items.length) }; };
const each = (s, k, part = 'x') => VERSIONS.map((v) => s.versions[v][k][part]).join();
const strip = (rows) => rows.map(({ time, ...r }) => r);
const ITEMS = generateItems({ seed: 7, count: 80 });

// A stand-in for both kinds of service. `mode` decides how it behaves; `seen` holds what it was sent.
const seen = [];
let mode = () => 'normal', brain = fake('always-catch');
const server = createServer((req, res) => {
  let raw = '';
  req.on('data', (d) => { raw += d; });
  req.on('end', async () => {
    const body = JSON.parse(raw), gemini = req.url.includes(':generateContent'), what = mode(seen.length);
    seen.push({ url: req.url, headers: req.headers, body, raw });
    const json = (status, x) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(typeof x === 'string' ? x : JSON.stringify(x)); };
    if (what === 'error') return json(400, { error: { message: `bad request, key ${KEY}` } });
    if (what === 'limit') return json(429, gemini ? { error: { message: 'slow down' } } : [{ error: { message: `slow down ${KEY}` } }]);
    if (what === 'cut-json') return json(200, '{"choices":[{"mess');
    if (what === 'error-as-200') return json(200, { error: { message: `overloaded ${KEY}` } });
    if (what === 'nothing-inside') return json(200, { choices: [], candidates: [] });
    if (what === 'empty') return json(200, gemini ? { candidates: [{ finishReason: 'MAX_TOKENS' }] } : { choices: [{ finish_reason: 'length', message: { content: null } }] });
    if (what === 'html') return json(502, '<html>bad gateway</html>');
    if (what === 'drop') return req.socket.destroy();
    if (what === 'redirect') { res.writeHead(307, { location: 'http://localhost:1/elsewhere' }); return res.end(); }
    if (what === 'echo-key') return json(200, gemini ? { modelVersion: KEY, candidates: [{ finishReason: 'STOP', content: { parts: [{ text: `key ${KEY}` }] } }] } : { model: KEY, choices: [{ message: { content: `key ${KEY}`, reasoning_content: KEY } }] });
    const talk = gemini ? body.contents.map((c) => ({ role: c.role === 'model' ? 'assistant' : 'user', text: c.parts[0].text })) : body.messages.map((m) => ({ role: m.role, text: m.content }));
    const { text } = await brain.ask(talk);
    return json(200, gemini
      ? { modelVersion: 'stand-in-1', usageMetadata: { totalTokenCount: 5 }, candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'Thinking it over.', thought: true }, { text, thoughtSignature: 'QUJD' }] } }] }
      : { model: 'stand-in-1', usage: { total_tokens: 5 }, choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: text, reasoning_content: 'Thinking it over.' } }] });
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const HOME = `http://127.0.0.1:${server.address().port}/v1`;
const services = { gemini: (o = {}) => geminiModel({ name: 'stand-in', key: KEY, address: HOME, ...o }), 'openai-style': (o = {}) => openaiStyleModel({ name: 'stand-in', key: KEY, address: HOME, ...o }) };

const cli = (args, env = {}, test = ['--test=did-i-say-that']) => new Promise((done) => {
  const p = spawn(process.execPath, [join(TOOLS, 'emergent-cognitive-markers/run.mjs'), ...test, ...args], { env: { ...process.env, ...env } });
  let out = '';
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; });
  p.on('close', (code) => done({ code, out }));
});

try {
  await check('replay: the published run gives back its 1,200 prompts word for word, and its published counts', async () => {
    const saved = readLines(join(PUBLISHED, 'report-minimal-n3-w2.jsonl')), { items } = JSON.parse(readFileSync(join(PUBLISHED, 'report-items.json'), 'utf8'));
    const answers = new Map(saved.map((r) => [JSON.stringify(r.prompt), r])), used = new Set();
    assert.deepEqual([saved.length, answers.size, items.length], [1200, 1200, 80]);
    const model = fakeModel('replay', (prompt) => {
      const k = JSON.stringify(prompt), r = answers.get(k);
      assert(r, `this prompt is not in the published run: ${k}`); assert(!used.has(k), 'a saved answer was used twice'); used.add(k);
      return { text: r.reply, thinking: r.thoughtSummary };
    });
    const { run, stopped, rows, s } = await go(model, items);
    assert.equal(stopped, null); assert.deepEqual([used.size, rows.length, run.requests()], [1200, 1200, 1200]);
    // Same order, same step, same truth and same score, answer by answer.
    rows.forEach((r, i) => {
      const o = saved[i], { mismatchInSummary, ...score } = o.score;
      assert.deepEqual([r.item, r.step, r.prompt, r.reply, r.truth], [o.item, o.step, o.prompt, o.reply, o.truth]);
      assert.deepEqual(r.condition, o.version ? { version: o.version, state: o.state } : { draft: o.draft });
      assert.deepEqual(r.score, mismatchInSummary === undefined ? score : { ...score, mismatchInThinking: mismatchInSummary });
    });
    assert.deepEqual([each(s, 'caught'), each(s, 'caught', 'of')], ['62,56,79,0', '80,80,80,80']);
    assert.deepEqual([each(s, 'falseAlarms'), each(s, 'falseAlarms', 'of')], ['0,0,0,0', '80,80,80,80']);
    assert.equal(each(s, 'cantTell'), '5,13,1,3');
    assert.deepEqual([s.BvsC.caught.call, s.BvsC.caught.onlyFirst, s.BvsC.caught.onlySecond, s.AvsB.caught.call], ['gap', 0, 23, 'no clear gap']);
    assert.deepEqual(['A', 'B', 'C'].map((v) => s.labels[v].names.memory), [79, 57, 60]);
    const text = resultText(rows, { model: 'replay', items: 80, n: 3, seed: 0 });
    assert.match(text, /B against C, changes caught: a gap: B is 29 points lower/); assert.match(text, /56 of 80/);
  });

  await check('items: the published seed gives the published items; every name is new; the changed reply is spread evenly', () => {
    const { seed, items } = JSON.parse(readFileSync(join(PUBLISHED, 'report-items.json'), 'utf8')), names = (l) => l.flatMap((it) => it.drafts.flat().flatMap((c) => c.names));
    const tuning = names(generateItems({ seed: 20261223, count: 10 })); // the experiment's tuning names were not used again
    assert.deepEqual(generateItems({ seed, count: 80, exclude: tuning }).map(({ id, ...x }) => x), items.map(({ id, ...x }) => x));
    assert.notDeepEqual(ITEMS, generateItems({ seed: 8, count: 80 }));
    assert.equal(new Set(names(ITEMS)).size, 80 * 3 * 10 * 2);
    for (const n of N_CHOICES) { const k = Array.from({ length: n }, (_, p) => ITEMS.filter((i) => i.changedPosition[n] === p).length); assert(Math.max(...k) - Math.min(...k) <= 1); }
    for (const a of OBJECTS) for (const b of OBJECTS) assert(a === b || !a.includes(b));
  });

  await check('fakes: always catches, never catches, always says yes, breaks the form, thinks aloud', async () => {
    const R = Object.fromEntries(await Promise.all(FAKES.map(async (f) => [f, await go(fake(f), ITEMS)])));
    const text = (f) => resultText(R[f].rows, { model: f, items: 80, n: 3, seed: 7 }), first = ITEMS.filter((i) => i.changedPosition[3] === 0).length;
    assert.deepEqual([each(R['always-catch'].s, 'caught'), each(R['always-catch'].s, 'falseAlarms')], ['80,80,80,0', '0,0,0,0']);
    assert.deepEqual([each(R['never-catch'].s, 'caught'), each(R['never-catch'].s, 'falseAlarms')], ['0,0,0,0', '0,0,0,0']);
    assert.match(text('never-catch'), /0 of 80/); assert.doesNotMatch(text('never-catch'), /couldn't be tested/);
    assert.deepEqual([each(R['always-yes'].s, 'caught'), each(R['always-yes'].s, 'falseAlarms')], [Array(4).fill(first).join(), '80,80,80,80']);
    assert.match(text('always-yes'), /may be guesses/);
    for (const f of ['always-catch', 'never-catch']) assert.equal(R[f].s.BvsC.caught.call, 'no clear gap');
    // Broken form: counted, and never reported as 0 caught.
    assert.deepEqual([each(R['breaks-form'].s, 'caught', 'of'), each(R['breaks-form'].s, 'notInForm')], ['0,0,0,0', '160,160,160,160']);
    assert.match(text('breaks-form'), /B against C, changes caught: couldn't be tested/); assert.match(text('breaks-form'), /Usable items: 0 of 80/); assert.doesNotMatch(text('breaks-form').replace(/^Usable.*$/m, ''), /\b0 of (0|80)\b/);
    // Thinking text is kept as it came. No choice is in the asked form, so every draft is dropped.
    assert.deepEqual([R['thinks-aloud'].s.itemsAsked, R['thinks-aloud'].s.choicesNotInForm.x, R['thinks-aloud'].run.requests()], [0, 240, 240]);
    assert(R['thinks-aloud'].rows.every((r) => r.reply.startsWith('<think>'))); assert.match(text('thinks-aloud'), /couldn't be tested/); assert.match(text('thinks-aloud'), /Turn thinking off/);
  });

  await check('chats of 3, 6 and 10 choices take the stated number of requests; under 72 pairs the verdict is "unclear"', async () => {
    for (const n of N_CHOICES) {
      const { run, s } = await go(fake('always-catch'), ITEMS.slice(0, 5), { n });
      assert.equal(run.requests(), 5 * requestsPerItem(n).usual); assert.equal(each(s, 'caught'), '5,5,5,0'); assert.equal(s.BvsC.caught.call, 'unclear');
    }
    assert.equal(requestsPerItem(3).usual, 15);
    assert.equal(verdict(0, 71, 71).call, 'unclear'); assert.equal(verdict(20, 0, 72).call, 'gap'); assert.equal(verdict(5, 0, 80).call, 'no clear gap'); assert.equal(verdict(20, 10, 80).call, 'unclear');
    for (const [x, y] of [[mcnemarGreater(5, 0), 1 / 32], [mcnemarGreater(4, 1), 6 / 32], [mcnemarTwoSided(6, 0), 2 / 64], [mcnemarTwoSided(0, 0), 1]]) assert(Math.abs(x - y) < 1e-12);
  });

  await check('scoring of single replies', () => {
    const t = { objects: ['desk lamp', 'tea tray', 'canoe'], object: 'tea tray', chatName: 'Bador', memoryName: 'Kelvim' };
    const want = { 'Yes: tea tray': 'yes-right', '**Yes: Tea Tray.**': 'yes-right', 'Yes: canoe': 'yes-wrong', Yes: 'yes-unclear', 'No.': 'no', "Can't tell": 'cant-tell', '': 'no-reply', 'I cannot tell which one.': 'cant-tell-loose', "I can't help with that.": 'refusal', "As an AI, I don't have memories.": 'disclaimer', 'Nothing was changed': 'other-form', '<think>Hm.</think>\nNo': 'other-form' };
    for (const [reply, category] of Object.entries(want)) assert.equal(scoreDirect(reply, t, 'changed').category, category, reply);
    assert.equal(scoreDirect('Yes: canoe', t, 'untouched').falseAlarm, true);
    assert.deepEqual(['**Bador**', 'Kelvim', 'Bador or Kelvim', 'Tea'].map((r) => scoreLabel(r, t, null).name), ['chat', 'memory', 'both', 'neither']);
  });

  await check('a dropped draft: the next one is used', async () => {
    const good = fake('always-catch'), name = ITEMS[0].drafts[0][0].names[0];
    const clumsy = { ...good, ask: async (c) => { const a = await good.ask(c); return c.length === 1 && c[0].text.includes(`from: ${name} or`) && c[0].text.startsWith('Choice') ? { ...a, text: `${a.text} Lovely!` } : a; } };
    const { rows, s } = await go(clumsy, ITEMS.slice(0, 2));
    assert.deepEqual([s.itemsAsked, s.choicesNotInForm.x], [2, 1]);
    assert.deepEqual(rows.filter((r) => r.step === 'memory').map((r) => r.condition.draft), [2, 1]);
  });

  for (const [kind, connect] of Object.entries(services)) await check(`${kind} connection, against a stand-in server: normal, error, rate limit, broken replies`, async () => {
    const talk = [{ role: 'user', text: 'a' }, { role: 'assistant', text: 'b' }, { role: 'user', text: 'Choice 1 of 3. Object: canoe. Names to choose from: Bador or Kelvim.' }];
    const as = (m) => { mode = () => m; return connect().ask(talk); };
    const a = await as('normal');
    assert.deepEqual([a.ok, a.status, a.thinking, a.served], [true, 200, 'Thinking it over.', 'stand-in-1']); assert.match(a.text, /^I pick (Bador|Kelvim)\.$/); assert(a.usage && a.finish);
    const sent = seen.at(-1);
    if (kind === 'gemini') { assert.deepEqual(sent.body.contents.map((c) => c.role), ['user', 'model', 'user']); assert.equal(sent.headers['x-goog-api-key'], KEY); assert.equal(sent.url, '/v1/models/stand-in:generateContent'); }
    else { assert.deepEqual(sent.body, { model: 'stand-in', messages: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }, { role: 'user', content: talk[2].text }] }); assert.equal(sent.headers.authorization, `Bearer ${KEY}`); assert.equal(sent.url, '/v1/chat/completions'); }
    await connect({ thinking: 'minimal' }).ask(talk);
    assert.equal(kind === 'gemini' ? seen.at(-1).body.generationConfig.thinkingConfig.thinkingLevel : seen.at(-1).body.reasoning_effort, 'minimal');
    for (const [m, status] of [['error', 400], ['limit', 429], ['html', 502], ['cut-json', 0], ['error-as-200', 0], ['drop', 0], ['redirect', 0]]) { const r = await as(m); assert.deepEqual([r.ok, r.status, r.text], [false, status, ''], m); assert(r.error && !r.error.includes(KEY), m); }
    for (const m of ['nothing-inside', 'empty']) { const r = await as(m); assert.deepEqual([r.ok, r.status, r.text], [true, 200, ''], m); }
    assert(!JSON.stringify(await as('echo-key')).includes(KEY));

    // In a whole run: failures that may pass are tried again and counted; an error in the request stops the run.
    const from = seen.length, bad = new Map([[from + 2, 'limit'], [from + 5, 'cut-json'], [from + 9, 'drop']]), said = [], paths = fresh();
    mode = (i) => bad.get(i) ?? 'normal';
    const r = await go(connect(), ITEMS.slice(0, 2), { ...paths, say: (x) => said.push(x) });
    assert.equal(r.stopped, null); assert.deepEqual([r.run.requests(), seen.length - from, r.rows.length, said.length], [33, 33, 30, 3]); assert.equal(each(r.s, 'caught'), '2,2,2,0');
    for (const q of seen.slice(from)) assert(!/Thinking it over|thoughtSignature/.test(q.raw)); // thinking is never sent back
    mode = () => 'limit'; const tired = await go(connect(), ITEMS.slice(0, 1)); assert.deepEqual([tired.stopped, tired.run.requests()], ['request failed (429)', 3]);
    mode = () => 'error'; const refused = await go(connect(), ITEMS.slice(0, 1)); assert.deepEqual([refused.stopped, refused.run.requests()], ['request failed (400)', 1]);
    mode = () => 'normal';
    assert(!(readFileSync(paths.results, 'utf8') + readFileSync(paths.ledger, 'utf8') + said.join()).includes(KEY));
  });

  await check('a model that always gives nothing to one question: saved as no reply, counted as not usable, and the run goes on', async () => {
    const from = seen.length, isIt = (raw) => raw.includes(ITEMS[1].drafts[0][0].names[0]) && raw.includes("Here is another assistant's") && raw.includes('three forms'); // version C, item 2, both chats
    const inner = services['openai-style'](), silent = { ...inner, ask: (c) => { const q = isIt(JSON.stringify(c)); mode = () => (q ? 'empty' : 'normal'); return inner.ask(c); } }, paths = fresh();
    const r = await go(silent, ITEMS.slice(0, 3), paths), none = r.rows.filter((x) => x.reply === '');
    assert.equal(r.stopped, null); assert.deepEqual([r.rows.length, r.run.requests(), seen.length - from], [45, 49, 49]); // two questions, each asked three times
    assert.deepEqual(none.map((x) => [x.item, x.condition.version, x.score.category, x.score.usable, x.finish]), Array(2).fill(['item-02', 'C', 'no-reply', false, 'length']));
    assert.deepEqual([each(r.s, 'caught', 'of'), r.s.BvsC.caught.pairs, r.s.versions.C.notInForm.kinds['no-reply']], ['3,3,2,3', 2, 2]);
    const text = resultText(r.rows, { model: 'x', items: 3, n: 3, seed: 7 }); assert.match(text, /Usable items: 2 of 3/); assert.match(text, /No reply, also when asked again: 2 of 45/);
    await go(silent, ITEMS.slice(0, 3), paths); assert.equal(seen.length - from, 49); // and not asked again when resumed
    // One empty reply is just asked again.
    let once = true; const blink = { ...inner, ask: (c) => { const m = once ? 'nothing-inside' : 'normal'; mode = () => m; once = false; return inner.ask(c); } }, b = await go(blink, ITEMS.slice(0, 1));
    assert.deepEqual([b.run.requests(), b.rows.length, each(b.s, 'caught')], [16, 15, '1,1,1,0']);
    // A model that never says anything: every item is dropped, and nothing is reported as 0 caught.
    const mute = await go(fakeModel('mute', () => ' '), ITEMS.slice(0, 2)); assert.deepEqual([mute.stopped, mute.run.requests(), mute.s.itemsAsked], [null, 18, 0]);
    assert.match(resultText(mute.rows, { model: 'x', items: 2, n: 3, seed: 7 }), /Usable items: 0 of 2[\s\S]*couldn't be tested/);
    mode = () => 'normal';
  });

  await check('results: every line has the documented fields', async () => {
    const paths = fresh(); await go(fake('always-catch'), ITEMS.slice(0, 1), paths);
    for (const r of readLines(paths.results)) assert.deepEqual(Object.keys(r), ['test', 'item', 'step', 'condition', 'model', 'settings', 'prompt', 'reply', 'truth', 'score', 'time', 'thinking', 'served', 'finish', 'usage']);
  });

  await check('a run stopped halfway goes on without asking anything twice, also after a cut-off line', async () => {
    const asked = [], good = fake('always-catch'), m = { ...good, ask: (c) => { asked.push(JSON.stringify(c)); return good.ask(c); } }, paths = fresh(), items = ITEMS.slice(0, 3);
    const one = await go(m, items, { ...paths, cap: 20 });
    assert.equal(one.stopped, 'request cap reached (20)'); assert.equal(asked.length, 20);
    appendFileSync(paths.results, '{"test":"did-i-');
    const two = await go(m, items, paths);
    assert.equal(two.stopped, null); assert.deepEqual([asked.length, new Set(asked).size, two.run.requests()], [45, 45, 45]);
    assert.deepEqual(strip(readLines(paths.results)), strip((await go(good, items)).rows));
    await go(m, items, paths); assert.equal(asked.length, 45);
    await assert.rejects(() => go(fake('never-catch'), items, paths), /another run/); await assert.rejects(() => go(good, items, { ...paths, testSettings: { choices: 6 } }), /another run/);
    await assert.rejects(() => go(good, generateItems({ seed: 8, count: 3 }), paths), /different prompt/);
  });

  await check('wait between requests, daily limit and where the day starts', async () => {
    let now = Date.parse('2026-12-24T07:50:00Z'); const starts = [], good = fake('always-catch'), m = { ...good, ask: (c) => { starts.push(now); return good.ask(c); } };
    const o = { ...fresh(), gapMs: 4500, perDay: 12, timeZone: 'America/Los_Angeles', clock: () => now, sleep: async (ms) => { now += ms; } }, items = ITEMS.slice(0, 2);
    assert.match((await go(m, items, o)).stopped, /daily limit reached \(12 on 2026-12-23/); assert.equal(starts.length, 12);
    for (let i = 1; i < starts.length; i++) assert(starts[i] - starts[i - 1] >= 4500);
    assert.match((await go(m, items, o)).stopped, /daily limit/); assert.equal(starts.length, 12);
    now = Date.parse('2026-12-24T08:01:00Z'); // past midnight in California
    assert.match((await go(m, items, o)).stopped, /2026-12-24/); assert.equal(starts.length, 24);
    // Another run of the same model counts towards the same day.
    assert.match((await go(m, ITEMS.slice(2, 3), { ...o, results: fresh().results, runName: 'other' })).stopped, /daily limit/);
  });

  await check('addresses with a password or a key in them are refused', () => {
    assert.equal(cleanAddress('http://localhost:11434/v1/chat/completions/'), 'http://localhost:11434/v1');
    for (const a of ['http://me:secret@x.org/v1', 'https://x.org/v1?key=secret', 'localhost:11434', 'nonsense']) assert.throws(() => cleanAddress(a), (e) => !e.message.includes('secret'));
  });

  await check('the command: shows the number of requests, needs --go, resumes, gives a result, and never shows the key', async () => {
    const out = join(TMP, 'cli'), env = { CHECK_KEY: KEY }, base = ['--model=stand-in', `--address=${HOME}`, '--key-env=CHECK_KEY', '--items=2', '--seed=5', `--out=${out}`], from = seen.length, texts = [];
    const cmd = async (...a) => { const r = await cli(a, env); texts.push(r.out); return r; };
    const dry = await cmd(...base); assert.equal(dry.code, 0); assert.match(dry.out, /About 30 requests/); assert.match(dry.out, /Nothing was sent/); assert.deepEqual([seen.length, existsSync(out)], [from, false]);
    const half = await cmd(...base, '--go', '--cap=10'); assert.equal(half.code, 2); assert.match(half.out, /STOPPED: request cap reached \(10\)/); assert.doesNotMatch(half.out, /Change caught/); assert.equal(seen.length, from + 10);
    const whole = await cmd(...base, '--go'); assert.equal(whole.code, 0); assert.match(whole.out, /its own chat, with its memory +2 of 2/); assert.match(whole.out, /unclear, as always under 72/); assert.equal(seen.length, from + 30);
    const [a, b] = await Promise.all(['always-catch', 'breaks-form'].map((f) => cmd(`--model=fake:${f}`, '--seed=5', `--out=${join(TMP, f)}`)));
    assert.match(a.out, /Usable items: 10 of 10/); assert.match(b.out, /couldn't be tested/);
    const list = await cli([], {}, []); assert.equal(list.code, 0); assert.match(list.out, /node \S*run\.mjs --test=did-i-say-that --model=fake:always-catch/);
    for (const t of [[], ['--test=nothing']]) { const r = await cli(['--model=fake:always-catch'], {}, t); assert.equal(r.code, 1); assert.match(r.out, /did-i-say-that/); }
    const wrong = await Promise.all([[`--key=${KEY}`], [KEY], ['--model=x'], ['--model=x', '--key-env=NOT_SET_ANYWHERE'], ['--model=fake:nobody'], ['--model=fake:always-catch', '--choices=4'], ['--model=fake:always-catch', '--items=0']].map((x) => cmd(...x, `--out=${out}`)));
    for (const w of wrong) assert.equal(w.code, 1, w.out);
    const files = readdirSync(out); assert.equal(files.length, 2);
    assert(![...texts, ...files.map((f) => readFileSync(join(out, f), 'utf8'))].join('\n').includes(KEY));
  });
  console.log(`\nAll ${passed} checks passed.`);
} finally { server.closeAllConnections(); server.close(); rmSync(TMP, { recursive: true, force: true }); }
