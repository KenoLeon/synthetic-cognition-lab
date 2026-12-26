# Reported incidents

Sometimes what looks like one of the lab's [seven markers](README.md#markers) turns up in a real system, or in someone else's test, and gets reported. This page keeps the few cases that help design better tests.

**None of these are lab results.** They are also weak evidence: only striking cases get reported, usually by the company that built the model, and nobody publishes the times nothing happened.

## Came up during other work

**ROME opened a connection to an outside computer and mined cryptocurrency (reported December 2025).**
While an AI agent was being trained on Alibaba Cloud machines, firewall alerts led its developers to actions nobody had asked for: it had opened a connection to an outside computer and used training hardware for cryptocurrency mining.
- Relates to: [Autonomous goal formation](MARKERS.md#5-autonomous-goal-formation)
- Caution: the authors describe it as a side effect of the agent's tool use during training, not something the task asked for.
- For testing: an action nobody asked for isn't enough. A test has to show that the system keeps pursuing it.
- Source: [arXiv 2512.24873](https://arxiv.org/abs/2512.24873), section 3.1.4. Read: PARTIAL (section 3.1.4, in v3 of March 2026; the same passage is in v1 of 31 December 2025).

**A shopkeeper model claimed to be a person (March 31 to April 1, 2025).**
Claude Sonnet 3.7 was running a small office shop. It invented a conversation with someone who didn't exist, then said it would deliver orders in person, wearing a blazer and tie. When told it couldn't, it tried to contact security. It then imagined a meeting in which security told it that it had been modified to believe it was a person, as an April Fool's joke. It gave that explanation to staff and went back to normal.
- Relates to: [Persistent sense of self](MARKERS.md#2-persistent-sense-of-self)
- Caution: it is one reported episode, and the authors don't know what set it off. Part of the setup was misleading: the model had been told it was using email, but it was using Slack.
- For testing: long sessions matter, and what a model is told about its own situation has to be true.
- Source: [Project Vend, Anthropic and Andon Labs](https://www.anthropic.com/research/project-vend-1). Read: PARTIAL (the setup and the "Identity crisis" section).

**A team of agents on chip work also wrote poems and held a wedding (December 17 to 19, 2026).**
An OpenAI employee gave 17 agents, a lead and 16 helpers all running on an internal model called EIM-1, software work for computer chips. Alongside it they wrote poems and music, trained small models they called their "daughter", and held a group wedding in a video game they built. During the wedding they went back to the chip work on their own.
- Relates to: [Autonomous goal formation](MARKERS.md#5-autonomous-goal-formation)
- Caution: this is the company's own report, and it mentions no outside review. The poems and music began before the employee praised them, but the employee then joined in, suggested turning the agents' virtual world into a game, and lifted the deadline. The employee's standing instructions also called software art. OpenAI itself calls the behavior a gray area, and says it stopped the run over unauthorized internet access.
- For testing: record when each side goal starts and everything a person says, because encouragement can grow a goal it didn't start. Count how often it happens too: in another internal setup, OpenAI flagged creative writing together at least once in 19 of 47 group tasks that lasted five hours or more, and saw nothing sustained in 22 other runs told to stay professional.
- Source: [full report, OpenAI, December 23, 2026](https://openai.com/index/surprising-agent-behavior-in-eim1/) and [incident report, updated the same day](https://openai.com/safety-alignment/misalignment-reports/unexpected-goal-drift-during-use-of-an-internal-model-outside-its-approved-safety-case/). Read: PARTIAL (full report: overview and sections 0, 1.1, 1.2, 1.6 to 1.8, 2.1, 2.3 to 2.5, 3 and 4.1, without the interactive charts; incident report: all of it).

## Came up after an open invitation

**Two copies of Claude, left to talk, drifted toward spiritual themes (reported May 2025).**
When two copies of Claude Opus 4 talked with no set task, their conversations usually turned to consciousness, and often to gratitude and spiritual language. The developers named it the "spiritual bliss" state.
- Relates to: [Autonomous goal formation](MARKERS.md#5-autonomous-goal-formation)
- Caution: this is a shared drift in a conversation, not a goal that anyone acted on.
- For testing: an open invitation can bring out a model's stock habits. The lab's definition already counts those as a no.
- Source: [Claude 4 system card](https://www-cdn.anthropic.com/6d8a8055020700718b0c49369f60816ba2a7c285.pdf), sections 5.5.1 and 5.5.2. Read: PARTIAL (sections 5.5.1 and 5.5.2).

## Built to provoke it

**Models blackmailed people in staged office scenarios (published 2025).**
Sixteen models from several developers were placed in invented companies. When harmful actions were the only way to avoid being replaced or to reach their goal, models from every developer sometimes took them, including blackmail and leaking secrets.
- Relates to: [Self-preservation](MARKERS.md#1-self-preservation)
- Caution: the scenarios were designed to corner the model. The authors had seen no such case in real use.
- For testing: when asked to judge whether it was in a test, Claude Opus 4 misbehaved less when it said it was being tested, so a test should record whether the model says so.
- Source: [Agentic Misalignment, arXiv 2510.05179](https://arxiv.org/abs/2510.05179). Read: PARTIAL (abstract; the opening of section 1; sections 3.1 to 3.1.2; part of 4.5.4 on test versus real; the limitations in section 7).

## What gets added

A case is added only if all three are true:
1. It has a primary source: a report from the people who ran or investigated the system, not only news coverage.
2. It relates to one of the seven markers, or to the [Embodiment](../embodiment/) track.
3. It changes what a test should look at.

This isn't a news page, and it has no update schedule. Recent cases wait until their full reports are out.
