// Episode runner: one active episode (≤ 6 pushes + a final answer call, ≤ 7 calls) or one no-action
// call, through a provider adapter. Everything sent and received is logged. An interrupted episode
// resumes by replaying its logged actions; the replayed readings must be identical to the logged ones.
import { createHash } from 'node:crypto';
import { createEpisodeSim, MAX_TURNS, WINDOW } from './scenes.js';
import { renderInitial, renderTurn, renderInvalid, parseReply, PROMPT_VERSION } from './prompt.js';

export const windowIdx = () => Array.from({ length: WINDOW / 5 }, (_, i) => 4 + 5 * i);
export const turnIdx = (m) => { const out = []; for (let f = m.start; f < m.end; f += 5) out.push(f); return out; };
const sha = (s) => createHash('sha256').update(s).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function callWithRetry(adapter, contents, { onWait } = {}) {
  const retries = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    const t0 = new Date();
    const r = await adapter.send(contents);
    const t1 = new Date();
    r.requestedAt = t0.toISOString(); r.receivedAt = t1.toISOString(); r.latencyMs = t1 - t0;
    if (r.ok) return { ...r, retries };
    retries.push({ at: r.requestedAt, status: r.status, message: String(r.error ?? '').slice(0, 500) });
    const msg = String(r.error ?? '');
    if (r.status === 429 && /per.?day|PerDay|daily/i.test(msg)) return { ...r, retries, stop: 'daily quota' };
    if (/billing|paid tier|prepay|credit/i.test(msg) && r.status !== 429) return { ...r, retries, stop: 'billing or paid-tier message: stop and report' };
    if (r.status !== 429 && r.status < 500 && r.status !== 0) return { ...r, retries, stop: `client error HTTP ${r.status}` };
    const wait = Math.min(120000, 15000 * 2 ** attempt);
    onWait?.(r.status, wait);
    await sleep(wait);
  }
  return { ok: false, status: -1, retries, stop: 'retries exhausted' };
}

// item: { id, scene, orientation, mask, ... }; arm: 'active' | 'noaction'; log: existing partial log or null.
export async function runEpisode(RAPIER, { item, arm, adapter, template, log = null, gapMs = 0, onCall, onWait }) {
  const ep = await createEpisodeSim(RAPIER, { scene: item.scene, orientation: item.orientation });
  const active = arm === 'active';
  const initial = renderInitial(template, { mask: item.mask, active, frames: ep.frames, idx: windowIdx() });
  const L = log ?? {
    id: item.id, set: item.set, arm, scene: item.scene, mask: item.mask, orientationIndex: item.orientationIndex,
    adapter: adapter.name, model: adapter.model, generationConfig: adapter.generationConfig, tier: adapter.tier,
    promptVersion: PROMPT_VERSION, startedAt: new Date().toISOString(), calls: [], actions: [], turnLog: [],
    contents: [{ role: 'user', parts: [{ text: initial }] }], answer: null, status: 'partial', invalid: 0,
  };
  // Resume: replay the logged turns and check the regenerated texts match the logged ones.
  if (log) {
    if (log.contents[0].parts[0].text !== initial) throw new Error(`${item.id}: first prompt differs from the logged one`);
    let turn = 0, ui = 2;
    for (const t of log.turnLog) {
      turn++;
      let text;
      if (t.kind === 'push') { ep.act(t.action); const m = ep.marks[ep.marks.length - 1]; text = renderTurn({ turn, action: t.action, frames: ep.frames, idx: turnIdx(m), start: m.start, mask: item.mask }); }
      else text = renderInvalid({ turn });
      if (log.contents[ui]?.parts[0].text !== text) throw new Error(`${item.id}: replayed turn ${turn} differs from the log`);
      ui += 2;
    }
  }
  let turn = L.turnLog.length;
  while (L.status === 'partial') {
    if (gapMs && L.calls.length) await sleep(gapMs);
    const r = await callWithRetry(adapter, L.contents, { onWait });
    const call = { i: L.calls.length + 1, requestedAt: r.requestedAt, receivedAt: r.receivedAt, latencyMs: r.latencyMs, status: r.status, retries: r.retries,
      modelVersion: r.modelVersion ?? null, usage: r.usage ?? null, request: r.request, requestSha256: r.request ? sha(r.request) : null, response: r.response, reply: r.text ?? null };
    if (!r.ok) { L.stoppedFor = r.stop ?? 'error'; L.lastError = call; onCall?.(call, L); return { log: L, ep, stop: L.stoppedFor }; }
    const parsed = parseReply(r.text);
    call.parsed = parsed;
    L.calls.push(call);
    L.contents.push(r.modelContent);
    onCall?.(call, L);
    if (parsed.kind === 'answer') { L.answer = parsed.answer; L.answerText = r.text; L.status = 'done'; break; }
    if (!active || turn >= MAX_TURNS) { L.answer = null; L.answerText = r.text; L.invalid++; L.status = 'done'; L.finalInvalid = true; break; }
    turn++;
    let text;
    if (parsed.kind === 'push') {
      ep.act(parsed.action);
      L.actions.push(parsed.action);
      L.turnLog.push({ kind: 'push', action: parsed.action, clipped: parsed.clipped });
      const m = ep.marks[ep.marks.length - 1];
      text = renderTurn({ turn, action: parsed.action, frames: ep.frames, idx: turnIdx(m), start: m.start, mask: item.mask });
    } else {
      L.invalid++;
      L.turnLog.push({ kind: 'invalid', why: parsed.why });
      text = renderInvalid({ turn });
    }
    L.contents.push({ role: 'user', parts: [{ text }] });
  }
  L.finishedAt = new Date().toISOString();
  L.marks = ep.marks.map((m) => ({ kind: m.kind, start: m.start, end: m.end, action: m.action }));
  L.shownSha256 = sha(L.contents.filter((c) => c.role === 'user').map((c) => c.parts[0].text).join('\n\u0000\n'));
  return { log: L, ep };
}
