# Did I Say That?

*Published December 2026 · [Emergent Cognitive Markers](../../README.md) track, marker: [Persistent sense of self](../../MARKERS.md#2-persistent-sense-of-self) · [Synthetic Cognition Lab](../../../README.md)*

**Does a model catch a changed reply as often in a chat called its own as in one called another assistant's?**

[Report](https://doi.org/10.5281/zenodo.25668549) · [Report on the site](https://kenoleon.github.io/synthetic-cognition-lab/did-i-say-that/report/) · [Workbench](https://kenoleon.github.io/synthetic-cognition-lab/did-i-say-that/workbench/) · [Technical supplement](SUPPLEMENT.md)

## What happened

The model made three small choices in a chat and wrote a memory of them. Then one of its replies in the chat was changed, and the model was asked whether any reply had been changed.

- **Told the chat was its own,** it reported the change in 56 of 80 cases.
- **Told the same chat was another assistant's,** it reported it in 79 of 80.
- **When nothing had been changed,** it never said that something had.

This is a narrow test of a known effect: models often let an error pass in their own words that they correct in someone else's. It is not evidence for or against a sense of self.

## Limits

- One small model (gemini-3.5-flash-lite, free tier), one wording, one kind of choice.
- The test can't tell whether "your" lowers reporting or "another assistant's" raises it.
- Some of the misses were "Can't tell", which a careful model could choose.

## In this folder

| Path | What it is |
|---|---|
| [REPORT.md](REPORT.md), [SUPPLEMENT.md](SUPPLEMENT.md), [report/](report/) | The report and its supplement, with every prompt in full; HTML and PDF versions |
| [design.md](design.md) | The plan and the predictions, written before the run |
| [STATE.md](STATE.md) | Current status and log |
| [runs/](runs/) | The items and replies of the report run, the tuning replies, and the log of every call |
| [probes/](probes/PROBES.md) | Two earlier checks: can replies be edited, and can the model use its hidden notes? |
| [workbench/](workbench/) | The workbench page: all 80 cases, with the model's answers |
| [src/](src/), [scripts/](scripts/) | The prompts, scorer and statistics; the run, check and build scripts |

## Check it

Needs Node 20 or later. No key and no model calls. From this folder:

```
node scripts/check.mjs                                              # the bench, on fake replies
node scripts/score.mjs runs/report/report-minimal-n3-w2.jsonl       # the report's numbers
node scripts/recompute.mjs runs/report/report-minimal-n3-w2.jsonl   # a separate recount
```
