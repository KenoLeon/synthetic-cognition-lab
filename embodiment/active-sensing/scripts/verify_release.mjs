// Checks the released report set (release/report-set/) against its MANIFEST.txt: every listed file is
// present with the listed sha256 and size, and no other file is in the folder (apart from MANIFEST.txt,
// README.md and .gitattributes). With --plant it also proves the check fires: one byte changed in a
// temporary copy of a listed file must fail.
//   node scripts/verify_release.mjs [--plant]
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'release/report-set';
const sha = (b) => createHash('sha256').update(b).digest('hex');
const rows = readFileSync(`${DIR}/MANIFEST.txt`, 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
const check = (read) => rows.filter(([h, n, p]) => { try { const b = read(p); return sha(b) !== h || b.length !== Number(n); } catch { return true; } }).map((r) => r[2]);
const bad = check((p) => readFileSync(join(DIR, p)));
const listed = new Set(rows.map((r) => r[2]));
const files = [];
const walk = (d, rel = '') => { for (const e of readdirSync(d)) { const p = join(d, e), r = rel ? `${rel}/${e}` : e; statSync(p).isDirectory() ? walk(p, r) : files.push(r); } };
walk(DIR);
const extra = files.filter((f) => !listed.has(f) && !['MANIFEST.txt', 'README.md', '.gitattributes'].includes(f));
console.log(`${bad.length ? 'FAIL' : 'PASS'} ${rows.length - bad.length}/${rows.length} files match MANIFEST.txt (sha256 and size)${bad.length ? `: ${bad.slice(0, 5).join(', ')}` : ''}`);
console.log(`${extra.length ? 'FAIL' : 'PASS'} no unlisted file in ${DIR}${extra.length ? `: ${extra.slice(0, 5).join(', ')}` : ''}`);
let plantOk = true;
if (process.argv.includes('--plant')) {
  const target = rows[0][2];
  const planted = check((p) => { const b = Buffer.from(readFileSync(join(DIR, p))); if (p === target) b[0] ^= 1; return b; });
  plantOk = planted.length === 1 && planted[0] === target;
  console.log(`${plantOk ? 'PASS' : 'FAIL'} planted one-byte change in ${target} is caught`);
}
process.exit(bad.length || extra.length || !plantOk ? 1 : 0);
