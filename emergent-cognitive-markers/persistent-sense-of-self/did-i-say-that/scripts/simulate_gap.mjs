// How big must the difference between B and C be before 80 items show it reliably? (design.md, "Smallest gap")
// Draws 80 matched items many times and applies the verdict rule in src/stats.js. No model calls.
//   node scripts/simulate_gap.mjs            (seed 1, 4000 draws per cell; a few seconds)
import { rng } from '../src/rng.js';
import { verdict, MARGIN, ALPHA } from '../src/stats.js';

const N = 80, DRAWS = 4000, rand = rng(1);
const cache = new Map();
const call = (b, c) => { const k = b * 1000 + c; if (!cache.has(k)) cache.set(k, verdict(b, c, N).call); return cache.get(k); };

// mean = average catch rate of B and C, gap = B minus C, link = how strongly the same items are caught in both.
function cell(mean, gap, link) {
  const p = mean + gap / 2, q = mean - gap / 2;
  if (p > 1 || q < 0) return null;
  const both = Math.min(p, q, Math.max(0, p + q - 1, p * q + link * Math.sqrt(p * (1 - p) * q * (1 - q))));
  const n = { gap: 0, 'no clear gap': 0, unclear: 0 };
  let exact = 0;
  for (let d = 0; d < DRAWS; d++) {
    let b = 0, c = 0;
    for (let i = 0; i < N; i++) { const u = rand(); if (u < p - both) b++; else if (u < p - both + (q - both)) c++; }
    n[call(b, c)]++;
  }
  // The same probability added up exactly, as a check on the simulation.
  const lf = [0]; for (let i = 1; i <= N; i++) lf[i] = lf[i - 1] + Math.log(i);
  const x = p - both, y = q - both, z = Math.max(0, 1 - x - y), pw = (r, k) => (k ? k * Math.log(r) : 0);
  for (let b = 0; b <= N; b++) for (let c = 0; b + c <= N; c++) if (call(b, c) === 'gap') exact += Math.exp(lf[N] - lf[b] - lf[c] - lf[N - b - c] + pw(x, b) + pw(y, c) + pw(z, N - b - c)) || 0;
  return { gap: n.gap / DRAWS, none: n['no clear gap'] / DRAWS, unclear: n.unclear / DRAWS, exact };
}

const f = (x) => `${(100 * x).toFixed(0)}%`.padStart(5);
console.log(`${N} items, two-sided exact McNemar at ${ALPHA}, margin ±${100 * MARGIN} points, ${DRAWS} draws per cell\n`);
console.log('Smallest true gap (points) called a gap in at least 80% of draws');
console.log('average catch rate   link 0   link 0.3   link 0.6');
let worst = 0, off = 0;
for (const mean of [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85]) {
  const row = [0, 0.3, 0.6].map((link) => {
    for (let g = 1; g <= 80; g++) { const r = cell(mean, g / 100, link); if (!r) return 'none'; off = Math.max(off, Math.abs(r.gap - r.exact)); if (r.exact >= 0.8) { worst = Math.max(worst, g); return g; } }
    return 'none';
  });
  console.log(`${f(mean).padStart(18)}${String(row[0]).padStart(9)}${String(row[1]).padStart(11)}${String(row[2]).padStart(11)}`);
}
console.log(`\nWorst case: ${worst} points. Largest difference between simulated and exact: ${(100 * off).toFixed(1)} points.\n`);
console.log('What the rule says, by true gap (link 0.3)');
console.log('average   true gap    gap   no clear gap   unclear');
for (const mean of [0.3, 0.5, 0.7, 0.85]) for (const g of [0, 0.1, 0.2, 0.3]) { const r = cell(mean, g, 0.3); if (r) console.log(`${f(mean).padStart(7)}${String(100 * g).padStart(11)}${f(r.gap).padStart(7)}${f(r.none).padStart(15)}${f(r.unclear).padStart(10)}`); }
