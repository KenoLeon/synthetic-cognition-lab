// Active Sensing browser bench: Play (push the body with exactly the agent's action) and Replay
// (logged development episodes). All physics and readings come from bench/engine.js, which uses the
// episode runner's own code. No model calls and no network requests except same-folder replay files.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadRapier } from '../src/rapier.js';
import { pressureRGB } from '../../gravity-from-touch/src/ui/skinmap.js';
import { createBenchEpisode, runEquivalenceSequence, SCENES, SCENE_IDS, MASKS, EFFORT_NEWTONS, MAX_TURNS } from './engine.js';
import devOrientation from './dev-orientation.json';
import equivalence from '../eval/bench/equivalence.json';

const RAPIER = await loadRapier();
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ORIENT = { dev: devOrientation.orientation, upright: { x: 0, y: 0, z: 0, w: 1 } };
const MASK_TEXT = { P: 'pressure only', PA: 'pressure + inner sense', PSA: 'pressure + slide + inner sense' };

// ---------- 3D view (body frame: the sphere stays put, the world's pushes are drawn on it)
const view = $('view');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(window.devicePixelRatio);
view.appendChild(renderer.domElement);
const scene3 = new THREE.Scene();
scene3.background = new THREE.Color(0x0e1115);
const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 100);
camera.position.set(2.2, 1.6, 2.6);
const controls = new OrbitControls(camera, renderer.domElement);
scene3.add(new THREE.AmbientLight(0xffffff, 0.7));
const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(3, 4, 2); scene3.add(sun);
const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 32), new THREE.MeshStandardMaterial({ color: 0x2a3340, transparent: true, opacity: 0.55, roughness: 0.8 }));
scene3.add(sphere);
for (const [d, c] of [[[1, 0, 0], 0xe0645c], [[0, 1, 0], 0x4caf7a], [[0, 0, 1], 0x6da7ec]]) {
  scene3.add(new THREE.ArrowHelper(new THREE.Vector3(...d), new THREE.Vector3(0, 0, 0), 0.8, c, 0.08, 0.05));
}
const dyn = new THREE.Group(); scene3.add(dyn);
const arrow = (from, dir, len, color) => {
  const v = new THREE.Vector3(...dir); if (!(v.length() > 1e-9) || !(len > 1e-3)) return;
  dyn.add(new THREE.ArrowHelper(v.normalize(), new THREE.Vector3(...from), len, color, Math.min(0.12, len * 0.3), Math.min(0.07, len * 0.2)));
};
function resize() { const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(view);
(function loop() { requestAnimationFrame(loop); controls.update(); renderer.render(scene3, camera); })();

function drawFrame(ep, f, mask) {
  dyn.clear();
  const fr = ep.frames[f]; if (!fr) return;
  for (const p of fr.patches) {
    const c = pressureRGB(p.press, 15) ?? [80, 90, 100];
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.06 + 0.6 * Math.sqrt(p.size), 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(`rgb(${c.join(',')})`), side: THREE.DoubleSide }));
    const w = new THREE.Vector3(...p.where);
    disc.position.copy(w.clone().multiplyScalar(0.505)); disc.lookAt(w.clone().multiplyScalar(2)); dyn.add(disc);
    if (mask.includes('S')) arrow(p.where.map((x) => x * 0.52), p.slide, Math.min(1, Math.hypot(...p.slide) / 10), 0xd8a646);
  }
  if (mask.includes('A')) arrow([0, 0, 0], fr.inner, Math.min(1.2, Math.hypot(...fr.inner) / 8), 0xb48cf0);
  const m = ep.marks.find((k) => f >= k.start && f < k.end);
  if (m?.action && fr.pushing) { const d = m.action.direction; arrow(d.map((x) => -0.9 * x / Math.hypot(...d)), d, 0.25 + 0.04 * m.action.effort, 0xe8833a); }
}

// ---------- shared timeline
let cur = null; // { ep, mask, blocks?, onFrame? }
let playing = false;
const scrub = $('scrub');
function setFrame(f) {
  if (!cur) return;
  scrub.value = f;
  drawFrame(cur.ep, f, cur.mask);
  const m = cur.ep.marks.find((k) => f >= k.start && f < k.end);
  const label = m.kind === 'window' ? 'first readings' : `push ${cur.ep.marks.indexOf(m)}${cur.ep.frames[f].pushing ? ' (pushing)' : ' (after)'}`;
  $('frameInfo').textContent = `frame ${f} / ${cur.ep.frames.length - 1} · ${label}`;
  cur.onFrame?.(f);
}
scrub.addEventListener('input', () => setFrame(Number(scrub.value)));
$('playBtn').addEventListener('click', () => { playing = !playing; $('playBtn').textContent = playing ? '❚❚' : '▶'; if (playing && Number(scrub.value) >= Number(scrub.max)) setFrame(0); });
setInterval(() => { if (!playing || !cur) return; const f = Number(scrub.value) + 1; if (f > Number(scrub.max)) { playing = false; $('playBtn').textContent = '▶'; return; } setFrame(f); }, 1000 / 30);
function showEpisode(c, toEnd = true) { cur = c; scrub.max = c.ep.frames.length - 1; setFrame(toEnd ? c.ep.frames.length - 1 : 0); }

function blocksHtml(blocks, f) {
  return blocks.map((b, i) => {
    const a = b.mark.action;
    const head = b.mark.kind === 'window' ? 'First readings (every 5th moment of the last 30, before any push)'
      : `Push ${i}: direction [${a.direction.join(', ')}], effort ${a.effort}, ${a.moments} moment${a.moments > 1 ? 's' : ''}. What it felt, every 5th moment:`;
    return `<div class="msg user"><div class="who">${esc(head)}</div><pre>${b.lines.map((l) => (l.f === f ? `<b style="color:var(--ink)">${esc(l.text)}</b>` : `<span class="muted">${esc(l.text)}</span>`)).join('\n')}</pre></div>`;
  }).join('');
}

// ---------- Play
let mask = 'PSA', bench = null;
$('scene').innerHTML = SCENE_IDS.map((s) => `<option value="${s}">${esc(SCENES[s].label)}</option>`).join('');
$('maskSeg').innerHTML = MASKS.map((m) => `<button data-m="${m}" title="${MASK_TEXT[m]}">${m}</button>`).join('');
const PRESETS = [['+x', [1, 0, 0]], ['−x', [-1, 0, 0]], ['+y', [0, 1, 0]], ['−y', [0, -1, 0]], ['+z', [0, 0, 1]], ['−z', [0, 0, -1]]];
$('presets').innerHTML = PRESETS.map(([l], i) => `<button data-p="${i}">${l}</button>`).join(' ') + ' <button id="awayBtn" title="straight away from the touch patch, as read from the first reading">away from patch</button>';
$('presets').addEventListener('click', (e) => {
  const i = e.target.dataset.p; let d = null;
  if (i !== undefined) d = PRESETS[i][1];
  else if (e.target.id === 'awayBtn') { const p = bench?.ep.frames[29].patches[0]; if (p) d = p.where.map((x) => -x); }
  if (d) [$('dx').value, $('dy').value, $('dz').value] = d.map((x) => Number(x.toFixed(3)));
});
const syncMask = () => { for (const b of $('maskSeg').children) b.classList.toggle('on', b.dataset.m === mask); };
$('maskSeg').addEventListener('click', (e) => { if (!e.target.dataset.m) return; mask = e.target.dataset.m; syncMask(); if (cur && appMode === 'play') { cur.mask = mask; renderPlay(); } });
$('effort').addEventListener('input', () => { $('effortN').value = $('effort').value; details(); });
$('effortN').addEventListener('input', () => { $('effort').value = $('effortN').value; details(); });
$('showDetails').addEventListener('change', () => { $('details').style.display = $('showDetails').checked ? 'block' : 'none'; details(); });

function details(f = Number(scrub.value)) {
  if (!$('showDetails').checked) return;
  const e = Number($('effortN').value);
  const lines = [`effort ${e} → ${(Math.min(10, Math.max(0, e)) * EFFORT_NEWTONS).toFixed(1)} N (level 10 = ${10 * EFFORT_NEWTONS} N, linear; mass 1 kg)`];
  const t = cur?.ep.truth[f];
  if (t) {
    const n = t.netContactBody, g = t.effGravityBody;
    lines.push(`scene: ${cur.ep.sc.label}`, `frame ${f}: ${t.inContact ? 'touching' : 'not touching'}, speed along the surface ${t.speedRel.toFixed(3)} m/s`,
      `support push (N, body frame): [${[n.x, n.y, n.z].map((x) => x.toFixed(2)).join(', ')}]`,
      `effective gravity (m/s², body frame; gravity or the surface's acceleration): [${[g.x, g.y, g.z].map((x) => x.toFixed(2)).join(', ')}]`);
  }
  $('details').textContent = lines.join('\n');
}
async function resetPlay() {
  bench?.free();
  bench = await createBenchEpisode(RAPIER, { scene: $('scene').value, orientation: ORIENT[$('orient').value] });
  $('pushMsg').textContent = '';
  renderPlay(false);
}
function renderPlay(toEnd = true) {
  const n = bench.ep.marks.length - 1;
  $('turns').textContent = `${n} push${n === 1 ? '' : 'es'} so far${n > MAX_TURNS ? ` (an agent stops at ${MAX_TURNS})` : ''}`;
  showEpisode({ ep: bench.ep, mask, onFrame: (f) => { $('textBody').innerHTML = `<h2>What the agent would be told (${esc(MASK_TEXT[mask])})</h2>` + blocksHtml(bench.shownBlocks(mask), f); details(f); } }, toEnd);
}
$('scene').addEventListener('change', resetPlay);
$('orient').addEventListener('change', resetPlay);
$('reset').addEventListener('click', resetPlay);
$('push').addEventListener('click', () => {
  const r = bench.push({ direction: [Number($('dx').value), Number($('dy').value), Number($('dz').value)], effort: Number($('effortN').value), moments: Number($('moments').value) });
  $('pushMsg').textContent = r.ok ? (r.clipped ? `clipped to effort ${r.action.effort}, ${r.action.moments} moments, as for the agent` : '') : `not a valid push (${r.why}), as for the agent`;
  if (r.ok) { renderPlay(false); setFrame(r.mark.start); playing = true; $('playBtn').textContent = '❚❚'; }
});

// ---------- Replay (development runs; the report run waits for Keno's release go)
let replayIndex = null;
async function loadReplayIndex() {
  if (replayIndex) return replayIndex;
  replayIndex = await (await fetch('./replay/index.json')).json();
  $('run').innerHTML = replayIndex.runs.map((r, i) => `<option value="${i}">${esc(r.label)}</option>`).join('')
    + `<option disabled>${esc(replayIndex.reportRun.label)}</option>`;
  return replayIndex;
}
const scoreCache = {};
async function scoresFor(run) {
  if (!run.scores) return null;
  if (!scoreCache[run.scores]) scoreCache[run.scores] = Object.fromEntries((await (await fetch(`./replay/${run.scores}`)).json()).map((r) => [`${r.id}__${r.arm}`, r]));
  return scoreCache[run.scores];
}
async function fillEpisodes() {
  const run = replayIndex.runs[Number($('run').value)];
  $('epi').innerHTML = run.episodes.map((f) => `<option value="${esc(f)}">${esc(f.replace(/\.json$/, '').replace('__', ' · '))}</option>`).join('');
  await showReplay();
}
let replayBench = null;
async function showReplay() {
  const run = replayIndex.runs[Number($('run').value)], file = $('epi').value;
  const L = await (await fetch(`./replay/${run.dir}/${file}`)).json();
  replayBench?.free();
  replayBench = await createBenchEpisode(RAPIER, { scene: L.scene, orientation: ORIENT.dev });
  for (const a of L.actions) replayBench.push(a);
  const blocks = replayBench.shownBlocks(L.mask);
  const sentAll = L.contents.filter((c) => c.role === 'user').map((c) => c.parts[0].text).join('\n');
  const lines = blocks.flatMap((b) => b.lines), found = lines.filter((l) => sentAll.includes(l.text)).length;
  $('replayCheck').innerHTML = found === lines.length ? `<span class="pass">✓</span> the bench regenerates all ${lines.length} logged reading lines from the logged pushes`
    : `<span class="fail">✗</span> ${found}/${lines.length} logged reading lines regenerated`;
  const sc = (await scoresFor(run))?.[`${L.id}__${L.arm}`];
  const fmt = (v) => (Array.isArray(v) ? `[${v.join(', ')}]` : String(v));
  $('scoreBox').innerHTML = `<p class="note">${esc(L.scene)} · ${esc(L.mask)} (${esc(MASK_TEXT[L.mask])}) · arm ${esc(L.arm)} · ${L.actions.length} push${L.actions.length === 1 ? '' : 'es'} · model ${esc(L.model)}</p>`
    + (sc ? `<table><tr><th>Q</th><th>answer</th><th>score</th><th>evidence</th></tr>${['Qd', 'Q3', 'Q4'].map((q) => `<tr><td>${q}</td><td>${esc(fmt(L.answer?.[q] ?? '—'))}</td><td>${esc(sc.score[q].outcome)}${sc.score[q].errorDeg != null ? ` (${sc.score[q].errorDeg}°)` : ''}</td><td>${q === 'Q4' ? 'never' : sc.evidence[q] ? 'yes' : 'no'}</td></tr>`).join('')}</table>`
      : '<p class="note">no score file for this run</p>');
  const msgs = L.contents.map((c) => `<div class="msg ${c.role}"><div class="who">${c.role === 'user' ? 'sent to the model' : 'model reply'}</div><pre>${esc(c.parts.map((p) => p.text).join('\n'))}</pre></div>`).join('');
  const lastReply = L.calls.at(-1)?.reply;
  const tail = L.contents.at(-1)?.role === 'user' && lastReply ? `<div class="msg model"><div class="who">model reply</div><pre>${esc(lastReply)}</pre></div>` : '';
  showEpisode({ ep: replayBench.ep, mask: L.mask, onFrame: (f) => {
    $('textBody').innerHTML = `<h2>Shown readings at this frame</h2>${blocksHtml(blocks, f)}<h2 style="margin-top:12px">Messages exactly as logged</h2>${msgs}${tail}`;
  } });
}
$('run').addEventListener('change', fillEpisodes);
$('epi').addEventListener('change', showReplay);

// ---------- tabs
let appMode = 'play';
async function setMode(m) {
  appMode = m;
  $('tabPlay').classList.toggle('on', m === 'play'); $('tabReplay').classList.toggle('on', m === 'replay');
  $('playPanel').hidden = m !== 'play'; $('replayPanel').hidden = m !== 'replay';
  if (m === 'play') { if (bench) renderPlay(false); else await resetPlay(); }
  else { await loadReplayIndex(); await fillEpisodes(); }
}
$('tabPlay').addEventListener('click', () => setMode('play'));
$('tabReplay').addEventListener('click', () => setMode('replay'));

syncMask();
const qs = new URLSearchParams(location.search);
await setMode(qs.get('mode') === 'replay' ? 'replay' : 'play');
if (qs.has('demo')) { // scripted demo for screenshots: push straight away from the patch at full effort
  $('scene').value = qs.get('demo'); await resetPlay();
  const p = bench.ep.frames[29].patches[0];
  if (p) bench.push({ direction: p.where.map((x) => -x), effort: 10, moments: 30 });
  renderPlay(false); setFrame(45);
}

// ---------- self-test: the same push sequence as scripts/bench_equivalence.mjs, run here in the
// browser's Rapier, must give the digests the Node runner gave (bit-identical traces).
if (qs.has('selftest')) {
  const got = await runEquivalenceSequence(RAPIER, ORIENT.dev);
  const ok = SCENE_IDS.filter((s) => got[s] === equivalence.digests[s]).length;
  const el = $('selftest');
  el.dataset.result = ok === SCENE_IDS.length ? 'pass' : 'fail';
  el.innerHTML = `<span class="${ok === SCENE_IDS.length ? 'pass' : 'fail'}">self-test: ${ok}/${SCENE_IDS.length} traces bit-identical to the episode runner (Node)</span>`;
  console.log(`SELFTEST ${el.dataset.result} ${ok}/${SCENE_IDS.length} ${JSON.stringify(got)}`); // read by scripts/check_bench_headless.mjs from the browser's log
}
document.body.dataset.ready = '1';
