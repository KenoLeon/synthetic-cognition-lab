#!/usr/bin/env node
// Runs one test without the page, and saves the same file that the page opens. For long runs.
import { dirname, join, relative, resolve } from 'node:path';
import { FOLDERS, listTests, openRunFile, prepare } from './lib/connect.js';
import { resultText } from './lib/summary.js';

const ME = `node ${(relative(process.cwd(), process.argv[1]) || process.argv[1]).replaceAll('\\', '/')}`;
const HELP = `Runs a test of the Eval Workbench without the page.

  ${ME} --test=letter-count --model=pretend:always-right                     a pretend model: no key, no cost
  ${ME} --test=<name> --model=<model> --key-env=GEMINI_API_KEY               a Gemini model
  ${ME} --test=<name> --model=<model> --address=http://localhost:11434/v1    any "OpenAI-style" service, also on your own machine

  --go               really ask a real model; without it you only see how many requests it would take
  --settings=<list>  settings of a code test, such as seed=7,items=20
  --repeats=<n>      times each question is asked (default: what the test says)
  --key-env=<name>   the name the key is kept under, in the environment or .env.local; it ends in _KEY. Never put the key itself in the command
  --thinking=<l>     thinking level, such as minimal; left out, the model's default is used
  --wait=4.5         least seconds between two requests (0 on your own machine)
  --cap=<n>          most requests the run may ever make, failed ones included (default: a third more than expected)
  --per-day=<n>      most requests a day to this model (default: no limit)
  --name=<name>      name of the saved run. Default: made from the test and the model
  --out=<folder>     where runs are saved (default: results/, next to this file)

The same command again goes on with a stopped run. For a second run of the same test and model, give it another --name.`;

const OPTIONS = ['test', 'model', 'address', 'settings', 'repeats', 'key-env', 'thinking', 'wait', 'cap', 'per-day', 'name', 'out'];
const fail = (m) => { console.error(m); process.exit(1); };
const args = {};
let go = false;
for (const a of process.argv.slice(2)) {
  const [, k, v] = a.match(/^--([a-z-]+)=(.+)$/s) ?? [];
  if (a === '--go') go = true;
  else if (a === '--help') { console.log(HELP); process.exit(0); }
  else if (OPTIONS.includes(k)) args[k] = v;
  else fail(`Unknown or empty option ${a.startsWith('--') ? a.split('=')[0] : '(not starting with --)'}. Run it with --help for the list.`); // the value is not repeated: it could be a key
}
const where = { ...FOLDERS, env: process.env, ...(args.out && { results: resolve(args.out) }) };
if (!args.test || !args.model) {
  const tests = await listTests(where.tests);
  console.log(`${HELP}\n\nTests:\n${tests.map((t) => `  ${t.name}   ${t.problem ? `(can't run: ${t.problem})` : t.about}`).join('\n')}`);
  process.exit(process.argv.length > 2 ? 1 : 0);
}
let run;
try {
  const pretend = args.model.match(/^pretend:(.+)$/), settings = Object.fromEntries((args.settings?.split(',') ?? []).map((s) => { const [k, ...v] = s.split('='); return [k.trim(), v.join('=')]; }));
  const model = pretend ? { kind: 'pretend', name: pretend[1] } : { kind: args.address ? 'openai-style' : 'gemini', name: args.model, address: args.address, thinking: args.thinking, keyEnv: args['key-env'] };
  run = await prepare({ test: { name: args.test }, settings, repeats: args.repeats, model, wait: args.wait, cap: args.cap, perDay: args['per-day'], file: args.name && `${args.name}.jsonl` }, where);
} catch (e) { fail(e.message); }

const again = [ME, ...process.argv.slice(2).filter((a) => a !== '--go').map((a) => (/[\s"'&|<>$]/.test(a) ? `"${a}"` : a))].join(' '), { plan, file } = run;
if (run.real && !run.finished) {
  console.log(`Up to ${plan.requests} requests to ${args.model}${run.head.model.address ? ` at ${new URL(run.head.model.address).hostname}` : ''}. Stops at ${plan.cap} in all.${plan.minutes ? ` At least ${Math.ceil(plan.minutes)} minutes.` : ''}`);
  if (!go) { console.log(`Nothing was sent. To start, or to go on with a stopped run:\n  ${again} --go`); process.exit(0); }
}
let done = 0;
const every = Math.max(1, Math.round(plan.requests / 20));
const { stopped } = await run.start({ say: console.log, onRow: () => { if (++done % every === 0 && run.real) console.log(`  ${done} of ${plan.requests}`); } }).catch((e) => fail(e.message));
const path = join(where.results, file);
if (stopped) {
  console.log(`\nSTOPPED: ${stopped}. The run is not finished, so there is no result yet. Every answer so far is saved.\nTo go on (with a higher --cap or --per-day if that is why it stopped):\n  ${again}${run.real ? ' --go' : ''}`);
  process.exitCode = 2;
} else { const { rows, head } = openRunFile(file, dirname(path)); console.log(`${run.finished ? 'This run was already finished.\n' : ''}\n${resultText(head, rows)}\n\nEvery conversation: ${path}\nTo read them, start the page (node ${relative(process.cwd(), join(dirname(process.argv[1]), 'start.mjs')).replaceAll('\\', '/')}) and pick this run.`); }
