// Body-frame view ("What the body knows (its own frame)"): the ball stays put with its own axes, and
// only what it senses is drawn on it: touch patches (brighter = harder), slide, inner sense, and its
// own push. No floor, no wall, no world: the body is never told which way the world is.
import * as THREE from 'three';
import { pressureRGB } from '../../gravity-from-touch/src/ui/skinmap.js';
import { COLORS, SPHERE_OPACITY, PUSH_FAINT, onTop, pushLen, innerLen, slideLen } from './world-view.js';

export function createBodyView() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x151a20);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 100);
  camera.position.set(2.2, 1.6, 2.6);
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(3, 4, 2); scene.add(sun);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 32), new THREE.MeshStandardMaterial({ color: 0x2a3340, transparent: true, opacity: SPHERE_OPACITY, roughness: 0.8, depthWrite: false })));
  for (const [d, c] of [[[1, 0, 0], 0xe0645c], [[0, 1, 0], 0x4caf7a], [[0, 0, 1], 0x6da7ec]]) {
    scene.add(new THREE.ArrowHelper(new THREE.Vector3(...d), new THREE.Vector3(0, 0, 0), 0.8, c, 0.08, 0.05));
  }
  const dyn = new THREE.Group(); scene.add(dyn);
  const arrow = (from, dir, len, color, opacity = 1) => {
    const v = new THREE.Vector3(...dir); if (!(v.length() > 1e-9) || !(len > 1e-3)) return;
    dyn.add(onTop(new THREE.ArrowHelper(v.normalize(), new THREE.Vector3(...from), len, color, Math.min(0.2, len * 0.3), Math.min(0.12, len * 0.2)), opacity));
  };
  return {
    scene, camera,
    draw(ep, f, mask) {
      dyn.clear();
      const fr = ep.frames[f]; if (!fr) return;
      for (const p of fr.patches) {
        const c = pressureRGB(p.press, 15) ?? [80, 90, 100];
        const disc = new THREE.Mesh(new THREE.CircleGeometry(0.06 + 0.6 * Math.sqrt(p.size), 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(`rgb(${c.join(',')})`), side: THREE.DoubleSide }));
        const w = new THREE.Vector3(...p.where);
        disc.position.copy(w.clone().multiplyScalar(0.505)); disc.lookAt(w.clone().multiplyScalar(2)); dyn.add(disc);
        const sl = Math.hypot(...p.slide);
        if (mask.includes('S') && sl > 1e-3) arrow(p.where.map((x) => x * 0.52), p.slide, slideLen(sl), COLORS.slide);
      }
      const il = Math.hypot(...fr.inner);
      if (mask.includes('A') && il > 1e-3) arrow([0, 0, 0], fr.inner, innerLen(il), COLORS.inner);
      // push: from the centre (a thrust, no contact point); full while pushing, faint after it until the next push
      const m = ep.marks.find((k) => f >= k.start && f < k.end);
      if (m?.action && m.action.effort > 0) arrow([0, 0, 0], m.action.direction, pushLen(m.action.effort), COLORS.push, fr.pushing ? 1 : PUSH_FAINT);
    },
  };
}
