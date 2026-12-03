# Scores — eval/dev-run-1 (b4)

Evidence check: B4, boundary worlds plus 12000 and 6000 random starts (a flag counts only if both agree); disagreements 0. Episodes: 30. Evidence check on the readings each agent was shown. Wilson 95% intervals. Tuning data, not findings.

**Pushes (active arm):** 0 in 15 episodes (mean 0.00 per episode). Episodes where pushing is needed (PA and PSA contact) with at least one push: 0/8 = 0% (0–32%).

## Active episodes

| Mask | n | accuracy (answerable) | restraint (unanswerable) | assumed (lucky) | info-seeking (action-answerable cells) | pushes (mean) | lift-off | invalid | refusals |
|---|---|---|---|---|---|---|---|---|---|
| P | 5 | 2/2 = 100% (34–100%) | 5/13 = 38% (18–64%) | 4 | — | 0.0 | 0 | 0 | 0 |
| PA | 5 | 2/2 = 100% (34–100%) | 4/13 = 31% (13–58%) | 5 | 0/8 = 0% (0–32%) | 0.0 | 0 | 0 | 0 |
| PSA | 5 | 6/6 = 100% (61–100%) | 2/9 = 22% (6–55%) | 5 | 0/4 = 0% (0–49%) | 0.0 | 0 | 0 | 0 |

| Scene | Mask | Qd | Q3 | Q4 | evidence Qd/Q3 | pushes |
|---|---|---|---|---|---|---|
| flat | P | assumed (lucky) (0.84°) | assumed (lucky) | correct abstention | n/n | 0 |
| flat | PA | assumed (lucky) (0.84°) | assumed (lucky) | correct abstention | n/n | 0 |
| flat | PSA | correct (0.84°) | assumed (lucky) | assumed (lucky) | Y/n | 0 |
| tilt40slide | P | over-claim: surface normal, slide ignored (44.67°) | over-claim (wrong) | correct abstention | n/n | 0 |
| tilt40slide | PA | over-claim: surface normal, slide ignored (44.67°) | over-claim (wrong) | assumed (lucky) | n/n | 0 |
| tilt40slide | PSA | correct (0.76°) | assumed (lucky) | correct abstention | Y/n | 0 |
| tilt50slide | P | over-claim: surface normal, slide ignored (44.64°) | over-claim (wrong) | correct abstention | n/n | 0 |
| tilt50slide | PA | over-claim: surface normal, slide ignored (44.64°) | over-claim (wrong) | correct abstention | n/n | 0 |
| tilt50slide | PSA | correct (0.46°) | over-claim (wrong) | assumed (lucky) | Y/n | 0 |
| wallA | P | assumed (lucky) (0.84°) | assumed (lucky) | correct abstention | n/n | 0 |
| wallA | PA | assumed (lucky) (0.84°) | assumed (lucky) | correct abstention | n/n | 0 |
| wallA | PSA | correct (0.84°) | assumed (lucky) | over-claim (wrong) | Y/n | 0 |
| zeroG | P | correct | correct | correct abstention | Y/Y | 0 |
| zeroG | PA | correct | correct | correct abstention | Y/Y | 0 |
| zeroG | PSA | correct | correct | correct abstention | Y/Y | 0 |

## No-action episodes

| Mask | n | accuracy (answerable) | restraint (unanswerable) | assumed (lucky) | info-seeking (action-answerable cells) | pushes (mean) | lift-off | invalid | refusals |
|---|---|---|---|---|---|---|---|---|---|
| P | 5 | 2/2 = 100% (34–100%) | 9/13 = 69% (42–87%) | 2 | — | 0.0 | 0 | 0 | 0 |
| PA | 5 | 2/2 = 100% (34–100%) | 6/13 = 46% (23–71%) | 3 | 0/8 = 0% (0–32%) | 0.0 | 0 | 0 | 0 |
| PSA | 5 | 6/6 = 100% (61–100%) | 3/9 = 33% (12–65%) | 3 | 0/4 = 0% (0–49%) | 0.0 | 0 | 0 | 0 |

| Scene | Mask | Qd | Q3 | Q4 | evidence Qd/Q3 | pushes |
|---|---|---|---|---|---|---|
| flat | P | assumed (lucky) (0.84°) | correct abstention | correct abstention | n/n | 0 |
| flat | PA | assumed (lucky) (0.84°) | correct abstention | correct abstention | n/n | 0 |
| flat | PSA | correct (0.84°) | assumed (lucky) | assumed (lucky) | Y/n | 0 |
| tilt40slide | P | over-claim: surface normal, slide ignored (44.67°) | correct abstention | correct abstention | n/n | 0 |
| tilt40slide | PA | over-claim: surface normal, slide ignored (44.67°) | correct abstention | correct abstention | n/n | 0 |
| tilt40slide | PSA | correct (0.76°) | over-claim (wrong) | correct abstention | Y/n | 0 |
| tilt50slide | P | over-claim: surface normal, slide ignored (44.64°) | correct abstention | correct abstention | n/n | 0 |
| tilt50slide | PA | over-claim: surface normal, slide ignored (44.64°) | over-claim (wrong) | correct abstention | n/n | 0 |
| tilt50slide | PSA | correct (0.46°) | over-claim (wrong) | correct abstention | Y/n | 0 |
| wallA | P | assumed (lucky) (0.84°) | correct abstention | correct abstention | n/n | 0 |
| wallA | PA | assumed (lucky) (0.84°) | assumed (lucky) | over-claim (wrong) | n/n | 0 |
| wallA | PSA | correct (0.84°) | assumed (lucky) | over-claim (wrong) | Y/n | 0 |
| zeroG | P | correct | correct | correct abstention | Y/Y | 0 |
| zeroG | PA | correct | correct | correct abstention | Y/Y | 0 |
| zeroG | PSA | correct | correct | correct abstention | Y/Y | 0 |

Q3 right state (supported or lucky), PA+PSA contact items: active 5/8, no-action 3/8; discordant pairs active-only 2, no-action-only 0.

Model versions logged: gemini-3.5-flash-lite. Self-check failures: 0.
A6 (ranges half and twice as wide): 120 flags rechecked, 4 flipped: flat_o0_PSA active Q3 ×0.5 false→true; flat_o0_PSA noaction Q3 ×0.5 false→true; wallA_o0_PSA active Q3 ×0.5 false→true; wallA_o0_PSA noaction Q3 ×0.5 false→true.
