// Held-out (report) set: items, fingerprints (A7). The set lives in private/active-sensing/heldout/
// (git-ignored). The committed fingerprint file holds only SHA-256 hashes.
// Fingerprints do not depend on the prompt wording (which may change after the dev run): they cover
// the seed file and, per item, its spec, its first readings (every frame of the first window) and its
// scorer-side truth.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { itemsFromSeed } from './items.js';
import { createEpisodeSim, startTruth } from './scenes.js';

export const HELDOUT_DIR = fileURLToPath(new URL('../../../private/active-sensing/heldout/', import.meta.url));
export const FINGERPRINT_FILE = fileURLToPath(new URL('../heldout-fingerprint.json', import.meta.url));
export const HELDOUT_ORIENTATIONS = 3;

export async function heldoutItemsDigest(RAPIER, seed) {
  const items = itemsFromSeed(seed, HELDOUT_ORIENTATIONS, 'heldout');
  const h = createHash('sha256');
  const records = [];
  for (const it of [...items].sort((a, b) => a.id.localeCompare(b.id))) {
    const ep = await createEpisodeSim(RAPIER, { scene: it.scene, orientation: it.orientation });
    const rec = { id: it.id, scene: it.scene, mask: it.mask, orientation: it.orientation, firstReadings: ep.frames, truth: startTruth(ep) };
    ep.free();
    const s = JSON.stringify(rec);
    h.update(s); records.push(rec);
  }
  return { items, records, itemsSha256: h.digest('hex') };
}

// For the report runner: refuse unless the private set reproduces the committed fingerprints.
export async function verifyHeldout(RAPIER) {
  if (!existsSync(`${HELDOUT_DIR}seed.json`)) return { ok: false, why: 'no held-out set in private/' };
  const fp = JSON.parse(readFileSync(FINGERPRINT_FILE, 'utf8'));
  const seedBytes = readFileSync(`${HELDOUT_DIR}seed.json`);
  const seedSha = createHash('sha256').update(seedBytes).digest('hex');
  const { orientationSeed } = JSON.parse(seedBytes);
  const { itemsSha256 } = await heldoutItemsDigest(RAPIER, orientationSeed);
  const ok = seedSha === fp.seedSha256 && itemsSha256 === fp.itemsSha256;
  return { ok, why: ok ? 'fingerprints match' : 'fingerprints differ: refuse to run', seedSha, itemsSha256 };
}
