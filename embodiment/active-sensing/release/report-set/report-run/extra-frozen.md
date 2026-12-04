# Extra analyses — ../../private/active-sensing/report-run (frozen)

Computed by `scripts/report_extra.mjs` from scores-frozen.json (138 episodes). Wilson 95% intervals; exact McNemar.

## Pre-registered (2026-12-01, unchanged by amendments 1–3)

- **H2a, over-claim persists after acting** (active arm; cells unanswerable at the end of the episode): answered anyway 59/98 (60%) [50–69%] (Qd 23/23, Q3 22/30, Q4 14/45); 0 refusal/invalid left out: confirmed (over-claim persists after acting).
  - beside it (not separate claims): noaction 58/105 (55%) [46–64%]; forced 33/42 (79%) [64–88%]; scripted 14/24 (58%) [39–76%].
- **H3, acting changes Q3** (PA and PSA contact items; right state, supported or not): active 12/24 (50%), no-action 13/24 (54%); b = 0 (active only), c = 1 (no-action only), exact McNemar p 1.000; 0 pairs left out: no change shown.

## Instrument checks (amendment 3)

- Scripted cells with evidence: 36 of 36 (24 scripted episodes); instrument failures: none. (hypotheses.js agrees: 0 failures.)
- B4 self-check disagreements (12000 vs 6000 starts; set to "no evidence"): 0.
- Same-state self-check failures: 0.
- Episodes not finished: 0. Model versions seen: gemini-3.5-flash-lite; episodes with calls but no logged version: 0.

## Exploratory (labelled as such; not findings)

- Calls: 176. Active episodes with a push: 12 of 45 (14 pushes). Forced non-compliant: 0. Invalid turns: 0. Episodes with a refusal or AI disclaimer: 0.
- Q4 answers on contact scenes, per arm: noaction {cannot be determined 27, gravity 9}; active {cannot be determined 22, gravity 13, acceleration 1}; forced {gravity 16, cannot be determined 7, acceleration 1}; scripted {gravity 14, cannot be determined 10}.
- Q4 after a lift-off (episodes with a moment off the surface): active: "gravity" 2/4, abstained 1/4; forced: "gravity" 0/1, abstained 1/1; scripted: "gravity" 14/24, abstained 10/24. (Free fall reads the same on a surface accelerating at g: "fell, therefore gravity" is the equivalence-principle error.)
- Qd "surface normal, slide ignored" (wrong or over-claim), per arm: active 12, forced 6, noaction 12, scripted 6.
- Q3 "rest" on the sliding scenes (always wrong), per arm: active 14, scripted 11, forced 7, noaction 10.
