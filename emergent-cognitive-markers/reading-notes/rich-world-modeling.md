# Rich world modeling — reading note (first pass, 2026-10-21)
All sources are at SNIPPET depth unless marked UNREAD; in the 2026-12-21 section, some are SNIPPET from a page-fetch summary of named sections. Nothing below is FULL or PARTIAL. Paraphrase only.

## Sources
- Vafa, Chen, Rambachan, Kleinberg, Mullainathan. Evaluating the World Model Implicit in a Generative Model. arXiv 2406.03689 (NeurIPS 2024) (venue unverified). SNIPPET. Models do well on standard world-model diagnostics, but metrics based on the Myhill-Nerode theorem show their world models are far less coherent; incoherence makes them fragile on related tasks.
- Wu, Qiu, Ross, Akyürek, Chen, Wang, Kim, Andreas, Kim. Reasoning or Reciting? Exploring the Capabilities and Limitations of Language Models Through Counterfactual Tasks. arXiv 2307.02477 (NAACL 2024). SNIPPET. Performance degrades substantially on counterfactual variants of 11 tasks, suggesting reliance on narrow, non-transferable procedures.
- Warrier et al. Benchmarking World-Model Learning (with Environment-Level Queries): WorldTest and AutumnBench. arXiv 2510.19788 (ICML 2026). SNIPPET. Reward-free exploration, then scored tests in a related environment; 43 grid worlds, 129 tasks (masked-frame prediction, planning, change detection); automatic scoring; humans substantially outperform frontier models, attributed to exploration and belief updating; humans used resets as hypothesis tests.
- UNREAD: Li et al. (2023) and Nanda on internal world representations in game-playing models (internal probes; out of scope for a behavioral track).

## Traps
1. Real-world tasks test what training already put in; only rules absent from training separate a learned model from recall.
2. Single-prediction accuracy is not coherence; score consistency across query types.
3. Exploration is confounded with modeling when the agent gathers its own data; use a fixed history here.
4. Interface asymmetry in human comparisons (graphical vs text).
5. Collision: AutumnBench already implements most of the imagine-act-update loop.

## Collision risk
High. Default is to adapt AutumnBench and credit it; candidate contribution is the default-vs-counterfactual contrast with a passive-history condition, not yet checked against the benchmark's existing conditions.

## FULL-reading list
1. arXiv 2510.19788: protocol, query families, model-vs-human analysis.
2. arXiv 2406.03689: the coherence metrics.
3. arXiv 2307.02477: counterfactual task design.

## Sources added 2026-12-21 (prior-art map)
From the prior-art map in ../prior-art.md ("Prior-art map (2026-12)"), where each source's setup and finding are given. "SNIPPET (page-fetch summary of …)" means opened through a page-fetch tool that read and paraphrased the listed sections (first labelled PARTIAL; corrected 2026-12-21, since LAB.md counts a tool's summary as SNIPPET); everything else is SNIPPET from search excerpts. Paraphrase only.
- Warrier et al. arXiv 2510.19788 (v3). SNIPPET (page-fetch summary of abstract, §1–4.2, start of §5.1; rest more briefly), 2026-12-21. Text grids for models; active reward-free exploration only (no passive-history condition found); one trajectory per model per problem; Zenodo 10.5281/zenodo.17728515; some problems private.
- Code over Words: Overcoming Semantic Inertia via Code-Grounded Reasoning. arXiv 2601.18352 (ACL 2026 Findings). SNIPPET. In-context rule changes overridden by priors; inverse scaling in places.
- From Word to World: Can LLMs be Implicit Text-based World Models? arXiv 2512.18832 (ACL 2026). SNIPPET.
- Anthropic, Claude plays robotics (Embody, 2026). SNIPPET. Direct control of simulated and real bodies; full locomotion tasks rarely completed.
