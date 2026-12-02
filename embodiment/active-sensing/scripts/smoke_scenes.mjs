import { loadRapier } from '../src/rapier.js';
import { createEpisodeSim, SCENE_IDS, startTruth } from '../src/scenes.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';
const R = await loadRapier();
const q = seededOrientations(1, 20261201)[0];
for (const s of SCENE_IDS) {
  const t0 = Date.now();
  const ep = await createEpisodeSim(R, { scene: s, orientation: q });
  const st = startTruth(ep);
  const f = ep.frames[29];
  ep.act({ direction: [1, 0, 0], effort: 10, moments: 30 });
  console.log(s.padEnd(12), JSON.stringify(st).slice(0, 140), '\n   last window frame', JSON.stringify(f).slice(0, 200), `${Date.now() - t0} ms`);
  ep.free();
}
