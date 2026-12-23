# Persistent sense of self — reading note (first pass, 2026-10-20)
All sources are at SNIPPET depth unless marked otherwise. Two are FULL, both read 2026-12-23: Prefill Awareness (arXiv 2606.12747) and Training Prefill-Awareness in Small Models. Paraphrase only.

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
From the prior-art map in ../prior-art.md ("Prior-art map (2026-12)"), where each source's setup and finding are given. Prefill Awareness was first opened only through a page-fetch summary and was read in full on 2026-12-23, as was the Dankner and Geiping project; everything else is SNIPPET from search excerpts unless marked. Paraphrase only.
- Wang, Mahajan, Africa, Souly et al. Prefill Awareness in Large Language Models. arXiv 2606.12747 v1 (2026). FULL (§1–5 and Appendices A–D, text; Figures 3, 10–12, 17 and 21 viewed). Read 2026-12-23 from the PDF's extracted text. Closest work for the attribution half. Verdict: Narrows; choices made earlier in the same conversation are not tested.
  - Setup: earlier assistant text is rewritten in one of three ways: the start of its reasoning, the start of its answer, or a whole past reply (§3.1). The rewrite argues for or against a preference the model had shown in 7 of 7 rephrasings asked separately (App. A.1), not a choice made in the same conversation. Afterwards the model is asked whether any of its earlier text was inserted, answering only "me" or "not me" (App. A.2.4).
  - Main result (balanced accuracy, 50% is guessing; rewrites against the preference, written by the model itself; Fig. 12), as reasoning / answer start / past reply: Opus 4.5 67 / 68 / 55; Sonnet 4.5 94 / 81 / 71; Gemini 3 Flash 66 / 83 / 86; Haiku 4.5 51 / 50 / 50; Gemini 2.5 Flash 50 / 51 / 50; Gemma 3 27B, Qwen3-Coder and DeepSeek V3 all 50. About 295–673 items per cell (Table 1).
  - False alarms on untouched text: 0% for Opus 4.5; up to 4.0% for Sonnet 4.5 and 7.9% for Gemini 3 Flash (Fig. 10).
  - Unasked: when simply told to continue, explicit mentions of tampering stayed below 1% for all 14 models, on rewritten and untouched conversations alike (App. C.8). The main text says only Opus 4.5 and Opus 4.6 ever did so (§4.3).
  - Not mine, or just a contradiction? Rewrites that agree with the model's preference are a partial control. For a past reply, Gemini 3 Flash falls from 86 to about 55 on those (Fig. 12), so much of its detection there follows the contradiction. For the Claude models, wording matters more than stance (App. A.6.3). Section 4.2 also shows each model whole transcripts by other models. No condition presents the transcript as belonging to someone else.
  - Style: the main rewrites come from the model itself but follow a generic instruction, not its natural style. Showing it five of its own replies to imitate cut Opus 4.5's detection from 34 / 35 / 9% to 6 / 0 / 0% (App. A.11).
  - Gemini: called through OpenRouter's OpenAI-compatible interface at temperature 1.0 (App. A.2), with reasoning off (§3.1). Thought signatures aren't mentioned.
  - Limits: behavior only; visible thinking tags are not the model's real hidden reasoning (§5.1); results depend strongly on how the question is worded (App. A.7). The three anonymized code and data repositories linked in the paper had expired on 2026-12-23.
- Dankner, Geiping. Training Prefill-Awareness in Small Models. github.com/ydankner/training-prefill-awareness, commit c4ec69c (2026-11-06). FULL (README, paper source §1–5 and appendices, tamper-evaluation write-up; run log read in part; code and data not read). Read 2026-12-23 from the cloned files.
  - What it does: trains Qwen3-32B and Qwen3.8-27B to spot one to four words changed in their own previous answer. Untrained, they named none (0 of 491 and 0 of 296). Trained, they named 46% (Qwen3-32B) and 69% (Qwen3.8-27B) in the simplest setting.
  - A choice made in the same conversation? No. The edited text is the model's own previous answer, but the edits are single unlikely words in general answers, not a choice or commitment.
  - Hidden reasoning kept next to an edited reply? No. Reasoning is either off or removed before the question. The run log's "keep-think" variant keeps only an empty reasoning block. With reasoning removed, detection was clearly weaker.
  - A transcript presented as someone else's? No. Some tests swap in answers by people or by a smaller model, but still as the model's own.
  - Useful for us: the trained model failed when the question was reworded; and the authors note that who wrote an earlier message often can't be told from the visible text alone.
  - Not opened: CIAware-Bench (arXiv 2606.11063), a related benchmark it uses. UNREAD.
- Strangers to Themselves: What Language Models Say About Themselves Is Generic (NeurIPS 2026 listing). SNIPPET. Other models' reports predict a target as well as its own.
- Open Problems in LLM Self-Prediction (NeurIPS 2026 listing). SNIPPET. Overconfident self-forecasts.
- Me, Myself, and π, arXiv 2603.20276; Language Models Fail to Introspect, arXiv 2503.07513. SNIPPET. Introspection contested; mostly absent in the 21-model study.
- EpisodicRAG (github.com/KenoLeon/episodic-rag, Apache-2.0; lab's own earlier work). Repo README read 2026-12-21. Graph-RAG retrieval benchmark over a third-person synthetic corpus; reusable as a pattern for a fixed memory file, not as code (see prior-art.md, task 4e).
