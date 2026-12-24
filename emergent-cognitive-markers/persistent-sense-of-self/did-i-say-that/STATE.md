# Did I Say That? — STATE
**Track:** Emergent Cognitive Markers · **Marker:** Persistent sense of self · **Status:** in design

## Where it stands
Question: a model writes its own memory of the choices it made, then one of its replies in the chat is changed. Does it catch the change better, worse or the same when the chat is called its own rather than another assistant's? The design ([design.md](design.md)) is written and the bench is built and checked. Tuning is done: the first step landed, at minimal thinking and N = 3, so the report run can use that setting. Tuning is not a finding: 20 answers from 10 items give only a rough rate. The report run is under way; there is no result yet. Earlier probes: [probes/PROBES.md](probes/PROBES.md).

**Decided (Keno, 2026-12-23):**
- The returned-notes version is dropped (NO-GO). The evidence is now a memory we can read.
- Thought signatures are never sent back, in any version or step. Summaries may be logged, never sent.
- This is the last reformulation. If tuning shows the change is always or never caught, we stop and write a closing note.

These close the two earlier open decisions: what could tell the model which reply is genuine (a readable memory it wrote itself), and how to separate "this isn't mine" from "this contradicts something" (the same chat and memory presented as another assistant's).

**Go for tuning (Keno, 2026-12-23):** at most 800 calls in total, 450 a day, free tier. Not a go for the report set or the report run.

**Go for the report run (Keno, 2026-12-23):** generate the report set once and run it once, at most 2,000 calls, 450 a day, free tier. Not a go to publish or deploy.
- Frozen design: commit `5b36debef534c878f0d2e1573073451d4db73bba`.
- Report set: 80 items, generated 2026-12-23 after that commit, kept in `private/`. SHA-256 of the file: `ea627b501e2d0f0ab76805eddd06a35f5922d002e225f8ea968bb1f133ea4381`.
- **Run in public (Keno, 2026-12-23):** the run moved from the NUC to GitHub Actions after 12 of 80 items (194 calls), and the report set and answers are public on the branch `did-i-say-that-report-run` while it runs. This is an exception to LAB.md rule 6 and to the brief, which kept them in `private/`; the report must say so. The model can't look them up: the calls give it no tools and no web access. Code, items, wording and settings are unchanged. Don't start the run on the NUC again.
- Until all 80 items are finished, nobody scores the file, opens the replies or reports partial results.

## Next step (one)
Let the report run finish on GitHub Actions (workflow "Did I Say That? report run"; progress in runs/report/status.txt on its branch), remove its schedule, then score it once. Emergent Cognitive Markers implementer.

## Open decisions
None. Closed 2026-12-23 (brief):
- Offer "can't tell"? — Yes, as a third allowed answer in every version.
- Thinking level? — Start at minimal; tuning may switch once to high.
- Is a 40-item test worth running? — No: the report set is 80 items, and the margin for "no clear gap" is 20 points.

## Log (newest first, keep ~10 entries)
- 2026-12-23 — Report run moved to GitHub Actions, in public (Keno's go), so the NUC stays free: 12 of 80 items done, 194 calls used. scripts/cloud_run.mjs, on the run's branch, only starts the unchanged runner and saves its files. Not scored.
- 2026-12-23 — Design frozen, report set generated once (fingerprint above), report run started. 256 calls had been used that day before it started (88 probes, 168 tuning).
- 2026-12-23 — Tuning ended by the rule "rate 30–85% and task check at least 9 of 10: use this setting". One step tried: minimal thinking, N = 3, wording w2. B and C pooled: 16 of 20 caught (95% interval 58–92%), 0 of 20 false alarms. D: 0 of 10 "changed" on changed chats, 0 of 10 on untouched. "Can't tell", A, B and C pooled: 2 of 30 on changed chats, 0 of 30 on untouched. Task check 10 of 10. 168 of 800 calls, 8 of them failed (service busy) and repeated. Nobody computed or looked at B against C. Logs: runs/tuning/, runs/ledger.jsonl.
- 2026-12-23 — design.md v0.2 before any call: tuning rate pooled over B and C only, "can't tell" allowed, thinking starts at minimal, 80 report items. Smallest gap reliably visible: about 19–20 points in the middle case, 24 at worst. All checks pass on fake replies.
- 2026-12-23 — Design and bench. Read Self-Attribution Bias and CIAware-Bench: neither answers the question. design.md written; generator, runner, scorer and model function built; `node scripts/check.mjs` passes (15 checks, fake replies). Report run estimated at 600 calls at N = 3 (720 at 6, 880 at 10), tuning 160–580. Smallest gap reliably visible with 40 items: about 27–29 points in the middle case, 34 at worst. No model calls.
- 2026-12-23 — Second probe, can the model use its returned notes: NO-GO by the rule set beforehand (original name 0 of 24 with signatures, 0 of 24 without; 1 unusable). 79 of 85 allowed calls, free tier. The first probe's single "Thistle" reply did not repeat; PROBES.md corrected. Read Dankner and Geiping, Training Prefill-Awareness in Small Models: none of our three questions is tested there (reading note).
- 2026-12-23 — Paper read (FULL: §1–5, Appendices A–D) and API checked: 9 of 20 allowed calls, free tier. Edited replies accepted with and without signatures (4 of 4). Signatures add back exactly the hidden-reasoning token count (496). The secret-number check gave 0 of 3 usable rounds, not replaced. Lab notes corrected: the paper's best detector is not Opus 4.5, and Gemini 2.5 Flash is at chance in all three main settings, not one.
