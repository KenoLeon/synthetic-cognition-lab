// Drives a real browser (Edge, Chrome or Chromium) through its own debugging port, with every address outside this computer blocked.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PLACES = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
export const browserPath = () => PLACES.find(existsSync) ?? null;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openBrowser(folder) {
  const child = spawn(browserPath(), ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${join(folder, 'profile')}`, '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', 'about:blank'], { stdio: 'ignore' });
  const portFile = join(folder, 'profile/DevToolsActivePort');
  for (let i = 0; !existsSync(portFile) || !readFileSync(portFile, 'utf8').includes('\n'); i++) { assert(i < 200, 'the browser did not start'); await sleep(100); }
  const target = (await (await fetch(`http://127.0.0.1:${readFileSync(portFile, 'utf8').split('\n')[0]}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map(), requests = [], bodies = [], problems = [];
  await new Promise((r, no) => { ws.onopen = r; ws.onerror = no; });
  let id = 0;
  const cdp = (method, params = {}) => new Promise((r, no) => { waiting.set(++id, { r, no }); ws.send(JSON.stringify({ id, method, params })); });
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const { r, no } = waiting.get(m.id); waiting.delete(m.id); return m.error ? no(new Error(m.error.message)) : r(m.result); }
    if (m.method === 'Network.requestWillBeSent') { requests.push(m.params.request.url); if (m.params.request.postData) bodies.push(m.params.request.postData); }
    if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !m.params.entry.text.includes("'beforeunload'")) problems.push(m.params.entry.text);
    if (m.method === 'Page.javascriptDialogOpening') cdp('Page.handleJavaScriptDialog', { accept: true });
  };
  for (const d of ['Page', 'Runtime', 'Network', 'Log']) await cdp(`${d}.enable`);
  const js = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.exception?.description}\nin: ${expression.slice(0, 200)}`); return r.result.value; };
  const until = async (expression, what = expression, tries = 200) => { for (let i = 0; !(await js(expression)); i++) { assert(i < tries, `never happened: ${what}`); await sleep(50); } };
  const press = async (key, vk, text) => { for (const type of [text ? 'keyDown' : 'rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: vk, ...(text && type === 'keyDown' && { text }) }); };
  return {
    cdp, js, until, press, requests, bodies, problems,
    tab: () => press('Tab', 9), enter: () => press('Enter', 13, '\r'), type: (text) => cdp('Input.insertText', { text }),
    size: (width, height = 800) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 }),
    async open(url) { await cdp('Page.navigate', { url }); await until(`location.href.toLowerCase() === ${JSON.stringify(url.toLowerCase())} && document.readyState === 'complete'`, 'the page loads'); await js('document.fonts.ready.then(() => 1)'); assert.deepEqual(problems, [], 'errors on the page'); },
    async picture(path) { writeFileSync(path, Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')); },
    async close() { await cdp('Browser.close').catch(() => {}); await sleep(500); child.kill(); },
  };
}
