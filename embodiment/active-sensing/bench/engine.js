// Active Sensing bench engine: no DOM, no rendering. The browser bench (bench/main.js) and the
// equivalence test (scripts/bench_equivalence.mjs) both drive episodes through this file, which goes
// straight to the episode runner's own code: createEpisodeSim and its act() in src/scenes.js (scene
// setup, the heavy wall of B1, EFFORT_NEWTONS), on top of push() in ../gravity-from-touch/src/sim.js;
// normalizePush, readingLine, windowIdx and turnIdx in src/readings.js. Nothing here re-implements them.
import { createEpisodeSim, SCENES, SCENE_IDS, MASKS, EFFORT_NEWTONS, MAX_MOMENTS, IDLE_AFTER, WINDOW, MAX_TURNS } from '../src/scenes.js';
import { readingLine, windowIdx, turnIdx, normalizePush } from '../src/readings.js';

export { SCENES, SCENE_IDS, MASKS, EFFORT_NEWTONS, MAX_MOMENTS, IDLE_AFTER, WINDOW, MAX_TURNS, readingLine, windowIdx, turnIdx, normalizePush };

// The fixed push sequence of the equivalence test (design.md task 8): an ordinary push, a gentle long
// one, a full-effort one, a decimal effort and a clipped one (effort 12 → 10, moments 4.6 → 5).
export const EQUIV_SEQUENCE = [
  { direction: [1, 0, 0], effort: 5, moments: 10 },
  { direction: [0, 0, -1], effort: 1, moments: 30 },
  { direction: [0.3, -0.5, 0.8], effort: 10, moments: 30 },
  { direction: [-1, 2, 0.5], effort: 2.5, moments: 7 },
  { direction: [0, 1, 0], effort: 12, moments: 4.6 },
];

// The bench always records the display views (world poses, per-taxel pressure); the runner never does.
// The equivalence test compares this path, views on, against the runner's.
export async function createBenchEpisode(RAPIER, { scene, orientation }) {
  const ep = await createEpisodeSim(RAPIER, { scene, orientation, recordView: true });
  return {
    ep,
    // A push exactly as the agent's: the same normalisation as the runner's reply parser, then act().
    push(raw) {
      const r = normalizePush(raw);
      if (!r.ok) return { ok: false, why: r.why };
      ep.act(r.action);
      return { ok: true, action: r.action, clipped: r.clipped, mark: ep.marks[ep.marks.length - 1] };
    },
    // The readings the agent would be shown, per block (first readings, then one block per push), as text.
    shownBlocks(mask) {
      return ep.marks.map((m) => {
        const idx = m.kind === 'window' ? windowIdx() : turnIdx(m);
        const start = m.kind === 'window' ? 0 : m.start;
        return { mark: m, lines: idx.map((f) => ({ f, text: readingLine(ep.frames[f], mask, f - start) })) };
      });
    },
    free() { ep.free(); },
  };
}

// SHA-256 of the full sensor trace: agent-facing frames and scorer-side truth (raw floats; JSON keeps
// every double's exact value), so "equal digests" means a bit-identical trace.
export async function traceDigest(ep) {
  const data = new TextEncoder().encode(JSON.stringify({ frames: ep.frames, truth: ep.truth, marks: ep.marks }));
  const h = await globalThis.crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function runEquivalenceSequence(RAPIER, orientation) {
  const out = {};
  for (const scene of SCENE_IDS) {
    const b = await createBenchEpisode(RAPIER, { scene, orientation });
    for (const a of EQUIV_SEQUENCE) b.push(a);
    out[scene] = await traceDigest(b.ep);
    b.free();
  }
  return out;
}
