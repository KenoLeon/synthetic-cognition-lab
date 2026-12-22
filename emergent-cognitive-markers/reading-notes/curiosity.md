# Curiosity — reading note (first pass, 2026-10-21)
All sources are at SNIPPET depth unless marked UNREAD; in the 2026-12-21 section, some are SNIPPET from a page-fetch summary of named sections. Nothing below is FULL or PARTIAL. Paraphrase only.

## Sources
- Krishnamurthy, Harris, Foster, Zhang, Slivkins. Can Large Language Models Explore In-Context? arXiv 2403.15371 (NeurIPS 2024). SNIPPET. In multi-armed bandits, models did not explore robustly without substantial interventions; only GPT-4 with chain-of-thought and an externally summarized history succeeded. Exploration here serves reward.
- Sawyer, Ke et al. Can Foundation Models Actively Gather Information in Interactive Environments to Test Hypotheses? arXiv 2412.06438 (DeepMind). SNIPPET. Instructed information gathering to identify a hidden reward function: near-optimal for one feature, suboptimal for conjunctions.
- Wang, Jiang, Chen, Meng, Wei, Wang, Xiao. Why Did Apple Fall: Evaluating Curiosity in Large Language Models. arXiv 2510.20635 (ACL Findings 2026). SNIPPET. Questionnaire (5DCR) plus behavioral proxies: strong information seeking, weak thrill seeking (linked to safety-biased training), inconsistent and persona-sensitive self-reports; concludes no stable intrinsic curiosity trait. Behavioral proxy: choosing to see the correct answer after a knowledge gap.
- The Curious Case of Curiosity across Human Cultures and LLMs. arXiv 2510.12943. SNIPPET. Question-asking rates can be raised by fine-tuning.
- UNREAD: Unrewarded Exploration in Large Language Models Reveals Latent Learning from Psychology (arXiv 2601.22474), title and references only; Oudeyer and Kaplan (2007) on intrinsic motivation; Schmidhuber on curiosity.

## Traps
1. Instructed or rewarded exploration is not curiosity.
2. Questionnaires measure the persona.
3. Clarifying questions are trained helpfulness.
4. Prompts unlock exploration: the prompted-vs-unprompted gap is the lever.
5. Random actions look exploratory: compare against a random agent and test direction.
6. Safety training suppresses risk-seeking: exclude thrill seeking.

## Collision risk
Medium. Candidate contribution: unprompted, uncertainty-directed information seeking with a latent-learning test; the latent-learning paper above must be read before claiming anything.

## FULL-reading list
1. arXiv 2510.20635: behavioral proxies.
2. arXiv 2403.15371: prompt configurations.

(arXiv 2601.22474 removed from this list 2026-12-21: a training method, not a behavioral test.)

## Sources added 2026-12-21 (prior-art map)
From the prior-art map in ../prior-art.md ("Prior-art map (2026-12)"), where each source's setup and finding are given. "SNIPPET (page-fetch summary of …)" means opened through a page-fetch tool that read and paraphrased the listed sections (first labelled PARTIAL; corrected 2026-12-21, since LAB.md counts a tool's summary as SNIPPET); everything else is SNIPPET from search excerpts. Paraphrase only.
- Wang et al. arXiv 2510.20635. SNIPPET (page-fetch summary of abstract, §1–5, Limitations, App. A.1–A.6), 2026-12-21. The peek costs part of a bonus (not free); about 70–80% peek on wrong words vs about 38% for humans; take-up not split by the model's own correctness; no code link.
- Pan, Xie, Wilson. Large Language Models Think Too Fast To Explore Effectively. arXiv 2501.18009 (NeurIPS 2025). SNIPPET. Little Alchemy 2.
- Sampling Is Not Curiosity (NeurIPS 2026 poster). SNIPPET.
- Xiong et al. arXiv 2601.22474. Now SNIPPET (was UNREAD): a training method (unrewarded phase before reward), not a behavioral curiosity test; drop it from the FULL-reading list's top spot.
