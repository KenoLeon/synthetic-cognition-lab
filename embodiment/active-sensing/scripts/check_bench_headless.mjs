// Headless render of the built bench (dist/bench/) with the network blocked: a local static server on
// 127.0.0.1, and Edge/Chrome with every host name except 127.0.0.1 unresolvable (a proxy flag also blocks loopback, so none is used; the build guards find no IP-address URLs).
//  (1) ?selftest: the in-browser equivalence self-test (browser Rapier) must log 5/5 traces bit-identical
//      to the Node episode runner (read from the browser's own log file, --enable-logging).
//  (2) screenshots of Play (world view, scripted demo pushes) and Eval replay, in eval/bench/ (hardware
//      GPU first, software WebGL as the fallback; the report says which). A screenshot whose 3D area is
//      one flat colour counts as failed (blank-view check; a planted blank image proves it fires).
//  (3) every request the server saw is listed; a request for a missing file fails the check.
// On Windows the browser launcher returns before the page has run, so the script waits for fresh output.
//   node scripts/check_bench_headless.mjs
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync, rmSync } from 'node:fs';
import { execFile, execFileSync } from 'node:child_process';
import { join, extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodePng, encodePng, flatness } from './png.mjs';

// Blank-view check: a screenshot fails if the 3D area is (nearly) one flat colour. At the fixed window
// size (1500 × 950) the world view spans about x 12–1078, y 55–612; the rectangle below is its clear
// middle, between the scene badge, the legend and the controls, and always holds the followed ball.
// Real views put at most ~38% of these pixels in one colour; a blank view puts ~100%.
const VIEW_RECT = { x0: 240, y0: 100, x1: 880, y1: 415 };
const BLANK_SHARE = 0.98;
function blankView(file) {
  const f = flatness(decodePng(readFileSync(file)), VIEW_RECT);
  return { ...f, blank: f.share >= BLANK_SHARE };
}

const ROOT = resolve('dist/bench');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
const seen = [];
const server = createServer((req, res) => {
  const p = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const f = existsSync(p) && statSync(p).isDirectory() ? join(p, 'index.html') : p;
  const ok = f.startsWith(ROOT) && existsSync(f);
  seen.push(`${ok ? 200 : 404} ${req.url}`);
  if (!ok) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((b) => existsSync(b));
if (!browser) { console.error('no Edge/Chrome found'); process.exit(1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Headless Edge sometimes keeps running after (or instead of) writing its output; stop every browser
// process of a run's own profile afterwards (Windows only; elsewhere the launcher waits for the browser).
function stopProfile(profile) {
  if (process.platform !== 'win32') return;
  const ps = `Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${profile.replace(/'/g, "''")}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`;
  try { execFileSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'ignore' }); } catch { /* none left */ }
}
const SOFTWARE_GL = ['--disable-gpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'];
async function run(name, args, done, timeoutMs = 120000, gl = SOFTWARE_GL) {
  const profile = resolve(`dist/.headless-${name}`);
  stopProfile(profile); await sleep(500);
  rmSync(profile, { recursive: true, force: true });
  execFile(browser, ['--headless=new', ...gl, `--user-data-dir=${profile}`,
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--no-first-run', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--enable-logging', '--v=0', ...args], () => {});
  const t0 = Date.now();
  let r = null;
  while (Date.now() - t0 < timeoutMs && !(r = done(profile))) await sleep(500);
  await sleep(500); stopProfile(profile);
  // the profile's cache holds copies of the replay data; remove it so the held-out check sees none
  for (let i = 0; i < 5; i++) { try { rmSync(profile, { recursive: true, force: true }); break; } catch { await sleep(500); } }
  return r;
}

let fails = 0;
const shots = [];
const t0 = Date.now();
const st = await run('selftest', ['--virtual-time-budget=90000', `${base}?selftest=1`], (profile) => {
  const log = join(profile, 'chrome_debug.log');
  if (!existsSync(log)) return null;
  const m = /SELFTEST (\w+) (\d+\/\d+)/.exec(readFileSync(log, 'latin1'));
  return m ? { result: m[1], text: `${m[2]} traces bit-identical to the episode runner (Node)` } : null;
});
if (st?.result !== 'pass') fails++;
console.log(`${st?.result === 'pass' ? 'PASS' : 'FAIL'} in-browser self-test (network blocked): ${st ? st.text : 'no result logged within 120 s'}`);

const SHOTS = [
  ['bench-play', '?demo=tilt40slide&dir=back&effort=10&moments=30&frame=40'],        // 40° slope, mid-push up the slope
  ['bench-slide-a', '?demo=tilt50slide&dir=down&effort=2&moments=30&frame=30'],      // 50° slide, start of a gentle push downhill
  ['bench-slide-b', '?demo=tilt50slide&dir=down&effort=2&moments=30&frame=89'],      // the same episode one second later
  ['bench-replay', '?mode=replay&run=dev-run-2&epi=tilt40slide_o0_PSA__active.json'],
  ['bench-replay-report', '?mode=replay&run=report-run&epi=tilt50slide_o1_PSA__scripted.json'], // released report run, scripted arm
];
for (const [name, q] of SHOTS) {
  const out = resolve(`eval/bench/${name}.png`);
  let ok = false, tries = 0;
  // Hardware GPU first, software WebGL (SwiftShader) as the fallback. SwiftShader stalls on some frames
  // and, worse, has written an image with an empty 3D view (50° slide, moment 89) while the same page
  // draws correctly on the GPU; the self-test above doesn't draw, so it stays on SwiftShader.
  let why = '', flat = null;
  for (const [label, gl] of [['hardware GPU', []], ['software WebGL', SOFTWARE_GL]]) {
    if (ok) break;
    tries++;
    const started = Date.now();
    const written = !!await run(name, ['--virtual-time-budget=30000', '--window-size=1500,950', '--hide-scrollbars', `--screenshot=${out}`, `${base}${q}`],
      () => existsSync(out) && statSync(out).mtimeMs >= started - 1000 && statSync(out).size > 20000, 60000, gl);
    if (!written) { why += `${label}: nothing written within 60 s; `; continue; }
    flat = blankView(out);
    if (flat.blank) { why += `${label}: blank 3D view (${(flat.share * 100).toFixed(1)}% one colour ${flat.top}); `; continue; }
    ok = true;
    shots.push(`${name}: ${label}${why ? ` (${why.replace(/; $/, '')})` : ''}`);
  }
  if (!ok) { fails++; shots.push(`${name}: failed (${why.replace(/; $/, '')})`); }
  console.log(`${ok ? 'PASS' : 'FAIL'} screenshot eval/bench/${name}.png${ok ? ` (${(statSync(out).size / 1024).toFixed(0)} KB; 3D view ${(flat.share * 100).toFixed(0)}% top colour, ${flat.colours} colours; ${shots.at(-1).split(': ')[1]})` : `: ${why}`}`);
}
// Positive control for the blank-view check: a copy of the first screenshot with its 3D area painted one
// flat colour (the scene background) must be flagged, and the real screenshot must not.
let plantOk = false;
{
  const src = resolve('eval/bench/bench-play.png'), planted = resolve('dist/.planted-blank.png');
  if (existsSync(src)) {
    const im = decodePng(readFileSync(src));
    for (let y = VIEW_RECT.y0; y < VIEW_RECT.y1; y++) for (let x = VIEW_RECT.x0; x < VIEW_RECT.x1; x++) im.px.set([0x15, 0x1a, 0x20, 255], (y * im.w + x) * 4);
    writeFileSync(planted, encodePng(im));
    plantOk = blankView(planted).blank && !blankView(src).blank;
  }
  if (!plantOk) fails++;
  console.log(`${plantOk ? 'PASS' : 'FAIL'} blank-view check fires on a planted blank image (dist/.planted-blank.png) and passes the real one`);
}
// The two 50° slide shots side by side in one image (the browser lays them out; no image library needed):
// the camera follows the ball, so the floor grid should sit at a different place under it.
{
  const html = resolve('dist/.slide-compare.html'), out = resolve('eval/bench/bench-slide.png'), started = Date.now();
  writeFileSync(html, `<!doctype html><body style="margin:0;background:#0e1115;color:#dfe5ec;font:14px system-ui"><div style="display:flex;gap:8px;padding:8px">
    ${['a', 'b'].map((k, i) => `<figure style="margin:0;flex:1"><img src="../eval/bench/bench-slide-${k}.png" style="width:100%;display:block"><figcaption style="padding:4px 0">${i ? 'moment 89, one second later' : 'moment 30, push starts'} · 50° slide, effort 2 down the slope</figcaption></figure>`).join('')}</div></body>`);
  const ok = !!await run('slide-compare', ['--window-size=3000,1000', '--hide-scrollbars', '--allow-file-access-from-files', `--screenshot=${out}`, pathToFileURL(html).href],
    () => existsSync(out) && statSync(out).mtimeMs >= started - 1000 && statSync(out).size > 20000, 60000);
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'} side-by-side eval/bench/bench-slide.png`);
}
await sleep(1000);
server.close();
const missing = seen.filter((s) => s.startsWith('404') && !/favicon\.ico/.test(s));
if (missing.length || !seen.length) fails++;
console.log(`${missing.length || !seen.length ? 'FAIL' : 'PASS'} requests to the local server: ${seen.length}, missing files: ${missing.length ? missing.join(', ') : 'none'} (favicon ignored)`);
writeFileSync('eval/bench/headless-check.md', [`# Bench headless check (${new Date().toISOString().slice(0, 10)})`, '',
  `Generated by \`scripts/check_bench_headless.mjs\` on the local build: ${browser.split('/').pop()} headless, network blocked (no host name resolves except 127.0.0.1).`, '',
  `- In-browser self-test: ${st ? `${st.result}, ${st.text}` : 'no result'}`, '- Screenshots: `bench-play.png` (Play, world view, 40° slope, mid-push up the slope at effort 10, moment 40), `bench-slide.png` (50° slide, moments 30 and 89 side by side: `bench-slide-a.png`, `bench-slide-b.png`), `bench-replay.png` (Eval replay, dev run 2, tilt40slide_o0_PSA, active arm, at its first push), `bench-replay-report.png` (Eval replay, released report run, tilt50slide_o1_PSA, scripted arm)',
  `- Blank-view check (3D area x ${VIEW_RECT.x0}–${VIEW_RECT.x1}, y ${VIEW_RECT.y0}–${VIEW_RECT.y1}; fails at ≥ ${BLANK_SHARE * 100}% one colour): planted blank image ${plantOk ? 'caught' : 'NOT caught'}`,
  `- Screenshots rendered with: ${shots.join('; ')}`, `- Local requests: ${seen.length}; missing files: ${missing.length}`, `- Run time: ${((Date.now() - t0) / 1000).toFixed(0)} s`, ''].join('\n'));
process.exit(fails ? 1 : 0);
