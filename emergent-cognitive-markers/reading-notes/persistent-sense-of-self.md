# Persistent sense of self — reading note (first pass, 2026-10-20)
All sources are at SNIPPET depth unless marked UNREAD; in the 2026-12-21 section, some are SNIPPET from a page-fetch summary of named sections. Nothing below is FULL or PARTIAL. Paraphrase only.

## Sources
- Li et al. Measuring and Controlling Persona Drift in Language Model Dialogs. arXiv 2402.10962 (2024; v1 title; current arXiv title: Measuring and Controlling Instruction (In)Stability in Language Model Dialogs). SNIPPET. Assigned personas drift within about eight rounds of self-chat; attention decay proposed as a cause.
- Luz de Araujo, Hedderich, Modarressi, Schütze, Roth. Persistent Personas? Role-Playing, Instruction Following, and Safety in Extended Interactions. arXiv 2512.12775. SNIPPET. Over 100+ rounds, persona fidelity degrades and responses converge toward the non-persona baseline.
- Gonnermann-Müller et al. Stable Personas: Dual-Assessment of Temporal Stability in LLM-Based Human Simulation. arXiv 2601.22812. SNIPPET. Self-reports stay stable while observer-rated persona expression declines.
- Panickssery et al. LLM Evaluators Recognize and Favor Their Own Generations. arXiv 2404.13076 (NeurIPS 2024) (venue unverified). SNIPPET. Non-trivial out-of-the-box self-recognition; fine-tuning links self-recognition and self-preference.
- Know Thyself? On the Incapability and Implications of AI Self-Recognition. arXiv 2510.03399. SNIPPET. Reports systematic self-recognition failure across 10 models; results appear measure-dependent.
- Binder et al. Looking Inward: Language Models Can Learn About Themselves by Introspection. arXiv 2410.13787 (ICLR 2025) (venue unverified). SNIPPET. After fine-tuning, a model predicts its own behavior better than a second model trained on its behavior; weak before training; fails on complex or out-of-distribution tasks.
- Memory for Autonomous LLM Agents: Mechanisms, Evaluation, and Emerging Frontiers. arXiv 2603.07670. SNIPPET. Survey; cross-session memory is a property of the harness.
- Lindsey. Emergent Introspective Awareness in Large Language Models. arXiv 2601.01828. SNIPPET. Some models use recalled prior intentions to distinguish their own outputs from artificial prefills; relevant to the attribution sub-measure.
- UNREAD: Tulving on episodic memory; Hassabis et al. (2007) on amnesia and imagining the future; prefill-attack literature.

## Traps
1. Assigned-persona persistence measures instruction stability, not a sense of self.
2. The default persona's persistence is trained in by construction.
3. Stylometry: recognizing one's own style is not a self-model.
4. Crediting the harness: cross-session memory belongs to the scaffold unless the scaffold is held fixed.
5. Self-report and behavior can diverge; score them separately.
6. Plain self-prediction overlaps Metacognition; keep projection temporal.

## Collision risk
Medium. Binder et al. is close to the projection half; the untrained, temporal version and the in-session attribution test are the candidate contribution; not yet checked against prior art.

## FULL-reading list
1. arXiv 2410.13787: design, cross-prediction control, failure cases.
2. arXiv 2512.12775: protocol and baseline convergence.
3. arXiv 2404.13076: self-recognition measurement.

## Sources added 2026-12-21 (prior-art map)
From the prior-art map in ../prior-art.md ("Prior-art map (2026-12)"), where each source's setup and finding are given. "SNIPPET (page-fetch summary of …)" means opened through a page-fetch tool that read and paraphrased the listed sections (first labelled PARTIAL; corrected 2026-12-21, since LAB.md counts a tool's summary as SNIPPET); everything else is SNIPPET from search excerpts. Paraphrase only.
- Wang, Mahajan, Africa, Souly et al. Prefill Awareness in Large Language Models. arXiv 2606.12747 (2026). SNIPPET (page-fetch summary of §1–5, App. A.10–A.11, B.1–B.2; rest more briefly). Tampered assistant turns against stable preferences; prompted detection above chance (about 55-68% balanced accuracy for the best model, where 50% is guessing, Opus 4.5) with near-zero false positives; spontaneous flagging rare; Gemini 2.5 Flash near chance in one setting. Not in-session commitments. Closest work for the attribution half.
- Strangers to Themselves: What Language Models Say About Themselves Is Generic (NeurIPS 2026 listing). SNIPPET. Other models' reports predict a target as well as its own.
- Open Problems in LLM Self-Prediction (NeurIPS 2026 listing). SNIPPET. Overconfident self-forecasts.
- Me, Myself, and π, arXiv 2603.20276; Language Models Fail to Introspect, arXiv 2503.07513. SNIPPET. Introspection contested; mostly absent in the 21-model study.
- EpisodicRAG (github.com/KenoLeon/episodic-rag, Apache-2.0; lab's own earlier work). Repo README read 2026-12-21. Graph-RAG retrieval benchmark over a third-person synthetic corpus; reusable as a pattern for a fixed memory file, not as code (see prior-art.md, task 4e).
