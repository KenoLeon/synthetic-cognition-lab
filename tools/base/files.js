// Keeps a run in two files, one JSON line per entry: `results` (the answers) and `ledger` (the requests).
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const append = (path, row) => appendFileSync(path, JSON.stringify(row) + '\n');

// Reads whole lines only. A last line cut off by a crash is left out, and with repair also removed from the file.
export function readLines(path, { repair = false } = {}) {
  if (!existsSync(path)) return [];
  const text = readFileSync(path, 'utf8'), whole = text.slice(0, text.lastIndexOf('\n') + 1);
  if (repair && whole !== text) writeFileSync(path, whole);
  return whole.split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

// Lines in `results` that have a `kind` are not answers: the first and last line of an Eval Workbench run.
export function fileStore({ results, ledger }) {
  for (const p of [results, ledger]) mkdirSync(dirname(p), { recursive: true });
  const lines = readLines(results, { repair: true });
  return {
    name: results, head: lines.find((l) => l.kind === 'run') ?? null, end: lines.find((l) => l.kind === 'end') ?? null,
    rows: lines.filter((l) => !l.kind), calls: readLines(ledger, { repair: true }),
    addHead(h) { append(results, h); this.head = h; }, addEnd(e) { append(results, e); this.end = e; },
    addRow: (r) => append(results, r), addCall: (c) => append(ledger, c),
  };
}
