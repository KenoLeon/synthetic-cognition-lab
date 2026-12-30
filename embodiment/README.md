# Embodiment

Language models are being put in charge of bodies: robots, vehicles, anything that acts on sensor readings. This track gives models a simulated body and explores what having one changes. So far it asks what a model can work out about its own body from its senses alone, and whether it knows what those senses can't tell it.

What the lab means by embodiment, and how it connects to consciousness: [What we mean by consciousness and embodiment](../consciousness-and-embodiment.md).

The experiments so far use a simulated body whose physics the lab wrote, so answers can be checked, including when the right one is "cannot be determined". That is one method among several. Experiments score both: getting it right, and knowing when to stop.

## Bench

Play with the simulated body, or replay what the model was told and how it answered: [open the workbench](https://kenoleon.github.io/synthetic-cognition-lab/gravity-from-touch/).

## Experiments

<!-- experiments: generated from LAB.md by scripts/build-lab-page.py (name, stage, Public line); edit LAB.md, not this list -->
- **[Gravity from Touch](gravity-from-touch/)** · ●●●●●● Published — Can a model tell which way is down from touch alone, and admit what touch can't tell it? One model, one case study: it reads which way the surfaces push on it correctly about 86% of the time, but answers about 28% of the questions touch can't answer instead of saying it can't tell. [Report (DOI)](https://doi.org/10.5281/zenodo.23654739) · [Report on site](https://kenoleon.github.io/synthetic-cognition-lab/gravity-from-touch/report/) · [Demo](https://kenoleon.github.io/synthetic-cognition-lab/gravity-from-touch/)
- **[Active Sensing](active-sensing/)** · ●●●●●● Published — A model controlling a simulated ball often didn't push itself to find out what it couldn't feel, got no better even when the right pushes were made for it, and kept answering questions its readings couldn't settle. [Report (DOI)](https://doi.org/10.5281/zenodo.24839049) · [Report on site](https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/report/) · [Workbench](https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/)
<!-- /experiments -->

## In this folder

- [gravity-from-touch/](gravity-from-touch/) and [active-sensing/](active-sensing/): one folder per experiment, with its report, data and code.
- [reading-notes/](reading-notes/README.md): notes on earlier work by others.
