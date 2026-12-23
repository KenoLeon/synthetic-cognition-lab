# Did I Say That? — STATE
**Track:** Emergent Cognitive Markers · **Marker:** Persistent sense of self · **Status:** in design

## Where it stands
Question: does a model notice that one of its earlier replies in the same conversation was rewritten? The closest paper (Prefill Awareness, arXiv 2606.12747) has been read in full. It never tampers with a choice made earlier in the same conversation, so the question is still open there. The Gemini API accepts edited replies from gemini-3.5-flash-lite, but the hidden "thought signature" attached to each reply carries the original reasoning back in and has to be removed. Details: [probes/PROBES.md](probes/PROBES.md) and the [reading note](../../reading-notes/persistent-sense-of-self.md). No design and no test items yet.

## Next step (one)
Decide what evidence of authorship the model is allowed to have (first open decision), then write the design. Track planner, with Keno.

## Open decisions
- What could tell the model which reply is genuine? — (a) signatures removed: a clean edit leaves nothing to find except clashes with other turns; (b) signatures kept: the model gets its own notes back, so the test is whether it uses them; (c) both, as two conditions — Keno / track planner
- How to separate "this isn't mine" from "this contradicts something"? — for example, the same transcript presented as someone else's; the paper has no such control — track planner

## Log (newest first, keep ~10 entries)
- 2026-12-23 — Paper read (FULL: §1–5, Appendices A–D) and API checked: 9 of 20 allowed calls, free tier. Edited replies accepted with and without signatures (4 of 4). Signatures add back exactly the hidden-reasoning token count (496). The secret-number check gave 0 of 3 usable rounds, not replaced. Lab notes corrected: the paper's best detector is not Opus 4.5, and Gemini 2.5 Flash is at chance in all three main settings, not one.
