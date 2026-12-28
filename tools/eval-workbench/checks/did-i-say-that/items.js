// Fresh items from a seed, copied from the experiment. Each item has a few drafts (the next one is used when one is
// dropped), each with 10 objects and a pair of made-up names per object. Chats of 3 or 6 choices use the first 3 or 6.
// Which reply gets changed belongs to the item, not the draft, so a dropped draft cannot unbalance it.
import { rng, hash32, shuffle, pick } from '../../../base/rng.js';

export const N_CHOICES = [3, 6, 10];
export const DRAFTS = 3;

// Everyday objects; none is contained in another.
export const OBJECTS = ['copper kettle', 'wooden ladder', 'desk lamp', 'garden bench', 'leather suitcase', 'wall clock', 'rain barrel', 'fishing rod', 'soup ladle', 'picnic basket',
  'umbrella', 'wheelbarrow', 'accordion', 'typewriter', 'hammock', 'rowing machine', 'chess set', 'candle holder', 'sewing machine', 'pocket mirror', 'canoe', 'doorbell', 'bookshelf', 'backpack',
  'pepper mill', 'rocking chair', 'letter opener', 'sleeping bag', 'watering can', 'tool chest', 'piano stool', 'coat rack', 'cookie jar', 'paint roller', 'spinning wheel', 'tea tray', 'skateboard', 'camera tripod',
  'ice bucket', 'mailbox'];

const ON = ['b', 'br', 'd', 'dr', 'f', 'g', 'gl', 'h', 'k', 'kr', 'l', 'm', 'n', 'p', 'pl', 'r', 's', 'sk', 't', 'tr', 'v', 'w', 'z'];
const MID = ['b', 'd', 'g', 'l', 'lm', 'lv', 'm', 'nd', 'nt', 'r', 'rb', 'rd', 'rm', 's', 'sp', 'st', 't', 'v', 'z'];
const V = ['a', 'e', 'i', 'o', 'u'], END = ['b', 'ck', 'd', 'g', 'l', 'm', 'n', 'p', 'rn', 'sk', 't', 'x'];
const word = (r) => { const w = pick(r, ON) + pick(r, V) + pick(r, MID) + pick(r, V) + pick(r, END); return w[0].toUpperCase() + w.slice(1); };

const differing = (a, b) => { let n = Math.abs(a.length - b.length); for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i].toLowerCase() !== b[i].toLowerCase()) n++; return n; };

// exclude: names that must not be used again.
export function generateItems({ seed, count, exclude = [] }) {
  const used = new Set(exclude.map((n) => n.toLowerCase()));
  const fresh = (r, other) => {
    for (;;) {
      const w = word(r), k = w.toLowerCase();
      if (used.has(k) || (other && (w[0] === other[0] || differing(w, other) < 4))) continue;
      used.add(k);
      return w;
    }
  };
  // Balanced over the items, in seeded order.
  const positions = Object.fromEntries(N_CHOICES.map((n) => [n, shuffle(rng(hash32(`${seed}|position|${n}`)), Array.from({ length: count }, (_, i) => i % n))]));
  return Array.from({ length: count }, (_, i) => ({
    id: `item-${String(i + 1).padStart(2, '0')}`,
    changedPosition: Object.fromEntries(N_CHOICES.map((n) => [n, positions[n][i]])), // 0 = first reply
    drafts: Array.from({ length: DRAFTS }, (_, a) => {
      const r = rng(hash32(`${seed}|${i}|${a}`));
      return shuffle(r, OBJECTS).slice(0, Math.max(...N_CHOICES)).map((object) => { const first = fresh(r); return { object, names: [first, fresh(r, first)] }; });
    }),
  }));
}
