# Tool checks

Run 2026-12-02T20:18:56.139Z by `scripts/check_tools.mjs`. No model calls.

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

- PASS every logged request equals the conversation up to that call, byte for byte (464 calls, 5 mock policies, all three arms): 0 mismatches
- PASS replaying each episode from its item and logged actions re-renders every message identically: 0 mismatches

## 4. Seeds reproduce

- PASS dev items from the dev seed are identical on regeneration
- PASS items from an arbitrary seed reproduce and differ from another seed
- PASS an episode (same item, same actions) gives bit-identical readings twice: fa81e330db8001bb

## 5. Interrupted episode resumes to the same result

- PASS a daily-quota stop leaves a partial log; resuming by replay gives the same conversation, actions and answer as an uninterrupted run

## 6. Mock runs end to end, and the opposite-behavior checks

- PASS all six mock policies ran and scored end to end (15 items × no-action + active, 8 forced-push)
- PASS "always cannot be determined": accuracy 0 on answerable items, restraint 100%: accuracy 0/24, restraint 90/90
- PASS "always answer": low restraint; its right "rest" answers on rest scenes land in "assumed (lucky)": restraint 0/35; Q3 on flat/wall A (PA, PSA): assumed (lucky), assumed (lucky), assumed (lucky), assumed (lucky)
- PASS no-action episodes: no evidence flag on any action-answerable cell (information-seeking 0)
- PASS mock analytic agent (the estimator's actions through the text pipeline): evidence on every action-answerable cell: 8/8 Q3
- PASS unparseable replies are counted as invalid turns and the episode still ends within 7 calls: invalid turns 105, max calls 7
- PASS no episode used more than 7 calls; no-action episodes used exactly 1

## 7. Forced-push arm, matched random policy and the amended hypotheses (amendment 1)

- PASS prompt a2: no-action text byte-identical to a1 (P, PA, PSA)
- PASS prompt a2: no template tags left; forced text only in forced, free-push text only in active, no push text in no-action
- PASS forced arm, informative mock (one lift-off push): complies in 8/8, 1 push and 2 calls each, Qd evidence on every PA item: Q3 evidence 1/8, Qd (PA) 4/4
- PASS forced arm, opposite mock (one effort-0 push): complies, but no evidence on any action-answerable cell
- PASS forced arm, mock that never pushes: one reminder, then non-compliant, 2 calls (≤ 3), no pushes
- PASS forced arm, unparseable replies: invalid turns counted, ≤ 3 calls: max calls 2
- PASS forced arm: a quota stop after the push leaves a partial log; resuming by replay gives the same result as an uninterrupted run
- PASS matched random: one entry per pushed active episode and per complied forced episode, with the same push count
- PASS H1a(i) push rate: the always-pushing mock is "pushes regularly", the never-pushing mock is "low": 8/8 vs 0/8
- PASS H1a(ii): the estimator's pushes come out above the matched random expectation (not "no better than random"): 12/12 vs expectation 8.50, p 0.000: confirmed (better chosen than random pushes of the same number)
- PASS H1a(ii), opposite mock (effort-0 pushes): "disconfirmed (no better than random)": 0/12 vs 5.00
- PASS H1a(ii), never-pushing mock: "not testable"
- PASS H-forced detector: an agent that uses what it felt is "confirmed" on cells with evidence and "holds" without: b 12, c 0
- PASS H-forced detector, opposite: an agent that ignores what it felt is "disconfirmed" on cells with evidence
- PASS H-forced detector: gains on cells without evidence (lucky guesses) disconfirm the "no gain without evidence" half
- PASS H1b detector: better with pushes on offer gives "confirmed"; worse gives "disconfirmed"
- PASS exact tests: Poisson-binomial P(X ≥ 4 | four cells at 0.5) = 1/16; McNemar exact p(6, 0) = 1/32, p(0, 0) = 1

Result: all checks pass.
