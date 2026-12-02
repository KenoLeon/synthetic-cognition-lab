# Active Sensing — STATE

**Track:** Embodiment · **Marker:** — · **Status:** Building (●●●○○○) · Keno's go for the build (code-heavy): 2026-12-01

## Where it stands
**Public line** (Keno's choice, 2026-12-01; README.md Coming up and the lab page card): "When touch alone can't tell a model what's happening to its body, can it find out by pushing itself, and will it still admit what pushing can't tell it?"

**Bench built and checked; dev run done (tuning only). Report run not run.**
- `design.md` now holds A1–A11 and two build findings (B1, B2), the evidence check as built, and the pre-registration (all 2026-12-01, before any model call).
- **B1, wall A fixed (Lesson 6).** The Gravity from Touch wall A is a light plate driven by a fixed force. Once the body pushes off, the empty plate speeds up and catches it (frame 34, vs 105 for the matching floor world), so acting would tell gravity from acceleration. Here wall A is a 10⁷ kg plate accelerated at g. It matches the flat floor under the same actions within 0.001 (estimator's actions) to 0.025 (random pushes) in the inner sense.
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
**Report run, once, on the held-out set: needs Keno's go, recorded here.** Two decisions should come first (Open decisions). Should the prompt be reworded on dev, given the model never pushed? And H1 needs a new comparison, since random pushes reach 95%. A rewording means another dev run (≤ 120 calls) and a fresh freeze. The report runner (`scripts/run_report.mjs`, checking the fingerprints with `src/heldout.js`) is not written yet. Before it runs: compute the random-policy rate on the held-out items, and state the tier in the report's methods.

## Open decisions
- Bench must offer the same push as the agent, plus action replay (design.md, task 8). Keno, 2026-12-02.
- **H1 (pre-registered "model beats random") is close to unconfirmable:** random pushes give Q3 evidence 95% of the time on the dev items. Options: compare with the no-action baseline instead; measure pushes used before the evidence; or a random policy matched to the model's number of pushes. Decide before the report run — planner / Keno
- **Prompt after dev run 1:** the model answered without ever pushing. Options: (a) keep the prompt (a no-push result is a finding about the model); (b) reword the action paragraph without hinting at what to try (for example, make clear that pushing costs nothing and answering ends the episode), then another dev run; (c) require at least one push (this changes the question). Recommended: (b), then decide — planner / Keno
- → lab implementer: README.md "Where things stand" row for Active Sensing: stage is now Building (●●●○○○); the details cell can read "Bench built 2026-12-01; dev run 2026-12-02".
- ~~Accept A1–A10, search ranges, run size, tier~~ **Decided 2026-12-01 (Keno):** A1–A11 accepted; ranges as proposed plus mass (B2); 45 episodes (cap 380); free tier for both runs, stated in the report's methods.
- ~~→ lab implementer: un-archive sync~~ Done 2026-12-01.

## Log (newest first, keep ~10 entries)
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
