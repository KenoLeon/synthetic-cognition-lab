// Runs a set. Start the same command again to go on where it stopped. One run at a time.
//   node scripts/run.mjs --set=tuning --n=3 --model=fake:always-catch      (fakes need no key and write to runs/fake/)
//   node scripts/run.mjs --set=tuning --n=3 --model=gemini --go            (real calls: only after Keno's go)
//   node scripts/run.mjs --set=report --model=gemini --go                  (real calls, once: only after Keno's go)
// --cap=<n> lowers the call cap of this run.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIMITS, N_CHOICES, REPORT_N, WORDING } from '../src/settings.js';
import { geminiModel } from '../src/model.js';
import { fake } from '../src/fakes.js';
import { run } from '../src/runner.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), REPO = join(ROOT, '../../..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const fail = (m) => { console.error(m); process.exit(1); };

const set = arg('set'), name = arg('model') ?? '', real = name === 'gemini';
if (!['tuning', 'report'].includes(set)) fail('--set=tuning or --set=report');
if (!real && !name.startsWith('fake:')) fail('--model=gemini or --model=fake:<name>');
if (real && !process.argv.includes('--go')) fail("Real model calls need Keno's go. Add --go.");
if (set === 'report' && !real) fail('the report set is for the one real run');
const n = set === 'report' ? REPORT_N : Number(arg('n'));
if (set === 'report' && n == null) fail('REPORT_N in src/settings.js is not set: tuning has not fixed N yet.');
if (!N_CHOICES.includes(n)) fail(`--n must be one of ${N_CHOICES.join(', ')}`);

const itemsPath = set === 'report' ? join(REPO, 'private/did-i-say-that/report-items.json') : join(ROOT, 'eval/tuning/items.json');
if (!existsSync(itemsPath)) fail(`${itemsPath} is missing (scripts/generate.mjs)`);
const { items } = JSON.parse(readFileSync(itemsPath, 'utf8'));

let model;
if (real) {
  const env = join(REPO, '.env.local');
  if (existsSync(env)) process.loadEnvFile(env);
  if (!process.env.GEMINI_API_KEY) fail('GEMINI_API_KEY is missing');
  model = geminiModel({ key: process.env.GEMINI_API_KEY });
} else model = fake(name.slice(5));

const runName = `${set}-n${n}-${WORDING}${real ? '' : `-${name.slice(5)}`}`;
const dir = set === 'report' ? join(REPO, 'private/did-i-say-that') : join(ROOT, real ? 'runs/tuning' : 'runs/fake');
const most = set === 'report' ? LIMITS.reportCap : LIMITS.tuningCap;
const out = await run({
  items, set, n, model, runName, results: join(dir, `${runName}.jsonl`), ledger: join(ROOT, real ? 'runs/ledger.jsonl' : 'runs/fake/ledger.jsonl'),
  cap: Math.min(most, Number(arg('cap') ?? most)), limits: real ? LIMITS : { ...LIMITS, gapMs: 0, perDay: Infinity }, say: console.log,
});
console.log(out.stopped ? `STOPPED: ${out.stopped}` : 'finished', `| requests in this run: ${out.requests} | ${join(dir, `${runName}.jsonl`)}`);
if (out.stopped) process.exitCode = 2;
