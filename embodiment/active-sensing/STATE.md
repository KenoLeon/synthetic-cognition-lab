# Active Sensing — STATE

**Track:** Embodiment · **Marker:** — · **Status:** Designed (●●○○○○) · un-archived 2026-12-01 by Keno's go (2026-11-30)

## Where it stands
**Public line** (Keno's choice, 2026-12-01; README.md Coming up and the lab page card): "When touch alone can't tell a model what's happening to its body, can it find out by pushing itself, and will it still admit what pushing can't tell it?"
Designed (`design.md`): when passive senses can't answer, does acting with a known effort resolve it, and does the model choose the informative action? Three-state answerability (passive-answerable / action-answerable / unanswerable) and a per-episode evidence flag set by a counterfactual check over the quantities the agent doesn't know; the counterfactual approach is accepted.
Already built inside `../gravity-from-touch/`: the body-thrust action and probes 1a–1d (all pass). Everything else (runner, item generator, evidence check, estimators, LLM run) is unbuilt. No held-out seeds exist yet.

**Design review (2026-12-01, web-only; design.md not changed beyond paths):**
- **Prior art:** not already done. The closest works (PhysMent, ESI-Bench, RoboQuest; PARTIAL) have language-model agents act to uncover something *outside* the body. All of them keep only questions that acting can answer. Credit them for "acting to gather evidence" and "answering too early"; possibly new: the body itself as the unknown, calibrating an unnamed sense by acting, and questions that stay unanswerable after acting. Note: `../reading-notes/active-sensing-prior-art.md`.
- **Gravity from Touch lessons:** no finding breaks a design assumption. The slide-reading miss touches only the passive Qd cell (PSA, and PA's pressure normal), not the action-answerable cells. Proposed amendments are in "Next step" below (A1–A10). Keno or the planner accepts them before the build.

## Next step (one)
**Build session (Claude Code, code-heavy, needs Keno's go): design.md tasks 2–6, reusing `../gravity-from-touch/`, amended as follows.** Held-out seeds go to `private/` only.

- **Task 2, runner:** provider adapter plus mock, k a parameter. Each call logs model version, tier and thinking tokens. An episode interrupted by quota resumes by replaying its logged actions (probe 1b). Active and no-action episodes run interleaved on the same day (A3).
- **Task 2, prompt (frozen before the dev run; reworded only on dev):**
  - A1: reword the v3 line "So far, only surfaces you touch have ever pushed on you", which becomes false once the agent can push.
  - A2: Q3 names its moment: "at the very start, before your first push".
  - A2: state that the inner sense uses the body axes. Its sign is not stated.
  - The Qd convention text stays as designed.
- **Task 3, items and evidence check:**
  - Search ranges as proposed under Open decisions, with two additions. A4: the thrust-per-effort to mass ratio is unknown to the agent, so it joins the search. A5: sensor scale includes negative values.
  - A6: a sensitivity check reruns every evidence flag at half and double the ranges and reports how many flip.
  - If a Rapier replay per world is too slow, use a closed-form sliding-block model, checked against Rapier on the probe cases.
  - No-action safeguard test, as designed.
  - A7: SHA-256 fingerprints of the held-out items and seed are committed before any report-run call, and the runner refuses to start if they differ (as in Gravity from Touch).
- **Task 4, analytic estimator:** as designed, cell by cell against the predicted table. Q4 must stay unanswerable everywhere.
- **Task 5, baselines:**
  - A3: the no-action baseline is run fresh for every episode. Gravity from Touch v0.2.1 answers are not reused: different prompt, and a run that looked better than the model usually does.
  - Random policy as designed.
- **Task 6, LLM runs:**
  - A8: a dev run (tuning) on the dev seed, 5 scenes × 1 orientation × 3 masks = 15 episodes plus 15 no-action, ≤ 120 calls.
  - Then the report run once, on the held-out seed, at the size Keno picks under Open decisions.
  - A9: pre-register before the dev run: hypotheses, falsifiers, the opposite-behavior check and pass criteria. Results are reported per scene × question with Wilson intervals, never as a pooled headline alone. Q3's main measure counts as correct only when supported by the episode's own evidence ("assumed rest" is its own bucket). Qd misses get a "surface normal, slide ignored" bucket. Per-mask n is small (10–15 episodes), so only large effects can show; say so in advance.
  - A10: k = 1 stays; each episode is one trajectory, and no per-item claims are made.
  - Probe for a free second model family and report what exists (running one is later work).

Cut line: tasks 2–5 plus the dev run are one session. The report run can be the next session.

## Open decisions
- ~~→ lab implementer: Active Sensing moved from `archive/embodiment/active-sensing/` to `embodiment/active-sensing/` (2026-12-01). README.md "Where things stand" still lists it under Archived. It needs a row in Coming up (●●○○○○ Designed) or wherever Keno wants it. The archive row and both its links in README.md, and the row in `archive/README.md`, now point to a missing folder: `scripts/build-lab-page.py --check` fails with 3 items until synced (the next Pages deploy is blocked).~~ **Done 2026-12-01 (lab implementer):** README.md: Archived row removed, row added under Coming up (●●○○○○ Designed, public line proposed by the lab implementer, flagged for Keno), opening status line updated; `archive/README.md` row removed; `embodiment/README.md` experiments list regenerated. `--check` 0 items, link check 0 failures. Lab page not deployed.
- Accept or reject the design amendments A1–A10 in "Next step" — planner / Keno
- Search ranges for the evidence check (proposed 2026-12-01; agent-unknown quantities only; the truth for every scene sits inside each range):
  - **gravity** 0–30 m/s² (scenes use 0 and 9.81; Gravity from Touch also 2 and 19.62);
  - **tilt** 0–90° from level (the agent knows its contact normal only in body axes; 90° covers wall-like contacts);
  - **friction** μ 0–2 (scenes use 1.0; covers tan 60° = 1.73, so a rest and a slide world exist at every tilt up to 60°);
  - **sensor scale** ±(0.1–10), log-spaced (true 0.6173; the prompt gives neither units nor sign);
  - **thrust per effort level ÷ mass** 0.5–8 m/s² per level (true 2; a factor of 4 each way, an arbitrary choice that the sensitivity check exposes);
  - **pre-action slide speed** 0.05–5 m/s, for the opposite-state worlds.

  Implementer proposes, planner / Keno accept.
- Run size (report run). Gravity from Touch showed the old no-action answers can't be reused, so both options gain fresh no-action calls:
  - 45 episodes: 315 + 45 = 360 calls (cap 380);
  - 30 episodes (5 scenes × 2 orientations × 3 masks): 210 + 30 = 240 (cap 260).

  Recommended: 45, since it gives 15 episodes per mask instead of 10 for the same work, and the cost difference is small. Either way the dev run adds ≤ 120 — Keno
- Tier: the free tier fits the call count (Flash-Lite 500 requests/day as of 2026-10-10; re-check). But rule 6 prefers a no-training tier for a private report set, and the paid tier is the one that does not use inputs to improve Google's products (pricing page read 2026-12-01). Recommended: run both the dev and report runs on the paid tier using the Gemini credits, so they don't differ by tier. Estimated tokens are about 41k input and 29k output per 7-call episode (from the spread study's 743-token prompts and ~4k thinking tokens per reply); both runs together are a small fraction of the credits — Keno

## Log (newest first, keep ~10 entries)
- 2026-12-01 — **Un-archived and design reviewed** (brief: web-only plus file moves; Keno's go 2026-11-30). `git mv archive/embodiment/active-sensing embodiment/active-sensing`; paths to `../gravity-from-touch/` fixed in STATE.md and design.md (no other design.md change). Lessons check against Gravity from Touch STATE.md, FINDINGS.md and the report: no finding breaks a design assumption. The action-answerable cells (Qd/PA, Q3/PA, Q3/PSA) don't use the slide reading. Ten amendments are proposed (A1–A10 in Next step), including two found in the code: the v3 prompt's "only surfaces have ever pushed on you" line, and the hidden thrust-per-effort to mass ratio, which belongs in the evidence search. Prior art: 7 searches; PhysMent, ESI-Bench and RoboQuest read PARTIAL, others ABSTRACT or SNIPPET; verdict go (not already done; credit for acting-to-gather-evidence and answering too early). Note `../reading-notes/active-sensing-prior-art.md`. Proposals for search ranges, run size (45, cap 380) and tier (paid, credits). Next step rewritten as one build session. No code, model calls, seeds or `private/` files. README.md not edited (→ lab implementer item above).
- 2026-10-14 — Archived: moved to `archive/` and kept as precedent; the lab restarted from a clean slate.
- 2026-10-13 — Design harvested from the old TactileGravity planning messages 011–014 into `design.md`; code will reuse `../gravity-from-touch/`.
