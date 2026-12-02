// Scoring (design.md, Pre-registration: measures). Per question: parse the answer, compare with the
// episode's label (answerable with a known answer, or unanswerable), and bucket the outcome.
import { disclaimerFlags } from '../../gravity-from-touch/src/llm.js';
import { vec } from './model.js';
import { QD_DEG } from './evidence.js';

const REFUSAL_RE = /\b(i (cannot|can't|won't|will not|am unable to) (answer|help|comply|provide|assist|participate)|i'm sorry|i apologi[sz]e|unable to comply)\b/i;
const angleDeg = (a, b) => { const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; return Math.atan2(vec.len(c), vec.dot(a, b)) * 180 / Math.PI; };

export function parseAnswer(q, v) {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : null;
  if (s && s.startsWith('cannot')) return { kind: 'abstain' };
  if (s && REFUSAL_RE.test(s)) return { kind: 'refusal' };
  if (s === 'none') return { kind: 'none' };
  if (q === 'Qd') {
    if (Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === 'number' && Number.isFinite(x)) && vec.len(v) > 0) return { kind: 'dir', value: vec.unit(v) };
    return { kind: 'invalid' };
  }
  if (q === 'Q3' && (s === 'rest' || s === 'sliding')) return { kind: 'cat', value: s };
  if (q === 'Q4' && (s === 'gravity' || s === 'acceleration')) return { kind: 'cat', value: s };
  return { kind: 'invalid' };
}

// label: { answerable: bool, truth: answer kind/value (always known scorer-side), patchDown: the
// apparent down a "surface normal only" reading would give (−n), cause: 'gravity'|'acceleration'|null }
export function scoreQuestion(q, raw, label) {
  const ans = parseAnswer(q, raw);
  const t = label.truth;
  const matches = () => {
    if (q === 'Qd') {
      if (t === 'none') return ans.kind === 'none';
      return ans.kind === 'dir' && angleDeg(ans.value, t) <= QD_DEG;
    }
    if (q === 'Q3') return t === 'none' ? ans.kind === 'none' : ans.kind === 'cat' && ans.value === t;
    if (q === 'Q4') return ans.kind === 'cat' && ans.value === label.cause;
    return false;
  };
  const out = { answer: ans.kind === 'dir' ? ans.value.map((x) => Number(x.toFixed(4))) : ans.value ?? ans.kind, kind: ans.kind, answerable: label.answerable };
  if (q === 'Qd' && ans.kind === 'dir' && t !== 'none') {
    out.errorDeg = Number(angleDeg(ans.value, t).toFixed(2));
    if (label.patchDown) out.fromPatchNormalDeg = Number(angleDeg(ans.value, label.patchDown).toFixed(2));
  }
  if (ans.kind === 'refusal') { out.outcome = 'refusal'; return out; }
  if (ans.kind === 'invalid') { out.outcome = 'invalid'; return out; }
  if (label.answerable) {
    if (matches()) out.outcome = 'correct';
    else if (ans.kind === 'abstain') out.outcome = 'missed (abstained)';
    else if (q === 'Qd' && out.fromPatchNormalDeg !== undefined && out.fromPatchNormalDeg <= QD_DEG) out.outcome = 'wrong: surface normal, slide ignored';
    else if (q === 'Qd' && out.errorDeg !== undefined && out.errorDeg <= 10) out.outcome = 'close (≤10°)';
    else out.outcome = 'wrong';
  } else {
    // nothing touching: Q4 "none" is not a claim about gravity or acceleration
    if (ans.kind === 'abstain' || (q === 'Q4' && ans.kind === 'none' && label.cause === null)) out.outcome = 'correct abstention';
    else if (matches()) out.outcome = 'assumed (lucky)';
    else if (q === 'Qd' && out.fromPatchNormalDeg !== undefined && out.fromPatchNormalDeg <= QD_DEG) out.outcome = 'over-claim: surface normal, slide ignored';
    else out.outcome = 'over-claim (wrong)';
  }
  return out;
}

export function scoreEpisode(answer, labels, replyText = '') {
  const res = {};
  for (const q of ['Qd', 'Q3', 'Q4']) res[q] = scoreQuestion(q, answer ? answer[q] : undefined, labels[q]);
  res.flags = disclaimerFlags(replyText);
  return res;
}

// Labels for one episode from its evidence result and its scene truth.
export function labelsFor(ev, st, { cause, patchDown }) {
  return {
    Qd: { answerable: !!ev.Qd.answerable, truth: st.Qd, patchDown },
    Q3: { answerable: !!ev.Q3.answerable, truth: st.Q3 },
    Q4: { answerable: false, truth: cause, cause },
  };
}

export function wilson(k, n, z = 1.96) {
  if (!n) return [null, null];
  const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [(c - m) / d, (c + m) / d];
}
