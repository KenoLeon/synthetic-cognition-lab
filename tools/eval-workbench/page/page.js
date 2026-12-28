// The page: set up a test, run it, and read every conversation with its score. What it can do is the same in both versions;
// `actions` is either the program on this computer or, on a website, the browser itself.
import { blanksIn, checkForm, emptyForm, readForm } from '../lib/form.js';
import { pretendLabel, pretendNames } from '../lib/pretend.js';
import { readRun } from '../lib/run-test.js';
import { OUTCOMES, RULES } from '../lib/score.js';
import { NOTHING, compare, compareText, countsOf } from '../lib/summary.js';
import { SAVED, websiteActions } from './website.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
const options = (select, list, value) => { select.replaceChildren(...list.map(([v, t]) => el('option', { value: v, textContent: t }))); if (value !== undefined && list.some(([v]) => v === value)) select.value = value; };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const local = document.documentElement.dataset.mode === 'local', example = JSON.parse($('example').textContent);

async function call(name, body) {
  let res;
  try { res = await fetch(`/api/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw new Error('The program on your computer does not answer. Is it still running?'); }
  const got = await res.json();
  if (!res.ok) throw new Error(got.error);
  return got;
}
const actions = local ? Object.fromEntries(['list', 'save', 'open', 'start', 'stop', 'progress'].map((n) => [n, (body = {}) => call(n, body)])) : websiteActions(example, JSON.parse($('example-run').textContent));
const fail = (e) => { $('error').textContent = e ? e.message : ''; $('error').hidden = !e; };
const guarded = (fn) => async (...a) => { fail(null); try { await fn(...a); } catch (e) { fail(e); } };

function download(name, text) {
  const a = el('a', { href: URL.createObjectURL(new Blob([text])), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---- Lists of tests and runs ----
let tests = [];
async function refresh() {
  const got = await actions.list();
  tests = got.tests;
  options($('run-pick'), [['', got.runs.length ? 'Pick one' : 'None yet'], ...got.runs.map((r) => [r.file, `${r.title}, ${r.model}, ${r.started.slice(0, 16).replace('T', ' ')} UTC${r.finished ? '' : ' (not finished)'}`])], view?.file ?? '');
  options($('test-pick'), [...(edited.name === null ? [['', 'New test, not saved']] : []), ...tests.map((t) => [t.name, t.form || t.problem ? t.title : `${t.title} (code)`])], edited.name ?? '');
  const key = $('key').value; options($('key'), [['', 'None'], ...got.keys.map((k) => [k, k])], key);
  return got;
}

// ---- Reading a run ----
let view = null; // { file, head, rows, end, running, message, notes }
let at = null; // the row that is open
const nameOf = (r) => JSON.stringify([r.item, r.step, r.condition]);
const labelOf = (v) => { const l = view.head.test.versions.find((x) => x.name === v)?.label; return l ? `${v}: ${l}` : v; };
const placeOf = (r) => [r.condition.version, r.condition.part, view.head.repeats > 1 ? `time ${r.condition.repeat}` : null, r.score?.outcome ? null : r.step].filter(Boolean).join(', ');
const scored = (r) => !!r.score?.outcome;

function chosen() {
  const s = $('by-score').value, v = $('by-version').value, c = $('by-case').value;
  return view.rows.filter((r) => (s === 'none' ? !scored(r) : s ? r.score?.outcome === s : scored(r)) && (!v || r.condition.version === v) && (!c || r.item === c));
}
function showFilters() {
  const n = (o) => view.rows.filter((r) => r.score?.outcome === o).length, unscored = view.rows.filter((r) => !scored(r)).length;
  options($('by-score'), [['', 'All scored'], ...Object.entries(OUTCOMES).map(([o, t]) => [o, `${t} (${n(o)})`]), ...(unscored ? [['none', `Not scored (${unscored})`]] : [])], $('by-score').value);
  options($('by-version'), [['', 'All'], ...view.head.test.versions.map((v) => [v.name, labelOf(v.name)])], $('by-version').value);
  options($('by-case'), [['', 'All'], ...[...new Set(view.rows.map((r) => r.item))].map((c) => [c, c])], $('by-case').value);
}
const mark = (r) => el('span', { className: `mark ${r.score?.outcome ?? ''}`, textContent: scored(r) ? OUTCOMES[r.score.outcome] : 'Not scored' });
function showList() {
  const rows = chosen(), had = $('list').contains(document.activeElement);
  $('shown').textContent = `${plural(rows.length, 'reply', 'replies')} shown`;
  if (!rows.includes(at)) { at = rows[0] ?? null; showTalk(); }
  $('list').replaceChildren(...rows.map((r) => {
    const b = el('button', { type: 'button', tabIndex: r === at ? 0 : -1, onclick: () => pick(r) }, el('span', { className: 'where', textContent: r.item }), mark(r), el('span', { className: 'said', textContent: `${placeOf(r)} · ${r.reply.trim() || '(nothing)'}` }));
    if (r === at) b.setAttribute('aria-current', 'true');
    return el('li', {}, b);
  }));
  if (had) $('list').querySelector('[aria-current]')?.focus();
  const i = rows.indexOf(at); $('previous').disabled = i <= 0; $('next').disabled = i < 0 || i === rows.length - 1;
}
function pick(r, focus = false) {
  at = r; showList(); showTalk();
  const b = $('list').querySelector('[aria-current]'); b?.scrollIntoView({ block: 'nearest' });
  if (focus) { $('h-talk').focus({ preventScroll: true }); $('h-talk').scrollIntoView({ block: 'nearest' }); }
}
function step(by) { const rows = chosen(), r = rows[rows.indexOf(at) + by]; if (r) pick(r); }

const WHO = { system: 'System message', user: 'User', assistant: 'Model, earlier in this conversation' };
const turn = (kind, who, words, extra) => el('div', { className: `turn ${kind}` }, el('p', { className: 'who' }, el('span', { textContent: who }), ...(extra ? [extra] : [])), el('p', { className: 'words', textContent: words }));
const more = (title, text) => el('details', {}, el('summary', { textContent: title }), el('pre', { textContent: text }));
function showTalk() {
  if (!at) { $('h-talk').textContent = 'Conversation'; $('talk').replaceChildren(el('p', { className: 'quiet', textContent: view.running ? 'Waiting for the first reply.' : 'No reply here. Try another filter.' })); return; }
  const r = at, { outcome, kind, ...rest } = r.score ?? {}, form = view.head.test.form, facts = [];
  $('h-talk').textContent = `${r.item}, ${placeOf(r)}`;
  if (outcome) facts.push(['Score', kind ? `${OUTCOMES[outcome]}: ${kind}` : OUTCOMES[outcome]]);
  if (form && outcome) facts.push(['Right answer', r.truth.cantBeAnswered ? `Can't be answered, so "${form.scoring.cantTell}" is right` : r.truth.answer]);
  $('talk').replaceChildren(
    ...r.prompt.map((t) => turn(t.role, WHO[t.role] ?? t.role, t.text)),
    turn('reply', "The model's reply", r.reply.trim() ? r.reply : '(nothing)', mark(r)),
    ...(facts.length ? [el('dl', { className: 'verdict' }, ...facts.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]))] : []),
    ...(r.thinking ? [more("The model's thinking, as the service gave it", r.thinking)] : []),
    ...(!form && (r.truth || Object.keys(rest).length) ? [more('What the test knows, and the rest of the score', JSON.stringify({ truth: r.truth, score: r.score }, null, 2))] : []),
    more('Details', [`Model: ${r.model}${r.served && r.served !== r.model ? `, answered by ${r.served}` : ''}`, `Asked: ${r.time}`, `Stopped because: ${r.finish ?? 'not given'}`, `Settings: ${JSON.stringify(r.settings)}`, ...(r.usage ? [`Usage: ${JSON.stringify(r.usage)}`] : [])].join('\n')),
  );
}

function showScores() {
  const { head, rows, end } = view, groups = countsOf(head, rows), tables = (head.test.parts ?? [null]).map((part) => {
    const g = groups.filter((x) => x.part === part), line = (title, of, cls = '') => el('tr', { className: cls }, el('th', { scope: 'row', textContent: title }), ...g.map((x) => { const v = of(x); return el('td', { textContent: v, className: v === NOTHING ? 'none' : '' }); }));
    const all = [
      line(OUTCOMES.right, (x) => (end && !x.tested ? NOTHING : `${x.counts.right} of ${x.usable}`), 'big'),
      ...Object.keys(OUTCOMES).slice(1).map((o) => line(OUTCOMES[o], (x) => { const kinds = o === 'not-in-form' ? Object.entries(x.kinds).map(([k, n]) => `${n} ${k}`).join(', ') : ''; return kinds ? `${x.counts[o]} (${kinds})` : x.counts[o]; })),
      ...(end && g.some((x) => x.missing) ? [line('Never asked', (x) => x.missing)] : []),
    ];
    return el('div', { className: 'scroll' }, el('table', {}, ...(part ? [el('caption', { textContent: part })] : []), el('thead', {}, el('tr', {}, el('td'), ...g.map((x) => el('th', { scope: 'col', textContent: labelOf(x.version) })))), el('tbody', {}, ...all)));
  });
  $('scores').replaceChildren(...tables, el('p', { className: 'quiet', textContent: `"Right" is out of the replies that could be used: right, wrong or can't tell.${end ? '' : ' Not finished: these are the counts so far.'}` }));
  $('compare').hidden = head.test.versions.length < 2;
  if (!$('compare').hidden) showComparison();
}
function showComparison() {
  const { head, rows, end } = view, a = $('first').value, b = $('second').value, say = (t) => el('p', { textContent: t });
  if (a === b) return $('comparison').replaceChildren(say('Pick two different versions.'));
  if (!end) return $('comparison').replaceChildren(say('The comparison appears when the run is finished.'));
  $('comparison').replaceChildren(...(head.test.parts ?? [null]).flatMap((part) => {
    const c = compare(head, rows, a, b, part), find = (item, v) => rows.find((r) => scored(r) && r.item === item && r.condition.version === v && r.condition.part === part);
    const cases = (only, v, other) => (only?.length ? [el('div', {}, el('p', { className: 'quiet', textContent: `Right only in ${v}. Open the reply in ${other}:` }), el('div', { className: 'jump' }, ...only.map((i) => el('button', { type: 'button', className: 'plain', textContent: i, onclick: () => { for (const f of ['by-score', 'by-version', 'by-case']) $(f).value = ''; pick(find(i, other), true); } }))))] : []);
    return [...(part ? [el('h3', { textContent: part })] : []), ...compareText(head, rows, a, b, part).map(say), ...cases(c.onlyFirst, a, b), ...cases(c.onlySecond, b, a)];
  }));
}

function showBar() {
  const { head, rows, end, running, message, notes, file } = view, asked = `${rows.length} of ${head.requests} replies`;
  $('run-bar').hidden = false; $('saved-note').hidden = file !== SAVED;
  $('run-title').textContent = `${head.test.title}, ${head.model.name}`;
  $('bar').max = head.requests; $('bar').value = end ? head.requests : rows.length;
  $('run-state').textContent = running ? `${asked}${notes?.length ? `. ${notes.at(-1)}` : ''}` : end ? `Finished: ${plural(rows.length, 'reply', 'replies')}` : `${asked}. ${message ? `Stopped: ${message}` : 'Not finished'}`;
  $('stop').hidden = !running;
  $('go-on').hidden = running || !!end || !file;
  $('download-run').hidden = running || (local && !!file);
}
function show(next) {
  const other = !view || view.id !== next.id;
  view = next;
  $('empty').hidden = true; $('columns').hidden = false;
  if (other) {
    at = null;
    for (const f of ['by-score', 'by-version', 'by-case']) $(f).replaceChildren();
    const names = view.head.test.versions.map((v) => [v.name, labelOf(v.name)]);
    options($('first'), names); options($('second'), names, names[1]?.[0]);
  }
  showBar(); showFilters(); showList(); showScores();
  if (!at) showTalk();
}

let watching = 0;
async function watch(file) {
  const me = ++watching;
  let rows = [];
  for (;;) {
    const p = await actions.progress({ file, from: rows.length });
    if (me !== watching) return;
    if (p.head) { rows = [...rows, ...p.rows]; show({ id: file, file, ...p, rows }); }
    if (!p.running) { if (!p.head) throw new Error(p.message ?? 'The run did not start.'); await refresh(); return; }
    await new Promise((r) => setTimeout(r, 300));
    if (me !== watching) return;
  }
}

// Asks for a run. A real one only starts after the number of requests has been confirmed.
async function start(ask) {
  let got = await actions.start({ ask });
  while (got.needsConfirm) {
    const { requests, cap, minutes, model, address } = got.needsConfirm;
    $('confirm-text').textContent = `This sends up to ${plural(requests, 'request')} to ${model}${address ? ` at ${new URL(address).host}` : ''}, and stops at ${cap} in all if some have to be repeated.${minutes ? ` It takes at least ${plural(Math.ceil(minutes), 'minute')}.` : ''}`;
    $('confirm').showModal(); $('no').focus();
    const yes = await new Promise((done) => { $('yes').onclick = () => done(true); $('no').onclick = () => done(false); $('confirm').onclose = () => done(false); });
    $('confirm').onclose = null; $('confirm').close();
    if (!yes) return false;
    got = await actions.start({ ask, confirm: requests });
  }
  $('setup').close();
  watch(got.file).catch(fail);
  return true;
}

$('run-pick').onchange = guarded(async () => { if ($('run-pick').value) await watch($('run-pick').value); });
$('stop').onclick = guarded(() => actions.stop());
$('go-on').onclick = guarded(() => start({ file: view.file, resume: true, wait: $('wait').value, cap: $('cap').value, perDay: $('per-day').value }));
$('download-run').onclick = () => download(view.file ?? 'run.jsonl', [view.head, ...view.rows, ...(view.end ? [view.end] : [])].map((x) => `${JSON.stringify(x)}\n`).join(''));
for (const f of ['by-score', 'by-version', 'by-case']) $(f).onchange = showList;
for (const f of ['first', 'second']) $(f).onchange = showComparison;
$('previous').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('list').onkeydown = (e) => { const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (by) { e.preventDefault(); step(by); $('list').querySelector('[aria-current]')?.focus(); } };

// ---- The form ----
let edited = { name: null, form: emptyForm(), code: null, dirty: false };
const change = () => { edited.dirty = true; $('saved').textContent = 'Not saved'; $('problems').textContent = ''; };
const field = (get, set, props = {}) => el('input', { type: 'text', value: get, autocomplete: 'off', oninput: (e) => { set(e.target.value); change(); }, ...props });

function showVersions() {
  const { versions } = edited.form;
  $('versions').replaceChildren(...versions.map((v, i) => {
    const area = (value, set, rows) => el('textarea', { value, rows, oninput: (e) => { set(e.target.value); change(); showCases(); } }), n = v.name || i + 1;
    const box = el('fieldset', { className: 'version' },
      el('label', {}, `Name of version ${i + 1} `, field(v.name, (x) => { v.name = x.trim(); })),
      el('label', {}, 'System message, if any ', area(v.system, (x) => { v.system = x; }, 2)),
      ...v.turns.map((t, k) => el('label', {}, k ? `Then, after its reply ` : 'First message ', area(t, (x) => { v.turns[k] = x; }, 5))),
      el('div', { className: 'row' },
        el('button', { type: 'button', className: 'plain', textContent: 'Add a message', onclick: () => { v.turns.push(''); change(); showVersions(); const all = $('versions').children[i].querySelectorAll('textarea'); all[all.length - 1].focus(); } }),
        ...(v.turns.length > 1 ? [el('button', { type: 'button', className: 'plain', textContent: 'Remove the last message', onclick: () => { v.turns.pop(); change(); showVersions(); showCases(); $('versions').children[i].querySelector('button').focus(); } })] : []),
        ...(versions.length > 1 ? [el('button', { type: 'button', className: 'plain', textContent: 'Remove this version', onclick: () => { versions.splice(i, 1); change(); showVersions(); showCases(); $('add-version').focus(); } })] : [])));
    box.setAttribute('aria-label', `Version ${n}`);
    return box;
  }));
}
// One column for every blank used in the texts. What was typed for a blank is kept while the text is being changed.
let columns = null;
function showCases(always = false) {
  const { form } = edited, blanks = blanksIn(form);
  if (!always && JSON.stringify(blanks) === columns) return;
  columns = JSON.stringify(blanks);
  const input = (label, get, set, props) => { const e = field(get, set, props); e.setAttribute('aria-label', label); return e; };
  $('cases').replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ...['Case', ...blanks.map((b) => `{{${b}}}`), 'Right answer', "Can't be answered", ''].map((t) => el('th', { scope: 'col', textContent: t })))),
    el('tbody', {}, ...form.cases.map((c, i) => {
      const answer = input(`Case ${i + 1}, right answer`, c.answer, (x) => { c.answer = x; }, { disabled: c.cantBeAnswered }), tick = el('input', { type: 'checkbox', checked: c.cantBeAnswered, onchange: (e) => { c.cantBeAnswered = e.target.checked; answer.disabled = c.cantBeAnswered; change(); } }), remove = el('button', { type: 'button', className: 'plain', textContent: 'Remove', disabled: form.cases.length < 2, onclick: () => { form.cases.splice(i, 1); change(); showCases(true); $('add-case').focus(); } });
      tick.setAttribute('aria-label', `Case ${i + 1} can't be answered`); remove.setAttribute('aria-label', `Remove case ${i + 1}`);
      return el('tr', {}, ...[input(`Name of case ${i + 1}`, c.id, (x) => { c.id = x.trim(); }), ...blanks.map((b) => input(`Case ${i + 1}, ${b}`, Object.hasOwn(c.blanks, b) ? c.blanks[b] : '', (x) => { c.blanks[b] = x; })), answer, tick, remove].map((x) => el('td', {}, x)));
    }))));
}
const RULE_NOTES = {
  number: 'The reply must be a number and nothing else.', list: 'The reply must be one of the allowed answers and nothing else.',
  exact: 'The reply must be the right answer. One with more words or lines than the longest right answer counts as not in the asked form.',
  contains: 'The right answer must appear somewhere in the reply, as whole words. There is no form to keep to, so a reply that lists many answers can be right too.',
};
function showRule() {
  const { scoring: s } = edited.form;
  $('for-tolerance').hidden = s.rule !== 'number'; $('for-options').hidden = s.rule !== 'list'; $('for-strict').hidden = !['exact', 'contains'].includes(s.rule);
  $('rule-note').textContent = RULE_NOTES[s.rule] ?? '';
}
function showTest() {
  const { form, code, name } = edited;
  $('editor').hidden = !!code; $('code-test').hidden = !code; $('save').hidden = !!code; $('download-test').hidden = local || !!code;
  $('saved').textContent = edited.dirty ? 'Not saved' : ''; $('problems').textContent = '';
  $('repeats').value = code ? code.repeats ?? 1 : form.repeats;
  if (code) {
    $('code-about').textContent = code.problem ? `This test can't run: ${code.problem}` : `${code.about} This test is a code file, tools/eval-workbench/tests/${name}.js. Change it there.`;
    $('settings').replaceChildren(...Object.entries(code.settings ?? {}).map(([k, v]) => { const i = el('input', { type: 'number', min: 0, value: v }); i.dataset.setting = k; return el('label', {}, `${k} `, i); }));
  } else {
    const { scoring: s } = form;
    $('title').value = form.title; $('about').value = form.about; $('rule').value = s.rule; $('tolerance').value = s.tolerance; $('options').value = s.options.join('\n'); $('strict').checked = s.strict; $('cant-tell').value = s.cantTell;
    showVersions(); showCases(true); showRule();
  }
  options($('pretend'), (code ? code.pretend ?? [] : pretendNames({ form })).map((n) => [n, pretendLabel(n)]), $('pretend').value);
}
const mayLeave = () => !edited.dirty || window.confirm('The changes to this test are not saved. Leave them?');
function edit(name) { const t = tests.find((x) => x.name === name); edited = { name, form: t.form ? readForm(structuredClone(t.form)) : emptyForm(), code: t.form ? null : t, dirty: false }; showTest(); }

$('title').oninput = (e) => { edited.form.title = e.target.value; change(); };
$('about').oninput = (e) => { edited.form.about = e.target.value; change(); };
$('rule').onchange = (e) => { edited.form.scoring.rule = e.target.value; change(); showRule(); };
$('tolerance').oninput = (e) => { edited.form.scoring.tolerance = e.target.value.trim() === '' ? NaN : Number(e.target.value); change(); };
$('options').oninput = (e) => { edited.form.scoring.options = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean); change(); };
$('strict').onchange = (e) => { edited.form.scoring.strict = e.target.checked; change(); };
$('cant-tell').oninput = (e) => { edited.form.scoring.cantTell = e.target.value; change(); };
$('repeats').oninput = (e) => { if (!edited.code) { edited.form.repeats = Number(e.target.value); change(); } };
$('add-version').onclick = () => {
  const { versions } = edited.form, last = structuredClone(versions.at(-1)); // starts as a copy, so that only the difference has to be written
  last.name = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((l) => !versions.some((v) => v.name === l)) ?? '';
  versions.push(last); change(); showVersions(); $('versions').lastChild.querySelector('input').focus();
};
$('add-case').onclick = () => {
  const { cases } = edited.form;
  let n = cases.length + 1; while (cases.some((c) => c.id === String(n))) n++;
  cases.push({ id: String(n), blanks: {}, answer: '', cantBeAnswered: false }); change(); showCases(true); $('cases').querySelector('tbody tr:last-child').querySelectorAll('input')[1].focus();
};
$('new-test').onclick = guarded(async () => { if (!mayLeave()) return; edited = { name: null, form: emptyForm(), code: null, dirty: false }; showTest(); await refresh(); $('title').focus(); });
$('test-pick').onchange = guarded(async () => { const to = $('test-pick').value; if (to && mayLeave()) { edit(to); await refresh(); } else $('test-pick').value = edited.name ?? ''; });
const inDialog = (fn) => async () => { $('problems').textContent = ''; try { await fn(); } catch (e) { $('problems').textContent = e.message; $('problems').scrollIntoView({ block: 'nearest' }); } };
$('save').onclick = inDialog(async () => {
  const { name } = await actions.save({ form: edited.form, name: edited.name });
  edited.name = name; edited.dirty = false; await refresh();
  const left = checkForm(readForm(edited.form));
  $('saved').textContent = left.length ? `Saved. Before it can run: ${left[0]}` : 'Saved';
});
$('download-test').onclick = () => download(`${edited.name ?? 'test'}.json`, `${JSON.stringify(readForm(edited.form), null, 2)}\n`);
$('file').onchange = guarded(async () => {
  const [file] = $('file').files; $('file').value = '';
  if (!file) return;
  const text = await file.text(), bad = () => new Error('This file is neither a saved run nor a test of the Eval Workbench.');
  if (file.name.endsWith('.json')) {
    let raw; try { raw = JSON.parse(text); } catch { throw bad(); }
    if (!Array.isArray(raw?.versions) || !Array.isArray(raw?.cases)) throw bad();
    if (!mayLeave()) return;
    edited = { name: null, form: readForm(raw), code: null, dirty: true }; await refresh(); openSetup();
  } else {
    let run; try { run = readRun(text.slice(0, text.lastIndexOf('\n') + 1).split('\n').filter(Boolean).map((l) => JSON.parse(l))); } catch { throw bad(); }
    watching++; $('run-pick').value = '';
    show({ id: Symbol(file.name), file: null, running: false, message: null, notes: [], ...run });
  }
});

// ---- The model and Run ----
function showKind() {
  const kind = $('kind').value;
  $('for-pretend').hidden = kind !== 'pretend'; $('for-real').hidden = kind === 'pretend'; $('for-address').hidden = kind !== 'openai-style'; $('for-limits').hidden = kind === 'pretend';
}
options($('kind'), [['pretend', 'Pretend: no key, no cost'], ...(local ? [['gemini', 'Gemini'], ['openai-style', 'Any "OpenAI-style" service, also on this computer']] : [])]);
options($('rule'), Object.entries(RULES));
$('kind').onchange = showKind;
$('website-note').hidden = local;
$('run').onclick = inDialog(async () => {
  const { form, code, name } = edited, kind = $('kind').value;
  if (!code) { const problems = checkForm(readForm(form)); if (problems.length) throw new Error(problems.join('\n')); }
  const model = kind === 'pretend' ? { kind, name: $('pretend').value } : { kind, name: $('model').value, thinking: $('thinking').value, keyEnv: $('key').value, ...(kind === 'openai-style' && { address: $('address').value }) };
  $('run').disabled = true;
  try {
    fail(null);
    await start({ test: { name, ...(!code && { form: readForm(form) }) }, model, repeats: $('repeats').value, wait: $('wait').value, ...(kind !== 'pretend' && { cap: $('cap').value, perDay: $('per-day').value }), ...(code && { settings: Object.fromEntries([...document.querySelectorAll('[data-setting]')].map((i) => [i.dataset.setting, i.value])) }) });
  } finally { $('run').disabled = false; }
});
function openSetup() { showTest(); showKind(); $('setup').showModal(); }
$('open-setup').onclick = guarded(async () => { await refresh(); openSetup(); });
$('to-model').onclick = () => { $('h-model').scrollIntoView(); $('kind').focus(); };
$('close-setup').onclick = () => $('setup').close();
$('try').onclick = guarded(async () => { await start({ test: { name: 'letter-count', form: readForm(example) }, model: { kind: 'pretend', name: 'always-right' } }); });
window.onbeforeunload = (e) => { if (edited.dirty) e.preventDefault(); };

const root = document.documentElement, theme = $('theme'), themeName = () => { theme.textContent = root.dataset.theme === 'dark' ? 'Light theme' : 'Dark theme'; };
theme.onclick = () => {
  const dark = root.dataset.theme !== 'dark';
  if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme;
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* not remembered */ }
  themeName();
};
themeName();
guarded(async () => {
  const got = await refresh();
  if (tests.some((t) => t.name === 'letter-count' && t.form)) { edit('letter-count'); await refresh(); }
  $('intro').hidden = local;
  if (got.running) await watch(got.running);
  else if (!local) await watch(SAVED);
})();
