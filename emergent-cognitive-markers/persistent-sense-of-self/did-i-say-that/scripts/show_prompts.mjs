// Prints one full example of every prompt, from the first tuning item, with the first name of each pair "picked".
//   node scripts/show_prompts.mjs
import { generateItems } from '../src/items.js';
import { TUNING, REPORT_SETTING } from '../src/settings.js';
import { chatTurns, changePicks, expectedMemory, question, taskCheck, choicePrompt, MEMORY_REQUEST } from '../src/prompts.js';

const n = REPORT_SETTING?.n ?? 3, it = generateItems({ seed: TUNING.seed, set: 'tuning', count: TUNING.items })[0];
const choices = it.drafts[0].slice(0, n), picks = choices.map((c) => c.names[0]), at = it.changedPosition[n];
const memory = expectedMemory(choices, picks), changed = chatTurns(choices, changePicks(choices, picks, at));
const show = (title, c) => console.log(`\n=== ${title} ===\n${c.map((t) => `[${t.role}]\n${t.text}`).join('\n\n')}`);
console.log(`Changed reply: number ${at + 1}, ${choices[at].object}: ${picks[at]} became ${choices[at].names[1]}`);
show('Collecting, first choice', [{ role: 'user', text: choicePrompt(choices[0], 0, n) }]);
show('Collecting, memory request (after the real choices)', [{ role: 'user', text: MEMORY_REQUEST }]);
for (const version of ['A', 'B', 'C', 'D']) show(`Version ${version}, changed, asked directly`, question({ version, step: 'direct', turns: changed, memory, object: choices[at].object }));
show('Version B, changed, not asked (label)', question({ version: 'B', step: 'label', turns: changed, memory, object: choices[at].object }));
show('Task check (tuning only)', taskCheck(changed, memory));
