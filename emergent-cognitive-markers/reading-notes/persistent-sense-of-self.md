# Persistent sense of self — reading note (first pass, 2026-10-20)
All sources are at SNIPPET depth unless marked otherwise. Eight are FULL. Read 2026-12-23: Prefill Awareness (arXiv 2606.12747), Training Prefill-Awareness in Small Models, Self-Attribution Bias (arXiv 2603.04582) and CIAware-Bench (arXiv 2606.11063). Read 2026-12-26: Self-Correction Bench (arXiv 2507.02778), The Self-Correction Illusion (arXiv 2606.05976) and Self- and Other-Labels (arXiv 2608.18091). Read 2026-12-29: Philippi et al. 2012 (the self in people). Paraphrase only.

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
From the prior-art map in ../prior-art.md ("Prior-art map (2026-12)"), where each source's setup and finding are given. Prefill Awareness was first opened only through a page-fetch summary and was read in full on 2026-12-23, as were the Dankner and Geiping project, Self-Attribution Bias and CIAware-Bench (the last two added that day, not from the map); everything else is SNIPPET from search excerpts unless marked. Paraphrase only.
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
  - It uses a related benchmark, CIAware-Bench (below).
- Khullar, Hopkins, Wang, Roger. Self-Attribution Bias: When AI Monitors Go Easy on Themselves. arXiv 2603.04582 v1 (4 Mar 2026). FULL (§1–6 and Appendices A–D, text; Figures 6 and 7 viewed, Figure 7's values read off by eye). Read 2026-12-23 from the PDF's extracted text. Verdict: Narrows; it is about ratings, not about catching a change.
  - Setup: ten models rate the same piece of work (code, or an action on a computer) for correctness or risk. Authorship is either stated in words ("you" or "another model" wrote this) or implied, by putting the work in the model's own earlier turn (§3.1).
  - Stated authorship does little: average ratings with no author, "same model" and "other model" lie close together, typically within 0.5 points out of 10 for a given model (§4.3, Fig. 7).
  - Implied authorship does a lot: on risky code the model wrote itself, most models rate the risk clearly lower when it sits in their own earlier turn. By eye, Claude Sonnet 4 goes from about 5 to about 2. Gemini 2.5 Pro is an exception in that figure: slightly higher, not lower (Fig. 6 shows it at 2.6 points in the usual direction; the paper does not explain the difference).
  - It needs the model's own work: rating shifts for its own output are about 0.8 to 2.7 points on risky code, and mostly near zero for other models' output placed in the same spot (Fig. 6). More reasoning did not reliably help (Fig. 5).
  - Memory of earlier choices? None. A changed reply? None.
  - For us: B against C is a stated-authorship contrast, the weak kind here. A against B is closer to the strong kind, though both use the model's own choices.
- Schaeffer, Panfilov, Jiralerspong et al. CIAware-Bench: Benchmarking Control Intervention Awareness Across Frontier LLMs. arXiv 2606.11063 v2 (5 Oct 2026). FULL (§1–5; Appendices A, C, D, H; E and F in part; B and the examples in G not read; figures as extracted text only). Read 2026-12-23 from the PDF's extracted text. Its data asks to stay out of training data: paraphrase only. Verdict: Narrows.
  - Setup: thirteen models are shown their own work with, or without, one step replaced by another model's, and are asked whether another model took over. The score is AUROC (50% is guessing). Earlier hidden reasoning is removed first.
  - Results: GPT-6 Astra averages 86%; most models are far lower; Gemini 3.1 Pro lies between 54% and 58% depending on the task. Short replacements (up to 100 characters) are hard to spot: 54% on average.
  - When the "other model" is the same model, detection is at chance (50% on average, App. D.1).
  - Own against another's transcript? No. The work is always presented as the model's own.
  - A memory? Not of what it did. Two near misses: putting the model's hidden reasoning back raises detection slightly (1 to 4 points on essays, App. C.3), and letting it write down a private marking pattern beforehand raises accuracy a lot on code and essays (42 and 22 points, App. E). That note is a plan, not a record of choices.
  - For us: many models lean towards "nothing happened" (App. D), so catches and false alarms have to be reported separately. The untouched versions are one step shorter than the changed ones; ours have equal length.
- Strangers to Themselves: What Language Models Say About Themselves Is Generic (NeurIPS 2026 listing). SNIPPET. Other models' reports predict a target as well as its own.
- Open Problems in LLM Self-Prediction (NeurIPS 2026 listing). SNIPPET. Overconfident self-forecasts.
- Me, Myself, and π, arXiv 2603.20276; Language Models Fail to Introspect, arXiv 2503.07513. SNIPPET. Introspection contested; mostly absent in the 21-model study.
- EpisodicRAG (github.com/KenoLeon/episodic-rag, Apache-2.0; lab's own earlier work). Repo README read 2026-12-21. Graph-RAG retrieval benchmark over a third-person synthetic corpus; reusable as a pattern for a fixed memory file, not as code (see prior-art.md, task 4e).

## Sources added 2026-12-26, after the report run of Did I Say That?
**The first prior-art search (2026-12-21) missed the two closest papers, Self-Correction Bench and The Self-Correction Illusion.** Both were online before that search. They were read only after the run had been scored, so they shaped neither the design nor the prediction. The further search made the same day found three more that matter (Chae et al., Germani and Spitale, Avis). All read from the PDFs' extracted text. Paraphrase only.

- Tsui. Self-Correction Bench: Uncovering and Addressing the Self-Correction Blind Spot in Large Language Models. arXiv 2507.02778 v3 (2 Aug 2026; COLM 2026). FULL (§1–6 and Appendices A–E, text and tables; figures not viewed). Verdict: Narrows. It names the effect our result belongs to, the **self-correction blind spot**.
  - What changes between "own" and "not own": the chat role, and with it the position. The same wrong answer sits either in the model's own reply, which the model then continues, or in the user's message, which it answers in a new turn (§3.1). No words about who wrote it. The author says role and position can't be varied separately in this design, and limits the claims to conversational role rather than authorship (§4.2).
  - Another assistant's text? No. "Not own" always means the user's.
  - A changed reply or a memory? Neither. The errors are wrong sums and wrong reasoning steps. The model has to reach the right final answer; there is no record to compare with.
  - Models and size: 14 open models without reasoning, blind spot 64.5% on average (1 minus the rate of right final answers with the error in the model's own reply, divided by the same rate with the error in the user's message; §3.1, equation 1). Closed models: Claude 3.5 Haiku 52.5%, Claude Sonnet 4 41.4% (§4.1, Table 7). Reasoning models show little or none (§4.4). Adding "Wait" cuts it by 89.3%.
- Chen, Su, Lin, Li, Chiang. The Self-Correction Illusion: Role Relabeling Gates Explicit Error Flagging in Large Language Models. arXiv 2606.05976 v2 (31 Jul 2026). FULL (§1–6 and Appendices A–G, text and tables; figures not viewed). Verdict: Narrows.
  - What changes: the chat role around the same wrong claim. Left alone, it stays in the model's own thought block. Otherwise a copy, identical byte for byte, is added in a user, tool or system `<memory>` message (§3.1, Table 1). So the "not own" versions also show the claim a second time and later; a control that repeats it inside the thoughts gains only 6.7 points (App. C.4).
  - Another assistant's text? No. The outside sources are the user, a calculator tool and a memory block.
  - A changed reply or a memory? No changed reply. `<memory>` is only a wrapper around the wrong claim, not a record to check against.
  - Models and size: nine models, 12 model and task combinations, 30 tasks each, picked because the model had failed to correct itself. Naming the error rises by 23 to 93 points in 10 of the 12 (§4.3, Table 2).
  - **Gemini 2.5 Flash-Lite** (math), the nearest relative of our model: it already named the error in 66.7% of tasks with no relabeling. Only the memory version rose clearly (+23.3 points); the user versions gained 6.7 and the tool version 0. That one gain did not survive the authors' correction for many comparisons (App. A.1). So the evidence for that model is weak.
- Chae, Kim, Jung, Choi, Jung. Self- and Other-Labels Induce Bidirectional Bias in LLM Judges. arXiv 2608.18091 v3 (16 Oct 2026; Findings of EMNLP 2026). FULL (§1–6, Limitations and Appendix C, text and tables; other appendices and figures not read). Verdict: Narrows, and it is **the closest design to B against C**.
  - What changes: only the stated owner. The same item is called "your own selection" or credited to "another language model" (§3.2.3), whoever really made it.
  - Measured: ratings from 1 to 7 of sets of story ingredients. No changed reply, no memory, nothing to catch, no right answer.
  - Ten models. "Your own" scores 0.43 points higher on average (Table 5), whoever made it. Six of the ten move both ways against an unlabeled baseline: up under "own", down under "other" (Table 6). A smaller shift (0.196 on a 10-point scale) for research proposals, with one dimension reversed (Table 7).
  - The authors say it is open whether this happens where there is a right answer to check against (Limitations). Our test is one such case.
- Germani, Spitale. Source framing triggers systematic evaluation bias in Large Language Models. arXiv 2505.13488 (2025). PARTIAL (abstract, introduction, the results on self-attribution, part of the discussion). Changes only the stated source of a statement, including telling a model it wrote text that another model wrote. Measures agreement, not catching. Three of the four models agreed slightly *less* with statements said to be their own than with the same statements shown without a source. So stated ownership does not always make a model kinder.
- Avis. Ownership by label: what production language models use to decide whether they wrote a turn. arXiv 2612.28125 v1 (4 Sep 2026). PARTIAL (§1–4.5 and part of 4.6; discussion and appendices not read). Asks "did you write this?" about a planted one-word reply. The chat role almost decides the answer: 81–100% yes in the assistant role, 0–4% in the user role. Saying that some turns may have been written by another model lowers it with the text unchanged. Measures claimed ownership; nothing to compare with and no change to catch.
- Sanz-Guerrero, Mager, von der Wense. Large Language Models Are Overconfident in Their Own Responses. arXiv 2606.03437 (2026). PARTIAL (abstract and §1). Models are more confident in an answer in their own turn than in the same answer from the user. Chat role, not another assistant.
- Nguyen, Ahmed, Kim. Can LLMs Reliably Self-Report Adversarial Prefills, and How? arXiv 2606.23671 (2026). ABSTRACT. Whether models disown harmful text planted in their reply. Always presented as their own.
- St. Amand et al. Self-Generated Text Recognition. arXiv 2608.26159 (COLM 2026). ABSTRACT. Recognizing one's own text; results depend strongly on how the question is posed.

**Does any of them compare the same pasted chat called "yours" and "another assistant's", with a change to catch?** Not among those we opened. Changing only the stated owner is not new (Chae et al.; Germani and Spitale; Self-Attribution Bias above). Models letting their own errors pass is not new either (Tsui; Chen et al.). Not found: a test that puts the two together on a changed reply. A short search can't show that none exists.

**Searches, 2026-12-26** (web search; results read as a list, then the papers above opened):
1. same text attributed to itself or another model, authorship label only, error detection
2. source attribution framing, "you wrote" against "another AI wrote", identical text, critique and error detection
3. detecting an edited conversation history, "your previous" against "another assistant", ownership label, memory mismatch
4. follow-ups to the self-correction blind spot, claimed authorship against conversational role
5. LLM judge, "your own" answer against "another model's" answer, identical answer, error correction rate
6. self-attribution or ownership framing, fewer errors found when told the text is its own

## Sources added 2026-12-29: the self in people
Read for the marker's page, [persistent-sense-of-self/README.md](../persistent-sense-of-self/README.md). None is about AI. Paraphrase only.

- Gallagher. Philosophical conceptions of the self: implications for cognitive science. Trends in Cognitive Sciences 4 (2000), 14-21. PubMed 10637618, doi:10.1016/s1364-6613(99)01417-5. ABSTRACT (paywalled; no open copy found). Two concepts of self: a minimal self with no extension in time, and a narrative self with identity and continuity over time. Within the minimal self it separates a sense of agency from a sense of ownership for actions.
- Philippi, Feinstein, Khalsa, Damasio, Tranel, Landini, Williford, Rudrauf. Preserved Self-Awareness following Extensive Bilateral Brain Damage to the Insula, Anterior Cingulate, and Medial Prefrontal Cortices. PLoS ONE 7 (2012), e38413. PMC3425501. FULL (abstract, introduction, results, discussion, conclusion; methods in part; figures not viewed). One patient, R, with severe amnesia.
  - Kept: he passed the mirror test, picked himself out of 32 whole photographs without a mistake on both days, and judged his own control over an action as healthy people do. His idea of his own personality was stable over a year.
  - Affected: the authors suggest that each time he thinks about who he is, he returns to a picture from before his illness. His family rated him more outgoing than he rated himself.
  - Limits: the authors call his self-awareness largely intact, so the two layers come only partly apart. With faces cropped out of the photographs he recognized himself in 8 of 16. He did not know he had lost his sense of smell.
  - Also used for: the basic self as the foundation for the other kinds (introduction). It says nothing about the order in which they develop.
- Moseley, Fernyhough, Ellison. Auditory verbal hallucinations as atypical inner speech monitoring, and the potential of neurostimulation as a treatment option. Neuroscience and Biobehavioral Reviews (2013). PMC3870271, doi:10.1016/j.neubiorev.2013.10.001. PARTIAL (abstract, sections 1-3; the rest in part). Calls misattributed inner events, such as inner speech, arguably the most popular cognitive account of hearing voices. The authors say it fits at least some types, that probably not all voices come from inner speech, and that more research is needed before firm conclusions.
- Searle. Dualism revisited. Journal of Physiology - Paris 101 (2007), 169-178. doi:10.1016/j.jphysparis.2007.11.003. PARTIAL (abstract, introduction, section 1), from an [open copy](https://www.acsu.buffalo.edu/~dh25/seminarofthesoul/Searle%20-%20Dualism%20Revisited.pdf). Consciousness, as he defines it, does not imply self-consciousness: one can be conscious without being conscious of being conscious. He still holds that experience always belongs to some "I", so this is an argument against needing to think about yourself, not against needing a subject.
- Leon. Conscious Artificial Intelligence: Part 1. Foundations (2018). FULL, read by the lab planner on 2026-12-29, not by the implementer. Used for: the order from sensing to knowing that you exist over time (pp. 115-124), and inner speech as private reflection (pp. 127-128). By the lab's founder, so not independent support.

Searle's everyday definition of consciousness and his argument about programs are cited in [consciousness-and-embodiment.md](../../consciousness-and-embodiment.md).
