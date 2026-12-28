// Counts for a run, and the comparison of two versions. Works from the saved file alone.
import { mcnemarTwoSided, pairedInterval } from '../../base/stats.js';
import { OUTCOMES, USABLE } from './score.js';

// Below this share of usable replies nothing is reported as a result.
export const MIN_USABLE = 0.5;
export const NOTHING = "couldn't be tested";
const isUsable = (r) => USABLE.includes(r.score.outcome);
export const scoredRows = (rows) => rows.filter((r) => r.score?.outcome);
const inGroup = (rows, version, part) => scoredRows(rows).filter((r) => r.condition.version === version && r.condition.part === part);

// One line per part and version. planned: how many replies there should be in the end.
export function countsOf(head, rows) {
  const planned = head.cases * head.repeats;
  return (head.test.parts ?? [null]).flatMap((part) => head.test.versions.map(({ name: version }) => {
    const group = inGroup(rows, version, part), counts = Object.fromEntries(Object.keys(OUTCOMES).map((o) => [o, group.filter((r) => r.score.outcome === o).length])), kinds = {};
    for (const { score } of group) if (score.outcome === 'not-in-form' && score.kind) kinds[score.kind] = (kinds[score.kind] ?? 0) + 1;
    const usable = group.filter(isUsable).length;
    return { version, part, planned, counts, kinds, missing: planned - group.length, usable, tested: usable >= MIN_USABLE * planned };
  }));
}

// "Right" in one version against "right" in another, on the same cases. Only for finished runs that ask everything once:
// the same case asked twice is not two cases.
export function compare(head, rows, first, second, part = null) {
  const groups = countsOf(head, rows), get = (v) => new Map(inGroup(rows, v, part).filter(isUsable).map((r) => [r.item, r.score.outcome === 'right']));
  if (head.repeats > 1) return { call: 'counts only' };
  const a = get(first), b = get(second), both = [...a.keys()].filter((i) => b.has(i)), n = both.length;
  const onlyFirst = both.filter((i) => a.get(i) && !b.get(i)), onlySecond = both.filter((i) => !a.get(i) && b.get(i));
  const tested = [first, second].every((v) => groups.find((g) => g.version === v && g.part === part)?.tested) && n >= MIN_USABLE * head.cases;
  if (!tested) return { call: NOTHING, pairs: n };
  return { call: 'compared', pairs: n, onlyFirst, onlySecond, p: mcnemarTwoSided(onlyFirst.length, onlySecond.length), interval: pairedInterval(onlyFirst.length, onlySecond.length, n) };
}

const percent = (p) => (p < 0.001 ? 'less than 0.1%' : `${(100 * p).toFixed(p < 0.1 ? 1 : 0)}%`);
// The comparison in words: a list of sentences.
export function compareText(head, rows, first, second, part = null) {
  const c = compare(head, rows, first, second, part);
  if (c.call === 'counts only') return [`Each question was asked ${head.repeats} times, so only the counts are shown. The same case asked twice is not two cases.`];
  if (c.call === NOTHING) return [`This ${NOTHING}: too few replies could be used. Usable in both versions: ${c.pairs} of ${head.cases} cases.`];
  const x = c.onlyFirst.length, y = c.onlySecond.length, out = [`Right only in ${first}: ${x}. Right only in ${second}: ${y}. Cases compared: ${c.pairs}.`];
  if (x + y === 0) out.push('The two versions never differed, so there is nothing to test.');
  else if (x + y < 6) out.push(`They differed in only ${x + y} ${x + y === 1 ? 'case' : 'cases'}. Below 6, this test can't tell a real difference from chance.`);
  else out.push(`If the version made no difference, a split at least this uneven would come up by chance ${percent(c.p)} of the time (exact McNemar test, two-sided).`);
  if (x + y) { const [lo, hi] = c.interval.map((v) => Math.round(100 * v)); out.push(`Difference, ${first} minus ${second}: ${Math.round((100 * (x - y)) / c.pairs)} points (95% interval ${lo} to ${hi}).`); }
  return out;
}

const pad = (s, n) => String(s).padEnd(n);
export function resultText(head, rows) {
  const groups = countsOf(head, rows), width = 4 + Math.max(7, ...groups.map((g) => `${g.version}${g.part ? `, ${g.part}` : ''}`.length)), { versions, parts } = head.test;
  const out = [`${head.test.title} | ${head.model.name} | ${head.cases} cases${head.repeats > 1 ? `, each question asked ${head.repeats} times` : ''}`, ''];
  out.push(pad('Version', width) + pad('Right', 22) + pad('Wrong', 9) + pad("Can't tell", 13) + pad('Not in form', 14) + 'No reply');
  for (const g of groups) out.push(pad(`${g.version}${g.part ? `, ${g.part}` : ''}`, width) + (g.tested ? pad(`${g.counts.right} of ${g.usable}`, 22) + pad(g.counts.wrong, 9) + pad(g.counts['cant-tell'], 13) : pad(NOTHING, 44)) + pad(g.counts['not-in-form'], 14) + g.counts['no-reply']);
  const missing = groups.reduce((n, g) => n + g.missing, 0);
  if (missing) out.push('', `Replies that never came to be asked for, counted as not usable: ${missing}.`);
  const kinds = {}; for (const g of groups) for (const [k, n] of Object.entries(g.kinds)) kinds[k] = (kinds[k] ?? 0) + n;
  if (Object.keys(kinds).length) out.push('', `Of the replies not in the asked form: ${Object.entries(kinds).map(([k, n]) => `${n} ${k}`).join(', ')}.`);
  for (const part of parts ?? [null]) for (let i = 0; i + 1 < versions.length; i++) out.push('', `${versions[i].name} against ${versions[i + 1].name}${part ? `, ${part}` : ''}`, ...compareText(head, rows, versions[i].name, versions[i + 1].name, part).map((s) => `  ${s}`));
  return out.join('\n');
}
