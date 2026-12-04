// Browser workbench build (design.md task 8). Uses Gravity from Touch's installed packages (Active
// Sensing has none of its own): three from its node_modules; Rapier via src/rapier.js.
//   vite build (vite.config.mjs)   (run by scripts/build_bench.mjs)
// Styles: the workbench imports Gravity from Touch's workbench stylesheet, which lives inline in that
// experiment's index.html. The plugin below serves that <style> block as the module
// 'virtual:gft-workbench.css', read from the file at build time: one stylesheet for both workbenches,
// Gravity from Touch's files untouched. bench/bench.css holds only the Active Sensing additions.
import { defineConfig } from '../gravity-from-touch/node_modules/vite/dist/node/index.js';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const gft = (p) => fileURLToPath(new URL(`../gravity-from-touch/node_modules/${p}`, import.meta.url));
const GFT_INDEX = fileURLToPath(new URL('../gravity-from-touch/index.html', import.meta.url));
const GFT_CSS_ID = 'virtual:gft-workbench.css';
const gftStyle = {
  name: 'gft-workbench-style',
  resolveId(id) { return id === GFT_CSS_ID ? `\0${GFT_CSS_ID}` : null; },
  load(id) {
    if (id !== `\0${GFT_CSS_ID}`) return null;
    this.addWatchFile(GFT_INDEX);
    const m = /<style>([\s\S]*?)<\/style>/.exec(readFileSync(GFT_INDEX, 'utf8'));
    if (!m) throw new Error('no <style> block in gravity-from-touch/index.html');
    return m[1];
  },
};

export default defineConfig({
  root: 'bench',
  base: './',
  plugins: [gftStyle],
  resolve: { alias: [{ find: /^three\/addons\//, replacement: gft('three/examples/jsm/') }, { find: /^three$/, replacement: gft('three/build/three.module.js') }] },
  build: { target: 'esnext', outDir: '../dist/bench', emptyOutDir: true },
  server: { fs: { allow: ['..', '../../gravity-from-touch'] } },
});
