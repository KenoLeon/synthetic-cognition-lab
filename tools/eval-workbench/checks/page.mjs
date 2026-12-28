// Checks the page in a real browser, as served on this computer and as the website version. No real model is asked.
//   node tools/eval-workbench/checks/page.mjs     needs Node.js 22 or later, and Edge, Chrome or Chromium
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readLines } from '../../base/files.js';
import { fakeModel } from '../../base/models.js';
import { memoryStore } from '../../base/runner.js';
import { FOLDERS, loadTest } from '../lib/connect.js';
import { headOf, readRun, runTest } from '../lib/run-test.js';
import { startServer } from '../lib/server.js';
import { ROOT, pageHtml } from '../page/build.js';
import { openBrowser, sleep } from './browser.mjs';
import { KEY, standIn } from './stand-in.mjs';

const TMP = mkdtempSync(join(tmpdir(), 'workbench-check-'));
let passed = 0;
const check = async (name, fn) => { await fn(); passed++; console.log(`ok  ${name}`); };
const where = { tests: join(TMP, 'tests'), results: join(TMP, 'runs'), envFile: join(TMP, 'none'), env: { CHECK_KEY: KEY } };
cpSync(FOLDERS.tests, where.tests, { recursive: true });
writeFileSync(join(where.tests, 'by-code.js'), "export default { title: 'By code', about: 'A code test.', versions: [{ name: 'A' }], settings: { count: 3 }, requestsPerCase: () => 1, cases: ({ count }) => Array.from({ length: count }, (_, i) => ({ id: `n${i}` })), play: ({ case: c, ask }) => ask({ step: 'q', version: 'A', prompt: [{ role: 'user', text: c.id }], truth: { word: c.id }, score: ({ reply }) => ({ outcome: reply === c.id ? 'right' : 'wrong', extra: 'kept' }) }), pretend: { parrot: (c) => c.at(-1).text } };\n");

const site = join(TMP, 'website.html'); writeFileSync(site, pageHtml('website'));
const stand = await standIn(), local = await startServer({ ...where, html: pageHtml('local') }), b = await openBrowser(TMP), { js, until } = b;
const text = (id) => js(`document.getElementById('${id}').textContent`);
const click = (id) => js(`(() => { const e = document.getElementById('${id}'); if (e.disabled || !e.checkVisibility()) throw new Error('${id} cannot be clicked'); e.click(); })()`);
// Types into a field as a person would: a real key event for every change, so that the page's own handlers run.
const type = async (selector, value) => { await js(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e?.checkVisibility()) throw new Error('not there: ' + ${JSON.stringify(selector)}); e.focus(); e.select(); })()`); await b.type(value); };
const choose = (id, value) => js(`(() => { const e = document.getElementById('${id}'); e.value = ${JSON.stringify(value)}; if (e.value !== ${JSON.stringify(value)}) throw new Error('no such choice: ' + ${JSON.stringify(value)}); e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); })()`);
const ends = (how = 'Finished') => until(`document.getElementById('run-state').textContent.includes('${how}')`, `the run ends with ${how}`);
const scores = () => js("[...document.querySelectorAll('#scores tbody tr')].map((r) => [...r.cells].map((c) => c.textContent).join(' | '))");
const talk = () => js("[...document.querySelectorAll('#talk .turn')].map((t) => t.className.replace('turn ', '') + ': ' + t.querySelector('.words').textContent)");
const at = () => js('document.activeElement.id || document.activeElement.textContent.slice(0, 40)');
const setUp = async () => { await click('open-setup'); await until("document.getElementById('setup').open"); };
const runFile = (f) => readRun(readLines(join(where.results, f)));

// The same steps in both versions: a new two-turn test from nothing.
async function makeTwoTurnTest() {
  await setUp(); await click('new-test');
  await type('#title', 'Remember a color');
  await type('#versions label:nth-of-type(3) textarea', 'My favorite color is {{color}}. Reply: OK');
  await js("[...document.querySelectorAll('#versions button')].find((x) => x.textContent === 'Add a message').click()");
  await type('#versions label:nth-of-type(4) textarea', 'What is my favorite color? Reply with one word.');
  await choose('rule', 'exact');
  await type('#cases tbody tr:nth-child(1) td:nth-child(2) input', 'green'); await type('#cases tbody tr:nth-child(1) td:nth-child(3) input', 'green');
  for (const [i, c] of ['purple', 'orange', 'brown'].entries()) { await click('add-case'); await type(`#cases tbody tr:nth-child(${i + 2}) td:nth-child(2) input`, c); await type(`#cases tbody tr:nth-child(${i + 2}) td:nth-child(3) input`, c); }
  await click('save'); await until("document.getElementById('saved').textContent === 'Saved'");
}
async function runStopGoOn() {
  await choose('pretend', 'always-right'); await type('#wait', '0.25'); await click('run');
  await until("/^[2-6] of 8/.test(document.getElementById('run-state').textContent)", 'some replies come in'); await click('stop');
  await ends('Stopped: stopped by hand'); const had = await js("Number(document.getElementById('run-state').textContent.split(' ')[0])"); assert(had >= 2 && had < 8, String(had));
  assert.match(await text('scores'), /Not finished/); await click('go-on'); await ends();
}
const TALK = ['user: My favorite color is orange. Reply: OK', 'assistant: All right.', 'user: What is my favorite color? Reply with one word.', 'reply: orange'];
const readOne = async () => { await js("[...document.querySelectorAll('#list button')].find((x) => x.textContent.startsWith('3')).click()"); assert.deepEqual(await talk(), TALK); assert.match(await js("document.querySelector('.verdict').textContent"), /ScoreRightRight answerorange/); };

try {
  await b.size(1300);
  await check('on this computer: a new two-turn test from nothing, saved, run, stopped, continued, reopened, and one conversation read', async () => {
    await b.open(local.address); await until("!document.getElementById('empty').hidden && document.getElementById('test-pick').options.length === 2");
    await makeTwoTurnTest();
    const saved = JSON.parse(readFileSync(join(where.tests, 'remember-a-color.json'), 'utf8')); assert.deepEqual([saved.versions[0].turns.length, saved.cases.map((c) => c.answer)], [2, ['green', 'purple', 'orange', 'brown']]);
    await runStopGoOn();
    const [file] = readdirSync(where.results).filter((f) => f !== 'requests.jsonl'), { rows, end } = runFile(file); assert(end); assert.equal(rows.length, 8);
    assert.equal(new Set(rows.map((r) => r.item + r.step)).size, 8); assert.equal(readLines(join(where.results, 'requests.jsonl')).length, 8); // nothing asked twice
    assert.equal((await scores())[0], 'Right | 4 of 4');
    await b.open(local.address); await until(`[...document.getElementById('run-pick').options].some((o) => o.value === ${JSON.stringify(file)})`); await choose('run-pick', file); await ends(); await readOne();
    await setUp(); await choose('test-pick', 'remember-a-color'); await until("document.getElementById('title').value === 'Remember a color'"); // the test too
    assert.deepEqual(await js("[...document.querySelectorAll('#versions textarea')].map((t) => t.value)"), ['', ...saved.versions[0].turns]);
    assert.equal(await js("document.querySelector('#cases tbody tr:nth-child(3) td:nth-child(2) input').value"), 'orange');
    await click('close-setup');
  });

  await check('a test that is not ready says what is missing, and does not run', async () => {
    await setUp(); await click('new-test'); await click('run'); await until("document.getElementById('problems').textContent");
    const said = await text('problems'); for (const w of [/Give the test a name/, /empty message/, /no right answer/]) assert.match(said, w);
    const before = readdirSync(where.results).length; await sleep(200); assert.equal(readdirSync(where.results).length, before); await click('close-setup');
  });

  await check('the four pretend models on the example, the filters, and the comparison', async () => {
    for (const [name, want] of [['always-right', ['10 of 10', '0', '0', '0', '0']], ['always-wrong', ['0 of 10', '10', '0', '0', '0']], ['breaks-the-form', ["couldn't be tested", '0', '0', '10', '0']], ['says-nothing', ["couldn't be tested", '0', '0', '0', '10']]]) {
      await setUp(); await choose('test-pick', 'letter-count'); await until("document.getElementById('title').value === 'Letter count'"); await choose('pretend', name); await type('#wait', '0'); await click('run');
      await until(`!document.getElementById('setup').open && document.getElementById('run-title').textContent.includes('${name}')`); await ends();
      assert.deepEqual((await scores()).map((r) => r.split(' | ').slice(1)), want.map((x) => [x, x]), name);
      if (name === 'breaks-the-form') assert.match(await text('comparison'), /couldn't be tested/);
    }
    const count = () => js("document.querySelectorAll('#list button').length");
    assert.equal(await count(), 20); await choose('by-version', 'normal'); assert.equal(await count(), 10); await choose('by-case', 'banana'); assert.equal(await count(), 1); await choose('by-score', 'right'); assert.equal(await count(), 0); assert.match(await text('talk'), /No reply here/);
    for (const f of ['by-version', 'by-case', 'by-score']) await choose(f, '');
  });

  await check('a real run: shows the number, sends nothing when cancelled, and the key is never in the page, its messages or a file', async () => {
    stand.reply = (body) => (body.messages.at(-1).content.includes('s t r a w') || body.messages.at(-1).content.includes('banana') ? '3' : '7');
    await setUp(); await choose('kind', 'openai-style'); await type('#model', 'stand-in'); await type('#address', stand.address); await choose('key', 'CHECK_KEY'); await type('#wait', '0');
    await click('run'); await until("document.getElementById('confirm').open"); assert.match(await text('confirm-text'), /up to 20 requests to stand-in at 127\.0\.0\.1:\d+, and stops at 27/); assert.equal(await at(), 'no'); await click('no'); await sleep(150); assert.equal(stand.seen.length, 0);
    await click('run'); await until("document.getElementById('confirm').open"); await click('yes'); await until("document.getElementById('run-title').textContent.includes('stand-in')"); await ends(); assert.equal(stand.seen.length, 20); assert.equal(stand.seen[0].headers.authorization, `Bearer ${KEY}`);
    // normal: banana. spaced out: strawberry. So one case each way, and the button opens the other version's reply.
    assert.match(await text('comparison'), /Right only in normal: 1\. Right only in spaced out: 1\./); await js("document.querySelector('.jump button').click()"); assert.match(await text('h-talk'), /banana, spaced out/); assert.match(await js("document.querySelector('.turn.reply').textContent"), /7/);
    assert(!(await js('document.documentElement.outerHTML')).includes(KEY)); assert(!b.bodies.join().includes(KEY));
    for (const d of [where.results, where.tests]) for (const f of readdirSync(d)) assert(!readFileSync(join(d, f), 'utf8').includes(KEY), f);
    assert(b.requests.every((u) => u.startsWith(local.address) || u.startsWith('data:')));
  });

  await check('a code test from the tests folder: its settings, its own pretend model, and the rest of its score', async () => {
    await setUp(); await choose('kind', 'pretend'); await choose('test-pick', 'by-code'); await until("!document.getElementById('code-test').hidden && document.getElementById('editor').hidden");
    await type('[data-setting=count]', '5'); assert.equal(await js("document.getElementById('pretend').value"), 'parrot'); await click('run'); await until("document.getElementById('run-title').textContent.includes('By code')"); await ends();
    assert.equal((await scores())[0], 'Right | 5 of 5'); assert.match(await text('talk'), /"extra": "kept"/); assert.equal(await js("document.getElementById('compare').hidden"), true);
  });

  await check('words from a test or a model are shown as text, never run as part of the page', async () => {
    stand.reply = () => '<img src=x onerror="window.ran = 1"><script>window.ran = 1</script>';
    await setUp(); await choose('test-pick', 'letter-count'); await until("document.getElementById('title').value === 'Letter count'"); await choose('kind', 'openai-style'); await click('run'); await until("document.getElementById('confirm').open"); await click('yes'); await until("document.getElementById('talk').textContent.includes('onerror')"); await ends();
    assert.equal(await js('window.ran === undefined'), true); assert.equal(await js("document.querySelectorAll('#talk img, #list img').length"), 0);
  });

  await check('keyboard alone: from the first page to a finished run, through the replies, and out of the dialog with Escape', async () => {
    await b.open(local.address); await until("document.getElementById('run-pick').options.length > 2");
    const to = async (id) => { for (let i = 0; (await at()) !== id; i++) { assert(i < 90, `${id} cannot be reached with Tab`); await b.tab(); } assert.notEqual(await js('getComputedStyle(document.activeElement).outlineStyle'), 'none', id); };
    await to('open-setup'); await b.enter(); await until("document.getElementById('setup').open"); await b.press('Escape', 27); await until("!document.getElementById('setup').open"); assert.equal(await at(), 'open-setup');
    await b.enter(); await until("document.getElementById('setup').open"); await to('to-model'); await b.enter(); assert.equal(await at(), 'kind'); await to('run'); await b.enter(); await ends();
    await js("document.getElementById('theme').focus()"); for (let i = 0; !(await js("document.getElementById('list').contains(document.activeElement)")); i++) { assert(i < 30); await b.tab(); }
    const first = await text('h-talk'); await b.press('ArrowDown', 40); assert.notEqual(await text('h-talk'), first); assert.equal(await js("document.activeElement.getAttribute('aria-current')"), 'true'); await b.press('ArrowUp', 38); assert.equal(await text('h-talk'), first);
    assert.deepEqual(await js("[...document.querySelectorAll('button, input, select, textarea')].filter((e) => !(e.textContent.trim() || e.getAttribute('aria-label') || e.labels?.length)).map((e) => e.outerHTML)"), []); // everything has a name
  });

  const FILE = pathToFileURL(site).href;
  const fits = async (what) => assert.deepEqual(await js("[document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('body *')].filter((e) => e.checkVisibility() && !e.closest('#cases, .scroll') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.tagName + '#' + e.id)]"), [true, []], what);
  await check('phone to wide screen: nothing sticks out sideways, in the page and in the panel', async () => {
    for (const width of [320, 390, 700, 1000, 1440]) {
      await b.size(width, 750); await b.open(FILE); await sleep(50); await ends(); await fits(`${width}, the saved run`);
      await setUp(); await fits(`${width}, panel`); await choose('rule', 'list'); await js("document.getElementById('setup').scrollTo(0, 1e6)"); await fits(`${width}, end of the panel`); assert(await js("document.getElementById('run').getBoundingClientRect().bottom <= innerHeight"));
    }
    await b.size(1300);
  });

  await check('light and dark: the lab page\'s colors and font, remembered', async () => {
    const ground = [...readFileSync(join(ROOT, 'site/style.css'), 'utf8').matchAll(/--ground: (#\w+)/g)].map((m) => `rgb(${[1, 3, 5].map((i) => parseInt(m[1].slice(i, i + 2), 16)).join(', ')})`), now = () => js('getComputedStyle(document.body).backgroundColor');
    await b.open(local.address); assert.equal(await now(), ground[0]); await click('theme'); assert.equal(await now(), ground[1]); await b.open(local.address); assert.equal(await now(), ground[1]);
    await setUp(); assert.equal(await js("getComputedStyle(document.getElementById('setup')).backgroundColor"), ground[1]); await click('close-setup'); await click('theme');
    assert(await js("[...document.fonts].some((f) => f.family.includes('Libre Franklin') && f.status === 'loaded')"));
  });

  await check('website version: opens on the saved run of the example, labeled as saved, with every reply as it was given and scored', async () => {
    await b.open(FILE); await ends(); const { rows } = readRun(readLines(join(ROOT, 'tools/eval-workbench/page/example-run.jsonl'))), test = await loadTest('letter-count', FOLDERS.tests);
    assert(await js("document.getElementById('saved-note').checkVisibility() && document.getElementById('intro').checkVisibility()")); assert.match(await text('saved-note'), /not a live run.*not a finding/);
    assert.equal((await scores())[0], 'Right | 8 of 10 | 8 of 10'); assert.match(await text('comparison'), /Right only in normal: 1\. Right only in spaced out: 1\./);
    assert.deepEqual(await js("[...document.querySelectorAll('.lab, #intro a')].filter((a) => a.checkVisibility()).map((a) => a.href)"), ['https://kenoleon.github.io/synthetic-cognition-lab/', 'https://kenoleon.github.io/synthetic-cognition-lab/', 'https://github.com/KenoLeon/synthetic-cognition-lab/blob/master/tools/README.md']);
    // The saved scores are what today's scoring gives, and the prompts are what today's example asks.
    const again = memoryStore(), answers = new Map(rows.map((r) => [JSON.stringify(r.prompt), r.reply])), model = fakeModel('replay', (p) => answers.get(JSON.stringify(p)));
    await runTest({ test, head: headOf({ name: 'letter-count', test, settings: {}, repeats: 1, model: { name: model.name } }), model, store: again, runName: 'x', cap: 99 }); assert.deepEqual(again.rows.map((r) => [r.item, r.condition, r.prompt, r.reply, r.score]), rows.map((r) => [r.item, r.condition, r.prompt, r.reply, r.score]));
    for (const r of rows) { assert.deepEqual((await talk()).slice(-1), [`reply: ${r.reply}`]); if (r !== rows.at(-1)) await click('next'); }
    await setUp(); await choose('pretend', 'always-right'); await click('run'); await until("document.getElementById('run-title').textContent.includes('always-right')"); await ends(); assert.equal(await js("document.getElementById('saved-note').hidden"), true); // the label goes when another run is shown
  });

  await check('website version: the same steps with no network at all, pretend models and form tests only, and it opens a run saved on this computer', async () => {
    await b.open(FILE); b.requests.length = 0;
    await makeTwoTurnTest(); assert.deepEqual(await js("[...document.getElementById('kind').options].map((o) => o.value)"), ['pretend']); assert.deepEqual(await js("[...document.getElementById('test-pick').options].map((o) => o.value)"), ['letter-count', 'remember-a-color']);
    await runStopGoOn(); await readOne();
    await b.open(FILE); await until("document.getElementById('test-pick').options.length === 2"); await setUp(); await choose('test-pick', 'remember-a-color'); await until("document.getElementById('title').value === 'Remember a color'"); await click('close-setup'); // kept in the browser
    const give = async (path) => { const { root } = await b.cdp('DOM.getDocument'), { nodeId } = await b.cdp('DOM.querySelector', { nodeId: root.nodeId, selector: '#file' }); await b.cdp('DOM.setFileInputFiles', { nodeId, files: [path] }); };
    const file = readdirSync(where.results).find((f) => f.startsWith('remember')); await give(join(where.results, file)); await ends(); await readOne(); assert.equal(await js("document.getElementById('go-on').hidden"), true);
    await give(join(where.results, 'requests.jsonl')); await until("!document.getElementById('error').hidden"); assert.match(await text('error'), /neither a saved run nor a test/);
    await give(join(where.tests, 'letter-count.json')); await until("document.getElementById('setup').open"); assert.equal(await js("document.getElementById('title').value"), 'Letter count');
    assert.deepEqual(b.requests.filter((u) => !u.startsWith('data:') && u !== FILE), []);
    assert.equal(await js("fetch('http://127.0.0.1:1/').then(() => 'sent', () => 'blocked')"), 'blocked'); b.problems.length = 0; // that one was on purpose
    const html = readFileSync(site, 'utf8'); assert(!/<(script|img|link|iframe)[^>]+(src|href)="(?!data:)/.test(html)); assert(!/connect-src/.test(html.split('<title>')[0])); assert(!/AIza/.test(html));
  });

  await check('no errors on the page', () => assert.deepEqual(b.problems, []));

  if (process.argv.includes('--picture')) { // for the lab page
    await b.size(1180, 738); await b.cdp('Emulation.setScrollbarsHidden', { hidden: true }); await b.open(FILE); await ends(); await js("document.querySelector('.jump button').click(); document.activeElement.blur()"); await b.picture(join(ROOT, 'site/img/eval-workbench.png'));
  }
  if (process.argv.includes('--look')) {
    const look = join(ROOT, 'dist/look'); mkdirSync(look, { recursive: true });
    for (const [n, w, h] of [['wide', 1440, 860], ['phone', 390, 1500]]) for (const dark of [false, true]) { await b.size(w, h); await b.open(local.address); if (dark) await click('theme'); await until("document.getElementById('run-pick').options.length > 2"); await js("(() => { const e = document.getElementById('run-pick'); e.value = [...e.options].find((o) => o.textContent.includes('stand-in'))?.value; e.onchange(); })()"); await ends(); await b.picture(join(look, `${n}-${dark ? 'dark' : 'light'}.png`)); await setUp(); await b.picture(join(look, `${n}-${dark ? 'dark' : 'light'}-panel.png`)); await click('close-setup'); if (dark) await click('theme'); }
  }
  console.log(`\nAll ${passed} checks of the Eval Workbench page passed.`);
} finally {
  await b.close(); await local.close(); stand.close();
  try { rmSync(TMP, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* the browser still holds a file */ }
}
