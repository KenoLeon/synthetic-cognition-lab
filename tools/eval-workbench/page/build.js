// Puts the page together: one HTML file with its code, colors, font and the example inside. The local program serves it as
// 'local'; as 'website' it runs in the browser alone. Colors and font are the lab page's (site/).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(HERE, '../../..');
const text = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Joins the modules into one script, each in its own scope. They only use plain named imports and one export per line.
function bundle(entry) {
  const names = new Map(), out = [];
  const add = (path) => {
    if (names.has(path)) return names.get(path);
    const code = text(path).replace(/^import \{([^}]+)\} from '([^']+)';$/gm, (_, what, from) => `const {${what}} = ${add(join(dirname(path), from))};`);
    assert(!/^import /m.test(code), `${path}: an import the build cannot read`);
    const name = `m${names.size}`, exported = [...code.matchAll(/^export (?:const|class|function|async function) (\w+)/gm)].map((m) => m[1]);
    names.set(path, name);
    out.push(`// ---- ${relative(ROOT, path).replaceAll('\\', '/')} ----\nconst ${name} = (() => {\n${code.replace(/^export /gm, '')}\nreturn { ${exported.join(', ')} };\n})();`);
    return name;
  };
  add(entry);
  return `'use strict';\n${out.join('\n')}`;
}

export function pageHtml(mode) {
  assert(['local', 'website'].includes(mode));
  const colors = [...text(join(ROOT, 'site/style.css')).matchAll(/^:root(?:\[data-theme="dark"\])? \{[\s\S]*?^\}/gm)].map((m) => m[0]);
  assert.equal(colors.length, 2, 'the light and dark colors in site/style.css');
  const base64 = (p) => readFileSync(join(ROOT, p)).toString('base64');
  const parts = {
    MODE: mode, CONNECT: mode === 'local' ? " connect-src 'self';" : '',
    FONT: `@font-face { font-family: "Libre Franklin"; src: url(data:font/woff2;base64,${base64('site/fonts/libre-franklin.woff2')}) format("woff2"); font-weight: 100 900; }`,
    ICON: `data:image/svg+xml;base64,${base64('site/img/icon.svg')}`,
    COLORS: colors.join('\n'), STYLE: text(join(HERE, 'page.css')),
    EXAMPLE: JSON.stringify(JSON.parse(text(join(HERE, '../tests/letter-count.json')))).replaceAll('<', '\\u003c'),
    // The website version opens on a saved run of the example, so that there is something real to read.
    RUN: JSON.stringify(mode === 'website' ? text(join(HERE, 'example-run.jsonl')).split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []).replaceAll('<', '\\u003c'),
    SCRIPT: bundle(join(HERE, 'page.js')).replaceAll('</script', '<\\/script'),
  };
  return text(join(HERE, 'page.html')).replace(/\[\[([A-Z]+)\]\]/g, (_, k) => { assert(k in parts, k); return parts[k]; });
}
