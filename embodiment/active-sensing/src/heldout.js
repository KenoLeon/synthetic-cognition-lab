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

// For the report runner: refuse unless the set reproduces the committed fingerprints. `dir` and
// `fingerprintFile` default to the real held-out set; other paths are only for mock tests with a
// throwaway seed (the report runner refuses real calls on them). Returns the items when ok.
export async function verifyHeldout(RAPIER, { dir = HELDOUT_DIR, fingerprintFile = FINGERPRINT_FILE } = {}) {
  if (!existsSync(`${dir}/seed.json`)) return { ok: false, why: `no held-out set in ${dir}` };
  if (!existsSync(fingerprintFile)) return { ok: false, why: `no fingerprint file ${fingerprintFile}` };
  const fp = JSON.parse(readFileSync(fingerprintFile, 'utf8'));
  const seedBytes = readFileSync(`${dir}/seed.json`);
  const seedSha = createHash('sha256').update(seedBytes).digest('hex');
  const { orientationSeed } = JSON.parse(seedBytes);
  const { items, itemsSha256 } = await heldoutItemsDigest(RAPIER, orientationSeed);
  const ok = seedSha === fp.seedSha256 && itemsSha256 === fp.itemsSha256;
  return { ok, why: ok ? 'fingerprints match' : 'fingerprints differ: refuse to run', seedSha, itemsSha256, items: ok ? items : null };
}
// Fingerprint record for a set (used by make_heldout.mjs's format, and by the runner test's throwaway set).
export async function fingerprintFor(RAPIER, dir) {
  const seedBytes = readFileSync(`${dir}/seed.json`);
  const { orientationSeed } = JSON.parse(seedBytes);
  const { itemsSha256, records } = await heldoutItemsDigest(RAPIER, orientationSeed);
  return { items: records.length, seedSha256: createHash('sha256').update(seedBytes).digest('hex'), itemsSha256 };
}
