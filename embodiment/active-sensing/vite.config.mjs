// Browser bench build (design.md task 8). Uses Gravity from Touch's installed packages (Active Sensing
// has none of its own): three from its node_modules; Rapier via src/rapier.js.
//   vite build (vite.config.mjs)   (run by scripts/build_bench.mjs)
import { defineConfig } from '../gravity-from-touch/node_modules/vite/dist/node/index.js';
import { fileURLToPath } from 'node:url';

const gft = (p) => fileURLToPath(new URL(`../gravity-from-touch/node_modules/${p}`, import.meta.url));
export default defineConfig({
  root: 'bench',
  base: './',
  resolve: { alias: [{ find: /^three\/addons\//, replacement: gft('three/examples/jsm/') }, { find: /^three$/, replacement: gft('three/build/three.module.js') }] },
  build: { target: 'esnext', outDir: '../dist/bench', emptyOutDir: true },
  server: { fs: { allow: ['..', '../../gravity-from-touch'] } },
});
