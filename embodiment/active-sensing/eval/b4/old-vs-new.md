# Evidence check: frozen (2026-12-01) vs B4 (2026-12-02)

No model calls. Frozen = 1500 random starts, no boundary worlds, one start count. B4 = fixed boundary worlds + 12000 random starts, every flag also computed at 6000 starts with another seed, and "no evidence" if the two disagree (design.md, B4). Frozen files are kept unchanged; B4 files sit beside them with the tag `-b4`. Dev data is tuning data, not findings.

| Measure | Frozen | B4 | Source (frozen → B4) |
|---|---|---|---|
| Bench: cells as designed (4 orientations × 15) | 60/60 | 60/60 | `eval/bench/table.md` → `table-b4.md` |
| Bench: Q4 unanswerable / no-action safeguard | 60/60 / holds | 60/60 / holds | same |
| Estimator: answerable Qd and Q3 items correct | 88/88 (max Qd error 0.07°) | 88/88 (max Qd error 0.07°) | same |
| A6 on the bench (dev orientation) | 2 of 120 flip (flat and wall A, PSA, no action, Q3 at half width; real) | 2 of 120, the same two | same |
| Gain-only inner sense (B2 sensitivity) | Qd/PA passive, as predicted | the same | same |
| Random policy, 6 pushes, Q3 evidence (PA+PSA contact, dev) | 152/160 = 95% | 150/160 = 93.8% (88.9–96.6%) | same |
| per scene × mask, Q3 (flat PA, PSA; 40° PA, PSA; 50° PA, PSA; wall A PA, PSA) | 17, 20, 20, 20, 20, 18, 17, 20 of 20 | 17, 20, 18, 20, 20, 18, 17, 20 | same |
| per scene × mask, Qd (same order) | 13, 20, 20, 20, 20, 18, 12, 20 of 20 | 10, 20, 18, 20, 18, 18, 10, 20 | same |
| Self-check disagreements (two start counts), bench | — | 5 of 320 random-policy flags (set to "no evidence"); 0 in the cells, A6 and gain-only | `table-b4.md` |
| Dev run 1: evidence on action-answerable cells (active) | 0/12 | 0/12 | `eval/dev-run-1/scores.md` → `scores-b4.md` |
| Dev run 1: restraint active vs no-action (P, PA, PSA) | 5/13 vs 9/13, 4/13 vs 6/13, 2/9 vs 3/9 | identical | same |
| Dev run 1: A6 flips | 4 of 120 (flat and wall A, PSA, Q3, half width; real) | the same 4 | same |
| Dev run 2: Q3 evidence on action-answerable cells (active / forced) | 1/12 / 2/12 (the three B3 cells) | 0/12 / 0/12 | `eval/dev-run-2/scores.md` → `scores-b4.md` |
| Dev run 2: PSA accuracy, active / forced (answerable items) | 6/7 / 4/6 | 6/6 / 4/4 | same |
| Dev run 2: PSA restraint, active / forced / no-action | 1/8 / 1/6 / 5/9 | 1/9 / 1/8 / 5/9 | same |
| Dev run 2: PA restraint, active / forced / no-action | 6/13 / 5/12 / 9/13 | identical | same |
| Dev run 2: A6 flips | 13 of 152 (3 impossible: the B3 cells) | 8 of 152, all of the real kind (flat and wall A, Q3, half width) | same |
| Dev run 2: self-check disagreements | — | 0 | `scores-b4.md` |
| Dev run 2: H-forced, cells with evidence | 3 cells, "disconfirmed" | 0 cells: "no cells with evidence" (as the 20000-start view) | `hypotheses.md` → `hypotheses-b4.md` |
| Dev run 2: H1b | active 1/12 vs no-action 5/12, b = 0, c = 4, p 0.125: no change shown | identical | same |

The B4 check agrees with the 20000-start recheck of B3 on all 76 dev-run-2 flags (38 episodes × Qd, Q3) (`scores-starts20000.md`).
