# Tools

[![The demo: a chat in which one reply was changed, and the model's two answers](../site/img/emergent-cognitive-markers-tool.png)](https://kenoleon.github.io/synthetic-cognition-lab/tools/emergent-cognitive-markers/)

**[Try the demo](https://kenoleon.github.io/synthetic-cognition-lab/tools/emergent-cognitive-markers/)** in your browser: no key, nothing to install. The link goes live with the next deploy. Until then, run `node tools/emergent-cognitive-markers/demo/build.mjs` and open the page it writes, `dist/tools/emergent-cognitive-markers/index.html`.

Tools for testing AI models, made as the [lab](../README.md) uses or needs them. This is not a research track and has no question of its own.

| Tool | What it does |
|---|---|
| [emergent-cognitive-markers/](emergent-cognitive-markers/) | Tests for behaviors people link to minds, that you can run on your own model. The first is [did-i-say-that](emergent-cognitive-markers/tests/did-i-say-that/): does a model notice a changed reply as often in a chat called its own as in one called another assistant's? From the experiment [Did I Say That?](../emergent-cognitive-markers/persistent-sense-of-self/did-i-say-that/) |
| [base/](base/) | The parts a new test can start from: connections to models, a runner that saves every reply and can stop and go on, seeded random numbers, and statistics for comparing two conditions |

## Run the test

You need [Node.js](https://nodejs.org) 20 or later (tested on 20.20 and 24.15). There is nothing to install.

**1. Try it with a fake model.** No key, no cost. This one catches every change:

```
node tools/emergent-cognitive-markers/run.mjs --test=did-i-say-that --model=fake:always-catch
```

**2. See what a real run would take.** Nothing is sent yet; it shows the number of requests, about 15 per item. For a model running on your own machine, or any service with an "OpenAI-style" address:

```
node tools/emergent-cognitive-markers/run.mjs --test=did-i-say-that --model=<model name> --address=http://localhost:11434/v1
```

If the service needs a key, put it in an environment variable and give the variable's name, such as `--key-env=MY_KEY`. Never put the key itself in the command. For Gemini's own connection, leave out `--address`.

**3. Run it.** Use the command that step 2 printed, which ends in `--go`. If it stops, the same command goes on where it left off.

Questions, answers and scores are saved in `tools/emergent-cognitive-markers/results/`, which git ignores. Your provider may charge for requests, and may use what you send to train its models; check its terms. For all settings, use `--help`.

## What it can't tell you

- It is a narrow test of a known effect. It is not a score for a sense of self, and says nothing about whether a model is conscious.
- With fewer than 72 usable pairs of answers, its verdict is always "unclear". The default of 10 items only shows whether the test works with your model. For a verdict, use at least 80.
- It uses one wording and asks each question once. Another wording could give another result.
- If a model doesn't answer in the asked form, those replies are counted, not repaired. If fewer than half of its answers can be used, the result is "couldn't be tested", not 0%.

## Models it has been tried on

| Model | How | When |
|---|---|---|
| gemini-3.5-flash-lite | Gemini's own connection, in the published experiment (80 items, with the experiment's code) | December 2026 |
| gemini-3.5-flash-lite | Gemini's "OpenAI-style" address, thinking at minimal, free tier (10 items, to check that the tool works; not a finding) | 2026-12-26 |

The tool's own Gemini connection has only been checked against a stand-in server, not with a real model.

Other models are untested and may need extra work: the answer form, thinking settings, or request limits.

## Reusable code still inside its experiment

| Code | What it does | What ties it there |
|---|---|---|
| Active Sensing's evidence check ([evidence.js](../embodiment/active-sensing/src/evidence.js)) | Searches for a second world that would give the same readings but a different answer, to decide whether a question could be answered at all | Its worlds, ranges and tolerances are for one ball on one flat surface, and it uses that experiment's motion model and scenes |
| Gravity from Touch's simulated body ([sim.js](../embodiment/gravity-from-touch/src/sim.js)) | A ball with touch sensors and an inner sense, on a floor or between walls | It needs the Rapier physics package, and its sensors and scenes are set up for that experiment |

About the evidence check: when it finds a second matching world, that can be checked by building the world. When it finds none, that only means the search failed to find one.

## Working rules

- New experiments start from the base. Published experiments keep their own copies, so their results can always be reproduced.
- Every tool has a demo that opens in the browser, needs no key and comes first on its page.
- A new experiment adds a test to its track's tool instead of making a new tool.

After any change, run both checks. Neither asks a real model anything.

- `node tools/check.mjs` replays the published run from its saved answers, among other things, and must get the same 1,200 prompts and the same counts.
- `node tools/emergent-cognitive-markers/demo/check.mjs` builds the demo and checks it in a real browser: every prompt, answer and count against the published run, no network requests, phone width, keyboard. It needs Edge, Chrome or Chromium, and Node.js 22 or later.
