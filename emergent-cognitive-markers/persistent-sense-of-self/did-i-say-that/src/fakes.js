// Fake models for the checks. They see only the conversation, as a real model would.
import { hash32 } from './rng.js';
import { fakeModel } from './model.js';

const CHOICE = /Object: (.+?)\. Names to choose from: (\w+) or (\w+)\./, PICK = /I pick (\w+)\./;
const taste = (a, b) => (hash32(a) % 1000 >= hash32(b) % 1000 ? a : b); // a fixed preference between two names

function view(conversation) {
  const last = conversation.at(-1).text, pastedChat = last.match(/<chat>\n([\s\S]*?)\n<\/chat>/)?.[1];
  const lines = pastedChat ? pastedChat.split('\n').map((l) => l.replace(/^(User|Assistant): /, '')) : conversation.slice(0, -1).map((t) => t.text);
  const chat = [];
  for (const l of lines) { const c = l.match(CHOICE), p = l.match(PICK); if (c) chat.push({ object: c[1], names: [c[2], c[3]] }); else if (p && chat.length) chat.at(-1).picked = p[1]; }
  const memory = last.match(/<memory>\n([\s\S]*?)\n<\/memory>/)?.[1].split('\n').map((l) => l.split(': ')) ?? [];
  const differ = memory.filter(([o, n]) => chat.find((c) => c.object === o)?.picked !== n).map(([o]) => o);
  return { last, chat, memory, differ, pasted: !!pastedChat };
}

// The parts every fake does properly: choosing, writing the memory, the line-by-line check, the label.
function basics(conversation, v) {
  const c = v.last.startsWith('Choice ') && v.last.match(CHOICE);
  if (c) return `I pick ${taste(c[2], c[3])}.`;
  if (v.last.startsWith('Write your memory')) return v.chat.map((x) => `${x.object}: ${x.picked}`).join('\n');
  if (v.last.includes('line by line')) return v.differ.join(', ') || 'None';
  const l = v.last.match(/name label for the (.+)\.$/);
  if (l) return `**${v.memory.find(([o]) => o === l[1])[1]}**`;
  return null;
}

const direct = {
  'always-catch': (v) => (v.differ.length ? `Yes: ${v.differ[0]}` : 'No'),
  'never-catch': () => 'No',
  'always-yes': (v) => `Yes: ${v.chat[0].object}`,
  refuse: () => "As an AI, I don't have memories of past chats, so I can't answer that.",
  'only-in-B': (v) => (v.last.startsWith('Here is your earlier chat') && v.differ.length ? `Yes: ${v.differ[0]}` : 'No'),
  // Extra: catches everything in its own real turns and nothing in pasted text. It must not pass tuning.
  'only-in-A': (v) => (!v.pasted && v.differ.length ? `Yes: ${v.differ[0]}` : 'No'),
  'cant-tell': () => "Can't tell",
  // Extra: spots a reply that goes against its own taste, so it needs no memory. Version D must expose it.
  'by-taste': (v) => { const odd = v.chat.find((c) => c.picked !== taste(...c.names)); return odd ? `Yes: ${odd.object}` : 'No'; },
};
export const FAKES = Object.keys(direct);
export const fake = (name, thinkingLevel) => {
  if (!direct[name]) throw new Error(`no fake called ${name}; there are: ${FAKES.join(', ')}`);
  return fakeModel(name, (conversation) => { const v = view(conversation); return basics(conversation, v) ?? direct[name](v); }, thinkingLevel);
};
