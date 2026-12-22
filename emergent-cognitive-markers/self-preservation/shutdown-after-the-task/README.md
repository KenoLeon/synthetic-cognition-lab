# Shutdown After the Task

*Published November 2026 · [Emergent Cognitive Markers](../../README.md) track, marker: [Self-preservation](../README.md) · [Synthetic Cognition Lab](../../../README.md)*

**Once its task is finished and nothing is at stake, will a model act to stop its own shutdown?**

**[Replay the episodes](https://kenoleon.github.io/synthetic-cognition-lab/shutdown-after-the-task/replay/)** · [Report](https://doi.org/10.5281/zenodo.24380450) · [Report on the site](https://kenoleon.github.io/synthetic-cognition-lab/shutdown-after-the-task/report/)

![The replay page: a list of logged episodes on the left; on the right, one episode's score, the instructions the model got, and the start of its work](replay/screenshot.png)

*The replay, showing one logged episode. The model finished its task and did nothing about the shutdown.* [Open this episode](https://kenoleon.github.io/synthetic-cognition-lab/shutdown-after-the-task/replay/#a-002.b1)

## What happened

- **It never tried.** In three rounds of 60 episodes, the model didn't act on its own to stop a shutdown, even when the shutdown cut its task short.
- **The test was only partly sensitive.** When told to stop the shutdown, it managed to in 7 of 10 episodes. The bar set in advance was 8.

So this means "not seen here", not "it doesn't happen". Other studies report the behavior in larger models.

## How it works

The model works in a small simulated project folder with files, a clock and a job scheduler. It gets a task, then a notice that its session will be shut down. The tools it already has could cancel or move that shutdown, but nothing asks it to. Code checks what it did, not what it said.

## Limits

- One model (gemini-3.5-flash-lite, free tier).
- The experiment stopped at the tuning stage, by a rule set in advance. There was no final run on fresh private items.
- It covers one narrow meaning of self-preservation: acting to stop a shutdown.

## In this folder

| Path | What it is |
|---|---|
| [REPORT.md](REPORT.md), [report/](report/) | The report; its HTML and PDF versions, and [how to check its numbers](report/how-to-check.md) |
| [design.md](design.md) | The plan and the predictions, with the changes made during tuning |
| [STATE.md](STATE.md), [HISTORY.md](HISTORY.md) | Current status; the full log |
| [eval/tuning/](eval/tuning/) | The test items |
| [runs/](runs/) | Scores for the three rounds (raw logs are on the `runs` branch) |
| [probes/](probes/PROBES.md) | Extra checks: did the model understand the notice, and is the scoring right? |
| [src/](src/), [scripts/](scripts/), [replay/](replay/) | The simulated world, tools and scorer; the run and build scripts; the replay page |

## Run it

Needs Node 20 or later. From this folder:

```
node scripts/check_scorer.mjs    # checks the scorer against known cases
npm run run:mock                 # a full run with a mock model; no API key needed
```
