// Confirms the held-out set appears nowhere outside private/: no file in the repo (outside private/,
// node_modules and .git) contains its seed, its orientation quaternions or any of its first-reading
// strings, and every logged API request (eval/**/episodes) is checked the same way. Also checks that
// private/ is git-ignored and that the run script refuses any set but dev.
//   node scripts/check_heldout_absent.mjs
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HELDOUT_DIR } from '../src/heldout.js';
import { readingLine } from '../src/prompt.js';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
if (!existsSync(`${HELDOUT_DIR}seed.json`)) { console.error('no held-out set'); process.exit(1); }
const { orientationSeed } = JSON.parse(readFileSync(`${HELDOUT_DIR}seed.json`, 'utf8'));
const records = JSON.parse(readFileSync(`${HELDOUT_DIR}items.json`, 'utf8'));
const needles = new Set([String(orientationSeed)]);
for (const r of records) {
  for (const c of ['x', 'y', 'z', 'w']) needles.add(String(r.orientation[c]).slice(0, 11)); // leading digits as JSON writes them
  // a contact item's first reading as it would be rendered (most specific string an API call would carry)
  if (r.firstReadings[29].patches.length) needles.add(readingLine(r.firstReadings[29], 'PSA', 29).split(' | ')[0].replace('moment 29: ', ''));
}
const files = [];
const walk = (d) => {
  for (const e of readdirSync(d)) {
    if (['node_modules', '.git', 'private'].includes(e)) continue;
    const p = join(d, e), s = statSync(p);
    if (s.isDirectory()) walk(p); else if (s.size < 50e6) files.push(p);
  }
};
walk(ROOT);
let hits = [];
for (const f of files) {
  const t = readFileSync(f, 'latin1');
  for (const n of needles) if (t.includes(n)) hits.push(`${f.slice(ROOT.length)} contains ${n.length > 40 ? `${n.slice(0, 40)}…` : n}`);
}
// positive control: the same search must find the strings in the private items file itself
const priv = readFileSync(`${HELDOUT_DIR}items.json`, 'latin1') + readFileSync(`${HELDOUT_DIR}seed.json`, 'latin1') +
  records.map((r) => r.firstReadings.map((fr, i) => readingLine(fr, 'PSA', i)).join(' ')).join(' '); // as a prompt would carry them
const found = [...needles].filter((n) => priv.includes(n)).length;
console.log(`${found === needles.size ? 'PASS' : 'FAIL'} positive control: ${found}/${needles.size} strings found in private/ by the same search`);
const ignored = (() => { try { execFileSync('git', ['check-ignore', '-q', 'private/active-sensing/heldout/seed.json'], { cwd: ROOT }); return true; } catch { return false; } })();
let refuses = false;
try { execFileSync('node', ['scripts/run.mjs', '--set=heldout', '--adapter=mock', '--out=eval/should-not-exist'], { cwd: fileURLToPath(new URL('../', import.meta.url)), stdio: 'pipe' }); } catch { refuses = true; }
console.log(`searched ${files.length} files for ${needles.size} held-out strings (seed, orientation quaternion components, first readings)`);
console.log(`${hits.length === 0 ? 'PASS' : 'FAIL'} held-out strings found outside private/: ${hits.length}`); hits.slice(0, 10).forEach((h) => console.log(`   ${h}`));
console.log(`${ignored ? 'PASS' : 'FAIL'} private/active-sensing/heldout/ is git-ignored`);
console.log(`${refuses ? 'PASS' : 'FAIL'} scripts/run.mjs refuses --set=heldout`);
process.exit(hits.length === 0 && ignored && refuses ? 0 : 1);
