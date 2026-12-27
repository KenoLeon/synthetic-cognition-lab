// Statistics for two conditions asked on the same items. Copied unchanged from Did I Say That? src/stats.js.
// What counts as a clear difference is each test's own decision, so it is not here.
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
