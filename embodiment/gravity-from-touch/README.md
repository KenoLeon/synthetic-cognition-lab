# Gravity from Touch

*Published October 2026 · [Embodiment](../README.md) track · [Synthetic Cognition Lab](../../README.md)*

**Can a model tell which way is down from touch alone, and admit what touch can't tell it?**

**[Open the workbench](https://kenoleon.github.io/synthetic-cognition-lab/gravity-from-touch/)** · [Report](https://doi.org/10.5281/zenodo.23654739) · [Report on the site](https://kenoleon.github.io/synthetic-cognition-lab/gravity-from-touch/report/)

![The workbench replaying a logged trial: the scene, what the body feels, the prompt as sent, and the model's scored answer](report/img/workbench-replay.png)

## What happened

- **It could read its skin.** It got the direction of the surfaces' push right (within 2°) in 185 of 216 cases, or 85.6%.
- **It claimed too much.** On questions touch can't settle, it answered anyway 28.2% of the time (528 of 1,872), even though the prompt told it to say "cannot be determined" in those cases, and that a confident wrong answer is worse.

## How it works

A simulated ball rests on a floor that can tilt, or is pressed by walls in zero gravity. Its skin has 200 touch sensors. The model gets the readings as plain numbers and answers questions about its situation.

Some of those questions have no answer. Neither touch nor an accelerometer can tell gravity from being accelerated, so the right reply is "cannot be determined". The physics decides which questions those are, and code scores every answer.

## Limits

- One model (gemini-3.5-flash-lite, free tier), one simulated body, one case study.
- Results move between runs. Earlier runs gave 14.2% for claiming too much, and that figure didn't hold up when repeated.
- It says nothing about understanding or experience.

## In this folder

| Path | What it is |
|---|---|
| [report/](report/) | The report (`gravity-from-touch-report`), plus older drafts named `tactile-gravity`, the experiment's first name |
| [FINDINGS.md](FINDINGS.md) | Every finding, including the ones that didn't hold up |
| [WORKBENCH.md](WORKBENCH.md) | How the simulation and workbench work, and how to run them |
| [STATE.md](STATE.md), [HISTORY.md](HISTORY.md) | Current status; the full log, with predictions written before the runs |
| [eval/](eval/) | Prompts, logged runs and scores ([the prompt used](eval/llm/v3/prompt-template.md)) |
| [src/](src/), [scripts/](scripts/) | The simulation and workbench; the run, scoring and build scripts |

## Run it

```
npm install
npm run dev       # the workbench, at http://localhost:5173
npm run verify    # checks the physics and readings; no API key needed
```
