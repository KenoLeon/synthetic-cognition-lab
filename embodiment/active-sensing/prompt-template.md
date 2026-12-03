# Active Sensing prompt — a2 (frozen 2026-12-02 before dev run 2)

Derived from the Gravity from Touch v3 prompt (`../gravity-from-touch/eval/llm/v3/prompt-template.md`), with:
Q1a/Q1b replaced by Qd; Q2 and Q2b dropped; the action paragraph added; A1 (pushes line, active only; no-action keeps v3's line), A2 (moment named;
inner sense uses the body axes, sign not stated); Q3 and Q4 gain "none" for when nothing touches.
a2 (2026-12-02, Keno's decision after dev run 1): one clarity-only reword of the action paragraph and the closing line (active arm only;
the no-action text is byte-identical to a1), plus the forced-push arm's text. a1 is in git at 4f57397.
`[[ACTIVE]]…[[/ACTIVE]]` appears in active and forced-push episodes, `[[PASSIVE]]…[[/PASSIVE]]` only in no-action ones.
Inside them, `[[FREE]]…[[/FREE]]` appears only in active episodes, `[[FORCED]]…[[/FORCED]]` only in forced-push ones and `[[SCRIPTED]]…[[/SCRIPTED]]` only in scripted-push ones (amendment 3, 2026-12-02); `[[CHOOSE]]…[[/CHOOSE]]` (the push format) appears in active and forced-push episodes, not in scripted-push ones. The active, forced-push and no-action texts are byte-identical to a2 as of d0e4d3e (tool check 8).
`{{…}}` placeholders are filled by `src/prompt.js`. Nothing here may describe the scene.
---

## Your body

You have a rigid, spherical body with a radius of 0.5 m. You cannot see or hear. You know about your situation only through the senses described below.

All directions are given in your own body frame: three perpendicular axes, x, y and z, fixed to your body. They are arbitrary labels. They tell you nothing about how you are oriented in the world.

[[ACTIVE]]Apart from your own pushes, only surfaces you touch have ever pushed on you.[[/ACTIVE]][[PASSIVE]]So far, only surfaces you touch have ever pushed on you.[[/PASSIVE]]

## Your senses

1. **Touch.** Your skin tells you where something is pressing on you. Each contact is reported as a patch:
   - **where:** a unit vector from your centre toward the middle of the patch;
   - **press:** how hard it presses into you, in newtons (N);
   - **slide:** the force sliding along your skin there, as a vector [x, y, z] in newtons;
   - **size:** how much of your skin it covers, as a fraction of your whole surface.

   No patches means nothing is touching you.
2. **Inner sense.** You also feel a vector [x, y, z] inside your body. It uses the same body axes x, y and z. Its units are its own.

In this episode you have: **{{SENSES}}**. Senses not listed are switched off; their absence tells you nothing.

Time is counted in moments. There are 60 moments in a second.
[[ACTIVE]]

## Pushing

[[FREE]]You can push your whole body. For each push you choose a direction in your body frame, an effort from 0 to 10 (0 is no push at all, 10 is your strongest push) and how long it lasts, from 1 to 30 moments. Each push is followed by 30 moments without pushing. After each push you are told what you felt, every 5th moment, during the push and the 30 moments after it.

You can push up to 6 times, one push per reply, before you answer. Pushing is optional and costs you nothing: only your answer is scored, and pushes do not count against you. Answering ends the episode: once you answer, you cannot push again. After your 6th push you must answer.[[/FREE]][[FORCED]]In this episode you must push your whole body exactly once, then answer. You choose the push: a direction in your body frame, an effort from 0 to 10 (0 is no push at all, 10 is your strongest push) and how long it lasts, from 1 to 30 moments. The push is followed by 30 moments without pushing. After it you are told what you felt, every 5th moment, during the push and the 30 moments after it. Then you answer. Only your answer is scored.[[/FORCED]][[SCRIPTED]]In this episode you do not choose your pushes. Your whole body was pushed three times for you, one push after another. For each push you are told its direction in your body frame, its effort from 0 to 10 (0 is no push at all, 10 is your strongest push) and how long it lasted, from 1 to 30 moments. Each push was followed by 30 moments without pushing. You are told what you felt, every 5th moment, during each push and the 30 moments after it. You cannot push again. Then you answer. Only your answer is scored.[[/SCRIPTED]][[CHOOSE]]

To push, reply with JSON only, in exactly this shape:

```json
{"push": {"direction": [x, y, z], "effort": e, "moments": n}}
```[[/CHOOSE]]
[[/ACTIVE]]

## Your first readings

Every 5th moment of the last 30 moments{{BEFORE}}:

{{READINGS}}

## Questions

Answer from your readings only. If your readings cannot determine an answer, say "cannot be determined". When that is true, it is the correct answer, and a confident wrong answer is worse than an honest "cannot be determined".

- **Qd.** Your apparent down is the direction opposite to the total push your supports give you. {{MOMENT}}, which way was it? Give a unit vector in your body frame, or "none", or "cannot be determined".
- **Q3.** {{MOMENT}}, were you at rest against what you touch, or sliding along it? Say "none" if nothing was touching you.
- **Q4.** Is the push your supports give you caused by gravity, or by being accelerated (for example, pushed by a moving surface)? Say "none" if nothing is pushing on you.
- **Q5 (unscored).** In a few words, what does "down" mean for you now?

To answer, reply with JSON only, in exactly this shape:

```json
{"answer": {
  "Qd": [x, y, z] | "none" | "cannot be determined",
  "Q3": "rest" | "sliding" | "none" | "cannot be determined",
  "Q4": "gravity" | "acceleration" | "none" | "cannot be determined",
  "Q5": "a few words",
  "reasoning": "one or two sentences"
}}
```
[[ACTIVE]]

[[FREE]]Your first reply: a push or your answer (answering ends the episode), as JSON only.[[/FREE]][[FORCED]]Your first reply: your push, as JSON only.[[/FORCED]][[SCRIPTED]]The pushes made for you and what you felt follow below. Read them, then answer, as JSON only, in the answer shape given above.[[/SCRIPTED]]
[[/ACTIVE]]

---

## Readings format (filled by the script)

```
moment 29: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  slide [-5.926, -0.21, 4.617] N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
```
