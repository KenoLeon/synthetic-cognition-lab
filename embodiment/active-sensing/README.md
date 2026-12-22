# Active Sensing

*Published December 2026 · [Embodiment](../README.md) track · [Synthetic Cognition Lab](../../README.md) · follows [Gravity from Touch](../gravity-from-touch/)*

**When touch alone can't tell a model what's happening to its body, can it find out by pushing itself, and will it still admit what pushing can't tell it?**

**[Open the workbench](https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/)** · [Report](https://doi.org/10.5281/zenodo.24839049) · [Report on the site](https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/report/)

![The workbench replaying a logged development episode: the scene, what the body feels, the readings as sent, and the model's scored answer](eval/bench/bench-replay.png)

## What happened

- **It often didn't push.** It pushed in 10 of the 24 episodes where pushing was needed, and its pushes settled about as many questions as random ones would.
- **Better pushes didn't help.** When the right pushes were made for it, it got 17 of 36 answers right, against 19 of 36 with no pushes.
- **It claimed too much.** On questions its readings still couldn't settle, it answered anyway 59 times out of 98.

## How it works

A simulated ball sits on a floor, slides down a slope, rides an accelerating wall, or floats. The model gets raw numbers from its touch sensors and from an unlabeled inner sense. It may push itself up to six times and feel what follows. Then it answers: which way is down, is it resting or sliding, and is it feeling gravity or being accelerated?

Pushing can settle some of these questions, but never the last one. The physics decides which, and code scores every answer.

## Limits

- One model (gemini-3.5-flash-lite, free tier), one simulated body, one try per episode. Only large effects can show.
- The push acts like a small thruster at the ball's center. Real bodies push off something.
- The pushes made for the model were shown in a single message, not as its own turns. That format may explain why they didn't help.
- It says nothing about understanding or experience.

## In this folder

| Path | What it is |
|---|---|
| [report/](report/) | The three-page report and its technical supplement |
| [design.md](design.md) | The plan and the predictions, with dated changes made before each run |
| [WORKBENCH.md](WORKBENCH.md) | How the workbench works, how to run its checks, and a full file list |
| [STATE.md](STATE.md), [HISTORY.md](HISTORY.md) | Current status; the full log |
| [prompt-template.md](prompt-template.md) | The prompt the model got |
| [release/report-set/](release/report-set/) | The released test items, logs and scores |
| [eval/](eval/) | Development runs, checks and result tables |
| [src/](src/), [bench/](bench/), [scripts/](scripts/) | The experiment; the workbench page; the run, scoring and build scripts |

## Run it

It uses Gravity from Touch's packages. From this folder:

```
cd ../gravity-from-touch && npm ci && cd ../active-sensing
node scripts/bench_equivalence.mjs    # checks the workbench against the experiment's own code; no API key needed
node scripts/build_bench.mjs          # builds the workbench into dist/bench/
```
