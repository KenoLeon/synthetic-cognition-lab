// A stand-in for both kinds of service, on this computer. mode(n) decides how it answers request n; seen holds what it was sent.
import { createServer } from 'node:http';

export const KEY = 'test-key-1234567890';
export async function standIn() {
  const seen = [], it = { seen, mode: () => 'normal', reply: () => '3' };
  const server = createServer((req, res) => {
    let raw = '';
    req.on('data', (d) => { raw += d; });
    req.on('end', async () => {
      const body = JSON.parse(raw), gemini = req.url.includes(':generateContent'), what = it.mode(seen.length);
      seen.push({ url: req.url, headers: req.headers, body, raw });
      const json = (status, x) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(typeof x === 'string' ? x : JSON.stringify(x)); };
      if (what === 'error') return json(400, { error: { message: `bad request, key ${KEY}` } });
      if (what === 'limit') return json(429, gemini ? { error: { message: 'slow down' } } : [{ error: { message: `slow down ${KEY}` } }]);
      if (what === 'cut-json') return json(200, '{"choices":[{"mess');
      if (what === 'error-as-200') return json(200, { error: { message: `overloaded ${KEY}` } });
      if (what === 'nothing-inside') return json(200, { choices: [], candidates: [] });
      if (what === 'empty') return json(200, gemini ? { candidates: [{ finishReason: 'MAX_TOKENS' }] } : { choices: [{ finish_reason: 'length', message: { content: null } }] });
      if (what === 'html') return json(502, '<html>bad gateway</html>');
      if (what === 'drop') return req.socket.destroy();
      if (what === 'redirect') { res.writeHead(307, { location: 'http://localhost:1/elsewhere' }); return res.end(); }
      if (what === 'echo-key') return json(200, gemini ? { modelVersion: KEY, candidates: [{ finishReason: 'STOP', content: { parts: [{ text: `key ${KEY}` }] } }] } : { model: KEY, choices: [{ message: { content: `key ${KEY}`, reasoning_content: KEY } }] });
      const text = it.reply(body);
      return json(200, gemini
        ? { modelVersion: 'stand-in-1', usageMetadata: { totalTokenCount: 5 }, candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'Thinking it over.', thought: true }, { text, thoughtSignature: 'QUJD' }] } }] }
        : { model: 'stand-in-1', usage: { total_tokens: 5 }, choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: text, reasoning_content: 'Thinking it over.' } }] });
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  it.address = `http://127.0.0.1:${server.address().port}/v1`;
  it.close = () => { server.closeAllConnections(); server.close(); };
  return it;
}
