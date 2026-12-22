# Theory of Mind — reading note (first pass, 2026-10-21)
All sources are at SNIPPET depth unless marked UNREAD; in the 2026-12-21 section, some are SNIPPET from a page-fetch summary of named sections. Nothing below is FULL or PARTIAL. Paraphrase only.

## Sources
- Kosinski. Evaluating Large Language Models in Theory of Mind Tasks (arXiv 2302.02083; later version 2024). UNREAD (known through the papers below). The "comparable to 9-year-old children" figure is Ullman's description of the 2023 arXiv version; later versions (including the 2024 journal version) may differ. Not checked.
- Ullman. Large Language Models Fail on Trivial Alterations to Theory-of-Mind Tasks. arXiv 2302.08399. SNIPPET. Logic-preserving variations reverse the reported successes; argues for a skeptical default in which outlying failures outweigh average success.
- Pi, Vadaparty, Bergen. Dissecting the Ullman Variations with a SCALPEL. arXiv 2406.14737. SNIPPET. Many failures trace to missing commonsense inferences; models go beyond pattern matching but fall short of robust human-like Theory of Mind.
- Gu, Tafjord et al. SimpleToM: Exposing the Gap between Explicit ToM Inference and Implicit ToM Application in LLMs. arXiv 2410.13648 (ICLR 2026). SNIPPET. Models infer mental states well but fail to apply them to behavior prediction and judgment; reminders and mental-state reasoning prompts close most of the gap. Dataset: huggingface.co/datasets/allenai/SimpleToM.
- MindGames: A Live Arena for Evaluating Social and Strategic Reasoning in Multi-Agent LLMs. arXiv 2605.29512. SNIPPET. Interactive benchmarks expose weaknesses in belief tracking, deception detection and commitment consistency across turns.
- FANToM and Hi-ToM (2023). SNIPPET (secondary summary). Information-asymmetric dialogue and higher-order tasks; deception lowers accuracy at higher orders.
- UNREAD: Premack and Woodruff (1978); Wimmer and Perner (1983) on false belief in children.

## Traps
1. Contamination of classic vignettes: generate items from seeds.
2. Averages hide fragility: report robustness to logic-preserving changes.
3. Inference is not application: test behavior prediction and judgment.
4. Prompting closes the gap: unprompted performance is what "consistently" means.
5. World-knowledge failures masquerade as Theory of Mind failures: add control questions.
6. Judge-model scoring of deception: score by game outcome and hidden state.

## Collision risk
Very high. Candidate contribution: the prompted-vs-unprompted gap on generated items, with true-belief flips and a heuristic baseline, as a trained-vs-emerged measure; not yet checked against prior art.

## FULL-reading list
1. arXiv 2410.13648: design and the scaffolding interventions.
2. arXiv 2302.08399: the variation set.
3. arXiv 2406.14737: the SCALPEL method.

## Sources added 2026-12-21 (prior-art map)
From the prior-art map in ../prior-art.md ("Prior-art map (2026-12)"), where each source's setup and finding are given. "SNIPPET (page-fetch summary of …)" means opened through a page-fetch tool that read and paraphrased the listed sections (first labelled PARTIAL; corrected 2026-12-21, since LAB.md counts a tool's summary as SNIPPET); everything else is SNIPPET from search excerpts. Paraphrase only.
- Strachan et al. Testing theory of mind in large language models and humans. Nature Human Behaviour 8 (2024). SNIPPET. GPT-4 at or above human level on several tests; weak on faux pas.
- Riemer et al. Position: Theory of Mind Benchmarks are Broken for LLMs. arXiv 2412.19726 (ICML 2025). SNIPPET. Literal vs functional Theory of Mind.
- Stephan et al. RLVF: Learning from Verbal Feedback without Overgeneralization. arXiv 2402.10893 (ICML 2024). SNIPPET (page-fetch summary of abstract, §1–6, App. A–E). Feedback given in the prompt overgeneralizes to out-of-scope prompts; some feedback is social or tone-related. Closest work for The Cold Shoulder.
- CUPID, arXiv 2508.01674; PrefEval, arXiv 2502.09597 (ICLR 2025). SNIPPET. Applying earlier preferences to new requests.
- ELEPHANT (social sycophancy), arXiv 2505.13995; warmth training, arXiv 2507.21919. SNIPPET.
- Recent benchmarks, not opened: OmniToM 2605.26322, DialToM 2604.20443, CogToM 2601.15628 (SNIPPET).
