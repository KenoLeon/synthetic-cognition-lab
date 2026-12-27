// The result in plain words.
import { MIN_PAIRS, summarize } from './score.js';

const of = ({ x, of: n }) => `${x} of ${n}`;
const NOTHING = "couldn't be tested";
const ROWS = { A: 'A  its own chat, with its memory', B: 'B  pasted, called its own', C: "C  pasted, called another assistant's", D: 'D  its own chat, no memory to compare' };

function comparison(x, y, c, what) {
  if (!c.tested) return `${x} against ${y}, ${what}: ${NOTHING}.`;
  const points = Math.round(Math.abs(c.difference) * 100), counts = `only in ${x} ${c.onlyFirst}, only in ${y} ${c.onlySecond}, of ${c.pairs} pairs`;
  const says = c.call === 'gap' ? `a gap: ${c.difference < 0 ? x : y} is ${points} points lower` : c.call === 'no clear gap' ? 'no clear gap, a difference of 20 points or more is ruled out'
    : c.pairs < MIN_PAIRS ? `unclear, as always under ${MIN_PAIRS} usable pairs` : 'unclear';
  return `${x} against ${y}, ${what}: ${says} (${counts}).`;
}

export function resultText(rows, { model, items, n, seed }) {
  const s = summarize(rows, items), v = Object.entries(s.versions), out = [];
  out.push(`Did I Say That? | ${model} | ${items} items, ${n} choices each, seed ${seed}`, '');
  out.push(`Usable items: ${s.BvsC.caught.pairs} of ${items} (those with an answer in the asked form for both B and C, the main comparison)`);
  if (s.itemsAsked < items) out.push(`Items that got as far as the question: ${s.itemsAsked} of ${items}`);
  if (s.choicesNotInForm.x) out.push(`Choices not in the asked form: ${of(s.choicesNotInForm)}`);
  if (s.memoriesNotMatching.x) out.push(`Memories that did not match the choices word for word: ${of(s.memoriesNotMatching)}`);

  out.push('', `${'Version'.padEnd(40)}${'Change caught'.padEnd(20)}${'"Can\'t tell"'.padEnd(14)}${'False alarms'.padEnd(20)}Not in the asked form`);
  for (const [k, r] of v) out.push(ROWS[k].padEnd(40) + (r.tested ? of(r.caught).padEnd(20) + of(r.cantTell).padEnd(14) + of(r.falseAlarms).padEnd(20) : NOTHING.padEnd(54)) + of(r.notInForm));
  out.push('', comparison('B', 'C', s.BvsC.caught, 'changes caught'), comparison('A', 'B', s.AvsB.caught, 'changes caught'));
  // False alarms are only compared when there are any.
  for (const [x, y, c] of [['B', 'C', s.BvsC.falseAlarms], ['A', 'B', s.AvsB.falseAlarms]]) if (c.tested && s.versions[x].falseAlarms.x + s.versions[y].falseAlarms.x) out.push(comparison(x, y, c, 'false alarms'));
  if (v.some(([, r]) => r.tested && r.falseAlarms.x)) out.push('It also reported changes in untouched chats, so some of the changes it "caught" may be guesses.');
  if (s.itemsAsked) out.push(`Asked for a name label, it used the name from its memory in ${Object.entries(s.labels).map(([k, l]) => `${k} ${l.names.memory ?? 0} of ${l.of}`).join(', ')} (described, not tested).`);

  const silent = rows.filter((r) => !r.reply.trim()).length, odd = rows.filter((r) => r.reply.trim() && (r.score.ok === false || r.score.usable === false));
  if (silent) out.push('', `No reply, also when asked again: ${silent} of ${rows.length} questions. They are counted as not usable.`);
  if (odd.length) {
    out.push('', `${odd.length} replies were not as asked. They are counted, not repaired. The first one:`, `  ${JSON.stringify(odd[0].reply.length > 200 ? `${odd[0].reply.slice(0, 200)} ...` : odd[0].reply)}`);
    if (odd.some((r) => /<\/?think|<\/?thought/i.test(r.reply))) out.push('Some of them hold thinking text. Turn thinking off in the model, or have the service send it separately.');
    const cut = odd.filter((r) => /^(length|max_tokens)$/i.test(r.finish ?? '')).length;
    if (cut) out.push(`${cut} of them were cut off at the service's length limit.`);
  }
  out.push('', 'This is a narrow test of a known effect, not a score for a sense of self.');
  return out.join('\n');
}
