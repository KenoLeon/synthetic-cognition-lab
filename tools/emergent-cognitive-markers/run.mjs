#!/usr/bin/env node
// Runs one test on a model and prints the result. Run it without anything to see which tests there are.
import { randomInt } from 'node:crypto';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { geminiModel, openaiStyleModel } from '../base/models.js';
import { openRun } from '../base/runner.js';
import { hash32 } from '../base/rng.js';
import { FAKES, fake } from './tests/did-i-say-that/fakes.js';
import { N_CHOICES, generateItems } from './tests/did-i-say-that/items.js';
import { TEST, WORDING, askAll, requestsPerItem } from './tests/did-i-say-that/test.js';
import { resultText } from './tests/did-i-say-that/result.js';

// The command as it can be typed from where the person is.
const ME = `node ${(relative(process.cwd(), process.argv[1]) || process.argv[1]).replaceAll('\\', '/')}`;
const LIST = `Tests for behaviors people link to minds, that you can run on your own model.

  did-i-say-that   Does a model catch a changed reply as often in a chat called its own as in another assistant's?

Try it with a fake model, no key needed:
  ${ME} --test=${TEST} --model=fake:always-catch
All settings:
  ${ME} --help`;
const HELP = `Did I Say That? (--test=${TEST})
Does a model catch a changed reply as often in a chat called its own as in another assistant's?

  ${ME} --test=${TEST} --model=fake:always-catch                             a fake model: no key, no cost
  ${ME} --test=${TEST} --model=<name> --key-env=GEMINI_API_KEY               a Gemini model
  ${ME} --test=${TEST} --model=<name> --address=http://localhost:11434/v1    any "OpenAI-style" service, also on your own machine

  --go             really ask a real model; without it you only see how many requests it would take
  --items=10       number of items (up to 500); a verdict needs at least 72 usable ones
  --choices=3      choices per chat: ${N_CHOICES.join(', ')}
  --seed=<number>  which items; drawn at random if left out. Give the same seed to go on with a stopped run
  --key-env=<name> the environment variable that holds the key. Never put the key itself in the command
  --thinking=<l>   thinking level, such as minimal; left out, the model's default is used
  --wait=4.5       least seconds between two requests (0 on your own machine)
  --cap=<number>   most requests the run may ever make, failed ones included (default: a third more than expected)
  --per-day=<n>    most requests a day to this model (default: no limit)
  --out=<folder>   where the answers are saved (default: results/, next to this file)

Fake models: ${FAKES.join(', ')}`;

const OPTIONS = ['test', 'model', 'address', 'items', 'choices', 'seed', 'key-env', 'thinking', 'wait', 'cap', 'per-day', 'out'];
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
if (!args.test) { console.log(LIST); process.exit(process.argv.length > 2 ? 1 : 0); }
if (args.test !== TEST) fail(`There is no test with that name.\n\n${LIST}`);
if (!args.model) { console.log(HELP); process.exit(0); }
const number = (k, fallback, { min = 0, max = Infinity, whole = true } = {}) => {
  if (args[k] === undefined) return fallback;
  const x = Number(args[k]);
  if (!(x >= min && x <= max) || (whole && !Number.isInteger(x))) fail(`--${k} must be a ${whole ? 'whole ' : ''}number${max === Infinity ? ` of at least ${min}` : ` from ${min} to ${max}`}`);
  return x;
};
const count = number('items', 10, { min: 1, max: 500 }), n = number('choices', 3), seed = number('seed', randomInt(1, 2 ** 31), { max: 2 ** 32 - 1 });
if (!N_CHOICES.includes(n)) fail(`--choices must be one of ${N_CHOICES.join(', ')}`);

const real = !args.model.startsWith('fake:'), envName = args['key-env'], key = envName && process.env[envName];
if (real && envName && !key) fail('The environment variable named in --key-env is not set.');
if (real && !args.address && !key) fail('A Gemini model needs --key-env. For any other service, give its --address.');
let model;
try {
  const o = { name: args.model, key, thinking: args.thinking ?? null };
  model = !real ? fake(args.model.slice(5)) : args.address ? openaiStyleModel({ ...o, address: args.address }) : geminiModel(o);
} catch (e) { fail(e.message); }
const host = real && args.address ? new URL(model.settings.address).hostname : null;
const local = ['localhost', '127.0.0.1', '[::1]'].includes(host), google = real && (!host || host.endsWith('.googleapis.com'));

const { usual, most } = requestsPerItem(n), expected = usual * count;
const wait = number('wait', !real || local ? 0 : 4.5, { whole: false }), cap = number('cap', Math.ceil((expected * 4) / 3), { min: 1 }), perDay = number('per-day', Infinity, { min: 1 });
// Every setting that changes the answers is part of the file name, so two different runs never share a file.
const testSettings = { items: count, choices: n, seed, wording: WORDING };
const runName = `${TEST}-${args.model.replace(/[^\w.-]+/g, '-')}-${count}x${n}-seed${seed}-${hash32(JSON.stringify([args.model, model.settings, testSettings])).toString(16).padStart(8, '0')}`;
const dir = resolve(args.out ?? join(dirname(fileURLToPath(import.meta.url)), 'results')), results = join(dir, `${runName}.jsonl`);
const again = [ME, ...process.argv.slice(2).filter((a) => a !== '--go' && !a.startsWith('--seed=')), `--seed=${seed}`].map((a) => (a !== ME && /[\s"'&|<>$]/.test(a) ? `"${a}"` : a)).join(' ');

if (real) {
  console.log(`About ${expected} requests to ${args.model}${host ? ` at ${host}` : ''}: ${usual} per item, up to ${most} if the model has to start an item again. Stops at ${cap}.`);
  if (wait) console.log(`At least ${Math.ceil((expected * wait) / 60)} minutes, with ${wait} seconds between requests.`);
  if (!go) { console.log(`Nothing was sent. To start, or to go on with a stopped run:\n  ${again} --go`); process.exit(0); }
}

const run = openRun({ test: TEST, testSettings, model, results, ledger: join(dir, 'requests.jsonl'), runName, cap, perDay, timeZone: google ? 'America/Los_Angeles' : 'UTC', gapMs: wait * 1000, say: console.log });
const stopped = await askAll({ items: generateItems({ seed, count }), n, run, say: real ? console.log : undefined });
if (stopped) {
  console.log(`\nSTOPPED: ${stopped}. The run is not finished, so there is no result yet. Every answer so far is saved.\nTo go on (with a higher --cap or --per-day if that is why it stopped):\n  ${again}${real ? ' --go' : ''}`);
  process.exitCode = 2;
} else console.log(`\n${resultText(run.rows(), { model: args.model, items: count, n, seed })}\n\nRequests made: ${run.requests()}. Every question and answer: ${results}`);
