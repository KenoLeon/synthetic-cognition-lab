// Push directions in human (world) terms → the body-frame unit vector the agent's action uses.
// The workbench only fills in the direction; the push itself still goes through the agent's path
// (normalizePush, then act()), so the action is exactly the agent's.
//
// Per scene, a world frame of unit vectors (world axes as in src/scenes.js and the Gravity from Touch sim):
//   U up (against gravity, or against the wall's acceleration in wall A), N out of the floor,
//   F down the slope (forward on a level floor), R right when facing F.
// Floors tilt about world z, so the slope runs along world x (the sliding start goes along −x).
import * as THREE from 'three';

export function worldFrame(sc) {
  if (sc.mode === 'wallA') return { U: [1, 0, 0], N: [1, 0, 0], F: [0, -1, 0], R: [0, 0, 1], slope: false, floor: true };
  if (sc.mode === 'free') return { U: [0, 1, 0], N: [0, 1, 0], F: [-1, 0, 0], R: [0, 0, -1], slope: false, floor: false };
  const a = ((sc.tiltDeg ?? 0) * Math.PI) / 180;
  return { U: [0, 1, 0], N: [-Math.sin(a), Math.cos(a), 0], F: [-Math.cos(a), -Math.sin(a), 0], R: [0, 0, -1], slope: a !== 0, floor: true };
}

// The buttons for a scene: [id, label, title].
export function directionChoices(sc) {
  const w = worldFrame(sc);
  return [
    ['up', 'up', sc.mode === 'wallA' ? 'away from the wall (the wall accelerates the body; "up" is against that)' : 'straight up'],
    ['down', w.slope ? 'down the slope' : 'forward', w.slope ? 'along the floor, downhill' : 'along the floor, forward'],
    ['back', w.slope ? 'up the slope' : 'back', w.slope ? 'along the floor, uphill' : 'along the floor, back'],
    ['left', 'left', `along the floor, to the left when facing ${w.slope ? 'downhill' : 'forward'}`],
    ['right', 'right', `along the floor, to the right when facing ${w.slope ? 'downhill' : 'forward'}`],
    ['into', 'into the floor', w.floor ? 'straight into the floor (or wall)' : 'no floor here: straight down'],
    ['along', 'along the floor', 'along the floor in the direction the ball is moving over it (forward or down the slope if it is not moving)'],
  ];
}

const toBody = (q, v) => new THREE.Vector3(...v).applyQuaternion(new THREE.Quaternion(...q).invert());
const arr = (v) => [v.x, v.y, v.z];

// id → body-frame unit vector, at frame f of an episode (bodyQ: [x, y, z, w] world rotation of the body;
// velRelBody: the ball's velocity over the surface in the body frame, from the scorer-side truth).
export function bodyDirection(id, sc, bodyQ, velRelBody) {
  const w = worldFrame(sc);
  const neg = (v) => v.map((x) => -x);
  const world = { up: w.U, down: w.F, back: neg(w.F), left: neg(w.R), right: w.R, into: neg(w.N) }[id];
  if (world) return arr(toBody(bodyQ, world).normalize());
  // along: the ball's motion over the floor, kept in the floor plane
  const n = toBody(bodyQ, w.N).normalize();
  const v = new THREE.Vector3(velRelBody.x, velRelBody.y, velRelBody.z);
  const t = v.sub(n.clone().multiplyScalar(v.dot(n)));
  return t.length() > 1e-3 ? arr(t.normalize()) : arr(toBody(bodyQ, w.F).normalize());
}
