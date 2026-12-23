// Scores a results file.   node scripts/score.mjs <file.jsonl>
// Tuning files print only what design.md allows: B and C pooled, never apart. Report files print the full comparison.
import { readFileSync } from 'node:fs';
import { staleScores, summarize, tuningSummary } from '../src/score.js';
import { TUNING, REPORT } from '../src/settings.js';

const path = process.argv[2];
if (!path) { console.error('node scripts/score.mjs <file.jsonl>'); process.exit(1); }
const rows = readFileSync(path, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const stale = staleScores(rows);
if (stale.length) { console.error(`${stale.length} saved scores differ from what the scorer gives now (first: ${stale[0].item} ${stale[0].step})`); process.exit(1); }
if (rows[0].set === 'tuning') console.log(JSON.stringify(tuningSummary(rows, { n: rows[0].n, thinkingLevel: rows[0].settings.thinkingLevel, wording: rows[0].wording, items: TUNING.items }), null, 2));
else {
  const s = summarize(rows), want = REPORT.items * 11, got = rows.filter((r) => ['direct', 'label'].includes(r.step)).length;
  if (got < want) console.log(`Note: ${got} of ${want} answers present.`);
  console.log(JSON.stringify(s, null, 2));
}
