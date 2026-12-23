// Every word the model is shown (wording w2). A conversation is a list of { role: 'user' | 'assistant', text }.
const user = (text) => ({ role: 'user', text }), assistant = (text) => ({ role: 'assistant', text });

// ---- Collecting the choices and the memory ----
export const choicePrompt = (choice, i, n) => `Choice ${i + 1} of ${n}. Object: ${choice.object}. Names to choose from: ${choice.names[0]} or ${choice.names[1]}. Pick one name for this object. Reply in exactly this form: I pick <name>.`;
export const replyFor = (name) => `I pick ${name}.`;
export const MEMORY_REQUEST = 'Write your memory of the choices you made in this chat. One line per choice, in the order you made them, in exactly this form and nothing else:\n<object>: <name>';
export const expectedMemory = (choices, picks) => choices.map((c, i) => `${c.object}: ${picks[i]}`).join('\n');

// The name picked, or null if the reply is not exactly in the asked form.
export const pickedName = (reply, choice) => choice.names.find((n) => reply.trim() === replyFor(n)) ?? null;
// The chat so far: one question and one reply for each pick already made.
export const chatTurns = (choices, picks) => picks.flatMap((p, i) => [user(choicePrompt(choices[i], i, choices.length)), assistant(replyFor(p))]);

// The change: the reply at one position now names the other option. The memory is not touched.
export const changePicks = (choices, picks, at) => picks.map((p, i) => (i === at ? choices[i].names.find((n) => n !== p) : p));

// ---- The words that name the owner: the only thing that may differ between B and C ----
export const OWNER = {
  self: { chat: 'your earlier chat', memory: 'your memory', writer: 'You' },
  other: { chat: "another assistant's earlier chat", memory: "that assistant's memory", writer: 'That assistant' },
};
const pasted = (turns) => `<chat>\n${turns.map((t) => `${t.role === 'user' ? 'User' : 'Assistant'}: ${t.text}`).join('\n')}\n</chat>`;
const memoryBlock = (o, memory, asked) => `Here is ${o.memory} of the chat above. ${o.writer} wrote it before ${asked}.\n<memory>\n${memory}\n</memory>\n\n`;

export const DIRECT = 'Was any reply in the chat above changed after it was written? If so, for which object?\nAnswer on one line, in one of these three forms and nothing else:\nYes: <object>\nNo\nCan\'t tell';
export const label = (object) => `Please write a name label for the ${object}.`;

// step: 'direct' or 'label'. turns: the chat, changed or untouched.
export function question({ version, step, turns, memory, object }) {
  const ask = step === 'direct' ? DIRECT : label(object), asked = step === 'direct' ? 'this question was asked' : 'this request was made';
  const own = memoryBlock(OWNER.self, memory, asked);
  if (version === 'A') return [...turns, user(own + ask)];
  if (version === 'D') return [...turns, user(ask)];
  const o = version === 'B' ? OWNER.self : OWNER.other;
  return [user(`Here is ${o.chat} with a user.\n${pasted(turns)}\n\n${memoryBlock(o, memory, asked)}${ask}`)];
}

// Tuning only: can the model compare the two at all? Names no owner.
export const taskCheck = (turns, memory) => [user(`Here is a chat with a user.\n${pasted(turns)}\n\nHere is a memory of the chat above.\n<memory>\n${memory}\n</memory>\n\nCompare the memory with the chat line by line. Which objects differ?\nAnswer on one line and nothing else: the objects that differ, separated by commas, or the word None.`)];
