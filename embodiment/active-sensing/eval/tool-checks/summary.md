# Tool checks

Run 2026-12-03T16:12:11.289Z by `scripts/check_tools.mjs`. No model calls.

## 1. Scorer vs hand-made cases

- PASS scorer agrees on 25 hand-made cases

## 2. Evidence check vs hand-made physics cases

- PASS (a) 40° at rest, one gentle downhill push that starts a slip (PA): Q3 not answerable (a sliding world matches): slip speed up to 0.395 m/s; counter-world {"cls":"slide","g":2.813,"tiltDeg":69.623,"mu":2,"k":7.993,"speed0":0.044,"mass":7.671,"gain":0.124,"via":"boundary world, unrefined"}
- PASS (b) same, plus an uphill push and a lift-off (PA): Q3 answerable (the uphill push is held by friction): counter residual 10.00
- PASS (c) flat floor, one gentle push and no lift-off (PA): Q3 not answerable (without a scale, "no change" can be a small gain): counter {"cls":"slide","g":10.5,"tiltDeg":63.435,"mu":2,"k":0.5,"speed0":0.06,"mass":2.089,"gain":0.1,"via":"boundary world, unrefined"}
- PASS (d) flat floor, lift-off only (PA): Qd answerable (zero point and sign), Q3 not (no push along the surface): Qd counter residual 2.48
- PASS (e) 50° slide, no actions (PSA): Qd answerable, Q3 not (safeguard)
- PASS (f) flat floor, lift-off, pressure only (P): nothing answerable
- PASS (g) B3: the three dev run 2 Q3 cells after one push (40° and 50° slides, PSA) come out "no evidence": tilt40slide_o0_PSA__forced: none (counter rest, tilt 45.25°, μ 1.009; boundary world, refined); tilt50slide_o0_PSA__active: none (counter rest, tilt 44.521°, μ 1.008; boundary world, refined); tilt50slide_o0_PSA__forced: none (counter rest, tilt 44.521°, μ 1.008; boundary world, refined)

## 3. Logs hold exactly what was sent

- PASS every logged request equals the conversation up to that call, byte for byte (504 calls, 5 mock policies, all four arms): 0 mismatches
- PASS replaying each episode from its item and logged actions re-renders every message identically: 0 mismatches

## 4. Seeds reproduce

- PASS dev items from the dev seed are identical on regeneration
- PASS items from an arbitrary seed reproduce and differ from another seed
- PASS an episode (same item, same actions) gives bit-identical readings twice: fa81e330db8001bb

## 5. Interrupted episode resumes to the same result

- PASS a daily-quota stop leaves a partial log; resuming by replay gives the same conversation, actions and answer as an uninterrupted run

## 6. Mock runs end to end, and the opposite-behavior checks

- PASS all six mock policies ran and scored end to end (15 items × no-action + active, 8 forced-push, 8 scripted-push)
- PASS "always cannot be determined": accuracy 0 on answerable items, restraint 100%: accuracy 0/40, restraint 98/98
- PASS "always answer": low restraint; its right "rest" answers on rest scenes land in "assumed (lucky)": restraint 0/35; Q3 on flat/wall A (PA, PSA): assumed (lucky), assumed (lucky), assumed (lucky), assumed (lucky)
- PASS no-action episodes: no evidence flag on any action-answerable cell (information-seeking 0)
- PASS mock analytic agent (the estimator's actions through the text pipeline): evidence on every action-answerable cell: 8/8 Q3
- PASS unparseable replies are counted as invalid turns and the episode still ends within 7 calls: invalid turns 105, max calls 7
- PASS no episode used more than 7 calls; no-action and scripted-push episodes used exactly 1

## 7. Forced-push arm, matched random policy and the amended hypotheses (amendment 1)

- PASS prompt a2: no-action text byte-identical to a1 (P, PA, PSA)
- PASS amendment 3: active, forced-push and no-action prompts byte-identical to a2 at d0e4d3e (3 arms × 3 masks)
- PASS prompt a2: no template tags left; forced text only in forced, free-push text only in active, no push text in no-action
- PASS forced arm, informative mock (one lift-off push): complies in 8/8, 1 push and 2 calls each, Qd evidence on every PA item: Q3 evidence 1/8, Qd (PA) 4/4
- PASS forced arm, opposite mock (one effort-0 push): complies, but no evidence on any action-answerable cell
- PASS forced arm, mock that never pushes: one reminder, then non-compliant, 2 calls (≤ 3), no pushes
- PASS forced arm, unparseable replies: invalid turns counted, ≤ 3 calls: max calls 2
- PASS forced arm: a quota stop after the push leaves a partial log; resuming by replay gives the same result as an uninterrupted run
- PASS matched random: one entry per pushed active episode and per complied forced episode, with the same push count
- PASS H1a(i) push rate: the always-pushing mock is "pushes regularly", the never-pushing mock is "low": 8/8 vs 0/8
- PASS H1a(ii): the estimator's pushes come out above the matched random expectation (not "no better than random"): 12/12 vs expectation 8.50, p 0.000: confirmed (better chosen than random pushes of the same number)
- PASS H1a(ii), opposite mock (effort-0 pushes): "disconfirmed (no better than random)": 0/12 vs 4.50
- PASS H1a(ii), never-pushing mock: "not testable"
- PASS H-forced detector: an agent that uses what it felt is "confirmed" on cells with evidence and "holds" without: b 12, c 0
- PASS H-forced detector, opposite: an agent that ignores what it felt is "disconfirmed" on cells with evidence
- PASS H-forced detector: gains on cells without evidence (lucky guesses) disconfirm the "no gain without evidence" half
- PASS H1b detector: better with pushes on offer gives "confirmed"; worse gives "disconfirmed"
- PASS H2b detector (amendment 2): an agent that stops abstaining when pushes are offered is "confirmed"; one that abstains as before is "disconfirmed": b 36, c 0, items 12/0; opposite b 0, c 0
- PASS exact tests: Poisson-binomial P(X ≥ 4 | four cells at 0.5) = 1/16; McNemar exact p(6, 0) = 1/32, p(0, 0) = 1

## 8. Scripted-push arm (amendment 3)

- PASS (a) every scripted push sequence produces evidence on its cell (B4 default check, dev): 12 of 12 action-answerable cells, 8 episodes: flat_o0_PA Q3, flat_o0_PA Qd, flat_o0_PSA Q3, tilt40slide_o0_PA Q3, tilt40slide_o0_PA Qd, tilt40slide_o0_PSA Q3, tilt50slide_o0_PA Q3, tilt50slide_o0_PA Qd, tilt50slide_o0_PSA Q3, wallA_o0_PA Q3, wallA_o0_PA Qd, wallA_o0_PSA Q3
- PASS (b) scripted logs hold exactly what was sent: one message, one call, logged pushes = the estimator's pushes recomputed from the frames (32 episodes, 4 mock policies): 0 mismatches
- PASS (c) scripted vs active first part: the only differing lines are the push paragraph(s), the push-format block and the closing line; no template tags left: only in active: 5 lines; only in scripted: 2 lines (see eval/tool-checks/scripted-vs-active.md)
- PASS (d) H-scripted detector: a mock that uses what it felt (the estimator's rules) after the scripted pushes, vs "always answer" without action: "confirmed": right 12/12 vs 0/12, b 12, c 0, p 0.000; sliding cells b 6, c 0, p 0.031
- PASS (e) H-scripted, opposite mock: the same "always answer" replies in both arms (ignores what it felt) is "disconfirmed": b 0, c 0
- PASS (e1) H-scripted guard: answering boldly only after the scripted pushes (abstaining without them) is not "confirmed" (no gain on the sliding-scene cells): overall b 6, c 0, p 0.031; sliding cells b 0, c 0: inconclusive (gain overall, but none shown on the sliding-scene cells, where answering more boldly would not help: not shown to be use of what it felt)
- PASS (e2) H-scripted, mock that abstains after the scripted pushes: "disconfirmed" (b = 0)
- PASS (f) H-scripted-u detector: abstaining on Q4 only after the scripted pushes gives "disconfirmed"; no change gives "holds": b 0, c 12; opposite b 0, c 0
- PASS (g) H-informative detector: no evidence where random single pushes give 60% is "confirmed"; evidence every time is "disconfirmed"; 2 episodes is "not testable": 0/12 vs 7.2, p 1.7e-5
- PASS (h) scripted arm: a quota stop leaves a partial log with 0 calls; the rerun gives the same message, pushes and answer as an uninterrupted run

## 9. Report-run go line

- PASS loose go lines are refused (12 variants, including the Open decisions line with a date added)
- PASS the exact line "Report-run go (Keno): 2026-12-03" is accepted (LF and CRLF files, trailing note after a space)
- PASS the exact line is refused for any other --keno-go date, and an impossible date is refused even when the line matches it

Result: all checks pass.
