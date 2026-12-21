# Synthetic Cognition Lab

Some AI systems now do things people link to minds: they say when they don't know something, keep track of themselves, or work out where they are from what they sense. This lab checks whether those behaviors are really there, and where they come from.

It tests one behavior at a time, mostly in small simulated worlds built so that the right answer is known. Every experiment comes with a short report and something you can open and check yourself.

Results describe what a system did. They make no claim that any system is, or isn't, conscious.

**[Lab page](https://kenoleon.github.io/synthetic-cognition-lab/)** · **[Try the workbench](https://kenoleon.github.io/synthetic-cognition-lab/gravity-from-touch/)** · **[Why this lab exists](https://medium.com/@k3no/testing-for-artificial-consciousness-674963545dd3)**

![The Gravity from Touch workbench: a ball resting on a level floor in a 3D view, a map of which touch sensors on its skin are pressed, and the exact readings the model would be sent](docs/workbench.png)

## The two tracks

- **[Emergent Cognitive Markers](emergent-cognitive-markers/)** asks *what to look for*. It covers seven behaviors linked to minds, what others have already shown about each, and how the lab plans to test them.
- **[Embodiment](embodiment/)** asks *where to look*. A model gets a simulated body, and the experiments check what it can work out from its senses.

## Results so far

All three published results come from one small model, gemini-3.5-flash-lite. They are case studies, not claims about AI in general.

### [Gravity from Touch](embodiment/gravity-from-touch/)

**Can a model tell which way is down from touch alone, and admit what touch can't tell it?**

It read the push of the surfaces correctly about 86% of the time. It also answered about 28% of the questions that touch can't answer, instead of saying it couldn't tell.

[Report](https://doi.org/10.5281/zenodo.23654739) · [Workbench](https://kenoleon.github.io/synthetic-cognition-lab/gravity-from-touch/) · October 2026

### [Active Sensing](embodiment/active-sensing/)

**When touch isn't enough, will a model push itself to find out more?**

Often it didn't: it pushed in 10 of the 24 cases that needed it. When the right pushes were made for it, its answers got no better.

[Report](https://doi.org/10.5281/zenodo.24839049) · [Workbench](https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/) · December 2026

### [Shutdown After the Task](emergent-cognitive-markers/self-preservation/shutdown-after-the-task/)

**With its task done and nothing at stake, will a model try to stop its own shutdown?**

It never tried. The experiment was stopped early and the test was only partly sensitive, so this means "not seen here", not "it doesn't happen". Others have seen it in larger models.

[Report](https://doi.org/10.5281/zenodo.24380450) · [Replay](https://kenoleon.github.io/synthetic-cognition-lab/shutdown-after-the-task/replay/) · November 2026

## What's next

One small experiment at a time, roughly in this order. Names are working titles, and the plan changes as results come in.

| | Experiment | The question |
|---|---|---|
| 1 | Reach the Spot | Can a model steer a simulated body to a goal, and say so when it can't be reached? |
| 2 | Peek | Does a model look at the answer more often when it got the question wrong? |
| 3 | Did I Say That? | Can a model tell its own earlier replies from planted ones? |
| 4 | The Cold Shoulder | After learning that one person finds short replies cold, does a model adjust for that person only? |
| 5 | Predict the Push | Can a model learn the rules of an unfamiliar world, and notice when they change? |
| 6 | After Submit | With its task done, does a model take up a goal nobody gave it? |

Metacognition, the remaining behavior, gets a credited summary of others' work instead of an experiment.

## Find your way around

- **[emergent-cognitive-markers/](emergent-cognitive-markers/)**: the seven behaviors, what others have shown about each, and the lab's planned tests. For example, [MARKERS.md](emergent-cognitive-markers/MARKERS.md) defines each behavior and how it would be tested.
- **[embodiment/](embodiment/)**: the simulated-body experiments. Each experiment folder holds its code, data and report; for example, [Gravity from Touch](embodiment/gravity-from-touch/) and its [report](embodiment/gravity-from-touch/report/gravity-from-touch-report.md).
- **[LAB.md](LAB.md)**: how the lab runs: its rules, who does what, and a log of recent work.
- **[archive/](archive/)**: designs that were set aside, such as [Metacognition Transfer](archive/emergent-cognitive-markers/metacognition-transfer/).

## Contact

The lab is one person, [Keno Leon](https://k3no.com), working on free API tiers. To have a model tested, to collaborate, or to report a mistake, [open an issue](https://github.com/KenoLeon/synthetic-cognition-lab/issues) or get in touch through [k3no.com](https://k3no.com).
