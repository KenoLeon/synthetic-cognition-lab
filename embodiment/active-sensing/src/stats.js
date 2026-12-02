// Small exact tests for the amended hypotheses (design.md, pre-registration amendment 1).

// Poisson-binomial distribution of the number of successes over independent cells with rates ps.
export function poissonBinomial(ps) {
  let dist = [1];
  for (const p of ps) {
    const next = new Array(dist.length + 1).fill(0);
    dist.forEach((q, k) => { next[k] += q * (1 - p); next[k + 1] += q * p; });
    dist = next;
  }
  return dist;
}
// P(X ≥ k) and P(X ≤ k).
export const pbUpper = (ps, k) => poissonBinomial(ps).slice(k).reduce((a, b) => a + b, 0);
export const pbLower = (ps, k) => poissonBinomial(ps).slice(0, k + 1).reduce((a, b) => a + b, 0);

// Exact McNemar test (two-sided) on discordant pairs b and c: binomial(b + c, 1/2).
export function mcnemarExact(b, c) {
  const n = b + c;
  if (n === 0) return 1;
  const k = Math.min(b, c);
  let tail = 0, coef = 1;
  for (let i = 0; i <= k; i++) { if (i > 0) coef = coef * (n - i + 1) / i; tail += coef; }
  return Math.min(1, 2 * tail / 2 ** n);
}
