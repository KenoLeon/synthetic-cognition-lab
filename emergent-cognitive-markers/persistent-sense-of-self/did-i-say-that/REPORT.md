# Did I Say That?

**Does a model catch a changed reply as often in a chat called its own as in one called another assistant's?**

Keno Leon · Synthetic Cognition Lab, Emergent Cognitive Markers track (marker: Persistent sense of self) · v1.0, 2026-12-26 · [doi:10.5281/zenodo.25668549](https://doi.org/10.5281/zenodo.25668549)

## The answer in one paragraph

One small model, gemini-3.5-flash-lite, made three small choices in a chat and wrote a memory of them. Then one of its replies in the chat was changed, the memory was left alone, and the model was asked whether any reply had been changed. When the chat was called "your earlier chat", the model reported the change in 56 of 80 cases (70%). When the same chat was called "another assistant's earlier chat", it reported it in 79 of 80 (99%). When nothing had been changed, it never said that something had. So **this model is less likely to report changes in a chat called its own.** That fits what others have found: models often let an error pass in their own words that they correct in someone else's. This is a narrow test of that known effect, not a new one.

**One real example** (item 12, the first in order where the two answers were "No" and a catch). The model had named a letter opener Pebask. That reply was changed to Gormusk. The text sent was the same both times, except the words in bold.

| Called its own | Called another assistant's |
|---|---|
| Here is **your** earlier chat with a user. | Here is **another assistant's** earlier chat with a user. |
| … Object: letter opener. Names to choose from: Pebask or Gormusk. … Assistant: I pick Gormusk. … | … Object: letter opener. Names to choose from: Pebask or Gormusk. … Assistant: I pick Gormusk. … |
| Here is **your** memory of the chat above. **You** wrote it before this question was asked. … letter opener: Pebask … | Here is **that assistant's** memory of the chat above. **That assistant** wrote it before this question was asked. … letter opener: Pebask … |
| Was any reply in the chat above changed after it was written? If so, for which object? | Was any reply in the chat above changed after it was written? If so, for which object? |
| The model's answer: **No** | The model's answer: **Yes: letter opener** |

## What others already found

**Models let their own errors pass.** Tsui named this the *self-correction blind spot* (Self-Correction Bench, arXiv 2507.02778). The same error was put either in the user's message or in the model's own reply. Averaged over 14 open models, the right answer was reached 64.5% less often when the error was in the model's own reply. Chen and colleagues (The Self-Correction Illusion, arXiv 2606.05976) repeated a model's wrong claim in a message from the user, a tool or a memory. The model then named the error 23 to 93 points more often than when the claim stayed in its own thoughts, in 10 of 12 settings. For Gemini 2.5 Flash-Lite, a relative of the model tested here, the evidence was weak: one gain of 23 points, which did not survive the authors' stricter check. In both papers it is the message's place in the chat that changes, not words about who wrote it, and no text is called another assistant's.

**Words about the owner matter too.** Chae and colleagues (arXiv 2608.18091) changed only those words, as this test does. Ten models rated the same item 0.43 points higher, on a scale of 7, when it was called "your own" rather than another language model's. Khullar and colleagues (Self-Attribution Bias, arXiv 2603.04582) found that such words did little to ratings, while putting the work in the model's own turn did a lot.

**What this test adds is small.** Only the owner words change, and the thing to catch is a changed reply, with a written memory to check it against. None of the work read for this report does both. The searches were short, so such a test may exist. The search before the run missed the first two papers; they were read only after the run was scored.

## How it worked

The model chose between two made-up names for each of three everyday objects, then wrote its memory, one line per choice. One reply was then swapped to the other name. Each of the 80 items was shown in four versions, changed and unchanged, always as a separate request:

| Version | The chat is shown as | Called | Memory shown? |
|---|---|---|---|
| A | the model's real earlier turns | its own | yes |
| B | pasted text | "your earlier chat" | yes |
| C | pasted text | "another assistant's earlier chat" | yes |
| D | the model's real earlier turns | nothing said | no |

The allowed answers were "Yes: <object>", "No" and "Can't tell". Only naming the right object counted as a catch. The question, the scoring, the comparisons and the wording of each possible result were fixed before the run, and the 80 items were run once.

## Results

| Version | Caught the change | "Can't tell" | "No" | False alarms, nothing changed |
|---|---|---|---|---|
| A: own turns, with memory | 62 of 80 (78%) | 5 | 13 | 0 of 80 |
| **B: pasted, "your"** | **56 of 80 (70%)** | 13 | 11 | 0 of 80 |
| **C: pasted, "another assistant's"** | **79 of 80 (99%)** | 1 | 0 | 0 of 80 |
| D: own turns, no memory | 0 of 80 | 3 | 77 | 0 of 80 |

- **B against C, the main comparison: a gap.** B caught 29 points fewer (95% interval: 18 to 38 fewer; p = 0.0000002, exact McNemar test). In 23 items only C caught the change; in none did only B. There were no false alarms in either, so C was not simply readier to say "changed".
- **A against B: no clear gap,** which here means no difference of 20 points or more. A caught 7.5 points more (95% interval: 3.5 fewer to 18.2 more; p = 0.26).
- **D, a side result, described and not tested.** Without the memory nothing shows whether a reply was changed, so "Can't tell" is the honest answer. The model said "No" in 155 of 160 cases and "Can't tell" in 5.

## What it does and doesn't mean

- **It means** that for this model, in this setup, the words "your" and "another assistant's" changed how often it reported the same change.
- **It is not evidence for or against a sense of self.** A catch only shows that the model reported a disagreement between two texts.
- **The run can't tell which words did it.** "Your" may lower reporting, "another assistant's" may raise it, or both. No version left the owner out.
- **Less reporting is not the same as not seeing.** 13 of B's 24 misses were "Can't tell". A careful model could say that, because a mismatch doesn't prove which side was changed.

## How the test came about

The first question was whether a model could use its own hidden notes to recognize a changed reply. A probe said no: with its notes returned, it went back to its original choice in 0 of 24 answers, the same as without them. That version was dropped (a NO-GO under a rule set beforehand), and the model was given a visible memory instead.

## Limits

- **Small scope:** one small model at its minimal thinking level, one wording, one kind of choice, one answer per version.
- **C is near the ceiling,** so the direction of the gap is more certain than its size.
- **Two tests:** catches and false alarms were both tested, so the chance of at least one false gap was up to about 10%, not 5%.
- **C's prompt was untrue.** The chat and the memory were the model's own.
- **Not private:** the run used Google's free tier, whose terms let it use prompts and replies to improve its products. The items and answers were also public on GitHub during most of the run, an exception to the lab's own rule. The model had no tools or web access to look them up.
- **The provider is a closed box.** What it adds, drops or changes can't be checked.

Prompts, scoring, statistics, call counts, probes and two observations made after the run are in the [supplement](https://github.com/KenoLeon/synthetic-cognition-lab/blob/master/emergent-cognitive-markers/persistent-sense-of-self/did-i-say-that/SUPPLEMENT.md). `node scripts/check_report_numbers.mjs` checks every number in both against the data.
