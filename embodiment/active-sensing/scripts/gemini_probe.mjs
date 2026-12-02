// Free-tier probe before the dev run: one trivial generateContent call with the run's settings.
// Logs HTTP status, modelVersion, usage and any error text; stops if anything mentions billing or a
// paid tier. Writes eval/probe/probe-<date>[-<HHMM>].json (no key; only the first 8 hex digits of the
// key's SHA-256, so later runs can show the same key was used).   node scripts/gemini_probe.mjs
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { loadKey, geminiAdapter } from '../src/adapters.js';
const key = loadKey();
if (!key) { console.error('GEMINI_API_KEY not set'); process.exit(1); }
const a = geminiAdapter({ key });
const t0 = new Date();
const r = await a.send([{ role: 'user', parts: [{ text: 'Reply with JSON {"answer": <the number 2+2>}.' }] }]);
const out = { at: t0.toISOString(), keySha256First8: createHash('sha256').update(key).digest('hex').slice(0, 8), model: a.model, generationConfig: a.generationConfig, status: r.status, modelVersion: r.modelVersion, usage: r.usage, text: r.text, error: r.error, tier: a.tier };
const flagged = /billing|paid|prepay|credit|charge/i.test(JSON.stringify(r.response));
out.billingOrPaidMention = flagged;
mkdirSync('eval/probe', { recursive: true });
let path = `eval/probe/probe-${t0.toISOString().slice(0, 10)}.json`;
if (existsSync(path)) path = path.replace('.json', `-${t0.toISOString().slice(11, 16).replace(':', '')}.json`);
writeFileSync(path, JSON.stringify({ ...out, response: r.response }, null, 2));
console.log(JSON.stringify(out, null, 2));
if (flagged) { console.error('STOP: the response mentions billing or a paid tier.'); process.exit(2); }
