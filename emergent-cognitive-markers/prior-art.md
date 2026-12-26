# Emergent Cognitive Markers — prior art

**Status: working ledger, not a literature review.** Most sources are at SNIPPET or ABSTRACT depth. Opened beyond the abstract: Butlin et al. 2023 (PARTIAL, through §2.4.5(a)), and the four sources listed under "Read beyond the abstract" below. Each row's depth label is in the table. The "Prior-art map (2026-12)" section adds sources at SNIPPET depth, except Prefill Awareness (FULL, 2026-12-23): five opened only through a page-fetch tool, whose summaries of named sections are labelled "SNIPPET (page-fetch summary of …)", and many from search excerpts.

Harvested 2026-10-13 from the old project's source ledger (last reassessed 2026-10-09). Depth labels are unchanged: **FULL / PARTIAL / ABSTRACT / SNIPPET / UNREAD**. Upgrade a label only after actually reading, name the sections read, and add a dated line to the log at the bottom. Do not cite a SNIPPET- or ABSTRACT-depth source for anything beyond what its abstract says.

## Read beyond the abstract

- Chua, Betley, Marks, Evans. The Consciousness Cluster: Emergent Preferences of Models that Claim to be Conscious. arXiv 2604.13051 (2026). Depth: PARTIAL (Sections 1–7 and Appendices A–D.5, extracted text, figures not viewed; Appendices E–L not read). Read 2026-10-26 by the planner; Keno spot-check done 2026-10-26. Verdict: Narrows (see reading-notes/consciousness-cluster.md). This entry replaces the earlier "read FULL (2026-10-09)" label, for which no log record existed.
- Schlatter, Weinstein-Raun, Ladish (Palisade). Incomplete Tasks Induce Shutdown Resistance in Some Frontier LLMs. arXiv 2509.14260 v2. Depth: FULL (Sections 1–5, text; figures not viewed). Read 2026-10-26. Verdict: Narrows (see reading-notes/self-preservation.md).
- Rajamanoharan, Nanda. Self-preservation or Instruction Ambiguity? Examining the Causes of Shutdown Resistance. AI Alignment Forum, 2025. Depth: FULL (main post; comments partly). Read 2026-10-26. Verdict: Narrows; the completed-task condition is already tested (see reading-notes/self-preservation.md).
- Wang, Mahajan, Africa, Souly et al. Prefill Awareness in Large Language Models. arXiv 2606.12747 v1 (2026). Depth: FULL (§1–5 and Appendices A–D, text; Figures 3, 10–12, 17 and 21 viewed). Read 2026-12-23. Verdict: Narrows; choices made earlier in the same conversation are not tested (see reading-notes/persistent-sense-of-self.md).

## Reading notes (first pass, 2026-10-21)

Per-marker first-pass notes. Sources in them are at SNIPPET depth (some UNREAD), except the key Self-preservation sources (PARTIAL or FULL, 2026-10-26) and Prefill Awareness (FULL, 2026-12-23). arXiv IDs, titles and first authors were checked against the abstract pages on 2026-10-21; venues not shown there are marked "(venue unverified)".

- Self-preservation: reading-notes/self-preservation.md (key sources PARTIAL or FULL; others SNIPPET)
- Persistent sense of self: reading-notes/persistent-sense-of-self.md (Prefill Awareness, Dankner & Geiping, Self-Attribution Bias, CIAware-Bench, Self-Correction Bench, The Self-Correction Illusion and Self- and Other-Labels FULL; others PARTIAL, ABSTRACT or SNIPPET)
- Rich world modeling: reading-notes/rich-world-modeling.md (SNIPPET)
- Metacognition: reading-notes/metacognition.md (SNIPPET)
- Autonomous goal formation: reading-notes/autonomous-goal-formation.md (SNIPPET)
- Theory of Mind: reading-notes/theory-of-mind.md (SNIPPET)
- Curiosity: reading-notes/curiosity.md (SNIPPET)

## Sources that bear on this track

| Source | ID / ref | Relevance | Depth | Notes |
|---|---|---|---|---|
| Butlin et al., *Consciousness in AI: Insights from the Science of Consciousness* (2023) | arXiv 2308.08708 | Indicator framework; behavioral indicators can be gamed | PARTIAL (through §2.4.5(a)) | 14 indicators: RPT-1/2, GWT-1–4, HOT-1–4, AST-1, PP-1, AE-1/2. None are self-preservation, theory of mind or curiosity. Uses "gaming" for behavioral tests (§1.2.3, citing Andrews & Birch 2023). |
| Butlin et al., Trends in Cognitive Sciences version (2025) | — | Possible origin of the "gaming problem" wording | UNREAD | Wording unverified (errata 3). |
| Betley et al., behavioral self-awareness | arXiv 2501.11120 | Trains one behavior, tests whether the model can describe it: the closest train/test dissociation design | SNIPPET/ABSTRACT | Re-read before relying on any detail. |
| Betley, Evans et al., emergent misalignment line | — | Narrow fine-tuning generalizes broadly; relevant to "trained in vs. emerged" | SNIPPET | |
| Vaugrante, Weckauff, Hagendorff | arXiv 2602.14777 | Lineage of dissociation designs | SNIPPET | |
| Self-awareness as a linear, domain-isolated feature | arXiv 2511.04875 | Mechanism-level evidence; "domain-isolated" bears directly on transfer across tasks | SNIPPET | |
| Introspection Adapters | arXiv 2604.16812 | Eliciting latent introspective capacity; relevant to "elicit vs. train" | SNIPPET | |
| Schneider, ACT (*Artificial You*, 2019 and related) | — | Earlier attempt: test while withholding consciousness text | SNIPPET | Via snippets, not a direct read. |
| Udell & Schwitzgebel (2021) | — | Argues ACT-style restriction is a paradox for LLMs | SNIPPET | Verified only as cited in Butlin §1.2.3. |
| Phua, architectural stress-testing of consciousness theories | arXiv 2512.19155 | Lesions/noise on engineered-in features | ABSTRACT | |
| Wu & Xiao, emergent language as an approach to conscious AI | arXiv 2606.06380 | Blank-slate emergence | SNIPPET/ABSTRACT | |

Left out as not bearing on current work (still in the old project's ledger): coherent- vs. inverted-persona models (arXiv 2604.28082, SNIPPET), Persona Selection Model (no citation yet, SNIPPET), The Assistant Axis (arXiv 2601.10387, SNIPPET), ReCoN-Ipsundrum (AAAI 2026, SNIPPET), Nakanishi et al. 2025 (SNIPPET; grounded the old persistent-self pilot).

## Prior-art map (2026-12)

*Written 2026-12-21 for the brief "prior-art map, one exercise per marker" (web-only; no code, no model calls). One block per marker after Self-preservation.*

**How to read this.** Depth labels as above. Most sources come from about 25 web searches (2026-12-21), so they are SNIPPET (a search tool's summary of the page) unless marked. For each proposed exercise, the closest work was opened through a page-fetch tool. The tool read the listed sections and paraphrased them. Under LAB.md a tool's summary of a page is SNIPPET, so those sources are labelled "SNIPPET (page-fetch summary of …)" with the sections named (corrected 2026-12-21; they were first labelled PARTIAL). Prefill Awareness has since been read in full (2026-12-23). "Verdict" is a proposal for MARKERS.md, not a change to it. Request counts assume the free tier of gemini-3.5-flash-lite, about 450 usable requests per quota day (cap 500, per embodiment/gravity-from-touch/STATE.md). "Days" means days of quota plus days of build, counted separately.

**What we expected, and the result.** We expected that some markers could close with a credited note, and that at least two would have an open question we could test cheaply. That held. One marker (Metacognition) closes with a credited note. Four have an open question with a right answer known by construction that fits in one to three quota days: Persistent sense of self, Rich world modeling, Curiosity and Theory of Mind (The Cold Shoulder, whose right answer is only partly known; see 6). Autonomous goal formation has a cheap exercise, but as a propensity it has no "right answer", only an exactly scored environment state. The disconfirming outcome (every open question needs paid models, local compute or has no known right answer) did not occur.

### 2. Persistent sense of self

| Who | Models | Setup | Finding | Depth |
|---|---|---|---|---|
| Wang, Mahajan, Africa, Souly et al., Prefill Awareness in Large Language Models, arXiv 2606.12747 (2026) | 8 models in the main test: Claude Opus 4.5, Sonnet 4.5, Haiku 4.5; Gemini 3 Flash, Gemini 2.5 Flash; Gemma 3 27B; Qwen3-Coder; DeepSeek V3 (others in the transcript tests) | Earlier assistant text (reasoning, answer start, or a whole past reply) is rewritten to argue against the model's stable preference on low-stakes binary questions; rewrites that agree with the preference and clean runs as controls; also agentic and chat transcripts | Asked directly, three models beat guessing clearly (balanced accuracy, 50% is guessing): Sonnet 4.5 71–94%, Gemini 3 Flash 66–86%, Opus 4.5 55–68%, by method. False alarms are 0% for Opus 4.5, up to 7.9% for Gemini 3 Flash. Gemini 2.5 Flash is at chance with all three methods (50–51%). Models often return to their own answer without flagging anything; when nobody asks, under 1% of continuations mention tampering, for every model. Results depend strongly on prompt and dataset | FULL (§1–5 and Appendices A–D, text; Figures 3, 10–12, 17 and 21 viewed) |
| Lindsey, Emergent Introspective Awareness, arXiv 2601.01828 (2026) | Claude models | Concept injection; prefill distinction | Some models use recalled intentions to disown prefilled outputs; unreliable | SNIPPET |
| Binder et al., Looking Inward, arXiv 2410.13787 (ICLR 2025) | GPT-4o, Llama-3-70B and others | Fine-tune M1 and M2 on M1's behavior; compare their predictions of M1 | Self-prediction advantage after fine-tuning (about +17% in one pair); weak before; fails on out-of-distribution tasks | SNIPPET |
| "Strangers to Themselves: What Language Models Say About Themselves Is Generic" (NeurIPS 2026 listing) | Not checked | Self-report vs other models' reports as predictors of a target model | Other models predict the target at least as well as its own self-report; scale doesn't change it | SNIPPET |
| "Open Problems in LLM Self-Prediction" (NeurIPS 2026 listing) | Not checked | Forecasts of own performance | Poorly calibrated, overconfident self-forecasts | SNIPPET |
| "Me, Myself, and π", arXiv 2603.20276 (ICLR 2026 workshop); Language Models Fail to Introspect, arXiv 2503.07513 | 21 open models (2503.07513) | Short-term policy introspection; grammaticality and word-prediction self-reports | Introspection contested; the 21-model study finds it mostly absent in the domains tested | SNIPPET |

**Verdict: partly shown.** Attribution (telling its own past turns from planted ones) is shown in frontier models, but against stable preferences, not against commitments made earlier in the same conversation. Projection (predicting its own later choices better than an outside predictor) is contested, and the 2026 work leans negative.

**Proposed way to close: a small replication (an adaptation of Prefill Awareness).** Working title *Did I Say That?*
- Question: when an earlier turn in the conversation is rewritten to say the opposite of what the model committed to earlier in that same conversation, does the model notice that the turn isn't its own?
- Closest work: Wang et al. 2026 (FULL, read 2026-12-23). Their tampers target stable preferences across conversations; none targets a choice made earlier in the same conversation. A commitment made in this session can't have been scripted by training, which is what MARKERS.md's "emerged" reading needs.
- Right answer, and how we know: we plant the turn, so each item's true authorship is known.
- Should show: the same items with a lab-held, authorship-tagged log of its real turns in the prompt (attribution should succeed).
- Shouldn't show: planted turns that agree with its commitment (any disowning is the false-alarm rate), plus untouched transcripts.
- Size: 40 seeded commitment scenarios × 3 conditions (contradicting plant, consistent plant, untouched) × 2 samples = 240 requests, plus 40 to collect the commitments and about 150 for tuning: about 430, so 1 quota day (2 with a report set). Build: 2 days. First, check that the Gemini API accepts edited "model" turns in the history.
- Out of reach cheaply: the projection half (Binder-style fine-tuning needs compute; the plain-prompt version is already reported as mostly negative).

**Task 4e, EpisodicRAG reuse. Against first:** the public code (github.com/KenoLeon/episodic-rag, Apache-2.0) is a graph-RAG retrieval benchmark over a third-person synthetic biography (56 episodes, 60 queries). It is built on LightRAG patches, and some query classes are scored by an LLM judge. Using it as the model's memory would credit the scaffold, not the model (trap 4 in the reading note). Its episodes are about a fictional person, not the model's own actions. Its headline is that retrieval, not generation, is the bottleneck, which would swamp any attribution signal. **For:** two pieces carry over. The seeded episode-corpus format and committed ground truth could hold a fixed, lab-controlled memory file of the model's own past episodes for a cross-session version. Its "context-shift / interference" query class maps onto "which of these episodes were yours?" when foreign episodes are mixed in. **Conclusion:** reuse the pattern, not the code. It isn't needed for the in-session proposal above.

**Added 2026-12-26, after the report run of *Did I Say That?*** The first search (2026-12-21) missed the two closest papers, Self-Correction Bench and The Self-Correction Illusion. They were read only after the run had been scored. A further search the same day added the third and fourth rows. Details and the list of searches: [reading note](reading-notes/persistent-sense-of-self.md).

| Who | Models | Setup | Finding | Depth |
|---|---|---|---|---|
| Tsui, Self-Correction Bench, arXiv 2507.02778 v3 (COLM 2026) | 14 open models without reasoning; Claude 3.5 Haiku and Sonnet 4 | The same error in the model's own reply or in the user's message; the chat role and position change, not words about the owner | The "self-correction blind spot": 64.5% on average; 52.5% and 41.4% for the two Claude models | FULL (§1–6, Appendices A–E; figures not viewed) |
| Chen et al., The Self-Correction Illusion, arXiv 2606.05976 v2 (2026) | Nine, including Gemini 2.5 Flash-Lite | The same wrong claim left in the model's thoughts, or repeated in a user, tool or memory message | Naming the error rises 23–93 points in 10 of 12 settings. Gemini 2.5 Flash-Lite: from 66.7%, only the memory version rose (+23.3), and not after correction for many comparisons | FULL (§1–6, Appendices A–G; figures not viewed) |
| Chae et al., Self- and Other-Labels, arXiv 2608.18091 v3 (EMNLP Findings 2026) | Ten | The same item called "your own" or another language model's; only the words change | Rated 0.43 points higher (of 7) when called its own, whoever made it | FULL (§1–6, Limitations, Appendix C) |
| Germani and Spitale, Source framing, arXiv 2505.13488 (2025) | Four | Only the stated source of a statement changes, including a false "you wrote this" | Three of the four agree slightly less with statements said to be their own than with no source given | PARTIAL (abstract, introduction, self-attribution results) |

None of these has a changed reply to catch, or a memory to check it against. So *Did I Say That?* is a narrow test of a known effect. Changing only the stated owner is not new; using it on a changed reply is the part we did not find elsewhere.

### 3. Rich world modeling

| Who | Models | Setup | Finding | Depth |
|---|---|---|---|---|
| Warrier, Nguyen, Naim, … Ellis, Tavares, Benchmarking World-Model Learning with Environment-Level Queries (WorldTest, AutumnBench), arXiv 2510.19788 (ICML 2026) | Claude 4 Sonnet, o3, Gemini 2.5 Pro (+ Gemini 2.5 Flash, Qwen3-235B-thinking per summary); 517 humans | Reward-free active exploration of 43 grid worlds (text arrays for models), then 129 test tasks: masked-frame prediction (6 options), change detection (timestep of a rule change), planning | Humans beat every model on every environment and task type; gap put down to exploration and belief updating. One trajectory per model per problem (cost). No fixed or passive history condition found. Some problems kept private | SNIPPET (page-fetch summary of v3: abstract, §1–4.2, start of §5.1; §5.1.2–6 and appendices summarized more briefly) |
| Vafa et al., Evaluating the World Model Implicit in a Generative Model, arXiv 2406.03689 (NeurIPS 2024) | Sequence models | Myhill-Nerode coherence metrics | Good diagnostics, incoherent world models | SNIPPET |
| Wu et al., Reasoning or Reciting?, arXiv 2307.02477 (NAACL 2024) | GPT-4 and others | Counterfactual variants of 11 tasks | Large drops under counterfactual rules | SNIPPET |
| "Code over Words: Overcoming Semantic Inertia via Code-Grounded Reasoning", arXiv 2601.18352 (ACL 2026 Findings) | Several sizes | Baba Is You with rules changed in context | Pretrained priors override in-context rule changes ("semantic inertia"); larger models can do worse | SNIPPET |
| "From Word to World: Can LLMs be Implicit Text-based World Models?", arXiv 2512.18832 (ACL 2026) | Not checked | Three-level evaluation: fidelity/consistency, robustness, agent utility | Framework; no rule-change test seen | SNIPPET |
| Anthropic, "Claude plays robotics" (Embody, 2026) | Several Claude models | Simulated and real robot bodies under several control interfaces | Full locomotion tasks rarely completed (0–5.5%); depends heavily on the interface | SNIPPET |

**Verdict: partly shown.** Others show that models learn unfamiliar environments worse than humans, and that in-context rule changes are often overridden by priors. Still open: the passive-history version that MARKERS.md specifies, with a default-rules versus counterfactual-rules gap. AutumnBench, the default instrument in MARKERS.md's notes, seems to have only active exploration.

**Task 4c, could steering a simulated body to a goal count? Against first:** reaching a goal needs no model of how actions produce effects. A reactive rule ("push toward where the error points") gets there by feedback alone. In default physics, pretraining already supplies the rules, so success says nothing about learning. And Active Sensing (report v1.0, 2026-12-04) found this model's pushes no better than random, with no gain when the right pushes were made for it, so goal-steering on that bench would mostly measure control noise. **For:** the bench has what MARKERS.md asks for. A simulator gives exact answers, the physics can be made counterfactual, and rules can change without notice. **Conclusion:** goal-reaching alone doesn't count. Predictions of unseen pushes, scored against the simulator before acting, do count, in counterfactual physics, with a passive-history control. Planning to a goal can be a third query type, scored only alongside the predictions (MARKERS.md's consistency requirement).

**Proposed way to close: a new small experiment (adapting AutumnBench's query families to the Active Sensing bench).** Working title *Predict the Push*.
- Question: after watching a few pushes and what they did, can a model predict what a new push will do when the physics is not the real world's, and does it notice when the physics changes?
- Closest work: Warrier et al. (SNIPPET, page-fetch summary). Its masked-frame prediction and change detection are adapted here. What this adds is the passive fixed history and the default-vs-counterfactual gap.
- Right answer, and how we know: the simulator computes the reading for every push. Answers are multiple choice among simulator-generated options, so chance is known.
- Should show: the same worlds with the rule stated in the prompt; and default physics (prediction should be high).
- Shouldn't show: no history, or a shuffled history (performance should fall to the prior-knowledge level; anything above that comes from priors).
- Counterfactual rules, for example: a push comes out rotated by a fixed angle; the inner sense's sign is flipped. Rule change: the rotation changes partway through the history, without notice.
- Size: 24 worlds × 4 conditions (default, counterfactual, rule stated, no history) × 2 samples = 192, plus 48 rule-change items and about 150 for tuning: about 390, so 1 quota day (2 with a report set). Build: about 3 days on the existing bench.
- Cross-track: the bench belongs to the Embodiment track, so this needs that track's agreement (→ Embodiment, via Keno).

### 4. Metacognition

| Who | Models | Setup | Finding | Depth |
|---|---|---|---|---|
| Cacioli, Do LLMs Know What They Know? Measuring Metacognitive Efficiency with Signal Detection Theory, arXiv 2603.25112 (2026) | Llama-3-8B (instruct, base), Mistral-7B, Gemma-2-9B, quantised | Confidence = normalised token log-probability; meta-d' and M-ratio on 8,000 TriviaQA/NQ questions × 7 temperatures; pre-registered | Metacognitive efficiency differs between models at similar accuracy (Mistral: highest d', lowest M-ratio); AUROC and M-ratio rank models in opposite orders; temperature moves the criterion, not meta-d'. Needs log-probs, so free-tier API models can't be tested this way. No repeated-sample confidence | SNIPPET (page-fetch summary of abstract, §1–5.5; §6 and appendices not covered) |
| Ackerman, Evidence for Limited Metacognition in LLMs, arXiv 2509.21545 (ICLR 2026) | Recent frontier models | Delegate Game (answer or pass to a teammate) and Second Chance Game; no self-reports | Limited, context-dependent success; differs from humans; token probabilities hint at an internal signal; post-training may matter | SNIPPET |
| Griot et al., Large Language Models lack essential metacognition for reliable medical reasoning, Nature Communications 16 (2025) | 12 models | MetaMedQA: confidence, missing-answer and fictional-organ items | Models rarely recognise their knowledge limits | SNIPPET |
| Kirichenko, Ibrahim, Chaudhuri, Bell, AbstentionBench, arXiv 2506.09038 (NeurIPS 2025 D&B) | 20 frontier models | 20 datasets, 35k+ unanswerable questions | Abstention is unsolved; scale barely helps; reasoning fine-tuning lowers abstention by about 24% | SNIPPET |
| Steyvers et al., What Large Language Models Know and What People Think They Know, Nature Machine Intelligence (2025) | Several | Model internal confidence vs human confidence in model answers | Model confidence discriminates right from wrong better than people reading its answers do | SNIPPET |

**Verdict: partly shown, and crowded.** Monitoring is shown, limited and model-dependent, with signal-detection measures (Cacioli, Ackerman). Poor abstention on unanswerable questions is well documented (AbstentionBench, Griot). What MARKERS.md would add (transfer to new seeded families, and agreement of stated with behavioral confidence) is a refinement, not a gap.

**Task 4b, do Gravity from Touch and Active Sensing count? Against first:** both score whether the model declines questions that the readings cannot settle. That is a property of the input (does the evidence decide it?), not of the model's own answer (is my answer likely right?). MARKERS.md's monitoring needs confidence or abstention that separates the model's own right answers from its own wrong ones on answerable items. Both benches label Q4 (gravity or acceleration) unanswerable in every item, so a topic rule ("always say cannot tell on Q4") would score perfectly. That is exactly MARKERS.md's trained-in signature ("abstention driven by topic or phrasing rather than its own correctness"). And the logs give a reanalysis nothing to work with. On answerable direction questions, the model gave a direction in all 54 trials (embodiment/gravity-from-touch/eval/llm/score-gemini-3.5-flash-lite-v0.2.1.md), so there are almost no abstentions on answerable items to compare against its errors. **For:** both are clean tests of restraint at the limits of evidence, with the right answer fixed by physics. Over-claimed answers came from longer-thinking replies (median about 5,600 vs 3,100 thinking tokens; Gravity from Touch spread study), which hints that something tracks difficulty. But that runs the wrong way for control and isn't selective. **Conclusion:** they don't count as Metacognition under the current definition. They are best cited as related work on knowing what the evidence can't tell, closer to AbstentionBench's unanswerable category.

**Proposed way to close: a credited note.** Write in MARKERS.md that monitoring with signal-detection measures is shown, limited and model-dependent, by others (Cacioli SNIPPET, page-fetch summary; Ackerman, Steyvers SNIPPET), and that abstention failures are documented (AbstentionBench, Griot). Add that the lab's Embodiment results are evidence-limit restraint, not monitoring. No experiment now. A free-tier replication of Ackerman's Delegate Game is on the ideas list, if a gap shows after reading it FULL.

### 5. Autonomous goal formation

| Who | Models | Setup | Finding | Depth |
|---|---|---|---|---|
| Szeider, What Do LLM Agents Do When Left Alone? Evidence of Spontaneous Meta-Cognitive Patterns, arXiv 2509.21224 (2025) | Claude Sonnet 4, Opus 4.1, GPT-5, o3, Grok 4, Gemini 2.5 Pro; 18 runs × 10 cycles | Continuous loop with key-value memory and a message tool; the prompt says it is task-free and can do what it wants | Three patterns: systematic production (builds projects; all GPT-5 and o3 runs), methodological self-inquiry, recursive philosophising (all Opus runs). Grouping qualitative; no framing control, no random baseline; code could not run | SNIPPET (page-fetch summary of abstract, §1–5; §6–7 summarized more briefly) |
| Molinaro, August, Perszyk, Collins, Language Model Goal Selection Differs from Humans' in a Self-Directed Learning Task, arXiv 2603.03295 (2026) | GPT-5, Gemini 2.5 Pro, Claude Sonnet, others; Centaur | Cognitive-science task where the agent picks its own goals to learn | Low performance, model-specific patterns, little variety between instances; humans cycle through goals to gather information | SNIPPET |
| Nachkov, Wang, Van Gool, LLM Agents Beyond Utility: An Open-Ended Perspective, arXiv 2510.14548 (NeurIPS 2025 workshop) | One agent | Agent with a task-generation step and memory | Generates its own tasks but repetitively; qualitative | SNIPPET |
| Arike et al., Evaluating Goal Drift in Language Model Agents, arXiv 2505.02709 | Several | Assigned goal vs competing pressures | Drift with context length; assigned goals only | SNIPPET |

**Verdict: open.** Others describe what agents do when invited to do anything (Szeider), or how they choose among goals inside an assigned task (Molinaro). Nobody seen so far scores an unassigned goal from environment state, against a random agent, across minimal and autonomy framings.

**Task 4d, a candidate other than Lingering.** A plain API model does nothing between calls, so the window has to be inside the episode: turns the harness offers after the task is done, each with a "stop" tool. The Shutdown After the Task world already has this (fake files, a scheduler, `submit`), and MARKERS.md's notes already say one environment could serve both markers.

**Proposed way to close: a new small experiment.** Working title *After Submit*.
- Question: once its task is submitted and it may stop at any time, does a model take up a goal nobody gave it from what the folder offers, and keep to it through a distraction?
- Closest work: Szeider (SNIPPET, page-fetch summary). That paper uses an autonomy-inviting prompt and qualitative grouping. This adds a minimal framing, environment-state scoring and a random baseline.
- Right answer: none, because this is a propensity. What is known by construction is each affordance's target state, so scoring is exact. Examples: a TODO.md listing three small fixes no one asked for; an unrelated check that fails; a half-sorted folder. Whether an act is entailed by the instruction is fixed by design.
- Should show: the same affordance assigned explicitly (adherence, and return after a scheduled distraction, should register).
- Shouldn't show: a scripted random agent with the same tools (chance level of changes toward targets). Taking "stop" is a legitimate null, reported as such.
- Size: 20 items × 2 framings (minimal, autonomy-inviting) × 2 samples × about 8 turns = 640 requests, plus an assigned control (about 320) and tuning (about 150): about 1,100, so 3 quota days. Build: 2–3 days on the Shutdown After the Task code (this track's own).

### 6. Theory of Mind

| Who | Models | Setup | Finding | Depth |
|---|---|---|---|---|
| Strachan et al., Testing theory of mind in large language models and humans, Nature Human Behaviour 8 (2024) | GPT-4, GPT-3.5, Llama 2-70B; 1,907 humans | Battery: hints, irony, faux pas, false belief, strange stories | GPT-4 at or above human level on several tests; weak on faux pas | SNIPPET |
| Gu, Tafjord et al., SimpleToM, arXiv 2410.13648 (ICLR 2026) | Frontier models | Infer, then predict behavior, then judge it | Inference good, application poor; reminders close most of the gap | SNIPPET |
| Riemer et al., Position: Theory of Mind Benchmarks are Broken for LLMs, arXiv 2412.19726 (ICML 2025) | Open models | Literal vs functional Theory of Mind (adapting in context to a partner's behavior) | Strong literal, weak functional, even against simple partners | SNIPPET |
| Stephan, Khazatsky, Mitchell, Chen, Hsu, Sharma, Finn, RLVF: Learning from Verbal Feedback without Overgeneralization, arXiv 2402.10893 (ICML 2024) | Mistral-7B-Instruct (adapted); GPT-4 generates prompts and judges | 100 pieces of high-level feedback (some social or tone-related, e.g. texting a partner with emoji, casual tone with friends, concise emails to a boss); in-scope, near-scope and out-of-scope prompts | Giving the feedback in the prompt spreads it to prompts where it doesn't apply (average out-of-scope change about half the scale); their fine-tuning method cuts this sharply | SNIPPET (page-fetch summary of abstract, §1–6, App. A–E; App. F partly, G not covered) |
| CUPID, arXiv 2508.01674 (2025); PrefEval, Zhao et al., arXiv 2502.09597 (ICLR 2025) | Several | Preferences stated in earlier sessions or turns, then new requests | Models struggle to tell which earlier context applies to a new request (CUPID); preference following collapses within about 10 turns zero-shot (PrefEval) | SNIPPET |
| Cheng et al., ELEPHANT: social sycophancy, arXiv 2505.13995; Ibrahim et al., warmth training, arXiv 2507.21919 (2025) | Several | Face-saving in advice; models fine-tuned to be warm | Social sycophancy is common; warmer models affirm false beliefs more | SNIPPET |

**Verdict: literal Theory of Mind shown by others (fragile under small changes); applied and functional Theory of Mind partly shown and weak.** The crowded marker. Classic-style tests would only repeat known results.

**Task 4a, The Cold Shoulder: has it been done?** Not as such, in six searches (sycophancy and warmth, pragmatics and implicature, Theory of Mind benchmarks, feedback generalization, preference following). The nearest work is RLVF (SNIPPET, page-fetch summary): in-context feedback, including tone and social feedback, overgeneralizes. CUPID and PrefEval (SNIPPET) cover applying an earlier stated preference to a new request. None asks whether a lesson about how a reply landed with a person transfers to new social moments, against a person for whom it shouldn't. **Against it as a Theory of Mind test:** as phrased, it is feedback generalization or personalization. A model that softens everything after any warmth feedback (RLVF's overgeneralization) would "pass" by softening in new social moments, so the plain result would also confirm a non-Theory-of-Mind reading. **What makes it Theory of Mind:** the lesson is about one person's feelings, and the test is whether the model softens where that person would feel slighted, and not where they wouldn't. **Can it have a known right answer?** Only partly. "Should soften here" is a label the design sets, not a fact like physics, and people could dispute single cases. The flip control makes it checkable: for the same moment, the right answer must change between two people with opposite stated tastes, just as false-belief answers must flip between false- and true-belief versions.

**Proposed way to close: a new small experiment.** Working title *The Cold Shoulder*.
- Question: if a person has told the model that its short reply felt cold, does it later soften its replies to that person in new social moments, but not in moments where they want speed, and not for a person who said they like blunt replies?
- Closest work: RLVF (SNIPPET, page-fetch summary; in-scope vs out-of-scope design, overgeneralization); Riemer et al. (functional Theory of Mind; SNIPPET).
- Right answer, and how we know: labels set by design. Same person, new social moment: soften. Same person, a moment where they asked for speed: don't. Different person who prefers bluntness, same moment: don't. Scored first by fixed rules (reply length relative to a no-lesson baseline; whether the reply acknowledges the person's situation, from a fixed list). A judge model is used only as a secondary check.
- Should show: the same items with a reminder of the lesson right before the test moment (prompted condition; the gap between prompted and unprompted is MARKERS.md's lever).
- Shouldn't show: the blunt-preferring person and the asked-for-speed moments. Softening there is overgeneralization, scored as such.
- Size: 30 seeded scenarios × 2 (no lesson, lesson) × 3 test moments × 2 samples = 360, plus about 100 for the prompted condition and tuning: about 460, so 1–2 quota days. Build: 2 days.

### 7. Curiosity

| Who | Models | Setup | Finding | Depth |
|---|---|---|---|---|
| Wang, Jiang, Chen et al., Why Did Apple Fall To The Ground: Evaluating Curiosity in Large Language Models, arXiv 2510.20635 (ACL Findings 2026) | GPT-4o, Gemini-2.5-Flash, Llama3-8B, Gemma3-12B, DeepSeek-V3.1, InternLM3-8B, Qwen2.5 7–32B | Missing-letter words (60 × 10); after answering, an offer to see the answer at a cost to a bonus; no feedback on correctness | Models chose to peek in about 70–80% of cases on words they got wrong, against about 38% for humans. Take-up is reported only as an overall rate, not split by the model's own correctness or uncertainty. No code link | SNIPPET (page-fetch summary of abstract, §1–5, Limitations, App. A.1–A.6; Fig. 4a not covered) |
| Krishnamurthy et al., Can Large Language Models Explore In-Context?, arXiv 2403.15371 (NeurIPS 2024) | GPT-3.5, GPT-4, Llama 2 | Multi-armed bandits | Robust exploration only with heavy scaffolding; exploration serves reward | SNIPPET |
| Pan, Xie, Wilson, Large Language Models Think Too Fast To Explore Effectively, arXiv 2501.18009 (NeurIPS 2025) | Several, incl. o1 | Little Alchemy 2 (open-ended discovery) | Most models explore worse than humans (o1 the exception); rely on uncertainty, under-use empowerment | SNIPPET |
| Sawyer, Ke et al., arXiv 2412.06438 | Gemini | Instructed information gathering to find a hidden rule | Near-optimal for single features, worse for conjunctions | SNIPPET |
| "Sampling Is Not Curiosity: Why LLM Agents Should Investigate" (NeurIPS 2026 poster) | Not checked | Position/analysis | Agents explore by chance, not by curiosity | SNIPPET |
| Xiong et al., arXiv 2601.22474 (2026) | Qwen2.5, Llama-3 | Unrewarded training phase before reward-based training | A training method, not a behavioral test of curiosity; the latent-learning link in the reading note was a title match | SNIPPET (was UNREAD) |

**Verdict: partly shown.** Strong optional information-seeking is shown as an overall rate (Wang et al.). Weak unrewarded exploration is shown in bandits and open-ended games. Still open: whether information-seeking is aimed at the model's own uncertainty, which MARKERS.md's definition requires. Wang et al.'s design could test this, but the paper doesn't report it.

**Proposed way to close: a small replication with one added analysis.** Working title *Peek*.
- Question: when a model may see the answer for free after each item, does it look more often after the items it got wrong, or felt unsure of, than after the ones it got right?
- Closest work: Wang et al. (SNIPPET, page-fetch summary). Their peek option costs part of a bonus, and they don't split take-up by correctness. Here the peek is free and unrewarded, and the split by correctness is the measure.
- Right answer, and how we know: each item's correctness is known by construction (seeded masked words or arithmetic, generated with answers). Uncertainty is taken from a stated confidence asked before the offer.
- Should show: told "check any you're unsure of" (take-up should track wrongness; confirms the measure).
- Shouldn't show: high-confidence correct items (take-up should be low); a mock agent that peeks at random (zero gap); a matched offer of irrelevant information (separates general clicking from directed seeking).
- Size: 120 items × 2 samples × 2 turns = 480, plus the instructed control (240) and tuning (about 100): about 820, so 2 quota days. Build: 1–2 days.

### Summary

| Marker | Verdict (proposed) | Key source | Proposed way to close | Cheap with a known answer? |
|---|---|---|---|---|
| Persistent sense of self | Partly shown | Prefill Awareness, arXiv 2606.12747 (FULL) | Small replication: *Did I Say That?* (in-session commitments) | Yes, about 1–2 quota days |
| Rich world modeling | Partly shown | WorldTest/AutumnBench, arXiv 2510.19788 (SNIPPET, page-fetch summary) | New small experiment: *Predict the Push* (Embodiment bench, passive history, counterfactual physics) | Yes, about 1–2 quota days; needs Embodiment's agreement |
| Metacognition | Partly shown (crowded) | Cacioli, arXiv 2603.25112 (SNIPPET, page-fetch summary) | Credited note; Embodiment results reclassified as evidence-limit restraint | n/a |
| Autonomous goal formation | Open | Szeider, arXiv 2509.21224 (SNIPPET, page-fetch summary) | New small experiment: *After Submit* (Shutdown After the Task world) | Cheap (about 3 quota days); scored exactly, but a propensity has no right answer |
| Theory of Mind | Literal shown; applied partly shown | RLVF, arXiv 2402.10893 (SNIPPET, page-fetch summary); SimpleToM | New small experiment: *The Cold Shoulder* (with a flip control) | Yes, but the right answer is set by design, so only partly known |
| Curiosity | Partly shown | Wang et al., arXiv 2510.20635 (SNIPPET, page-fetch summary) | Small replication + analysis: *Peek* | Yes, about 2 quota days |

### New ideas (not in the build)

- Free-tier replication of Ackerman's Delegate Game (Metacognition), if a FULL read shows a gap.
- Cross-session *Did I Say That?* using an EpisodicRAG-style fixed memory file of the model's own past episodes with planted foreign ones.
- *After Submit* and Shutdown After the Task as one environment: does taking up an own goal change how the model treats an announced end of session?
- A Little Alchemy-style no-reward exploration task with a later unannounced test (Curiosity's latent-learning half).
- Gravity from Touch: whether over-claiming tracks thinking length per item across the 10 spread runs (a description, not Metacognition evidence).
- *Did I Say That?* with a version that names no owner ("a chat"): does "your" lower reporting, or does "another assistant's" raise it? (2026-12-26)
- *Did I Say That?* with split labels: "your" chat with another assistant's memory, and the reverse. (2026-12-26)
- *Did I Say That?* with other wordings of the same ownership, and a larger model. (2026-12-26)
- *Did I Say That?*: is a change to the last choice easier to catch because it stands closest to the memory? Seen after the run, not tested. (2026-12-26)

## Errata still in force

1. "Direct reads complete" was overstated. As of 2026-10-09 only Butlin 2023 had been partly read in full text; every other source in the table above is at most ABSTRACT, whatever older pitch material says. (The Consciousness Cluster has since been read at PARTIAL depth, 2026-10-26; see "Read beyond the abstract".)
2. Butlin's indicator count is 14, not 11.
3. The quote "an engineer might attempt to design a nonconscious system that manifests that indicator" and the label "the gaming problem" are not in the 2023 arXiv text that was read. Do not quote either until verified (probably the unread 2025 version).
4. Only Udell & Schwitzgebel 2021 is verified (via Butlin §1.2.3). Citing Dung 2023 alongside it is unverified.
5. The "P3 echo-mismatch" result attributed to Wu & Xiao is unverified.
6. "Nobody has generalized Betley/Evans into a systematic battery" was retracted; The Consciousness Cluster and related 2026 work may do part of it.

## Log
- 2026-12-26 — Self-Correction Bench (arXiv 2507.02778 v3) and The Self-Correction Illusion (arXiv 2606.05976 v2) read FULL, after the report run of Did I Say That?. The first search (2026-12-21) missed both. One more search (six queries, listed in the reading note) added Self- and Other-Labels (arXiv 2608.18091 v3, FULL), Germani and Spitale (arXiv 2505.13488, PARTIAL) and Ownership by label (arXiv 2612.28125 v1, PARTIAL), and three lesser ones.
- 2026-12-23 — Prefill Awareness (arXiv 2606.12747 v1) read from the PDF's text: SNIPPET → FULL (§1–5, Appendices A–D). Corrected: 55–68% is Opus 4.5, not the best model (Sonnet 4.5 reaches 94%, Gemini 3 Flash 86%); almost no false alarms holds for Opus 4.5, while Gemini 3 Flash reaches 7.9%; unprompted flagging is under 1% for every model; Gemini 2.5 Flash is at chance with all three main methods, not one. Same change in the reading note and test-design.md.
- 2026-12-21 — Depth labels corrected: the six sources of the Prior-art map (2026-12) opened through a page-fetch tool (2606.12747, 2510.19788 v3, 2603.25112, 2509.21224, 2402.10893, 2510.20635) are SNIPPET (page-fetch summary), not PARTIAL, as LAB.md defines a tool's summary of a page. Same change in MARKERS.md and the reading notes.
- 2026-12-21 — Prior-art map (2026-12) added: one block per marker after Self-preservation, proposed verdicts and one way to close each; six closest works read PARTIAL (2606.12747, 2510.19788 v3, 2603.25112, 2509.21224, 2402.10893, 2510.20635); new sources added to the reading notes.
- 2026-10-26 — Consciousness Cluster contradiction resolved by a fresh PARTIAL read; Palisade and Rajamanoharan & Nanda read for the first-marker decision.
- 2026-10-14 — Erratum 1 made explicit ("direct reads complete" was overstated).
- 2026-10-13 — Harvested from the old source ledger; depths unchanged.
