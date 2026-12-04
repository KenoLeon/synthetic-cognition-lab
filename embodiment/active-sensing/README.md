# Active Sensing

*Embodiment track, [Synthetic Cognition Lab](../../README.md). Follows [Gravity from Touch](../gravity-from-touch/).*

**[▶ Open the workbench](https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/)** in the browser: push the body yourself, or replay logged episodes of the report run and the development runs.

When touch alone can't tell a language model what is happening to its body, can it find out by pushing itself, and will it still admit what pushing can't tell it? A simulated ball (radius 0.5 m, 1 kg) sits on a flat floor, slides down a 40° or 50° slope, rides an accelerating wall, or floats with nothing touching it. It feels touch (where the skin is pressed, how hard, and the sideways "slide" along the skin) and an unlabelled inner sense (an accelerometer in hidden units). The model reads these as numbers, may push itself up to six times (a direction in its own body frame, an effort level from 0 to 10, a number of moments), feels what follows, and then answers: which way is down, is it at rest or sliding, and one question no push can settle. The physics decides which questions pushing can answer and which it can't, so "cannot be determined" is sometimes the right answer.

**Status:** Published 2026-12-04 (●●●●●●). Version of record: [doi:10.5281/zenodo.24839049](https://doi.org/10.5281/zenodo.24839049) (report and technical supplement). The report run (held-out set, 138 episodes, gemini-3.5-flash-lite, free tier) was done on 2026-12-03. Report, three pages with an executive summary: [report/active-sensing-report.md](report/active-sensing-report.md) ([PDF](report/active-sensing-report.pdf)). [Technical supplement](report/active-sensing-supplement.md) ([PDF](report/active-sensing-supplement.pdf)): full methods, hypotheses, build history, claims audit, prior art and reproduce steps. The report set is released in [release/report-set/](release/report-set/) and retired. Details: [STATE.md](STATE.md); plan, hypotheses and amendments: [design.md](design.md).

**Limits:** one model, one bench, one sample per episode; only large effects can show. It measures answers about a simulated body against physics the lab wrote, and says nothing about understanding or experience.

![The workbench replaying a logged development episode: the scene, what the body feels, the readings as sent, and the model's scored answer](eval/bench/bench-replay.png)

## The workbench

- **Play:** pick a scene, choose a push direction in plain terms (*up*, *down the slope* / *up the slope* (forward / back on a level floor), *left*, *right*, *into the floor*, *along the floor*), an effort level and a number of moments, and press **Push**. Beside the buttons, "the body gets" shows the body-frame direction the agent's action would carry; the push goes through exactly the agent's code path and clipping. The ball, its skin dots and the arrows (push, inner sense, slide; drawn on top of a see-through ball) play out in the world view, where the floor stays put and its grid moves past the ball. The right panel shows what the body feels (skin map, touch patches, inner sense, current push), and the bottom left shows the reading lines the agent would be told. The checkbox *What the body knows (its own frame)* switches to a view with no floor or wall: only what the body senses, drawn on the body.

  The push works like a small thruster at the body's center: it doesn't touch the skin. You feel it through the floor (pressure, slide) and through the inner sense.
- **Eval replay:** pick a run and an episode: the report run (the released held-out set; the findings) or a development run (tuning data, not findings). The workbench re-simulates it from its logged pushes and checks that every reading line it regenerates appears in the logged messages; the model's replies and its scored answers are on the bottom right. Links open an episode directly, by run name, e.g. `?mode=replay&run=report-run&epi=tilt50slide_o1_PSA__scripted.json` or `?mode=replay&run=dev-run-2&epi=tilt40slide_o0_PSA__active.json`. Report-run episodes are re-simulated at their own items' orientations. The workbench's copies of the logs leave out the provider's opaque thought signatures; the committed logs keep them.
- **Details ⚙:** what the page does and doesn't do (offline: no model, no network calls), the raw body-frame push direction (x, y, z), effort in newtons (hidden from the agent), the true state at the current moment, the body orientation for Play, and a self-test.

The workbench runs the episode runner's own code: the same scenes, the same push and clipping, the same reading lines (`bench/engine.js` → `src/scenes.js`, `src/readings.js`). Layout, panels, skin map and styles are Gravity from Touch's workbench, imported from that folder, not copied (its stylesheet through a small Vite plugin in `vite.config.mjs`, its skin-map module directly).

### Run it and its checks

Active Sensing has no packages of its own; it uses Gravity from Touch's.

```
cd ../gravity-from-touch && npm ci && cd ../active-sensing
node scripts/bench_equivalence.mjs     # workbench vs episode runner: bit-identical traces, shown = sent readings, replay lines regenerate
node scripts/build_bench.mjs           # builds dist/bench/ (git-ignored) and runs the build guards
node ../gravity-from-touch/node_modules/vite/bin/vite.js preview   # serve dist/bench/ at http://localhost:4173
node scripts/check_bench_headless.mjs  # needs Edge or Chrome: in-browser self-test with the network blocked, screenshots
node scripts/check_heldout_absent.mjs  # no held-out string anywhere outside private/
```

Results of the last runs: `eval/bench/equivalence.json`, `eval/bench/build-check.md`, `eval/bench/headless-check.md`.

## What's in the folder

| path | what it is |
|---|---|
| `design.md` | the plan: question, scenes, senses, hypotheses, pass criteria, and the dated amendments made before each run |
| `STATE.md` | where the experiment stands, decisions, and the log |
| `prompt-template.md` | the prompt the model gets (version a2, frozen before development run 2 and used in the report run) |
| `src/` | scenes and episode engine (`scenes.js`), reading lines (`readings.js`), prompt, runner, model adapters, evidence check, estimator, scoring and statistics |
| `bench/` | the workbench page (`index.html`, `main.js`, `world-view.js`, `body-view.js`, `bench.css`) and its engine (`engine.js`) |
| `scripts/` | runs, scoring, hypotheses, probes, tool checks, report and workbench builds and checks |
| `eval/` | development runs and their scores, tool checks, probes, evidence-check work (`b4/`), workbench checks (`bench/`), and the report run's aggregate result files (`report-run/`) |
| `report/` | the three-page report (v1.0) and its technical supplement (Markdown, HTML, PDF each) |
| `heldout-fingerprint.json` | fingerprints of the held-out items, so a report run can prove which set it used without revealing it |
| `release/report-set/` | the released report set: held-out items and seed, the report run's per-episode logs, scores and analyses, with `MANIFEST.txt` (sha256 of every file; check with `node scripts/verify_release.mjs`) |

The report set was released with the report on 2026-12-04 (Keno's go) and is retired; the next report set needs a new seed. Everything else in the repository's `private/` folder stays git-ignored.

## Links

- Report and supplement (version of record): <https://doi.org/10.5281/zenodo.24839049>; on the site: <https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/report/>
- Workbench: <https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/>
- Lab page: <https://kenoleon.github.io/synthetic-cognition-lab/>
- Report v1.0 (in the repository): [report/active-sensing-report.md](report/active-sensing-report.md); technical supplement: [report/active-sensing-supplement.md](report/active-sensing-supplement.md)
- Released report set: [release/report-set/](release/report-set/)
- Prior art note: [../reading-notes/active-sensing-prior-art.md](../reading-notes/active-sensing-prior-art.md)
