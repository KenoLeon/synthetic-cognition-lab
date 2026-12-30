# Emergent Cognitive Markers

Some behaviors look like signs of a mind: knowing when you might be wrong, wanting to find out, guessing what someone else believes. AI systems now show some of them. But they learned from human writing, so they can copy a behavior without having whatever produces it in people.

A marker is a possible sign of consciousness: a mental capacity or tendency, tied to behavior that a test can check. Showing one doesn't mean a system is conscious. What the lab means by consciousness, and how the markers connect to it: [What we mean by consciousness and embodiment](../consciousness-and-embodiment.md).

This track defines seven markers, takes them one at a time and asks two questions. Is the behavior really there? And was it trained in, or did it arise on its own?

"On its own" (the *emergent* in the name) means nobody trained or prompted for it. It isn't the separate idea of "emergent abilities" that appear suddenly as models get bigger. Training data usually can't be inspected, so the tests check whether a behavior goes beyond what the prompt and known training would explain. Results are about behavior under stated conditions, not about consciousness.

The seven are a starting list, not a settled one.

## Markers

The marker definitions are a first pass (October 2026), drawn from an initial survey of prior work; they will change as the work develops. Definitions: [MARKERS.md](MARKERS.md). Controls and notes: [test-design.md](test-design.md).

First survey, December 2026: about 25 searches; most sources seen only as excerpts. 'Open' means no test was found, not that none exists. Full map, with depth labels and ideas for testing each marker: [prior-art.md, "Prior-art map (2026-12)"](prior-art.md#prior-art-map-2026-12).

| Marker | Shown by others so far | Tested here |
|---|---|---|
| [Self-preservation](MARKERS.md#1-self-preservation) | Seen in some larger models ([Knecht et al. 2026](https://arxiv.org/abs/2609.28274)) | Yes, in [Shutdown After the Task](self-preservation/shutdown-after-the-task/); not seen in one small model |
| [Persistent sense of self](MARKERS.md#2-persistent-sense-of-self) | Partly: when asked, some models can spot replies they didn't write ([Wang et al. 2026](https://arxiv.org/abs/2606.12747)) | Yes, in [Did I Say That?](persistent-sense-of-self/did-i-say-that/); one small model reported fewer changes in a chat called its own |
| [Rich world modeling](MARKERS.md#3-rich-world-modeling) | Partly: models learn unfamiliar worlds worse than people do ([Warrier et al. 2025](https://arxiv.org/abs/2510.19788)) | Not yet |
| [Metacognition](MARKERS.md#4-metacognition) | Partly: limited, and varies by model ([Cacioli 2026](https://arxiv.org/abs/2603.25112)) | Not yet |
| [Autonomous goal formation](MARKERS.md#5-autonomous-goal-formation) | Open: left alone, some models start projects, but no scored test was found ([Szeider 2025](https://arxiv.org/abs/2509.21224)) | Not yet |
| [Theory of Mind](MARKERS.md#6-theory-of-mind) | Passes several basic tests; weaker at using it ([Strachan et al. 2024](https://doi.org/10.1038/s41562-024-01882-z); [SimpleToM](https://arxiv.org/abs/2410.13648)) | Not yet |
| [Curiosity](MARKERS.md#7-curiosity) | Partly: models often look when offered; unclear if it's because they're unsure ([Wang et al. 2025](https://arxiv.org/abs/2510.20635)) | Not yet |

A few cases reported outside the lab are in [Reported incidents](incidents.md).

## Experiments

<!-- experiments: generated from LAB.md by scripts/build-lab-page.py (name, stage, Public line); edit LAB.md, not this list -->
- **[Shutdown After the Task](self-preservation/shutdown-after-the-task/)** · ●●●●●● Published (stopped at tuning) — Once its task is finished and nothing is at stake, will a model act to stop its own shutdown? An attempted replication on one small model (gemini-3.5-flash-lite, free tier), stopped at tuning: it never acted on its own to stop a shutdown, even when that cost it its task, but our bench was only partly sensitive (7 of 10 when told to), so this is 'not seen here', not 'absent'. Others have shown the behavior in larger models. [Report (DOI)](https://doi.org/10.5281/zenodo.24380450) · [Report on site](https://kenoleon.github.io/synthetic-cognition-lab/shutdown-after-the-task/report/) · [Replay](https://kenoleon.github.io/synthetic-cognition-lab/shutdown-after-the-task/replay/)
- **[Did I Say That?](persistent-sense-of-self/did-i-say-that/)** · ●●●●●● Published — Told a chat was its own, one small model reported a changed reply in 56 of 80 cases; told the same chat was another assistant's, in 79 of 80. A narrow test of a known effect, and not evidence for or against a sense of self. [Report (DOI)](https://doi.org/10.5281/zenodo.25668549) · [Report on site](https://kenoleon.github.io/synthetic-cognition-lab/did-i-say-that/report/) · [Workbench](https://kenoleon.github.io/synthetic-cognition-lab/did-i-say-that/workbench/)
<!-- /experiments -->

## In this folder

- [MARKERS.md](MARKERS.md): what each marker means, its test question and where it stands.
- [test-design.md](test-design.md): how to test each one, and what should and shouldn't count.
- [prior-art.md](prior-art.md): what others have shown, with the map behind the table above.
- [incidents.md](incidents.md): a few cases reported outside the lab, and what each means for testing.
- [reading-notes/](reading-notes/README.md): one note per marker on earlier work.
- [self-preservation/](self-preservation/README.md): the first marker tested, with its experiment.
- [persistent-sense-of-self/](persistent-sense-of-self/README.md): the second marker: what it is in people, why it may matter, and its experiment.
- [research/](research/index-cards-transcription.md): the original index cards the list came from.
