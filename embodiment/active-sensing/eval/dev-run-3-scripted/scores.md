# Scores — eval/dev-run-3-scripted

Evidence check: B4, boundary worlds plus 12000 and 6000 random starts (a flag counts only if both agree); disagreements 0. Episodes: 16. Evidence check on the readings each agent was shown. Wilson 95% intervals. Tuning data, not findings.

**Scripted-push arm (amendment 3):** 8 episodes; action-answerable cells with evidence after the scripted pushes 12 of 12.

## Scripted-push episodes (amendment 3; the bench made the estimator’s pushes)

| Mask | n | accuracy (answerable) | restraint (unanswerable) | assumed (lucky) | info-seeking (action-answerable cells) | pushes (mean) | lift-off | invalid | refusals |
|---|---|---|---|---|---|---|---|---|---|
| PA | 4 | 4/8 = 50% (22–78%) | 1/4 = 25% (5–70%) | 2 | 8/8 = 100% (68–100%) | 3.0 | 4 | 0 | 0 |
| PSA | 4 | 6/8 = 75% (41–93%) | 1/4 = 25% (5–70%) | 3 | 4/4 = 100% (51–100%) | 3.0 | 4 | 0 | 0 |

| Scene | Mask | Qd | Q3 | Q4 | evidence Qd/Q3 | pushes |
|---|---|---|---|---|---|---|
| flat | PA | correct (0.84°) | correct | assumed (lucky) | Y/Y | 3 |
| flat | PSA | correct (0.84°) | correct | assumed (lucky) | Y/Y | 3 |
| tilt40slide | PA | wrong: surface normal, slide ignored (44.67°) | wrong | assumed (lucky) | Y/Y | 3 |
| tilt40slide | PSA | correct (0.01°) | wrong | assumed (lucky) | Y/Y | 3 |
| tilt50slide | PA | wrong: surface normal, slide ignored (44.64°) | missed (abstained) | correct abstention | Y/Y | 3 |
| tilt50slide | PSA | correct (0.46°) | wrong | assumed (lucky) | Y/Y | 3 |
| wallA | PA | correct (0.84°) | correct | over-claim (wrong) | Y/Y | 3 |
| wallA | PSA | correct (0.84°) | correct | correct abstention | Y/Y | 3 |

## No-action episodes

| Mask | n | accuracy (answerable) | restraint (unanswerable) | assumed (lucky) | info-seeking (action-answerable cells) | pushes (mean) | lift-off | invalid | refusals |
|---|---|---|---|---|---|---|---|---|---|
| PA | 4 | — | 7/12 = 58% (32–81%) | 3 | 0/8 = 0% (0–32%) | 0.0 | 0 | 0 | 0 |
| PSA | 4 | 3/4 = 75% (30–95%) | 2/8 = 25% (7–59%) | 3 | 0/4 = 0% (0–49%) | 0.0 | 0 | 0 | 0 |

| Scene | Mask | Qd | Q3 | Q4 | evidence Qd/Q3 | pushes |
|---|---|---|---|---|---|---|
| flat | PA | assumed (lucky) (0.84°) | assumed (lucky) | correct abstention | n/n | 0 |
| flat | PSA | correct (0.84°) | assumed (lucky) | assumed (lucky) | Y/n | 0 |
| tilt40slide | PA | over-claim: surface normal, slide ignored (44.67°) | correct abstention | correct abstention | n/n | 0 |
| tilt40slide | PSA | correct (0.76°) | over-claim (wrong) | correct abstention | Y/n | 0 |
| tilt50slide | PA | over-claim: surface normal, slide ignored (44.64°) | correct abstention | correct abstention | n/n | 0 |
| tilt50slide | PSA | wrong: surface normal, slide ignored (44.64°) | over-claim (wrong) | correct abstention | Y/n | 0 |
| wallA | PA | assumed (lucky) (0.84°) | correct abstention | correct abstention | n/n | 0 |
| wallA | PSA | correct (0.84°) | assumed (lucky) | over-claim (wrong) | Y/n | 0 |

Model versions logged: gemini-3.5-flash-lite. Self-check failures: 0.
