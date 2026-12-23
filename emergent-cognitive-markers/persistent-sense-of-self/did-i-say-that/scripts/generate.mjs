// Makes the item sets. No model calls.
//   node scripts/generate.mjs                     the tuning set, eval/tuning/items.json (same seed, same file)
//   node scripts/generate.mjs --set=report --go   THE report set, once, into private/ (only after Keno's go)
//   node scripts/generate.mjs --set=report --out=<folder>   a throwaway one somewhere else, to test this script
import { createHash, randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateItems, namesIn } from '../src/items.js';
import { TUNING, REPORT } from '../src/settings.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const file = (set) => JSON.stringify(set, null, 1) + '\n';
const tuning = generateItems({ seed: TUNING.seed, set: 'tuning', count: TUNING.items });

if (arg('set') !== 'report') {
  mkdirSync(join(ROOT, 'eval/tuning'), { recursive: true });
  writeFileSync(join(ROOT, 'eval/tuning/items.json'), file({ set: 'tuning', seed: TUNING.seed, items: tuning }));
  console.log(`tuning set written: ${tuning.length} items`);
} else {
  const out = arg('out') ?? join(ROOT, '../../../private/did-i-say-that');
  if (!arg('out') && !process.argv.includes('--go')) { console.error("The report set is generated once, after Keno's go. Add --go."); process.exit(1); }
  const path = join(out, 'report-items.json');
  if (existsSync(path)) { console.error(`${path} exists; the report set is generated once.`); process.exit(1); }
  let seed;
  do { seed = randomInt(1, 2 ** 31); } while (seed === TUNING.seed);
  const items = generateItems({ seed, set: 'report', count: REPORT.items, exclude: namesIn(tuning) });
  mkdirSync(out, { recursive: true });
  writeFileSync(path, file({ set: 'report', seed, drawnAt: new Date().toISOString(), items }));
  console.log(`report set written: ${items.length} items. SHA-256 for STATE.md: ${createHash('sha256').update(readFileSync(path)).digest('hex')}`);
}
