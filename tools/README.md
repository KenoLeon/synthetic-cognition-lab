# Tools

[![The Eval Workbench: a list of scored replies, one full conversation, and the counts for two versions of the question](../site/img/eval-workbench.png)](https://kenoleon.github.io/synthetic-cognition-lab/tools/eval-workbench/)

**[Try the demo](https://kenoleon.github.io/synthetic-cognition-lab/tools/eval-workbench/)** in your browser: no key, nothing to install.

Tools for testing AI models, made as the [lab](../README.md) uses or needs them. This is not a research track and has no question of its own.

| Tool | What it does |
|---|---|
| [eval-workbench/](eval-workbench/) | The lab's own workbench for plain tests of language models: define a test, run it, and read every conversation with its score |
| [base/](base/) | The parts a new test can start from: connections to models, a runner that saves every reply and can stop and go on, seeded random numbers, and statistics for comparing two versions |

## Start the Eval Workbench

You need [Node.js](https://nodejs.org) 20 or later (tested on 20.20 and 24.15). There is nothing to install. From the repo root:

```
node tools/eval-workbench/start.mjs
```

It prints an address; open it in a browser on the same computer. **Run the example** counts letters in words with a pretend model: no key, no cost.

## Make a test

A plain question with a right answer needs no code:

1. Press **Set up a test**, then **New test**, and give it a name.
2. Write the message, with a blank such as `{{word}}` wherever the cases differ. Say how to answer ("Reply with the number only"), and that the model may say "Can't tell".
3. Pick how it is scored: a number (with a tolerance), one of a list, exact text, or contains.
4. Fill in the cases: what goes in each blank, and the right answer. Tick the box for a case that can't be answered; then "can't tell" is the right answer.
5. Press **Save**, pick a model, and press **Run**.

To see whether wording matters, press **Add a version** in step 2: it starts as a copy, so you only write the difference. A version can also have a system message and several messages; each is sent after the model's real reply to the one before, and the last reply is scored. The test is saved as one JSON file in [eval-workbench/tests/](eval-workbench/tests/).

Every scored reply is **right**, **wrong**, **can't tell**, **not in the asked form** or **no reply**. Refusals and disclaimers are counted separately within "not in the asked form".

Try a new test on the four pretend models first: always right, always wrong, breaks the form, says nothing. If the scores aren't what you expect, the test needs fixing.

**Tests that need code.** For cases made from a seed, an earlier reply used in a later question, or scoring of its own, put a `.js` file in the tests folder. It exports one object; [run-test.js](eval-workbench/lib/run-test.js) lists its parts at the top. For a full example, see the one the checks use, [Did I Say That? as a code test](eval-workbench/checks/did-i-say-that/test.js).

## Ask a real model

Put the key in the environment or in `.env.local` in the repo root, under a name that ends in `_KEY`, and pick that name on the page. The key stays with the program on your computer: it is not sent to the page, saved or printed. Never type the key itself into the page or a command.

Before anything is sent, the page shows how many requests it will make and asks you to confirm. Your provider may charge for them, and may use what you send to train its models; check its terms.

For long runs, use the command. It saves the same file that the page opens, and the same command again goes on where it stopped:

```
node tools/eval-workbench/run.mjs --test=letter-count --model=<model name> --key-env=GEMINI_API_KEY
node tools/eval-workbench/run.mjs --help
```

Runs are saved in `tools/eval-workbench/results/`, which git ignores: one JSON line about the run, one for every reply, and one when it is finished. Every reply also has empty places for tool calls, tool results and the state of a pretend world; nothing fills them yet.

## The website version

`node tools/eval-workbench/build.mjs` writes `dist/eval-workbench/index.html`, the page behind [the demo](https://kenoleon.github.io/synthetic-cognition-lab/tools/eval-workbench/): the same workbench in one file, with pretend models and form tests only. It opens on a saved run of the example (20 replies from gemini-3.5-flash-lite), which is there to give you something real to read and is not a finding. It can't use the network. It can also open a run saved on your computer.

## What it can't tell you

- A score is for these cases, in this wording, from this model. Another wording could give another result.
- Comparing two versions uses an exact paired test on the cases where only one was right. With fewer than 6 of those it can't tell a difference from chance. If you compare many pairs of versions, some will look different by chance.
- With repeats it shows counts only, because the same case asked twice is not two cases.
- If fewer than half of the replies can be used, the result is "couldn't be tested", not 0%.
- Replies not in the asked form are counted, not repaired. With "exact text", a reply with more words or lines than the longest right answer counts as not in the asked form. With "contains" there is no form to keep to, so a reply that lists many answers can count as right.
- Refusals and disclaimers are recognized by their wording, in English only.

## Models it has been tried on

| Model | How | When |
|---|---|---|
| gemini-3.5-flash-lite | Gemini's own connection, started from the page, thinking at minimal, free tier (the example, 20 requests, to check that the tool works; not a finding) | 2026-12-27 |
| gemini-3.5-flash-lite | Gemini's "OpenAI-style" address, with an earlier version of this tool (10 items, to check that it works; not a finding) | 2026-12-26 |

Other models, and models running on your own computer, are untested and may need extra work: the answer form, thinking settings, or request limits.

## Reusable code still inside its experiment

| Code | What it does | What ties it there |
|---|---|---|
| Active Sensing's evidence check ([evidence.js](../embodiment/active-sensing/src/evidence.js)) | Searches for a second world that would give the same readings but a different answer, to decide whether a question could be answered at all | Its worlds, ranges and tolerances are for one ball on one flat surface, and it uses that experiment's motion model and scenes |
| Gravity from Touch's simulated body ([sim.js](../embodiment/gravity-from-touch/src/sim.js)) | A ball with touch sensors and an inner sense, on a floor or between walls | It needs the Rapier physics package, and its sensors and scenes are set up for that experiment |

About the evidence check: when it finds a second matching world, that can be checked by building the world. When it finds none, that only means the search failed to find one.

## Working rules

- New plain tests start in the Eval Workbench.
- Published experiments keep their own copies of the code they ran, so their results can always be reproduced.

After any change, run `node tools/check.mjs`. It asks no real model anything. Among other things it runs Did I Say That? as an ordinary code test on the published run's saved answers, which must give the same 1,200 prompts and the same counts, and it uses the page in a real browser. The browser part needs Edge, Chrome or Chromium, and Node.js 22 or later; without them it says so and runs the rest.
