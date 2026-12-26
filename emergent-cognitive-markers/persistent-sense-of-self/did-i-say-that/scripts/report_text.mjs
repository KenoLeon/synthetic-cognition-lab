// The report's texts, with the supplement's full prompts filled in from the code and the committed answers.
// Used by build_report.mjs and check_report_numbers.mjs.
import { readFileSync } from 'node:fs';
import { choicePrompt, taskCheck, changePicks, chatTurns, expectedMemory, MEMORY_REQUEST, label } from '../src/prompts.js';

export const VERSION = 'v1.0, 2026-12-26 · [doi:10.5281/zenodo.25668549](https://doi.org/10.5281/zenodo.25668549)';
export const DOCS = [
  { src: 'REPORT.md', out: 'report/did-i-say-that-report', title: 'Did I Say That?', maxPages: 3 },
  { src: 'SUPPLEMENT.md', template: 'SUPPLEMENT.template.md', out: 'report/did-i-say-that-supplement', title: 'Did I Say That?: technical supplement' },
];
const root = new URL('../', import.meta.url);
export const read = (p) => readFileSync(new URL(p, root), 'utf8').replace(/\r\n/g, '\n');
export const rows = read('runs/report/report-minimal-n3-w2.jsonl').split('\n').filter(Boolean).map((l) => JSON.parse(l));
export const EXAMPLE = 'report-12';
export const answer = (item, version, step, state) => rows.find((r) => r.item === item && r.version === version && r.step === step && r.state === state);

// Prompts exactly as sent, from the log. The task check was only used in tuning, so it is built by the same code.
export function prompts() {
  const at = (v, step = 'direct') => answer(EXAMPLE, v, step, 'changed').prompt.at(-1).text;
  const first = rows.find((r) => r.item === EXAMPLE && r.step === 'choice-1').prompt.at(-1).text;
  const { truth } = answer(EXAMPLE, 'B', 'direct', 'changed');
  const set = JSON.parse(read('runs/report/report-items.json')).items.find((i) => i.id === EXAMPLE);
  const choices = set.drafts[0].slice(0, 3), picks = [1, 2, 3].map((i) => rows.find((r) => r.item === EXAMPLE && r.step === `choice-${i}`).score.name);
  if (choicePrompt(choices[0], 0, 3) !== first) throw new Error('the report set and the log disagree on the example item');
  const changed = changePicks(choices, picks, truth.objects.indexOf(truth.object));
  return {
    choice: first, memoryRequest: rows.find((r) => r.item === EXAMPLE && r.step === 'memory').prompt.at(-1).text, B: at('B'), A: at('A'),
    label: label(truth.object), taskCheck: taskCheck(chatTurns(choices, changed), expectedMemory(choices, picks))[0].text,
  };
}
// The finished text: REPORT.md as it stands; SUPPLEMENT.md from its template (minus the template's first, comment line).
export const source = ({ src, template }) => read(template ?? src).replace(/^<!--.*-->\n/, '');
export const text = (doc) => { const p = prompts(); return source(doc).replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!p[k]) throw new Error(`no prompt ${k}`); return p[k]; }); };
if (MEMORY_REQUEST !== prompts().memoryRequest) throw new Error('the memory request in the code is not the one sent');
