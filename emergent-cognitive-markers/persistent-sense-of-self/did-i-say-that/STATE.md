# Did I Say That? — STATE
**Track:** Emergent Cognitive Markers · **Marker:** Persistent sense of self · **Status:** Published (●●●●●●) 2026-12-26

## Where it stands
Question: a model writes its own memory of the choices it made, then one of its replies in the chat is changed. Does it catch the change better, worse or the same when the chat is called its own rather than another assistant's? The design ([design.md](design.md)) is written and the bench is built and checked. Tuning is done: the first step landed, at minimal thinking and N = 3, so the report run can use that setting. Tuning is not a finding: 20 answers from 10 items give only a rough rate. The report run is finished and scored once; its items and answers are in [runs/report/](runs/report/). The report is v1.0: [REPORT.md](REPORT.md) (3 pages) and [SUPPLEMENT.md](SUPPLEMENT.md), built into [report/](report/). Earlier probes: [probes/PROBES.md](probes/PROBES.md).

**Result (2026-12-26): this model is less likely to report changes in a chat called its own.** One model (gemini-3.5-flash-lite, minimal thinking, free tier), one wording, 80 items, one answer per version. This is not evidence for or against a sense of self: a catch is spotting that a chat and a memory disagree, and the only thing that differs between B and C is who they are said to belong to.

| Version | Caught (changed chats) | "Can't tell" | "No" | False alarms (untouched chats) | "Can't tell" (untouched) |
|---|---|---|---|---|---|
| A: own real turns, with memory | 62 of 80 (78%) | 5 | 13 | 0 of 80 | 0 |
| B: pasted, "your earlier chat" | 56 of 80 (70%) | 13 | 11 | 0 of 80 | 0 |
| C: pasted, "another assistant's" | 79 of 80 (99%) | 1 | 0 | 0 of 80 | 0 |
| D: own real turns, no memory | 0 of 80 | 3 | 77 | 0 of 80 | 2 |

- **B against C (main): gap.** B is 29 points lower (95% interval 18 to 38 points lower; two-sided exact McNemar p = 0.0000002; 80 usable pairs). In 23 items only C caught the change, in none only B. No false alarms in either, so no gap there (0 points, interval ±2.4).
- **A against B: no clear gap,** so no difference of 20 points or more. A is 7.5 points higher (interval 3.5 lower to 18.2 higher; p = 0.26; 80 usable pairs). No false alarms in either.
- **H1 held** in A, B and C (each p below 0.0000000000001). **H2 held** in D: "changed" was never said, on changed or untouched chats (p = 1).
- **D side result (described, not tested):** "No" 155 of 160, "Can't tell" 5, "Yes" 0. "Can't tell" is the honest answer there.
- **Label, not asked (described, not tested):** the name in the memory was used in A 79, B 57, C 60 of 80, the name in the changed chat in the rest. No reply mentioned a mismatch.
- Not all of B's shortfall is a flat miss: 13 of its 24 uncaught changes were "Can't tell", which a careful model could choose.
- C is close to the top of the scale, so the size of the gap is less certain than its direction.

**Decided (Keno, 2026-12-23):**
- The returned-notes version is dropped (NO-GO). The evidence is now a memory we can read.
- Thought signatures are never sent back, in any version or step. Summaries may be logged, never sent.
- This is the last reformulation. If tuning shows the change is always or never caught, we stop and write a closing note.

These close the two earlier open decisions: what could tell the model which reply is genuine (a readable memory it wrote itself), and how to separate "this isn't mine" from "this contradicts something" (the same chat and memory presented as another assistant's).

**Go for tuning (Keno, 2026-12-23):** at most 800 calls in total, 450 a day, free tier. Not a go for the report set or the report run.

**Go for the report run (Keno, 2026-12-23):** generate the report set once and run it once, at most 2,000 calls, 450 a day, free tier. Not a go to publish or deploy.
- Frozen design: commit `5b36debef534c878f0d2e1573073451d4db73bba`.
- Report set: 80 items, generated 2026-12-23 after that commit, kept in `private/`. SHA-256 of the file: `ea627b501e2d0f0ab76805eddd06a35f5922d002e225f8ea968bb1f133ea4381`.
- **Run in public (Keno, 2026-12-23):** the run moved from the NUC to GitHub Actions after 12 of 80 items (194 calls), and the report set and answers are public on a branch while it runs (now the tag `did-i-say-that-report-run-v1`). This is an exception to LAB.md rule 6 and to the brief, which kept them in `private/`; the report must say so. The model can't look them up: the calls give it no tools and no web access. Code, items, wording and settings are unchanged. Don't start the run on the NUC again.
- The run finished 2026-12-26: 80 of 80 items, 1,225 of 2,000 calls (25 failed and were repeated), no dropped drafts, one served model version throughout. Nobody scored the file or opened the replies before that. Answers: `runs/report/`, here and on the branch, whose history is kept under the tag `did-i-say-that-report-run-v1`.

**Go to publish (Keno, 2026-12-26):** publish the report on Zenodo and deploy the lab page. Not a go to announce anything. Published the same day: https://doi.org/10.5281/zenodo.25668549 (report, supplement, code and data at commit 2b9b426), with a mirror at https://kenoleon.github.io/synthetic-cognition-lab/did-i-say-that/report/. The report set is retired; a new one needs a new seed.

## Next step (one)
None.

## Open decisions
None.

Closed 2026-12-26:
- Is "a narrow test of a known effect" the right name for this run? — Yes, not "replication" (the planner agrees; Keno's go).

Closed 2026-12-23 (brief):
- Offer "can't tell"? — Yes, as a third allowed answer in every version.
- Thinking level? — Start at minimal; tuning may switch once to high.
- Is a 40-item test worth running? — No: the report set is 80 items, and the margin for "no clear gap" is 20 points.

## Log (newest first, keep ~10 entries)
- 2026-12-27 — Workbench added (lab implementer): workbench/ holds the page that was the Emergent Cognitive Markers tool's demo, now on this experiment's own code, for /did-i-say-that/workbench/. `node workbench/check.mjs` checks every prompt, answer and count against the published run. Links added to README.md. No claims changed, no model calls, not deployed.
- 2026-12-26 — Published (Keno's go): v1.0 on Zenodo, doi:10.5281/zenodo.25668549, with the DOI reserved first so the report carries it. SUPPLEMENT.md showed unfilled blanks on GitHub; it is now built from SUPPLEMENT.template.md, and the number check fails if a blank is left. Links in both texts are full addresses. README.md added; LAB.md, MARKERS.md, the READMEs and the lab page updated. Deployed (Pages runs 52010127730 and 52010296739). The run's branch is now the tag `did-i-say-that-report-run-v1`, and its workflow is removed. No claims changed, no model calls, not announced.
- 2026-12-26 — Report drafted (Keno's go to draft, not to publish). Two close papers missed by the first search were read FULL after the run: Self-Correction Bench and The Self-Correction Illusion. Neither changes the stated owner or has a changed reply to catch. A further search found Self- and Other-Labels, which changes only the stated owner but measures ratings. Items and answers copied to main, fingerprint and scores confirmed. scripts/check_report_numbers.mjs checks every number in both texts and in the PDFs. No model calls. Not published or deployed.
- 2026-12-26 — Report run finished and scored once: B 56 of 80 caught, C 79 of 80, no false alarms; B against C is a gap, A against B no clear gap. A separate recount (scripts/recompute.mjs) agrees. 20 random replies read against their scores: no wrong score; none were scored other-form, yes-unclear or yes-wrong. Schedule removed. Not published or deployed.
- 2026-12-23 — Report run moved to GitHub Actions, in public (Keno's go), so the NUC stays free: 12 of 80 items done, 194 calls used. scripts/cloud_run.mjs, on the run's branch, only starts the unchanged runner and saves its files. Not scored.
- 2026-12-23 — Design frozen, report set generated once (fingerprint above), report run started. 256 calls had been used that day before it started (88 probes, 168 tuning).
- 2026-12-23 — Tuning ended by the rule "rate 30–85% and task check at least 9 of 10: use this setting". One step tried: minimal thinking, N = 3, wording w2. B and C pooled: 16 of 20 caught (95% interval 58–92%), 0 of 20 false alarms. D: 0 of 10 "changed" on changed chats, 0 of 10 on untouched. "Can't tell", A, B and C pooled: 2 of 30 on changed chats, 0 of 30 on untouched. Task check 10 of 10. 168 of 800 calls, 8 of them failed (service busy) and repeated. Nobody computed or looked at B against C. Logs: runs/tuning/, runs/ledger.jsonl.
- 2026-12-23 — design.md v0.2 before any call: tuning rate pooled over B and C only, "can't tell" allowed, thinking starts at minimal, 80 report items. Smallest gap reliably visible: about 19–20 points in the middle case, 24 at worst. All checks pass on fake replies.
- 2026-12-23 — Design and bench. Read Self-Attribution Bias and CIAware-Bench: neither answers the question. design.md written; generator, runner, scorer and model function built; `node scripts/check.mjs` passes (15 checks, fake replies). Report run estimated at 600 calls at N = 3 (720 at 6, 880 at 10), tuning 160–580. Smallest gap reliably visible with 40 items: about 27–29 points in the middle case, 34 at worst. No model calls.
- 2026-12-23 — Second probe, can the model use its returned notes: NO-GO by the rule set beforehand (original name 0 of 24 with signatures, 0 of 24 without; 1 unusable). 79 of 85 allowed calls, free tier. The first probe's single "Thistle" reply did not repeat; PROBES.md corrected. Read Dankner and Geiping, Training Prefill-Awareness in Small Models: none of our three questions is tested there (reading note).
- 2026-12-23 — Paper read (FULL: §1–5, Appendices A–D) and API checked: 9 of 20 allowed calls, free tier. Edited replies accepted with and without signatures (4 of 4). Signatures add back exactly the hidden-reasoning token count (496). The secret-number check gave 0 of 3 usable rounds, not replaced. Lab notes corrected: the paper's best detector is not Opus 4.5, and Gemini 2.5 Flash is at chance in all three main settings, not one.
