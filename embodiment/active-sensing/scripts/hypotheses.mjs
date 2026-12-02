// Compute the amended hypotheses for a scored run (needs scores.json; matched-random.json if present).
//   node scripts/hypotheses.mjs eval/dev-run-2
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { hypotheses, hypothesesMarkdown } from '../src/hypotheses.js';

const dir = process.argv[2];
const rows = JSON.parse(readFileSync(`${dir}/scores.json`, 'utf8'));
const matched = existsSync(`${dir}/matched-random.json`) ? JSON.parse(readFileSync(`${dir}/matched-random.json`, 'utf8')).episodes : [];
const h = hypotheses(rows, matched);
const md = `# Hypotheses — ${dir}\n\nComputed by \`scripts/hypotheses.mjs\`.${existsSync(`${dir}/matched-random.json`) ? '' : ' No matched-random.json: H1a(ii) can only be "not testable" or "incomplete".'}\n\n${hypothesesMarkdown(h)}`;
writeFileSync(`${dir}/hypotheses.json`, JSON.stringify(h, null, 1));
writeFileSync(`${dir}/hypotheses.md`, md);
console.log(md);
