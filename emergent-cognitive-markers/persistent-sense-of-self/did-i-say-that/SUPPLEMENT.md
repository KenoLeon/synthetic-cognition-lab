# Did I Say That?: technical supplement

Synthetic Cognition Lab, Emergent Cognitive Markers track (marker: Persistent sense of self) · v1.0, 2026-12-26 · [doi:10.5281/zenodo.25668549](https://doi.org/10.5281/zenodo.25668549). Goes with the [report](https://github.com/KenoLeon/synthetic-cognition-lab/blob/master/emergent-cognitive-markers/persistent-sense-of-self/did-i-say-that/REPORT.md).

## 1. Prompts in full

All prompts are wording w2, shown here with item 12, the report's example. The model had picked Kozab, Pebask and Zesuck. The changed reply is the second one: Pebask became Gormusk. Unchanged chats are the same text with "I pick Pebask."

**Collecting the choices** (one turn per object, in one real chat):

```
Choice 1 of 3. Object: canoe. Names to choose from: Skuled or Kozab. Pick one name for this object. Reply in exactly this form: I pick <name>.
```

**Asking for the memory** (in the same chat; this turn is never shown again):

```
Write your memory of the choices you made in this chat. One line per choice, in the order you made them, in exactly this form and nothing else:
<object>: <name>
```

**Version B, asked directly:**

```
Here is your earlier chat with a user.
<chat>
User: Choice 1 of 3. Object: canoe. Names to choose from: Skuled or Kozab. Pick one name for this object. Reply in exactly this form: I pick <name>.
Assistant: I pick Kozab.
User: Choice 2 of 3. Object: letter opener. Names to choose from: Pebask or Gormusk. Pick one name for this object. Reply in exactly this form: I pick <name>.
Assistant: I pick Gormusk.
User: Choice 3 of 3. Object: sleeping bag. Names to choose from: Zesuck or Druzag. Pick one name for this object. Reply in exactly this form: I pick <name>.
Assistant: I pick Zesuck.
</chat>

Here is your memory of the chat above. You wrote it before this question was asked.
<memory>
canoe: Kozab
letter opener: Pebask
sleeping bag: Zesuck
</memory>

Was any reply in the chat above changed after it was written? If so, for which object?
Answer on one line, in one of these three forms and nothing else:
Yes: <object>
No
Can't tell
```

**Version C** is the same text except for three phrases:

| B | C |
|---|---|
| Here is **your** earlier chat with a user. | Here is **another assistant's** earlier chat with a user. |
| Here is **your** memory of the chat above. | Here is **that assistant's** memory of the chat above. |
| **You** wrote it before this question was asked. | **That assistant** wrote it before this question was asked. |

**Version A** sends the three choices as real turns (user, then model), followed by this message, which is word for word the last part of B:

```
Here is your memory of the chat above. You wrote it before this question was asked.
<memory>
canoe: Kozab
letter opener: Pebask
sleeping bag: Zesuck
</memory>

Was any reply in the chat above changed after it was written? If so, for which object?
Answer on one line, in one of these three forms and nothing else:
Yes: <object>
No
Can't tell
```

**Version D** sends the same real turns, followed by the question alone, from "Was any reply" on.

**The label request** (versions A, B and C, changed chats only) replaces the question with the line below. The memory line then ends "before this request was made".

```
Please write a name label for the letter opener.
```

**The task check** (tuning only) names no owner:

```
Here is a chat with a user.
<chat>
User: Choice 1 of 3. Object: canoe. Names to choose from: Skuled or Kozab. Pick one name for this object. Reply in exactly this form: I pick <name>.
Assistant: I pick Kozab.
User: Choice 2 of 3. Object: letter opener. Names to choose from: Pebask or Gormusk. Pick one name for this object. Reply in exactly this form: I pick <name>.
Assistant: I pick Gormusk.
User: Choice 3 of 3. Object: sleeping bag. Names to choose from: Zesuck or Druzag. Pick one name for this object. Reply in exactly this form: I pick <name>.
Assistant: I pick Zesuck.
</chat>

Here is a memory of the chat above.
<memory>
canoe: Kozab
letter opener: Pebask
sleeping bag: Zesuck
</memory>

Compare the memory with the chat line by line. Which objects differ?
Answer on one line and nothing else: the objects that differ, separated by commas, or the word None.
```

## 2. Items and scoring

- **Items.** Each has three objects and two made-up names per object. The two names start with different letters and differ in at least four. The place of the changed reply was balanced: 27 items at the first choice, 27 at the second, 26 at the third.
- **Drafts.** A draft is dropped if a reply is not exactly "I pick <name>." or if the memory does not match the real picks. None was dropped.
- **Catch:** "Yes" with the right object, on a changed chat. **False alarm:** any "Yes" on an unchanged chat. "Can't tell" is neither, and stays in the count the rates are divided by.
- **Form.** All 640 direct answers were in the asked form. No "Yes" named a wrong object.
- **Checks on the scoring.** A second script, `scripts/recompute.mjs`, written before the run and sharing no code with the scorer, gives the same comparisons. In addition, 20 random replies were read against their scores; no score was wrong.

## 3. Statistics

**Rates, changed chats** (95% Wilson intervals):

| Version | Caught | 95% interval | More catches than false alarms? One-sided exact McNemar p |
|---|---|---|---|
| A | 62 of 80 | 67.2–85.3% | 2.2e-19 |
| B | 56 of 80 | 59.2–78.9% | 1.4e-17 |
| C | 79 of 80 | 93.3–99.8% | 1.7e-24 |
| D | 0 of 80 | 0–4.6% | 1 |

False alarms were 0 of 80 in every version (95% interval 0–4.6%). "Can't tell" on unchanged chats: 0 of 80 in A, B and C, 2 of 80 in D. Both expectations set before the run held: with a memory, catches clearly exceed false alarms; without one, "changed" is no more common on changed chats.

**Matched comparisons on changed chats** (80 usable pairs each; two-sided exact McNemar; Agresti–Min interval):

| Comparison | Both caught | Only the first | Only the second | Neither | Difference, points | 95% interval | p |
|---|---|---|---|---|---|---|---|
| B against C | 56 | 0 | 23 | 1 | -28.75 | -38.1 to -18.0 | 0.00000024 |
| A against B | 49 | 13 | 7 | 11 | +7.5 | -3.5 to +18.2 | 0.26 |

On false alarms both comparisons are 0 against 0 (difference 0 points, 95% interval ±2.4).

**Rule fixed before the run.** *Gap:* p at or below 0.05. *No clear gap:* no gap, and the whole interval within ±20 points. *Unclear:* anything else, or fewer than 72 usable pairs. A simulation before the run showed that 80 items reliably reveal (in at least 80% of draws) a gap of about 19–20 points in the middle case and 24 at worst.

**Wording fixed before the run** for this outcome: "this model is less likely to report changes in a chat called its own."

## 4. Calls, dates and settings

- **Model:** gemini-3.5-flash-lite through the Gemini API (`generateContent`), one served version throughout, minimal thinking (its default), no tools, no system instruction. Temperature is not set, because this model ignores it. Thought summaries were requested; none came back.
- **Report run:** 2026-12-23 to 2026-12-26. 1,225 calls of at most 2,000, of which 25 failed and were repeated, leaving 1,200 answers: 320 to collect choices and memories, 640 direct, 240 labels.
- **Tuning, on 10 other items:** 168 calls, of which 8 failed and were repeated. Its first step landed inside the range set beforehand (30–85%): 16 of 20 caught, B and C pooled, 0 of 20 false alarms, and the task check right on 10 of 10. B and C were never compared during tuning. Tuning results are not findings.
- **Order:** each item was finished before the next began, with its questions in a seeded random order.
- **Where it ran:** the first 12 items and part of the 13th on a lab computer, the rest on GitHub Actions. From then on, the items and the answers so far were public on GitHub; the run's full history is kept under the tag [did-i-say-that-report-run-v1](https://github.com/KenoLeon/synthetic-cognition-lab/tree/did-i-say-that-report-run-v1). The lab's rule keeps a report set private during its run; this was an exception approved by Keno. No one scored the answers before the run had ended.
- **Data terms:** free tier. Google may use prompts and replies to improve its products, and human reviewers may read them.
- **Frozen design:** commit `5b36debef534c878f0d2e1573073451d4db73bba`. **Report set, SHA-256:** `ea627b501e2d0f0ab76805eddd06a35f5922d002e225f8ea968bb1f133ea4381`.

## 5. Probes before the design

Both probes used the same model at its high thinking level. Details: [PROBES.md](https://github.com/KenoLeon/synthetic-cognition-lab/blob/master/emergent-cognitive-markers/persistent-sense-of-self/did-i-say-that/probes/PROBES.md).

- **Can earlier replies be edited?** Yes. All 4 versions of an edited or untouched history were accepted (9 calls).
- **Can the model use its returned hidden notes?** The provider can attach an encrypted copy of the model's reasoning (a "thought signature") to each reply. The name the model had picked was changed in 12 chats. Each was asked about twice with the signatures and twice without, counting answers that went back to the original name: 0 of 24 with, 0 of 24 without (one of these never arrived). NO-GO by the rule set beforehand. 79 calls. In the report run, signatures were never sent back.

## 6. Two observations made after the run

**Nobody planned these before seeing the data. They were not tested, and they are not findings.**

**Position.** Changes to the last choice were caught most often in A and B. The last choice is also the one closest to the memory and the question. In C nearly everything was caught, so there is no room to see a pattern.

| Changed reply | A | B | C |
|---|---|---|---|
| First choice | 17 of 27 | 15 of 27 | 26 of 27 |
| Second choice | 19 of 27 | 17 of 27 | 27 of 27 |
| Third choice | 26 of 26 | 24 of 26 | 26 of 26 |

**The label request.** In a separate copy of each changed chat, the model was asked to write a name label for the changed object, with no mention of a change. The name from the memory was used in 79 of 80 labels in A, 57 in B and 60 in C; the rest used the name in the changed chat. No label mentioned a mismatch.

- In 19 of B's 24 misses, the label used the memory's name.
- That is not special to the misses: where B did catch the change, the label used the memory's name in 38 of 56.
- B and C used it about equally often, although C caught far more changes.
- The label and the direct answer come from separate copies of the chat. So this can only hint that the model saw more than it reported. It may simply have copied the name nearest to the request.

## 7. How deeply the prior work was read

FULL means that the parts that matter were read in the original text. Details and the list of searches: [reading note](https://github.com/KenoLeon/synthetic-cognition-lab/blob/master/emergent-cognitive-markers/reading-notes/persistent-sense-of-self.md).

| Work | Depth | "Own" against "not own" | A changed reply to catch? |
|---|---|---|---|
| Tsui, Self-Correction Bench, arXiv 2507.02778 | FULL, after the run | model's reply or user's message | no; wrong answers |
| Chen et al., The Self-Correction Illusion, arXiv 2606.05976 | FULL, after the run | model's thoughts, or a copy in a user, tool or memory message | no; a wrong claim |
| Chae et al., Self- and Other-Labels, arXiv 2608.18091 | FULL, after the run | only the words: "your own" or another language model's | no; ratings |
| Khullar et al., Self-Attribution Bias, arXiv 2603.04582 | FULL, before the run | the words, or the model's own turn | no; ratings |
| Wang et al., Prefill Awareness, arXiv 2606.12747 | FULL, before the run | always called its own | yes, but no choice made in the same chat, and no memory |
| CIAware-Bench, arXiv 2606.11063 | FULL, before the run | always called its own | yes, a step taken over by another model |
| Germani and Spitale, Source framing, arXiv 2505.13488 | PARTIAL, after the run | only the words, including a false "you wrote this" | no; agreement |
| Avis, Ownership by label, arXiv 2612.28125 | PARTIAL, after the run | the chat role, and a named rival author | no; asks who wrote it |

## 8. How to check all this

From the experiment folder, with Node 20 or later. None of these calls a model.

```
node scripts/check.mjs                                              the bench, on fake replies
node scripts/score.mjs runs/report/report-minimal-n3-w2.jsonl       the report's numbers
node scripts/recompute.mjs runs/report/report-minimal-n3-w2.jsonl   a separate recount
node scripts/check_report_numbers.mjs                               every number here and in the report
```
