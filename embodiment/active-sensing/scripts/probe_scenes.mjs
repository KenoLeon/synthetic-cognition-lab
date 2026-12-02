// Probe (before planning): (a) 40° tilt with a downhill sliding start; (b) wall A after lift-off,
// force-driven wall (as in Gravity from Touch) vs a kinematic wall accelerating at g.
import { loadRapier } from '../src/rapier.js';
import { createSim } from '../../gravity-from-touch/src/sim.js';
const RAPIER = await loadRapier();
const n3 = (v) => Math.hypot(v.x, v.y, v.z);

console.log('== (a) 40° tilt, downhill slide start');
for (const v0 of [3, 4]) {
  const sim = createSim(RAPIER, { tiltDeg: 40, floorSize: 400 });
  const a = 40 * Math.PI / 180;
  sim.sphereBody.setLinvel({ x: -Math.cos(a) * v0, y: -Math.sin(a) * v0, z: 0 }, true);
  let stopAt = null, r, inner = [];
  for (let i = 0; i < 600; i++) {
    r = sim.step();
    const v = n3(sim.sphereBody.linvel());
    if (i === 5 || i === 60) inner.push(`f${i}: |inner| ${n3(r.accel).toFixed(3)} speed ${v.toFixed(3)}`);
    if (stopAt === null && v < 1e-3) stopAt = i;
  }
  console.log(`  v0 ${v0}: ${inner.join('; ')}; stops at frame ${stopAt} (${(stopAt / 60).toFixed(2)} s; expect ${(v0 / (9.81 * (Math.cos(a) - Math.sin(a)))).toFixed(2)} s); final |inner| ${n3(r.accel).toFixed(3)}`);
  sim.free();
}

console.log('== (b) wall A: push away at 20 N for 30 frames, then idle 90 frames; compare with flat floor g = 9.81');
function run(kind) {
  const sim = createSim(RAPIER, kind === 'floor' ? { tiltDeg: 0, floorSize: 400 } : { mode: 'wallA' });
  if (kind === 'wallKin') {
    sim.wallBody.setBodyType(RAPIER.RigidBodyType.KinematicVelocityBased, true);
  }
  let wv = 0;
  const step = () => {
    if (kind === 'wallKin') { wv += 9.81 / 60; sim.wallBody.setLinvel({ x: wv, y: 0, z: 0 }, true); }
    return sim.step();
  };
  for (let i = 0; i < 300; i++) step();
  // push away from the contact: floor → body +y (identity rotation), wall → body +y as well (wall faces body −y)
  sim.push({ x: 0, y: 1, z: 0 }, 20, 30);
  const out = [];
  for (let i = 0; i < 120; i++) { const r = step(); out.push({ c: r.contacts.some((c) => c.force > 0), a: r.accel }); }
  sim.free();
  const lift = out.findIndex((o) => !o.c), land = out.findIndex((o, i) => i > lift && o.c);
  return { lift, land, inner60: out[59].a.y.toFixed(3), inner119: out[119].a.y.toFixed(3) };
}
for (const k of ['floor', 'wallA', 'wallKin']) console.log(`  ${k.padEnd(8)}`, JSON.stringify(run(k)));
