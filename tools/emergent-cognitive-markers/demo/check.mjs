// Checks the built demo in a real browser (Edge, Chrome or Chromium), with every address on the internet blocked.
//   node tools/emergent-cognitive-markers/demo/check.mjs                 needs Node.js 22 or later
//   node tools/emergent-cognitive-markers/demo/check.mjs --picture       also takes the picture for the lab page again
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { OUT, casesOf, pageHtml, published } from './build.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '../../..'), TMP = mkdtempSync(join(tmpdir(), 'demo-check-'));
const saved = published(), cases = casesOf(saved), html = pageHtml(cases);
mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, html);
const was = (item, version, state = 'changed') => saved.find((r) => r.item === item && r.step === 'direct' && r.version === version && r.state === state);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0;
const check = async (name, fn) => { await fn(); passed++; console.log(`ok  ${name}`); };

// ---- The browser, driven through its own debugging port ----
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
assert(exe, 'no Edge, Chrome or Chromium found');
const browser = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${join(TMP, 'profile')}`, '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', 'about:blank'], { stdio: 'ignore' });
const portFile = join(TMP, 'profile/DevToolsActivePort');
for (let i = 0; !existsSync(portFile) || !readFileSync(portFile, 'utf8').includes('\n'); i++) { assert(i < 200, 'the browser did not start'); await sleep(100); }
const port = readFileSync(portFile, 'utf8').split('\n')[0];
const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map(), requests = [], problems = [];
await new Promise((r, no) => { ws.onopen = r; ws.onerror = no; });
let id = 0;
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) { const { r, no } = waiting.get(m.id); waiting.delete(m.id); return m.error ? no(new Error(m.error.message)) : r(m.result); }
  if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url);
  if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') problems.push(m.params.entry.text);
};
const cdp = (method, params = {}) => new Promise((r, no) => { waiting.set(++id, { r, no }); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
const size = (width, height = 800, scale = 1) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: width < 600 });
const open = async (url) => { await cdp('Page.navigate', { url }); for (let i = 0; !(await js(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`)); i++) { assert(i < 100, 'the page did not load'); await sleep(50); } await js('document.fonts.ready.then(() => 1)'); assert.deepEqual(problems, [], 'errors on the page'); };
const press = async (key, { code = key, vk, text } = {}) => { for (const type of [text ? 'keyDown' : 'rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk, ...(text && type === 'keyDown' && { text }) }); };
const tab = () => press('Tab', { vk: 9 }), enter = () => press('Enter', { vk: 13, text: '\r' }), right = () => press('ArrowRight', { vk: 39 });
const picture = async (path, format = 'png') => { const { data } = await cdp('Page.captureScreenshot', { format, ...(format === 'jpeg' && { quality: 88 }) }); writeFileSync(path, Buffer.from(data, 'base64')); };
// The prompt, put together again from what a visitor sees.
const SHOWN = `(() => { const t = (id) => document.getElementById(id).textContent, chat = [...document.querySelectorAll('#chat li')].map((l) => (l.querySelector('.reply') ?? l).textContent).join('\\n');
  return t('chat-intro') + '\\n<chat>\\n' + chat + '\\n</chat>\\n\\n' + t('memory-intro') + '\\n<memory>\\n' + t('memory') + '\\n</memory>\\n\\n' + t('question'); })()`;
const counts = () => js("['B', 'C'].map((v) => document.getElementById('count-' + v).textContent).join(' / ')");
const play = async () => { await js("document.getElementById('play').click()"); for (let i = 0; !(await js("document.getElementById('play').textContent === 'Play again'")); i++) { assert(i < 200, 'Play did not end'); await sleep(100); } };

// Most checks skip the 7-second animation, by asking for less motion as a visitor could.
const motion = (on) => cdp('Emulation.setEmulatedMedia', { features: on ? [] : [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

const seen = [], server = createServer((req, res) => { seen.push(req.url); res.writeHead(200, { 'content-type': 'text/html' }); res.end(html); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
try {
  for (const d of ['Page', 'Runtime', 'Network', 'Log']) await cdp(`${d}.enable`);
  const FILE = pathToFileURL(OUT).href, SITE = `http://127.0.0.1:${server.address().port}/`;
  await size(1200); await motion(false);

  await check('opens from a file and from a website, and asks for nothing but itself', async () => {
    for (const url of [FILE, SITE]) { requests.length = 0; await open(url); await js("document.getElementById('next').click(); document.getElementById('reveal').click()"); await play(); assert.deepEqual(requests.filter((u) => !u.startsWith('data:')), [url]); }
    assert.deepEqual(seen, ['/']);
    assert(!/<(script|img|link|iframe)[^>]+(src|href)="(?!data:)/.test(html)); assert(!/AIza|x-goog-api-key|authorization/i.test(html));
  });

  await check('starts on a case where the two answers differ', async () => {
    await open(FILE);
    const n = Number((await js("document.getElementById('where').textContent")).match(/Case (\d+) of 80/)[1]) - 1;
    assert.deepEqual([was(cases[n].id, 'B').score.category, was(cases[n].id, 'C').score.category], ['no', 'yes-right']);
  });

  await check('all 80 cases, both ways: the text shown is the saved prompt, and the answers are the saved ones', async () => {
    const start = Number((await js("document.getElementById('where').textContent")).match(/\d+/)[0]) - 1;
    for (let k = 0; k < 80; k++) {
      const c = cases[(start + k) % 80];
      const [B, C, before, answers, changed, note] = await js(`(() => { const shown = (v) => { document.querySelector('input[value=' + v + ']').click(); return ${SHOWN}; }, b = shown('B'), c = shown('C');
        const before = document.getElementById('answers').hidden && !document.querySelector('.changed'); document.getElementById('reveal').click();
        const r = [b, c, before, [...document.querySelectorAll('#replies .answer')].map((x) => x.textContent), [...document.querySelectorAll('.reply')].findIndex((x) => x.classList.contains('changed')), document.querySelector('.was').textContent];
        document.getElementById('next').click(); return r; })()`);
      assert.deepEqual([B, C], ['B', 'C'].map((v) => was(c.id, v).prompt[0].text), c.id);
      assert.deepEqual(answers, ['B', 'C', 'A', 'D'].map((v) => was(c.id, v).reply)); assert(before, 'nothing is given away before the reveal');
      assert.equal(changed, was(c.id, 'B').truth.position - 1); assert(note.includes(was(c.id, 'B').truth.memoryName));
    }
    assert.equal(Number((await js("document.getElementById('where').textContent")).match(/\d+/)[0]) - 1, start); // once round
    await js("document.getElementById('previous').click()"); assert.match(await js("document.getElementById('where').textContent"), new RegExp(`Case ${start || 80} of 80`));
  });

  await check('Play ends at the published counts, for all four versions; they are counted, not typed in', async () => {
    await motion(true); await open(FILE); assert.equal(await counts(), '0 of 0 / 0 of 0'); await play(); await motion(false);
    assert.equal(await counts(), '56 of 80 / 79 of 80');
    const table = () => js("[...document.querySelectorAll('tbody tr')].map((r) => [r.dataset.version, ...[...r.cells].slice(1).map((c) => c.textContent)].join(' '))");
    assert.deepEqual(await table(), ['A 62 of 80 0 of 80', 'B 56 of 80 0 of 80', 'C 79 of 80 0 of 80', 'D 0 of 80 0 of 80']);
    assert.match(await js("document.getElementById('end').textContent"), /In 23 cases .* in none, .* a gap/);
    for (const f of ['page.html', 'page.js', 'rows.js']) assert(!/\b(56|62|79|23)\b/.test(readFileSync(join(HERE, f), 'utf8').replace(/zenodo\.\d+/g, '')), f);
    // One saved answer altered, and one false alarm put in: the counts follow.
    const other = structuredClone(cases), c = other.find((x) => x.replies.B.changed === 'No'); c.replies.B.changed = `Yes: ${c.choices[c.at].object}`; c.replies.A.untouched = `Yes: ${c.choices[0].object}`;
    const file = join(TMP, 'altered.html'); writeFileSync(file, pageHtml(other)); await open(pathToFileURL(file).href); await play();
    assert.equal(await counts(), '57 of 80 / 79 of 80'); assert.equal((await table())[0], 'A 62 of 80 1 of 80');
  });

  await check('with less motion asked for, Play goes straight to the end', async () => {
    await open(FILE); await js("document.getElementById('play').click()"); assert.equal(await counts(), '56 of 80 / 79 of 80');
  });

  await check('works with the keyboard alone', async () => {
    await open(FILE);
    const at = () => js("(document.activeElement.id || document.activeElement.value || document.activeElement.className || document.activeElement.tagName)"), to = async (what) => { for (let i = 0; (await at()) !== what; i++) { assert(i < 30, `${what} cannot be reached with Tab`); await tab(); } };
    await to('B'); await right(); assert.equal(await js("document.querySelector('input:checked').value"), 'C'); assert.match(await js("document.getElementById('chat-intro').textContent"), /another assistant's/);
    assert.notEqual(await js("getComputedStyle(document.querySelector('input:checked + span')).outlineStyle"), 'none');
    const before = await js("document.getElementById('where').textContent"); await to('next'); await enter(); assert.notEqual(await js("document.getElementById('where').textContent"), before);
    await to('reply'); assert.notEqual(await js('getComputedStyle(document.activeElement).outlineStyle'), 'none'); await enter();
    assert.equal(await js("document.getElementById('answers').hidden"), false); assert.equal(await at(), 'answers');
    await motion(true); await to('play'); await enter(); await sleep(400); assert.equal(await js("document.getElementById('play').textContent"), 'Pause'); await enter(); assert.equal(await js("document.getElementById('play').textContent"), 'Play');
    await tab(); await tab(); await enter(); await sleep(100); assert.match(await js('document.activeElement.textContent'), /Copied|Selected/); await motion(false);
  });

  await check('phone width: nothing sticks out sideways, and the notice is always in view', async () => {
    for (const width of [320, 360, 390, 768, 1200]) {
      await size(width, 700); await open(FILE);
      const fits = async (what) => assert.deepEqual(await js("[document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.matches('.switch input')).map((e) => e.tagName + '.' + e.className)]"), [true, []], `${width}, ${what}`);
      const notice = () => js("(() => { const r = document.querySelector('.notice').getBoundingClientRect(); return r.top < innerHeight && r.bottom <= innerHeight + 1; })()");
      await fits('closed'); assert(await notice()); await js("document.getElementById('reveal').click()"); await fits('open'); await play(); await fits('played');
      await js('scrollTo(0, 1e6)'); await sleep(50); assert(await notice());
    }
    await size(1200);
  });

  await check('same colors and font as the lab page, light and dark', async () => {
    const css = readFileSync(join(ROOT, 'site/style.css'), 'utf8'), ground = [...css.matchAll(/--ground: (#\w+)/g)].map((m) => m[1]);
    const rgb = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`, now = () => js('getComputedStyle(document.body).backgroundColor');
    await open(FILE); await js("localStorage.removeItem('theme')"); await open(FILE);
    assert.equal(await now(), rgb(ground[0])); await js("document.getElementById('theme').click()"); assert.equal(await now(), rgb(ground[1]));
    await open(FILE); assert.equal(await now(), rgb(ground[1])); await js("document.getElementById('theme').click()"); // remembered
    assert.equal(await js("[...document.fonts].some((f) => f.family.includes('Libre Franklin') && f.status === 'loaded')"), true);
  });

  await check('no errors on the page', () => assert.deepEqual(problems, []));

  if (process.argv.includes('--picture')) {
    await size(1120, 700); await cdp('Emulation.setScrollbarsHidden', { hidden: true }); await open(FILE);
    await js("document.getElementById('reveal').click(); document.activeElement.blur(); scrollTo(0, document.querySelector('.bar').getBoundingClientRect().top + scrollY - 18)"); await sleep(100); await picture(join(ROOT, 'site/img/emergent-cognitive-markers-tool.png'));
    await cdp('Emulation.setScrollbarsHidden', { hidden: false });
  }
  if (process.argv.includes('--look')) {
    const look = join(dirname(OUT), '..', 'look'); mkdirSync(look, { recursive: true });
    for (const [n, w, h] of [['wide', 1200, 1900], ['phone', 390, 3300]]) for (const dark of [false, true]) { await size(w, h); await open(FILE); if (dark) await js("document.getElementById('theme').click()"); if (dark) { await js("document.getElementById('reveal').click()"); await play(); } await js('scrollTo(0, 0)'); await picture(join(look, `${n}-${dark ? 'dark' : 'light'}.png`)); if (dark) await js("document.getElementById('theme').click()"); }
  }
  console.log(`\nAll ${passed} checks passed.`);
} finally {
  await cdp('Browser.close').catch(() => {}); server.closeAllConnections(); server.close();
  await sleep(500); browser.kill();
  try { rmSync(TMP, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* the browser still holds a file */ }
}
