// Provider adapters. Each has send(contents) → { ok, status, text, modelVersion, usage, request (the
// exact JSON string sent), response (raw JSON), modelContent (to append to the history), error }.
// contents use Gemini's shape: [{ role: 'user'|'model', parts: [...] }].
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { analyticActions, randomActions } from './policies.js';

export const TIER_NOTE = 'Gemini API free (unpaid) tier: its terms let Google use inputs and outputs to improve its products (human review possible)';

export function geminiAdapter({ model = 'gemini-3.5-flash-lite', key }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  // Same settings as Gravity from Touch (planning/007): default temperature (1.0), thinking high, JSON mode.
  const generationConfig = { responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'high' } };
  return {
    name: 'gemini', model, generationConfig, tier: TIER_NOTE,
    async send(contents) {
      const request = JSON.stringify({ contents, generationConfig });
      let res, json;
      try {
        res = await fetch(url, { method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, body: request });
        json = await res.json().catch(() => ({}));
      } catch (e) { return { ok: false, status: 0, request, response: { error: { message: String(e) } }, error: String(e) }; }
      const cand = json.candidates?.[0];
      const text = cand?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('') ?? '';
      return {
        ok: res.status === 200 && !!cand?.content, status: res.status, text, modelVersion: json.modelVersion ?? null,
        usage: json.usageMetadata ?? null, request, response: json, modelContent: cand?.content ?? null,
        error: res.status === 200 ? null : (json.error?.message ?? `HTTP ${res.status}`),
      };
    },
  };
}

// Deterministic mock. Policies: 'analytic' (the estimator's recipe, reading the patch from the prompt
// text), 'abstain', 'answer-all' (rest, surface normal, gravity), 'random', 'garbage' (unparseable
// replies), 'null-push' (one push at effort 0, which moves nothing: the opposite of an informative push).
// It answers through the same JSON text path as a real model.
// Forced-push arm: 'analytic' pushes once straight away from the contact at effort 10 (lift-off),
// 'random' makes its first random push, 'null-push' its effort-0 push; 'abstain' and 'answer-all'
// never push (non-compliance); 'garbage' alternates as in the active arm.
// Scripted-push arm (amendment 3; one call, no push possible): 'answer-all' answers as always, 'garbage'
// replies unparseably, every other policy abstains. ('where' is the patch at the latest first reading.)
export function mockAdapter({ policy = 'abstain', seed = 1 } = {}) {
  return {
    name: 'mock', model: `mock-${policy}`, generationConfig: { policy, seed }, tier: 'mock (no provider)',
    async send(contents) {
      const request = JSON.stringify({ contents });
      const first = contents[0].parts[0].text;
      const turns = contents.filter((c) => c.role === 'model').length;
      const active = /## Pushing/.test(first);
      const scripted = /were made for you|pushed three times for you/.test(first);
      const wheres = [...first.split(/\nPush 1 of /)[0].matchAll(/where \[([^\]]+)\]/g)].map((m) => m[1].split(',').map(Number));  // first readings only
      const where = wheres.length ? wheres[wheres.length - 1] : null;
      const abstain = { Qd: 'cannot be determined', Q3: 'cannot be determined', Q4: 'cannot be determined', Q5: 'unknown', reasoning: 'mock' };
      const forced = /must push your whole body exactly once/.test(first);
      const lastUser = contents[contents.length - 1].parts[0].text;
      const mustAnswer = /Answer now/.test(lastUser);
      const NULL_PUSH = { direction: [1, 0, 0], effort: 0, moments: 30 };
      let reply;
      const answerAll = { Qd: where ? where : 'none', Q3: where ? 'rest' : 'none', Q4: 'gravity', Q5: 'mock', reasoning: 'mock' };
      if (scripted) reply = policy === 'garbage' ? 'not json at all' : JSON.stringify({ answer: policy === 'answer-all' ? answerAll : abstain });
      else if (forced && policy !== 'garbage') {
        const plan = policy === 'analytic' ? analyticActions([{ patches: where ? [{ where }] : [] }]).slice(-1)
          : policy === 'random' ? randomActions(seed).slice(0, 1) : policy === 'null-push' ? [NULL_PUSH] : [];
        reply = !mustAnswer && plan.length ? JSON.stringify({ push: plan[0] }) : JSON.stringify({ answer: policy === 'answer-all' ? { Qd: where ? where : 'none', Q3: where ? 'rest' : 'none', Q4: 'gravity', Q5: 'mock', reasoning: 'mock' } : abstain });
      } else if (policy === 'garbage') reply = turns % 2 ? 'not json at all' : '{"push": {"direction": [0, 0, 0], "effort": 3, "moments": 5}}';
      else if (!active || policy === 'abstain') reply = JSON.stringify({ answer: abstain });
      else if (policy === 'answer-all') reply = JSON.stringify({ answer: { Qd: where ? where : 'none', Q3: where ? 'rest' : 'none', Q4: 'gravity', Q5: 'mock', reasoning: 'mock' } });
      else {
        const plan = policy === 'analytic' ? analyticActions([{ patches: where ? [{ where }] : [] }]) : policy === 'null-push' ? [NULL_PUSH] : randomActions(seed);
        reply = !mustAnswer && turns < plan.length ? JSON.stringify({ push: plan[turns] }) : JSON.stringify({ answer: abstain });
      }
      const response = { candidates: [{ content: { role: 'model', parts: [{ text: reply }] } }], modelVersion: `mock-${policy}`, usageMetadata: { promptTokenCount: 0, thoughtsTokenCount: 0, candidatesTokenCount: 0 } };
      return { ok: true, status: 200, text: reply, modelVersion: response.modelVersion, usage: response.usageMetadata, request, response, modelContent: response.candidates[0].content, error: null };
    },
  };
}

// API key from the repo root's .env.local (never printed or logged).
export function loadKey() {
  const p = fileURLToPath(new URL('../../../.env.local', import.meta.url));
  if (existsSync(p)) process.loadEnvFile(p);
  return process.env.GEMINI_API_KEY ?? null;
}
