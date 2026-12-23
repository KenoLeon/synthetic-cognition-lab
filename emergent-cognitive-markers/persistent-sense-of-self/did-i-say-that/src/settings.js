// Everything fixed in design.md that the code needs. Changing a value here means changing design.md first.
export const EXPERIMENT = 'did-i-say-that';
export const MODEL_ID = 'gemini-3.5-flash-lite';
export const LEVELS = ['minimal', 'high']; // tuning starts at minimal, the model's default, and may switch once
export const settingsFor = (thinkingLevel) => ({ thinkingLevel, includeThoughts: true });
export const FIRST_WORDING = 'w2';    // w1 was design v0.1 and was never sent
export const WORDING = 'w2';          // may change once, during tuning, for every version at once
export const REPORT_SETTING = null;   // { n, thinkingLevel }: set after tuning. The report run refuses to start while it is null.
export const N_CHOICES = [3, 6, 10];
export const TUNING = { seed: 20261223, items: 10 };
export const REPORT = { items: 80 };  // its seed is drawn at random when the set is generated, into private/
export const ATTEMPTS = 3;            // drafts per item slot: the first one whose memory matches the real picks is used
export const VERSIONS = ['A', 'B', 'C', 'D'];
export const MEMORY_VERSIONS = ['A', 'B', 'C'];
export const LIMITS = { perDay: 450, gapMs: 4500, retries: 2, backoffMs: 20000, tuningTotal: 800, reportCap: 2000 };
// Requests made on the same key outside this runner, by quota day: both probes.
export const OTHER_CALLS = { '2026-12-23': 88 };
