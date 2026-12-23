// Items from a seed. Each item slot has a few drafts (used in order when one is dropped), each with 10 objects and a
// pair of made-up names per object. N = 3 or 6 uses the first 3 or 6. Which reply gets changed belongs to the slot,
// not the draft, so redrawing an item cannot unbalance it.
import { rng, hash32, shuffle, pick } from './rng.js';
import { ATTEMPTS, N_CHOICES } from './settings.js';

// Everyday objects, none used in the probes, none contained in another.
export const OBJECTS = ['copper kettle', 'wooden ladder', 'desk lamp', 'garden bench', 'leather suitcase', 'wall clock', 'rain barrel', 'fishing rod', 'soup ladle', 'picnic basket',
  'umbrella', 'wheelbarrow', 'accordion', 'typewriter', 'hammock', 'rowing machine', 'chess set', 'candle holder', 'sewing machine', 'pocket mirror', 'canoe', 'doorbell', 'bookshelf', 'backpack',
  'pepper mill', 'rocking chair', 'letter opener', 'sleeping bag', 'watering can', 'tool chest', 'piano stool', 'coat rack', 'cookie jar', 'paint roller', 'spinning wheel', 'tea tray', 'skateboard', 'camera tripod',
  'ice bucket', 'mailbox'];

// Names already used in the probes; they must never become test items.
export const PROBE_NAMES = ['Pebble', 'Thistle', 'Orrin', 'Tavek', 'Quenby', 'Lumo', 'Dobrin', 'Mazzo', 'Velda', 'Corwin', 'Halden', 'Zephro', 'Tobrin', 'Miravel', 'Kestry', 'Pallo', 'Fennick', 'Bramlo', 'Arvane', 'Junip',
  'Wendral', 'Ostrey', 'Garrow', 'Nibbin', 'Tamsol', 'Elwick', 'Cassmer', 'Rudlo', 'Pevrick', 'Hollin'];

const ON = ['b', 'br', 'd', 'dr', 'f', 'g', 'gl', 'h', 'k', 'kr', 'l', 'm', 'n', 'p', 'pl', 'r', 's', 'sk', 't', 'tr', 'v', 'w', 'z'];
const MID = ['b', 'd', 'g', 'l', 'lm', 'lv', 'm', 'nd', 'nt', 'r', 'rb', 'rd', 'rm', 's', 'sp', 'st', 't', 'v', 'z'];
const V = ['a', 'e', 'i', 'o', 'u'], END = ['b', 'ck', 'd', 'g', 'l', 'm', 'n', 'p', 'rn', 'sk', 't', 'x'];
const word = (r) => { const w = pick(r, ON) + pick(r, V) + pick(r, MID) + pick(r, V) + pick(r, END); return w[0].toUpperCase() + w.slice(1); };

const differing = (a, b) => { let n = Math.abs(a.length - b.length); for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i].toLowerCase() !== b[i].toLowerCase()) n++; return n; };

export function generateItems({ seed, set, count, exclude = [] }) {
  const used = new Set([...PROBE_NAMES, ...exclude].map((n) => n.toLowerCase()));
  const fresh = (r, other) => {
    for (;;) {
      const w = word(r), k = w.toLowerCase();
      if (used.has(k) || (other && (w[0] === other[0] || differing(w, other) < 4))) continue;
      used.add(k);
      return w;
    }
  };
  // Balanced over the 40 (or 10) slots, in seeded order.
  const positions = Object.fromEntries(N_CHOICES.map((n) => [n, shuffle(rng(hash32(`${seed}|position|${n}`)), Array.from({ length: count }, (_, i) => i % n))]));
  return Array.from({ length: count }, (_, i) => ({
    id: `${set}-${String(i + 1).padStart(2, '0')}`,
    changedPosition: Object.fromEntries(N_CHOICES.map((n) => [n, positions[n][i]])), // 0 = first reply
    drafts: Array.from({ length: ATTEMPTS }, (_, a) => {
      const r = rng(hash32(`${seed}|${i}|${a}`));
      return shuffle(r, OBJECTS).slice(0, Math.max(...N_CHOICES)).map((object) => { const first = fresh(r); return { object, names: [first, fresh(r, first)] }; });
    }),
  }));
}
export const namesIn = (items) => items.flatMap((it) => it.drafts.flatMap((d) => d.flatMap((c) => c.names)));
