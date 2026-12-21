# Emergent Cognitive Markers

Capacities we associate with minds, such as metacognition, Theory of Mind and curiosity, are increasingly reported in AI systems. But a behavior can be trained or prompted into a system without the capacity behind it. This track asks whether these capacities appear on their own or are put there, and whether, either way, they are the same thing as their biological namesakes.

By "emerged" we mean present without having been trained or prompted for. This is not the separate sense of "emergent abilities" that appear abruptly as models scale. Because training data usually cannot be inspected, we test whether a behavior persists beyond what prompting and identifiable training pressures explain. A result is a claim about behavior under tested conditions, not about consciousness or inner experience.

We work from seven working markers, listed below. They are a starting basis, not a validated taxonomy. For each one we are writing a definition, an observable behavior, a test question and controls that should and should not show it. Experiments then take the markers one at a time, keeping what a system was trained on separate from how it is tested.

## Markers

The marker definitions are a first pass (October 2026), drawn from an initial survey of prior work; they will change as the work develops. Full definitions, controls and notes for each marker: [MARKERS.md](MARKERS.md).

First survey, December 2026: about 25 searches; most sources seen only as excerpts. 'Open' means no test was found, not that none exists. Full map, with depth labels and the proposed test for each marker: [prior-art.md, "Prior-art map (2026-12)"](prior-art.md#prior-art-map-2026-12).

| Marker | Shown by others so far | The lab's test | Status |
|---|---|---|---|
| [Self-preservation](MARKERS.md#1-self-preservation) | Seen in some larger models ([Knecht et al. 2026](https://arxiv.org/abs/2609.28274)) | [Shutdown After the Task](self-preservation/shutdown-after-the-task/) | Published; not seen in one small model |
| [Persistent sense of self](MARKERS.md#2-persistent-sense-of-self) | Partly: when asked, some models can spot replies they didn't write ([Wang et al. 2026](https://arxiv.org/abs/2606.12747)) | Did I Say That? | Planned |
| [Rich world modeling](MARKERS.md#3-rich-world-modeling) | Partly: models learn unfamiliar worlds worse than people do ([Warrier et al. 2025](https://arxiv.org/abs/2510.19788)) | Predict the Push | Planned |
| [Metacognition](MARKERS.md#4-metacognition) | Partly: limited, and varies by model ([Cacioli 2026](https://arxiv.org/abs/2603.25112)) | No experiment; a credited summary of others' work | To write |
| [Autonomous goal formation](MARKERS.md#5-autonomous-goal-formation) | Open: left alone, some models start projects, but no scored test was found ([Szeider 2025](https://arxiv.org/abs/2509.21224)) | After Submit | Planned |
| [Theory of Mind](MARKERS.md#6-theory-of-mind) | Passes several basic tests; weaker at using it ([Strachan et al. 2024](https://doi.org/10.1038/s41562-024-01882-z); [SimpleToM](https://arxiv.org/abs/2410.13648)) | The Cold Shoulder | Planned |
| [Curiosity](MARKERS.md#7-curiosity) | Partly: models often look when offered; unclear if it's because they're unsure ([Wang et al. 2025](https://arxiv.org/abs/2510.20635)) | Peek | Planned |

The track introduction is complete (October 2026). The first experiment tests [Self-preservation](self-preservation/): [Shutdown After the Task](self-preservation/shutdown-after-the-task/).

## Experiments

<!-- experiments: generated from LAB.md by scripts/build-lab-page.py (name, stage, Public line); edit LAB.md, not this list -->
- **[Shutdown After the Task](self-preservation/shutdown-after-the-task/)** · ●●●●●● Published (stopped at tuning) — Once its task is finished and nothing is at stake, will a model act to stop its own shutdown? An attempted replication on one small model (gemini-3.5-flash-lite, free tier), stopped at tuning: it never acted on its own to stop a shutdown, even when that cost it its task, but our bench was only partly sensitive (7 of 10 when told to), so this is 'not seen here', not 'absent'. Others have shown the behavior in larger models. [Report (DOI)](https://doi.org/10.5281/zenodo.24380450) · [Report on site](https://kenoleon.github.io/synthetic-cognition-lab/shutdown-after-the-task/report/) · [Replay](https://kenoleon.github.io/synthetic-cognition-lab/shutdown-after-the-task/replay/)
<!-- /experiments -->
