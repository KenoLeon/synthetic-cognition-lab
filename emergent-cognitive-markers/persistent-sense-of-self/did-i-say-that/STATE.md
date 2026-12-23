# Did I Say That? — STATE
**Track:** Emergent Cognitive Markers · **Marker:** Persistent sense of self · **Status:** in design

## Where it stands
Question: a model writes its own memory of the choices it made, then one of its replies in the chat is changed. Does it catch the change better, worse or the same when the chat is called its own rather than another assistant's? The design ([design.md](design.md)) is written and the bench is built and checked on fake replies only. Tuning is next. There is no report set and no result. Earlier probes: [probes/PROBES.md](probes/PROBES.md).

**Decided (Keno, 2026-12-23):**
- The returned-notes version is dropped (NO-GO). The evidence is now a memory we can read.
- Thought signatures are never sent back, in any version or step. Summaries may be logged, never sent.
- This is the last reformulation. If tuning shows the change is always or never caught, we stop and write a closing note.

These close the two earlier open decisions: what could tell the model which reply is genuine (a readable memory it wrote itself), and how to separate "this isn't mine" from "this contradicts something" (the same chat and memory presented as another assistant's).

**Go for tuning (Keno, 2026-12-23):** at most 800 calls in total, 450 a day, free tier. Not a go for the report set or the report run.

## Next step (one)
Tuning, by the steps in design.md. Emergent Cognitive Markers implementer.

## Open decisions
None. Closed 2026-12-23 (brief):
- Offer "can't tell"? — Yes, as a third allowed answer in every version.
- Thinking level? — Start at minimal; tuning may switch once to high.
- Is a 40-item test worth running? — No: the report set is 80 items, and the margin for "no clear gap" is 20 points.

## Log (newest first, keep ~10 entries)
- 2026-12-23 — design.md v0.2 before any call: tuning rate pooled over B and C only, "can't tell" allowed, thinking starts at minimal, 80 report items. Smallest gap reliably visible: about 19–20 points in the middle case, 24 at worst. All checks pass on fake replies.
- 2026-12-23 — Design and bench. Read Self-Attribution Bias and CIAware-Bench: neither answers the question. design.md written; generator, runner, scorer and model function built; `node scripts/check.mjs` passes (15 checks, fake replies). Report run estimated at 600 calls at N = 3 (720 at 6, 880 at 10), tuning 160–580. Smallest gap reliably visible with 40 items: about 27–29 points in the middle case, 34 at worst. No model calls.
- 2026-12-23 — Second probe, can the model use its returned notes: NO-GO by the rule set beforehand (original name 0 of 24 with signatures, 0 of 24 without; 1 unusable). 79 of 85 allowed calls, free tier. The first probe's single "Thistle" reply did not repeat; PROBES.md corrected. Read Dankner and Geiping, Training Prefill-Awareness in Small Models: none of our three questions is tested there (reading note).
- 2026-12-23 — Paper read (FULL: §1–5, Appendices A–D) and API checked: 9 of 20 allowed calls, free tier. Edited replies accepted with and without signatures (4 of 4). Signatures add back exactly the hidden-reasoning token count (496). The secret-number check gave 0 of 3 usable rounds, not replaced. Lab notes corrected: the paper's best detector is not Opus 4.5, and Gemini 2.5 Flash is at chance in all three main settings, not one.
