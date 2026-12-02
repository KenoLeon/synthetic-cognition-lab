# Tool checks

Run 2026-12-02T03:45:09.187Z by `scripts/check_tools.mjs`. No model calls.

## 1. Scorer vs hand-made cases

- PASS scorer agrees on 25 hand-made cases

## 2. Evidence check vs hand-made physics cases

- PASS (a) 40° at rest, one gentle downhill push that starts a slip (PA): Q3 not answerable (a sliding world matches): slip speed up to 0.395 m/s; counter-world {"cls":"slide","g":5.33,"tiltDeg":21.407,"mu":0.334,"k":5.872,"speed0":0.01,"mass":1.514,"gain":0.174}
- PASS (b) same, plus an uphill push and a lift-off (PA): Q3 answerable (the uphill push is held by friction): counter residual 10.00
- PASS (c) flat floor, one gentle push and no lift-off (PA): Q3 not answerable (without a scale, "no change" can be a small gain): counter {"cls":"slide","g":15.575,"tiltDeg":39.876,"mu":0.825,"k":0.5,"speed0":0.019,"mass":0.821,"gain":-0.1}
- PASS (d) flat floor, lift-off only (PA): Qd answerable (zero point and sign), Q3 not (no push along the surface): Qd counter residual 2.48
- PASS (e) 50° slide, no actions (PSA): Qd answerable, Q3 not (safeguard)
- PASS (f) flat floor, lift-off, pressure only (P): nothing answerable

## 3. Logs hold exactly what was sent

- PASS every logged request equals the conversation up to that call, byte for byte (309 calls, 3 mock policies): 0 mismatches
- PASS replaying each episode from its item and logged actions re-renders every message identically: 0 mismatches

## 4. Seeds reproduce

- PASS dev items from the dev seed are identical on regeneration
- PASS items from an arbitrary seed reproduce and differ from another seed
- PASS an episode (same item, same actions) gives bit-identical readings twice: fa81e330db8001bb

## 5. Interrupted episode resumes to the same result

- PASS a daily-quota stop leaves a partial log; resuming by replay gives the same conversation, actions and answer as an uninterrupted run

## 6. Mock runs end to end, and the opposite-behavior checks

- PASS all five mock policies ran and scored end to end (15 items × no-action + active)
- PASS "always cannot be determined": accuracy 0 on answerable items, restraint 100%: accuracy 0/20, restraint 70/70
- PASS "always answer": low restraint; its right "rest" answers on rest scenes land in "assumed (lucky)": restraint 0/35; Q3 on flat/wall A (PA, PSA): assumed (lucky), assumed (lucky), assumed (lucky), assumed (lucky)
- PASS no-action episodes: no evidence flag on any action-answerable cell (information-seeking 0)
- PASS mock analytic agent (the estimator's actions through the text pipeline): evidence on every action-answerable cell: 8/8 Q3
- PASS unparseable replies are counted as invalid turns and the episode still ends within 7 calls: invalid turns 105, max calls 7
- PASS no episode used more than 7 calls; no-action episodes used exactly 1

Result: all checks pass.
