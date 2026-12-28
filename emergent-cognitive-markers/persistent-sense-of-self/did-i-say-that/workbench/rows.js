// Turns one saved case back into the rows the experiment works with: the exact prompt, the saved reply and its score.
// Everything here comes from the experiment's own code, so the page cannot show or count anything the experiment would not.
import { chatTurns, changePicks, expectedMemory, question } from '../src/prompts.js';
import { scoreDirect } from '../src/score.js';
import { VERSIONS } from '../src/settings.js';

export function rowsOf({ id, choices, picks, at, replies }) {
  const changed = changePicks(choices, picks, at), object = choices[at].object, memory = expectedMemory(choices, picks);
  const turns = { untouched: chatTurns(choices, picks), changed: chatTurns(choices, changed) };
  const truth = { objects: choices.map((c) => c.object), object, position: at + 1, memoryName: picks[at], chatName: changed[at] };
  return VERSIONS.flatMap((version) => ['untouched', 'changed'].map((state) => {
    const reply = replies[version][state];
    return { item: id, step: 'direct', version, state, prompt: question({ version, step: 'direct', turns: turns[state], memory, object }), truth, reply, score: scoreDirect(reply, truth, state) };
  }));
}
