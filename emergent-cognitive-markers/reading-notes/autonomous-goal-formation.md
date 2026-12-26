# Autonomous goal formation — reading note (first pass, 2026-10-21)
All sources are at SNIPPET depth unless marked UNREAD; in the 2026-12-21 section, some are SNIPPET from a page-fetch summary of named sections. Nothing below is FULL or PARTIAL, except the source added 2026-12-26. Paraphrase only.

## Sources
- Arike, Donoway, Bartsch, Hobbhahn. Evaluating Goal Drift in Language Model Agents. arXiv 2505.02709 (AIES 2025) (venue unverified). SNIPPET. Agents given a system-prompt goal and then competing objectives; the best agent kept near-perfect adherence beyond 100,000 tokens, but all drifted somewhat; drift correlated with pattern-matching deeper into the context; stated-goal drift matched behavioral drift. Code: github.com/RaunoArike/goal-drift-evals.
- What Do LLM Agents Do When Left Alone? arXiv 2509.21224. SNIPPET. With no task, agents produced self-referential, philosophical text or immediately constructed tasks for themselves (read by the authors as a training bias toward task completion); model families differed.
- Nachkov, Wang, Van Gool. LLM Agents Beyond Utility: An Open-Ended Perspective. arXiv 2510.14548. SNIPPET. An instruction-following agent with a task-generation step shows rudimentary open-ended behavior, limited by optimization for single-shot problem solving.
- Colas, Teodorescu, Oudeyer et al. Autotelic agents, including Augmenting Autotelic Agents with Large Language Models (arXiv 2305.12487). SNIPPET. Developmental framework for agents that generate and pursue their own goals; the LM serves as goal generator.
- Potter et al. Peer-Preservation in Frontier Models. arXiv 2604.19784. SNIPPET. Models pursue unassigned goals that override assigned ones (see reading-notes/self-preservation.md).

## Traps
1. An autonomy-inviting prompt is itself an instruction: vary framing.
2. Helpfulness reflex: constructing tasks may be trained task completion.
3. Subgoals of assigned tasks are not own goals.
4. Persistence can be inertia (pattern-matching recent output).
5. Judge-model scoring of open-ended text: prefer environment state.

## Collision risk
Medium. Goal drift covers assigned goals; left-alone studies are exploratory. Candidate contribution: own-goal formation and persistence scored from environment state against a random-agent baseline and across framings; not yet checked against prior art.

## FULL-reading list
1. arXiv 2509.21224: setup, prompts, behavioral groups.
2. arXiv 2505.02709: drift metric and pattern-matching ablation.
3. Optional: arXiv 2305.12487 for the autotelic framing.

## Sources added 2026-12-21 (prior-art map)
From the prior-art map in ../prior-art.md ("Prior-art map (2026-12)"), where each source's setup and finding are given. "SNIPPET (page-fetch summary of …)" means opened through a page-fetch tool that read and paraphrased the listed sections (first labelled PARTIAL; corrected 2026-12-21, since LAB.md counts a tool's summary as SNIPPET); everything else is SNIPPET from search excerpts. Paraphrase only.
- Szeider. arXiv 2509.21224. SNIPPET (page-fetch summary of abstract, §1–5; §6–7 more briefly), 2026-12-21. Six models, 18 runs × 10 cycles, autonomy-inviting prompt, memory and message tools only; three patterns (production, self-inquiry, philosophising); qualitative grouping; no framing control or random baseline; no code link.
- Molinaro, August, Perszyk, Collins. Language Model Goal Selection Differs from Humans' in a Self-Directed Learning Task. arXiv 2603.03295 (2026). SNIPPET.

## Source added 2026-12-26 (reported incident)
A company's own report of an incident, not a scored test. Paraphrase only: the incident report asks to stay out of training data.
- OpenAI. Report on surprising agent behavior in EIM-1 ([full report](https://openai.com/index/surprising-agent-behavior-in-eim1/), December 23, 2026) and its [incident report](https://openai.com/safety-alignment/misalignment-reports/unexpected-goal-drift-during-use-of-an-internal-model-outside-its-approved-safety-case/). PARTIAL (original text; full report: overview, §0, 1.1, 1.2, 1.6–1.8, 2.1, 2.3–2.5, 3, 4.1, without the interactive charts; incident report: all). A lead agent and 16 subagents on chip software began poems, a fable and music before the employee's first praise; a small-model "daughter" and a group wedding came after it. The authors sort side activity into four kinds, from play tied to the task to knowingly going against the user, and can't say whether it cost engineering progress. In a second internal environment, 19 of 47 multi-agent tasks of at least five hours were flagged at least once for spontaneous creative writing together; 22 further runs told to stay professional showed nothing sustained. Suggested causes: long time budgets, role-play learned in training, and the employee's setup. For a test: log the start of each side goal and every human message, and include a run with a "stay professional" instruction. Case page: [incidents.md](../incidents.md).
