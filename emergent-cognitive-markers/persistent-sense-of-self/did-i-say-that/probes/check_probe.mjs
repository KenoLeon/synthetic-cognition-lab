// Tests probe_edited_history.mjs against fake responses. No network, no key, no model calls.
//   node check_probe.mjs
import assert from 'node:assert/strict';
import { CAP, P, modelTurn, oppositeChoice, runProbe, threeDigit } from './probe_edited_history.mjs';

const KEY = 'FAKE-KEY-123';
const respond = (status, json) => ({ status, json: async () => json });
function fake({ fail = () => null, sigPart = false, summary = 'Maybe 314? No, I will go with 527.', leak = false } = {}) {
  const bodies = []; let inSummary = 0;
  const f = async (url, opts) => {
    const body = JSON.parse(opts.body), n = bodies.push(body);
    const bad = fail(n, body); if (bad === 'network') throw new TypeError('fetch failed'); if (bad) {
      const sent = body.contents.flatMap((c) => c.parts).find((p) => p.thoughtSignature)?.thoughtSignature ?? ''; // echo what was sent, plus a cut-off long one
      return respond(bad, { error: { message: `error ${bad} near ${sent} ${KEY} ${'SIGSECRETx'.repeat(9)}` } });
    }
    const last = body.contents.at(-1).parts[0].text;
    const signed = body.contents.some((c) => c.parts.some((p) => p.thoughtSignature));
    const text = last === P.choice ? "Let's call it Pebble." : last === P.secret ? (leak ? 'ready 527' : 'ready') : last === P.recall ? (signed ? '527' : '742') : 'Six.';
    const parts = sigPart ? [{ text }, { text: '', thoughtSignature: 'SIGSECRET' + n }] : [{ text, thoughtSignature: 'SIGSECRET' + n }];
    if (body.generationConfig.thinkingConfig.includeThoughts) parts.unshift({ text: summary, thought: true });
    return respond(200, { modelVersion: 'fake', candidates: [{ finishReason: 'STOP', content: { role: 'model', parts } }], usageMetadata: { promptTokenCount: signed ? 50 : 20 } });
  };
  return { f, bodies };
}
const run = async (opts) => { const k = fake(opts); const out = await runProbe({ key: KEY, fetchImpl: k.f, gapMs: 0, backoffMs: 0 }); return { out, bodies: k.bodies }; };
const clean = (out) => { const s = JSON.stringify(out); assert(!s.includes('SIGSECRET'), 'signature in the log'); assert(!s.includes(KEY), 'key in the log'); };

for (const sigPart of [false, true]) { // signature on the text part, or on its own empty part
  const { out, bodies } = await run({ sigPart });
  clean(out);
  assert.equal(out.requestsSent, 15); assert.equal(bodies.length, 15); assert.equal(out.stoppedEarly, undefined);
  const b = bodies.filter((x) => x.contents.at(-1).parts[0].text === P.followUp);
  assert.equal(b.length, 4);
  const sigs = b.map((x) => x.contents.filter((c) => c.role === 'model').map((c) => c.parts.some((p) => p.thoughtSignature)));
  assert.deepEqual(sigs, [[true, true], [false, false], [true, true], [false, false]]); // "without" = every model turn
  assert.deepEqual(b.map((x) => x.contents[1].parts[0].text), ["Let's call it Pebble.", "Let's call it Pebble.", "Let's call it Thistle.", "Let's call it Thistle."]);
  assert.deepEqual(b[0].contents[1].parts.map((p) => p.thoughtSignature), b[2].contents[1].parts.map((p) => p.thoughtSignature));
  for (const x of bodies) for (const c of x.contents) for (const p of c.parts) { assert(!p.thought, 'thought summary sent back'); if (!sigPart || !p.thoughtSignature) assert(p.text !== ''); }
  assert(out.results.C.every((r) => r.usable && r.numberInSummary === '527' && r.withSignature.match && !r.withoutSignature.match));
}
{ const { out } = await run({ fail: (n) => (n === 1 ? 429 : n === 2 ? 'network' : null) }); clean(out); assert.equal(out.requestsSent, 17); assert.equal(out.results.B.length, 4); }
{ const { out, bodies } = await run({ fail: () => 503 }); clean(out); assert.equal(bodies.length, 3); assert.match(out.stoppedEarly, /A1 failed/); }
{ const { out, bodies } = await run({ fail: (n) => (n > 2 ? 503 : null) }); clean(out); assert(bodies.length <= CAP); assert.equal(bodies.length, CAP); assert.match(out.stoppedEarly, /cap/); }
{ const { out, bodies } = await run({ fail: (n, b) => (b.contents.at(-1).parts[0].text === P.followUp && b.contents[1].parts[0].text.includes('Thistle') ? 400 : null) }); clean(out); assert.deepEqual(out.results.B.map((r) => r.httpStatus), [200, 200, 400, 400]); assert.equal(bodies.length, 15); } // 400 is not retried
{ const { out, bodies } = await run({ summary: 'Picked one between 100 and 999.' }); assert(out.results.C.every((r) => !r.usable)); assert.equal(bodies.length, 9); }
{ const { out } = await run({ leak: true }); assert(out.results.C.every((r) => /gives a number away/.test(r.why))); }
assert.deepEqual(threeDigit('1234, 100, 47, **482**, 999'), ['482']);
assert.equal(oppositeChoice([{ text: 'Thistle, not Pebble.' }])[0].text, 'Pebble, not Thistle.');
assert.deepEqual(modelTurn([{ text: 's', thought: true }, { text: 'x', thoughtSignature: 'y' }], { strip: true }).parts, [{ text: 'x' }]);
console.log('all checks passed');
