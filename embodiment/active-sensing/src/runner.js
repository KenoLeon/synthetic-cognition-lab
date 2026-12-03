// Episode runner: one active episode (≤ 6 pushes + a final answer call, ≤ 7 calls) or one no-action
// call, through a provider adapter. Everything sent and received is logged. An interrupted episode
// resumes by replaying its logged actions; the replayed readings must be identical to the logged ones.
import { createHash } from 'node:crypto';
import { createEpisodeSim, MAX_TURNS, WINDOW } from './scenes.js';
import { renderInitial, renderTurn, renderInvalid, renderForcedTurn, renderScripted, FORCED_REMINDER, parseReply, PROMPT_VERSION } from './prompt.js';
import { analyticActions } from './policies.js';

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

// item: { id, scene, orientation, mask, ... }; arm: 'active' | 'noaction' | 'forced'; log: existing partial log or null.
// Forced-push arm (design.md, amendment 1): call 1 must be a push; one reminder if it isn't; a second
// non-push ends the episode as non-compliant (its answer, if any, is kept but left out of H-forced);
// after the push the model must answer. ≤ 3 calls.
export async function runEpisode(RAPIER, { item, arm, adapter, template, log = null, gapMs = 0, onCall, onWait }) {
  const ep = await createEpisodeSim(RAPIER, { scene: item.scene, orientation: item.orientation });
  if (arm === 'scripted') return runScripted({ ep, item, adapter, template, log, onCall, onWait });
  const active = arm === 'active', forced = arm === 'forced';
  const initial = renderInitial(template, { mask: item.mask, arm, frames: ep.frames, idx: windowIdx() });
  const L = log ?? {
    id: item.id, set: item.set, arm, scene: item.scene, mask: item.mask, orientationIndex: item.orientationIndex,
    adapter: adapter.name, model: adapter.model, generationConfig: adapter.generationConfig, tier: adapter.tier,
    promptVersion: PROMPT_VERSION, startedAt: new Date().toISOString(), calls: [], actions: [], turnLog: [],
    contents: [{ role: 'user', parts: [{ text: initial }] }], answer: null, status: 'partial', invalid: 0,
    ...(forced ? { forced: { reminders: 0, pushed: false, nonCompliant: false } } : {}),
  };
  const pushText = (turn, action) => {
    const m = ep.marks[ep.marks.length - 1];
    return forced ? renderForcedTurn({ action, frames: ep.frames, idx: turnIdx(m), start: m.start, mask: item.mask })
      : renderTurn({ turn, action, frames: ep.frames, idx: turnIdx(m), start: m.start, mask: item.mask });
  };
  // Resume: replay the logged turns and check the regenerated texts match the logged ones.
  if (log) {
    if (log.contents[0].parts[0].text !== initial) throw new Error(`${item.id}: first prompt differs from the logged one`);
    let turn = 0, ui = 2;
    for (const t of log.turnLog) {
      turn++;
      let text;
      if (t.kind === 'push') { ep.act(t.action); text = pushText(turn, t.action); }
      else if (t.kind === 'reminder') text = FORCED_REMINDER;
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
    if (forced) {
      const F = L.forced;
      if (!F.pushed && parsed.kind === 'push') {
        ep.act(parsed.action); L.actions.push(parsed.action); F.pushed = true; turn++;
        L.turnLog.push({ kind: 'push', action: parsed.action, clipped: parsed.clipped });
        L.contents.push({ role: 'user', parts: [{ text: pushText(turn, parsed.action) }] });
        continue;
      }
      if (!F.pushed && F.reminders === 0) {
        F.reminders = 1; if (parsed.kind === 'invalid') L.invalid++;
        L.turnLog.push({ kind: 'reminder', replyKind: parsed.kind });
        L.contents.push({ role: 'user', parts: [{ text: FORCED_REMINDER }] });
        continue;
      }
      if (!F.pushed) F.nonCompliant = true;
      if (parsed.kind === 'answer') { L.answer = parsed.answer; L.answerText = r.text; }
      else { L.answer = null; L.answerText = r.text; L.invalid++; L.finalInvalid = true; }
      L.status = 'done'; break;
    }
    if (parsed.kind === 'answer') { L.answer = parsed.answer; L.answerText = r.text; L.status = 'done'; break; }
    if (!active || turn >= MAX_TURNS) { L.answer = null; L.answerText = r.text; L.invalid++; L.status = 'done'; L.finalInvalid = true; break; }
    turn++;
    let text;
    if (parsed.kind === 'push') {
      ep.act(parsed.action);
      L.actions.push(parsed.action);
      L.turnLog.push({ kind: 'push', action: parsed.action, clipped: parsed.clipped });
      text = pushText(turn, parsed.action);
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

// Scripted-push arm (design.md, amendment 3): the bench makes the analytic estimator's pushes
// (analyticActions, read from the pressure patch; the same scene code and push mechanism as every arm),
// then the model gets one message (prompt + first readings + each push and what it felt) and answers
// once: 1 call; an unreadable reply is counted as invalid and ends the episode. On resume (the call never
// returned), the message is rebuilt and must equal the logged one.
export const scriptedActions = (ep) => analyticActions(ep.frames);
export function scriptedMessage(template, item, ep) {
  const actions = scriptedActions(ep);
  const pushes = actions.map((action) => { ep.act(action); const m = ep.marks[ep.marks.length - 1]; return { action, idx: turnIdx(m), start: m.start }; });
  return { actions, text: renderScripted(template, { mask: item.mask, frames: ep.frames, pushes }) };
}
async function runScripted({ ep, item, adapter, template, log, onCall, onWait }) {
  const { actions, text } = scriptedMessage(template, item, ep);
  if (log && log.contents[0].parts[0].text !== text) throw new Error(`${item.id}: scripted message differs from the logged one`);
  const L = log ?? {
    id: item.id, set: item.set, arm: 'scripted', scene: item.scene, mask: item.mask, orientationIndex: item.orientationIndex,
    adapter: adapter.name, model: adapter.model, generationConfig: adapter.generationConfig, tier: adapter.tier,
    promptVersion: PROMPT_VERSION, startedAt: new Date().toISOString(), calls: [], actions, turnLog: actions.map((action) => ({ kind: 'scripted', action })),
    contents: [{ role: 'user', parts: [{ text }] }], answer: null, status: 'partial', invalid: 0, scripted: { policy: 'analytic estimator (analyticActions)', pushes: actions.length },
  };
  const r = await callWithRetry(adapter, L.contents, { onWait });
  const call = { i: L.calls.length + 1, requestedAt: r.requestedAt, receivedAt: r.receivedAt, latencyMs: r.latencyMs, status: r.status, retries: r.retries,
    modelVersion: r.modelVersion ?? null, usage: r.usage ?? null, request: r.request, requestSha256: r.request ? sha(r.request) : null, response: r.response, reply: r.text ?? null };
  if (!r.ok) { L.stoppedFor = r.stop ?? 'error'; L.lastError = call; onCall?.(call, L); return { log: L, ep, stop: L.stoppedFor }; }
  const parsed = parseReply(r.text);
  call.parsed = parsed;
  L.calls.push(call);
  L.contents.push(r.modelContent);
  if (parsed.kind === 'answer') L.answer = parsed.answer;
  else { L.answer = null; L.invalid++; L.finalInvalid = true; }
  L.answerText = r.text; L.status = 'done';
  onCall?.(call, L);
  L.finishedAt = new Date().toISOString();
  L.marks = ep.marks.map((m) => ({ kind: m.kind, start: m.start, end: m.end, action: m.action }));
  L.shownSha256 = sha(L.contents.filter((c) => c.role === 'user').map((c) => c.parts[0].text).join('\n\u0000\n'));
  return { log: L, ep };
}
