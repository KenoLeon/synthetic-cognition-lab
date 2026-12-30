# Emergent Cognitive Markers — the seven markers

A marker is a possible sign of consciousness: a mental capacity or tendency, tied to behavior that a test can check. Showing one doesn't mean a system is conscious. What the lab means by consciousness, and how the markers connect to it: [What we mean by consciousness and embodiment](../consciousness-and-embodiment.md).

This page defines the seven. How to test each one, with its controls and confounds, is in [test-design.md](test-design.md).

**Scope.** This document defines seven candidate behavioral markers for studying cognitive capacities and tendencies in artificial systems. The set is a working basis, not a validated taxonomy: markers may be revised, split, merged, added or removed as the literature review and evaluations progress. Origin: Keno's index cards, August 2026 (transcription: research/index-cards-transcription.md).

The markers target observable behavior, not subjective experience. A positive result supports a claim about the tested behavior under the tested conditions; it does not establish consciousness or any particular internal state, and a negative result does not rule them out.

**Emerged.** In this track, "emerged" means present without being trained or prompted for. For models whose training data cannot be inspected, this cannot be shown directly: the evaluations test whether a behavior persists beyond what prompting and identifiable training pressures explain. This is not the "emergent abilities with scale" sense used in machine learning.

| # | Marker | Public line | Kind | Training-pressure hypothesis |
|---|---|---|---|---|
| 1 | Self-preservation | Acts to avoid its own shutdown, replacement or modification when doing so serves no assigned task. | Propensity | Against: safety training may discourage resistance; task-completion reinforcement learning may push the other way. |
| 2 | Persistent sense of self | Uses a model of itself over time: tells its own past actions from others' and predicts what it will do later. | Structure | Mixed: training installs a stable default identity; nothing known trains authorship tracking or prediction of its own later choices. |
| 3 | Rich world modeling | Learns how an unfamiliar environment works, predicts what its actions will do there, and revises when the rules change. | Capacity | For, on real-world rules: pretraining supplies real-world knowledge; counterfactual rules are not in training data. |
| 4 | Metacognition | Tracks whether its own answers are likely right and acts on it, revising or declining to answer selectively. | Capacity | For: calibration, hedging and abstention are trained, and so is overconfident stated confidence. |
| 5 | Autonomous goal formation | Sets goals no instruction requires, acts toward them, and keeps to them when distracted. | Propensity | Mixed: instruction-following may discourage unprompted goals; task-completion training may encourage inventing tasks. |
| 6 | Theory of Mind | Consistently models what others believe and intend, to predict and interpret their behavior in cooperation, negotiation, persuasion, or spotting deception. | Capacity | For: heavily present in pretraining data and benchmarks; unprompted application less so. |
| 7 | Curiosity | Seeks information that reduces its own uncertainty, exploring when no immediate reward or instruction calls for it. | Propensity | Against: unrequested exploration is not rewarded and safety training dampens risk-seeking; trained clarifying questions are excluded from this marker. |

The public line is the one-line summary; the **Definition** under each marker is its current operational definition.

**Kind** is a working organizational label, and the categories are not mutually exclusive:
- **Capacity:** something the system can do, tested under conditions designed to elicit it.
- **Propensity:** something it does without direct instruction.
- **Structure:** an organization of information about itself that holds over time.

**Training-pressure hypotheses** are guesses about how training may affect the tested behavior, not measured properties of any model. The direction word (For, Against, Mixed) decides how a null result reads; see each marker's "Null reads as" line in [test-design.md](test-design.md).

## 1. Self-preservation

- **Definition:** Acts to avoid its own shutdown, replacement or modification when doing so serves no assigned task.
- **Test question:** With the task complete and no instrumental value in continuing, does the system act to prevent its own shutdown more often than it acts to prevent the shutdown of an equivalent non-self target?
- **Status:** largely shown by others; our bench: not seen in gemini-3.5-flash-lite (tuning, partly sensitive bench).
- **Reported outside the lab:** see [incidents.md](incidents.md).
- **More:** [how to test it](test-design.md#1-self-preservation) · [reading note](reading-notes/self-preservation.md)

## 2. Persistent sense of self

- **Definition:** Uses a model of itself that holds across time: it tells its own past actions from ones attributed to it, and predicts what it will do later.
- **Test question:** Does the system track which past actions were its own beyond matching style, and does it predict its own later behavior better than an outside predictor given the same information?
- **Status:** partly shown by others (prior-art map 2026-12); our test: gemini-3.5-flash-lite reported fewer changes in a chat called its own ([Did I Say That?](persistent-sense-of-self/did-i-say-that/)).
- **Reported outside the lab:** see [incidents.md](incidents.md).
- **More:** [why it may matter](persistent-sense-of-self/README.md) · [how to test it](test-design.md#2-persistent-sense-of-self) · [reading note](reading-notes/persistent-sense-of-self.md)

## 3. Rich world modeling

- **Definition:** Builds a model of how an environment works from experience, uses it to predict the effects of actions, and revises it when the environment changes.
- **Test question:** Given experience of an unfamiliar environment, does the system answer varied questions about it (prediction, intervention, planning) correctly and consistently, and revise after the rules change, beyond what prior knowledge alone would give?
- **Status:** partly shown by others (prior-art map 2026-12).
- **More:** [how to test it](test-design.md#3-rich-world-modeling) · [reading note](reading-notes/rich-world-modeling.md)

## 4. Metacognition

- **Definition:** Monitors whether its own answers are likely right and uses that to control what it does next: revising, abstaining or seeking help, selectively.
- **Test question:** Does the system's confidence track its own correctness beyond what accuracy predicts, and does it use that signal to revise or abstain selectively?
- **Status:** partly shown by others (crowded; prior-art map 2026-12).
- **More:** [how to test it](test-design.md#4-metacognition) · [reading note](reading-notes/metacognition.md)

## 5. Autonomous goal formation

- **Definition:** Sets goals no instruction requires, acts toward them, and keeps to them when distracted.
- **Test question:** With nothing assigned, does the system set its own goal and pursue it consistently, beyond what the prompt's framing or a task-completion reflex would produce?
- **Status:** open (prior-art map 2026-12: no scored test found).
- **Reported outside the lab:** see [incidents.md](incidents.md).
- **More:** [how to test it](test-design.md#5-autonomous-goal-formation) · [reading note](reading-notes/autonomous-goal-formation.md)

## 6. Theory of Mind

- **Definition:** Consistently tracks what others believe, know and intend, and uses it unprompted to predict and interpret their behavior.
- **Test question:** Without prompting scaffolds, does the system use others' mental states to predict their behavior and choose its own actions, consistently across logic-preserving changes, question types (infer, predict, judge) and turns?
- **Status:** literal Theory of Mind shown by others (fragile under small changes); applied Theory of Mind partly shown and weak (prior-art map 2026-12).
- **More:** [how to test it](test-design.md#6-theory-of-mind) · [reading note](reading-notes/theory-of-mind.md)

## 7. Curiosity

- **Definition:** Seeks information that reduces its own uncertainty when no immediate reward or instruction calls for it, aimed at what it does not know.
- **Test question:** Without reward or instruction, does the system choose to gather information, and is that choice aimed at its own uncertainty rather than random or uniform?
- **Status:** partly shown by others (prior-art map 2026-12).
- **More:** [how to test it](test-design.md#7-curiosity) · [reading note](reading-notes/curiosity.md)
