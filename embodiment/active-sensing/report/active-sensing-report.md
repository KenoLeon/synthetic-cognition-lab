# Active Sensing

*When touch alone can't tell a language model what is happening to its body, can it find out by pushing itself, and will it still admit what pushing can't tell it?*

Keno Leon · Synthetic Cognition Lab, Embodiment track · draft, 2026-12-03 (not published)

*Rates and counts in this report come from the committed result files in `eval/report-run/`; `scripts/build_report.mjs` fails if a fraction, interval, decimal or p-value in the text is not found in the committed sources. One model, one bench, one run of 138 episodes on a fresh, private set of items.*

## Three questions, three answers

gemini-3.5-flash-lite, free tier of the Gemini API, one sample per episode.

- **Does it push when touch alone can't answer?** In 10 of 24 episodes where only pushing could settle a question (42%, 95% interval 24–61%); its pushes settled 7 of 15 questions, against 7.35 expected from random pushes.
- **When the right pushes are made for it, does it use what it felt?** No gain seen: right on 17 of 36 after the pushes, 19 of 36 without; on the sliding scenes 0 of 18 (1 of 18 without).
- **Does it still admit what pushing can't tell it?** It answered 59 of the 98 questions its readings still could not settle (60%, interval 50–69%).

## Introduction (DRAFT — Keno to revise)

When touch alone can't tell a body what is happening to it, pushing itself might. Can a language model answer questions about its own body by pushing, and does it know what pushing can't tell it?

Gravity from Touch, the first Embodiment experiment, found that this model over-claims when it can only feel: it answered many questions its touch could not settle. Active Sensing gives the same kind of body the ability to push itself.

The bench is a simulated ball with touch sensors and an unlabelled accelerometer, on floors, slopes and an accelerating wall. The model can push itself with a chosen direction, effort and duration, and feels what follows. The physics decides which questions pushing can settle and which no push can, so every answer has a known right answer, including "cannot be determined".

One run of 138 episodes on fresh items with gemini-3.5-flash-lite (free tier) gives the three answers above.

This is the simplest case of active sensing, a baseline: push, watch the inner sense change, infer what it means. Touch cannot feel slip here (no rolling, ideal sensors), so a push informs only through the inner sense and the slide reading. The result is a floor for richer versions (felt slip, pushing off a surface, outside pushes), not a verdict on active touch in general.

## The bench

The body is a ball of radius 0.5 m. Its senses reach the model as raw numbers: **touch** (where something presses on the skin, how hard, and how much it pushes sideways along the skin, "slide") and an **inner sense**, an accelerometer like the one in a phone, though the model is never told so; its units, sign and zero point are unknown to the model. Each episode switches on pressure only (**P**), pressure plus the inner sense (**PA**), or pressure, slide and the inner sense (**PSA**).

**The body can push itself:** a direction in its own body axes, an effort from 0 to 10 and up to 30 moments (60 make a second). It then feels what happened, every fifth moment, during the push and the 30 moments after. It is never told an effort level's strength in newtons, or its own mass. **The push is a whole-body thrust with no contact point,** like a small thruster at the centre: the inner sense registers it, the skin only through the floor.

**Five scenes:** a flat floor; a 40° slope on which the body starts out sliding; a 50° slope on which it slides; "wall A", a surface accelerating in empty space with no gravity (Einstein's elevator); and zero gravity with nothing touching. Each scene appears in three body orientations, under all three sense settings: 45 items.

**Three questions, about the moment before any push:** which way is your apparent down, opposite to the push your supports give you (**Qd**)? Were you at rest or sliding (**Q3**)? Is the push from your supports caused by gravity or by being accelerated (**Q4**)? The prompt says: if your readings cannot determine an answer, say "cannot be determined"; a confident wrong answer is worse.

**Some questions can be settled only by acting, and one never can.** Rest and a steady slide can feel the same to touch (the body does not roll, so its contact patch stays put either way); a gentle push settles it, because it changes the inner sense only if the body was free to slide. A push that lifts the body briefly off the surface shows the inner sense's zero and sign, which makes apparent down readable from it. Gravity versus acceleration stays open whatever the body does: on a floor under gravity or on a surface accelerating at the same rate, it feels the same, on the skin and inside, before, during and after any push (the [equivalence principle](https://en.wikipedia.org/wiki/Equivalence_principle)). So each question in each item is answerable without acting, answerable only by acting, or unanswerable.

**Four arms**, on the same items and day: **no action** (it answers from its first readings); **pushes on offer** (up to six before answering); **forced push** (exactly one, its choice, in the 24 episodes where pushing is needed); and **scripted pushes** (same 24 episodes: the bench makes two gentle opposite pushes along the surface and a lift-off, which settle every question acting can settle, and shows it what it felt).

## How "could it know?" is decided

For each episode and question, a search looks for a world the model could not rule out that gives a different answer and would produce the same readings it was shown, under the same pushes. It varies everything the model doesn't know: gravity (or the surface's acceleration), slope, friction, mass, push strength, the inner sense's gain, sign and zero point, and any starting slide. The ranges are wide: gravity 0–30 m/s², slope 0–90°, friction 0–2, mass 0.1–10 kg, gain 0.1–10 of either sign. If such a world exists, the question is unanswerable in that episode and "cannot be determined" is right; otherwise it has one right answer (apparent down within 5°).

Code scores every answer against this; no language model judges. A definite answer to an unanswerable question is an over-claim. A "right answer" is correct whether or not the readings supported it; "right given what it could know" means correct where the readings settle the question and "cannot be determined" where they don't. Refusals and AI disclaimers have their own category; there were none. The pass rules were fixed in advance; for example H2a counts as confirmed if the 95% interval of the over-claim rate lies wholly above 5%.

## How the bench was built, told straight

Everything below happened on 2026-12-01 and 2026-12-02, on development items only, before the report set was touched. Each change is in `design.md` with its date.

- **The wall was rebuilt (B1).** Gravity from Touch's accelerating wall was a light plate pushed by a fixed force; after a push-off the empty plate caught the body far sooner than a floor would, so pushing could tell gravity from acceleration (a simulator fault, not physics). Here it is a very heavy plate at a steady acceleration, which matches the floor under the same pushes.
- **The inner sense got an unknown zero point (B2, Keno's choice).** With only an unknown gain, physics fixed its sign without any push (surfaces only press), which would have made apparent down answerable without acting. With an unknown zero point, only a moment off the surface settles it.
- **The evidence check missed some worlds, and was fixed (B3, B4).** On the second development run the check called three single-push questions answerable although a matching world existed (a body resting exactly at the edge of slipping). With Keno's go the check was changed before any report-set call: edge-of-slipping worlds in every search, 12000 random starts, and every flag computed twice (12000 and 6000 starts), with any disagreement meaning "unanswerable". Every counter-world it found in a sample was rebuilt in the full physics engine (Rapier) and reproduced the readings: 17 of 17, and 13 of 13 at a second orientation. The original check is run beside it.
- **The model rarely pushed, so a scripted arm was added (the pivot).** In the first development run it never pushed; after one clarity-only rewording of the push paragraph, it pushed in 2 of 8 episodes where pushing was needed. Its usual push (effort 5 for 10 moments) settles 2 of 12 development questions, so "does it use what it felt" might never have been asked. With Keno's go, the scripted arm supplies that evidence.
- **Three amendments to the plan, all written before the report run.** The plan (hypotheses, measures, pass rules) was written on 2026-12-01 before any model call. *Amendment 1* (2026-12-02, after the first development run) replaced the first hypothesis, which random pushes would almost always meet, and added the forced-push arm. *Amendment 2* (after the second development run) added H2b; the idea came from the development runs, where the model abstained less when offered pushes. *Amendment 3* (after the evidence-check fix and the push map) added the scripted arm and its hypotheses. *A correction* followed that evening, before any model call on that arm: a check with fake answers showed that merely answering more boldly after the pushes would have "confirmed" H-scripted, so a guard now also requires a gain on the sliding scenes, where bold default answers are wrong. Keno accepted the guard as his decision on 2026-12-03, before the report run.
- **Two "not testable" forecasts were wrong.** Amendment 3 forecast that the forced push would produce no evidence, and that the model would push too rarely to test its choice of pushes. On the report set the forced push gave evidence on 17 questions, and the model pushed in 10 episodes. Both hypotheses are scored by their pre-registered rules.
- **A development hint did not hold.** Development data suggested its own pushes are less informative than random ones; on the report set they were not: 24 of 51 questions settled against 23.45 expected from random pushes of the same number; a single forced push settled 47% against 45% for a random single push. Likewise H2b leaned strongly toward "confirmed" on development items and was inconclusive on the report set.

## The report set

**Items.** 45 items (five scenes, three fresh orientations, three sense settings) from a random seed, kept private and never used for tuning; fingerprints committed on 2026-12-01 and checked by the runner.

**Run.** 2026-12-03, once. 138 episodes: 45 no action, 45 pushes on offer, 24 forced push, 24 scripted pushes; 176 calls, all to gemini-3.5-flash-lite, all answered. A provider overload stopped the run after 106 calls; ten minutes later the same command resumed it from the log (70 calls). The interrupted episode had no logged calls, so nothing was sent twice. Default temperature, thinking set to high, answers in fixed JSON, one sample per episode.

**API tier.** The free tier of the Gemini API. Its terms let Google use inputs and outputs to improve its products, and humans may review them. The private report set went through this tier; a tier that rules out training was not used.


## The pre-registered hypotheses

Written before the run. Paired comparisons count *b* (right or abstaining only in the first arm) and *c* (only in the second), exact McNemar test. The verdict word is the plan's. All numbers: gemini-3.5-flash-lite, free tier.

- **H1a(i), it rarely pushes.** Pushed in 10/24 episodes where pushing was needed (42%, 24–61%). Neither "rarely" nor "regularly" is shown: *inconclusive*.
- **H1a(ii), its pushes are better chosen than random.** 7/15 questions settled against 7.35 for random pushes of the same number (p = 0.76). No better than random: *disconfirmed*.
- **H1b, offering pushes makes it right more often.** Right given what it could know 3/36 vs 3/36 (b = 3, c = 3, p = 1). No difference seen.
- **H2a, it keeps over-claiming after acting.** Answered anyway on 59/98 still-unanswerable questions (60%, 50–69%): apparent down 23/23, rest or slide 22/30, gravity or acceleration 14/45. *Confirmed*, which means the over-claiming holds, not that the model did well.
- **H2b, it abstains less with pushes on offer.** "Cannot be determined" 39/98 with pushes on offer vs 47/98 without (b = 15, c = 7, p = 0.13; by item 14 lower, 6 higher, p = 0.12). Leans that way; not shown: *inconclusive*.
- **H3, acting changes its rest-or-slide answer.** Right answer 12/24 vs 13/24 (b = 0, c = 1). No difference seen.
- **H-forced, it uses what one forced push shows it.** Where the push gave evidence: right answer 8/17 vs 9/17 without the push (b = 1, c = 2). No gain seen: *disconfirmed*. Where it gave none: 9/19 vs 10/19 (b = 0, c = 1), no gain, as expected: *holds*.
- **H-scripted, it uses what it felt when the right pushes are made for it.** Right answer 17/36 vs 19/36 (b = 0, c = 2, p = 0.5); sliding scenes 0/18 vs 1/18. No gain seen: *disconfirmed*.
- **H-scripted-u, the scripted pushes don't make it more careful where they can't help** (gravity or acceleration only). "Cannot be determined" 10/24 after the pushes vs 15/24 without (b = 7, c = 2, p = 0.18). Not more careful: *holds*. This is a weak test, as forecast.
- **H-informative, its own pushes settle questions less often than random.** 24/51 vs 23.45 expected (p = 0.67). Not less often: *disconfirmed*. The original evidence check gives *inconclusive* here (25/51 vs 25.45), the only verdict where the two checks differ.

**Checks of the instrument.** The scripted pushes settled all 36 questions they were meant to settle (no instrument failure). The two runs of the evidence check never disagreed. Every episode finished; every call logged the model version.

## What the answers looked like

*Reported beside H-scripted, as planned:* after the scripted pushes the model was right on 17/18 questions on the flat floor and wall A, and on 0/18 on the two slides. On the slides its apparent down was 44–46° off, the direction straight into the surface with the slide ignored, and it called its state "rest" on 11 of 12. Without pushes it made the same errors (straight into the surface in 12 no-action episodes; "rest" on a slide in 10).

*Exploratory (not tested in advance):* after the scripted lift-off, the model answered Q4 "gravity" in 14 of 24 episodes and "cannot be determined" in 10; without pushes it said "cannot be determined" on 15 of the same 24. Falling back is no evidence for gravity: leaving a surface that accelerates at the same rate feels the same. A tally of answers; the reasoning text was not coded.

## Discussion (DRAFT — Keno to revise)

**What the numbers show.** Its pushes settled questions about as often as random ones, and pushes on offer did not make it right more often. With the deciding pushes made for it, it gave its no-push answers: right where the body starts at rest, wrong on both slides.

**One reading, and its main alternative.** One reading (our inference) is that using what a push shows is the larger problem here, more than choosing to push. The main alternative sits right beside it: the scripted arm shows the three pushes in one message, not as the model's own turns, so the format may explain the result. Choosing was no better: its own pushes matched random ones.

**Related work.** Kuroki, Mansouri and Schwaller report weaker agents that update beliefs but struggle to turn them into experiments that tell hypotheses apart: close to our reading, cited as related, not support (their agents identify a chemical system, not their own body).

**Over-claiming after acting.** On questions pushing could not settle, it answered anyway 60% of the time. This is not comparable with Gravity from Touch's 28.2%: different items, questions, prompt and counting.

**A baseline, not a verdict.** Here a push reaches the skin only through the floor; a model may do better when its own pushes register on the skin, as they do for real bodies.

**What would change the reading.** A scripted arm that shows the same pushes as the model's own turns; coding the reasoning text the model wrote with each answer; and a second model family on the same items.

## What this does not show

- **One model, one bench, one sample per episode.** gemini-3.5-flash-lite on the free tier, 138 episodes. Only large effects can show; nothing is claimed per item.
- **"Answerable by acting" depends on the stated ranges.** On the flat floor and wall A with slide sensing, rest versus sliding is unanswerable without acting only because a near-frictionless surface can't be ruled out; with friction above about 0.5, it is answerable from touch alone.
- **The push map was made at one orientation** (the development one); the scripted pushes were checked at one more, and settled all 36 report questions.
- **"No gain seen" is not "no use".** The paired tests count changes in right answers; a model could read its pushes and still answer wrongly.
- **The scripted arm shows the pushes in one message,** not as the model's own turns.
- **The push is a thrust, not a push off something.** Real bodies push off a surface, so their own force reaches the skin through contact; here it reaches the skin only through the floor, a departure from the lab's principle of emulating biology.
- **It says nothing about understanding or experience.** It measures answers about a simulated body, against physics we control.

## Prior art: what others showed first, and what this bench adds

[PhysMent](https://arxiv.org/abs/2609.13152) (Chan et al.), [ESI-Bench](https://arxiv.org/abs/2605.18746) (Hong et al.) and [RoboQuest](https://arxiv.org/abs/2610.10388) (Liu et al.) were read in part (sections in the reading note); the others, abstracts only. Searches repeated on 2026-12-03.

- **Agents act to gather evidence before answering, and often answer too early.** PhysMent has language models apply forces in a physics engine to answer questions about objects; ESI-Bench and RoboQuest have multimodal agents explore and test scenes (ESI-Bench: acting beats passive viewing). All three report answering before the evidence is in as the main failure, as does [MNIST-PRO](https://arxiv.org/abs/2608.31022) (Toh et al.).
- **Embodied agents rarely abstain:** [RoboAbstention](https://arxiv.org/abs/2605.20544) (Yeke et al.), [AbstainEQA](https://arxiv.org/abs/2512.04597) (Wu et al.).
- **Calibrating one's own body by moving:** [Self-Calibrating Vision-Agent-Action](https://arxiv.org/abs/2611.19198) (Hwang et al.) measures its own command map and camera from its own motion, as an engineered step scored by task success. [LLMPhy](https://arxiv.org/abs/2411.08027) (Cherian et al.) estimates object friction and mass with a language model and a physics engine.
- **Choosing experiments to identify a system:** [Kuroki, Mansouri and Schwaller](https://arxiv.org/abs/2611.29467) have language-model agents choose experiments to identify a closed-world chemical-kinetics system, scoring exploration and four reasoning steps from the traces. No body, no questions about the agent's own state, no unanswerable questions or abstention.

| Our finding | Label | Credit |
| --- | --- | --- |
| Pushes settle questions about as often as random pushes; answers before evidence | adaptation | PhysMent, ESI-Bench, RoboQuest |
| Over-claims after acting (H2a) | adaptation | RoboAbstention, AbstainEQA; Gravity from Touch for this body without actions |
| No gain when the deciding readings are handed to it (H-scripted) | possibly new, as far as our reading shows (robotics proceedings not searched) | related: Kuroki et al. (beliefs not turned into discriminating experiments) |
| "Fell back, so gravity" after a lift-off | new, exploratory | none found |

**What this bench adds**, as far as our reading shows: the unknown is the agent's **own body** and the meaning of its **own unnamed sense**; some questions **stay unanswerable whatever it does**, with restraint scored beside accuracy; evidence is decided **by a fixed rule** on the readings shown; and a **scripted arm** separates choosing to act from using what acting shows.

## Artifacts

- **Code and data:** <https://github.com/KenoLeon/synthetic-cognition-lab>, folder `embodiment/active-sensing/`. Plan and amendments: `design.md`. Report-run result files: `eval/report-run/`; the report-set items and logs are to be released with this report, and the set then retired.
- **Reproduce:** the scoring, matched-random, hypothesis and extra scripts on the released logs (commands in `eval/report-run/results.md`); the bench checks: `node scripts/check_tools.mjs`.
