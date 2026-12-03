// Second-orientation Rapier spot check (brief of 2026-12-02, task 3; design.md amendment 3). Same method
// as scripts/b4_rapier_counter.mjs, on an orientation other than dev: each counter-world the evidence check
// finds (one B4 pass, 3000 starts) is rebuilt in Rapier with the same pushes and scored against the
// readings with the check's own matching; each episode's true world is rebuilt too (builder check).
// Orientation: seed 777, orientation 1 (on the used-orientation list, so it is ≥ 5° from every
// held-out orientation by construction). Also: the full B4 evidence check (12000/6000 starts) on the
// scripted-push episodes at this orientation, to see whether the scripted pushes give evidence off dev.
// The Rapier rebuild (quatFromMatrix, rapierWorld) is copied verbatim from b4_rapier_counter.mjs,
// which is left unchanged.  No model calls.
//   node scripts/rapier_second_orientation.mjs   (writes eval/scripted/rapier-second-orientation.md and .json)
import { writeFileSync, mkdirSync } from 'node:fs';
import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, startTruth, truthParams, readFrame, INNER_GAIN, IDLE_AFTER, WINDOW, FLOOR_HALF } from '../src/scenes.js';
import { buildObs, llmSampleIdx, evidenceOnce, evidenceFor, evaluate, BASE_RANGES } from '../src/evidence.js';
import { randomActions } from '../src/policies.js';
import { windowIdx, turnIdx, scriptedActions } from '../src/runner.js';
import { itemsFromSeed, needsPush } from '../src/items.js';
import { vec } from '../src/model.js';
import { createSim, SPHERE_RADIUS } from '../../gravity-from-touch/src/sim.js';
import { createSkin } from '../../gravity-from-touch/src/skin.js';
import { rotate } from '../../gravity-from-touch/src/workbench/quat.js';

const { dot, sub, mul, len, unit } = vec;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const tang = (a, n) => sub(a, mul(n, dot(a, n)));
const perp = (n) => unit(tang(Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], n));

// rotation matrix (columns) → quaternion {x,y,z,w}
function quatFromMatrix(m) { // m[r][c]
  const tr = m[0][0] + m[1][1] + m[2][2];
  let x, y, z, w;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = s / 4; x = (m[2][1] - m[1][2]) / s; y = (m[0][2] - m[2][0]) / s; z = (m[1][0] - m[0][1]) / s; }
  else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; w = (m[2][1] - m[1][2]) / s; x = s / 4; y = (m[0][1] + m[1][0]) / s; z = (m[0][2] + m[2][0]) / s; }
  else if (m[1][1] > m[2][2]) { const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; w = (m[0][2] - m[2][0]) / s; x = (m[0][1] + m[1][0]) / s; y = s / 4; z = (m[1][2] + m[2][1]) / s; }
  else { const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2; w = (m[1][0] - m[0][1]) / s; x = (m[0][2] + m[2][0]) / s; y = (m[1][2] + m[2][1]) / s; z = s / 4; }
  const l = Math.hypot(x, y, z, w); return { x: x / l, y: y / l, z: z / l, w: w / l };
}

// Build one counter-world in Rapier and return per-frame records in the closed-form model's terms.
async function rapierWorld(RAPIER, world, fit, actions) {
  const n = world.n, g = len(world.Gv);
  const gn = -dot(world.Gv, n), gtv = tang(world.Gv, n);
  const tiltDeg = Math.atan2(len(gtv), gn) * 180 / Math.PI;
  const a = tiltDeg * Math.PI / 180;
  // world frame (Gravity from Touch floor): normal (−sin a, cos a, 0), gravity (0, −g, 0)
  const nW = [-Math.sin(a), Math.cos(a), 0];
  const dW = len(tang([0, -1, 0], nW)) > 1e-9 ? unit(tang([0, -1, 0], nW)) : [1, 0, 0];
  const dB = len(gtv) > 1e-9 ? unit(gtv) : perp(n);
  const cW = cross(nW, dW), cB = cross(n, dB);
  // M = W · Bᵀ maps body vectors to world vectors
  const M = [0, 1, 2].map((r) => [0, 1, 2].map((c) => nW[r] * n[c] + dW[r] * dB[c] + cW[r] * cB[c]));
  const q = quatFromMatrix(M);
  const mass = fit.mass;
  const sim = createSim(RAPIER, { mode: 'floor', gravity: g, tiltDeg, mass, bodyRotation: q, floorSize: FLOOR_HALF, floorFriction: world.mu });
  sim.sphere.setFriction(world.mu);
  const skin = createSkin({ radius: SPHERE_RADIUS });
  for (let i = 0; i < 300; i++) sim.step();
  const settleSpeed = len(Object.values(sim.sphereBody.linvel()));
  if (world.cls === 'slide') { const v = rotate(q, { x: world.v0[0], y: world.v0[1], z: world.v0[2] }); sim.sphereBody.setLinvel(v, true); }
  else sim.sphereBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
  const frames = [];
  const run = (k) => { for (let i = 0; i < k; i++) frames.push(readFrame(skin, sim.step())); };
  run(WINDOW);
  for (const act of actions) {
    const d = act.direction, l = Math.hypot(...d);
    if (act.effort > 0 && l > 0) sim.push({ x: d[0] / l, y: d[1] / l, z: d[2] / l }, act.effort * world.k * mass, act.moments);
    run(act.moments + IDLE_AFTER);
  }
  sim.free();
  const pred = frames.map((fr) => {
    const press = fr.patches.reduce((s, p) => s + p.press, 0);
    const slide = fr.patches.reduce((s, p) => [s[0] + p.slide[0], s[1] + p.slide[1], s[2] + p.slide[2]], [0, 0, 0]);
    return { contact: fr.patches.length > 0, cn: press / mass, ft: mul(slide, 1 / mass), ap: mul(fr.inner, 1 / INNER_GAIN) };
  });
  return { pred, tiltDeg, settleSpeed };
}

const RAPIER = await loadRapier();
const SEED = 777, O = 1;
const items = Object.fromEntries(itemsFromSeed(SEED, 3, 'spot').filter((it) => it.orientationIndex === O).map((it) => [it.id, it]));
const sample = [];
for (const id of ['flat_o1_PSA', 'tilt40slide_o1_PA', 'tilt50slide_o1_PA', 'wallA_o1_PSA', 'tilt40slide_o1_PSA', 'flat_o1_PA']) sample.push({ name: `no action ${id}`, item: items[id], actions: [], kind: 'noaction' });
for (const [id, s] of [['flat_o1_PA', 11], ['tilt50slide_o1_PSA', 12], ['wallA_o1_PA', 13], ['tilt40slide_o1_PSA', 14]]) sample.push({ name: `random single push ${id} s${s}`, item: items[id], actions: randomActions(s).slice(0, 1), kind: 'random' });
for (const it of Object.values(items).filter(needsPush)) sample.push({ name: `scripted ${it.id}`, item: it, actions: null, kind: 'scripted' });

const rows = [], scripted = [];
for (const p of sample) {
  const ep = await createEpisodeSim(RAPIER, { scene: p.item.scene, orientation: p.item.orientation });
  if (p.kind === 'scripted') p.actions = scriptedActions(ep);
  for (const a of p.actions) ep.act(a);
  const idx = p.kind === 'random' ? llmSampleIdx(ep.marks) : [...windowIdx(), ...ep.marks.filter((m) => m.kind === 'turn').flatMap(turnIdx)];
  const obs = buildObs(ep.frames, ep.marks, p.item.mask, idx);
  const st = startTruth(ep), truth = { Q3: st.Q3, Qd: st.Qd, params: truthParams(ep) };
  const ev = evidenceOnce(obs, truth, { starts: 3000, seed: 1, boundary: true });
  {
    const tw = { n: obs.n, Gv: truth.params.Gv, mu: 1, k: 2, v0: st.Q3 === 'sliding' ? truth.params.v0 : [0, 0, 0], cls: st.Q3 === 'sliding' ? 'slide' : 'rest' };
    const rw = await rapierWorld(RAPIER, tw, { mass: 1 }, p.actions);
    const r = evaluate(tw, obs, BASE_RANGES, { pred: rw.pred }).max;
    rows.push({ name: p.name, q: 'true world (builder check)', counter: false, builder: true, rapierResidual: +r.toFixed(3), pass: r <= 1 });
  }
  for (const q of ['Q3', 'Qd']) {
    const cw = ev[q]._counterWorld;
    if (!cw) { rows.push({ name: p.name, q, counter: false }); continue; }
    const closed = evaluate(cw.world, obs, BASE_RANGES).max;
    const rw = await rapierWorld(RAPIER, cw.world, cw.fit, p.actions);
    const rap = evaluate(cw.world, obs, BASE_RANGES, { pred: rw.pred }).max;
    rows.push({ name: p.name, q, counter: true, world: ev[q].counter, closedResidual: +closed.toFixed(3), rapierResidual: +rap.toFixed(3), rapierTiltDeg: +rw.tiltDeg.toFixed(2), settleSpeed: +rw.settleSpeed.toExponential(1), pass: rap <= 1 });
  }
  if (p.kind === 'scripted') {
    const full = evidenceFor(obs, truth);  // default B4 check
    const cells = p.item.mask === 'PA' ? ['Q3', 'Qd'] : ['Q3'];
    scripted.push({ id: p.item.id, cells: cells.map((q) => ({ q, evidence: full[q].answerable, disagree: !!full[q].disagree })) });
  }
  ep.free();
  console.log(rows.filter((r) => r.name === p.name).map((r) => `${r.name} ${r.q}: ${r.builder ? `builder rapier ${r.rapierResidual} ${r.pass ? 'PASS' : 'FAIL'}` : r.counter ? `closed ${r.closedResidual} rapier ${r.rapierResidual} ${r.pass ? 'PASS' : 'FAIL'}` : 'no counter-world'}`).join('\n'));
}
const C = rows.filter((r) => r.counter), B = rows.filter((r) => r.builder);
const sc = scripted.flatMap((s) => s.cells.map((c) => ({ id: s.id, ...c })));
const L = ['# Second-orientation Rapier spot check', '', `Generated by \`scripts/rapier_second_orientation.mjs\` (${new Date().toISOString().slice(0, 10)}). Orientation: seed ${SEED}, orientation ${O} (not dev; on the used-orientation list, so not a held-out orientation). Same method as \`eval/b4/rapier-counter.md\`: each counter-world found by one B4 pass (3000 starts) is rebuilt in Rapier with the same pushes and scored with the check's own matching; residual ≤ 1 means Rapier reproduces the readings within the frozen tolerance. No model calls.`, ''];
L.push(`**Worlds rebuilt in Rapier: ${C.length + B.length}. Counter-worlds reproduced: ${C.filter((r) => r.pass).length} of ${C.length}. True worlds (builder check) reproduced: ${B.filter((r) => r.pass).length} of ${B.length}.**`, '');
L.push(`**Scripted pushes at this orientation (full B4 check, 12000 and 6000 starts):** evidence on ${sc.filter((c) => c.evidence).length} of ${sc.length} action-answerable cells${sc.some((c) => !c.evidence) ? ` (no evidence: ${sc.filter((c) => !c.evidence).map((c) => `${c.id} ${c.q}${c.disagree ? ' (counts disagreed)' : ''}`).join(', ')})` : ''}.`, '');
L.push('| Episode | Question | counter-world (state, g, tilt, μ, k, start speed, mass, gain; found by) | closed-form residual | Rapier residual | pass |', '|---|---|---|---|---|---|');
for (const r of rows) L.push(r.builder ? `| ${r.name} | true world (builder check) | | | ${r.rapierResidual} | ${r.pass ? 'yes' : '**no**'} |` : r.counter ? `| ${r.name} | ${r.q} | ${r.world.cls}, g ${r.world.g}, tilt ${r.world.tiltDeg}°, μ ${r.world.mu}, k ${r.world.k}, v ${r.world.speed0}, m ${r.world.mass}, gain ${r.world.gain}; ${r.world.via} | ${r.closedResidual} | ${r.rapierResidual} | ${r.pass ? 'yes' : '**no**'} |` : `| ${r.name} | ${r.q} | none found (flag: evidence) | | | |`);
mkdirSync('eval/scripted', { recursive: true });
writeFileSync('eval/scripted/rapier-second-orientation.md', L.join('\n') + '\n');
writeFileSync('eval/scripted/rapier-second-orientation.json', JSON.stringify({ seed: SEED, orientation: O, rows, scripted }, null, 1));
console.log(L.slice(0, 6).join('\n'));
process.exit(C.every((r) => r.pass) && B.every((r) => r.pass) ? 0 : 1);
