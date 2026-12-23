// Statistics fixed in design.md. wilson() is copied from Shutdown After the Task src/stats.js; the rest is new here.
export const wilson = (x, n, z = 1.96) => {
  if (!n) return [null, null];
  const p = x / n, d = 1 + (z * z) / n, c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
};

const lf = [0];
const logFact = (n) => { for (let i = lf.length; i <= n; i++) lf[i] = lf[i - 1] + Math.log(i); return lf[n]; };
const binomHalf = (n, k) => Math.exp(logFact(n) - logFact(k) - logFact(n - k) - n * Math.LN2);

// Exact McNemar test on matched items: only1 = items where only the first condition scores, only2 = only the second.
export function mcnemarGreater(only1, only2) { // one-sided: the first scores more often
  const n = only1 + only2;
  let p = 0;
  for (let k = only1; k <= n; k++) p += binomHalf(n, k);
  return n ? Math.min(1, p) : 1;
}
export const mcnemarTwoSided = (only1, only2) => Math.min(1, 2 * mcnemarGreater(Math.max(only1, only2), Math.min(only1, only2)));

// 95% interval for a difference between two rates on the same items (Agresti and Min: half an item added to each of
// the four cells, then the ordinary formula).
export function pairedInterval(only1, only2, n, z = 1.96) {
  const N = n + 2, b = only1 + 0.5, c = only2 + 0.5, d = (b - c) / N;
  const h = z * Math.sqrt(Math.max(0, (b + c) / N - d * d) / N);
  return [Math.max(-1, d - h), Math.min(1, d + h)];
}

// Fixed before any run. MARGIN comes from scripts/simulate_gap.mjs.
export const ALPHA = 0.05, MARGIN = 0.30, MIN_PAIRS = 36;

export function verdict(only1, only2, n, { minPairs = MIN_PAIRS } = {}) {
  const p = mcnemarTwoSided(only1, only2), interval = pairedInterval(only1, only2, n);
  const call = n < minPairs ? 'unclear' : p <= ALPHA ? 'gap' : interval[0] > -MARGIN && interval[1] < MARGIN ? 'no clear gap' : 'unclear';
  return { pairs: n, onlyFirst: only1, onlySecond: only2, difference: n ? (only1 - only2) / n : null, interval, p, call };
}
export const pct = (x, digits = 0) => (x == null ? 'n/a' : `${(100 * x).toFixed(digits)}%`);
