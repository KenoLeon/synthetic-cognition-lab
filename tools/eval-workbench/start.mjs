#!/usr/bin/env node
// Starts the Eval Workbench on this computer:   node tools/eval-workbench/start.mjs
import { FOLDERS } from './lib/connect.js';
import { startServer } from './lib/server.js';
import { pageHtml } from './page/build.js';

const port = Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 8377);
const { address } = await startServer({ ...FOLDERS, env: process.env, html: pageHtml('local'), port });
console.log(`The Eval Workbench is running at ${address}\nOpen that address in a browser on this computer. Press Ctrl+C here to stop it; a run that is going on can be continued later.`);
