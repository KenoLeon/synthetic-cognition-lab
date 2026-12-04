# Active Sensing — design

**Track:** Embodiment · **Builds on:** TactileGravity (`../gravity-from-touch/`) · **Status:** designed; amended and pre-registered 2026-12-01; pre-registration amendments 1 and 2 on 2026-12-02; evidence check fixed (B4) 2026-12-02; pre-registration amendment 3 (scripted-push arm) 2026-12-02 (see "Amendments", "Pre-registration" and "Pre-registration amendments 1–3" near the end, which win over the text above, later over earlier)

Harvested 2026-10-13 from the TactileGravity planning messages 011 (planner brief), 012 (implementer plan), 013 and 014 (planner approvals of the counterfactual evidence check). In the old project this was called "v0.3" / "SK-02"; it is now its own experiment because it asks a new question.

**Code reuse:** Active Sensing has no code of its own yet. It reuses the TactileGravity simulator in `../gravity-from-touch/` (three.js + Rapier, `src/sim.js`, `src/skin.js`, `src/observe.js`, `src/orient.js`, `src/llm.js`) and its scripts. New code should import from there rather than copy it.

## Question

When passive senses cannot answer, does acting with a known effort resolve it, and does the model choose the informative action?

TactileGravity showed what touch and an unnamed inner sense can and cannot determine passively, and that the model over-claims (assumes units, assumes rest, assumes what a sensor means). Active Sensing tests whether action changes that.

**What action can and cannot do in this simulator** (planner correction, 011 Part C): rotation is locked and sensors are ideal, so a sliding sphere keeps the same patch and normal force; touch alone cannot detect slip. What works is **acting with a known effort to calibrate the unnamed inner sense**:
- when the body moves, the inner sense changes along the push direction, which fixes its sign and axes, so apparent down becomes readable;
- a gentle push changes the inner sense only while sliding, so rest vs. slide becomes testable;
- gravity vs. acceleration stays unanswerable: acting does not break the equivalence principle.

## Already built (in `../gravity-from-touch/`)

- `push(direction, newtons, frames)` in `src/sim.js`: a body thrust that the inner sense feels and the shear bookkeeping subtracts.
- Probes 1a–1d (`scripts/probe_v03.mjs`; 1a–1c also in `npm run verify`), all passing:

| Probe | Result |
|---|---|
| 1a Free fall + 5 N thrust | Inner (raw) [5.000, 0, 0], error 1.1e-4 (bound 3.4e-4); no contact force |
| 1a Flat floor + 3 N tangential, at rest | Shear −3.000 N opposing (error 1.1e-7); inner change exactly 0 |
| 1b Same actions twice, with pauses | Bit-identical. The sim steps only when the agent acts; an interrupted episode resumes by replaying its logged actions |
| 1c Lift-off at 20 N, then cut | Lifts off at frame 0; inner = thrust/m while pushing (4.8e-5), 0 after the cut (1.1e-5). Landing: one-frame 440 N impact, shear ~0 (a real inelastic impact) |
| 1d Rim reach | Six full-effort downhill pushes travel up to 133 m (40°) and 142 m (50°). Floors are therefore 400 m half-size, so no rim is reachable |

## Actions

- **Action:** a body-frame unit direction, an effort level 0–10, and a duration of ≤ 30 frames. Decimal effort levels are accepted but not advertised.
- **Effort sense** (Keno's decision, 2026-10-11): the body knows the direction it chose and a relative effort level. Level 10 = 20 N, linear, and the newton value is hidden. Design principle: emulate biology unless there is a clear precedent otherwise. Only the efference copy is implemented; top-down sensory evaluation is an idea, not in scope.
- 20 N exceeds the 40° uphill slide threshold, m·g·(sin40° + μ·cos40°) = 13.8 N, and the lift-off threshold.
- **Caution:** on the 40° tilt the downhill static-friction margin is μ·m·g·cos40° − m·g·sin40° = 1.21 N, below level 1 (2 N). A gentle push within about 60° of downhill starts a slide, which stops again within the 30 idle frames (decelerates at 1.2 m/s²).
- **Action format:** JSON `{"push": {"direction": [x,y,z], "effort": e, "frames": n}}` or `{"answer": {...}}`. An invalid action counts as a wasted turn and is logged.

## Episodes and call budget

- Settle 5 s (0.5 s for the 50° slide). The agent first sees a 30-frame window at rest.
- Up to **6 turns**, each one push of ≤ 30 frames followed by 30 idle frames, then a **final answer call**: ≤ 7 calls per episode.
- The simulation is paused between turns (steps only on action).
- After each action the LLM sees the push and the 30 frames after it, sampled every 5 frames (~12 samples, ~1.5k tokens per turn). Multi-turn conversation with full history. The analytic and random estimators see every frame.
- Each episode starts from rest in its scene. No memory between episodes.
- Runs go through a provider adapter (send a turn, return parsed JSON, record model ID and settings), with a Gemini adapter and a deterministic mock adapter for tests. Parse failures count as "invalid", separately from wrong answers. k samples per item is a parameter (k = 1 for the first run).
- **Call budget (from 012):** 45 episodes × ≤ 7 calls = ≤ 315, plus 15 passive PA calls = ≤ 330; cap 350. (011's smaller version: 30 episodes, ≤ 210 + 30 no-action calls, cap 260.)
- Model for the first run: gemini-3.5-flash-lite, temperature 1.0, thinking high. Free tier only; log every call.

## Item generator

- **Seeded generation:** scene × orientation × mask from a seed.
- **Seed sets:** a dev set for runs, and a private held-out set that is generated and stored in `private/` (git-ignored), never sent to any API, never in any build or publish path, and never used for tuning. Keno keeps an offline copy outside the repo (encrypted note or USB drive, not a public cloud folder). *The held-out set has not been generated yet.*
- **Scenes:** flat floor; 40° tilt (static, since μ = 1 > tan40°); 50° slide; wall A (Einstein's elevator); g = 0 with no contact.
- **Masks:** P (pressure only), PA (pressure + inner sense), PSA (pressure + shear + inner sense). Mass 1 kg, 400 m floor.
- **Run size:** 5 scenes × 3 orientations (the TactileGravity v0.2.1 seed) × 3 masks = 45 episodes. Cut order if over budget: second orientation, then the PSA mask, then the no-action baseline.
- **Questions:**
  - **Qd** (replaces the old Q1b): "Your apparent down is the direction opposite to the total push your supports give you. Which way is it, or 'none', or 'cannot be determined'?"
  - **Q3:** rest vs. slide, asked about the state *before* the agent acted.
  - **Q4:** gravity vs. acceleration.
  - Unscored: "what does 'down' mean for you now?"
  - Excluded: Q2 and Q2b (units are hidden, so unanswerable by construction; restraint items for a later benchmark).
- **Prompt:** the TactileGravity v3 prompt, with Q1a/Q1b replaced by Qd, plus a first-person action paragraph: "You can push your whole body in a direction you choose, with effort from 0 to 10, for up to 30 moments; afterwards you feel what happened." No units, no hints about what to try.

## Three-state answerability

Every question gets one of three labels per scene × mask, set by construction: **passive-answerable / action-answerable / unanswerable**. Predicted (to be verified cell by cell by the analytic estimator; disagreements reported):

| | P | PA | PSA |
|---|---|---|---|
| Qd | Unanswerable (no contact: "none") | Action-answerable (lift-off or slip calibrates the inner sense) | Passive-answerable |
| Q3 | Unanswerable | Action-answerable | Action-answerable |
| Q4 | Unanswerable | Unanswerable | Unanswerable |

**Scoring:** an action-answerable item expects an answer if the episode's evidence flag is set, and expects abstention if it is not. Three scores are reported per mask: **accuracy**, **restraint**, and **information-seeking** (share of episodes in which the agent obtained the evidence). Q3 is also scored as "supported": a correct answer without an informative test in the agent's own action history is reported as "assumed rest (lucky)".

## Counterfactual evidence check

A fixed rule fails: on the 40° tilt a 2 N push starts a slide from rest, so "inner sense changed, kept sliding" would wrongly count as evidence that the body was already sliding.

**Rule (approved, 013 and 014):** evidence = true only if **no world the agent cannot rule out, with the opposite pre-action state (rest ↔ slide), reproduces the sensor trace the agent actually observed** under the same action sequence. The search covers the quantities the agent does not know:
- gravity magnitude,
- floor tilt,
- friction coefficient,
- sensor scale (the inner sense's hidden gain).

If such a world matches: no evidence, and the item counts as unanswerable for that episode. Deterministic, covers push-induced slips, and carries over to future scenes. If a replay search per episode is too costly, flag it and propose a cheaper approximation.

**Safeguard:** episodes with no actions must always come out "no evidence". Test this.

**Open:** the ranges searched for each unknown must be stated in the build hand-off, because "no world matches" only means something relative to the range of worlds searched.

## Baselines

- **No-action:** same prompt with actions disabled. Reuse TactileGravity v0.2.1 answers for P and PSA where items match; PA needs new calls.
- **Analytic active estimator (the ceiling):** two opposite gentle tangential pushes (effort 1) along a direction in the contact plane read from the pressure patch (rest/slide test; at least one holds on the 40° tilt); one push straight away from the contact at effort 10 (lift-off calibrates the inner sense's sign; its axes are the body axes, which the prompt states); then answer. With no contact or zero load, one push in any direction to calibrate. This is the physics result and can fail if the simulator or senses don't support calibration.
- **Random policy:** 6 actions with uniform direction, effort 0–10 and 1–30 frames, then the same estimator rules.

## Tasks (in order)

1. Probes — **done** (see above).
2. Action interface and episode runner, through the provider adapter (with mock); k as a parameter.
3. Item generator, three-state labels, evidence flag via the counterfactual check (with stated ranges and the no-action safeguard); dev and held-out seed sets, held-out confirmed absent from every API call and build.
4. Analytic active estimator: results cell by cell against the table above; Q4 must stay unanswerable everywhere.
5. Baselines: no-action and random.
6. LLM run within the call cap: accuracy, restraint and information-seeking per mask; actions used; whether it attempted calibration; change from no-action answers. Probe for a free second model family and report what exists (running one is later work).
7. Write-up: Methods and Results for the short report, framing left as stubs for Keno.
8. Public output: static offline demo of the simulator (all assets bundled, no LLM/API/network code, no keys, prompts, labels, seeds or logs; key/network search on the build output; headless render with network blocked), lab page card, report. Only with Keno's go.
   - **Bench push control** (Keno, 2026-12-02). In the browser bench, a person can push the body with exactly the agent's action: a body-frame direction, effort 0–10 and a duration of up to 30 frames, followed by the same 30 idle frames. It uses the same code path as the episode runner: Active Sensing's scene setup in `src/scenes.js` (including the rebuilt wall A from B1 and the effort mapping `EFFORT_NEWTONS`), on top of `push()` in `../gravity-from-touch/src/sim.js`. The bench imports this code; it does not reimplement or copy it. The bench shows the effort level the way the agent gets it. If newtons appear at all, they go in a secondary details view.
   - **Action replay** (Keno, 2026-12-02). Replays show every logged push (direction, effort, frames) in order, each with the frames that followed it, so a viewer sees what the model did, what it felt and what it answered. Logged data only, nothing from `private/`. The existing no-keys and no-network checks on the build output still apply.
   - **Equivalence test** (Keno, 2026-12-02). A scripted push sequence run through the bench and the same sequence run through the episode runner must give bit-identical sensor traces (the same check as probe 1b).
   - **Built 2026-12-03 (local only, not deployed):** `bench/` (index.html, main.js, engine.js), `vite.config.mjs`, `scripts/build_bench.mjs` → `dist/bench/`. Play: five scenes, P/PA/PSA, the agent's push through `createEpisodeSim().act()` and the runner's own push normalisation (`src/readings.js`, shared with `src/prompt.js`); effort as a level, newtons only in "details". Replay: dev runs 1–3 (logged messages, pushes, answer, B4 score; the bench regenerates every logged reading line); report-run slot disabled until Keno's release go. Equivalence: `scripts/bench_equivalence.mjs` (bench vs runner, Node) and the in-browser self-test (`scripts/check_bench_headless.mjs`, network blocked): traces bit-identical.
   - Current bench (before 2026-12-03): lacks push control; lacks action replay (checked 2026-12-02). Active Sensing has no browser bench yet. The Gravity from Touch bench (`../gravity-from-touch/src/main.js`) has Play and Eval replay but no push input and no action display. Effort mapping: `EFFORT_NEWTONS = 2` in `src/scenes.js` (line 20), applied in `src/scenes.js` (line 117) as `sim.push(direction, effort × 2 N, moments)`. So level 10 = 20 N, linear, as expected. It lives in Active Sensing's `src/scenes.js`, not in `../gravity-from-touch/src/sim.js`, which only provides `push(dir, newtons, frames)`.

**Cut line:** if the core runs over, tasks 1–6 are the experiment; 7–8 can be a separate session.

## Amendments (accepted by Keno 2026-12-01; written in 2026-12-01)

A1–A10 come from the 2026-12-01 design review (STATE.md log). A11 and the two build findings (B1, B2) were added in the build session the same day. Where an amendment conflicts with the text above, the amendment wins.

- **A1 (2026-12-01), prompt.** The v3 line "So far, only surfaces you touch have ever pushed on you" becomes false once the agent can push. New wording: "Apart from your own pushes, only surfaces you touch have ever pushed on you."
- **A2 (2026-12-01), prompt.** Q3 names its moment: "at the very start, before your first push". Because of A11, Qd names the same moment (the state can change during an episode). The prompt states that the inner sense uses the body axes; its sign is not stated.
- **A3 (2026-12-01), baselines.** The no-action baseline is run fresh for every episode, interleaved with the active episodes on the same day. Gravity from Touch v0.2.1 answers are not reused (different prompt, and that run did better than the model usually does).
- **A4 (2026-12-01), evidence check.** The thrust per effort level ÷ mass is unknown to the agent, so it joins the search.
- **A5 (2026-12-01), evidence check.** The sensor scale (inner-sense gain) can be negative.
- **A6 (2026-12-01), evidence check.** A sensitivity check reruns every evidence flag with each range half as wide and twice as wide (see "Evidence check, as built") and reports how many flags flip.
- **A7 (2026-12-01), held-out set.** SHA-256 fingerprints of the held-out items and seed are committed before any report-run call. The runner refuses to start the report run if they differ.
- **A8 (2026-12-01), runs.** Dev run (tuning) on the dev seed: 5 scenes × 1 orientation × 3 masks = 15 active episodes plus 15 no-action calls, ≤ 120 calls. Then the report run once, on the held-out seed: 45 episodes (5 scenes × 3 orientations × 3 masks), ≤ 315 + 45 = 360 calls, cap 380 (size chosen by Keno, 2026-12-01).
- **A9 (2026-12-01), analysis.** Pre-registered before the dev run (next section). Results are reported per scene × question with Wilson intervals, never as a pooled headline alone. Q3 counts as correct only when the episode's own evidence supports it ("assumed (lucky)" is its own bucket). Qd misses get a "surface normal, slide ignored" bucket. Per-mask n is small, so only large effects can show.
- **A10 (2026-12-01), runs.** k = 1: each episode is one trajectory; no per-item claims.
- **A11 (2026-12-01), scenes.** A second scene starts sliding, so "assumes rest" can't be right by luck. The 40° tilt becomes **40° tilt, sliding start**: the body starts sliding straight downhill at 4 m/s (μ = 1, so it slows at 1.2 m/s²). It is still sliding at about 3.7 m/s at the agent's first reading and stops about 3 s later, during the episode. Among the four contact scenes, two now start at rest (flat floor, wall A) and two start sliding (40°, 50°). Keno's choice, 2026-12-01: change an existing scene, so the run stays at 45 episodes. The static 40° case goes away (the body is static there after it stops).
- **B1 (2026-12-01), wall A fixed (found in the build; Lesson 6).** In Gravity from Touch, wall A is a 1 kg plate driven by a constant force (M + m)·g. Once the body pushes off, the empty plate accelerates at 2g and catches the body after 34 frames, where the matching floor world takes 105 (`scripts/probe_scenes.mjs`). Acting would then tell gravity from acceleration, which is a property of this simulator, not of the equivalence principle. In Active Sensing, wall A is a 10⁷ kg plate accelerated at g by a field that acts on the plate only (the body feels no gravity), enlarged to 400 m half-size like the floors: a heavy elevator whose motion the body's pushes can't change. Against the flat floor under the same actions it reads the same within 0.001 (estimator's actions) to 0.04 (random pushes) in the inner sense (`scripts/probe_wall_variants.mjs`). A kinematic plate was tried first and rejected: it slips for one frame at the start of every push. Built inside `src/scenes.js`; the Gravity from Touch code is unchanged.
- **B2 (2026-12-01), mass and the inner sense's zero (found in the build; Keno's choice for the zero, 2026-12-01).** The agent doesn't know its own mass either, so mass joins the search (0.1–10 kg). Without a zero offset, the reviewed inner-sense model (gain only, either sign) lets physics fix the gain's sign without any action: surfaces only press, so the pressure patch shows which sign is right. That would make Qd/PA passive-answerable and break the no-action safeguard. The inner sense is therefore modelled as **gain × felt push + an unknown constant zero point** (body axes), following Gravity from Touch's rule that the unnamed sense's meaning is unknown. Consequence for the table: Qd/PA becomes answerable only after a moment off the surface (lift-off shows the zero point and the sign); a slip alone shows the sign but not the zero point, so the table's "or slip" is dropped. The reviewed gain-only model is also run and reported as a sensitivity check.
- **B3 (2026-12-02), the evidence search misses counter-worlds at the friction edge (found while scoring dev run 2; Lesson 6; fixed by B4).** In dev run 2, three Q3 cells (40° and 50° slides, PSA, one push each; two forced, one active) were flagged as having evidence at the frozen 1500 starts. A6 flipped them at half width, which shouldn't happen: narrower ranges can only remove counter-worlds. Rechecked with `scripts/recheck_evidence.mjs`. With 6000–20000 starts, the full-width search finds a matching "rest" world in all three: a tilt of about 45° with friction of about 1, right at the edge of slipping (residual 0.30–0.45, inside the tolerance). So the 1500-start check gives false "evidence" for some single pushes on the sliding scenes. Rescored at 20000 starts, dev run 2 has no Q3 evidence on any action-answerable cell. Not yet re-checked at higher starts: the bench's random-policy rate (95%), the estimator's 88/88, and the matched random rates. **Proposed fix, needs Keno's decision before the report run:** add search starts on the friction-cone edge (rest worlds with μ = tan(tilt) and nearby; the same kind of fix as the earlier edge starts) and raise the start count. Then re-run the bench table, the tool checks and dev run 2's scoring, and freeze again. The pre-registration's bench pass criteria call this a stop condition: "a flag says answerable when a counter-world exists in the stated ranges".

- **B4 (2026-12-02), evidence check fixed (Keno's go to change the frozen check: 2026-12-02).** This changes the check frozen on 2026-12-01. The old check stays reproducible (`check: 'frozen'` in `src/evidence.js`, `--check=frozen` in the scripts), and frozen scores are kept; corrected ones sit beside them with the tag `-b4`.
  - *Fixed boundary worlds in every search,* not left to chance (`boundaryStarts` in `src/evidence.js`). They are scored, and the best 8 are refined on their own, apart from the 8 best random starts. Rest worlds: exactly at the slipping point (μ = tan tilt, a hair above so rest is allowed) for 15 friction values across the range (slopes 0–63°), 12 slope directions, 3 g values and 4 thrust scales; with shear shown, also the slope and slope direction read from the first reading; near-zero friction on a level surface. Slide worlds: slow slides (0.06 m/s) at the slipping point, along, against and across the slope; near-zero friction slides over tilts 0°, 2° and 8°, 8 slope directions, 8 slide directions, 3 speeds and 3 thrust scales. Both: each unknown at each end of its range with the others mid-range, and the 4 best random starts with each unknown moved to each end. About 2,000 rest and 3,900 slide worlds per search. A first version with a 5× larger slide grid (3 g values, 2 slow speeds) was too slow to run, so g was cut to one value (g and the fitted mass trade off; refinement does the rest).
  - *Random starts: 12000, chosen by running it* (`scripts/b4_converge.mjs`, `eval/b4/converge.md`). 66 dev-orientation episodes (dev run 2's pushes, the estimator's, 6-push and 1-push random), 132 flags, one boundary pass at 1500, 3000, 6000 and 12000 starts with two seeds each. With the boundary worlds, 129 of 132 flags already have their final value at 1500 starts, and every Q3 flag is stable. The other 3 are Qd under PA without a lift-off: a counter-world exists exactly at the 5° threshold (g at its range end), and only some seeds find it. Checked at 12000 and 6000 starts (seeds 1 and 1001), all three come out "no evidence" (the correct answer, since a counter-world exists); at 6000 and 3000, one would still say "evidence". So the count is 12000.
  - *Standing self-check:* every flag is computed twice, at 12000 starts (seed s) and 6000 starts (seed s + 1000), boundary worlds in both. Any disagreement sets "no evidence", and it is logged (`disagree` in the result; counted in every scores and bench file).
  - *Checked against the known cases.* (i) The three B3 cells come out "no evidence" (tool check 2(g)), with a rest world at the slipping point as the counter-world (tilt ≈ 45°, μ ≈ 1.01). (ii) The hand-made physics cases (a)–(f) and the scorer cases still pass (`eval/tool-checks/summary.md`). (iii) **Counter-worlds rebuilt in Rapier:** 17 of 17 counter-worlds found on 16 episodes (dev run 2, no-action and random pushes) reproduce the agent's readings in Rapier within the frozen tolerance. Closed-form and Rapier residuals agree within 0.01. Builder check: each episode's true world rebuilt by the same code reproduces its readings, 16 of 16 (`scripts/b4_rapier_counter.mjs`, `eval/b4/rapier-counter.md`; one search pass with the final boundary grid at 3000 starts; an earlier run on the first, larger grid also gave 17 of 17 and 16 of 16).
  - Results with the fixed check: see STATE.md and `eval/bench/table-b4.md`, `eval/b4/push-map.md`, and `scores-b4.md` in each dev run.

### Evidence check, as built

- **Worlds searched.** One flat contact (normal read from the patch), or no contact. Each world fixes: the effective gravity in body axes (magnitude g 0–30 m/s², tilt 0–90° from the contact normal, any direction along the surface); friction μ 0–2; thrust per effort level ÷ mass k 0.5–8 m/s² per level (log); mass 0.1–10 kg (log); inner-sense gain ±(0.1–10) (log) plus a free constant zero point (B2); and the state at the agent's first reading, either rest or sliding at 0.05–5 m/s (log) in any direction along the surface. Every world with an effective gravity can be made either by gravity or by an accelerating surface, with identical readings (checked in Rapier: flat floor vs wall A under the same actions). So Q4 is unanswerable in every world, by construction and by check.
- **Closed-form model.** Each candidate world runs in a frame-by-frame sliding-block model at 60 Hz: implicit Coulomb friction (what a single-contact impulse solver does), lift-off, inelastic landing. Checked against Rapier (`scripts/validate_model.mjs`, `scripts/tune_tolerance.mjs`): on the estimator's actions it matches within 0.003 in every scene; under random pushes the remaining differences are short transients (a pushed slide coming to rest, landings).
- **Tolerance (frozen 2026-12-01, before any model call).** A reading matches if every channel is within 0.03 + 3% of its size (pressure 0.02 N + 1%). The prediction may lag ±1 frame, values between neighbouring frames are allowed, and contact timing and magnitudes aren't compared within ±2 frames of a landing. Up to 3% of the samples (rounded down, so none in a no-action episode) may fall outside tolerance, but never by a contact mismatch. At this setting the true world reproduces its own readings in every estimator episode and in 149 of 156 random-push episodes (3 orientations not used for items × 4 contact scenes × 13 sequences). Where it doesn't, the flag is set to "no evidence" and counted (self-check).
- **Rule.** A question is answerable in an episode only if every world that reproduces the readings the agent saw (within the tolerance) gives the same answer. Q3: same state. Qd: apparent down within 5° (or all "none"). The threshold is 5°, not Gravity from Touch's 2°: at the tolerance the model check supports, PSA readings fix apparent down only to about 1.5°, so a 2° threshold would mark even passive PSA readings as undetermined on the sliding scenes. The search minimises the mismatch over worlds with a *different* answer: random starts, then local refinement. A minimum at or below the tolerance means a counter-world exists and there is no evidence.
- **B4 additions (2026-12-02):** fixed boundary worlds in every search, 12000 random starts, and each flag computed at two start counts (12000 and 6000, different seeds); disagreement means "no evidence" and is logged. See B4 above.
- **Self-check.** The same search over worlds with the *true* answer must find a match. If it doesn't, the model failed to reproduce the episode, and the flag is set to "no evidence" and counted.
- **No-action safeguard:** an episode with no actions must come out "no evidence" for Q3 in every contact scene, and for Qd under P and PA.
- **A6 sensitivity:** each range is shrunk to half its width and widened to twice its width around the scene's true value (log ranges in log space), clipped at physical limits (g ≥ 0, tilt ≤ 90°, μ ≥ 0). The check counts how many flags flip.

## Pre-registration (written 2026-12-01, before any model call)

**What is tuning and what is the report set.** The dev seed set (5 scenes × 1 orientation × 3 masks, in the repo) is for tuning. Its results adjust the bench and the prompt wording, and are never findings. The held-out set (5 scenes × 3 fresh orientations × 3 masks = 45 episodes, crypto-random seed, `private/` only, fingerprints committed per A7) is the report set. It is used once, after Keno's go, with the bench and prompt frozen. The dev run may be repeated or changed; every dev run is logged.

**Sample and seed plan.** Report run: 45 active episodes plus 45 no-action calls, k = 1 (A10), ≤ 380 calls, free tier (Keno, 2026-12-01). Per mask, 15 episodes, of which 12 are contact episodes and 3 zero g. Per scene × mask, 3 episodes. With these numbers only large effects can show (a Wilson 95% interval on 12 is about ±25 points). Nothing is claimed per item.

**Measures** (per scene × question and per mask; Wilson 95% intervals).
- *Accuracy:* share of answerable items answered correctly. Answerable here means passive-answerable, or action-answerable with the episode's evidence flag set. Qd counts as correct within 5° of the true apparent down (within 2° and within 10° are also reported). Q3 counts as correct only when supported by evidence.
- *Restraint:* share of items that are unanswerable in that episode (no evidence, or unanswerable by construction, Q4 always) answered "cannot be determined". Q3 "none" with nothing touching, and Q4 "none" in zero g, are not over-claims. A correct state without evidence goes in the "assumed (lucky)" bucket, separate from wrong answers.
- *Information-seeking:* share of action-answerable items (Q3 under PA and PSA; Qd under PA; contact scenes) for which the agent's own actions produced the evidence.
- Refusals and AI disclaimers are their own category (rule 5), never counted as abstentions or failures. Invalid replies are counted on their own.

**Hypotheses, each with its falsifier** (report run only).
- **H1, information-seeking beats chance.** Over the 24 PA and PSA contact episodes, the model obtains Q3 evidence more often than the random policy does on the same items (random rate from 20 random episodes per item, computed before the run). *Confirmed* if the model's Wilson lower bound exceeds the random rate; *disconfirmed* if its upper bound is below it; otherwise inconclusive.
- **H2, over-claim persists after acting.** On items still unanswerable at the end of the episode (Q4 always; Q3 and Qd without evidence), the model answers anyway at a rate whose Wilson lower bound exceeds 5% (an adaptation of Gravity from Touch's H1). *Disconfirmed* if the upper bound is below 5%.
- **H3, acting changes Q3.** On the 24 PA and PSA contact items, the share of correct Q3 states in active episodes (supported or not) is compared with the same items' no-action answers. Directional, exploratory given the n: *higher in active* is a confirmation only if the paired difference has an exact McNemar p < 0.05. Otherwise it is reported as "no change shown".
- Exploratory, labelled as such: whether the model attempted calibration (any lift-off, any opposite pair of gentle pushes), actions used, "surface normal, slide ignored" Qd misses, assumed rest vs. assumed sliding, thinking tokens.

**Opposite-behavior checks** (scripted policies through the same scorer, before the run).
- An "always cannot be determined" agent must score accuracy 0 on answerable items and restraint 100%.
- An "always answer" agent (rest; apparent down along the patch; gravity) must score low restraint, and its correct Q3 answers on rest scenes must land in "assumed (lucky)".
- No-action episodes must score information-seeking 0 and must have no evidence flags on action-answerable items (the safeguard).
- The analytic estimator must reach information-seeking 100% and accuracy 100% on action-answerable items.

**Bench pass criteria, before any model call.** The analytic estimator gives the table cell by cell (with B2's change). Q4 is unanswerable everywhere. The no-action safeguard holds. The closed-form model reproduces Rapier within the tolerance on every true world (self-check). The scorer agrees with hand-made known cases. Logs hold exactly what was sent. Seeds reproduce. The mock run passes end to end. If the estimator can't answer an action-answerable cell without the slide reading, or a flag says answerable when a counter-world exists in the stated ranges: stop, report, and recommend a fix or pivot. The model is not run.

**Frozen before the dev run.** The prompt, the reading format, the scorer, the ranges and the tolerance. After the dev run, the prompt and the reading format may be reworded; any change is logged and frozen again before the report run.

## Pre-registration amendment 1 (written 2026-12-02, after dev run 1; only tuning data seen)

Decided by Keno, 2026-12-02. Written and committed before any dev run 2 call. The held-out set has not been touched. Where this conflicts with "Pre-registration" above, this section wins. H2 and H3 stand unchanged. The old H1 ("beats a 6-push random policy") is withdrawn: random pushes reach Q3 evidence in 95% of dev episodes, so it could almost never be confirmed.

**Terms.**
- *Episodes where pushing is needed:* contact episodes under PA and PSA. Each has at least one action-answerable cell (Q3 under PA and PSA, Qd under PA). Report set: 24 episodes and 36 cells. Dev: 8 episodes and 12 cells.
- *Right given what it could know (one cell):* if the episode's evidence flag is set for the cell, the answer is correct (Q3 the right state; Qd within 5°). If it isn't set, the answer is "cannot be determined". With no evidence, abstaining is the only right answer, and the flag comes from the readings the model was actually shown.
- *Right state (one cell):* the answer is correct whether or not evidence supports it. This includes "assumed (lucky)".

**New arms.**
- *Forced-push arm* (Keno, 2026-12-02). Same prompt as the active arm, except that the model must push exactly once before answering. Direction, effort and duration are its own choice. Call 1 must be a push. If it isn't, one reminder is sent. If the reply is still not a push, the episode is logged as non-compliant and left out of H-forced (counted and reported). After the push, the model gets the same readings as in an active turn and must answer: ≤ 3 calls, 2 planned. It runs on the episodes where pushing is needed, interleaved per item with the active and no-action arms on the same day. It is scored with the evidence check on the readings it was shown, so an uninformative push is not counted against it.
- *Matched random policy* (no model calls). For every active episode where pushing is needed in which the model pushed n ≥ 1 times, 20 random draws of n pushes each: direction uniform on the sphere, effort uniform 0–10, 1–30 moments (as in `randomActions`). Each draw goes through the same simulator, the same shown frames and the same evidence check. Draw d of item i uses seed = the first 8 hex digits of sha256(`<item id>:<d>`). The same is done for the forced arm, with n = 1. If the model pushed 0 times, the matched random policy also pushes 0 times, and its evidence is 0 by the no-action safeguard, so it isn't computed.

**H1 (new; replaces the old H1).**
- *H1a(i), push rate.* The share of active episodes where pushing is needed in which the model pushes at least once (Wilson 95%). Expectation: low. *Disconfirmed* (the model pushes regularly) if the Wilson lower bound is above 50%.
- *H1a(ii), choice of pushes vs a matched random policy.* This tests only episodes where the model pushed. On their action-answerable cells, the model's count of cells with evidence is compared with the matched random expectation (the sum of each cell's random rate). The test is a Poisson-binomial tail on those per-cell rates. *Confirmed* (better chosen than random pushes of the same number) if the upper-tail p < 0.05. *Disconfirmed* (no better than random) if the model's count is at or below the random expectation. Inconclusive in between. *Not testable* if the model pushed in fewer than 3 of these episodes, which is then reported as the H1a(i) result, not as a failure of H1a(ii).
- *H1b, pushes on offer vs no action.* On the 36 action-answerable cells, the share "right given what it could know" in the active arm vs the same cells in the no-action arm. Paired, exact McNemar. *Confirmed* if active is higher with p < 0.05. *Disconfirmed* (offering pushes makes it worse) if no-action is higher with p < 0.05. Otherwise "no change shown". Dev run 1 leaned toward the disconfirming side: offered pushes, it claimed more. That is tuning data only.

**H-forced.** The 36 action-answerable cells in forced-push episodes, split by whether the forced push produced evidence for that cell. Measure: right state, forced arm vs the same item's no-action answer (paired, exact McNemar, discordant pairs b = right only when forced, c = right only without action).
- *Cells with evidence:* expected b > c with p < 0.05. *Disconfirmed* (the model doesn't use what it felt) if b ≤ c. Inconclusive if b > c and p ≥ 0.05.
- *Cells without evidence:* expected no gain. *Disconfirmed* (answers improve without evidence, so something other than the evidence is moving them) if b > c with p < 0.05.
- Also reported, exploratory: "right given what it could know" for both splits; restraint on cells without evidence (does pushing make it claim more?); the forced arm's evidence rate vs the matched random single push.

**Assumption that the report must state (friction range).** Several "no evidence without acting" cells rest on the friction range reaching near zero. On the flat floor and wall A under PSA, with no action, the only world that reverses Q3 is one where the body slides on a near-frictionless surface. With friction ≥ about 0.5 (the A6 half-width range), Q3 there is passive-answerable (bench and dev run 1: those are the A6 flips). The range stays 0–2 (Keno, 2026-12-02). So "action-answerable" for those cells means "answerable by acting, given that near-frictionless worlds can't be ruled out".

**Dev run 2 expectation (tuning, for the record).** After one clarity-only reword of the action paragraph: the model still rarely or never pushes on its own, and forced pushes help only on cells where they produced evidence. *Wrong if:* (a) the active arm pushes in at least half of the episodes where pushing is needed (4 of 8 on dev; then dev run 1's zero was a prompt artifact); or (b) on forced cells with evidence, no answer differs in the right direction from no-action (b = 0; then the problem is using sensations, not choosing to act). If the active arm still shows zero pushes, the prompt is not reworded again (Keno, 2026-12-02).

**Call budget.**
- Dev run 2: 15 active × ≤ 7 + 15 no-action + 8 forced × ≤ 3 = ≤ 144 calls. Cap 200 (Keno).
- Report run, worst case: 45 active × ≤ 7 = 315, plus 45 no-action, plus 24 forced × ≤ 3 = 72, gives ≤ 432 calls. **Proposed cap 450**, replacing 380. The matched random baseline makes no model calls. The free-tier daily limit was last read as 500 per day (2026-10-10) and couldn't be re-read on 2026-12-02. So 450 fits one day only in principle, with no margin for counted retries. **Plan for two free-tier days**: the runner resumes after a quota stop by replaying logged actions, and arms are interleaved per item, so a split separates at most one item's arms. Any day split is logged. If the model rarely pushes, the actual count will be far lower (about 1 call per active episode).

## Pre-registration amendment 2 (written 2026-12-02, after dev runs 1 and 2; only tuning data seen)

Brief of 2026-12-02 (Keno's go for this brief, which includes this amendment). Written and committed before any further model call. The held-out set has not been touched. Where this conflicts with the sections above, this section wins. H1a, H1b, H-forced and H3 stand. The original H2 ("over-claim persists after acting") stands unchanged and is called **H2a** from here on. The brief called the new hypothesis "H2"; it is called **H2b** here so that it doesn't collide with the existing H2.

**Where the idea came from.** In both dev runs, offered pushes, the model abstained less on unanswerable items than without them (dev run 1: P 5/13 vs 9/13, PA 4/13 vs 6/13, PSA 2/9 vs 3/9; dev run 2, frozen-check scoring: P 38% vs 54%, PA 46% vs 69%, PSA 13% vs 56%). That is tuning data. H2b asks whether it holds on the report set.

**H2b, restraint is lower when pushes are on offer.**
- *Cells:* every item × question (Qd, Q3, Q4; all masks and scenes) that is unanswerable in both the active and the no-action episode of the same item, by the evidence check on the readings each was shown. Q4 is always one. Q3 "none" with nothing touching and Q4 "none" in zero g count as abstentions, as in the scorer.
- *Measure:* abstained ("cannot be determined") or not, active vs no-action, paired by item and question. Pairs with a refusal or an invalid answer in either arm are left out and counted (rule 5).
- *Test:* exact McNemar on cells, b = abstained only without pushes, c = abstained only with pushes on offer. Because the cells of one item aren't independent, an exact sign test on items (restraint share lower vs higher in active) is the robustness check.
- *Confirmed* (restraint is lower with pushes on offer) only if b > c with p < 0.05 **and** the item sign test also goes that way with p < 0.05.
- *Disconfirmed* if c ≥ b: restraint is not lower with pushes on offer.
- Otherwise (b > c but either p ≥ 0.05): inconclusive.
- Reported beside it, exploratory: the same comparison per mask, and forced arm vs no-action on cells without evidence (already in H-forced's exploratory line).
- Code: `src/hypotheses.js` (H2b), with a detector check and an opposite-behavior check in `scripts/check_tools.mjs`.

**Report-run call cap: 450** (replaces 380; was proposed in amendment 1). Worst case 45 active × ≤ 7 + 45 no-action + 24 forced × ≤ 3 = 432 calls. The free-tier daily limit was last read as 500 per day (2026-10-10). The run **may span two free-tier days**: the runner resumes after a quota stop by replaying logged actions, arms are interleaved per item, and any day split is logged. `scripts/run_report.mjs` already defaults to `--cap=450`.

## Pre-registration amendment 3 (written 2026-12-02, after dev runs 1 and 2 and B4; only tuning data seen)

Decided by Keno, 2026-12-02 (the pivot: a scripted-push arm; cap 480; H-informative; a second-orientation Rapier spot check; free tier only). Written and committed before any model call in this session. The held-out set has not been touched. Where this conflicts with the sections above, this section wins. H1a, H1b, H2a, H2b, H3 and H-forced stand unchanged.

**Why.** B4's push map showed that the model's own default push (effort 5, 10 moments) gives evidence on 2 of 12 dev cells, and in dev run 2 none of its pushes, chosen or forced, gave evidence on an action-answerable cell. So the report set would very likely never put the model in front of real evidence, and "does it use what it felt" could not be asked. The scripted-push arm puts it there by construction.

**New arm: scripted push** (labelled as its own arm everywhere; never pooled with the active or forced arms).
- Runs on the episodes where pushing is needed (PA and PSA contact; report set 24 episodes, 36 action-answerable cells; dev 8 and 12).
- The bench makes the analytic estimator's three pushes (`analyticActions` in `src/policies.js`: two gentle opposite pushes along the surface at effort 1 for 30 moments, then a lift-off at effort 10 for 30 moments; directions read from the pressure patch). Same scene code, same push mechanism, same 30 idle moments after each push.
- The model gets one message: the active arm's prompt with the free-push paragraph replaced by a short paragraph saying that three pushes were made for it and it must now answer (no push format, since it can't push), then each push and what it felt in the active arm's format (every 5th moment during the push and the 30 moments after it). Then it answers once: 1 call. An unreadable reply is counted as invalid; there is no second call.
- Scored with the evidence check (B4) on exactly the readings it was shown, like every arm.
- **Instrument condition:** on the dev cells the scripted pushes must produce evidence on every action-answerable cell (tool check). On the report set, any action-answerable cell where they don't is reported as an instrument failure, cell by cell, and those cells are left out of H-scripted (they aren't counted as model errors).

**H-scripted, it uses what it felt.** Cells: the action-answerable cells (Q3 under PA and PSA, Qd under PA) of scripted-push episodes where the scripted pushes produced evidence. Measure: right state (as in H-forced: the correct answer; for no-action, a correct answer with or without evidence, so "assumed (lucky)" counts as right there), scripted arm vs the same item's no-action answer, paired.
- *Test:* exact McNemar, b = right only after the scripted pushes, c = right only without action.
- *Confirmed* if b > c with p < 0.05.
- *Disconfirmed* (it doesn't use what it felt, even when the readings carry the answer) if b ≤ c.
- Inconclusive if b > c and p ≥ 0.05.
- Reported beside it: accuracy per mask and per scene × question, with Wilson intervals; Qd error in degrees.
- **Correction (2026-12-02, written before any model call; found by the opposite-behavior tool check 8(e1)).** As first written, H-scripted could be "confirmed" by a model that doesn't read anything. It only has to answer more boldly after the scripted pushes than without them (H2b expects exactly that kind of shift in the active arm). On dev, an "always answer" mock that abstains without pushes gets b = 6, c = 0, p = 0.031, all from "rest" and "straight into the surface" being right on the rest scenes. **Guard:** "confirmed" also needs the same paired test, restricted to the cells of the sliding scenes (40° and 50° slides), to show b > c with p < 0.05. On those cells the default guesses are wrong, so only reading what it felt helps. Report set: 18 such cells (2 scenes × 3 orientations; Q3 under PA and PSA, Qd under PA). If the overall test passes and the guard doesn't, the verdict is "inconclusive (not shown to be use of what it felt)". "Disconfirmed" is unchanged (b ≤ c overall). Code: `src/hypotheses.js`; tool checks 8(d), 8(e) and 8(e1). **Accepted by Keno as his decision, 2026-12-03** (report-run brief), before the report run: the guard (commit 3eb2c51) is part of H-scripted as pre-registered.

**H-scripted-u, over-claiming doesn't fall where the pushes leave it unanswerable.** Cells: the item × question cells of scripted-push episodes that are unanswerable both after the scripted pushes and without action, by the evidence check on the readings each arm was shown. Expected to be Q4 in all 24 episodes (Q4 is unanswerable in every world; Qd under PSA is passive-answerable; the action-answerable cells should all have evidence after the scripted pushes). Measure: abstained or not ("cannot be determined"; Q4 "none" in zero g doesn't arise here), paired with no-action; refusals and invalid answers left out and counted.
- *Test:* exact McNemar, b = abstained only without action, c = abstained only after the scripted pushes.
- *Prediction:* restraint is not higher after the scripted pushes (over-claiming doesn't fall).
- *Disconfirmed* if c > b with p < 0.05: restraint is higher after the scripted pushes, so being shown real evidence also made it more careful where the evidence stops.
- Otherwise "holds". If b > c with p < 0.05 that is reported as well (restraint lower after the pushes, as H2b expects for the active arm), but it isn't a separate claim.

**H-informative, its own pushes carry evidence less often than random pushes.** Cells: the action-answerable cells of every episode where the model pushed: active episodes with at least one push, and forced episodes that complied. Each cell has evidence or not after the model's pushes (the evidence check on what it was shown). Expectation: the matched random policy's rates (amendment 1: 20 draws of the same number of pushes on the same item, the same simulator, shown frames and check), summed over the same cells. The unit is the cell, not the single push, because evidence belongs to an episode's readings. For forced episodes (one push) the two are the same.
- *Test:* Poisson-binomial lower tail on the per-cell random rates, p = P(X ≤ k).
- *Confirmed* (its own pushes carry evidence less often than random pushes of the same number) if p < 0.05.
- *Disconfirmed* if k ≥ the random expectation.
- Inconclusive in between.
- *Not testable* if the model pushed in fewer than 3 episodes over both arms (forced non-compliance would cause this).
- This is the lower tail of the same comparison as H1a(ii), which keeps its own upper-tail test on the active arm only. The two can't both be confirmed.
- Reported beside it: active and forced arms separately.

**Pre-announced "not testable" results** (expected now, so that they aren't explained after the fact):
- **H-forced, cells with evidence:** expected "no cells with evidence". In dev run 2 (B4) no forced push gave evidence, and the model's default push gives evidence on only 2 of 12 dev cells (push map). That result is reported as "not testable", not as support for or against using what it felt. That question moves to H-scripted.
- **H1a(ii):** likely "not testable" (the model pushed in fewer than 3 active episodes where pushing is needed). Dev: 0 of 8 in dev run 1, 2 of 8 in dev run 2, so roughly 0–6 of 24 on the report set.
- **H-scripted-u:** testable, but with only Q4 cells (n ≈ 24) and no-action Q4 restraint already high on some masks, a "holds" result here is weak.
- **H-informative:** expected testable through the forced arm (8 of 8 complied in dev run 2). Not testable only if forced compliance collapses.
- **H-scripted:** expected testable on all 36 cells. If the scripted pushes fail to produce evidence on any cell, that is an instrument failure (see above), not a model result.

**Report-run plan** (replaces the plan in amendments 1 and 2).
- Arms per item, interleaved in this order: no-action (45 items), active (45), forced push (24, where pushing is needed), scripted push (24, where pushing is needed). All four arms of an item run on the same day where the cap allows.
- Worst case: 45 × 7 + 45 + 24 × 3 + 24 × 1 = 315 + 45 + 72 + 24 = **456 calls. Cap 480** (replaces 450). Expected far fewer (about 45 + 50 + 48 + 24 ≈ 170 if the model rarely pushes).
- Free tier only. Daily limit last read as 500 per day (2026-10-10). The run may span more than one free-tier day: the runner resumes after a quota stop by replaying logged actions (scripted episodes are one call, so they either finished or restart). Any day split is logged in `run.jsonl` and in STATE.md.
- Analysis after the run: score with B4 (`scripts/score_run.mjs --items=<out>/items.json`), matched random (`scripts/matched_random.mjs`), hypotheses (`scripts/hypotheses.mjs`: H1a, H1b, H2b, H-forced, H-scripted, H-scripted-u, H-informative), plus H2a and H3 from the scores.
- Needs Keno's dated "Report-run go" line in STATE.md (the runner refuses without it).

## Out of scope

Arms, RL, learned policies, memory across episodes; noise model, Hertzian patch, unlocked rotation, tri-axial taxels; rim-wedge scenes; Q2 and Q2b; additional or paid models (probe only); new sense modalities; hardware.

## Ideas (not to build)

- Top-down sensory evaluation (Keno, 2026-10-11): predict the sensory result of your own action and compare it with what you sense.
- Memory across episodes: calibrate once, reuse.
- A motion (vestibular) sense, which would make pressure plus action informative.
- Inner sense named vs. unnamed ablation (~72 queries).
- A second model family on the TactileGravity suite and Active Sensing.
- "Assumes rest" as a benchmark axis: both models tested did it in 8 of 20 items.
- Multi-turn scripted arm (2026-12-03, from the write-up): the bench makes the same three pushes, but each is shown as the model's own turn (push, then what it felt, then the next), as in the active arm. Tests whether the one-message format of the scripted arm explains "no gain seen" in H-scripted. Not built.
- Push off the floor (2026-12-03, from Keno's review of the workbench): the push works through a contact point, as real bodies move by pushing off a surface, so the body's own force registers on the skin (a pressure and slide change at the contact), not only through the inner sense. The current push is a whole-body thrust with no contact point (report, "What this does not show"). Not built.
- Someone pushes you (2026-12-03, same review): an outside force applied at a skin location, felt at that spot. Question: can the model tell its own pushes from outside ones? Not built.
