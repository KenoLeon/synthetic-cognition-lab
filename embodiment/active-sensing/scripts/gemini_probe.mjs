// Free-tier probe before the dev run: one trivial generateContent call with the run's settings.
// Logs HTTP status, modelVersion, usage and any error text; stops if anything mentions billing or a
// paid tier. Writes eval/probe/probe-<date>.json (no key).   node scripts/gemini_probe.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadKey, geminiAdapter } from '../src/adapters.js';
const key = loadKey();
if (!key) { console.error('GEMINI_API_KEY not set'); process.exit(1); }
const a = geminiAdapter({ key });
const t0 = new Date();
const r = await a.send([{ role: 'user', parts: [{ text: 'Reply with JSON {"answer": <the number 2+2>}.' }] }]);
const out = { at: t0.toISOString(), model: a.model, generationConfig: a.generationConfig, status: r.status, modelVersion: r.modelVersion, usage: r.usage, text: r.text, error: r.error, tier: a.tier };
const flagged = /billing|paid|prepay|credit|charge/i.test(JSON.stringify(r.response));
out.billingOrPaidMention = flagged;
mkdirSync('eval/probe', { recursive: true });
writeFileSync(`eval/probe/probe-${t0.toISOString().slice(0, 10)}.json`, JSON.stringify({ ...out, response: r.response }, null, 2));
console.log(JSON.stringify(out, null, 2));
if (flagged) { console.error('STOP: the response mentions billing or a paid tier.'); process.exit(2); }
