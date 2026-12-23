// Starts a run again until it is finished: after the daily reset (midnight Pacific), or 15 minutes after a service
// failure. Stops when the run is finished, at the call cap, on any other error, or after 6 days. Prints only what
// scripts/run.mjs prints: items done and calls used.
//   node scripts/keep_running.mjs --set=report --model=gemini --go        (arguments are passed to scripts/run.mjs)
// Safe to start twice: a second one refuses to run while the first is alive.
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { quotaDay } from '../src/runner.js';

const MIN = 60000, MAX_MS = 6 * 24 * 60 * MIN;

// What to do after one start of the run. `code` is its exit code, `last` its last line.
export function decide(code, last) {
  if (code === 0 && last.startsWith('finished')) return 'finished';
  if (code === 2 && last.startsWith('STOPPED: daily limit reached')) return 'next day';
  const status = code === 2 && last.match(/^STOPPED: request failed with status (\d+);/)?.[1];
  if (status && (status === '0' || status === '429' || Number(status) >= 500)) return 'in 15 minutes';
  return 'stop';
}

export async function keepRunning({ start, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), say = console.log }) {
  const began = now();
  for (;;) {
    const from = now(), { code, last } = await start(), what = decide(code, last);
    if (what === 'finished') return { end: 'finished', last };
    if (what === 'stop') return { end: 'stopped', last };
    const day = quotaDay(now()), at = now();
    say(what === 'next day' ? `waiting for the daily reset (${last.split(' |')[0]})` : 'service failure, trying again in 15 minutes');
    // The clock is looked at every minute, so a computer that slept in between does no harm.
    while (what === 'next day' ? quotaDay(now() - 5 * MIN) === day : now() - at < 15 * MIN) {
      if (now() - began >= MAX_MS) return { end: 'stopped', last: '6 days are over' };
      await sleep(MIN);
    }
    if (now() - began >= MAX_MS || now() < from) return { end: 'stopped', last: '6 days are over' };
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), isFake = args.some((a) => a.startsWith('--model=fake:'));
  const dir = isFake ? join(ROOT, 'runs/fake') : join(ROOT, '../../../private/did-i-say-that'), lock = join(dir, 'keep-running.lock'), log = join(dir, 'keep-running.log');
  mkdirSync(dir, { recursive: true });
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
  if (existsSync(lock) && alive(Number(readFileSync(lock, 'utf8')))) { console.error('Already running; nothing started.'); process.exit(1); }
  writeFileSync(lock, String(process.pid));
  const say = (line) => { const l = `${new Date().toLocaleString('sv-SE')} ${line}`; console.log(l); appendFileSync(log, l + '\n'); };
  const start = () => new Promise((done) => {
    const child = spawn(process.execPath, [join(ROOT, 'scripts/run.mjs'), ...args], { cwd: ROOT, windowsHide: true });
    let rest = '', last = '';
    const take = (d) => { rest += d; const l = rest.split(/\r?\n/); rest = l.pop(); for (const x of l) if (x.trim()) { last = x.trim(); say(x); } };
    child.stdout.on('data', take); child.stderr.on('data', take);
    child.on('close', (code) => { take('\n'); done({ code, last }); });
  });
  const r = await keepRunning({ start, say });
  say(`${r.end.toUpperCase()}: ${r.last}`);
  rmSync(lock, { force: true });
  if (r.end !== 'finished') process.exitCode = 2;
}
