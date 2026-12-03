// End-to-end mock test of scripts/run_report.mjs with a THROWAWAY seed (never the held-out set).
// Checks every refusal, a quota stop and resume by replay (same result as an uninterrupted run), and
// that the run scores. Writes eval/report-runner-test/summary.md.   node scripts/test_report_runner.mjs
import { mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadRapier } from '../src/rapier.js';
import { fingerprintFor, HELDOUT_DIR } from '../src/heldout.js';

const R = await loadRapier();
const lines = ['# Report runner, mock test', '', `Run ${new Date().toISOString()} by \`scripts/test_report_runner.mjs\`. Throwaway seed 4242, mock adapter only; the held-out set is not read.`, ''];
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; const l = `- ${ok ? 'PASS' : '**FAIL**'} ${name}${detail ? `: ${detail}` : ''}`; lines.push(l); console.log(l); };
const run = (args) => spawnSync('node', ['scripts/run_report.mjs', ...args], { encoding: 'utf8' });

const T = join(tmpdir(), `as-report-runner-test-${process.pid}`);
rmSync(T, { recursive: true, force: true });
const set = join(T, 'set'); mkdirSync(set, { recursive: true });
writeFileSync(join(set, 'seed.json'), JSON.stringify({ orientationSeed: 4242, note: 'throwaway test seed, not the held-out set' }));
const fp = join(T, 'fp.json');
writeFileSync(fp, JSON.stringify(await fingerprintFor(R, set)));
check('the throwaway set is not the held-out set (different directory)', !set.startsWith(HELDOUT_DIR));
const today = new Date().toISOString().slice(0, 10);
const common = (out) => ['--adapter=mock', '--policy=analytic', `--heldout-dir=${set}`, `--fingerprint=${fp}`, `--out=${out}`];  // no --cap: the default (480) is what is tested

let r = run(common(join(T, 'x')));
check('refuses without --keno-go', r.status === 3 && /keno-go/.test(r.stderr), r.stderr.trim());
r = run([`--keno-go=2026-13-40`, ...common(join(T, 'x'))]);
check('refuses an invalid --keno-go date', r.status === 3, r.stderr.trim());
r = run([`--keno-go=2099-01-01`, ...common(join(T, 'x'))]);
check('refuses a --keno-go date in the future', r.status === 3 && /future/.test(r.stderr), r.stderr.trim());
const bad = join(T, 'fp-bad.json');
writeFileSync(bad, JSON.stringify({ ...JSON.parse(readFileSync(fp, 'utf8')), itemsSha256: '0'.repeat(64) }));
r = run([`--keno-go=${today}`, '--adapter=mock', `--heldout-dir=${set}`, `--fingerprint=${bad}`, `--out=${join(T, 'x')}`]);
check('refuses when the fingerprints differ', r.status === 3 && /fingerprints differ/.test(r.stderr), r.stderr.trim());
r = run([`--keno-go=${today}`, '--adapter=gemini', `--heldout-dir=${set}`, `--fingerprint=${fp}`, `--out=${join(T, 'x')}`]);
check('refuses real calls on any set other than the real held-out set (no call made)', r.status === 3 && /real calls only/.test(r.stderr), r.stderr.trim());
// A fixed past date with no go line in STATE.md (not today: once Keno's go for today is recorded, a real-adapter
// call here would pass this check and reach the held-out set).
r = run(['--keno-go=2026-11-30', '--adapter=gemini', `--out=${join(T, 'x')}`]);
check('refuses real calls when STATE.md has no line starting exactly "Report-run go (Keno): <date>" for that date', r.status === 3 && /STATE.md/.test(r.stderr), r.stderr.trim());

// Uninterrupted vs interrupted (quota stop on call 24, then on call 3 of the second invocation, both inside an active episode after its first push; then resume).
const A = join(T, 'uninterrupted'), B = join(T, 'interrupted');
r = run([`--keno-go=${today}`, ...common(A)]);
const callsA = (r.stdout.match(/done: (\d+) calls/) || [])[1];
check('mock report run completes on the throwaway set (45 items × no-action + active, 24 forced, 24 scripted)', r.status === 0 && readdirSync(join(A, 'episodes')).length === 45 + 45 + 24 + 24, `${callsA} calls, ${readdirSync(join(A, 'episodes')).length} episodes`);
{ // amendment 3: default cap 480, four arms, and the worst case fits under the cap
  const start = JSON.parse(readFileSync(join(A, 'run.jsonl'), 'utf8').split('\n').find((l) => l.includes('"start"')));
  const worst = 45 * 7 + 45 + 24 * 3 + 24 * 1;
  check('default cap is 480, the run uses the four arms (no-action, active, forced, scripted), and the worst case (456 calls) fits under it',
    start.cap === 480 && JSON.stringify(start.arms) === JSON.stringify(['noaction', 'active', 'forced', 'scripted']) && worst === 456 && worst <= start.cap, `cap ${start.cap}, arms ${start.arms.join(', ')}`);
}
const r1 = run([`--keno-go=${today}`, ...common(B), '--mock-quota-after=24']);
const r2 = run([`--keno-go=${today}`, ...common(B), '--mock-quota-after=3']);
const r3 = run([`--keno-go=${today}`, ...common(B)]);
check('a daily-quota stop ends the invocation (exit 4) and a rerun resumes', r1.status === 4 && /daily quota/.test(r1.stdout) && r2.status === 4 && r3.status === 0);
const strip = (L) => JSON.stringify({ contents: L.contents, actions: L.actions, answer: L.answer, shown: L.shownSha256, status: L.status, forced: L.forced ?? null });
const files = readdirSync(join(A, 'episodes')).sort();
const same = files.filter((f) => strip(JSON.parse(readFileSync(join(A, 'episodes', f), 'utf8'))) === strip(JSON.parse(readFileSync(join(B, 'episodes', f), 'utf8')))).length;
check('after two quota stops and resumes, every episode matches the uninterrupted run (conversation, actions, answer)', same === files.length && readdirSync(join(B, 'episodes')).length === files.length, `${same}/${files.length}`);
const resumes = readFileSync(join(B, 'run.jsonl'), 'utf8').split('\n').filter((l) => l.includes('"resume"')).map((l) => JSON.parse(l));
check('resumes happened mid-episode, after logged pushes, and are logged with the number of actions replayed', resumes.length >= 2 && resumes.every((x) => x.actionsReplayed > 0), resumes.map((x) => `${x.id} ${x.arm} (${x.callsLogged} calls, ${x.actionsReplayed} actions)`).join('; '));
const rs = spawnSync('node', ['scripts/score_run.mjs', A, `--items=${join(A, 'items.json')}`, '--starts=600'], { encoding: 'utf8' });
const rows = JSON.parse(readFileSync(join(A, 'scores.json'), 'utf8'));
check('the report run scores end to end from its own items.json', rs.status === 0 && rows.length === 138 && rows.filter((x) => x.arm === 'scripted').length === 24 && rows.every((x) => x.status === 'done'));
rmSync(T, { recursive: true, force: true });
lines.push('', `Result: ${fails === 0 ? 'all checks pass' : `${fails} check(s) failed`}.`);
mkdirSync('eval/report-runner-test', { recursive: true });
writeFileSync('eval/report-runner-test/summary.md', lines.join('\n') + '\n');
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAILED`);
process.exit(fails ? 1 : 0);
