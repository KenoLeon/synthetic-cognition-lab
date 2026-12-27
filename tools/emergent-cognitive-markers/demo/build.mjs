// Builds the demo: one page that holds everything it needs, and opens from a file or a website.
//   node tools/emergent-cognitive-markers/demo/build.mjs     writes dist/tools/emergent-cognitive-markers/index.html
// It holds the published run's saved answers and the test's own prompts and scoring code. It stops if any prompt or
// score the page would show differs from the published one. Colors and font are taken from the lab page (site/).
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readLines } from '../../base/runner.js';
import { rowsOf } from './rows.js';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '../../..');
const RUN = join(ROOT, 'emergent-cognitive-markers/persistent-sense-of-self/did-i-say-that/runs/report/report-minimal-n3-w2.jsonl');
export const OUT = join(ROOT, 'dist/tools/emergent-cognitive-markers/index.html');
const text = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

export const published = () => readLines(RUN);

// Only what the page needs: the choices, the picks, which reply was changed, and the eight answers.
export function casesOf(saved) {
  const cases = [...new Set(saved.map((r) => r.item))].map((id) => {
    const direct = saved.filter((r) => r.item === id && r.step === 'direct'), { draft, truth } = direct[0];
    const picked = saved.filter((r) => r.item === id && r.draft === draft && r.step.startsWith('choice')).sort((a, b) => a.step.localeCompare(b.step));
    const replies = {};
    for (const r of direct) (replies[r.version] ??= {})[r.state] = r.reply;
    return { id, choices: picked.map((r, i) => ({ object: truth.objects[i], names: r.truth.names })), picks: picked.map((r) => r.score.name), at: truth.position - 1, replies };
  });
  for (const row of cases.flatMap(rowsOf)) {
    const was = saved.find((r) => r.item === row.item && r.step === 'direct' && r.version === row.condition.version && r.state === row.condition.state);
    assert.deepEqual([row.prompt, row.reply, row.truth, row.score], [was.prompt, was.reply, was.truth, was.score], `${row.item} differs from the published run`);
  }
  return cases;
}

// Joins the modules the page uses into one script, each in its own scope. They only use plain named imports and exports.
function bundle(entry) {
  const names = new Map(), out = [];
  const add = (path) => {
    if (names.has(path)) return names.get(path);
    const code = text(path).replace(/^import \{([^}]+)\} from '([^']+)';$/gm, (_, what, from) => `const {${what}} = ${add(join(dirname(path), from))};`);
    const name = `m${names.size}`, exported = [...code.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
    for (const m of code.matchAll(/^export const (.+)$/gm)) for (const x of m[1].matchAll(/, ([A-Z_]+) = /g)) exported.push(x[1]);
    assert(!/^import /m.test(code), `${path}: an import the build cannot read`);
    names.set(path, name);
    out.push(`// ---- ${relative(ROOT, path).replaceAll('\\', '/')} ----\nconst ${name} = (() => {\n${code.replace(/^export /gm, '')}\nreturn { ${[...new Set(exported)].join(', ')} };\n})();`);
    return name;
  };
  add(entry);
  return `'use strict';\n${out.join('\n')}`;
}

export function pageHtml(cases) {
  const colors = [...text(join(ROOT, 'site/style.css')).matchAll(/^:root(?:\[data-theme="dark"\])? \{[\s\S]*?^\}/gm)].map((m) => m[0]);
  assert.equal(colors.length, 2, 'the light and dark colors in site/style.css');
  const base64 = (p) => readFileSync(join(ROOT, p)).toString('base64');
  const parts = {
    FONT: `@font-face { font-family: "Libre Franklin"; src: url(data:font/woff2;base64,${base64('site/fonts/libre-franklin.woff2')}) format("woff2"); font-weight: 100 900; }`,
    ICON: `data:image/svg+xml;base64,${base64('site/img/icon.svg')}`,
    COLORS: colors.join('\n'), STYLE: text(join(HERE, 'page.css')),
    DATA: JSON.stringify(cases).replaceAll('<', '\\u003c'), SCRIPT: bundle(join(HERE, 'page.js')).replaceAll('</script', '<\\/script'),
  };
  return text(join(HERE, 'page.html')).replace(/\{\{([A-Z]+)\}\}/g, (_, k) => { assert(k in parts, k); return parts[k]; });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = pageHtml(casesOf(published()));
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, html);
  console.log(`wrote ${relative(process.cwd(), OUT)} (${Math.round(html.length / 1024)} KB). Open it in a browser.`);
}
