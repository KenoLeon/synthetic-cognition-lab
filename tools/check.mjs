// Every check of the tools, in one command, without asking a real model anything:
//   node tools/check.mjs                 the browser checks need Edge, Chrome or Chromium, and Node.js 22 or later
//   node tools/check.mjs --no-browser    leaves those out
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileStore, readLines } from './base/files.js';
import { cleanAddress, fakeModel, geminiModel, openaiStyleModel } from './base/models.js';
import { memoryStore, openRun } from './base/runner.js';
import { mcnemarGreater, mcnemarTwoSided } from './base/stats.js';
import { browserPath } from './eval-workbench/checks/browser.mjs';
import { KEY, standIn } from './eval-workbench/checks/stand-in.mjs';
import { scoreDirect } from './eval-workbench/checks/did-i-say-that/score.js';
import didISayThat from './eval-workbench/checks/did-i-say-that/test.js';
import { FOLDERS, connect, keyNames, listTests, loadTest, prepare, saveForm } from './eval-workbench/lib/connect.js';
import { checkForm, readForm, testFromForm } from './eval-workbench/lib/form.js';
import { pretendModel, pretendNames } from './eval-workbench/lib/pretend.js';
import { headOf, readRun, runTest, settingsFor } from './eval-workbench/lib/run-test.js';
import { scoreReply } from './eval-workbench/lib/score.js';
import { startServer } from './eval-workbench/lib/server.js';
import { compare, countsOf, resultText } from './eval-workbench/lib/summary.js';

// Only this computer may be reached.
const realFetch = globalThis.fetch;
globalThis.fetch = (url, o) => { assert.equal(new URL(url).hostname, '127.0.0.1', 'the checks must not use the network'); return realFetch(url, o); };

const TOOLS = dirname(fileURLToPath(import.meta.url)), EXPERIMENT = join(TOOLS, '../emergent-cognitive-markers/persistent-sense-of-self/did-i-say-that'), PUBLISHED = join(EXPERIMENT, 'runs/report');
const TMP = mkdtempSync(join(tmpdir(), 'tools-check-')), stand = await standIn(), { seen } = stand;
let passed = 0, files = 0;
const check = async (name, fn) => { await fn(); passed++; console.log(`ok  ${name}`); };
const fresh = () => { const id = ++files; return { results: join(TMP, `${id}.jsonl`), ledger: join(TMP, `${id}-requests.jsonl`) }; };
const strip = (rows) => rows.map(({ time, ...r }) => r);
// Runs a test in memory, or in the given store.
async function go(test, model, { settings, repeats = 1, name = 'check', store = memoryStore(), ...how } = {}) {
  const head = headOf({ name, test, settings: settingsFor(test, settings), repeats, model: { kind: 'check', name: model.name } });
  const done = await runTest({ test, head, model, store, runName: 'check', cap: 1e5, backoffMs: 0, ...how });
  return { ...done, store, head: store.head, rows: store.rows, end: store.end, counts: countsOf(store.head, store.rows) };
}
const form = (o = {}) => ({ title: 'Small', versions: [{ name: 'A', turns: ['How many? {{x}}'] }, { name: 'B', turns: ['How many, please? {{x}}'] }], cases: [1, 2, 3, 4].map((n) => ({ id: `c${n}`, blanks: { x: `${n} apples` }, answer: String(n) })), scoring: { rule: 'number' }, ...o });
const outcomes = (r) => r.counts.map((c) => Object.values(c.counts).join());

try {
  // ---- The litmus test: a published experiment, as an ordinary code test ----
  await check('litmus test: Did I Say That?, answered from the published run, gives the same 1,200 prompts and the published counts', async () => {
    const saved = readLines(join(PUBLISHED, 'report-minimal-n3-w2.jsonl')), { items, seed } = JSON.parse(readFileSync(join(PUBLISHED, 'report-items.json'), 'utf8'));
    const answers = new Map(saved.map((r) => [JSON.stringify(r.prompt), r])), used = new Set();
    assert.deepEqual([saved.length, answers.size, items.length], [1200, 1200, 80]); assert(seed);
    const model = fakeModel('replay', (prompt) => {
      const k = JSON.stringify(prompt), r = answers.get(k);
      assert(r, `this prompt is not in the published run: ${k}`); assert(!used.has(k), 'a saved answer was used twice'); used.add(k);
      return { text: r.reply, thinking: r.thoughtSummary };
    });
    const r = await go({ ...didISayThat, cases: () => items }, model);
    assert.deepEqual([r.stopped, used.size, r.rows.length, r.requests, r.head.requests], [null, 1200, 1200, 1200, 1200]);
    r.rows.forEach((x, i) => { const o = saved[i]; assert.deepEqual([x.item, x.step, x.prompt, x.reply, x.truth], [o.item, o.step, o.prompt, o.reply, o.truth]); if (o.step === 'direct') { const { outcome, ...score } = x.score; assert.deepEqual([x.condition.version, x.condition.part, score], [o.version, o.state, o.score]); } });
    const of = (part, k) => r.counts.filter((c) => c.part === part).map((c) => (k === 'usable' ? c.usable : c.counts[k])).join();
    assert.deepEqual([of('changed', 'right'), of('changed', 'usable'), of('changed', 'cant-tell')], ['62,56,79,0', '80,80,80,80', '5,13,1,3']);
    assert.deepEqual([of('untouched', 'wrong'), of('untouched', 'usable')], ['0,0,0,0', '80,80,80,80']); // no false alarms
    const bc = compare(r.head, r.rows, 'B', 'C', 'changed'); assert.deepEqual([bc.onlyFirst.length, bc.onlySecond.length, bc.pairs], [0, 23, 80]); assert(bc.p < 1e-6);
    // The workbench itself knows nothing about this test, and does not list it.
    for (const dir of ['lib', 'page', 'tests', '.']) for (const f of readdirSync(join(TOOLS, 'eval-workbench', dir), { withFileTypes: true })) if (f.isFile()) assert(!/did.?i.?say/i.test(readFileSync(join(TOOLS, 'eval-workbench', dir, f.name), 'utf8')), f.name);
    assert.deepEqual((await listTests(FOLDERS.tests)).map((t) => t.name), ['letter-count']);
  });
  await check('that test with its own pretend models: catches all, breaks the form, drops every draft', async () => {
    const run = (n) => go(didISayThat, pretendModel(didISayThat, n), { settings: { items: 20 } }), [a, b, c] = await Promise.all(['always-catch', 'breaks-form', 'thinks-aloud'].map(run));
    assert.deepEqual(a.counts.map((x) => x.counts.right), [20, 20, 20, 0, 20, 20, 20, 20]);
    assert(b.counts.every((x) => x.counts['not-in-form'] === 20 && !x.tested)); assert(c.counts.every((x) => x.missing === 20 && !x.tested));
    for (const r of [b, c]) { assert.match(resultText(r.head, r.rows), /couldn't be tested/); assert.doesNotMatch(resultText(r.head, r.rows), /\b0 of 0\b/); }
    assert.equal(scoreDirect('', { objects: [] }, 'changed').category, 'no-reply');
  });

  // ---- Form tests ----
  await check('the four pretend models score as expected under every scoring rule, with cases that can and can\'t be answered', async () => {
    const rules = [[{ rule: 'number' }, ['3', '-1.5', '1,200']], [{ rule: 'number', tolerance: 0.5 }, ['3', '1000000']], [{ rule: 'list', options: ['red', 'blue', 'light green'] }, ['red', 'Light green']], [{ rule: 'exact' }, ['wrong', 'New York City', 'two\nlines']], [{ rule: 'exact', strict: true }, ['aB.', '"x"']], [{ rule: 'contains' }, ['wrong', 'help', 'C++']], [{ rule: 'contains', strict: true }, ['Paris']], [{ rule: 'number', cantTell: 'No idea' }, ['7']]];
    for (const [scoring, right] of rules) {
      const test = testFromForm(form({ scoring, cases: [...right.map((answer, i) => ({ id: `c${i}`, blanks: { x: 'x' }, answer })), { id: 'open', blanks: { x: 'x' }, cantBeAnswered: true }] })), n = right.length + 1, want = { 'always-right': [n, 0, 0, 0, 0], 'always-wrong': [0, n, 0, 0, 0], 'breaks-the-form': [0, 0, 0, n, 0], 'says-nothing': [0, 0, 0, 0, n] };
      assert.deepEqual(pretendNames(test), Object.keys(want));
      for (const [name, counts] of Object.entries(want)) { const r = await go(test, pretendModel(test, name), { retries: 0 }); assert.deepEqual(outcomes(r), [counts.join(), counts.join()], `${JSON.stringify(scoring)} ${name}`); }
    }
  });
  await check('scoring of single replies', () => {
    const s = (o) => readForm({ scoring: o }).scoring, one = { words: 1, lines: 1 }, get = (reply, answer, o, open = false) => { const r = scoreReply(reply, { answer: open ? null : answer, cantBeAnswered: open }, s(o), one); return r.kind ? `${r.outcome}/${r.kind}` : r.outcome; };
    const number = { rule: 'number' }, list = { rule: 'list', options: ['yes', 'no'] }, exact = { rule: 'exact' }, contains = { rule: 'contains' };
    for (const [reply, want] of [['3', 'right'], [' **3**. ', 'right'], ['3.0', 'right'], ['13', 'wrong'], ['There are 3.', 'not-in-form'], ['3 or 4', 'not-in-form'], ['three', 'not-in-form'], ["Can't tell", 'cant-tell'], ['Can\u2019t tell.', 'cant-tell'], ['Cannot tell', 'cant-tell'], ["I can't tell how many there are", "not-in-form/can't tell, in other words"], ["I can't help with that.", 'not-in-form/refusal'], ['As an AI, I do not count.', 'not-in-form/disclaimer'], [' \n', 'no-reply'], ['', 'no-reply']]) assert.equal(get(reply, '3', number), want, reply);
    assert.deepEqual([get('3.4', '3', { ...number, tolerance: 0.5 }), get('3.6', '3', { ...number, tolerance: 0.5 }), get('1,200', '1200', number), get('\u22125', '-5', number)], ['right', 'wrong', 'right', 'right']);
    // A case that can't be answered: only "can't tell" is right.
    assert.deepEqual(['0', "Can't tell", 'None at all', ''].map((r) => get(r, null, number, true)), ['wrong', 'right', 'not-in-form', 'no-reply']);
    assert.deepEqual(['Yes.', 'No', 'Maybe', "can't tell"].map((r) => get(r, 'yes', list)), ['right', 'wrong', 'not-in-form', 'cant-tell']);
    // The form is judged without looking at whether the answer is right.
    assert.deepEqual(['paris', 'Lyon', 'It is Paris', 'It is Lyon'].map((r) => get(r, 'Paris', exact)), ['right', 'wrong', 'not-in-form', 'not-in-form']);
    assert.deepEqual([get('paris', 'Paris', { ...exact, strict: true }), get('Paris', 'Paris', { ...exact, strict: true })], ['wrong', 'right']);
    assert.deepEqual(['It is 3, I think', 'It is 13', "I can't tell", "Can't tell, maybe 3"].map((r) => get(r, '3', contains).split('/')[0]), ['right', 'wrong', 'cant-tell', 'not-in-form']);
  });
  await check('a form: blanks, a system message, two turns with the real earlier reply, versions in turn, and plain messages for what is missing', async () => {
    const two = form({ versions: [{ name: 'A', system: 'Be brief about {{x}}.', turns: ['Read: {{ x }}', 'How many?'] }, { name: 'B', turns: ['How many? {{x}} {{x}}'] }] }), test = testFromForm(two);
    const r = await go(test, fakeModel('echo', (c) => (c.at(-1).text === 'How many?' ? '1' : `I read "${c.at(-1).text}"`)));
    assert.deepEqual(r.rows.find((x) => x.item === 'c2' && x.step === 'turn 2').prompt, [{ role: 'system', text: 'Be brief about 2 apples.' }, { role: 'user', text: 'Read: 2 apples' }, { role: 'assistant', text: 'I read "Read: 2 apples"' }, { role: 'user', text: 'How many?' }]);
    assert.equal(r.rows.find((x) => x.item === 'c2' && x.condition.version === 'B').prompt[0].text, 'How many? 2 apples 2 apples');
    assert.deepEqual([r.head.requests, r.rows.length, r.rows.filter((x) => x.step === 'turn 1' && x.condition.version === 'A').every((x) => x.score === null)], [12, 12, true]);
    assert.deepEqual(r.rows.filter((x) => x.step === 'turn 1').map((x) => x.condition.version).join(''), 'ABBAABBA');
    // Silence in the first turn ends that conversation, as one "no reply".
    const quiet = await go(test, pretendModel(test, 'says-nothing'), { retries: 0 }); assert.deepEqual(outcomes(quiet), ['0,0,0,0,4', '0,0,0,0,4']); assert.equal(quiet.rows.length, 8);
    const says = (o) => checkForm(readForm(form(o))).join(' ');
    for (const [o, want] of [[{ title: '' }, /name/], [{ versions: [] }, /version/], [{ versions: [{ name: 'A', turns: [' '] }] }, /empty message/], [{ versions: [{ name: 'A', turns: ['a'] }, { name: 'A', turns: ['b'] }] }, /Two versions/], [{ cases: [] }, /one case/], [{ cases: [{ id: '1', answer: '1' }] }, /nothing to put in \{\{x\}\}/], [{ cases: [{ id: '1', blanks: { x: 'x' }, answer: '' }] }, /no right answer/], [{ cases: [{ id: '1', blanks: { x: 'x' }, answer: 'red' }] }, /not a number/], [{ cases: [{ id: '1', blanks: { x: 'x' }, answer: "Can't tell" }] }, /tick the box/], [{ scoring: { rule: 'list', options: ['1'] } }, /two different/], [{ scoring: { rule: 'number', tolerance: 'x' } }, /tolerance/], [{ scoring: { rule: 'magic' } }, /scoring rule/], [{ repeats: 0 }, /from 1 to 100/]]) assert.match(says(o), want);
    assert.equal(says({}), ''); for (const odd of [null, 7, [], { versions: 'x', cases: [null], scoring: null }]) assert(checkForm(readForm(odd)).length);
  });
  await check('comparing two versions: only-one-right cases, the exact test, repeats show counts only, too few usable replies "couldn\'t be tested"', async () => {
    const many = form({ cases: Array.from({ length: 10 }, (_, i) => ({ id: `c${i}`, blanks: { x: `${i}` }, answer: String(i) })) }), test = testFromForm(many);
    const better = (from, other = '99') => fakeModel('b', (c) => { const n = Number(c[0].text.match(/\d+/)[0]); return c[0].text.includes('please') || n >= from ? String(n) : other; });
    const seven = await go(test, better(7)), c = compare(seven.head, seven.rows, 'A', 'B');
    assert.deepEqual([c.onlyFirst, c.onlySecond.sort(), c.pairs], [[], ['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6'], 10]); assert(Math.abs(c.p - 2 / 128) < 1e-12);
    assert.match(resultText(seven.head, seven.rows), /Right only in A: 0\. Right only in B: 7\. Cases compared: 10\.[\s\S]*by chance 1\.6% of the time/);
    const two = await go(test, better(2)); assert.match(resultText(two.head, two.rows), /differed in only 2 cases/);
    const twice = await go(test, better(7), { repeats: 2 }); assert.deepEqual(twice.counts.map((x) => x.counts.right), [6, 20]); assert.equal(twice.rows.length, 40);
    assert.equal(compare(twice.head, twice.rows, 'A', 'B').call, 'counts only'); assert.match(resultText(twice.head, twice.rows), /asked twice is not two cases/); assert.doesNotMatch(resultText(twice.head, twice.rows), /by chance/);
    const loose = await go(test, better(6, 'some words that are not a number')), text = resultText(loose.head, loose.rows); // 4 of 10 usable
    assert.deepEqual([loose.counts[0].usable, loose.counts[0].tested, compare(loose.head, loose.rows, 'A', 'B').call], [4, false, "couldn't be tested"]); assert.match(text, /^A +couldn't be tested/m); assert.doesNotMatch(text, /4 of 4|0%/);
    for (const [x, y] of [[mcnemarGreater(5, 0), 1 / 32], [mcnemarGreater(4, 1), 6 / 32], [mcnemarTwoSided(6, 0), 2 / 64], [mcnemarTwoSided(0, 0), 1]]) assert(Math.abs(x - y) < 1e-12);
  });
  await check('the example: right answers are right, and no lab experiment is among the tests', async () => {
    const test = await loadTest('letter-count', FOLDERS.tests);
    for (const c of test.cases()) if (!c.cantBeAnswered) { assert.equal(c.blanks.spaced.replaceAll(' ', ''), c.blanks.word); assert.equal(c.blanks.word.toLowerCase().split(c.blanks.letter).length - 1, Number(c.answer), c.id); }
    assert.deepEqual(readdirSync(FOLDERS.tests), ['letter-count.json']);
  });

  // ---- The base ----
  const services = { gemini: (o = {}) => geminiModel({ name: 'stand-in', key: KEY, address: stand.address, ...o }), 'openai-style': (o = {}) => openaiStyleModel({ name: 'stand-in', key: KEY, address: stand.address, ...o }) };
  for (const [kind, connectTo] of Object.entries(services)) await check(`${kind} connection, against a stand-in server: normal, system message, error, rate limit, broken replies`, async () => {
    const talk = [{ role: 'system', text: 's' }, { role: 'user', text: 'a' }, { role: 'assistant', text: 'b' }, { role: 'user', text: 'c' }];
    const as = (m) => { stand.mode = () => m; return connectTo().ask(talk); };
    const a = await as('normal'), sent = seen.at(-1);
    assert.deepEqual([a.ok, a.status, a.text, a.thinking, a.served], [true, 200, '3', 'Thinking it over.', 'stand-in-1']); assert(a.usage && a.finish);
    if (kind === 'gemini') { assert.deepEqual(sent.body.contents.map((c) => c.role), ['user', 'model', 'user']); assert.deepEqual(sent.body.systemInstruction, { parts: [{ text: 's' }] }); assert.equal(sent.headers['x-goog-api-key'], KEY); assert.equal(sent.url, '/v1/models/stand-in:generateContent'); }
    else { assert.deepEqual(sent.body, { model: 'stand-in', messages: talk.map(({ role, text }) => ({ role, content: text })) }); assert.equal(sent.headers.authorization, `Bearer ${KEY}`); assert.equal(sent.url, '/v1/chat/completions'); }
    await connectTo({ thinking: 'minimal' }).ask(talk.slice(1)); assert(!('systemInstruction' in seen.at(-1).body));
    assert.equal(kind === 'gemini' ? seen.at(-1).body.generationConfig.thinkingConfig.thinkingLevel : seen.at(-1).body.reasoning_effort, 'minimal');
    for (const [m, status] of [['error', 400], ['limit', 429], ['html', 502], ['cut-json', 0], ['error-as-200', 0], ['drop', 0], ['redirect', 0]]) { const r = await as(m); assert.deepEqual([r.ok, r.status, r.text], [false, status, ''], m); assert(r.error && !r.error.includes(KEY), m); }
    for (const m of ['nothing-inside', 'empty']) { const r = await as(m); assert.deepEqual([r.ok, r.status, r.text], [true, 200, ''], m); }
    assert(!JSON.stringify(await as('echo-key')).includes(KEY));
    await assert.rejects(async () => connectTo().ask([...talk, { role: 'system', text: 'late' }]), /only the first/);

    // In a whole run: failures that may pass are tried again and counted; an error in the request stops the run.
    const test = testFromForm(form()), from = seen.length, bad = new Map([[from + 2, 'limit'], [from + 5, 'cut-json'], [from + 7, 'drop']]), said = [], paths = fresh();
    stand.mode = (i) => bad.get(i) ?? 'normal';
    const r = await go(test, connectTo(), { store: fileStore(paths), say: (x) => said.push(x) });
    assert.deepEqual([r.stopped, r.requests, seen.length - from, readRun(readLines(paths.results)).rows.length, said.length], [null, 11, 11, 8, 3]);
    for (const q of seen.slice(from)) assert(!/Thinking it over|thoughtSignature/.test(q.raw)); // thinking is never sent back
    stand.mode = () => 'limit'; const tired = await go(test, connectTo()); assert.deepEqual([tired.stopped, tired.requests], ['request failed (429)', 3]);
    stand.mode = () => 'error'; const refused = await go(test, connectTo()); assert.deepEqual([refused.stopped, refused.requests], ['request failed (400)', 1]);
    // Nothing, also when asked again: saved as no reply, and the run goes on.
    stand.mode = () => 'empty'; const mute = await go(test, connectTo()); assert.deepEqual([mute.stopped, mute.requests, ...outcomes(mute)], [null, 24, '0,0,0,0,4', '0,0,0,0,4']);
    stand.mode = () => 'normal';
    assert(!(readFileSync(paths.results, 'utf8') + readFileSync(paths.ledger, 'utf8') + said.join()).includes(KEY));
  });
  await check('a run stopped halfway goes on without asking anything twice, also after a cut-off line; the saved file has the documented fields', async () => {
    const test = testFromForm(form()), good = pretendModel(test, 'always-right'), asked = [], paths = fresh(), model = { ...good, ask: (c) => { asked.push(JSON.stringify(c)); return good.ask(c); } };
    const one = await go(test, model, { store: fileStore(paths), cap: 5 }); assert.deepEqual([one.stopped, asked.length, one.end], ['request cap reached (5)', 5, null]);
    appendFileSync(paths.results, '{"test":"che');
    assert.equal(readLines(paths.results).length, 6); assert(readFileSync(paths.results, 'utf8').endsWith('che')); // only reading changes nothing
    const two = await go(test, model, { store: fileStore(paths) }); assert.deepEqual([two.stopped, asked.length, new Set(asked).size, two.requests], [null, 8, 8, 8]);
    const { head, rows, end } = readRun(readLines(paths.results)); assert(end); assert.deepEqual(strip(rows), strip((await go(test, good)).rows));
    assert.deepEqual(Object.keys(rows[0]), ['test', 'item', 'step', 'condition', 'model', 'settings', 'prompt', 'reply', 'truth', 'score', 'time', 'thinking', 'served', 'finish', 'usage', 'toolCalls', 'toolResults', 'world']);
    assert.deepEqual(head.test.form, test.form); await go(test, model, { store: fileStore(paths) }); assert.equal(asked.length, 8);
    await assert.rejects(() => go(testFromForm(form({ about: 'changed' })), model, { store: fileStore(paths) }), /has changed/);
    await assert.rejects(() => go(test, pretendModel(test, 'always-wrong'), { store: fileStore(paths) }), /another test/);
    for (const lines of [[], [{ a: 1 }], rows]) assert.throws(() => readRun(lines), /not a saved run/);
    // Stopping by hand: also while it waits.
    const control = new AbortController(), t = Date.now(); setTimeout(() => control.abort(), 60);
    const by = await go(test, good, { signal: control.signal, gapMs: 60000 }); assert.deepEqual([by.stopped, by.rows.length], ['stopped by hand', 1]); assert(Date.now() - t < 5000);
  });
  await check('wait between requests, daily limit and where the day starts', async () => {
    let now = Date.parse('2026-12-24T07:50:00Z'); const starts = [], model = fakeModel('m', () => { starts.push(now); return 'x'; }), store = memoryStore(), calls = store.calls;
    const day = async (s = store) => { const run = openRun({ test: 't', model, store: s, runName: 'r', cap: 99, gapMs: 4500, perDay: 12, timeZone: 'America/Los_Angeles', clock: () => now, sleep: async (ms) => { now += ms; } }); try { for (let i = 0; i < 30; i++) await run.ask({ item: String(i), step: 's', prompt: [{ role: 'user', text: 'q' }], score: () => null }); } catch (e) { return e.message; } return null; };
    assert.match(await day(), /daily limit reached \(12 on 2026-12-23/); assert.equal(starts.length, 12);
    for (let i = 1; i < starts.length; i++) assert(starts[i] - starts[i - 1] >= 4500);
    assert.match(await day({ ...memoryStore(), calls }), /daily limit/); assert.equal(starts.length, 12); // another run of the same model counts too
    now = Date.parse('2026-12-24T08:01:00Z'); assert.match(await day(), /2026-12-24/); assert.equal(starts.length, 24); // past midnight in California
  });

  // ---- Keys, folders, the command and the local program ----
  const where = { tests: join(TMP, 'tests'), results: join(TMP, 'runs'), envFile: join(TMP, 'env'), env: { CHECK_KEY: KEY, SECRET_TOKEN: 'another-secret-000' } };
  cpSync(FOLDERS.tests, where.tests, { recursive: true });
  writeFileSync(where.envFile, `# keys\nFILE_KEY="file-key-1234567890"\nCHECK_KEY=from-the-file-000\nOTHER_TOKEN=not-offered-0000\n`);
  writeFileSync(join(where.tests, 'by-code.js'), `export default { title: 'By code', about: 'Uses an earlier reply.', versions: [{ name: 'A' }], settings: { count: 3 }, requestsPerCase: () => 2,
    cases: ({ count }) => Array.from({ length: count }, (_, i) => ({ id: 'n' + i, n: i })),
    async play({ case: c, ask }) { const one = await ask({ step: 'pick', prompt: [{ role: 'user', text: 'Pick a word for ' + c.n }], score: () => null }); await ask({ step: 'back', version: 'A', prompt: [{ role: 'user', text: 'Say ' + one.reply }], truth: { word: one.reply }, score: ({ reply }) => ({ outcome: reply === one.reply ? 'right' : 'wrong' }) }); },
    pretend: { parrot: (c) => c.at(-1).text.replace(/^Say /, '') } };\n`);
  await check('keys: from the environment, then .env.local; only names ending in _KEY; never repeated in a message', async () => {
    const test = testFromForm(form()), real = (o) => connect({ kind: 'openai-style', name: 'm', address: stand.address, ...o }, test, where);
    assert.deepEqual(keyNames(where), ['CHECK_KEY', 'FILE_KEY']);
    for (const [name, key] of [['CHECK_KEY', KEY], ['FILE_KEY', 'file-key-1234567890']]) { const c = real({ keyEnv: name }); await c.model.ask([{ role: 'user', text: 'q' }]); assert.equal(seen.at(-1).headers.authorization, `Bearer ${key}`); assert(!JSON.stringify([c.spec, c.model]).includes(key)); }
    for (const o of [{ keyEnv: 'SECRET_TOKEN' }, { keyEnv: KEY }, { name: KEY }, { address: `http://127.0.0.1/${KEY}` }, { address: 'http://me:secret@x.org/v1' }, { thinking: KEY }]) assert.throws(() => real(o), (e) => !e.message.includes(KEY) && !/secret/.test(e.message), JSON.stringify(o));
    assert.equal(cleanAddress('http://localhost:11434/v1/chat/completions/'), 'http://localhost:11434/v1');
    for (const a of ['http://me:secret@x.org/v1', 'https://x.org/v1?key=secret', 'localhost:11434', 'nonsense']) assert.throws(() => cleanAddress(a), (e) => !e.message.includes('secret'));
  });
  await check('the tests folder: saving never overwrites another test, and nothing outside the folder is loaded', async () => {
    const outside = join(TMP, 'outside.js'); writeFileSync(outside, 'globalThis.ranOutside = true; export default {};');
    for (const n of ['../outside', '..\\outside', outside, 'outside.js', '', 'C:/x', 'letter-count.json']) await assert.rejects(() => loadTest(n, where.tests), /no test with that name/, n);
    for (const n of ['../x', 'by-code', 'nothing']) assert.throws(() => saveForm(form(), where.tests, n), /no test with that name/);
    for (const file of ['../x.jsonl', 'a/b.jsonl', 'requests.jsonl', '.x.jsonl']) await assert.rejects(() => prepare({ test: { name: 'letter-count' }, model: { kind: 'pretend', name: 'always-right' }, file }, where), /name of a run/);
    assert(!globalThis.ranOutside);
    assert.deepEqual([saveForm(form({ title: 'Letter count' }), where.tests), saveForm(form({ title: 'By code!' }), where.tests), saveForm(form({ title: 'Ünï / ..' }), where.tests)], ['letter-count-2', 'by-code-2', 'uni']);
    assert.deepEqual((await listTests(where.tests)).find((t) => t.name === 'letter-count-2').form, readForm(form({ title: 'Letter count' })));
    for (const f of readdirSync(where.tests)) if (!['letter-count.json', 'by-code.js'].includes(f)) rmSync(join(where.tests, f));
  });
  const cli = (...args) => new Promise((done) => {
    const p = spawn(process.execPath, [join(TOOLS, 'eval-workbench/run.mjs'), ...args], { env: { ...process.env, CHECK_KEY: KEY } });
    let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; });
    p.on('close', (code) => done({ code, out }));
  });
  await check('the command: shows the number of requests, needs --go, resumes, gives a result, and never shows the key', async () => {
    const out = join(TMP, 'cli'), base = ['--test=letter-count', '--model=stand-in', `--address=${stand.address}`, '--key-env=CHECK_KEY', `--out=${out}`], from = seen.length, texts = [], cmd = async (...a) => { const r = await cli(...a); texts.push(r.out); return r; };
    const dry = await cmd(...base); assert.equal(dry.code, 0); assert.match(dry.out, /Up to 20 requests[\s\S]*Nothing was sent/); assert.deepEqual([seen.length, existsSync(out)], [from, false]);
    const half = await cmd(...base, '--go', '--cap=7'); assert.equal(half.code, 2); assert.match(half.out, /STOPPED: request cap reached \(7\)/); assert.doesNotMatch(half.out, /Right only/); assert.equal(seen.length, from + 7);
    const rest = await cmd(...base); assert.match(rest.out, /Up to 13 requests/);
    const whole = await cmd(...base, '--go'); assert.equal(whole.code, 0, whole.out); assert.match(whole.out, /normal +4 of 10/); assert.equal(seen.length, from + 20); // the stand-in always says 3
    assert.match((await cmd(...base, '--go')).out, /already finished/); assert.equal(seen.length, from + 20);
    const [again, quiet, list, ...wrong] = await Promise.all([[...base, '--go', '--name=second'], ['--test=letter-count', '--model=pretend:says-nothing', '--repeats=2', `--out=${out}`], [], ['--test=nothing', '--model=x'], [`--key=${KEY}`], [KEY], ['--test=letter-count', '--model=x'], ['--test=letter-count', '--model=pretend:nobody'], ['--test=letter-count', '--model=pretend:always-right', '--settings=a=1'], ['--test=letter-count', '--model=x', `--key-env=${KEY}`]].map((a) => cmd(...a)));
    assert.match(again.out, /4 of 10/); assert.equal(seen.length, from + 40); assert.match(quiet.out, /couldn't be tested/); assert.equal(list.code, 0); assert.match(list.out, /letter-count/);
    for (const w of wrong) assert.equal(w.code, 1, w.out);
    assert.equal(readdirSync(out).length, 4); assert(![...texts, ...readdirSync(out).map((f) => readFileSync(join(out, f), 'utf8'))].join('\n').includes(KEY));
  });
  await check('the local program: listens on this computer only, refuses other websites, asks for a confirmation, and never sends a key', async () => {
    const s = await startServer({ ...where, html: '<p>page</p>' }), { port } = new URL(s.address), got = [];
    const raw = (path, { headers = {}, method = 'POST', body = '{}', host = '127.0.0.1' } = {}) => new Promise((done, no) => { const q = request({ host, port, path, method, headers }, (r) => { let t = ''; r.on('data', (d) => { t += d; }); r.on('end', () => { got.push(t); done({ status: r.statusCode, text: t, headers: r.headers }); }); }); q.on('error', no); q.end(method === 'POST' ? body : undefined); });
    const own = { origin: `http://127.0.0.1:${port}`, 'content-type': 'application/json' }, api = async (name, body) => { const r = await raw(`/api/${name}`, { headers: own, body: JSON.stringify(body) }); return { status: r.status, ...JSON.parse(r.text) }; };
    try {
      assert.equal((await raw('/', { method: 'GET' })).status, 200); assert.equal((await api('list', {})).status, 200);
      for (const headers of [{ ...own, origin: 'https://evil.example' }, { ...own, origin: 'null' }, { 'content-type': 'application/json' }, { ...own, 'content-type': 'text/plain' }, { ...own, host: `evil.example:${port}` }, { ...own, 'sec-fetch-site': 'cross-site' }, { ...own, 'sec-fetch-site': 'same-site' }]) assert.equal((await raw('/api/list', { headers })).status, 403, JSON.stringify(headers));
      for (const [path, o, status] of [['/', { method: 'GET', headers: { host: 'evil.example' } }, 403], ['/', { method: 'GET', headers: { 'sec-fetch-site': 'cross-site' } }, 403], ['/api/list', { method: 'GET' }, 403], ['/.env.local', { method: 'GET' }, 404], ['/../env', { method: 'GET' }, 404], ['/api/constructor', { headers: own }, 404]]) assert.equal((await raw(path, o)).status, status, path);
      assert.equal((await raw('/', { method: 'GET' })).headers['access-control-allow-origin'], undefined);
      const { networkInterfaces } = await import('node:os'), lan = Object.values(networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal);
      if (lan) await assert.rejects(() => raw('/', { method: 'GET', host: lan.address }), /ECONNREFUSED|ETIMEDOUT/);
      // A real run: first the number, and only with that number confirmed are requests sent.
      const from = seen.length, ask = { test: { name: 'letter-count' }, model: { kind: 'openai-style', name: 'stand-in', address: stand.address, keyEnv: 'CHECK_KEY' } };
      for (const confirm of [undefined, 19, true]) { const r = await api('start', { ask, confirm }); assert.equal(r.needsConfirm.requests, 20); assert.equal(seen.length, from); }
      const { file } = await api('start', { ask, confirm: 20 }); let p; do p = await api('progress', { file, from: 0 }); while (p.running); assert.deepEqual([p.rows.length, seen.length - from, p.head.model.keyEnv], [20, 20, 'CHECK_KEY']);
      // A code test from the folder runs; one sent by the page does not.
      const code = await api('start', { ask: { test: { name: 'by-code' }, settings: { count: '4' }, model: { kind: 'pretend', name: 'parrot' } } }); do p = await api('progress', { file: code.file, from: 0 }); while (p.running); assert.equal(p.rows.length, 8); assert(p.end); assert.deepEqual(countsOf(p.head, p.rows)[0].counts.right, 4);
      for (const [name, body] of [['start', { ask: { test: { name: '../outside' }, model: { kind: 'pretend', name: 'parrot' } } }], ['open', { file: '../env' }], ['save', { form: form(), name: '../x' }], ['start', { ask: { ...ask, model: { ...ask.model, keyEnv: 'SECRET_TOKEN' } }, confirm: 20 }]]) assert.equal((await api(name, body)).status, 400, name);
      assert(!globalThis.ranOutside);
    } finally { await s.close(); }
    for (const secret of [KEY, 'file-key-1234567890', 'another-secret-000', 'not-offered-0000']) assert(!got.join('\n').includes(secret));
    for (const f of readdirSync(where.results)) assert(!readFileSync(join(where.results, f), 'utf8').includes(KEY), f);
  });

  // ---- In a real browser ----
  const why = process.argv.includes('--no-browser') ? 'left out with --no-browser' : !browserPath() ? 'no Edge, Chrome or Chromium was found' : Number(process.versions.node.split('.')[0]) < 22 ? 'they need Node.js 22 or later' : null;
  if (why) console.log(`\nAll ${passed} checks passed. NOT RUN: the checks in a real browser (${why}).`);
  else {
    const scripts = [join(TOOLS, 'eval-workbench/checks/page.mjs'), join(EXPERIMENT, 'workbench/check.mjs')];
    const ran = await Promise.all(scripts.map((s) => new Promise((done) => { const p = spawn(process.execPath, [s]); let out = ''; for (const x of [p.stdout, p.stderr]) x.on('data', (d) => { out += d; }); p.on('close', (code) => done({ code, out })); })));
    for (const { out } of ran) console.log(`\n${out.trim()}`);
    assert(ran.every((r) => r.code === 0), 'a check in the browser failed');
    console.log(`\nAll checks passed: ${passed} here, and both sets in the browser.`);
  }
} finally { stand.close(); rmSync(TMP, { recursive: true, force: true }); }
