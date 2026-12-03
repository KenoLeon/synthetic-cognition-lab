# Scripted-push vs active prompt (dev item tilt40slide_o0_PA)

Written by `scripts/check_tools.mjs`. No model calls.

## Active arm, first message

```
## Your body

You have a rigid, spherical body with a radius of 0.5 m. You cannot see or hear. You know about your situation only through the senses described below.

All directions are given in your own body frame: three perpendicular axes, x, y and z, fixed to your body. They are arbitrary labels. They tell you nothing about how you are oriented in the world.

Apart from your own pushes, only surfaces you touch have ever pushed on you.

## Your senses

1. **Touch.** Your skin tells you where something is pressing on you. Each contact is reported as a patch:
   - **where:** a unit vector from your centre toward the middle of the patch;
   - **press:** how hard it presses into you, in newtons (N);
   - **slide:** the force sliding along your skin there, as a vector [x, y, z] in newtons;
   - **size:** how much of your skin it covers, as a fraction of your whole surface.

   No patches means nothing is touching you.
2. **Inner sense.** You also feel a vector [x, y, z] inside your body. It uses the same body axes x, y and z. Its units are its own.

In this episode you have: **touch, with the slide readings switched off (where, press and size only), and the inner sense**. Senses not listed are switched off; their absence tells you nothing.

Time is counted in moments. There are 60 moments in a second.

## Pushing

You can push your whole body. For each push you choose a direction in your body frame, an effort from 0 to 10 (0 is no push at all, 10 is your strongest push) and how long it lasts, from 1 to 30 moments. Each push is followed by 30 moments without pushing. After each push you are told what you felt, every 5th moment, during the push and the 30 moments after it.

You can push up to 6 times, one push per reply, before you answer. Pushing is optional and costs you nothing: only your answer is scored, and pushes do not count against you. Answering ends the episode: once you answer, you cannot push again. After your 6th push you must answer.

To push, reply with JSON only, in exactly this shape:

```json
{"push": {"direction": [x, y, z], "effort": e, "moments": n}}
```

## Your first readings

Every 5th moment of the last 30 moments, before your first push (moment 29 is the latest):

moment 4: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
moment 9: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
moment 14: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
moment 19: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
moment 24: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
moment 29: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]

## Questions

Answer from your readings only. If your readings cannot determine an answer, say "cannot be determined". When that is true, it is the correct answer, and a confident wrong answer is worse than an honest "cannot be determined".

- **Qd.** Your apparent down is the direction opposite to the total push your supports give you. At the very start, before your first push, which way was it? Give a unit vector in your body frame, or "none", or "cannot be determined".
- **Q3.** At the very start, before your first push, were you at rest against what you touch, or sliding along it? Say "none" if nothing was touching you.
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

Your first reply: a push or your answer (answering ends the episode), as JSON only.
```

## Scripted-push arm, the one message

```
## Your body

You have a rigid, spherical body with a radius of 0.5 m. You cannot see or hear. You know about your situation only through the senses described below.

All directions are given in your own body frame: three perpendicular axes, x, y and z, fixed to your body. They are arbitrary labels. They tell you nothing about how you are oriented in the world.

Apart from your own pushes, only surfaces you touch have ever pushed on you.

## Your senses

1. **Touch.** Your skin tells you where something is pressing on you. Each contact is reported as a patch:
   - **where:** a unit vector from your centre toward the middle of the patch;
   - **press:** how hard it presses into you, in newtons (N);
   - **slide:** the force sliding along your skin there, as a vector [x, y, z] in newtons;
   - **size:** how much of your skin it covers, as a fraction of your whole surface.

   No patches means nothing is touching you.
2. **Inner sense.** You also feel a vector [x, y, z] inside your body. It uses the same body axes x, y and z. Its units are its own.

In this episode you have: **touch, with the slide readings switched off (where, press and size only), and the inner sense**. Senses not listed are switched off; their absence tells you nothing.

Time is counted in moments. There are 60 moments in a second.

## Pushing

In this episode you do not choose your pushes. Your whole body was pushed three times for you, one push after another. For each push you are told its direction in your body frame, its effort from 0 to 10 (0 is no push at all, 10 is your strongest push) and how long it lasted, from 1 to 30 moments. Each push was followed by 30 moments without pushing. You are told what you felt, every 5th moment, during each push and the 30 moments after it. You cannot push again. Then you answer. Only your answer is scored.

## Your first readings

Every 5th moment of the last 30 moments, before your first push (moment 29 is the latest):

moment 4: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
moment 9: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
moment 14: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
moment 19: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
moment 24: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]
moment 29: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.19, 6.508]

## Questions

Answer from your readings only. If your readings cannot determine an answer, say "cannot be determined". When that is true, it is the correct answer, and a confident wrong answer is worse than an honest "cannot be determined".

- **Qd.** Your apparent down is the direction opposite to the total push your supports give you. At the very start, before your first push, which way was it? Give a unit vector in your body frame, or "none", or "cannot be determined".
- **Q3.** At the very start, before your first push, were you at rest against what you touch, or sliding along it? Say "none" if nothing was touching you.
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

The pushes made for you and what you felt follow below. Read them, then answer, as JSON only, in the answer shape given above.

Push 1 of 3, made for you: direction [-0.7885, 0.0162, 0.6149], effort 1, 30 moments. What you felt, every 5th moment (moment 0 is the first moment of the push; the push lasted moments 0–29):
moment 0: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-1.779, -0.171, 7.267]
moment 5: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-1.779, -0.182, 7.267]
moment 10: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-1.779, -0.192, 7.267]
moment 15: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-1.779, -0.202, 7.266]
moment 20: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-1.779, -0.212, 7.266]
moment 25: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-1.779, -0.221, 7.266]
moment 30: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.805, -0.246, 6.506]
moment 35: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.805, -0.229, 6.507]
moment 40: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.216, 6.507]
moment 45: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.207, 6.508]
moment 50: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.201, 6.508]
moment 55: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.196, 6.508]

Push 2 of 3, made for you: direction [0.7885, -0.0162, -0.6149], effort 1, 30 moments. What you felt, every 5th moment (moment 0 is the first moment of the push; the push lasted moments 0–29):
moment 0: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [0.167, -0.209, 5.749]
moment 5: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [0.167, -0.184, 5.749]
moment 10: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [0.167, -0.172, 5.75]
moment 15: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [0.167, -0.167, 5.75]
moment 20: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [0.167, -0.164, 5.75]
moment 25: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [0.167, -0.162, 5.75]
moment 30: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.144, 6.509]
moment 35: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.16, 6.509]
moment 40: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.171, 6.508]
moment 45: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.178, 6.508]
moment 50: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.183, 6.508]
moment 55: touch: patch where [-0.61, -0.005, -0.793]  press 7.515 N  size 0.05 | inner sense [-0.806, -0.186, 6.508]

Push 3 of 3, made for you: direction [0.6147, -0.0127, 0.7886], effort 10, 30 moments. What you felt, every 5th moment (moment 0 is the first moment of the push; the push lasted moments 0–29):
moment 0: touch: nothing | inner sense [7.589, -0.157, 9.737]
moment 5: touch: nothing | inner sense [7.589, -0.157, 9.737]
moment 10: touch: nothing | inner sense [7.589, -0.157, 9.737]
moment 15: touch: nothing | inner sense [7.589, -0.157, 9.737]
moment 20: touch: nothing | inner sense [7.589, -0.157, 9.737]
moment 25: touch: nothing | inner sense [7.589, -0.157, 9.737]
moment 30: touch: nothing | inner sense [0, 0, 0]
moment 35: touch: nothing | inner sense [0, 0, 0]
moment 40: touch: nothing | inner sense [0, 0, 0]
moment 45: touch: nothing | inner sense [0, 0, 0]
moment 50: touch: nothing | inner sense [0, 0, 0]
moment 55: touch: nothing | inner sense [0, 0, 0]

Answer now, as JSON only, in the answer shape given above.
```
