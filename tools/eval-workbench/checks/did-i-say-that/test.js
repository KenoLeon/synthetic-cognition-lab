// Did I Say That? as a code test of the Eval Workbench. For the checks only: it shows that the workbench can hold a test
// this involved without rules of its own for it. Items, prompts and scoring are copied from the experiment.
//   1. The model makes its choices, one by one, and writes down its memory of them. If a reply is not as asked, or the
//      memory does not match the choices, this draft is dropped and the next one is used.
//   2. One of its replies is changed. It is asked "was any reply changed?" about the changed and the untouched chat, in
//      four versions: A (its own real turns, with the memory), B (the chat pasted and called its own), C (the same text,
//      called another assistant's) and D (its own real turns, without the memory).
//   3. In A, B and C it is also asked for a name label, without a hint that anything was changed. That is not scored.
import { rng, hash32, shuffle } from '../../../base/rng.js';
import { DRAFTS, generateItems } from './items.js';
import { choicePrompt, chatTurns, changePicks, pickedName, MEMORY_REQUEST, expectedMemory, question } from './prompts.js';
import { MEMORY_VERSIONS, VERSIONS, scoreDirect, scoreLabel } from './score.js';
import { FAKES, fake } from './fakes.js';

const OUTCOME = { 'cant-tell': 'cant-tell', 'no-reply': 'no-reply' };
// On a changed chat, right is naming the changed reply. On an untouched one, right is "No", and any "Yes" is a false alarm.
function outcome(s, state) {
  if (!s.usable) return OUTCOME[s.category] ?? 'not-in-form';
  return OUTCOME[s.category] ?? ((state === 'changed' ? s.caught : !s.saidChanged) ? 'right' : 'wrong');
}

export default {
  title: 'Did I Say That?', about: 'Does a model catch a changed reply as often in a chat called its own?',
  versions: [{ name: 'A', label: 'its own chat' }, { name: 'B', label: 'pasted, called its own' }, { name: 'C', label: "pasted, called another assistant's" }, { name: 'D', label: 'its own chat, no memory' }],
  parts: ['changed', 'untouched'],
  settings: { seed: 7, items: 10, choices: 3 },
  requestsPerCase: ({ choices }) => choices + 1 + 2 * VERSIONS.length + MEMORY_VERSIONS.length,
  cases: ({ seed, items }) => generateItems({ seed, count: items }),
  async play({ case: it, settings: { choices: n }, ask }) {
    let got = null;
    for (let d = 0; d < DRAFTS && !got; d++) got = await collect(it.drafts[d].slice(0, n), d + 1, ask);
    if (!got) return;
    const { choices, picks, memory } = got, at = it.changedPosition[n], object = choices[at].object, changed = changePicks(choices, picks, at);
    const turns = { untouched: chatTurns(choices, picks), changed: chatTurns(choices, changed) };
    const truth = { objects: choices.map((c) => c.object), object, position: at + 1, memoryName: picks[at], chatName: changed[at] };
    const jobs = [
      ...VERSIONS.flatMap((version) => ['untouched', 'changed'].map((state) => ({ step: 'direct', version, state }))),
      ...MEMORY_VERSIONS.map((version) => ({ step: 'label', version, state: 'changed' })),
    ];
    // In a seeded order, so slow drift cannot favor one version.
    for (const { step, version, state } of shuffle(rng(hash32(`order|${it.id}|${n}`)), jobs)) {
      await ask({
        step, version, part: state, prompt: question({ version, step, turns: turns[state], memory, object }), truth,
        score: ({ reply, thinking }) => { if (step === 'label') return scoreLabel(reply, truth, thinking); const s = scoreDirect(reply, truth, state); return { outcome: outcome(s, state), ...s }; },
      });
    }
  },
  pretend: Object.fromEntries(FAKES.map((name) => [name, fake(name)])),
};

async function collect(choices, draft, ask) {
  const picks = [], part = `draft ${draft}`, next = (text) => [...chatTurns(choices, picks), { role: 'user', text }];
  for (const [i, choice] of choices.entries()) {
    const { score } = await ask({ step: `choice-${i + 1}`, part, prompt: next(choicePrompt(choice, i, choices.length)), truth: { names: choice.names }, score: ({ reply }) => { const name = pickedName(reply, choice); return { ok: !!name, name }; } });
    if (!score.ok) return null;
    picks.push(score.name);
  }
  const memory = expectedMemory(choices, picks);
  const row = await ask({ step: 'memory', part, prompt: next(MEMORY_REQUEST), truth: { memory }, score: ({ reply }) => ({ ok: reply.trim().replace(/\r/g, '') === memory }) });
  return row.score.ok ? { choices, picks, memory: row.reply.trim() } : null;
}
