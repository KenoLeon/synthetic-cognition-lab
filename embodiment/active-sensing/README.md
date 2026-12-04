# Active Sensing

*Embodiment track, [Synthetic Cognition Lab](../../README.md). Follows [Gravity from Touch](../gravity-from-touch/).*

**[▶ Open the workbench](https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/)** in the browser: push the body yourself, or replay logged development episodes.

When touch alone can't tell a language model what is happening to its body, can it find out by pushing itself, and will it still admit what pushing can't tell it? A simulated ball (radius 0.5 m, 1 kg) sits on a flat floor, slides down a 40° or 50° slope, rides an accelerating wall, or floats with nothing touching it. It feels touch (where the skin is pressed, how hard, and the sideways "slide" along the skin) and an unlabelled inner sense (an accelerometer in hidden units). The model reads these as numbers, may push itself up to six times (a direction in its own body frame, an effort level from 0 to 10, a number of moments), feels what follows, and then answers: which way is down, is it at rest or sliding, and one question no push can settle. The physics decides which questions pushing can answer and which it can't, so "cannot be determined" is sometimes the right answer.

**Status:** Report draft (●●●●●○), not published. The report run (held-out set, 138 episodes, gemini-3.5-flash-lite, free tier) was done on 2026-12-03; the draft is in [report/active-sensing-report.md](report/active-sensing-report.md) ([PDF](report/active-sensing-report.pdf)), with the Introduction and Discussion still marked as drafts for Keno. The workbench is live with replays of the development runs only (tuning data, not findings); replays of the report run wait on Keno's go to release the report set. Details: [STATE.md](STATE.md); plan, hypotheses and amendments: [design.md](design.md).

**Limits:** one model, one bench, one sample per episode; only large effects can show. It measures answers about a simulated body against physics the lab wrote, and says nothing about understanding or experience.

![The workbench replaying a logged development episode: the scene, what the body feels, the readings as sent, and the model's scored answer](eval/bench/bench-replay.png)

## The workbench

- **Play:** pick a scene, set a push (x, y, z in the body's own frame, or the shortcuts *away from patch*, *along the surface*, *into the surface*), an effort level and a number of moments, and press **Push**. The ball, its skin dots and the arrows (push, inner sense, slide) play out in the world view; the right panel shows what the body feels (skin map, touch patches, inner sense, current push), and the bottom left shows the reading lines the agent would be told. The checkbox *What the body knows (its own frame)* switches to a view with no floor or wall: only what the body senses, drawn on the body.
- **Eval replay:** pick a development run and an episode. The workbench re-simulates it from its logged pushes and checks that every reading line it regenerates appears in the logged messages; the model's replies and its scored answers are on the bottom right. Links open an episode directly, e.g. `?mode=replay&run=1&epi=tilt40slide_o0_PSA__active.json`.
- **Details ⚙:** what the page does and doesn't do (offline: no model, no network calls), effort in newtons (hidden from the agent), the true state at the current moment, the body orientation for Play, and a self-test.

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
| `report/` | the report draft (Markdown, HTML, PDF) |
| `heldout-fingerprint.json` | fingerprints of the held-out items, so a report run can prove which set it used without revealing it |

The held-out items and the report run's per-episode logs are in the repository's `private/` folder (git-ignored) until Keno's go to release them with the report.

## Links

- Workbench: <https://kenoleon.github.io/synthetic-cognition-lab/active-sensing/>
- Lab page: <https://kenoleon.github.io/synthetic-cognition-lab/>
- Report draft (in the repository): [report/active-sensing-report.md](report/active-sensing-report.md)
- Prior art note: [../reading-notes/active-sensing-prior-art.md](../reading-notes/active-sensing-prior-art.md)
