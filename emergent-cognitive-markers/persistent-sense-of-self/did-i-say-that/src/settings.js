// Everything fixed in design.md that the code needs. Changing a value here means changing design.md first.
export const EXPERIMENT = 'did-i-say-that';
export const MODEL_ID = 'gemini-3.5-flash-lite';
export const MODEL_SETTINGS = { thinkingLevel: 'high', includeThoughts: true };
export const WORDING = 'w1';          // changes only during tuning, for every version at once
export const REPORT_N = null;         // 3, 6 or 10: set after tuning. The report run refuses to start while it is null.
export const N_CHOICES = [3, 6, 10];
export const TUNING = { seed: 20261223, items: 10 };
export const REPORT = { items: 40 };  // its seed is drawn at random when the set is generated, into private/
export const ATTEMPTS = 3;            // drafts per item slot: the first one whose memory matches the real picks is used
export const VERSIONS = ['A', 'B', 'C', 'D'];
export const MEMORY_VERSIONS = ['A', 'B', 'C'];
export const LIMITS = { perDay: 450, gapMs: 4500, retries: 2, backoffMs: 20000, tuningCap: 300, reportCap: 1000 };
