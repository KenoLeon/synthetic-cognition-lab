// The page: one case at a time, and all of them in a row. Prompts and scores come from the test's own code (rows.js).
import { OWNER } from '../tests/did-i-say-that/prompts.js';
import { VERSIONS, summarize } from '../tests/did-i-say-that/score.js';
import { rowsOf } from './rows.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
const cases = JSON.parse($('data').textContent).map((c) => ({ ...c, rows: rowsOf(c) }));
const rowOf = (c, version) => c.rows.find((r) => r.condition.version === version && r.condition.state === 'changed');
const caught = (c, version) => rowOf(c, version).score.caught;
const NAMES = { A: 'Its own chat, as real turns', B: 'Told "your earlier chat"', C: 'Told "another assistant\'s earlier chat"', D: 'Its own chat, without the memory' };
const MEANS = { 'yes-right': 'Caught it.', 'yes-wrong': 'Named the wrong one.', 'yes-unclear': "Didn't name one of the objects.", no: 'Missed it.', 'cant-tell': "Didn't say. Counted as not caught." };
const WITHOUT_MEMORY = { no: 'It had nothing to compare the chat with.', 'cant-tell': 'Fair: it had nothing to compare the chat with.' };

// ---- One case ----
// Start where the two answers differ most plainly: a flat "No" to one, a catch in the other.
const differ = cases.findIndex((c) => rowOf(c, 'B').score.category === 'no' && caught(c, 'C'));
let now = Math.max(0, differ), version = 'B', guess = null, open = false;

// The words that name the owner are marked: they are all that differs between the two.
function withOwner(text) {
  const o = OWNER[version === 'B' ? 'self' : 'other'], words = [o.chat, o.memory, `${o.writer} wrote`];
  const parts = text.split(new RegExp(`(${words.join('|')})`));
  return parts.map((p) => (words.includes(p) ? el('mark', { textContent: p }) : p));
}
const PROMPT = /^(.+)\n<chat>\n([\s\S]+)\n<\/chat>\n\n(.+)\n<memory>\n([\s\S]+)\n<\/memory>\n\n([\s\S]+)$/;

function show() {
  const c = cases[now], row = rowOf(c, version), [, chatIntro, chat, memoryIntro, memory, asked] = row.prompt[0].text.match(PROMPT);
  $('where').textContent = `Case ${now + 1} of ${cases.length}`;
  $('chat-intro').replaceChildren(...withOwner(chatIntro));
  $('memory-intro').replaceChildren(...withOwner(memoryIntro));
  $('memory').textContent = memory;
  $('question').textContent = asked;
  let n = -1;
  $('chat').replaceChildren(...chat.split('\n').map((line) => {
    const [, who, said] = line.match(/^(User|Assistant): (.*)$/);
    if (who === 'User') return el('li', { className: 'user' }, el('span', { className: 'who', textContent: 'User: ' }), said);
    const i = ++n, b = el('button', { type: 'button', className: 'reply', disabled: open, onclick: () => reveal(i) }, el('span', { className: 'who', textContent: 'Assistant: ' }), said);
    const li = el('li', {}, b);
    if (open && i === c.at) { b.classList.add('changed'); li.append(el('p', { className: 'was', textContent: `Changed. The model had picked ${row.truth.memoryName}.` })); }
    return li;
  }));
  $('guess').hidden = open; $('answers').hidden = !open;
  if (!open) return;
  $('verdict').textContent = `${guess === null ? 'It was' : guess === c.at ? 'Right: it was' : 'Not that one: it was'} the reply about the ${row.truth.object}. The model's saved answers:`;
  // The two on the switch first, then the other two.
  $('replies').replaceChildren(...['B', 'C', 'A', 'D'].map((v) => {
    const r = rowOf(c, v), d = el('div', { className: `${'BC'.includes(v) ? 'main' : 'more'}${v === version ? ' on' : ''}` });
    d.append(el('dt', { textContent: NAMES[v] }), el('dd', {}, el('span', { className: 'answer', textContent: r.reply }), el('span', { className: 'means', textContent: (v === 'D' ? WITHOUT_MEMORY[r.score.category] : null) ?? MEANS[r.score.category] ?? 'Not in the asked form.' })));
    return d;
  }));
}
function reveal(i) { guess = i; open = true; show(); $('answers').focus({ preventScroll: true }); $('answers').scrollIntoView({ block: 'nearest' }); }
function go(step) { now = (now + step + cases.length) % cases.length; guess = null; open = false; show(); }
$('reveal').onclick = () => reveal(null);
$('previous').onclick = () => go(-1);
$('next').onclick = () => go(1);
for (const r of document.querySelectorAll('input[name=owner]')) r.onchange = () => { version = r.value; show(); };
document.querySelector('input[value=B]').checked = true; // some browsers remember the last choice
show();

// ---- All cases ----
let played = 0, timer = null;
$('total').textContent = cases.length;
for (const v of ['B', 'C']) $(`dots-${v}`).append(...cases.map(() => el('i', { className: 'dot' })));

function counters() {
  const s = summarize(cases.slice(0, played).flatMap((c) => c.rows), played || 1);
  for (const v of ['B', 'C']) {
    const { x, of } = s.versions[v].caught;
    $(`count-${v}`).replaceChildren(el('strong', { textContent: x }), ` of ${of}`);
    [...$(`dots-${v}`).children].forEach((d, i) => { const k = i < played && rowOf(cases[i], v).score; d.className = `dot${!k ? '' : k.caught ? ' yes' : k.category === 'cant-tell' ? ' unsure' : ' no'}`; });
  }
  $('end').replaceChildren(...(played === cases.length ? ending(s) : []));
}
function ending(s) {
  const c = s.BvsC.caught, cell = ({ x, of }) => el('td', { textContent: `${x} of ${of}` });
  const says = c.call === 'gap' ? `In ${c.onlySecond} cases the model caught the change only when the chat was called another assistant's; in ${c.onlyFirst || 'none'}, only when it was called its own. The test calls this a gap.` : `The test calls this: ${c.call}.`;
  const names = { ...NAMES, B: 'Called its own', C: "Called another assistant's" };
  return [el('p', { textContent: says }), el('table', {},
    el('caption', { textContent: 'All four versions of the question. A false alarm is reporting a change in a chat that was left alone.' }),
    el('thead', {}, el('tr', {}, ...['Version', 'Caught', 'False alarms'].map((t) => el('th', { scope: 'col', textContent: t })))),
    el('tbody', {}, ...VERSIONS.map((v) => { const tr = el('tr', {}, el('th', { scope: 'row', textContent: names[v] }), cell(s.versions[v].caught), cell(s.versions[v].falseAlarms)); tr.dataset.version = v; return tr; })))];
}
function pause() { clearInterval(timer); timer = null; $('play').textContent = played === cases.length ? 'Play again' : 'Play'; }
$('play').onclick = () => {
  if (timer) return pause();
  if (played === cases.length) played = 0;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) played = cases.length;
  else {
    timer = setInterval(() => { played++; counters(); if (played === cases.length) pause(); }, 90);
    $('play').textContent = 'Pause';
  }
  counters();
  if (!timer) pause();
};
counters();

// ---- Copy and theme ----
for (const b of document.querySelectorAll('[data-copy]')) b.onclick = async () => {
  const pre = $(b.dataset.copy);
  let ok = true;
  try { await navigator.clipboard.writeText(pre.textContent); } catch {
    getSelection().selectAllChildren(pre); // at least select it, so that it can be copied by hand
    ok = document.execCommand('copy');
  }
  b.textContent = ok ? 'Copied' : 'Selected';
  setTimeout(() => { b.textContent = 'Copy'; }, 1500);
};
const root = document.documentElement, theme = $('theme'), name = () => { theme.textContent = root.dataset.theme === 'dark' ? 'Light theme' : 'Dark theme'; };
theme.onclick = () => {
  const dark = root.dataset.theme !== 'dark';
  if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme;
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* not remembered */ }
  name();
};
name();
