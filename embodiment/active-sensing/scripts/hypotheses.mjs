// Compute the amended hypotheses for a scored run (needs scores<tag>.json; matched-random.json if present).
//   node scripts/hypotheses.mjs eval/dev-run-2 [--tag=-starts20000]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { hypotheses, hypothesesMarkdown } from '../src/hypotheses.js';

const dir = process.argv[2];
const tagArg = process.argv.find((x) => x.startsWith('--tag=')), tag = tagArg ? tagArg.slice(6) : '';
const rows = JSON.parse(readFileSync(`${dir}/scores${tag}.json`, 'utf8'));
const matched = existsSync(`${dir}/matched-random.json`) ? JSON.parse(readFileSync(`${dir}/matched-random.json`, 'utf8')).episodes : [];
const h = hypotheses(rows, matched);
const md = `# Hypotheses — ${dir}${tag ? ` (${tag.replace(/^-/, '')})` : ''}\n\nComputed by \`scripts/hypotheses.mjs\` from scores${tag}.json.${existsSync(`${dir}/matched-random.json`) ? ' Matched random rates from matched-random.json (evidence search at its own starts).' : ' No matched-random.json: H1a(ii) can only be "not testable" or "incomplete".'}\n\n${hypothesesMarkdown(h)}`;
writeFileSync(`${dir}/hypotheses${tag}.json`, JSON.stringify(h, null, 1));
writeFileSync(`${dir}/hypotheses${tag}.md`, md);
console.log(md);
