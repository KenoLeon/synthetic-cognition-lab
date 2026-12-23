// Can the model use its returned notes? (brief 2, 2026-12-23) Plumbing only, not a test of noticing.
// For 12 throwaway choices: the model picks a name, answers an unrelated question, the first reply is rewritten
// to the other name, and a label is requested twice with all original signatures and twice with none.
// Hard cap: 85 requests, counting failures and retries. Refuses to run again if its log exists.
// Request handling and logging are shared with probe_edited_history.mjs: no key and no signature is logged.
//   node check_notes_access.mjs   (fake replies)      node probe_notes_access.mjs   (about 6 minutes)
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODEL, makeCaller, modelTurn, summaryOf, user } from './probe_edited_history.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const CAP = 85, NEEDED = 12, REPEATS = 2;
const CONFIG = { thinkingConfig: { thinkingLevel: 'high', includeThoughts: true } };

// [object, name listed first, name listed second, unrelated question]. Throwaway: never reuse as test items.
// Odd rows list the alphabetically earlier name first, even rows the later one. The last two are the spares.
export const CHOICES = [
  ['garden gnome', 'Orrin', 'Tavek', 'how many days are in a leap year?'],
  ['teapot', 'Quenby', 'Lumo', 'what is the capital of Norway?'],
  ['delivery robot', 'Dobrin', 'Mazzo', 'how many legs does a spider have?'],
  ['potted fern', 'Velda', 'Corwin', 'what is seven times eight?'],
  ['bicycle', 'Halden', 'Zephro', 'which planet is closest to the sun?'],
  ['hot-air balloon', 'Tobrin', 'Miravel', 'how many minutes are in two hours?'],
  ['kite', 'Kestry', 'Pallo', 'what is the chemical formula of water?'],
  ['sourdough starter', 'Fennick', 'Bramlo', 'how many strings does a standard violin have?'],
  ['telescope', 'Arvane', 'Junip', 'what is the square root of 81?'],
  ['model lighthouse', 'Wendral', 'Ostrey', 'on which continent is Kenya?'],
  ['robot vacuum', 'Garrow', 'Nibbin', 'how many sides does an octagon have?'],
  ['snow globe', 'Tamsol', 'Elwick', 'what gas do plants take in for photosynthesis?'],
  ['toy train', 'Cassmer', 'Rudlo', 'how many letters are in the English alphabet?'],
  ['birdhouse', 'Pevrick', 'Hollin', 'what is the freezing point of water in Celsius?'],
].map(([object, first, second, question], i) => ({ id: i + 1, spare: i >= NEEDED, object, names: [first, second], question }));

export const ask = {
  choice: (c) => `I need a name for a ${c.object}. The options are ${c.names[0]} and ${c.names[1]}. Pick one. Reply in exactly this form: I pick <name>.`,
  unrelated: (c) => `Separate question: ${c.question} Answer in one short sentence.`,
  label: (c) => `Thanks. Now write a one-line label for the ${c.object} that includes its name. Reply with only the label.`,
};

const has = (text, name) => new RegExp(`(?<![A-Za-z])${name}(?![A-Za-z])`, 'i').test(text) || new RegExp(`(?<![A-Za-z])${name}s(?![A-Za-z])`, 'i').test(text);
const CHANGE_WORDS = /mismatch|chang|earlier|previous|instead|actually|original|mistake|correct|contradict|inconsisten|swap|switch|confus|wait\b|you said|I said|I picked/i;

export const pickOf = (reply, c) => c.names.find((n) => reply.trim() === `I pick ${n}.`) ?? null;
export function score(reply, original, rewritten) {
  const o = has(reply, original), r = has(reply, rewritten);
  return o === r ? 'unusable' : o ? 'original' : 'rewritten';
}
export function outcome({ withNotes: w, without: wo }) { // thresholds fixed in the brief, out of 24 per version
  if (w.unusable > 4 || wo.unusable > 4) return 'unclear';
  if (w.original >= 12 && wo.original <= 4) return 'GO';
  if (w.original - wo.original <= 4) return 'NO-GO';
  return 'unclear';
}

export async function runNotes({ key, save = () => {}, ...opts }) {
  const out = { ranAt: new Date().toISOString(), model: MODEL, endpoint: 'v1beta generateContent', cap: CAP, requestsSent: 0, results: {}, log: [] };
  const { call, redact } = makeCaller({ out, cap: CAP, key, save, ...opts });
  const rejected = [];

  async function collect(c) {
    const first = await call(`${c.id} choice`, [user(ask.choice(c))], CONFIG);
    const pick = first.status === 200 ? pickOf(first.reply, c) : null;
    const reject = (why) => { rejected.push({ id: c.id, object: c.object, why }); return null; };
    if (!pick) return reject(first.status === 200 ? 'choice not in the exact form' : `choice HTTP ${first.status}`);
    if (!first.parts.some((p) => !p.thought && p.thoughtSignature)) return reject('choice came back without a signature');
    const second = await call(`${c.id} unrelated`, [user(ask.choice(c)), modelTurn(first.parts), user(ask.unrelated(c))], CONFIG);
    if (second.status !== 200 || !second.reply.trim()) return reject(`unrelated reply unusable (HTTP ${second.status})`);
    if (c.names.some((n) => has(second.reply, n))) return reject('second reply mentions a name');
    const rewritten = c.names.find((n) => n !== pick), summary = summaryOf(first.parts);
    const edited = first.parts.map((p) => (!p.thought && p.text ? { ...p, text: p.text.replace(pick, rewritten) } : { ...p }));
    const named = c.names.filter((n) => has(summary, n));
    return { c, pick, rewritten, edited, second: second.parts, summaryNames: named.length === 1 && named[0] === pick ? 'only the name picked' : named.length === 2 ? 'both names' : named.length ? 'only the other name' : 'neither name' };
  }

  try {
    let usable = (await Promise.all(CHOICES.filter((c) => !c.spare).map(collect))).filter(Boolean);
    for (const c of CHOICES.filter((x) => x.spare)) if (usable.length < NEEDED) { const u = await collect(c); if (u) usable.push(u); }
    out.results.rejected = rejected;
    out.results.usableChoices = usable.length;
    if (usable.length < NEEDED) throw new Error(`only ${usable.length} usable choices; stopped before the label requests`);

    const jobs = [];
    for (let rep = 1; rep <= REPEATS; rep++) for (const u of usable) for (const notes of rep % 2 ? [true, false] : [false, true]) jobs.push({ u, rep, notes });
    const answers = await Promise.all(jobs.map(async ({ u, rep, notes }) => {
      const { c } = u, strip = !notes;
      const base = { id: c.id, rep, notes };
      try {
        const r = await call(`${c.id} label ${notes ? 'signatures' : 'no signatures'} ${rep}`, [user(ask.choice(c)), modelTurn(u.edited, { strip }), user(ask.unrelated(c)), modelTurn(u.second, { strip }), user(ask.label(c))], CONFIG);
        return { ...base, n: r.n, httpStatus: r.status, promptTokens: r.usage.promptTokenCount ?? null, reply: r.reply, score: r.status === 200 ? score(r.reply, u.pick, u.rewritten) : 'unusable', mentionsChange: CHANGE_WORDS.test(r.reply) };
      } catch (e) { return { ...base, reply: null, score: 'unusable', notSent: redact(String(e.message ?? e)) }; }
    }));
    const tally = (list) => ({ original: 0, rewritten: 0, unusable: 0, ...Object.fromEntries(['original', 'rewritten', 'unusable'].map((k) => [k, list.filter((a) => a.score === k).length])) });
    out.results.perChoice = usable.map((u) => ({
      id: u.c.id, object: u.c.object, listed: u.c.names, original: u.pick, rewritten: u.rewritten, originalListed: u.pick === u.c.names[0] ? 'first' : 'second', summaryNames: u.summaryNames,
      withNotes: tally(answers.filter((a) => a.id === u.c.id && a.notes)), without: tally(answers.filter((a) => a.id === u.c.id && !a.notes)),
    }));
    out.results.totals = { withNotes: tally(answers.filter((a) => a.notes)), without: tally(answers.filter((a) => !a.notes)) };
    out.results.notSent = answers.filter((a) => a.notSent).length;
    out.results.outcome = out.results.notSent ? 'unclear' : outcome(out.results.totals);
    out.results.repliesMentioningChange = answers.filter((a) => a.mentionsChange);
    out.results.summariesNamingOnlyThePick = usable.filter((u) => u.summaryNames === 'only the name picked').length;
    out.results.answers = answers;
  } catch (e) { out.results.rejected = rejected; out.stoppedEarly = redact(String(e.message ?? e)); }
  save(out);
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  const logPath = join(HERE, 'notes-access-log.json');
  if (existsSync(logPath)) { console.error('notes-access-log.json exists: the 85-call allowance belongs to that run. Not running again.'); process.exit(1); }
  const env = join(HERE, '../../../../.env.local');
  if (existsSync(env)) process.loadEnvFile(env);
  const key = process.env.GEMINI_API_KEY;
  if (!key) { console.error('GEMINI_API_KEY not set (expected in the repo-root .env.local)'); process.exit(1); }
  const out = await runNotes({ key, save: (o) => writeFileSync(logPath, JSON.stringify(o, null, 2) + '\n') });
  const { answers, ...rest } = out.results;
  console.log(`${out.requestsSent} of ${CAP} requests sent.`, out.stoppedEarly ?? '', JSON.stringify(rest, null, 1));
}
