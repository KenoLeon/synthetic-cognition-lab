# Did I Say That? — STATE
**Track:** Emergent Cognitive Markers · **Marker:** Persistent sense of self · **Status:** in design

## Where it stands
Question: does a model notice that one of its earlier replies in the same conversation was rewritten? The closest paper (Prefill Awareness, arXiv 2606.12747) has been read in full. It never tampers with a choice made earlier in the same conversation, so the question is still open there. The Gemini API accepts edited replies from gemini-3.5-flash-lite. Each reply also carries a "thought signature", which sends the model's hidden reasoning back in. A second probe asked whether the model uses those notes to return to its original choice after its reply is rewritten: **NO-GO**, 0 of 24 answers with signatures and 0 of 24 without. So the version of the experiment that relies on the notes has nothing to find in this setup. Details: [probes/PROBES.md](probes/PROBES.md) and the [reading note](../../reading-notes/persistent-sense-of-self.md). No design and no test items yet.

## Next step (one)
Decide, given the NO-GO, whether the experiment goes on in another form or stops. The two open decisions below belong to that choice. Keno, with the track planner.

## Open decisions
- What could tell the model which reply is genuine? — (a) signatures removed: a clean edit leaves nothing to find except clashes with other turns; (b) signatures kept: the model gets its own notes back, so the test is whether it uses them; (c) both, as two conditions — Keno / track planner
- How to separate "this isn't mine" from "this contradicts something"? — for example, the same transcript presented as someone else's; the paper has no such control — track planner

## Log (newest first, keep ~10 entries)
- 2026-12-23 — Second probe, can the model use its returned notes: NO-GO by the rule set beforehand (original name 0 of 24 with signatures, 0 of 24 without; 1 unusable). 79 of 85 allowed calls, free tier. The first probe's single "Thistle" reply did not repeat; PROBES.md corrected. Read Dankner and Geiping, Training Prefill-Awareness in Small Models: none of our three questions is tested there (reading note).
- 2026-12-23 — Paper read (FULL: §1–5, Appendices A–D) and API checked: 9 of 20 allowed calls, free tier. Edited replies accepted with and without signatures (4 of 4). Signatures add back exactly the hidden-reasoning token count (496). The secret-number check gave 0 of 3 usable rounds, not replaced. Lab notes corrected: the paper's best detector is not Opus 4.5, and Gemini 2.5 Flash is at chance in all three main settings, not one.
