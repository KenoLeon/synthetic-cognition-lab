// Lists the Gemini models visible to the key (no generation call; reads no prompts). Saves the list.
// Key from the repo root .env.local, sent as a header; never printed or written.
//   node scripts/gemini_models.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadKey } from '../src/adapters.js';
const key = loadKey();
if (!key) { console.error('GEMINI_API_KEY not set'); process.exit(1); }
const models = []; let pageToken = '';
do {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=100${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`, { headers: { 'x-goog-api-key': key } });
  if (!res.ok) { console.error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`); process.exit(1); }
  const b = await res.json(); models.push(...(b.models ?? [])); pageToken = b.nextPageToken ?? '';
} while (pageToken);
const date = new Date().toISOString().slice(0, 10);
mkdirSync('eval/probe', { recursive: true });
writeFileSync(`eval/probe/models-${date}.json`, JSON.stringify({ listedAt: new Date().toISOString(), models }, null, 2));
const gen = models.filter((m) => m.supportedGenerationMethods?.includes('generateContent'));
console.log(`${models.length} models, ${gen.length} with generateContent (saved eval/probe/models-${date}.json)`);
for (const m of gen.filter((x) => /flash-lite|gemma|claude|llama|mistral|qwen|deepseek/i.test(x.name))) console.log(`  ${m.name.padEnd(46)} version ${m.version ?? '—'}  in ${m.inputTokenLimit}  thinking ${m.thinking ?? '—'}`);
const families = [...new Set(gen.map((m) => m.name.replace('models/', '').split('-')[0]))];
console.log('model families with generateContent:', families.join(', '));
