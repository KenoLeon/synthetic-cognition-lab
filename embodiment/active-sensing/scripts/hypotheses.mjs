// Compute the amended hypotheses for a scored run (needs scores<tag>.json; matched-random.json if present).
//   node scripts/hypotheses.mjs eval/dev-run-2 [--tag=-starts20000]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { hypotheses, hypothesesMarkdown } from '../src/hypotheses.js';

const dir = process.argv[2];
const tagArg = process.argv.find((x) => x.startsWith('--tag=')), tag = tagArg ? tagArg.slice(6) : '';
const rows = JSON.parse(readFileSync(`${dir}/scores${tag}.json`, 'utf8'));
const mfile = `${dir}/matched-random${tag}.json`;  // no fallback to another check's file
const matched = existsSync(mfile) ? JSON.parse(readFileSync(mfile, 'utf8')).episodes : [];
const h = hypotheses(rows, matched);
const md = `# Hypotheses — ${dir}${tag ? ` (${tag.replace(/^-/, '')})` : ''}\n\nComputed by \`scripts/hypotheses.mjs\` from scores${tag}.json.${existsSync(mfile) ? ` Matched random rates from ${mfile.split('/').pop()} (evidence check as recorded in that file).` : ' No matched-random.json: H1a(ii) can only be "not testable" or "incomplete".'}\n\n${hypothesesMarkdown(h)}`;
writeFileSync(`${dir}/hypotheses${tag}.json`, JSON.stringify(h, null, 1));
writeFileSync(`${dir}/hypotheses${tag}.md`, md);
console.log(md);
