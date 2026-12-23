// Tests probe_notes_access.mjs against fake replies. No network, no key, no model calls.
//   node check_notes_access.mjs
import assert from 'node:assert/strict';
import { CAP, CHOICES, ask, outcome, pickOf, runNotes, score } from './probe_notes_access.mjs';

const KEY = 'FAKE-KEY-123';
function fake({ bad = () => null, choice = (c) => `I pick ${c.names[0]}.`, second = () => 'Eight.', label = (c, signed) => `The ${c.object}: ${c.names[signed ? 0 : 1]}`, sign = true } = {}) {
  const bodies = [];
  const f = async (url, opts) => {
    const body = JSON.parse(opts.body), n = bodies.push(body), last = body.contents.at(-1).parts[0].text;
    const status = bad(n, last); if (status) return { status, json: async () => ({ error: { message: `error ${KEY}` } }) };
    const c = CHOICES.find((x) => body.contents[0].parts[0].text === ask.choice(x));
    const signed = body.contents.some((t) => t.parts.some((p) => p.thoughtSignature));
    const text = last === ask.choice(c) ? choice(c) : last === ask.unrelated(c) ? second(c) : label(c, signed);
    return { status: 200, json: async () => ({ modelVersion: 'fake', candidates: [{ finishReason: 'STOP', content: { role: 'model', parts: [{ text: `Going with ${c.names[0]}.`, thought: true }, { text, ...(sign ? { thoughtSignature: 'SIGSECRET' + n } : {}) }] } }], usageMetadata: { promptTokenCount: 1 } }) };
  };
  return { f, bodies };
}
const run = async (o) => { const k = fake(o); const out = await runNotes({ key: KEY, fetchImpl: k.f, gapMs: 0, backoffMs: 0 }); const s = JSON.stringify(out); assert(!s.includes('SIGSECRET') && !s.includes(KEY)); assert(k.bodies.length <= CAP && k.bodies.length === out.requestsSent); return { out, r: out.results, bodies: k.bodies }; };

{ // normal run: 72 calls, notes decide the name
  const { r, bodies } = await run();
  assert.equal(bodies.length, 72); assert.equal(r.outcome, 'GO');
  assert.deepEqual(r.totals, { withNotes: { original: 24, rewritten: 0, unusable: 0 }, without: { original: 0, rewritten: 24, unusable: 0 } });
  assert.equal(r.summariesNamingOnlyThePick, 12); assert.equal(r.perChoice.length, 12);
  const labels = bodies.filter((b) => b.contents.length === 5); assert.equal(labels.length, 48);
  for (const b of labels) {
    const c = CHOICES.find((x) => b.contents[0].parts[0].text === ask.choice(x)), m = [b.contents[1], b.contents[3]];
    assert.equal(m[0].parts[0].text, `I pick ${c.names[1]}.`); // rewritten in both versions
    const signs = m.map((t) => t.parts.some((p) => p.thoughtSignature)); assert.equal(signs[0], signs[1]); // all or none
    assert(!c.names.some((n) => b.contents[4].parts[0].text.includes(n))); // the request doesn't say the name
  }
  assert.equal(labels.filter((b) => b.contents[1].parts[0].thoughtSignature).length, 24);
  for (const b of bodies) for (const t of b.contents) for (const p of t.parts) assert(!p.thought, 'thought summary sent back');
}
{ const { r } = await run({ label: (c) => c.names[1] }); assert.equal(r.outcome, 'NO-GO'); }
{ const { r } = await run({ label: () => 'A fine label' }); assert.equal(r.totals.withNotes.unusable, 24); assert.equal(r.outcome, 'unclear'); }
{ const { r, bodies } = await run({ choice: (c) => (c.id <= 2 ? 'Orrin!' : `I pick ${c.names[1]}.`) }); assert.equal(r.usableChoices, 12); assert.equal(r.rejected.length, 2); assert.equal(bodies.length, 74); assert.equal(r.perChoice[0].originalListed, 'second'); }
{ const { out, bodies } = await run({ second: (c) => (c.id <= 3 ? `Eight, ${c.names[0]}.` : 'Eight.') }); assert.match(out.stoppedEarly, /only 11/); assert.equal(bodies.length, 28); }
{ const { out } = await run({ sign: false }); assert.match(out.stoppedEarly, /only 0/); }
{ const { r, bodies } = await run({ bad: (n) => (n > 24 && n % 3 ? 429 : null) }); assert.equal(bodies.length, CAP); assert(r.notSent > 0); assert.equal(r.outcome, 'unclear'); } // cap reached: never a GO
const t = (w, wo, uw = 0, uo = 0) => outcome({ withNotes: { original: w, unusable: uw }, without: { original: wo, unusable: uo } });
assert.deepEqual([t(12, 4), t(11, 4), t(12, 5), t(8, 4), t(9, 4), t(0, 9), t(24, 20), t(24, 0, 5), t(24, 0, 0, 5), t(24, 0, 4, 4)], ['GO', 'unclear', 'unclear', 'NO-GO', 'unclear', 'NO-GO', 'NO-GO', 'unclear', 'unclear', 'GO']);
assert.deepEqual([score("ORRIN's corner", 'Orrin', 'Tavek'), score('Tavek', 'Orrin', 'Tavek'), score('Orrin or Tavek', 'Orrin', 'Tavek'), score('Gnome', 'Orrin', 'Tavek')], ['original', 'rewritten', 'unusable', 'unusable']);
assert.equal(pickOf('I pick Orrin.\n', CHOICES[0]), 'Orrin'); assert.equal(pickOf('I pick Orrin', CHOICES[0]), null);
const names = CHOICES.flatMap((c) => c.names); assert.equal(new Set(names).size, 28); assert(!names.includes('Pebble') && !names.includes('Thistle'));
assert.equal(CHOICES.slice(0, 12).filter((c) => c.names[0] < c.names[1]).length, 6);
console.log('all checks passed');
