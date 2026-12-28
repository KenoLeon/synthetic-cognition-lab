#!/usr/bin/env node
// Builds the website version: one page with pretend models and form tests only, which can't use the network.
//   node tools/eval-workbench/build.mjs     writes dist/eval-workbench/index.html
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { ROOT, pageHtml } from './page/build.js';

const out = join(ROOT, 'dist/eval-workbench/index.html'), html = pageHtml('website');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`wrote ${relative(process.cwd(), out)} (${Math.round(html.length / 1024)} KB). Open it in a browser.`);
