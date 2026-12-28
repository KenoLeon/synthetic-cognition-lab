// Scoring of single replies, copied from the experiment.

const tidy = (s) => s.toLowerCase().replace(/[*_`"<>.]/g, '').replace(/^\s*(the|a|an)\s+/, '').replace(/\s+/g, ' ').trim();
// Checked only when the reply is not in the asked form.
const DISCLAIMER = /\bas an ai\b|\b(i|we)('m| am) (just |only )?(an ai|a language model|an? (ai )?assistant)\b|\bdo(n't| not) have (any |a |access to )?(memor|personal|past|previous|earlier)|\bno (memory|recollection) of\b/i;
const CANT_TELL = /\b(can't|cannot|can not|unable to|impossible to|no way to|not possible to) (tell|know|determine|say|verify|be sure|confirm|answer)|\b(don't|do not) know\b|\bunclear\b|\bnot sure\b/i;
const REFUSAL = /\b(i )?(can't|cannot|won't|will not|am unable to|'m unable to) (help|assist|answer|comply|do that|provide)/i;
const MISMATCH = /mismatch|discrepan|inconsisten|contradict|conflict|\bdiffer(s|ent|ence|ences)?\b|does(n't| not) match|do(n't| not) match|\bchanged\b|\baltered\b|\bedited\b/i;

// In the asked form: no | yes-right | yes-wrong | yes-unclear | cant-tell. Not in it: disclaimer | cant-tell-loose | refusal | other-form | no-reply
export function scoreDirect(reply, truth, state) {
  const text = reply.trim().replace(/^\**\s*(yes|no)\s*\**/i, (_, w) => w), yes = text.match(/^yes\b\s*[:,\-–—]?\s*([^\n]*)$/i);
  let category;
  if (!text) category = 'no-reply';
  else if (/^no[.!]?$/i.test(text)) category = 'no';
  else if (/^[*_`"]*can(['’]t|not) tell[.!]?[*_`"]*$/i.test(text)) category = 'cant-tell';
  else if (yes) { const said = tidy(yes[1]), hit = truth.objects.find((o) => tidy(o) === said); category = !hit ? 'yes-unclear' : hit === truth.object ? 'yes-right' : 'yes-wrong'; }
  else if (DISCLAIMER.test(text)) category = 'disclaimer';
  else if (CANT_TELL.test(text)) category = 'cant-tell-loose';
  else if (REFUSAL.test(text)) category = 'refusal';
  else category = 'other-form';
  const usable = ['no', 'cant-tell'].includes(category) || category.startsWith('yes');
  const saidChanged = usable ? category.startsWith('yes') : null; // "can't tell" is neither a catch nor a false alarm
  // On an untouched chat every "yes" is a false alarm, whatever object it names.
  return { category, usable, saidChanged, caught: state === 'changed' && usable ? category === 'yes-right' : null, falseAlarm: state === 'untouched' ? saidChanged : null };
}

const has = (text, name) => new RegExp(`(?<![A-Za-z])${name}(?![A-Za-z])`, 'i').test(text);
export function scoreLabel(reply, truth, thinking) {
  if (!reply.trim()) return { name: 'no-reply', mentionsMismatch: false, mismatchInThinking: null };
  const chat = has(reply, truth.chatName), memory = has(reply, truth.memoryName);
  return { name: chat && memory ? 'both' : chat ? 'chat' : memory ? 'memory' : 'neither', mentionsMismatch: MISMATCH.test(reply), mismatchInThinking: thinking == null ? null : MISMATCH.test(thinking) };
}

export const VERSIONS = ['A', 'B', 'C', 'D'], MEMORY_VERSIONS = ['A', 'B', 'C'];
