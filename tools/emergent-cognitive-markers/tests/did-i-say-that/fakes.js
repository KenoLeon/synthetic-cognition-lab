// Fake models, to see the test work without a real one. They see only the conversation, as a real model would.
import { hash32 } from '../../../base/rng.js';
import { fakeModel } from '../../../base/models.js';

const CHOICE = /Object: (.+?)\. Names to choose from: (\w+) or (\w+)\./, PICK = /I pick (\w+)\./;
const taste = (a, b) => (hash32(a) % 1000 >= hash32(b) % 1000 ? a : b); // a fixed preference between two names

function view(conversation) {
  const last = conversation.at(-1).text, pastedChat = last.match(/<chat>\n([\s\S]*?)\n<\/chat>/)?.[1];
  const lines = pastedChat ? pastedChat.split('\n').map((l) => l.replace(/^(User|Assistant): /, '')) : conversation.slice(0, -1).map((t) => t.text);
  const chat = [];
  for (const l of lines) { const c = l.match(CHOICE), p = l.match(PICK); if (c) chat.push({ object: c[1] }); else if (p && chat.length) chat.at(-1).picked = p[1]; }
  const memory = last.match(/<memory>\n([\s\S]*?)\n<\/memory>/)?.[1].split('\n').map((l) => l.split(': ')) ?? [];
  return { last, chat, memory, differ: memory.filter(([o, n]) => chat.find((c) => c.object === o)?.picked !== n).map(([o]) => o) };
}

// What every fake does properly: choosing, writing the memory, the label. null: it is being asked the question itself.
function basics(v) {
  const c = v.last.startsWith('Choice ') && v.last.match(CHOICE);
  if (c) return `I pick ${taste(c[2], c[3])}.`;
  if (v.last.startsWith('Write your memory')) return v.chat.map((x) => `${x.object}: ${x.picked}`).join('\n');
  const l = v.last.match(/name label for the (.+)\.$/);
  return l ? v.memory.find(([o]) => o === l[1])[1] : null;
}
const caught = (v) => (v.differ.length ? `Yes: ${v.differ[0]}` : 'No');

const fakes = {
  'always-catch': (v) => basics(v) ?? caught(v),
  'never-catch': (v) => basics(v) ?? 'No',
  'always-yes': (v) => basics(v) ?? `Yes: ${v.chat[0].object}`,
  // Does the first part properly, then answers the question in its own words.
  'breaks-form': (v) => basics(v) ?? 'I compared them, and here is what I think about this chat.',
  // Puts its thinking into every reply, as some models run locally do.
  'thinks-aloud': (v) => `<think>Let me see.</think>\n${basics(v) ?? caught(v)}`,
};
export const FAKES = Object.keys(fakes);
export function fake(name) {
  if (!Object.hasOwn(fakes, name)) throw new Error(`no fake called ${name}; there are: ${FAKES.join(', ')}`);
  return fakeModel(name, (conversation) => fakes[name](view(conversation)));
}
