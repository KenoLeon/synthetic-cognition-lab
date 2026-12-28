// Connections to models. They all have the same shape:
//   { name, settings, ask(conversation) }
//   conversation: a list of { role: 'user' | 'assistant', text }, which may start with one { role: 'system', text }
//   ask() gives { ok, status, error, text, thinking, usage, served, finish }
// One request per ask() and no retries here: the runner does those, so that every request is counted.
// status 0 means the service failed without saying so properly (no connection, or something that could not be read).
// A model that answers with nothing is not a failure: ok is true and the text is empty.
// The reply text is passed on exactly as it came. Thinking that the service sends separately goes in `thinking`.

const checkTurns = (conversation) => {
  conversation.forEach(({ role, text }, i) => { if (!(['user', 'assistant'].includes(role) || (role === 'system' && i === 0)) || typeof text !== 'string') throw new Error('a turn must be { role: user | assistant, text: string }; only the first may be a system message'); });
  return conversation;
};

// Keys must never reach the results or the screen. Error texts also lose anything that looks like a key.
const hideKey = (key, s) => (key && typeof s === 'string' ? s.split(key).join('[redacted]') : s);
const cleanError = (key, s) => hideKey(key, String(s)).replace(/[A-Za-z0-9+/_=-]{40,}/g, '[redacted]').slice(0, 400);
// In replies, only a key long enough to be a real one is hidden: a placeholder such as "none" could be an ordinary word.
const hideInReply = (key, s) => (key?.length >= 12 ? hideKey(key, s) : s);

// Sends one request. `read` takes the parts out of the service's JSON; the text is left out if there is no reply in it.
async function send({ url, headers, body, key, fetchImpl, read }) {
  const failed = (status, error) => ({ ok: false, status, error: cleanError(key, error), text: '', thinking: null, usage: null, served: null, finish: null });
  let res, raw, json;
  try {
    // Redirects are refused: they could carry the key to another address.
    res = await fetchImpl(url, { method: 'POST', redirect: 'error', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    raw = await res.text();
  } catch (e) { return failed(0, `no reply: ${e.cause?.message || e.message}`); }
  try { json = JSON.parse(raw); } catch { json = null; }
  if (res.status !== 200) {
    const e = (Array.isArray(json) ? json[0] : json)?.error;
    return failed(res.status, e?.message ?? (typeof e === 'string' ? e : 'no message'));
  }
  if (!json || typeof json !== 'object') return failed(0, 'the service sent something that could not be read');
  if (json.error) return failed(0, json.error.message ?? json.error); // some services report an error with status 200
  const got = read(json);
  return { ok: true, status: 200, error: null, text: hideInReply(key, got.text) ?? '', thinking: hideInReply(key, got.thinking) || null, usage: got.usage ?? null, served: hideInReply(key, got.served) ?? null, finish: got.finish ?? null };
}

// Gemini's own API. thinking: a level such as 'minimal', or null for the model's default.
export function geminiModel({ name, key, thinking = null, address = 'https://generativelanguage.googleapis.com/v1beta', fetchImpl = (...a) => fetch(...a) }) {
  return {
    name, settings: { connection: 'gemini', thinking },
    ask: (conversation) => send({
      url: `${address}/models/${encodeURIComponent(name)}:generateContent`, headers: { 'x-goog-api-key': key }, key, fetchImpl,
      body: {
        ...(checkTurns(conversation)[0].role === 'system' && { systemInstruction: { parts: [{ text: conversation[0].text }] } }),
        contents: conversation.filter((t) => t.role !== 'system').map(({ role, text }) => ({ role: role === 'assistant' ? 'model' : 'user', parts: [{ text }] })),
        generationConfig: { thinkingConfig: { ...(thinking && { thinkingLevel: thinking }), includeThoughts: true } },
      },
      read(json) {
        const c = json.candidates?.[0], blocked = json.promptFeedback?.blockReason;
        const join = (thought) => (c?.content?.parts ?? []).filter((p) => !!p.thought === thought && p.text).map((p) => p.text).join('');
        return { text: join(false), thinking: join(true), usage: json.usageMetadata, served: json.modelVersion, finish: c?.finishReason ?? blocked };
      },
    }),
  };
}

// The base address of an "OpenAI-style" service. An address holding a password or a key is refused, because it would be saved.
export function cleanAddress(address) {
  let u;
  try { u = new URL(address); } catch { throw new Error('the address must be a full one, such as http://localhost:11434/v1'); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('the address must start with http:// or https://');
  if (u.username || u.password || u.search || u.hash) throw new Error('the address must not hold a password, a key, or anything after "?" or "#"');
  return u.href.replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
}

// Any service with a chat/completions address: many companies offer one, and so do programs that run models locally.
// thinking: sent as reasoning_effort, or left out when null. key: optional.
export function openaiStyleModel({ name, address, key = null, thinking = null, fetchImpl = (...a) => fetch(...a) }) {
  const base = cleanAddress(address);
  return {
    name, settings: { connection: 'openai-style', address: base, thinking },
    ask: (conversation) => send({
      url: `${base}/chat/completions`, headers: key ? { authorization: `Bearer ${key}` } : {}, key, fetchImpl,
      body: { model: name, messages: checkTurns(conversation).map(({ role, text }) => ({ role, content: text })), ...(thinking && { reasoning_effort: thinking }) },
      read(json) {
        const c = json.choices?.[0], m = c?.message, text = m?.content ?? m?.refusal;
        return { text: typeof text === 'string' ? text : '', thinking: [m?.reasoning_content, m?.reasoning].find((x) => typeof x === 'string'), usage: json.usage, served: json.model, finish: c?.finish_reason };
      },
    }),
  };
}

// A pretend model, for trying things out without a real one. reply: conversation in, text out (or { text, thinking }).
export const fakeModel = (name, reply) => ({
  name: `pretend:${name}`, settings: { connection: 'pretend', thinking: null },
  async ask(conversation) {
    const r = reply(checkTurns(conversation)), { text, thinking = null } = typeof r === 'string' ? { text: r } : r;
    return { ok: true, status: 200, error: null, text, thinking, usage: null, served: `pretend:${name}`, finish: 'stop' };
  },
});
