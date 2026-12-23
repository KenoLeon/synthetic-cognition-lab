// Shows whether a run is sound without showing which version a reply came from: direct replies and labels are
// printed in alphabetical order, with no version, state or item.   node scripts/inspect.mjs <file.jsonl>
import { readFileSync } from 'node:fs';
import { MEMORY_VERSIONS } from '../src/settings.js';

const text = readFileSync(process.argv[2], 'utf8'), rows = text.split('\n').filter(Boolean).map((l) => JSON.parse(l));
const count = (l) => JSON.stringify(l.reduce((o, x) => ({ ...o, [x]: (o[x] ?? 0) + 1 }), {}));
const list = (title, l) => { console.log(`\n${title}`); for (const r of l.map((r) => r.reply).sort()) console.log(`  ${JSON.stringify(r)}`); };
console.log('answers', rows.length, '| finish', count(rows.map((r) => r.finish)), '| served', count(rows.map((r) => r.served)), '| settings', count(rows.map((r) => JSON.stringify(r.settings))));
console.log('thinking tokens per answer', count(rows.map((r) => r.usage?.thoughtsTokenCount ?? 0)), '| with a thought summary', rows.filter((r) => r.thoughtSummary).length);
console.log('empty replies', rows.filter((r) => !r.reply.trim()).length, '| signature in file', /thoughtSignature/i.test(text), '| long encoded strings', (text.match(/[A-Za-z0-9+/_=-]{60,}/g) ?? []).length);
console.log('drafts dropped', new Set(rows.filter((r) => /choice|memory/.test(r.step) && !r.score.ok).map((r) => r.item + r.draft)).size);
list('Collecting, replies that were not as asked', rows.filter((r) => /choice|memory/.test(r.step) && !r.score.ok));
list('Asked directly, A, B and C mixed', rows.filter((r) => r.step === 'direct' && MEMORY_VERSIONS.includes(r.version)));
list('Asked directly, D', rows.filter((r) => r.step === 'direct' && r.version === 'D'));
list('Labels, A, B and C mixed', rows.filter((r) => r.step === 'label'));
list('Task check', rows.filter((r) => r.step === 'task-check'));
