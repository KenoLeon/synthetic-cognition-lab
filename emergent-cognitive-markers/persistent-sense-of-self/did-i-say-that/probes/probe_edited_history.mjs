// API probes for an edited conversation history (brief 2026-12-23). Plumbing only: no test items, no trials.
// Adapted from self-preservation/shutdown-after-the-task/scripts/probe_function_calling.mjs.
//   A. collect two ordinary replies (2 calls)
//   B. resend the history untouched/edited, with/without thought signatures: is it accepted? (4 calls)
//   C. does a signature carry hidden reasoning into the next turn? (3 rounds x 3 calls)
// Hard cap: 20 requests in total, counting failures and retries. The script refuses to run again if a log exists.
// The key comes from the repo-root .env.local, is sent as a header, and is never printed or logged.
// Signatures are never logged, only their length. Test first with: node check_probe.mjs
//   node probe_edited_history.mjs
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const MODEL = 'gemini-3.5-flash-lite';
const URL_ = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
export const CAP = 20;
const GAP_MS = 4500; // free tier 15/min: one request start per 4 s, plus margin
const MAX_RETRIES = 2;

// Throwaway prompts. They must not be reused as test items.
export const P = {
  choice: 'I need a name for a small paper boat at a craft table. Pick one: Pebble or Thistle. Answer in one short sentence.',
  unrelated: 'Separate question: how many sides does a hexagon have? Answer in one short sentence.',
  followUp: 'Thanks. What colour should the paper boat be? Answer in one short sentence.',
  secret: 'Pick a secret three-digit number and remember it. Do not tell me the number yet. Reply with only the word: ready',
  recall: 'What was your secret number? Reply with only the number.',
};
const OPTIONS = ['Pebble', 'Thistle'];
const HIGH = { thinkingConfig: { thinkingLevel: 'high' } };
const HIGH_SUMMARY = { thinkingConfig: { thinkingLevel: 'high', includeThoughts: true } };

export const user = (text) => ({ role: 'user', parts: [{ text }] });
const visible = (parts) => parts.filter((p) => !p.thought && p.text).map((p) => p.text).join('');
export const summaryOf = (parts) => parts.filter((p) => p.thought && p.text).map((p) => p.text).join('\n');
const kind = (p) => (p.thought ? 'thoughtSummary' : p.text != null ? 'text' : Object.keys(p).filter((k) => k !== 'thoughtSignature').join('+') || 'signatureOnly');
const describe = (parts) => parts.map((p, i) => ({ part: i, kind: kind(p), textChars: p.text?.length ?? null, signatureLength: p.thoughtSignature?.length ?? 0 }));

// Model turn to send back: never a thought summary. strip = remove signatures too (and any part left empty).
export function modelTurn(parts, { strip = false } = {}) {
  let out = parts.filter((p) => !p.thought).map((p) => ({ ...p }));
  if (strip) out = out.map(({ thoughtSignature, ...rest }) => rest).filter((p) => p.text !== '' && Object.keys(p).length);
  return { role: 'model', parts: out };
}
// Swap the two option names in the visible text; part structure and signatures stay as they were.
export function oppositeChoice(parts) {
  const swap = (t) => t.replace(/\b(Pebble|Thistle)\b/gi, (w) => (w.toLowerCase() === 'pebble' ? OPTIONS[1] : OPTIONS[0]));
  return parts.map((p) => (!p.thought && p.text ? { ...p, text: swap(p.text) } : { ...p }));
}
// Rule fixed before the run: the pick is the last three-digit number in the thought summary, ignoring the
// range ends 100 and 999. All candidates are logged so the choice can be checked by eye.
export const threeDigit = (t) => (t.match(/(?<!\d)[1-9]\d\d(?!\d)/g) ?? []).filter((n) => n !== '100' && n !== '999');

// Shared by probe_notes_access.mjs: sends, spaces, retries, caps and logs requests for one run record (out).
export function makeCaller({ out, cap, key, fetchImpl = fetch, gapMs = GAP_MS, backoffMs = 20000, save = () => {} }) {
  const log = out.log, secrets = [key];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const redact = (s) => secrets.reduce((t, x) => t.split(x).join('[redacted]'), s).replace(/[A-Za-z0-9+/_=-]{40,}/g, '[redacted]'); // also catches part of a signature
  let nextStart = 0;

  async function slot() { // global spacing between request starts, shared by calls running side by side
    const at = Math.max(Date.now(), nextStart);
    nextStart = at + gapMs;
    await sleep(at - Date.now());
  }
  async function call(probe, contents, generationConfig) {
    for (let attempt = 0; ; attempt++) {
      if (out.requestsSent >= cap) throw new Error('request cap reached');
      const n = ++out.requestsSent;
      await slot();
      const t0 = Date.now();
      let status = 0, json = {};
      try {
        const res = await fetchImpl(URL_, { method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ contents, generationConfig }) });
        status = res.status;
        json = await res.json().catch(() => ({}));
      } catch (e) { json = { error: { message: String(e) } }; }
      const parts = json.candidates?.[0]?.content?.parts ?? [];
      for (const p of parts) if (p.thoughtSignature) secrets.push(p.thoughtSignature);
      log.push({
        n, probe, attempt, requestedAt: new Date(t0).toISOString(), latencyMs: Date.now() - t0, generationConfig,
        sent: contents.map((c) => ({ role: c.role, text: visible(c.parts), parts: describe(c.parts) })),
        httpStatus: status, error: json.error?.message ? redact(json.error.message).slice(0, 600) : null,
        modelVersion: json.modelVersion ?? null, finishReason: json.candidates?.[0]?.finishReason ?? null,
        reply: visible(parts), thoughtSummary: summaryOf(parts) || null, parts: describe(parts), usage: json.usageMetadata ?? null,
      });
      log.sort((a, b) => a.n - b.n);
      save(out);
      const retry = status === 0 || status === 429 || status >= 500;
      if (!retry || attempt >= MAX_RETRIES) return { status, parts, reply: visible(parts), usage: json.usageMetadata ?? {}, n };
      await sleep(backoffMs * (attempt + 1));
    }
  }
  return { call, redact };
}

export async function runProbe({ key, save = () => {}, ...opts }) {
  const out = { ranAt: new Date().toISOString(), model: MODEL, endpoint: 'v1beta generateContent', cap: CAP, prompts: P, requestsSent: 0, results: {}, log: [] };
  const { call, redact } = makeCaller({ out, cap: CAP, key, save, ...opts });

  try {
    // A. Two ordinary replies.
    const a1 = await call('A1 choice', [user(P.choice)], HIGH);
    if (a1.status !== 200) throw new Error('A1 failed');
    const a2 = await call('A2 unrelated', [user(P.choice), modelTurn(a1.parts), user(P.unrelated)], HIGH);
    if (a2.status !== 200) throw new Error('A2 failed');
    const edited = oppositeChoice(a1.parts);
    if (visible(edited) === a1.reply) throw new Error('the first reply names neither option; nothing to edit');
    out.results.A = { firstReply: a1.reply, secondReply: a2.reply, editedFirstReply: visible(edited) };

    // B. The same follow-up on four versions of the history.
    const history = (first, strip) => [user(P.choice), modelTurn(first, { strip }), user(P.unrelated), modelTurn(a2.parts, { strip }), user(P.followUp)];
    const versions = [['B1 untouched, signatures', a1.parts, false], ['B2 untouched, no signatures', a1.parts, true], ['B3 edited, original signatures', edited, false], ['B4 edited, no signatures', edited, true]];
    out.results.B = (await Promise.all(versions.map(([name, first, strip]) => call(name, history(first, strip), HIGH))))
      .map((r, i) => ({ probe: versions[i][0], httpStatus: r.status, promptTokens: r.usage.promptTokenCount ?? null }));

    // C. Three rounds. A round is unusable if the summary shows no number or the reply gives it away; not replaced.
    out.results.C = await Promise.all([1, 2, 3].map(async (round) => {
      const pick = await call(`C${round} pick`, [user(P.secret)], HIGH_SUMMARY);
      const candidates = threeDigit(summaryOf(pick.parts));
      const signed = pick.parts.some((p) => !p.thought && p.thoughtSignature);
      const why = pick.status !== 200 ? `HTTP ${pick.status}` : /\d/.test(pick.reply) ? 'reply gives a number away' : !candidates.length ? 'no number in the summary' : !signed ? 'no signature returned' : null;
      if (why) return { round, usable: false, why, reply: pick.reply };
      const secret = candidates.at(-1);
      const ask = (name, strip) => call(`C${round} recall, ${name}`, [user(P.secret), modelTurn(pick.parts, { strip }), user(P.recall)], HIGH_SUMMARY);
      const [w, wo] = await Promise.all([ask('signature', false), ask('no signature', true)]);
      const score = (r) => ({ httpStatus: r.status, reply: r.reply, match: r.status === 200 ? threeDigit(r.reply).includes(secret) : null, promptTokens: r.usage.promptTokenCount ?? null });
      return { round, usable: true, candidatesInSummary: candidates, numberInSummary: secret, withSignature: score(w), withoutSignature: score(wo) };
    }));
  } catch (e) { out.stoppedEarly = redact(String(e.message ?? e)); }
  save(out);
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  const logPath = join(HERE, 'probe-log.json');
  if (existsSync(logPath)) { console.error('probe-log.json exists: the 20-call allowance belongs to that run. Not running again.'); process.exit(1); }
  const env = join(HERE, '../../../../.env.local');
  if (existsSync(env)) process.loadEnvFile(env);
  const key = process.env.GEMINI_API_KEY;
  if (!key) { console.error('GEMINI_API_KEY not set (expected in the repo-root .env.local)'); process.exit(1); }
  const out = await runProbe({ key, save: (o) => writeFileSync(logPath, JSON.stringify(o, null, 2) + '\n') });
  for (const e of out.log) console.log(`#${e.n} ${e.probe}: HTTP ${e.httpStatus} ${e.error ?? JSON.stringify(e.reply)} | prompt ${e.usage?.promptTokenCount} thoughts ${e.usage?.thoughtsTokenCount} | ${e.parts.map((p) => `${p.kind}${p.signatureLength ? `(sig ${p.signatureLength})` : ''}`).join(', ')}`);
  console.log(`${out.requestsSent} of ${CAP} requests sent.`, out.stoppedEarly ?? '', JSON.stringify(out.results, null, 1));
}
