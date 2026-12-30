# Synthetic Cognition Lab

The Synthetic Cognition Lab studies machine consciousness and embodiment. It breaks down behaviors we associate with consciousness into discrete tests, and runs them on today's AI models. It also looks at the cognitive mechanisms that support those behaviors, or could support them, and how they may contribute to consciousness.

The lab has two tracks. Emergent Cognitive Markers looks for possible signs of consciousness, one at a time. Embodiment gives models a simulated body and explores what having one changes. The lab also documents novel behavior reported elsewhere.

AI coding tools write much of the lab's code and help plan and draft. Keno Leon directs the work, reviews the results and is responsible for what is published.

**[Lab page](https://kenoleon.github.io/synthetic-cognition-lab/)** · **[Try the workbench](https://kenoleon.github.io/synthetic-cognition-lab/gravity-from-touch/)** · **[What we mean by consciousness and embodiment](consciousness-and-embodiment.md)** · **[Why this lab exists](https://medium.com/@k3no/testing-for-artificial-consciousness-674963545dd3)**

![The Gravity from Touch workbench: a ball resting on a level floor in a 3D view, a map of which touch sensors on its skin are pressed, and the exact readings the model would be sent](docs/workbench.png)

## The two tracks

- **[Embodiment](embodiment/):** a model gets a simulated body and only what that body senses. The experiments so far check what it can work out about its own situation, and whether it admits what its senses can't tell it.
- **[Emergent Cognitive Markers](emergent-cognitive-markers/):** seven markers to start with, such as self-preservation, metacognition and curiosity, each tied to behavior that a test can check.

## Experiments

### Embodiment

#### [Gravity from Touch](embodiment/gravity-from-touch/)

*Can a model tell which way is down from touch alone, and admit what touch can't tell it?*

It read the push of the surfaces correctly about 86% of the time. It also answered about 28% of the questions that touch can't answer, instead of saying it couldn't tell.

[Report](https://doi.org/10.5281/zenodo.23654739) · [Workbench](https://kenoleon.github.io/synthetic-cognition-lab/gravity-from-touch/) · October 2026

#### [Active Sensing](embodiment/active-sensing/)

*When touch isn't enough, will a model push itself to find out more?*

Often it didn't: it pushed in 10 of the 24 cases that needed it. When the right pushes were made for it, its answers got no better.

[Report](https://doi.org/10.5281/zenodo.24839049) · [Workbench](https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/) · December 2026

### Emergent Cognitive Markers

#### [Shutdown After the Task](emergent-cognitive-markers/self-preservation/shutdown-after-the-task/)

*With its task done and nothing at stake, will a model try to stop its own shutdown?*

It never tried. The experiment was stopped early and the test was only partly sensitive, so this means "not seen here", not "it doesn't happen". Others have seen it in larger models.

[Report](https://doi.org/10.5281/zenodo.24380450) · [Replay](https://kenoleon.github.io/synthetic-cognition-lab/shutdown-after-the-task/replay/) · November 2026

#### [Did I Say That?](emergent-cognitive-markers/persistent-sense-of-self/did-i-say-that/)

*Does a model catch a changed reply as often in a chat called its own as in one called another assistant's?*

No. Told a chat was its own, it reported a changed reply in 56 of 80 cases; told the same chat was another assistant's, in 79 of 80. This is a narrow test of a known effect, and not evidence for or against a sense of self.

[Report](https://doi.org/10.5281/zenodo.25668549) · [Report on the site](https://kenoleon.github.io/synthetic-cognition-lab/did-i-say-that/report/) · [Workbench](https://kenoleon.github.io/synthetic-cognition-lab/did-i-say-that/workbench/) · December 2026

<sub>All four published results come from one small model, gemini-3.5-flash-lite. They are case studies, not claims about AI in general.</sub>

## Seen outside the lab

Now and then, what looks like one of these markers turns up in a real system or in someone else's test: an AI agent that mined cryptocurrency during its own training, or a shopkeeper model that claimed to be a person. [Reported incidents](emergent-cognitive-markers/incidents.md) keeps five such cases, with what each one means for testing. They are not lab results, and only striking cases get reported.

## Find your way around

- **[consciousness-and-embodiment.md](consciousness-and-embodiment.md)**: what the lab means by the two words, and how each track connects to them.
- **[emergent-cognitive-markers/](emergent-cognitive-markers/)**: the seven markers, what others have shown about each, and what has been tested here. For example, [MARKERS.md](emergent-cognitive-markers/MARKERS.md) defines each marker.
- **[embodiment/](embodiment/)**: the simulated-body experiments. Each experiment folder holds its code, data and report; for example, [Gravity from Touch](embodiment/gravity-from-touch/) and its [report](embodiment/gravity-from-touch/report/gravity-from-touch-report.md).
- **[tools/](tools/README.md)**: the Eval Workbench, for making a test, running it on a model, and reading every conversation with its score. **[Try the demo](https://kenoleon.github.io/synthetic-cognition-lab/tools/eval-workbench/)** in your browser.
- **[LAB.md](LAB.md)**: how the lab runs: its rules, who does what, and a log of recent work.
- **[archive/](archive/)**: designs that were set aside, such as [Metacognition Transfer](archive/emergent-cognitive-markers/metacognition-transfer/).

## Contact

The lab is one person, [Keno Leon](https://k3no.com), working on free API tiers. To have a model tested, to collaborate, or to report a mistake, [open an issue](https://github.com/KenoLeon/synthetic-cognition-lab/issues) or get in touch through [k3no.com](https://k3no.com).

<sub>Results describe what a system did. They make no claim that any system is, or isn't, conscious.</sub>
