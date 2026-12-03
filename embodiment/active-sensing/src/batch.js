// Run a batch of items through an adapter: per item, the arms in order (no-action, active, forced push,
// scripted push; the last two only where pushing is needed), so arms stay interleaved (A3). Resumable: finished episodes are
// skipped and partial ones resume by replaying their logged actions (runEpisode checks every replayed
// message against the log). Stops at the call cap, a daily-quota stop, or a billing message.
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { runEpisode } from './runner.js';
import { MAX_TURNS } from './scenes.js';
import { armApplies, FORCED_MAX_CALLS, SCRIPTED_MAX_CALLS } from './items.js';

export const callsIn = (out) => (existsSync(`${out}/episodes`) ? readdirSync(`${out}/episodes`).filter((f) => f.endsWith('.json'))
  .reduce((a, f) => a + JSON.parse(readFileSync(`${out}/episodes/${f}`, 'utf8')).calls.length, 0) : 0);

export async function runBatch(RAPIER, { items, arms, adapter, template, out, cap, gapMs = 0, note = () => {}, log = console.log }) {
  mkdirSync(`${out}/episodes`, { recursive: true });
  let calls = callsIn(out), stop = null;
  outer: for (const item of items) {
    for (const arm of arms) {
      if (!armApplies(arm, item)) continue;
      const path = `${out}/episodes/${item.id}__${arm}.json`;
      const prev = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
      if (prev?.status === 'done') continue;
      const need = (arm === 'active' ? MAX_TURNS + 1 : arm === 'forced' ? FORCED_MAX_CALLS : arm === 'scripted' ? SCRIPTED_MAX_CALLS : 1) - (prev?.calls.length ?? 0);
      if (calls + need > cap) { stop = `call cap ${cap} reached`; break outer; }
      if (prev) note({ event: 'resume', id: item.id, arm, callsLogged: prev.calls.length, actionsReplayed: prev.actions.length });
      const res = await runEpisode(RAPIER, {
        item, arm, adapter, template, log: prev, gapMs,
        onCall: (c, L) => { calls++; writeFileSync(path, JSON.stringify(L, null, 1)); log(`  ${item.id} ${arm} call ${c.i}: HTTP ${c.status} ${c.modelVersion ?? ''} ${c.parsed?.kind ?? ''}${c.parsed?.kind === 'push' ? ` e${c.parsed.action.effort}×${c.parsed.action.moments}` : ''} thoughts ${c.usage?.thoughtsTokenCount ?? '-'}`); },
        onWait: (s, w) => log(`  HTTP ${s}, retry in ${w / 1000}s`),
      });
      writeFileSync(path, JSON.stringify(res.log, null, 1));
      res.ep.free();
      if (res.stop) { stop = res.stop; break outer; }
      if (gapMs) await new Promise((r) => setTimeout(r, gapMs));
    }
  }
  return { calls, stop };
}
