// Which wall A build matches the flat floor frame by frame under the same actions?
import { loadRapier } from '../src/rapier.js';
import { createSim, DT } from '../../gravity-from-touch/src/sim.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';
import { analyticActions, randomActions } from '../src/policies.js';
const R = await loadRapier();
const q = seededOrientations(1, 20261201)[0];
const G = 9.81;
function make(kind) {
  if (kind === 'floor') { const s = createSim(R, { tiltDeg: 0, bodyRotation: q, floorSize: 400 }); return { sim: s, pre() {} }; }
  const s = createSim(R, { mode: 'wallA', bodyRotation: q });
  s.wall.setHalfExtents({ x: 0.05, y: 400, z: 400 });
  if (kind === 'kinVel') {
    s.wallBody.setBodyType(R.RigidBodyType.KinematicVelocityBased, true); let v = 0;
    return { sim: s, pre() { v += G * DT; s.wallBody.setLinvel({ x: v, y: 0, z: 0 }, true); } };
  }
  if (kind === 'kinPos') {
    s.wallBody.setBodyType(R.RigidBodyType.KinematicPositionBased, true); let v = 0, x = s.wallBody.translation().x;
    return { sim: s, pre() { v += G * DT; x += v * DT; s.wallBody.setNextKinematicTranslation({ x, y: 3, z: 0 }); } };
  }
  if (kind === 'heavy') {
    s.wall.setMass(1e7); s.sphereBody.setGravityScale(0, true); s.world.gravity = { x: G, y: 0, z: 0 };
    return { sim: s, pre() {} };
  }
}
const read = (r) => ({ c: r.contacts.reduce((a, c) => a + c.force, 0), a: r.accel });
for (const seqName of ['analytic', 'rand1', 'rand2', 'rand3']) {
  const runs = {};
  for (const kind of ['floor', 'kinVel', 'kinPos', 'heavy']) {
    const { sim, pre } = make(kind);
    const step = () => { pre(); return sim.step(); };
    for (let i = 0; i < 300; i++) step();
    const out = [];
    for (let i = 0; i < 30; i++) out.push(read(step()));
    const acts = seqName === 'analytic' ? analyticActions([{ patches: [{ where: [0.04, 0.042, -0.998] }] }]) : randomActions(Number(seqName.slice(4)));
    for (const a of acts) {
      const d = a.direction, l = Math.hypot(...d);
      if (a.effort > 0) sim.push({ x: d[0] / l, y: d[1] / l, z: d[2] / l }, a.effort * 2, a.moments);
      for (let i = 0; i < a.moments + 30; i++) out.push(read(step()));
    }
    runs[kind] = out; sim.free();
  }
  const cmp = (k) => {
    let da = 0, dc = 0, at = -1;
    runs.floor.forEach((f, i) => { const g = runs[k][i]; const d = Math.hypot(f.a.x - g.a.x, f.a.y - g.a.y, f.a.z - g.a.z); if (d > da) { da = d; at = i; } dc = Math.max(dc, Math.abs(f.c - g.c)); });
    return `${k}: max|Δinner| ${da.toFixed(4)} (frame ${at}) max|Δforce| ${dc.toFixed(3)}`;
  };
  console.log(seqName.padEnd(8), ['kinVel', 'kinPos', 'heavy'].map(cmp).join(' | '));
}
