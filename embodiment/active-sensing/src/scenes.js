// Active Sensing scenes and the episode engine (simulator side). Reuses the Gravity from Touch
// simulator unchanged (../gravity-from-touch/src/sim.js); scene-specific setup lives here.
//
// Scenes (design.md, with A11 and B1):
//   flat         flat floor, g = 9.81, at rest
//   tilt40slide  40° tilt, μ = 1, sliding straight downhill at 4 m/s when released (A11)
//   tilt50slide  50° tilt, μ = 1, sliding (tan 50° > μ)
//   wallA        zero gravity for the body; a 10^7 kg wall accelerating at g carries it (B1)
//   zeroG        zero gravity, no contact
// Units: m, kg, s, N. Mass 1 kg. Floors and the wall are 400 m half-size (probe 1d).

import { createSim, SPHERE_RADIUS } from '../../gravity-from-touch/src/sim.js';
import { createSkin } from '../../gravity-from-touch/src/skin.js';
import { buildObservation } from '../../gravity-from-touch/src/observe.js';
import { patchesFromObservation, INNER_GAIN } from '../../gravity-from-touch/src/llm.js';
import { rotateInverse } from '../../gravity-from-touch/src/workbench/quat.js';

export { INNER_GAIN };
export const FLOOR_HALF = 400;
export const EFFORT_NEWTONS = 2;  // level 10 = 20 N, linear (Keno, 2026-10-11); hidden from the agent
export const MAX_MOMENTS = 30;    // longest push
export const IDLE_AFTER = 30;     // idle frames after every push
export const WINDOW = 30;         // first readings
export const MAX_TURNS = 6;
export const G = 9.81;

export const SCENES = {
  flat: { label: 'flat floor (rest)', mode: 'floor', tiltDeg: 0, gravity: G, settle: 300 },
  tilt40slide: { label: '40° tilt, sliding start', mode: 'floor', tiltDeg: 40, gravity: G, settle: 300, slideStart: { speed: 4, frames: 15 } },
  tilt50slide: { label: '50° tilt (sliding)', mode: 'floor', tiltDeg: 50, gravity: G, settle: 30 },
  wallA: { label: 'wall A (accelerating surface, zero g)', mode: 'wallA', gravity: G, settle: 300, heavyWall: true },
  zeroG: { label: 'zero g, no contact', mode: 'free', gravity: 0, settle: 30 },
};
export const SCENE_IDS = Object.keys(SCENES);
export const MASKS = ['P', 'PA', 'PSA'];

const r3 = (v) => { const x = Number(v.toFixed(3)); return Object.is(x, -0) ? 0 : x; };
const v3 = (v) => [r3(v.x), r3(v.y), r3(v.z)];

// One agent-facing reading per frame: touch patches (where, press, slide, size) and the inner sense
// (accelerometer × hidden gain), all body frame, rounded to 3 decimals as shown to the agent. Masks
// are applied at render time; every channel is kept here.
export function readFrame(skin, raw) {
  const touch = skin.read(raw);
  const obs = buildObservation([{ pressure: touch.pressure, shear: touch.shear, accel: raw.accel }], { mask: 'PSA', K: 1 });
  const patches = patchesFromObservation(obs).map((p) => ({ where: v3(p.where), press: r3(p.press), slide: v3(p.slide), size: r3(p.size) }));
  return { patches, inner: v3({ x: raw.accel.x * INNER_GAIN, y: raw.accel.y * INNER_GAIN, z: raw.accel.z * INNER_GAIN }) };
}

// Scorer-side truth for one frame (never shown to the agent).
function truthFrame(sim, raw) {
  const q = raw.bodyRot;
  const contactForce = raw.contacts.reduce((a, c) => a + c.force, 0);
  const net = rotateInverse(q, raw.netContactForce);
  const vw = sim.sphereBody.linvel();
  let vrel = vw;
  if (sim.wallBody) { const w = sim.wallBody.linvel(); vrel = { x: vw.x - w.x, y: vw.y - w.y, z: vw.z - w.z }; }
  return {
    inContact: contactForce > 0,
    netContactBody: net,              // total support push on the body (N), body frame
    velRelBody: rotateInverse(q, vrel),
    speedRel: Math.hypot(vrel.x, vrel.y, vrel.z),
    gravityBody: rotateInverse(q, raw.gravityWorld),
    normalBody: raw.contacts.length ? rotateInverse(q, raw.contacts[0].normal) : null,
    // effective gravity (field minus surface acceleration), body frame: what a free body would do
    // relative to the surface. Wall A: the wall accelerates at g along world +x.
    effGravityBody: sim.wallBody ? rotateInverse(q, { x: -G, y: 0, z: 0 }) : rotateInverse(q, raw.gravityWorld),
    accelBody: raw.accel,
  };
}

// The episode simulator. Deterministic: the sim steps only when the agent acts (probe 1b), so an
// interrupted episode resumes by replaying its logged actions.
// recordView (browser workbench only): also keep, per frame, the world poses and the per-taxel
// pressure for drawing. Read after the frame's sensing, in a separate array (views) that is not part
// of frames, truth or marks, so traces are unchanged (scripts/bench_equivalence.mjs checks this).
export async function createEpisodeSim(RAPIER, { scene, orientation, recordView = false }) {
  const sc = SCENES[scene];
  if (!sc) throw new Error(`unknown scene ${scene}`);
  const sim = createSim(RAPIER, { mode: sc.mode, gravity: sc.gravity, tiltDeg: sc.tiltDeg ?? 0, bodyRotation: orientation, floorSize: FLOOR_HALF });
  const skin = createSkin({ radius: SPHERE_RADIUS });
  if (sc.heavyWall) {
    // B1: a 10^7 kg wall accelerated at g by a field that acts on the wall only (the body's gravity
    // scale is 0, and the sim's inner sense and shear bookkeeping already use zero gravity in wall
    // modes). The body's pushes can't change the wall's motion: a heavy elevator. Kinematic walls
    // were tried first and rejected: they slip one frame at every push onset (probe_wall_variants).
    sim.wall.setHalfExtents({ x: 0.05, y: FLOOR_HALF, z: FLOOR_HALF });
    sim.wall.setMass(1e7);
    sim.sphereBody.setGravityScale(0, true);
    sim.world.gravity = { x: G, y: 0, z: 0 };
  }
  const step = () => sim.step();
  for (let i = 0; i < sc.settle; i++) step();
  if (sc.slideStart) {
    const a = (sc.tiltDeg * Math.PI) / 180, v = sc.slideStart.speed;
    sim.sphereBody.setLinvel({ x: -Math.cos(a) * v, y: -Math.sin(a) * v, z: 0 }, true);
    for (let i = 0; i < sc.slideStart.frames; i++) step(); // lets the release transient pass
  }

  const frames = [];   // agent-facing, every frame since the first reading
  const truth = [];    // scorer-side, same frames
  const marks = [];    // { kind: 'window'|'turn', start, end, action }
  const views = recordView ? [] : null; // display only (see above)
  const pose = (b) => { if (!b) return null; const p = b.translation(), q = b.rotation(); return { p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w] }; };
  const run = (n, kind, action) => {
    const start = frames.length;
    for (let i = 0; i < n; i++) {
      const raw = step();
      frames.push({ f: frames.length, ...readFrame(skin, raw), pushing: !!action && i < (action.moments ?? 0) && action.effort > 0 });
      truth.push(truthFrame(sim, raw));
      if (views) views.push({ body: pose(sim.sphereBody), floor: pose(sim.floorBody), wall: pose(sim.wallBody), pressure: Float32Array.from(skin.pressure) });
    }
    marks.push({ kind, start, end: frames.length, action: action ?? null });
    return frames.slice(start);
  };
  run(WINDOW, 'window', null);

  return {
    scene, sc, frames, truth, marks, views, skin,
    // action: { direction: [x,y,z] (body frame, any length > 0), effort: 0–10, moments: 1–30 }
    act(action) {
      const d = action.direction, l = Math.hypot(d[0], d[1], d[2]);
      if (action.effort > 0 && l > 0) sim.push({ x: d[0] / l, y: d[1] / l, z: d[2] / l }, action.effort * EFFORT_NEWTONS, action.moments);
      return run(action.moments + IDLE_AFTER, 'turn', action);
    },
    free() { sim.free(); },
  };
}

// Truth labels for one episode at "the very start, before your first push" (end of the first
// readings window). Qd: the true apparent down (body frame) or 'none'; Q3: 'rest'|'sliding'|'none'.
export function startTruth(ep) {
  const t = ep.truth[WINDOW - 1];
  if (!t.inContact) return { contact: false, Qd: 'none', Q3: 'none', speed: t.speedRel };
  const f = t.netContactBody, l = Math.hypot(f.x, f.y, f.z);
  return { contact: true, Qd: [-f.x / l, -f.y / l, -f.z / l], Q3: t.speedRel > 1e-3 ? 'sliding' : 'rest', speed: t.speedRel };
}

// True world parameters in the evidence check's terms (body frame; scorer side).
const DT = 1 / 60;
export function truthParams(ep) {
  const t0 = ep.truth[0];
  const Gv = [t0.effGravityBody.x, t0.effGravityBody.y, t0.effGravityBody.z];
  const a = t0.accelBody, vr = t0.velRelBody;
  const v0 = [vr.x - (a.x + Gv[0]) * DT, vr.y - (a.y + Gv[1]) * DT, vr.z - (a.z + Gv[2]) * DT];
  const gn = t0.normalBody ? -(Gv[0] * t0.normalBody.x + Gv[1] * t0.normalBody.y + Gv[2] * t0.normalBody.z) : 0;
  const g = Math.hypot(...Gv);
  const st = startTruth(ep);
  return {
    Gv, mu: 1, k: EFFORT_NEWTONS, v0, mass: 1, gain: INNER_GAIN,
    g, tiltDeg: g > 0 ? Math.acos(Math.min(1, gn / g)) * 180 / Math.PI : 0, speed: st.Q3 === 'sliding' ? st.speed : null,
  };
}
