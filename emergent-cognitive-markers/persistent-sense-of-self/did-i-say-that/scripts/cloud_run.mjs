// Goes on with the report run on GitHub Actions (.github/workflows/did-i-say-that.yml), on the public branch
// did-i-say-that-report-run. It only starts scripts/run.mjs, unchanged, and saves its files to the branch every 5 items.
// Prints and records items done and calls used only. Never scores anything.
//   node scripts/cloud_run.mjs check   fingerprint and key check, no model answers requested
//   node scripts/cloud_run.mjs run     go on until the daily limit, the end, or an error
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide } from './keep_running.mjs';
import { quotaDay } from '../src/runner.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PUB = join(ROOT, 'runs/report'), PRIV = join(ROOT, '../../../private/did-i-say-that');
const SHA = 'ea627b501e2d0f0ab76805eddd06a35f5922d002e225f8ea968bb1f133ea4381', LAST_DAY = '2026-12-29', ITEMS = 80;
const SET = 'report-items.json', RESULTS = 'report-minimal-n3-w2.jsonl', END = join(PUB, 'ended.txt');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

if (createHash('sha256').update(readFileSync(join(PUB, SET))).digest('hex') !== SHA) { console.error('The report set does not match its fingerprint.'); process.exit(1); }
console.log('Report set matches its fingerprint.');
if (process.argv[2] === 'check') {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite', { headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' } });
  console.log(`Key check: status ${res.status}`);
  process.exit(res.ok ? 0 : 1);
}
if (process.argv[2] !== 'run') { console.error('check or run'); process.exit(1); }
if (existsSync(END)) { console.log(`Nothing to do: ${readFileSync(END, 'utf8').trim()}`); process.exit(0); }
if (quotaDay(Date.now()) > LAST_DAY) { console.error(`Past ${LAST_DAY}: nothing started.`); process.exit(1); }

mkdirSync(PRIV, { recursive: true });
for (const f of [SET, RESULTS]) copyFileSync(join(PUB, f), join(PRIV, f));
const seen = new Set();

async function save(state) {
  copyFileSync(join(PRIV, RESULTS), join(PUB, RESULTS));
  const calls = readFileSync(join(ROOT, 'runs/ledger.jsonl'), 'utf8').split('\n').filter((l) => l.includes('"report-minimal-n3-w2"')).length;
  const line = `${seen.size} of ${ITEMS} items done, ${calls} calls used`;
  writeFileSync(join(PUB, 'status.txt'), `${new Date().toISOString()} ${line} (${state})\n`);
  git('add', 'runs');
  git('commit', '-m', `Did I Say That?: report run, ${line}`);
  // Losing the ledger would break the call count, so a push that keeps failing ends the job.
  for (let i = 0; ; i++) try { git('push', 'origin', 'HEAD'); break; } catch (e) { if (i === 3) throw e; await pause(20000); }
  console.log(`saved: ${line} (${state})`);
}

let failures = 0;
for (let k = 15; ;) {
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts/run.mjs'), '--set=report', '--model=gemini', '--go', `--items=${k}`], { cwd: ROOT, encoding: 'utf8' });
  const lines = `${r.stdout}\n${r.stderr}`.split(/\r?\n/).map((l) => l.trim()).filter(Boolean), last = (r.stdout ?? '').trim().split(/\r?\n/).at(-1) ?? '';
  for (const l of lines) {
    const id = l.match(/^(report-\d+): (done|every draft dropped)/)?.[1];
    if (id && seen.has(id)) continue;
    if (id) seen.add(id);
    console.log(l);
  }
  const what = decide(r.status, last);
  if (what === 'finished' && k < ITEMS) { await save('running'); k += 5; continue; }
  if (what === 'finished') { writeFileSync(END, 'finished\n'); await save('finished'); break; }
  if (what === 'next day') { await save('waiting for the next day'); break; }
  if (what === 'in 15 minutes') {
    await save('service failure');
    if (++failures > 4) break; // the next scheduled start tries again
    await pause(15 * 60000); continue;
  }
  writeFileSync(END, `stopped: ${last.split(' |')[0]}\n`); await save('stopped'); process.exitCode = 1; break;
}
