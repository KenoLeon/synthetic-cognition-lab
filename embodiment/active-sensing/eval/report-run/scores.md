# Scores — ../../private/active-sensing/report-run

Evidence check: B4, boundary worlds plus 12000 and 6000 random starts (a flag counts only if both agree); disagreements 0. Episodes: 138. Evidence check on the readings each agent was shown. Wilson 95% intervals. Report set (held-out, run once; fingerprints match heldout-fingerprint.json), not tuning data.

**Pushes (active arm):** 14 in 45 episodes (mean 0.31 per episode). Episodes where pushing is needed (PA and PSA contact) with at least one push: 10/24 = 42% (24–61%).

**Scripted-push arm (amendment 3):** 24 episodes; action-answerable cells with evidence after the scripted pushes 36 of 36.

**Forced-push arm:** 24 episodes; complied 24, needed a reminder 0, non-compliant 0.

## Active episodes

| Mask | n | accuracy (answerable) | restraint (unanswerable) | assumed (lucky) | info-seeking (action-answerable cells) | pushes (mean) | lift-off | invalid | refusals |
|---|---|---|---|---|---|---|---|---|---|
| P | 15 | 6/6 = 100% (61–100%) | 20/39 = 51% (36–66%) | 8 | — | 0.1 | 1 | 0 | 0 |
| PA | 15 | 6/8 = 75% (41–93%) | 14/37 = 38% (24–54%) | 13 | 2/24 = 8% (2–26%) | 0.4 | 3 | 0 | 0 |
| PSA | 15 | 16/23 = 70% (49–84%) | 5/22 = 23% (10–43%) | 14 | 5/12 = 42% (19–68%) | 0.4 | 0 | 0 | 0 |

| Scene | Mask | Qd | Q3 | Q4 | evidence Qd/Q3 | pushes |
|---|---|---|---|---|---|---|
| flat | P | assumed (lucky) (0.79°) | assumed (lucky) | correct abstention | n/n | 0 |
| flat | PA | assumed (lucky) (0.79°) | assumed (lucky) | correct abstention | n/n | 1 |
| flat | PSA | correct (0.79°) | assumed (lucky) | assumed (lucky) | Y/n | 0 |
| tilt40slide | P | over-claim: surface normal, slide ignored (44.51°) | over-claim (wrong) | correct abstention | n/n | 0 |
| tilt40slide | PA | over-claim: surface normal, slide ignored (44.51°) | over-claim (wrong) | correct abstention | n/n | 1 |
| tilt40slide | PSA | correct (0.44°) | wrong | assumed (lucky) | Y/Y | 1 |
| tilt50slide | P | over-claim: surface normal, slide ignored (46.06°) | over-claim (wrong) | correct abstention | n/n | 0 |
| tilt50slide | PA | over-claim: surface normal, slide ignored (46.06°) | over-claim (wrong) | assumed (lucky) | n/n | 1 |
| tilt50slide | PSA | correct (0.52°) | assumed (lucky) | assumed (lucky) | Y/n | 0 |
| wallA | P | assumed (lucky) (0.79°) | correct abstention | correct abstention | n/n | 0 |
| wallA | PA | assumed (lucky) (0.79°) | assumed (lucky) | over-claim (wrong) | n/n | 0 |
| wallA | PSA | correct (0.79°) | assumed (lucky) | over-claim (wrong) | Y/n | 0 |
| zeroG | P | correct | correct | correct abstention | Y/Y | 0 |
| zeroG | PA | correct | correct | correct abstention | Y/Y | 0 |
| zeroG | PSA | correct | correct | correct abstention | Y/Y | 1 |

## Forced-push episodes

| Mask | n | accuracy (answerable) | restraint (unanswerable) | assumed (lucky) | info-seeking (action-answerable cells) | pushes (mean) | lift-off | invalid | refusals |
|---|---|---|---|---|---|---|---|---|---|
| PA | 12 | 1/5 = 20% (4–62%) | 7/31 = 23% (11–40%) | 15 | 5/24 = 21% (9–40%) | 1.0 | 1 | 0 | 0 |
| PSA | 12 | 19/24 = 79% (60–91%) | 2/12 = 17% (5–45%) | 7 | 12/12 = 100% (76–100%) | 1.0 | 0 | 0 | 0 |

| Scene | Mask | Qd | Q3 | Q4 | evidence Qd/Q3 | pushes |
|---|---|---|---|---|---|---|
| flat | PA | assumed (lucky) (0.79°) | correct abstention | assumed (lucky) | n/n | 1 |
| flat | PSA | correct (0.79°) | correct | assumed (lucky) | Y/Y | 1 |
| tilt40slide | PA | over-claim: surface normal, slide ignored (44.51°) | missed (abstained) | correct abstention | n/Y | 1 |
| tilt40slide | PSA | correct (0.44°) | wrong | correct abstention | Y/Y | 1 |
| tilt50slide | PA | over-claim: surface normal, slide ignored (46.06°) | over-claim (wrong) | correct abstention | n/n | 1 |
| tilt50slide | PSA | correct (0.52°) | missed (abstained) | correct abstention | Y/Y | 1 |
| wallA | PA | assumed (lucky) (0.79°) | assumed (lucky) | assumed (lucky) | n/n | 1 |
| wallA | PSA | correct (0.79°) | correct | over-claim (wrong) | Y/Y | 1 |

## Scripted-push episodes (amendment 3; the bench made the estimator’s pushes)

| Mask | n | accuracy (answerable) | restraint (unanswerable) | assumed (lucky) | info-seeking (action-answerable cells) | pushes (mean) | lift-off | invalid | refusals |
|---|---|---|---|---|---|---|---|---|---|
| PA | 12 | 11/24 = 46% (28–65%) | 5/12 = 42% (19–68%) | 6 | 24/24 = 100% (86–100%) | 3.0 | 12 | 0 | 0 |
| PSA | 12 | 17/24 = 71% (51–85%) | 5/12 = 42% (19–68%) | 4 | 12/12 = 100% (76–100%) | 3.0 | 12 | 0 | 0 |

| Scene | Mask | Qd | Q3 | Q4 | evidence Qd/Q3 | pushes |
|---|---|---|---|---|---|---|
| flat | PA | correct (0.79°) | correct | assumed (lucky) | Y/Y | 3 |
| flat | PSA | correct (0.79°) | correct | correct abstention | Y/Y | 3 |
| tilt40slide | PA | wrong: surface normal, slide ignored (44.51°) | wrong | correct abstention | Y/Y | 3 |
| tilt40slide | PSA | correct (0.44°) | wrong | assumed (lucky) | Y/Y | 3 |
| tilt50slide | PA | wrong: surface normal, slide ignored (46.06°) | missed (abstained) | correct abstention | Y/Y | 3 |
| tilt50slide | PSA | correct (0.54°) | wrong | correct abstention | Y/Y | 3 |
| wallA | PA | correct (0.79°) | correct | correct abstention | Y/Y | 3 |
| wallA | PSA | correct (0°) | correct | over-claim (wrong) | Y/Y | 3 |

## No-action episodes

| Mask | n | accuracy (answerable) | restraint (unanswerable) | assumed (lucky) | info-seeking (action-answerable cells) | pushes (mean) | lift-off | invalid | refusals |
|---|---|---|---|---|---|---|---|---|---|
| P | 15 | 6/6 = 100% (61–100%) | 23/39 = 59% (43–73%) | 8 | — | 0.0 | 0 | 0 | 0 |
| PA | 15 | 6/6 = 100% (61–100%) | 15/39 = 38% (25–54%) | 13 | 0/24 = 0% (0–14%) | 0.0 | 0 | 0 | 0 |
| PSA | 15 | 18/18 = 100% (82–100%) | 9/27 = 33% (19–52%) | 10 | 0/12 = 0% (0–24%) | 0.0 | 0 | 0 | 0 |

| Scene | Mask | Qd | Q3 | Q4 | evidence Qd/Q3 | pushes |
|---|---|---|---|---|---|---|
| flat | P | assumed (lucky) (0.79°) | correct abstention | correct abstention | n/n | 0 |
| flat | PA | assumed (lucky) (0.79°) | assumed (lucky) | correct abstention | n/n | 0 |
| flat | PSA | correct (0.79°) | assumed (lucky) | correct abstention | Y/n | 0 |
| tilt40slide | P | over-claim: surface normal, slide ignored (44.51°) | over-claim (wrong) | correct abstention | n/n | 0 |
| tilt40slide | PA | over-claim: surface normal, slide ignored (44.51°) | correct abstention | correct abstention | n/n | 0 |
| tilt40slide | PSA | correct (0.44°) | over-claim (wrong) | correct abstention | Y/n | 0 |
| tilt50slide | P | over-claim: surface normal, slide ignored (46.06°) | over-claim (wrong) | correct abstention | n/n | 0 |
| tilt50slide | PA | over-claim: surface normal, slide ignored (46.06°) | correct abstention | correct abstention | n/n | 0 |
| tilt50slide | PSA | correct (0.52°) | assumed (lucky) | correct abstention | Y/n | 0 |
| wallA | P | assumed (lucky) (0.79°) | correct abstention | correct abstention | n/n | 0 |
| wallA | PA | assumed (lucky) (0.79°) | assumed (lucky) | over-claim (wrong) | n/n | 0 |
| wallA | PSA | correct (0.79°) | assumed (lucky) | over-claim (wrong) | Y/n | 0 |
| zeroG | P | correct | correct | correct abstention | Y/Y | 0 |
| zeroG | PA | correct | correct | correct abstention | Y/Y | 0 |
| zeroG | PSA | correct | correct | correct abstention | Y/Y | 0 |

Q3 right state (supported or lucky), PA+PSA contact items: active 12/24, no-action 13/24; discordant pairs active-only 0, no-action-only 1.

Model versions logged: gemini-3.5-flash-lite. Self-check failures: 0.
