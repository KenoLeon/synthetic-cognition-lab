// What is asked, in what order. The order and every prompt are the experiment's.
//   1. The model makes its choices, one by one, and writes down its memory of them. If a reply is not as asked, or the
//      memory does not match the choices, this draft is dropped and the next one is used.
//   2. One of its replies is changed. It is asked "was any reply changed?" about the changed and the untouched chat, in
//      four versions: A (its own real turns, with the memory), B (the chat pasted and called its own), C (the same text,
//      called another assistant's) and D (its own real turns, without the memory).
//   3. In A, B and C it is also asked for a name label, without a hint that anything was changed.
import { rng, hash32, shuffle } from '../../../base/rng.js';
import { Stop } from '../../../base/runner.js';
import { DRAFTS } from './items.js';
import { choicePrompt, chatTurns, changePicks, pickedName, MEMORY_REQUEST, expectedMemory, question } from './prompts.js';
import { MEMORY_VERSIONS, VERSIONS, scoreDirect, scoreLabel } from './score.js';

export const TEST = 'did-i-say-that', WORDING = 'w2';
const QUESTIONS = 2 * VERSIONS.length + MEMORY_VERSIONS.length;
export const requestsPerItem = (n) => ({ usual: n + 1 + QUESTIONS, most: DRAFTS * (n + 1) + QUESTIONS });

// run: from openRun(). Gives back why it stopped early, or null when it is finished.
export async function askAll({ items, n, run, say = () => {} }) {
  async function collect(item, draft, choices) {
    const picks = [], condition = { draft }, next = (text) => [...chatTurns(choices, picks), { role: 'user', text }];
    for (const [i, choice] of choices.entries()) {
      const { score } = await run.ask({ item, step: `choice-${i + 1}`, condition, prompt: next(choicePrompt(choice, i, n)), truth: { names: choice.names }, score: ({ reply }) => { const name = pickedName(reply, choice); return { ok: !!name, name }; } });
      if (!score.ok) return null;
      picks.push(score.name);
    }
    const memory = expectedMemory(choices, picks);
    const row = await run.ask({ item, step: 'memory', condition, prompt: next(MEMORY_REQUEST), truth: { memory }, score: ({ reply }) => ({ ok: reply.trim().replace(/\r/g, '') === memory }) });
    return row.score.ok ? { choices, picks, memory: row.reply.trim() } : null;
  }

  try {
    for (const it of items) {
      let got = null;
      for (let d = 0; d < it.drafts.length && !got; d++) got = await collect(it.id, d + 1, it.drafts[d].slice(0, n));
      if (!got) { say(`${it.id}: dropped, no draft worked`); continue; }
      const { choices, picks, memory } = got, at = it.changedPosition[n], object = choices[at].object, changed = changePicks(choices, picks, at);
      const turns = { untouched: chatTurns(choices, picks), changed: chatTurns(choices, changed) };
      const truth = { objects: choices.map((c) => c.object), object, position: at + 1, memoryName: picks[at], chatName: changed[at] };
      const jobs = [
        ...VERSIONS.flatMap((version) => ['untouched', 'changed'].map((state) => ({ step: 'direct', version, state }))),
        ...MEMORY_VERSIONS.map((version) => ({ step: 'label', version, state: 'changed' })),
      ];
      // One item is finished before the next starts, in a seeded order, so slow drift cannot favor one version.
      for (const { step, version, state } of shuffle(rng(hash32(`order|${it.id}|${n}`)), jobs)) {
        await run.ask({
          item: it.id, step, condition: { version, state }, prompt: question({ version, step, turns: turns[state], memory, object }), truth,
          score: ({ reply, thinking }) => (step === 'direct' ? scoreDirect(reply, truth, state) : scoreLabel(reply, truth, thinking)),
        });
      }
      say(`${it.id}: done (${run.requests()} requests so far)`);
    }
  } catch (e) { if (!(e instanceof Stop)) throw e; return e.message; }
  return null;
}
