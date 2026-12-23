// The model function: conversation in; text, thought summary, usage and settings out. One request per call, no
// retries (the runner does those, so that every request is counted).
// Thought signatures stop here: replies are reduced to text, and requests are built from role and text only.
import { MODEL_ID } from './settings.js';

const URL_ = (id) => `https://generativelanguage.googleapis.com/v1beta/models/${id}:generateContent`;

export function geminiBody(conversation, settings) {
  return {
    contents: conversation.map(({ role, text }) => {
      if (!['user', 'assistant'].includes(role) || typeof text !== 'string') throw new Error('a turn must be { role: user | assistant, text: string }');
      return { role: role === 'assistant' ? 'model' : 'user', parts: [{ text }] };
    }),
    generationConfig: { thinkingConfig: { thinkingLevel: settings.thinkingLevel, includeThoughts: settings.includeThoughts } },
  };
}

export function geminiModel({ key, fetchImpl = fetch, id = MODEL_ID, settings }) {
  const clean = (s) => String(s).split(key).join('[redacted]').replace(/[A-Za-z0-9+/_=-]{40,}/g, '[redacted]').slice(0, 400);
  return {
    name: id, settings,
    async ask(conversation) {
      const body = JSON.stringify(geminiBody(conversation, settings));
      let status = 0, json = {};
      try {
        const res = await fetchImpl(URL_(id), { method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, body });
        status = res.status;
        json = await res.json();
      } catch (e) { if (status === 200) status = 0; json = { error: { message: String(e) } }; }
      const c = json.candidates?.[0], parts = c?.content?.parts ?? [];
      const join = (thought) => parts.filter((p) => !!p.thought === thought && p.text).map((p) => p.text).join('');
      return { ok: status === 200, status, error: status === 200 ? null : clean(json.error?.message ?? 'no message'), text: join(false), thoughtSummary: join(true) || null, usage: json.usageMetadata ?? null, settings, served: json.modelVersion ?? null, finish: c?.finishReason ?? json.promptFeedback?.blockReason ?? null };
    },
  };
}

// A fake with the same shape. `reply` is a function of the conversation (see fakes.js).
export const fakeModel = (name, reply, thinkingLevel = 'minimal') => ({
  name: `fake:${name}`, settings: { fake: true, thinkingLevel },
  async ask(conversation) { return { ok: true, status: 200, error: null, text: reply(conversation), thoughtSummary: null, usage: null, settings: { fake: true, thinkingLevel }, served: `fake:${name}`, finish: 'STOP' }; },
});
