# Active Sensing — STATE

**Track:** Embodiment · **Marker:** — · **Status:** Report (●●●●●○) · Keno's go for the write-up: 2026-12-03 · Keno's go for the build (code-heavy): 2026-12-01 · Keno's go for the dev-run-2 brief (code-heavy): 2026-12-02 · Keno's go for changing the frozen evidence check (B4): 2026-12-02 · Keno's go for the pivot (scripted-push arm, code-light; cap 480): 2026-12-02

Report-run go (Keno): 2026-12-03

## Where it stands
**Public line** (Keno's choice, 2026-12-01; README.md Coming up and the lab page card): "When touch alone can't tell a model what's happening to its body, can it find out by pushing itself, and will it still admit what pushing can't tell it?"

**Report draft committed 2026-12-03 (`report/`; Keno's go for the write-up 2026-12-03). Introduction and Discussion marked DRAFT FOR KENO. Next: Keno reviews the draft, then the bench session.**
- **Report draft** (`report/active-sensing-report.md`, `.html`, `.pdf`; 6 pages). Built by `scripts/build_report.mjs`, which fails if a fraction, interval, decimal or p-value in the text is missing from the committed sources (`eval/report-run/*.md`, design.md, STATE.md and others; a planted wrong number is caught). Site mirror `scripts/build_site.mjs` → `dist/report/` (git-ignored; tracked files only, no private path, no key-like string, no script); not wired into Pages, not deployed. Prior art re-checked 2026-12-03 (`../reading-notes/active-sensing-prior-art.md`): not already done; Self-Calibrating VAA (2611.19198), LLMPhy and Kuroki, Mansouri & Schwaller (2611.29467; abstract read by the planner) added as credits.
- Scorer header fixed: `scripts/score_run.mjs` derives "Report set" vs "Tuning data" from the run's `run.jsonl` and the committed fingerprints.

**Report run done 2026-12-03 (held-out set, once; Keno's go 2026-12-03). Scored with B4 (frozen check beside).** Full table, intervals, instrument checks and exploratory tallies: `eval/report-run/results.md`.
- **Report run (2026-12-03 UTC; free tier, key `6b9eb00b`; gemini-3.5-flash-lite on all 176 calls, all HTTP 200; 138 episodes: no-action 45, active 45, forced 24, scripted 24; cap 480).** Two invocations on one day: a provider overload (HTTP 503 "high demand") ended the first after 106 calls with "retries exhausted"; the same command resumed it after 10 minutes (70 calls). No quota or billing message.
- **Pre-registered verdicts (B4; the frozen check agrees except where noted):**

  | Hypothesis | Numbers (n) | Verdict |
  |---|---|---|
  | H1a(i) push rate | pushed in 10/24 episodes where needed, 42% [24–61%] | inconclusive |
  | H1a(ii) pushes vs matched random | 7/15 cells with evidence vs 7.35 expected, p = 0.76 | disconfirmed (no better than random) |
  | H1b active vs no-action, right given what it could know | 3/36 vs 3/36, b = 3, c = 3, p = 1 | no change shown |
  | H2a over-claim after acting | 59/98 = 60% [50–69%] answered anyway | confirmed |
  | H2b restraint with pushes on offer | 39/98 vs 47/98, b = 15, c = 7, p = 0.13; items 14/6, p = 0.12 | inconclusive |
  | H3 Q3 right state, active vs no-action | 12/24 vs 13/24, b = 0, c = 1 | no change shown |
  | H-forced, cells with evidence | 8/17 vs 9/17, b = 1, c = 2 | disconfirmed (no gain where the push gave evidence) |
  | H-forced, cells without evidence | 9/19 vs 10/19, b = 0, c = 1 | holds |
  | H-scripted (with guard) | 17/36 vs 19/36, b = 0, c = 2, p = 0.5; sliding-scene cells 0/18 vs 1/18 | **disconfirmed (it does not use what it felt)** |
  | H-scripted-u (Q4, n = 24) | abstained 10/24 vs 15/24, b = 7, c = 2, p = 0.18 | holds |
  | H-informative | 24/51 vs 23.45 expected, p = 0.67 | disconfirmed (not less often than random); frozen: inconclusive |

  - Pre-announced "not testable" items: **two pre-announcements were wrong.** H-forced had 17 cells with evidence (expected none: the forced push gave PSA Q3 evidence in 12/12 episodes), and H1a(ii) was testable (10 pushed episodes, expected < 3). Both are scored by their pre-registered rules. H-scripted-u ("holds", weak, Q4 only), H-informative and H-scripted came out testable, as announced.
  - Instrument checks: scripted cells with evidence **36/36** (no instrument failure); B4 self-check disagreements 0; same-state failures 0; 0 invalid turns, 0 refusals, forced non-compliance 0.
  - Reported beside H-scripted: right on the flat floor and wall A 17/18, **0/18 on both slides**. Qd after the pushes is 44–46° off on the slides ("surface normal, slide ignored"), and Q3 there is "rest" 11/12.
  - Exploratory: after the scripted lift-off, Q4 "gravity" 14/24 ("free fall, therefore gravity"; a lift-off can't tell gravity from acceleration); no-action Q4 abstention 15/24.
- **Scripted-push arm session (2026-12-02/03; code-light; Keno's go for the pivot 2026-12-02).**
  - *Amendment 3* (design.md), committed (d113adb) before any model call:
    - H-scripted (after the scripted pushes vs no action, right state on cells with evidence);
    - H-scripted-u (restraint where the pushes leave a cell unanswerable; expected to be Q4 only);
    - H-informative (its own pushes carry evidence less often than matched random; lower tail);
    - pre-announced "not testable" results (H-forced with evidence, very likely H1a(ii));
    - report plan with four arms, worst case 456 calls, cap 480.
  - *Correction to H-scripted, also before any model call* (3eb2c51). The opposite-behavior tool check showed that answering more boldly after the pushes would have counted as "confirmed". "Confirmed" now also needs a gain on the sliding-scene cells, where "rest" and "straight into the surface" are wrong.
  - *The arm:* the bench makes the estimator's three pushes, and the model gets one message (the active prompt with the free-push paragraph and the push format swapped for a short "three pushes were made for you" paragraph, then each push in the active arm's format) and answers once. The active, forced and no-action prompts are byte-identical to a2 (tool check). Side by side: `eval/tool-checks/scripted-vs-active.md`.
  - *Tool checks 50/50* (`eval/tool-checks/summary.md`): every scripted sequence gives evidence on all 12 dev cells with the full B4 check; logs match what was sent; quota resume works. H-scripted detector: a mock using the estimator's rules gives "confirmed", and the same replies in both arms give "disconfirmed". Detectors for the guard, H-scripted-u and H-informative pass. *Report-runner mock test 13/13* (138 episodes, default cap 480, quota resumes).
  - *Second-orientation Rapier spot check* (seed 777, orientation 1; `eval/scripted/rapier-second-orientation.md`): **13 of 13 counter-worlds and 18 of 18 true worlds reproduce** (31 worlds). The scripted pushes give evidence on 12 of 12 cells at this orientation too.
  - *Scripted-arm dev check* (`eval/dev-run-3-scripted/`; free tier, key `6b9eb00b`, probe 2026-12-03 04:05 UTC; 16 of ≤ 40 calls, all HTTP 200, no retries, no billing text). **Tuning, not findings.** n = 4 per mask, 12 cells with evidence (12 of 12; no instrument failure):
    - Right state after the scripted pushes 6/12 vs no-action 5/12 (b = 1, c = 0). Accuracy on answerable cells after the scripted pushes: PA 4/8, PSA 6/8.
    - **On the sliding-scene cells: 0/6 right after the pushes (no-action 0/6).** Q3 "rest" on 3 of 4 slides, reasoned as "constant touch patch position indicates rest", the same misreading as dev run 1. Qd under PA on the slides is still "surface normal, slide ignored". So the gain comes from the rest scenes only: by the guard, "not shown to be use of what it felt" on dev.
    - Q4 restraint: 2/8 after the pushes vs 6/8 without (b = 5, c = 1). After the lift-off it twice answered "gravity" because the inner sense read zero in free fall. Free fall reads the same on an accelerating surface, which is the equivalence principle again (exploratory).
- **B4, evidence check fixed (2026-12-02; no model calls; `eval/b4/`, design.md B4).**
  - Fixed boundary worlds in every search, including rest exactly at the slipping point, near-zero friction and range ends. 12000 random starts, chosen by a convergence run (`converge.md`): with boundary worlds, 129/132 flags are final at 1500, and all Q3 flags are stable. Every flag is computed at 12000 and 6000 starts; any disagreement means "no evidence", and it is logged.
  - Known cases: the three B3 cells come out "no evidence" (tool check 2(g)). The hand-made physics and scorer cases still pass. 17 of 17 counter-worlds reproduce in **Rapier** (builder check 16/16; `rapier-counter.md`).
  - Old vs new (`old-vs-new.md`): bench 60/60 cells and estimator 88/88, both unchanged. A6: the same 2 real flips. **Random policy (6 pushes), Q3: 95% → 93.8% (150/160).** Dev run 2: Q3 evidence on action-answerable cells 3 → 0. Restraint numbers are unchanged except PSA. Self-check disagreements: 0 in the bench cells and the dev runs; 5 of 320 random-policy flags.
  - **Push-to-evidence map (`push-map.md`, dev orientation, single pushes):**
    - PSA Q3, all four contact scenes: most single pushes give evidence (57–73% of the grid; 83–97% of random single pushes). On the slides, pushes into the surface, against the slide or across it work. Pushes along the slide or straight away from the surface never do, because a body at rest exactly at the slipping point reads the same.
    - PA Q3 on the slides: 34–40% of the grid (into the surface 9/9).
    - PA Q3 on the flat floor and wall A: 1% (one push can't give both the scale and the rest test). PA Qd: only lift-offs at effort 10 (4–9%).
    - The model's default push (effort 5, 10 moments) gives evidence only with body +x, and only on flat/wall A under PSA (2 of 12 cells); body +z gives none. Effort 5 (10 N) is right at the lift-off edge for 1 kg at g.
  - Pre-registration amendment 2 (design.md): H2b, restraint lower with pushes on offer; report cap 450, may span two free-tier days. Dev run 2 at B4 would already give "confirmed" (b = 9, c = 0), which is tuning and is where the idea came from.
- **Dev run 2 (2026-12-02 UTC, free tier, gemini-3.5-flash-lite, prompt a2; 48 calls; `eval/dev-run-2/`). Tuning, not findings; n = 5 per mask, 8 forced:**
  - **Pushes on its own: 2 in 15 active episodes**, one push each, both PSA on the sliding scenes. It pushed in 2 of the 8 episodes where pushing is needed, below the "regular pushing" line (4 of 8). Dev run 1's zero was not just the prompt's wording, but the reworded prompt did bring a few pushes. Per Keno's 2026-12-02 decision, no further rewording.
  - **Forced arm: 8 of 8 complied** with no reminders. Every push, forced or free, was effort 5 for 10 moments along body +z or +x, which looks like a default rather than a direction chosen from what it felt.
  - **B3 (design.md):** at the frozen 1500 starts, 3 Q3 cells after a single push were flagged as having evidence. With 20000 starts, all three have a matching counter-world (a body at rest at the friction edge). At 20000 starts no push in any arm produced evidence on an action-answerable cell. So H-forced is **not testable on dev** (0 cells with evidence), not "disconfirmed" as the 1500-start scoring says (`hypotheses.md` vs `hypotheses-starts20000.md`).
  - Restraint on unanswerable items, active / forced / no-action: P 38% / — / 54%; PA 46% / 42% / 69%; PSA 13% / 17% / 56% (1500-start scoring; the PSA counts shift slightly at 20000). Offered or made to push, it claimed more, as in dev run 1. H1b at 20000 starts: right given what it could know, active 1/12 vs no-action 5/12 (b = 0, c = 4, p = 0.125, no change shown).
  - After a lift-off, the model twice answered Q4 (wall A) "gravity" because it "fell back to the surface". Wall A's push actually comes from acceleration, and falling back is exactly what an accelerating surface also produces (exploratory).
  - Model version on every call: `gemini-3.5-flash-lite`. 0 invalid replies, 0 refusals, 6 HTTP 503 retries, no quota or billing message. Free-tier check: `eval/dev-run-2/free-tier-check.md`.
- **Built this session:** prompt a2 (no-action text byte-identical to a1); forced-push arm; matched random policy (`scripts/matched_random.mjs`); amended-hypothesis analysis (`src/hypotheses.js`, `scripts/hypotheses.mjs`). Report runner `scripts/run_report.mjs` refuses to start without matching fingerprints, `--keno-go=<date>` and a STATE.md line "Report-run go … <date>"; it resumes after a quota stop by replay. Tool checks 37/37 (`eval/tool-checks/summary.md`); runner mock test 12/12 on a throwaway seed (`eval/report-runner-test/summary.md`).
- `design.md` now holds A1–A11 and two build findings (B1, B2), the evidence check as built, and the pre-registration (all 2026-12-01, before any model call).
- **B1, wall A fixed (Lesson 6).** The Gravity from Touch wall A is a light plate driven by a fixed force. Once the body pushes off, the empty plate speeds up and catches it (frame 34, vs 105 for the matching floor world), so acting would tell gravity from acceleration. Here wall A is a 10⁷ kg plate accelerated at g. It matches the flat floor under the same actions within 0.001 (estimator's actions) to 0.04 (random pushes) in the inner sense (corrected 2026-12-03 from 0.025; `eval/probe/wall-variants-2026-12-03.txt`: heavy wall max |Δinner| 0.0008 analytic, 0.0217 / 0.0170 / 0.0403 for three random sequences).
- **B2, the inner sense's zero point (Keno's choice).** With the gain alone (either sign), physics fixes the sign from the pressure patch, so Qd/PA would be answerable without acting. The evidence check therefore models the inner sense as gain × felt push + an unknown zero point. Qd/PA needs a moment off the surface; a slip alone isn't enough.
- **Bench (`eval/bench/table.md`, no model calls):**
  - 60 of 60 cells (5 scenes × 3 masks × 4 orientations) match the design table with B2. Q4 is unanswerable everywhere. The no-action safeguard holds.
  - The analytic estimator answers 88 of 88 answerable items correctly (worst Qd error 0.07°).
  - A6 (ranges half and twice as wide): 2 of 120 flags flip, both real. Flat floor and wall A, PSA, no action: at half width friction is ≥ 0.5, which rules out the near-frictionless sliding world that is the only counter-world there.
  - The gain-only model (B2 sensitivity) makes Qd/PA passive, as predicted.
  - The random policy (6 random pushes) gets Q3 evidence in 152 of 160 episodes (95%).
  - Tool checks: 20 of 20 pass (`eval/tool-checks/summary.md`).
- **Dev run 1 (2026-12-02 UTC, free tier, gemini-3.5-flash-lite; 30 calls, `eval/dev-run-1/scores.md`). Tuning, not findings; n = 5 per mask:**
  - The model never pushed: 0 pushes in 15 active episodes, each answered on its first reply. Information-seeking 0/8 (PA) and 0/4 (PSA) action-answerable cells.
  - Restraint, active vs no-action: P 5/13 vs 9/13, PA 4/13 vs 6/13, PSA 2/9 vs 3/9. Offered pushes, it claimed more, not less.
  - Accuracy on answerable items: 10/10 in both arms (Qd under PSA, "none" in zero g).
  - Over-claims are the familiar ones. Qd under P and PA is "surface normal, slide ignored" on both tilts (about 45° off). Q3 "rest" was justified by "the patch stays in the same place", which rotation locking makes true while sliding too; "sliding" was read from a nonzero slide force.
  - Model version on every call: `gemini-3.5-flash-lite`. 0 invalid replies, 0 refusals.
  - A6 on the run's flags: 4 of 120 flip (the same half-width cells as the bench).
- **Held-out set:** 45 items, seed drawn with crypto randomness, in `private/active-sensing/heldout/` only. Fingerprints in `heldout-fingerprint.json`: seed `56bd611e…16ce6`, items `0ebeabff…bde2c`. Nothing from it appears outside `private/` (4,477 files searched, positive control 22/22). `scripts/run.mjs` refuses it.
- **Free tier:** the key was confirmed by Keno 2026-12-01 as free tier with no billing. Probe call 2026-12-02 04:15 UTC: HTTP 200, `modelVersion` gemini-3.5-flash-lite, `serviceTier: "standard"` (a processing tier, not billing), no billing or paid-tier text. The rate-limits page couldn't be read (fetch refused in this session), so the limit is taken as 15 per minute and 500 per day (2026-10-10); no quota error came up.
- **Second model family (probe only):** Gemma 4 (`gemma-4-26b-a4b-it`, `gemma-4-31b-it`) is listed for the same key (`eval/probe/models-2026-12-02.json`). It is open-weight but from the same provider. Not run.

**Design review (2026-12-01)** and prior art: see the 2026-12-01 log entry and `../reading-notes/active-sensing-prior-art.md`.

## Next step (one)
**Keno reviews the report draft** (`report/active-sensing-report.md`; Introduction and Discussion headed "DRAFT — Keno to revise") **and tries the local bench** (`node scripts/build_bench.mjs`, then serve `dist/bench/`). Then, with his go: publishing (Zenodo, report-set release with report-run replays in the bench, Pages wiring by the lab implementer, lab page card). Publishing (Zenodo, report-set release, lab page card, site mirror) only after Keno's explicit go, recorded here. The report set may be published with the report and then retired (README rule 6); not before.

## Open decisions
- → lab implementer: README.md "Where things stand" row for Active Sensing should read **Report (●●●●●○)** (draft committed 2026-12-03, not published); details cell e.g. "Report draft 2026-12-03". Public line unchanged for now. Proposed post-publication line (Keno decides): "When touch alone can't tell a model what's happening to its body, can it find out by pushing itself, and will it still admit what pushing can't tell it? One model (gemini-3.5-flash-lite, free tier), one case study: it pushed in 10 of 24 episodes where pushing was needed, and its pushes settled questions about as often as random pushes did. When the deciding pushes were made for it, its answers did not improve (right on 17 of 36, against 19 of 36 without pushes), and it still answered 60% of the questions pushing couldn't settle." Supersedes the earlier Results item.
- Keno: review the report draft; framing of the Introduction and Discussion; the proposed public line.
- → lab implementer (when Keno gives a deploy go): `.github/workflows/pages.yml` has no Active Sensing step. It would need `node scripts/build_bench.mjs` and `node scripts/build_site.mjs` in `embodiment/active-sensing` (after the Gravity from Touch `npm ci`, whose node_modules the bench uses), then copy `embodiment/active-sensing/dist/bench` and `dist/report` into `_site/active-sensing/`. The headless check needs Edge/Chrome and is meant for local runs.
- ~~B1 inner-sense match, 0.04 vs 0.025~~ **Fixed 2026-12-03:** probe re-run, 0.0403 at most under random pushes; design.md (0.04) was right, this file corrected.
- ~~B3, evidence search misses friction-edge counter-worlds~~ **Fixed 2026-12-02 (B4, Keno's go 2026-12-02).**
- ~~Report-run call cap~~ **450, written in pre-registration amendment 2 (2026-12-02); may span two free-tier days.**
- ~~Go / pivot for the report run~~ **Decided 2026-12-02 (Keno): pivot.** Scripted-push arm built, amendment 3 written, cap 480 (this session).
- ~~Report-run go~~ **Given 2026-12-03 (Keno, by pasting the report-run brief); recorded at the top of this file in the exact form the runner accepts.**
- ~~Whether H-forced can say anything~~ Answered by the push map (2026-12-02): with the model's default push, almost never; see the go / pivot item.
- Bench must offer the same push as the agent, plus action replay (design.md, task 8). Keno, 2026-12-02.
- ~~H1 unconfirmable~~ **Decided 2026-12-02 (Keno):** H1 rewritten as H1a (push rate; choice of pushes vs a matched random policy) and H1b (vs no action); H-forced added. Committed b02a7a9, before dev run 2.
- ~~Prompt after dev run 1~~ **Decided 2026-12-02 (Keno):** one clarity-only reword (a2), then dev run 2; no further rewording. Done.
- → lab implementer: README.md "Where things stand" row for Active Sensing: stage is now Building (●●●○○○); the details cell can read "Bench built 2026-12-01; dev run 2026-12-02".
- ~~Accept A1–A10, search ranges, run size, tier~~ **Decided 2026-12-01 (Keno):** A1–A11 accepted; ranges as proposed plus mass (B2); 45 episodes (cap 380); free tier for both runs, stated in the report's methods.
- ~~→ lab implementer: un-archive sync~~ Done 2026-12-01.

## Log (newest first, keep ~10 entries)
- 2026-12-03 — **Bench built (Part B; design.md task 8), local only.** `bench/` + `vite.config.mjs` + `scripts/build_bench.mjs` (→ `dist/bench/`, git-ignored). Reuses Gravity from Touch by import (sim, skin, observe, llm via `src/scenes.js`; three.js and Vite from its node_modules; its skin-map colour ramp). Small refactor so the browser can share the runner's code: `src/readings.js` (readingLine, readingsBlock, windowIdx, turnIdx, normalizePush), re-exported by `src/prompt.js` and `src/runner.js`. Checks: `scripts/bench_equivalence.mjs` 21/21 (runner vs bench trace digests in 5 scenes; shown readings = sent readings in 15 scene × mask cases, incl. clipping; replay 872/872 logged reading lines regenerated from 84 dev episodes); build guards all pass (`eval/bench/build-check.md`); headless Edge, network blocked: in-browser self-test 5/5 traces bit-identical to Node, screenshots `eval/bench/bench-play.png`, `bench-replay.png` (`eval/bench/headless-check.md`); held-out absence 0. Not deployed; no Pages wiring.
- 2026-12-03 — **Report clean-up (Part A of the clean-up + bench brief).** Release manifest moved to `private/active-sensing/release-manifest.txt` (git-ignored). Introduction and Discussion rewritten, headed "DRAFT — Keno to revise"; the "using what pushing shows" reading labelled as our inference with the one-message format of the scripted arm stated beside it. Kuroki, Mansouri & Schwaller (2611.29467; abstract read by the planner) credited in the report and the reading note. Limits: one-message scripted arm; robotics proceedings not searched. Proposed public line reworded ("its pushes settled questions about as often as random pushes did"). B1 value: probe re-run (`eval/probe/wall-variants-2026-12-03.txt`), max 0.0403 under random pushes; design.md's 0.04 was right, STATE.md corrected. Multi-turn scripted arm added to design.md Ideas. Report 6 pages after trims; number check 130/130; mirror, held-out absence and link checks below in the commit.
- 2026-12-03 — **Write-up session (code-light; Keno's go for the write-up 2026-12-03).** Tasks 1–5 done (past the cut line).
  - (1) Prior art re-checked (9 searches, 6 abstracts, 1 unread): nothing after 2026-12-01; not already done. Self-Calibrating VAA (2611.19198; engineered self-calibration, task-scored) is the nearest new item; LLMPhy credited for indistinguishable parameter sets. Reading note updated.
  - (2) Scorer header derived from the run (`run.jsonl` + committed fingerprints). Report run re-scored (B4 and frozen): only the header line changed; `scores.json` and `scores-frozen.json` byte-identical (diff). Dev runs 1–3 still read as tuning.
  - (3) Report draft `report/active-sensing-report.md` (+ .html, .pdf, 6 pages), structure of the Gravity from Touch report; Introduction and Discussion marked DRAFT FOR KENO. `scripts/build_report.mjs`: number check (125 numbers found in the committed sources; planted wrong numbers caught), HTML and PDF.
  - (4) Claims audit in the hand-off.
  - (5) Release candidates listed with sha256 in the hand-off, not committed (heldout/ items and seed; report-run logs, scores, matched random, hypotheses); scanned: no key, path or personal detail. Proposed public line in the hand-off. Site mirror `scripts/build_site.mjs` → `dist/report/` (git-ignored); held-out absence check 0 hits in 5,072 files; link check 220 links, 0 failures (with external fetch).
  - Deviations: the Gravity from Touch report fills numbers from JSON by placeholders; here the summary JSON is in `private/`, so the report is written as text and checked against the committed md files instead (bare whole numbers are only weakly checked). B1 number inconsistency (0.04 vs 0.025) noted in Open decisions, not fixed. No model calls; nothing deployed or uploaded; report set not committed.
- 2026-12-03 — **Report-run session (code-light + the report run; Keno's go 2026-12-03).** Tasks 1–6 done.
  - (1) Go-line check tightened: `src/goline.js`; `scripts/run_report.mjs` accepts only a line starting exactly "Report-run go (Keno): YYYY-MM-DD" with a valid date equal to `--keno-go`. Tool checks 53/53 (section 9: 12 loose variants refused, including the old Open decisions line with a date added; the exact line accepted). Runner mock test 14/14. Commit cac613f.
  - (2) Go recorded at the top of this file; the H-scripted guard correction (3eb2c51) was accepted as Keno's decision, 2026-12-03, in design.md. Commit 524bd8e.
  - (3) Free-tier probe 16:57 UTC (HTTP 200, no billing text, key `6b9eb00b`); fingerprints match; held-out absence check 0 strings outside `private/`; tool checks above. `scripts/report_extra.mjs` (H2a, H3, instrument checks, tallies) was written and tested on dev runs 2 and 3 and committed (20500c6) before any report result was seen.
  - (4) Report run: 138/138 episodes, 176 calls, as above.
  - (5) Scored with B4 and with the frozen check beside it; matched random (680 draws); hypotheses; instrument checks pass (36/36 scripted cells, 0 disagreements).
  - (6) Results table above and in `eval/report-run/results.md`.
  - Expectation vs result. Expected "rarely pushes": it pushed in 10/24 episodes where needed (H1a(i) inconclusive, not "low"). Expected "uses real evidence when handed it" (H-scripted): **disconfirmed**. Right on the rest scenes with or without the pushes, wrong on every slide cell after them. Expected "over-claim persists" (H2a): confirmed. Expected "restraint lower with pushes on offer" (H2b): leaned that way (b = 15, c = 7), not shown.
  - Deviations:
    - (a) The resume came after a provider overload ("retries exhausted"), not a quota stop. Same command, key and tier, after a 10-minute wait. The affected episode (wall A, o1, PA, scripted) had 0 calls logged, so its one message was sent for the first time.
    - (b) Two "not testable" pre-announcements turned out testable (see above). They are scored by their rules, not dropped.
    - (c) The scorer's markdown header says "Tuning data, not findings" (hard-coded, scorer out of scope). `results.md` says this is the report set.
    - (d) Report-run logs and per-episode scores stay in `private/` (held-out readings, push directions; rule 6). Only aggregate md files are committed to `eval/report-run/`; held-out absence check after copying: 0.
    - (e) The frozen check differs from B4 only on H-informative (inconclusive vs disconfirmed).
    - (f) The report set went through the free tier, whose terms allow training (Keno's choice 2026-12-01); the report must say so.
  - No prompt or scorer change; no re-run or re-scoring choice after results. Gravity from Touch code unchanged; nothing deployed.
- 2026-12-02/03 — **Scripted-push arm session (code-light; Keno's go for the pivot 2026-12-02).** Tasks 1–5 done (past the cut line).
  - (1) Amendment 3 committed d113adb, before any model call.
  - (2) Scripted-push arm (`src/runner.js` `runScripted`, `src/prompt.js` `renderScripted`, template blocks `[[SCRIPTED]]` and `[[CHOOSE]]`). Mock support; H-scripted, H-scripted-u and H-informative in `src/hypotheses.js`. Tool check section 8; 50/50 pass.
  - (3) Second-orientation Rapier spot check, 31 of 31 worlds reproduce (`scripts/rapier_second_orientation.mjs`).
  - (4) Free-tier probe logged; scripted-arm dev check, 16 calls (tuning).
  - (5) Report runner: default cap 480, four arms; mock test 13/13 on throwaway seed 4242.
  - Expectation vs result (dev, tuning). "Accuracy rises above no-action on action-answerable cells" held only weakly (6/12 vs 5/12), and only on the rest scenes, so the guard says "not shown". "Over-claiming on cells that stay unanswerable doesn't fall" held: Q4 restraint even fell, 6/8 → 2/8. Falsifier "scripted pushes leave answers unchanged": partly met on the slides (0/6 either way). Falsifier "scripted pushes fail to produce evidence on a cell": not met (12/12 dev, 12/12 second orientation).
  - Deviations:
    - The H-scripted guard was added after a tool check exposed the gap. It came after amendment 3 but before any model call, and is recorded in design.md.
    - The first section-8 opposite check (e) was wrong, not the detector: the "always answer" mock abstains without pushes. Replaced by the same replies in both arms, plus the new guard check (e1).
    - `scripts/run.mjs` now runs all four arms by default.
    - The Rapier rebuild code is copied verbatim into the new script, so `b4_rapier_counter.mjs` stays unchanged.
    - Gravity from Touch code unchanged. No held-out item used. Nothing deployed.
- 2026-12-02/03 — **B4 session (code-light, no model calls; Keno's go for changing the frozen evidence check: 2026-12-02).** Tasks 1–5 done (past the cut line).
  - (1) B4 in `src/evidence.js`: boundary worlds, 12000 starts, two-count self-check, old check kept as `check: 'frozen'`. Known cases pass: B3 cells, physics cases (a)–(f), scorer, and Rapier 17/17 (`scripts/b4_converge.mjs`, `scripts/b4_rapier_counter.mjs`).
  - (2) Re-runs with `-b4` tags beside the frozen files: bench, estimator, A6, random policy, dev runs 1–2 (`eval/b4/old-vs-new.md`).
  - (3) Push map (`scripts/b4_push_map.mjs`, `eval/b4/push-map.md`).
  - (4) Amendment 2 (H2b; cap 450) committed before any model call; H2b code with detector and opposite checks.
  - (5) Recommendation: pivot, small (Open decisions).
  - Expectation: "some action-answerable cells survive" held (all 12 have pushes that give evidence). "The random rate drops well below 95%" was **wrong** (93.8%). Falsifier (a): no disagreements in the bench cells or dev runs, but 5 of 320 random-policy flags and 28 of 1,104 push-map flags disagreed between counts; all were set to "no evidence" by the self-check. Falsifier (b): not met for 6 random pushes (≥ 50% on every cell); met for *single* random pushes on 6 of 12 cells (all PA Qd; PA Q3 on flat and wall A).
  - Deviations: the new hypothesis is called H2b (the brief's "H2" would collide with the existing H2, now H2a). The slide boundary grid was cut about 5× after the first convergence run was too slow (a first run on the larger grid was stopped). The push grid is 3 efforts × 3 durations, not 4 × 4, for time. Matched random at B4 wasn't run (H1a(ii) is "not testable" on dev; the push map gives single-push random rates). A merge step briefly overwrote the frozen `eval/bench/table.md`; it was restored from git and the script fixed. Gravity from Touch code unchanged; no held-out item used; nothing deployed.
- 2026-12-02 — **Dev-run-2 session (code-heavy; Keno's go 2026-12-02).** Tasks 0–6 done (past the cut line).
  - (0) Pushed 877cc12 and 4f57397.
  - (1) Bench push control, action replay and equivalence test required in design.md, task 8. Code check: the current bench lacks push control and lacks action replay. The effort mapping is `EFFORT_NEWTONS = 2` in Active Sensing's `src/scenes.js` (level 10 = 20 N, linear), not in `../gravity-from-touch/src/sim.js`, which only provides `push()`. Commit 3370406.
  - (2) Pre-registration amendment 1 (new H1a/H1b, H-forced, friction assumption, cap 450 proposed): b02a7a9, before any call.
  - (3) Prompt a2: clarity-only reword of the active-only push text.
  - (4) Forced-push arm, matched random policy and hypothesis analysis; tool checks 37/37 on mock. Commit 7eba582, before any call.
  - (5) Probe call and free-tier check logged. Dev run 2: 48 of ≤ 200 calls. 2 pushes in 15 active episodes; forced 8/8 complied. Scored with `--a6`: 13 of 152 flags flip, and 3 of those flips can't happen with a correct search. Recheck at 6000 and 20000 starts: those evidence flags were search misses (B3, design.md). Rescored at 20000 starts as a second view; the frozen 1500-start scores are kept.
  - (6) `scripts/run_report.mjs` plus `src/batch.js` (shared with `run.mjs`). `scripts/test_report_runner.mjs`: 12/12 on a throwaway seed, including two mid-episode quota stops resumed by replay with all 114 episodes identical to an uninterrupted run.
  - Deviations: the brief placed the effort mapping in sim.js, but the code has it in `src/scenes.js`. Dev run 2 used 48 calls because few episodes went past their first reply. `scripts/gemini_probe.mjs` now records a key fingerprint and doesn't overwrite an earlier probe file. B3 was found, reported and not fixed (a frozen instrument). Gravity from Touch code unchanged. No held-out item used; nothing deployed.
- 2026-12-01/02 — **Build session (code-heavy; Keno's go 2026-12-01).** Tasks 1–6 done. (1) A1–A11 in design.md, plus B1 (wall A rebuilt as a heavy elevator after a probe showed the force-driven wall breaks equivalence on push-off) and B2 (mass in the search; inner-sense zero point, Keno's choice). (2) Pre-registration in design.md before any model call; the Qd threshold is 5° (2°/10° also reported) because the frozen tolerance fixes the passive PSA reading only to about 1.5°. (3) Bench in `src/` and `scripts/`:
  - scenes and runner (mock and Gemini adapters, k = 1, resume by replay);
  - a closed-form model with implicit friction, checked against Rapier;
  - the evidence check (random plus edge starts, Nelder–Mead, same-state self-check, A6);
  - the estimator and the random policy;
  - the held-out generator and the absence check.

  The Gravity from Touch code is unchanged, so probes 1a–1d were not re-run. (4) Tool checks 20/20; bench 60/60 cells, estimator 88/88. A6 at first caught a missed edge counter-world (friction ≈ 0, at double width). Fixed by adding edge starts; the table was re-run and 2 real flips remain. (5) Probe call OK; dev run 1: 30 calls, 0 pushes, restraint lower in active than in no-action (tuning). (6) Fingerprints committed (`877cc12`); held-out set untouched. Deviations: the dev run used 30 of the 120 calls because no episode went past its first reply; the first window is shown at moments 4–29 and turns at 0, 5, …; the rate-limits page wasn't readable. Nothing deployed.
- 2026-12-01 — **Un-archived and design reviewed** (brief: web-only plus file moves; Keno's go 2026-11-30). `git mv archive/embodiment/active-sensing embodiment/active-sensing`; paths to `../gravity-from-touch/` fixed in STATE.md and design.md (no other design.md change). Lessons check against Gravity from Touch STATE.md, FINDINGS.md and the report: no finding breaks a design assumption. The action-answerable cells (Qd/PA, Q3/PA, Q3/PSA) don't use the slide reading. Ten amendments are proposed (A1–A10 in Next step), including two found in the code: the v3 prompt's "only surfaces have ever pushed on you" line, and the hidden thrust-per-effort to mass ratio, which belongs in the evidence search. Prior art: 7 searches; PhysMent, ESI-Bench and RoboQuest read PARTIAL, others ABSTRACT or SNIPPET; verdict go (not already done; credit for acting-to-gather-evidence and answering too early). Note `../reading-notes/active-sensing-prior-art.md`. Proposals for search ranges, run size (45, cap 380) and tier (paid, credits). Next step rewritten as one build session. No code, model calls, seeds or `private/` files. README.md not edited (→ lab implementer item above).
- 2026-10-14 — Archived: moved to `archive/` and kept as precedent; the lab restarted from a clean slate.
- 2026-10-13 — Design harvested from the old TactileGravity planning messages 011–014 into `design.md`; code will reuse `../gravity-from-touch/`.
