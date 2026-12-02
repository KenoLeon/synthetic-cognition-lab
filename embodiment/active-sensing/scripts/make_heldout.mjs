// Generate the held-out (report) set once: a crypto-random orientation seed (not chosen by hand),
// 3 orientations × 5 scenes × 3 masks = 45 items, written to private/active-sensing/heldout/ only.
// Writes the committed fingerprint file (hashes only). Refuses to overwrite an existing set.
//   node scripts/make_heldout.mjs
import { randomInt, createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { loadRapier } from '../src/rapier.js';
import { HELDOUT_DIR, FINGERPRINT_FILE, HELDOUT_ORIENTATIONS, heldoutItemsDigest } from '../src/heldout.js';
import { usedOrientations, quatAngleDeg } from '../src/items.js';
import { seededOrientations } from '../../gravity-from-touch/src/orient.js';

if (existsSync(`${HELDOUT_DIR}seed.json`)) { console.error('The held-out set already exists; it is generated once.'); process.exit(1); }
let seed, minAngle;
for (let tries = 0; tries < 20; tries++) {
  seed = randomInt(1, 2 ** 31);
  const fresh = seededOrientations(HELDOUT_ORIENTATIONS, seed);
  minAngle = Math.min(...fresh.flatMap((q) => usedOrientations().map((u) => quatAngleDeg(q, u))));
  if (minAngle >= 5) break;
}
if (minAngle < 5) { console.error('could not draw orientations ≥ 5° from every used one'); process.exit(1); }
mkdirSync(HELDOUT_DIR, { recursive: true });
writeFileSync(`${HELDOUT_DIR}seed.json`, JSON.stringify({ orientationSeed: seed, drawnAt: new Date().toISOString(), method: 'crypto.randomInt(1, 2^31)' }, null, 2));
const R = await loadRapier();
const { records, itemsSha256 } = await heldoutItemsDigest(R, seed);
writeFileSync(`${HELDOUT_DIR}items.json`, JSON.stringify(records));
const seedSha256 = createHash('sha256').update(readFileSync(`${HELDOUT_DIR}seed.json`)).digest('hex');
const fp = {
  experiment: 'Active Sensing', set: 'held-out (report set)', generatedAt: new Date().toISOString().slice(0, 10),
  items: records.length, composition: '5 scenes × 3 orientations × 3 masks (P, PA, PSA)',
  minAngleToUsedOrientationsDeg: Number(minAngle.toFixed(1)), seedSha256, itemsSha256,
  covers: 'seed.json bytes; per item (sorted by id): spec, orientation, every frame of the first readings, scorer-side truth. Not the prompt wording.',
};
writeFileSync(FINGERPRINT_FILE, JSON.stringify(fp, null, 2) + '\n');
console.log(JSON.stringify(fp, null, 2));
