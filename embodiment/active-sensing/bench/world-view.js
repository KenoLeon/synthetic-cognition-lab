// World view: the scene as Gravity from Touch's workbench draws it (translucent floor with grid, wall,
// the ball with its body axes and one skin dot per taxel coloured by pressure), driven by the poses and
// per-taxel pressure the episode engine records for display (createEpisodeSim recordView). Pressure
// colours come from Gravity from Touch's skin-map module. Gravity from Touch's own renderer lives inside
// its main.js, which runs its app on import, so its scene setup is mirrored here, not imported.
import * as THREE from 'three';
import { SPHERE_RADIUS } from '../../gravity-from-touch/src/sim.js';
import { pressureRGB, ZERO_COLOR } from '../../gravity-from-touch/src/ui/skinmap.js';

export const SCALE_MAX = 3; // N per taxel, Gravity from Touch's default heat-map scale
export const COLORS = { push: 0xe8833a, inner: 0xb48cf0, slide: 0xd8a646 };

export function createWorldView(skin) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x151a20);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x333344, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(3, 5, 2);
  scene.add(sun);

  // Floor: the physics floor is 400 m across; the visible piece is Gravity from Touch's 12 m floor,
  // re-centred under the ball in whole grid cells, so the grid reads as continuous.
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(12, 0.2, 12).translate(0, -0.1, 0),
    new THREE.MeshStandardMaterial({ color: 0x3a4250, transparent: true, opacity: 0.35, depthWrite: false }));
  const floorGrid = new THREE.GridHelper(12, 24, 0x5a6577, 0x4a5363);
  floorGrid.position.y = 0.001;
  floorMesh.add(floorGrid);
  scene.add(floorMesh);
  // Wall (wall A): the face toward the ball is the wall body's +x side; also re-centred in grid cells.
  const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 6, 6),
    new THREE.MeshStandardMaterial({ color: 0x4a5363, transparent: true, opacity: 0.35, depthWrite: false }));
  const wallGrid = new THREE.GridHelper(6, 12, 0x5a6577, 0x4a5363);
  wallGrid.rotation.z = Math.PI / 2; wallGrid.position.x = 0.051;
  wallMesh.add(wallGrid);
  scene.add(wallMesh);
  // Zero g has no surface: a faint world-fixed grid far below shows drift after a push.
  const spaceGrid = new THREE.GridHelper(60, 60, 0x2a323c, 0x20262e);
  spaceGrid.position.y = -3;
  scene.add(spaceGrid);

  const sphereMesh = new THREE.Mesh(new THREE.SphereGeometry(SPHERE_RADIUS, 48, 32),
    new THREE.MeshStandardMaterial({ color: 0x5d636b, roughness: 0.8 }));
  sphereMesh.add(new THREE.AxesHelper(SPHERE_RADIUS * 1.4)); // body frame: x red, y green, z blue
  scene.add(sphereMesh);
  const taxelMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.024, 14), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), skin.count);
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < skin.count; i++) {
      const u = new THREE.Vector3(skin.unit[3 * i], skin.unit[3 * i + 1], skin.unit[3 * i + 2]);
      q.setFromUnitVectors(zAxis, u);
      m.compose(u.clone().multiplyScalar(SPHERE_RADIUS * 1.004), q, new THREE.Vector3(1, 1, 1));
      taxelMesh.setMatrixAt(i, m);
      taxelMesh.setColorAt(i, new THREE.Color(ZERO_COLOR));
    }
  }
  sphereMesh.add(taxelMesh);
  // Arrows in the body frame, from the centre: the current push and the inner sense; slide per patch.
  const mkArrow = (color) => { const a = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, color, 0.16, 0.08); a.visible = false; sphereMesh.add(a); return a; };
  const pushArrow = mkArrow(COLORS.push), innerArrow = mkArrow(COLORS.inner);
  const slideArrows = Array.from({ length: 4 }, () => { const a = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.3, COLORS.slide, 0.08, 0.05); a.visible = false; sphereMesh.add(a); return a; });

  const tmp = new THREE.Color();
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const quat = (a) => new THREE.Quaternion(a[0], a[1], a[2], a[3]);
  const follow = new THREE.Vector3();
  const snap = (x) => Math.round(x / 0.5) * 0.5; // grid cell 0.5 m

  // Re-centre a surface mesh on the ball's foot point, in whole grid cells of its two in-plane axes.
  function placeSurface(mesh, pose, ballPos, axes) {
    const p = v3(pose.p), q = quat(pose.q);
    const local = ballPos.clone().sub(p).applyQuaternion(q.clone().invert());
    const off = new THREE.Vector3();
    for (const a of axes) off[a] = snap(local[a]);
    mesh.position.copy(p.add(off.applyQuaternion(q)));
    mesh.quaternion.copy(q);
  }

  return {
    scene, camera,
    // Show the surfaces of a scene and put the camera on the contact side (as Gravity from Touch does).
    setScene(sc, ep) {
      floorMesh.visible = sc.mode === 'floor';
      wallMesh.visible = sc.mode === 'wallA';
      spaceGrid.visible = sc.mode === 'free';
      const b = ep.views[0].body.p;
      follow.set(b[0], b[1], b[2]);
      const off = sc.mode === 'floor' ? new THREE.Vector3(2.2, 0.9, 3.2).applyAxisAngle(new THREE.Vector3(0, 0, 1), ((sc.tiltDeg ?? 0) * Math.PI) / 180)
        : sc.mode === 'wallA' ? new THREE.Vector3(1.2, 1.0, 3.4) : new THREE.Vector3(2.2, 1.2, 3.2);
      camera.position.copy(follow).add(off);
      return follow.clone();
    },
    // Draw frame f. Returns how far the ball moved since the last draw (the caller moves the camera with it).
    draw(ep, f, mask) {
      const v = ep.views[f], fr = ep.frames[f];
      if (!v) return new THREE.Vector3();
      const bp = v3(v.body.p);
      sphereMesh.position.copy(bp);
      sphereMesh.quaternion.copy(quat(v.body.q));
      if (floorMesh.visible && v.floor) placeSurface(floorMesh, v.floor, bp, ['x', 'z']);
      if (wallMesh.visible && v.wall) placeSurface(wallMesh, v.wall, bp, ['y', 'z']);
      for (let i = 0; i < skin.count; i++) {
        const c = pressureRGB(v.pressure[i], SCALE_MAX);
        taxelMesh.setColorAt(i, c ? tmp.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace) : tmp.set(ZERO_COLOR));
      }
      taxelMesh.instanceColor.needsUpdate = true;
      // push
      const m = ep.marks.find((k) => f >= k.start && f < k.end);
      pushArrow.visible = !!(m?.action && fr.pushing);
      if (pushArrow.visible) {
        const d = m.action.direction;
        pushArrow.setDirection(v3(d).normalize());
        pushArrow.setLength(0.7 + 0.05 * m.action.effort, 0.2, 0.13); // wider head: still visible when the inner sense points the same way
      }
      // inner sense (only if it is on in this setting)
      const il = Math.hypot(...fr.inner);
      innerArrow.visible = mask.includes('A') && il > 1e-3;
      if (innerArrow.visible) { innerArrow.setDirection(v3(fr.inner).normalize()); innerArrow.setLength(0.55 + 0.7 * Math.min(1, il / 8), 0.16, 0.08); }
      // slide (only if on), one reusable arrow per patch
      slideArrows.forEach((a, k) => {
        const p = fr.patches[k], s = p && v3(p.slide), sl = s ? s.length() : 0;
        a.visible = mask.includes('S') && sl > 1e-3;
        if (!a.visible) return;
        a.position.copy(v3(p.where).normalize().multiplyScalar(SPHERE_RADIUS * 1.02));
        a.setDirection(s.normalize());
        a.setLength(0.15 + 0.5 * Math.min(1, sl / 10), 0.08, 0.05);
      });
      const delta = bp.clone().sub(follow);
      follow.copy(bp);
      return delta;
    },
  };
}
