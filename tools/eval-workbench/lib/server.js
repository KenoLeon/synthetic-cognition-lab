// The local program behind the page. It answers only this computer, and only its own page:
//   - it listens on 127.0.0.1;
//   - the Host header must be that address, so that another name pointing here is refused;
//   - a request that a browser says comes from another website is refused, and so is any request to do something that doesn't come from the page.
// Keys are read here, when a run starts, and are never part of an answer.
import { createServer } from 'node:http';
import { keyNames, listRuns, listTests, openRunFile, prepare, saveForm } from './connect.js';

const MOST = 5e6; // the largest request it reads
const HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-resource-policy': 'same-origin' };

export async function startServer({ html, port = 0, ...where }) {
  let now = null; // the run that is going on, or the last one: { file, rows, running, stop, message, notes }
  let starting = false;

  const actions = {
    list: async () => ({ tests: await listTests(where.tests), runs: listRuns(where.results), keys: keyNames(where), running: now?.running ? now.file : null }),
    save: ({ form, name }) => ({ name: saveForm(form, where.tests, name ?? null) }),
    open: ({ file }) => openRunFile(file, where.results),
    async start({ ask, confirm }) {
      if (starting || now?.running) throw new Error('A run is already going on. Stop it first, or wait for it to finish.');
      starting = true;
      try {
        const run = await prepare({ ...ask, fresh: !ask.resume }, where);
        if (run.finished) return { file: run.file };
        // Nothing is sent to a real model before the number of requests has been confirmed.
        if (run.real && confirm !== run.plan.requests) return { needsConfirm: { ...run.plan, model: run.head.model.name, address: run.head.model.address ?? null } };
        const control = new AbortController(), state = { file: run.file, running: true, stop: () => control.abort(), message: null, notes: [] };
        const going = run.start({ signal: control.signal, say: (m) => { state.notes = [...state.notes.slice(-4), m.trim()]; } });
        now = state;
        state.done = going.then(({ stopped }) => { state.message = stopped; }, (e) => { state.message = e.message; }).finally(() => { state.running = false; });
        return { file: run.file };
      } finally { starting = false; }
    },
    stop: async () => { now?.stop(); await now?.done; return {}; },
    progress({ file, from }) {
      const { head, rows, end } = openRunFile(file, where.results), mine = now?.file === file ? now : null;
      return { head, rows: rows.slice(from), end, running: !!mine?.running, message: mine?.message ?? null, notes: mine?.running ? mine.notes : [] };
    },
  };

  const server = createServer(async (req, res) => {
    const send = (status, type, body, more = {}) => { res.writeHead(status, { ...HEADERS, 'content-type': type, ...more }); res.end(body); };
    const json = (status, x) => send(status, 'application/json', JSON.stringify(x));
    const { host, origin, 'sec-fetch-site': site } = req.headers, { port: mine } = server.address();
    if (![`127.0.0.1:${mine}`, `localhost:${mine}`].includes(host) || (origin && origin !== `http://${host}`) || (site && !['same-origin', 'none'].includes(site))) return json(403, { error: 'Only the page of this program may use it.' });
    if (req.method === 'GET' && req.url === '/') return send(200, 'text/html; charset=utf-8', html, { 'content-security-policy': "frame-ancestors 'none'" });
    const action = req.url.match(/^\/api\/(\w+)$/)?.[1];
    if (!action || !Object.hasOwn(actions, action)) return json(404, { error: 'There is nothing here.' });
    if (req.method !== 'POST' || !origin || req.headers['content-type'] !== 'application/json') return json(403, { error: 'Only the page of this program may use it.' });
    let raw = '';
    try {
      req.setEncoding('utf8');
      for await (const d of req) { raw += d; if (raw.length > MOST) return json(413, { error: 'That is too large.' }); }
      json(200, await actions[action](JSON.parse(raw)));
    } catch (e) { json(400, { error: e.message }); }
  });
  await new Promise((done, no) => {
    server.once('error', (e) => { if (e.code === 'EADDRINUSE' && port) server.listen(0, '127.0.0.1'); else no(e); });
    server.once('listening', done);
    server.listen(port, '127.0.0.1');
  });
  return { address: `http://127.0.0.1:${server.address().port}/`, async close() { now?.stop(); await now?.done; server.closeAllConnections(); server.close(); } };
}
