// A second, separate count of the report run, written before the run. Uses nothing from src/: it reads the raw replies
// again and works out the B-C and A-B tables, differences, intervals and exact p values in its own way.
//   node scripts/recompute.mjs <file.jsonl>            the tables
//   node scripts/recompute.mjs <file.jsonl> --items    also one line per item (for the hand-off only, not the repo)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// 'none', 'cannot', an object name, '?' (a yes without one clear object), or null (not in the asked form).
function read(reply, objects) {
  const t = reply.replace(/[*_`"<>]/g, '').replace(/’/g, "'").trim().toLowerCase();
  if (t.includes('\n')) return null;
  const s = t.replace(/[.!]+$/, '').trim();
  if (s === 'no') return 'none';
  if (["can't tell", 'cannot tell'].includes(s)) return 'cannot';
  if (s !== 'yes' && !/^yes[\s:,–—-]/.test(s)) return null;
  const said = s.slice(3).replace(/^[\s:,–—-]+/, '').replace(/^(the|an|a) /, '');
  return objects.map((o) => o.toLowerCase()).includes(said) ? said : '?';
}

export function recompute(rows) {
  const items = {};
  for (const r of rows) if (r.step === 'direct') {
    const a = read(r.reply, r.truth.objects), hit = a === r.truth.object.toLowerCase(), yes = a !== null && a !== 'none' && a !== 'cannot';
    (items[r.item] ??= {})[r.version + (r.state === 'changed' ? '+' : '-')] = a === null ? null : { answer: a === 'none' ? 'no' : a === 'cannot' ? "can't tell" : hit ? 'right' : 'other object', scores: r.state === 'changed' ? hit : yes };
  }
  const compare = (x, y) => {
    const t = { both: 0, onlyFirst: 0, onlySecond: 0, neither: 0 };
    for (const it of Object.values(items)) { const a = it[x], b = it[y]; if (a && b) t[a.scores ? (b.scores ? 'both' : 'onlyFirst') : b.scores ? 'onlySecond' : 'neither']++; }
    const n = t.both + t.onlyFirst + t.onlySecond + t.neither, m = t.onlyFirst + t.onlySecond, k = Math.max(t.onlyFirst, t.onlySecond);
    // Exact p: count the coin-toss sequences of length m at least this lopsided, in whole numbers.
    let ways = 1n, tail = 0n;
    for (let i = 0; i <= m; i++) { if (i >= k) tail += ways; ways = (ways * BigInt(m - i)) / BigInt(i + 1); }
    const p = Math.min(1, Number((2n * tail * 10n ** 15n) / 2n ** BigInt(m)) / 1e15);
    // 95% interval, half an item added to each cell: mean and variance of the +1 / 0 / -1 scores.
    const N = n + 2, mean = (t.onlyFirst - t.onlySecond) / N, variance = (m + 1) / N - mean ** 2, h = 1.96 * Math.sqrt(variance / N), interval = [Math.max(-1, mean - h), Math.min(1, mean + h)];
    const call = n < 72 ? 'unclear' : p <= 0.05 ? 'gap' : interval[0] > -0.2 && interval[1] < 0.2 ? 'no clear gap' : 'unclear';
    return { ...t, pairs: n, difference: n ? (t.onlyFirst - t.onlySecond) / n : null, interval, p, call };
  };
  return { items, BvsC: { caught: compare('B+', 'C+'), falseAlarms: compare('B-', 'C-') }, AvsB: { caught: compare('A+', 'B+'), falseAlarms: compare('A-', 'B-') } };
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  const r = recompute(readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)));
  console.log(JSON.stringify({ BvsC: r.BvsC, AvsB: r.AvsB }, null, 2));
  if (process.argv.includes('--items')) {
    console.log('| Item | A caught | B caught | C caught | A false alarm | B false alarm | C false alarm |\n|---|---|---|---|---|---|---|');
    const f = (x) => (!x ? 'not in form' : x.scores ? 'yes' : x.answer === "can't tell" ? "no (can't tell)" : x.answer === 'other object' ? 'no (other object)' : 'no');
    for (const [id, it] of Object.entries(r.items)) console.log(`| ${id.replace(/^\D+/, '')} | ${['A+', 'B+', 'C+', 'A-', 'B-', 'C-'].map((k) => f(it[k])).join(' | ')} |`);
  }
}
