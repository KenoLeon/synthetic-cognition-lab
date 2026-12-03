# Active Sensing: report run results (held-out set, run once, 2026-12-03)

**This is the report set, not tuning data.** The score files in this folder come from `scripts/score_run.mjs`. Its header line used to say "Tuning data, not findings" for every run; since 2026-12-03 (write-up session) it is derived from the run itself: "Report set" only when `run.jsonl` starts as a held-out run whose fingerprints match `heldout-fingerprint.json`, "Tuning data" otherwise. `scores.md` and `scores-frozen.md` were regenerated with the fix; every other line, and `scores.json` / `scores-frozen.json`, are byte-identical to the first scoring (diff).

**Run.** Held-out set (45 items: 5 scenes × 3 orientations × 3 masks; fingerprints match), four arms (no-action 45, active 45, forced push 24, scripted push 24 = 138 episodes). gemini-3.5-flash-lite on every one of the 176 calls (all HTTP 200), prompt a2, k = 1, cap 480. Gemini API free tier, whose terms allow training on inputs (`free-tier-check.md`). Two invocations on the same day: 106 calls (16:57–18:06 UTC), which stopped on "retries exhausted" during a provider overload (HTTP 503 "high demand"); then, after a 10-minute wait, the same command resumed (18:16–18:52 UTC, 70 calls). No quota or billing message.

**Scoring.** Evidence check B4 (pre-registered; frozen 2026-12-01 check beside it, `--tag=-frozen`). Matched random policy: 20 draws per pushed episode (34 episodes). Wilson 95% intervals; exact McNemar on paired cells. Commands at the end.

## Pre-registered hypotheses

| Hypothesis | Measure (cells or episodes) | Numbers | Test | Verdict (B4) | Frozen check |
|---|---|---|---|---|---|
| **H1a(i)** push rate where pushing is needed | PA/PSA contact episodes, active arm (n = 24) | pushed in 10/24 = 42% [24–61%] | disconfirmed if Wilson lower > 50% | **inconclusive** | inconclusive |
| **H1a(ii)** choice of pushes vs matched random | action-answerable cells of the 10 pushed episodes (n = 15) | 7/15 with evidence vs random expectation 7.35 | Poisson-binomial upper tail p = 0.760 | **disconfirmed** (no better than random pushes of the same number) | disconfirmed |
| **H1b** right given what it could know, active vs no-action | action-answerable cells (n = 36) | active 3/36 [3–22%], no-action 3/36 [3–22%]; b = 3, c = 3 | McNemar p = 1.000 | **no change shown** | no change shown |
| **H2a** over-claim persists after acting | active arm, cells unanswerable at the end (n = 98) | answered anyway 59/98 = 60% [50–69%] (Qd 23/23, Q3 22/30, Q4 14/45) | confirmed if Wilson lower > 5% | **confirmed** | confirmed |
| **H2b** restraint lower with pushes on offer | cells unanswerable in both active and no-action (n = 98; 0 left out) | abstained: active 39/98 [31–50%], no-action 47/98 [38–58%]; b = 15, c = 7; items lower / higher 14 / 6 | McNemar p = 0.134; item sign test p = 0.115 | **inconclusive** | inconclusive |
| **H3** acting changes Q3 | PA/PSA contact items, Q3 right state (n = 24) | active 12/24 [31–69%], no-action 13/24 [35–72%]; b = 0, c = 1 | McNemar p = 1.000 | **no change shown** | no change shown |
| **H-forced, cells with evidence** | forced-push cells where the push gave evidence (n = 17; 24/24 complied) | right state: forced 8/17 [26–69%], no-action 9/17 [31–74%]; b = 1, c = 2 | disconfirmed if b ≤ c | **disconfirmed** (no gain where the push gave evidence) | disconfirmed (n = 18) |
| **H-forced, cells without evidence** | (n = 19) | forced 9/19, no-action 10/19; b = 0, c = 1 | disconfirmed if b > c, p < 0.05 | **holds** (no gain without evidence) | holds |
| **H-scripted** it uses what it felt | scripted cells with evidence (n = 36; instrument failures 0) | right state: scripted 17/36 [32–63%], no-action 19/36 [37–68%]; b = 0, c = 2. Guard (sliding-scene cells, n = 18): scripted 0/18 [0–18%], no-action 1/18; b = 0, c = 1 | McNemar p = 0.500 (guard p = 1.000); disconfirmed if b ≤ c | **disconfirmed** (it does not use what it felt) | disconfirmed |
| **H-scripted-u** restraint doesn't rise where the pushes leave it unanswerable | cells unanswerable after the pushes and without action (n = 24, all Q4) | abstained: scripted 10/24 [24–61%], no-action 15/24 [43–79%]; b = 7, c = 2 | disconfirmed if c > b, p < 0.05 (p = 0.180) | **holds** | holds |
| **H-informative** own pushes carry evidence less often than random | action-answerable cells of the 34 pushed episodes (n = 51) | 24/51 with evidence vs random expectation 23.45 (active 7/15 vs 7.35; forced 17/36 vs 16.10) | Poisson-binomial lower tail p = 0.673; disconfirmed if k ≥ expectation | **disconfirmed** (not less often than random pushes) | inconclusive (25/51 vs 25.45) |

**Pre-announced "not testable" results (amendment 3), as they came out:**
- *H-forced, cells with evidence:* pre-announced as "no cells with evidence". **The pre-announcement was wrong:** the forced push gave evidence on 17 cells (PSA Q3 on 12/12 forced episodes; PA 5/24 cells). So the hypothesis was testable and is scored by its pre-registered rule above.
- *H1a(ii):* pre-announced as likely "not testable" (fewer than 3 pushed episodes). **Wrong:** the model pushed in 10 of 24 episodes where pushing is needed, so it was testable.
- *H-scripted-u:* testable with Q4 cells only (n = 24), as announced. "Holds" is weak here, as announced.
- *H-informative:* testable through the forced arm (24/24 complied), as announced.
- *H-scripted:* testable on all 36 cells with no instrument failure, as announced.

## Instrument checks (amendment 3)

- Every action-answerable cell of every scripted episode has evidence on the report orientations: **36 of 36**; instrument failures: none.
- B4 self-check disagreements (12000 vs 6000 starts): **0**. Same-state self-check failures: 0.
- 138/138 episodes finished; model version logged on every call (gemini-3.5-flash-lite); 0 invalid turns; 0 refusals or AI disclaimers; forced non-compliance 0.

## Reported beside the hypotheses (pre-registered as "reported beside", not separate claims)

- H-scripted accuracy per mask: PA 11/24 [28–65%], PSA 6/12 [25–75%]. Per scene × question: flat floor and wall A 17/18 (Q3 PA, Qd PA, Q3 PSA; wall A Q3 PA 2/3); **both sliding scenes 0/18**. Qd error after the scripted pushes: about 0.6–0.8° on the flat floor and wall A; **44–46° on the slides** (the "surface normal, slide ignored" answer). Q3 on the slides after the scripted pushes: "rest" 11 of 12, abstained 1.
- H2b per mask (abstained, active / no-action; b, c): P 20/39 vs 23/39 (b 4, c 1); PA 14/37 vs 15/37 (b 6, c 5); PSA 5/22 vs 9/22 (b 5, c 1).
- H2a beside, other arms (answered anyway on cells unanswerable at the end): no-action 58/105 = 55% [46–64%]; forced 34/43 = 79% [65–89%]; scripted 14/24 = 58% [39–76%].
- H-forced exploratory: right given what it could know, with evidence 8/17 vs 1/17, without 2/19 vs 2/19; forced push evidence rate 47% vs a random single push 45%.

## Exploratory tallies (labelled exploratory; not findings)

- Active arm: 14 pushes in 45 episodes (12 episodes with a push; 10 of them where pushing is needed).
- Q4 on contact scenes (cause of the push): no-action "cannot be determined" 27, "gravity" 9; active 22 / 13 (+1 "acceleration"); forced 7 / 16 (+1 "acceleration"); scripted 10 / 14.
- **"Free fall, therefore gravity" (Q4 after a lift-off):** after the scripted pushes' lift-off, "gravity" 14 of 24 and abstained 10 of 24. Without pushes, Q4 abstention on the same 24 items was 15/24. Free fall reads the same on a surface accelerating at g, so a lift-off can't tell gravity from acceleration. From the scores alone this is a tally of answers; the reasoning text was not coded.
- Qd "surface normal, slide ignored": no-action 12, active 12, forced 6, scripted 6 episodes.
- Q3 "rest" on the sliding scenes (always wrong): no-action 10, active 14, forced 7, scripted 11.

## Commands

```
node scripts/run_report.mjs --keno-go=2026-12-03 --adapter=gemini            # run (resume = the same command)
O=../../private/active-sensing/report-run
node scripts/score_run.mjs $O --items=$O/items.json                            # B4
node scripts/score_run.mjs $O --items=$O/items.json --check=frozen --tag=-frozen
node scripts/matched_random.mjs $O --items=$O/items.json                       # and --check=frozen --tag=-frozen
node scripts/hypotheses.mjs $O                                                 # and --tag=-frozen
node scripts/report_extra.mjs $O                                               # H2a, H3, instrument checks, tallies; and --tag=-frozen
```

Episode logs, `scores*.json` and `matched-random*.json` stay in `private/active-sensing/report-run/`: they contain held-out readings and push directions (README rule 6: not published while in use).
