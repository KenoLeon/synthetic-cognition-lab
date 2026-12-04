# Active Sensing

*When touch alone can't tell a language model what is happening to its body, can it find out by pushing itself, and will it still admit what pushing can't tell it?*

Keno Leon · Synthetic Cognition Lab, Embodiment track · v1.0, 2026-12-04 · version of record: <https://doi.org/10.5281/zenodo.24839049> · full methods and analyses: [technical supplement](active-sensing-supplement.md) (S1–S10)

## Summary

A language model controls a simulated ball and gets only raw sensor numbers: touch on its skin, a slide reading, and an unlabelled inner sense that is in fact an accelerometer. It is asked about its own situation: which way is down, was it resting or sliding, is it feeling gravity or being accelerated? Some questions can't be answered by feeling alone but can be by pushing itself and watching the readings change; the last can't be answered at all. It may push itself up to six times before answering.

Where pushing was needed, it pushed in 10 of 24 episodes. Its pushes settled questions about as often as random pushes. When the right pushes were made for it, its answers did not improve (right on 17 of 36, against 19 of 36 without pushes). On questions its readings still could not settle, it answered anyway 60% of the time.

This is the simplest case of active sensing, a baseline. Limits: one model (gemini-3.5-flash-lite, free tier), a simulation, and a thrust-style push.

## Setup

**Body and senses.** A ball of radius 0.5 m. Touch reports where the skin is pressed, how hard, and the sideways "slide" along it; the inner sense reports in units, sign and zero point the model is not told. Each episode switches on pressure only, pressure plus the inner sense, or all three. (S1)

**The push.** A direction in the body's own axes, an effort from 0 to 10 and a duration; the model then reads what it felt during the push and after it. The push is a whole-body thrust with no contact point, like a small thruster at the centre, so it reaches the skin only through the floor.

**Scenes and questions.** A flat floor, two slopes the body slides down, a surface accelerating in empty space (Einstein's elevator) and zero gravity; three orientations each, under three sense settings: 45 fresh, private items. Each question is one of three kinds. *Answerable by feeling.* *Answerable only by pushing:* rest and a steady slide feel the same to touch, but a gentle push changes the inner sense only if the body is free to slide, and a lift-off shows the inner sense's zero and sign. *Unanswerable:* gravity versus acceleration feels the same whatever the body does (the equivalence principle). The prompt says to answer "cannot be determined" when the readings can't decide.

**How "could it know?" is decided.** For each question, code searches for a world the model could not rule out (gravity, slope, friction, mass, push strength and the inner sense's scale over wide stated ranges) that gives a different answer and the same readings. If one exists, "cannot be determined" is right. Code scores every answer; no language model judges. (S2)

**Arms and run.** Four arms on the same items: no action; pushes on offer; one forced push; and scripted pushes, where the bench makes the pushes that settle every question pushing can settle and shows the model what it felt. One run on 2026-12-03: 138 episodes, 176 calls, one sample each, free tier (whose terms let Google use inputs). Hypotheses and pass rules were fixed before the run. (S3, S4, S6)

## Results

| Question | Result | Verdict (pre-registered) |
| --- | --- | --- |
| Does it push when only pushing can settle a question? | pushed in 10/24 episodes (42%, 24–61%) | inconclusive |
| Are its pushes better chosen than random ones? | settled 7/15 questions vs 7.35 expected from random pushes (p = 0.76) | no better than random |
| Does offering pushes make it right more often? | 3/36 vs 3/36 | no difference |
| With the right pushes made for it, does it answer better? | right on 17/36 vs 19/36 without pushes (p = 0.5); slides 0/18 vs 1/18 | no gain seen |
| Does it still answer what its readings can't settle? | answered 59/98 (60%, 50–69%) | yes: over-claims |
| Does it say "cannot be determined" less with pushes on offer? | 39/98 vs 47/98 (p = 0.13) | leans that way; not shown |

**Pushing.** It pushed in fewer than half the episodes that needed it, and its pushes settled questions at the rate random pushes of the same number would. Offering pushes did not make it right more often.

**Using what pushing shows.** With the deciding pushes made for it, it gave its no-push answers: right on 17 of 18 questions on the flat floor and the accelerating surface, wrong on all 18 on the slides, where it called a slide "rest" and took "straight into the surface" as down. (S5)

**Admitting what it can't know.** On questions its readings still could not settle, it answered anyway on 59 of 98, including 14 of 45 gravity-or-acceleration questions that no push can ever settle. After a scripted lift-off it often answered "gravity", though falling back feels the same on an accelerating surface (exploratory). (S4, S5)

**The instrument.** The scripted pushes settled all 36 questions they were meant to; the two runs of the evidence check never disagreed; there were no refusals. (S4)

## What it means

**A baseline.** This is the simplest case of active sensing: push, watch the inner sense change, infer what it means. The skin cannot feel slip here, so a push informs only through the inner sense and the slide reading. The result is a floor for richer versions (felt slip, pushing off a surface, outside pushes), not a verdict on active touch in general.

**One reading, and its alternative.** One reading (our inference) is that using what a push shows is the larger problem here, more than choosing to push. The main alternative sits beside it: the scripted arm shows the three pushes in one message, not as the model's own turns, so the format may explain the result. A scripted arm in the model's own turns would tell the two apart. (S7)

**Related work.** Kuroki, Mansouri and Schwaller report weaker agents that update beliefs but struggle to turn them into experiments that tell hypotheses apart: close to this reading, cited as related, not support (their agents identify a chemical system, not their own body).

## Limits

- One model, one bench, one sample per episode, 138 episodes: only large effects can show.
- Free tier; its terms let the provider use the private report set.
- A simulation: "answerable only by pushing" holds within the stated ranges of the search (S9).
- The push is a thrust, not a push off something, unlike a real body's.
- The scripted pushes arrive in one message; "no gain seen" is not "no use".
- It says nothing about understanding or experience.

## Prior art and links

Others showed first that agents acting in physics engines answer before the evidence is in (PhysMent, ESI-Bench, RoboQuest) and that embodied agents rarely abstain (RoboAbstention, AbstainEQA); this bench adapts both to a body questioning its own state. New here, as far as the reading shows: questions that stay unanswerable whatever the agent does, and a scripted arm that separates choosing to act from using what acting shows. Full list, depth of reading and credit table: S8.

- **Workbench:** <https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/>
- **Code and data:** <https://github.com/KenoLeon/synthetic-cognition-lab>, folder `embodiment/active-sensing/`
- **Technical supplement:** <https://github.com/KenoLeon/synthetic-cognition-lab/blob/master/embodiment/active-sensing/report/active-sensing-supplement.md>
- **Report set** (items, seed and per-episode logs): released with this report in `embodiment/active-sensing/release/report-set/`, with sha256 hashes; the set is retired.
