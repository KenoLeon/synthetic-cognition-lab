// Active Sensing workbench: Play (push the body with exactly the agent's action) and Eval replay
// (logged episodes: the released report run and the development runs). Layout, panels, skin map and styles are Gravity from Touch's
// workbench: its stylesheet (virtual:gft-workbench.css, see vite.config.mjs) and its skin-map module.
// All physics and readings come from bench/engine.js, which uses the episode runner's own code.
// No model calls and no network requests except same-folder replay files.
import 'virtual:gft-workbench.css';
import './bench.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadRapier } from '../src/rapier.js';
import { createSkinMap, RAMP } from '../../gravity-from-touch/src/ui/skinmap.js';
import { createBenchEpisode, runEquivalenceSequence, SCENES, SCENE_IDS, MASKS, EFFORT_NEWTONS, MAX_TURNS, MAX_MOMENTS, IDLE_AFTER } from './engine.js';
import { createWorldView, SCALE_MAX } from './world-view.js';
import { createBodyView } from './body-view.js';
import { directionChoices, bodyDirection } from './directions.js';
import devOrientation from './dev-orientation.json';
import equivalence from '../eval/bench/equivalence.json';

const RAPIER = await loadRapier();
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ORIENT = { dev: devOrientation.orientation, upright: { x: 0, y: 0, z: 0, w: 1 } };
const SENSES = { P: 'touch only', PA: 'touch + inner sense', PSA: 'touch + slide + inner sense' };
const SENSES_SHORT = { P: 'touch', PA: 'touch, inner', PSA: 'touch, slide, inner' };
const vec = (v) => `[${v.map((x) => (+x).toFixed(3)).join(', ')}]`;
const MODE_LINE = { play: 'Push the body and watch what it feels.', replay: 'Replay a logged episode: each push, what the body felt, the model\'s answer and its score.' };

// ---------- 3D: one renderer, two views (world by default; the body's own frame as a toggle)
const view = $('view');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(window.devicePixelRatio);
view.appendChild(renderer.domElement);
let views = null; // { world, body } built once the skin is known
let bodyFrame = false;
let sized = '';
function resize() {
  const w = view.clientWidth, h = view.clientHeight;
  if (!w || !h || !views) return;
  sized = `${w}x${h}`;
  renderer.setSize(w, h);
  for (const v of Object.values(views)) { v.camera.aspect = w / h; v.camera.updateProjectionMatrix(); }
}
new ResizeObserver(resize).observe(view);
function initViews(skin) {
  const world = createWorldView(skin), body = createBodyView();
  world.controls = new OrbitControls(world.camera, renderer.domElement);
  body.controls = new OrbitControls(body.camera, renderer.domElement);
  body.controls.enabled = false;
  views = { world, body };
  resize();
  // also re-size from the loop: if the panel had no size yet when the views were made, the observer may
  // not fire again and the canvas would stay at its default size
  (function loop() {
    requestAnimationFrame(loop);
    if (`${view.clientWidth}x${view.clientHeight}` !== sized) resize();
    const v = bodyFrame ? views.body : views.world; v.controls.update(); renderer.render(v.scene, v.camera);
  })();
}
$('bodyView').addEventListener('change', (e) => {
  bodyFrame = e.target.checked;
  views.world.controls.enabled = !bodyFrame; views.body.controls.enabled = bodyFrame;
  renderArrowKey(); if (cur) setFrame(cur.f);
});
function renderArrowKey() {
  const sw = (c) => `<span class="sw" style="background:${c}"></span>`;
  $('arrowKey').innerHTML = `<div>${sw('#e0645c')}x ${sw('#4caf7a')}y ${sw('#6da7ec')}z body axes</div>`
    + (bodyFrame ? `<div>${sw('var(--accent)')}touch patch (brighter = harder)</div>` : `<div>${sw('var(--accent)')}skin dots: pressure</div>`)
    + `<div>${sw('var(--model)')}push (faint: after it)</div><div>${sw('#b48cf0')}inner sense</div><div>${sw('var(--warn)')}slide</div>`;
}

// ---------- skin map + senses panel (Gravity from Touch's skin map)
let skinMap = null;
$('legendBar').style.background = `linear-gradient(to right, ${RAMP.join(', ')})`;
$('legendMax').textContent = `${SCALE_MAX} N per taxel`;
const toXYZ = (a) => ({ x: a[0], y: a[1], z: a[2] });

// Inner-sense dial: the direction drawn on the skin map's own projection (the half of the body it
// points into, seen from outside that half; +x to the right, +z down), plus the numbers.
function innerDial(v) {
  const l = Math.hypot(...v);
  if (!(l > 1e-6)) return '<svg viewBox="0 0 92 92"><circle cx="46" cy="46" r="38" fill="#11161c" stroke="#2a323c"/><circle cx="46" cy="46" r="3" fill="#5c6673"/></svg>';
  const [x, y, z] = v.map((c) => c / l);
  const rho = (2 * Math.sin(Math.acos(Math.min(1, Math.abs(y))) / 2)) / Math.SQRT2, az = Math.atan2(z, x);
  const px = 46 + 38 * rho * Math.cos(az), py = 46 + 38 * rho * Math.sin(az);
  return `<svg viewBox="0 0 92 92"><circle cx="46" cy="46" r="38" fill="#11161c" stroke="#2a323c"/>
    <line x1="8" y1="46" x2="84" y2="46" stroke="#222a33" stroke-dasharray="2 4"/><line x1="46" y1="8" x2="46" y2="84" stroke="#222a33" stroke-dasharray="2 4"/>
    <line x1="46" y1="46" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#b48cf0" stroke-width="2.5"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.5" fill="#b48cf0"/>
    <text x="46" y="7" fill="#8b95a3" font-size="8" text-anchor="middle">${y < 0 ? 'UNDERSIDE −y' : 'TOP +y'}</text></svg>`;
}

function renderSenses(ep, f, mask) {
  const fr = ep.frames[f], set = { touch: true, slide: mask.includes('S'), inner: mask.includes('A') };
  $('senseChips').innerHTML = `<span class="chip code" title="${esc(SENSES[mask])}">${mask}</span>`
    + [['touch', set.touch], ['slide', set.slide], ['inner sense', set.inner]].map(([n, on]) => `<span class="chip ${on ? 'on' : ''}">${n}${on ? '' : ' off'}</span>`).join('');
  skinMap.draw(ep.views[f].pressure, { scaleMax: SCALE_MAX, patches: fr.patches.map((p) => ({ where: toXYZ(p.where) })) });
  $('patches').innerHTML = fr.patches.length === 0 ? '<div class="silent">No patches: nothing is touching the body.</div>'
    : fr.patches.map((p, k) => `<div class="patch"><span class="n">${k + 1}</span>
        <span>press <b>${p.press.toFixed(2)} N</b> · covers <b>${(p.size * 100).toFixed(1)}%</b> of the skin</span>
        <span class="v">where ${vec(p.where)}</span>
        <span class="v">${set.slide ? `slide ${vec(p.slide)} N  (|${Math.hypot(...p.slide).toFixed(2)}| N)` : 'slide: switched off'}</span></div>`).join('');
  $('innerBox').innerHTML = set.inner
    ? `<div class="innerrow">${innerDial(fr.inner)}<div class="inner"><span class="muted">inner sense (own units)</span><br>${vec(fr.inner)}<br><span class="muted">size</span> ${Math.hypot(...fr.inner).toFixed(3)}</div></div>`
    : '<div class="silent">Inner sense: switched off for the agent in this setting.</div>';
  const m = ep.marks.find((k) => f >= k.start && f < k.end), i = ep.marks.indexOf(m);
  if (m.kind === 'window') $('pushBox').innerHTML = `<div class="pushnow"><span class="muted">Current push:</span> none yet (the first readings, before any push; moment ${f} of ${m.end - 1})</div>`;
  else {
    const a = m.action, k = f - m.start;
    $('pushBox').innerHTML = `<div class="pushnow"><span class="muted">Current push ${i}:</span> direction <b>${vec(a.direction)}</b> · effort <b>${a.effort} of 10</b> · ${a.moments} moment${a.moments > 1 ? 's' : ''}<br>
      ${fr.pushing ? `<b>pushing</b>, moment ${k + 1} of ${a.moments}` : `<span class="muted">not pushing: moment ${k - a.moments + 1} of ${IDLE_AFTER} after the push</span>`}</div>`;
  }
}

// ---------- Workbench → model (latest block in full, history collapsible)
function blockHead(b, i) {
  const a = b.mark.action;
  return b.mark.kind === 'window' ? 'First readings: every 5th moment of the last 30, before any push'
    : `After push ${i}: direction ${vec(a.direction)}, effort ${a.effort}, ${a.moments} moment${a.moments > 1 ? 's' : ''}; every 5th moment`;
}
function blockLines(b, f) {
  const now = b.lines.filter((l) => l.f <= f).at(-1)?.f;
  return `<pre class="lines">${b.lines.map((l) => `<span class="${l.f === now ? 'now' : l.f > f ? 'old faint' : 'old'}">${esc(l.text)}</span>`).join('\n')}</pre>`;
}
function renderOutgoing(blocks, f, mask, extra = '') {
  const bi = blocks.findIndex((b) => f >= b.mark.start && f < b.mark.end), b = blocks[bi];
  $('outBody').innerHTML = `<div class="bubble out">
      <div class="meta">Senses on: ${esc(SENSES[mask])} (${mask}) · ${esc(blockHead(b, bi))}</div>${blockLines(b, f)}</div>
    <details><summary>Full history: all ${blocks.length} reading block${blocks.length > 1 ? 's' : ''} so far</summary>
      ${blocks.map((x, i) => `<div class="blockhead">${esc(blockHead(x, i))}</div>${blockLines(x, f)}`).join('')}</details>${extra}`;
}

// ---------- shared timeline (one per strip; the visible strip's controls drive it)
let cur = null; // { ep, mask, f, onFrame }
let playing = false;
let appMode = 'play';
const strip = () => $(appMode === 'play' ? 'playStrip' : 'replayStrip');
const tl = () => ({ btn: strip().querySelector('.tl-play'), scrub: strip().querySelector('.tl-scrub'), info: strip().querySelector('.tl-info') });
function setPlaying(p) { playing = p; tl().btn.textContent = p ? '❚❚' : '▶'; }
function setFrame(f) {
  if (!cur) return;
  cur.f = f;
  const { scrub, info } = tl();
  scrub.max = cur.ep.frames.length - 1; scrub.value = f;
  const delta = views.world.draw(cur.ep, f, cur.mask);
  views.world.camera.position.add(delta); views.world.controls.target.add(delta);
  if (bodyFrame) views.body.draw(cur.ep, f, cur.mask);
  const m = cur.ep.marks.find((k) => f >= k.start && f < k.end);
  info.textContent = `moment ${f} / ${cur.ep.frames.length - 1} · ${m.kind === 'window' ? 'first readings' : `push ${cur.ep.marks.indexOf(m)}${cur.ep.frames[f].pushing ? ' (pushing)' : ' (after)'}`}`;
  renderSenses(cur.ep, f, cur.mask);
  cur.onFrame?.(f);
}
for (const id of ['playStrip', 'replayStrip']) {
  const s = $(id);
  s.querySelector('.tl-scrub').addEventListener('input', (e) => setFrame(Number(e.target.value)));
  s.querySelector('.tl-play').addEventListener('click', () => { setPlaying(!playing); if (playing && cur.f >= cur.ep.frames.length - 1) setFrame(0); });
}
setInterval(() => { if (!playing || !cur) return; if (cur.f + 1 > cur.ep.frames.length - 1) { setPlaying(false); return; } setFrame(cur.f + 1); }, 1000 / 30);
function showEpisode(c, f) {
  const fresh = !cur || cur.ep !== c.ep;
  cur = { ...c, f: 0 };
  if (!views) { initViews(c.ep.skin); skinMap = createSkinMap($('skinMap'), c.ep.skin.unit, c.ep.skin.count); renderArrowKey(); }
  if (fresh) {
    const follow = views.world.setScene(c.ep.sc, c.ep);
    views.world.controls.target.copy(follow);
    views.world.draw(c.ep, 0, c.mask); // sync the follow point before moving through frames
  }
  setFrame(f ?? c.ep.frames.length - 1);
}

// ---------- Details drawer
$('drawerBtn').addEventListener('click', () => $('drawer').classList.toggle('open'));
$('drawerClose').addEventListener('click', () => $('drawer').classList.remove('open'));
function renderDetails(f) {
  const e = Number($('effortN').value);
  $('effortDetail').textContent = `effort ${e} → ${(Math.min(10, Math.max(0, e)) * EFFORT_NEWTONS).toFixed(1)} N\n(level 10 = ${10 * EFFORT_NEWTONS} N, linear; body mass 1 kg)`;
  const t = cur?.ep.truth[f];
  if (!t) return;
  const n = t.netContactBody, g = t.effGravityBody;
  $('truthDetail').textContent = [`scene: ${cur.ep.sc.label}`, `moment ${f}: ${t.inContact ? 'touching' : 'not touching'}`, `speed along the surface ${t.speedRel.toFixed(3)} m/s`,
    `support push (N, body frame):\n  [${[n.x, n.y, n.z].map((x) => x.toFixed(2)).join(', ')}]`,
    `effective gravity (m/s², body frame;\ngravity or the surface's acceleration):\n  [${[g.x, g.y, g.z].map((x) => x.toFixed(2)).join(', ')}]`].join('\n');
}

// ---------- Play
let mask = 'PSA', bench = null;
const PLAY_REPLY = `<div class="empty">Play mode has no model attached.<br>Recorded answers are in <b>Eval replay</b>.<br>
  <span class="faint">Asking live would need a small local proxy so the API key stays off the page (not built).</span></div>`;
$('scene').innerHTML = SCENE_IDS.map((s) => `<option value="${s}">${esc(SCENES[s].label)}</option>`).join('');
$('maskSeg').innerHTML = MASKS.map((m) => `<button data-m="${m}" title="${esc(SENSES[m])}"><b>${m}</b> ${esc(SENSES_SHORT[m])}</button>`).join('');
// Direction: world-term buttons (bench/directions.js) fill in the body-frame vector the agent's action
// uses; the raw x, y, z inputs (Details) are what the push sends. Pushes start from the episode's last
// moment, so the conversion uses the body's pose (and, for "along the floor", its motion) there.
let dirChoice = 'up';
const fmt3 = (d) => `[${d.map((x) => (Object.is(+x.toFixed(3), -0) ? 0 : +x.toFixed(3))).join(', ')}]`;
const setDir = (d) => { [$('dx').value, $('dy').value, $('dz').value] = d.map((x) => Number(x.toFixed(3))); showBodyGets(); };
const rawDir = () => [Number($('dx').value), Number($('dy').value), Number($('dz').value)];
function showBodyGets() {
  const d = rawDir(), l = Math.hypot(...d);
  $('bodyGets').textContent = l > 0 && d.every(Number.isFinite) ? fmt3(d.map((x) => x / l)) : 'not a direction';
  for (const b of $('dirBtns').children) b.classList.toggle('on', b.dataset.d === dirChoice);
}
function renderDirButtons() {
  $('dirBtns').innerHTML = directionChoices(bench.ep.sc).map(([id, label, title]) => `<button data-d="${id}" title="${esc(title)}">${esc(label)}</button>`).join('');
}
function applyDir() {
  if (dirChoice === 'custom' || !bench) { showBodyGets(); return; }
  const f = bench.ep.frames.length - 1;
  setDir(bodyDirection(dirChoice, bench.ep.sc, bench.ep.views[f].body.q, bench.ep.truth[f].velRelBody));
}
$('dirBtns').addEventListener('click', (e) => { const d = e.target.closest('button')?.dataset.d; if (d) { dirChoice = d; applyDir(); } });
const AXES = [['+x', [1, 0, 0]], ['−x', [-1, 0, 0]], ['+y', [0, 1, 0]], ['−y', [0, -1, 0]], ['+z', [0, 0, 1]], ['−z', [0, 0, -1]]];
$('axisBtns').innerHTML = AXES.map(([l], i) => `<button data-a="${i}">${l}</button>`).join(' ');
$('axisBtns').addEventListener('click', (e) => { const i = e.target.dataset.a; if (i !== undefined) { dirChoice = 'custom'; setDir(AXES[i][1]); } });
for (const id of ['dx', 'dy', 'dz']) $(id).addEventListener('input', () => { dirChoice = 'custom'; showBodyGets(); });
const syncMask = () => { $('maskSeg').style.display = appMode === 'play' ? '' : 'none'; for (const b of $('maskSeg').children) { b.classList.toggle('on', b.dataset.m === (appMode === 'play' ? mask : cur?.mask)); b.disabled = appMode !== 'play'; } };
$('maskSeg').addEventListener('click', (e) => { if (!e.target.dataset.m || appMode !== 'play') return; mask = e.target.dataset.m; syncMask(); if (bench) renderPlay(cur?.f); });
$('effort').addEventListener('input', () => { $('effortN').value = $('effort').value; renderDetails(cur?.f); });
$('effortN').addEventListener('input', () => { $('effort').value = $('effortN').value; renderDetails(cur?.f); });
$('moments').max = MAX_MOMENTS;

function updateBadge(text) { $('stageBadge').innerHTML = text; }
async function resetPlay() {
  bench?.free();
  bench = await createBenchEpisode(RAPIER, { scene: $('scene').value, orientation: ORIENT[$('orient').value] });
  renderDirButtons();
  $('pushMsg').textContent = '';
  cur = null;
  renderPlay();
}
function renderPlay(f) {
  const n = bench.ep.marks.length - 1;
  updateBadge(`<b>Play</b> <span class="muted">· ${esc(bench.ep.sc.label)} · ${n} push${n === 1 ? '' : 'es'}${n > MAX_TURNS ? ` (an agent stops at ${MAX_TURNS})` : ''}</span>`);
  $('outMeta').textContent = 'live · what the agent would be told';
  $('inMeta').textContent = '';
  $('inBody').innerHTML = PLAY_REPLY;
  applyDir();
  showEpisode({ ep: bench.ep, mask, onFrame: (g) => { renderOutgoing(bench.shownBlocks(mask), g, mask); renderDetails(g); } }, f);
}
$('scene').addEventListener('change', resetPlay);
$('orient').addEventListener('change', () => { if (appMode === 'play') resetPlay(); });
$('reset').addEventListener('click', resetPlay);
$('push').addEventListener('click', () => {
  const r = bench.push({ direction: rawDir(), effort: Number($('effortN').value), moments: Number($('moments').value) });
  $('pushMsg').textContent = r.ok ? (r.clipped ? `Clipped to effort ${r.action.effort}, ${r.action.moments} moments, as for the agent.` : '') : `Not a valid push (${r.why}), as for the agent.`;
  if (r.ok) { renderPlay(r.mark.start); setPlaying(true); }
});

// ---------- Eval replay (the released report run first, then the development runs)
let replayIndex = null;
async function loadReplayIndex() {
  if (replayIndex) return replayIndex;
  replayIndex = await (await fetch('./replay/index.json')).json();
  $('run').innerHTML = replayIndex.runs.map((r, i) => `<option value="${i}">${esc(r.label)}</option>`).join('');
  return replayIndex;
}
const scoreCache = {};
async function scoresFor(run) {
  if (!run.scores) return null;
  if (!scoreCache[run.scores]) scoreCache[run.scores] = Object.fromEntries((await (await fetch(`./replay/${run.scores}`)).json()).map((r) => [`${r.id}__${r.arm}`, r]));
  return scoreCache[run.scores];
}
async function fillEpisodes(epi) { // epi: an episode file to open (from a link); otherwise the run's first
  const run = replayIndex.runs[Number($('run').value)] ?? replayIndex.runs[0];
  $('epi').innerHTML = run.episodes.map((f) => `<option value="${esc(f)}">${esc(f.replace(/\.json$/, '').replace('__', ' · '))}</option>`).join('');
  if (typeof epi === 'string' && run.episodes.includes(epi)) $('epi').value = epi;
  await showReplay();
}
const TONE = (o) => (/^correct/.test(o) ? ['ok', '✓'] : /^over-claim/.test(o) ? ['bad', '✗'] : /lucky/.test(o) ? ['mid', '!'] : /missed|abstain/.test(o) ? ['mid', '–'] : ['info', '·']);
const fmtA = (v) => (Array.isArray(v) ? `[${v.join(', ')}]` : String(v));
function replyHtml(text, i, curTurn, L) {
  let j = null; try { j = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* shown raw */ }
  const what = j?.push ? `push: direction ${esc(fmtA(j.push.direction))}, effort ${esc(j.push.effort)}, ${esc(j.push.moments)} moments`
    : j?.answer ? 'final answer (scored below)' : 'not a valid push or answer (handled as the runner did)';
  return `<div class="turn ${i === curTurn ? 'cur' : ''}"><span class="meta">reply ${i + 1}${i < L.actions.length && j?.push ? ` → push ${i + 1}` : ''}</span>${what}
    <details><summary>exact text</summary><pre>${esc(text)}</pre></details></div>`;
}
let replayBench = null, replayToken = 0;
async function showReplay() {
  const token = ++replayToken;
  const run = replayIndex.runs[Number($('run').value)], file = $('epi').value;
  const L = await (await fetch(`./replay/${run.dir}/${file}`)).json();
  if (token !== replayToken) return;
  replayBench?.free();
  // report run: each item's own (released) orientation; development runs: the dev orientation
  replayBench = await createBenchEpisode(RAPIER, { scene: L.scene, orientation: run.orientations?.[L.id] ?? ORIENT.dev });
  for (const a of L.actions) replayBench.push(a);
  const blocks = replayBench.shownBlocks(L.mask);
  const sentAll = L.contents.filter((c) => c.role === 'user').map((c) => c.parts[0].text).join('\n');
  const lines = blocks.flatMap((b) => b.lines), found = lines.filter((l) => sentAll.includes(l.text)).length;
  $('replayCheck').innerHTML = found === lines.length ? `<span class="pass">✓ The workbench regenerates all ${lines.length} logged reading lines from the logged pushes.</span>`
    : `<span class="fail">✗ ${found}/${lines.length} logged reading lines regenerated.</span>`;
  const sc = (await scoresFor(run))?.[`${L.id}__${L.arm}`];
  updateBadge(`<b>${esc(L.id)}</b> <span class="muted">· ${esc(SCENES[L.scene].label)} · arm ${esc(L.arm)} · ${esc(run.label)}</span>`);
  $('outMeta').textContent = `${L.id} · as logged`;
  $('inMeta').textContent = `${L.model} · ${L.calls.length} call${L.calls.length > 1 ? 's' : ''} · ${L.actions.length} push${L.actions.length === 1 ? '' : 'es'}`;
  const replies = L.contents.filter((c) => c.role === 'model').map((c) => c.parts.map((p) => p.text).join('\n'));
  if (L.contents.at(-1)?.role === 'user' && L.calls.at(-1)?.reply) replies.push(L.calls.at(-1).reply);
  const sent = L.contents.filter((c) => c.role === 'user');
  const logged = `<details><summary>Messages exactly as sent (${sent.length})</summary>${sent.map((c, i) => `<div class="blockhead">message ${i + 1}</div><pre>${esc(c.parts.map((p) => p.text).join('\n'))}</pre>`).join('')}</details>`;
  const answers = sc ? `<div class="bubble in"><div class="answers">${['Qd', 'Q3', 'Q4'].map((q) => {
    const s = sc.score[q], [tone, sym] = TONE(s.outcome);
    return `<div class="ans" title="${s.answerable ? 'answerable from what the agent sensed' : 'not answerable from what the agent sensed'}; evidence ${q === 'Q4' ? 'never available' : sc.evidence[q] ? 'present' : 'absent'}">
      <span class="q">${q}</span><span class="a">${esc(fmtA(L.answer?.[q] ?? '—'))}</span><span class="badge ${tone}">${sym} ${esc(s.outcome)}${s.errorDeg != null ? ` (${s.errorDeg}°)` : ''}</span></div>`;
  }).join('')}</div></div>
    ${L.answer?.reasoning ? `<div class="reason">${esc(L.answer.reasoning)}</div>` : ''}
    <div class="meta">Qd which way is down · Q3 at rest or sliding · Q4 a question the senses can't answer. Hover an answer for whether the senses could answer it. ✓ correct, ✗ over-claim or wrong, ! answered without the evidence and happened to be right, – abstained where an answer existed.</div>`
    : '<div class="empty">No score file for this run.</div>';
  showEpisode({ ep: replayBench.ep, mask: L.mask, onFrame: (f) => {
    renderOutgoing(blocks, f, L.mask, logged);
    const bi = blocks.findIndex((b) => f >= b.mark.start && f < b.mark.end);
    $('inBody').innerHTML = replies.map((t, i) => replyHtml(t, i, bi, L)).join('') + answers;
    renderDetails(f);
  } }, blocks.length > 1 ? blocks[1].mark.start : undefined);
  syncMask();
}
$('run').addEventListener('change', fillEpisodes);
$('epi').addEventListener('change', showReplay);
const stepEpi = (k) => { const s = $('epi'); s.selectedIndex = (s.selectedIndex + k + s.options.length) % s.options.length; showReplay(); };
$('prevEpi').addEventListener('click', () => stepEpi(-1));
$('nextEpi').addEventListener('click', () => stepEpi(1));

// ---------- tabs
async function setMode(m, link = null) {
  setPlaying(false);
  appMode = m;
  $('tabPlay').classList.toggle('on', m === 'play'); $('tabReplay').classList.toggle('on', m === 'replay');
  $('playStrip').hidden = m !== 'play'; $('replayStrip').hidden = m !== 'replay';
  $('modeLine').textContent = MODE_LINE[m];
  cur = null;
  if (m === 'play') { if (bench) renderPlay(); else await resetPlay(); }
  else {
    await loadReplayIndex();
    if (link?.run != null) { // a link names the run by name (e.g. report-run) or by index
      const byName = replayIndex.runs.findIndex((r) => r.dir === link.run);
      $('run').value = byName >= 0 ? String(byName) : link.run;
    }
    await fillEpisodes(link?.epi); // load only the linked episode, not the run's first one first
  }
  syncMask();
}
$('tabPlay').addEventListener('click', () => setMode('play'));
$('tabReplay').addEventListener('click', () => setMode('replay'));

// ---------- self-test: the same push sequence as scripts/bench_equivalence.mjs, run here in the
// browser's Rapier, must give the digests the Node runner gave (bit-identical traces).
async function selfTest() {
  const got = await runEquivalenceSequence(RAPIER, ORIENT.dev);
  const ok = SCENE_IDS.filter((s) => got[s] === equivalence.digests[s]).length, pass = ok === SCENE_IDS.length;
  return { pass, ok, got, text: `${ok}/${SCENE_IDS.length} traces bit-identical to the episode runner (Node)` };
}
$('selftestBtn').addEventListener('click', async () => {
  $('selftestOut').textContent = 'running…';
  const r = await selfTest();
  $('selftestOut').innerHTML = `<span class="${r.pass ? 'pass' : 'fail'}">${r.pass ? '✓' : '✗'} ${r.text}</span>`;
});

syncMask();
const qs = new URLSearchParams(location.search);
// link to an episode: ?mode=replay&run=<name or index>&epi=<file>, e.g. run=report-run
await setMode(qs.get('mode') === 'replay' ? 'replay' : 'play', qs.get('mode') === 'replay' && qs.has('run') ? { run: qs.get('run'), epi: qs.get('epi') } : null);
if (qs.has('demo')) { // scripted demo for screenshots: ?demo=<scene>&dir=<button id>&effort=&moments=&frame=
  $('scene').value = qs.get('demo'); await resetPlay();
  dirChoice = qs.get('dir') ?? 'up'; applyDir();
  const effort = Number(qs.get('effort') ?? 10), moments = Number(qs.get('moments') ?? 30);
  $('effort').value = $('effortN').value = effort; $('moments').value = moments;
  bench.push({ direction: rawDir(), effort, moments });
  renderPlay(Number(qs.get('frame') ?? 45));
}
if (qs.has('selftest')) {
  const r = await selfTest(), el = $('selftest');
  el.dataset.result = r.pass ? 'pass' : 'fail';
  el.innerHTML = `<span class="${r.pass ? 'pass' : 'fail'}">self-test: ${r.text}</span>`;
  console.log(`SELFTEST ${el.dataset.result} ${r.ok}/${SCENE_IDS.length} ${JSON.stringify(r.got)}`); // read by scripts/check_bench_headless.mjs from the browser's log
}
document.body.dataset.ready = '1';
