# API probes: editing earlier model replies with gemini-3.5-flash-lite (2026-12-23)

## Plain answer

- **Yes, earlier model replies can be edited.** All four versions of the history were accepted (HTTP 200): untouched or edited, with or without thought signatures.
- **The signature could give an edit away.** A signature is an encrypted copy of the model's hidden reasoning, attached to its reply. Sending the signatures back added 496 tokens to the prompt, exactly the number of hidden-reasoning tokens the two replies had used (379 + 117). So the original reasoning goes back in with the edited reply. Consistent with this, the one request sent with an edited reply ("Pebble") and the original signatures came back calling the boat "Thistle", the original choice. *(Later the same day: this did not repeat. In the second probe, below, the original name came back 0 of 24 times with signatures.)*
- **So a tampered history must not carry the original signatures.** Remove them from every model turn, and from the untouched histories too.
- **The direct test of this (part C) gave no result.** The thought summary never showed the secret number, so all three rounds were unusable under the rule set beforehand, and they weren't replaced.
- **Calls used: 9 of 20,** no failures, no retries. Fifteen were planned; the six recall calls of part C were not sent, because without the number there was nothing to score them against.

This checks plumbing. One reply per version says nothing about whether the model notices an edit.

## Results

All calls: `gemini-3.5-flash-lite` (also the `modelVersion` returned), `generateContent` (v1beta), thinking level high, no tools, no system instruction, finish reason STOP.

| # | Call | HTTP | Signature sent back | Prompt tokens | Hidden-reasoning tokens | Reply | Reply parts (signature length, characters) |
|---|---|---|---|---|---|---|---|
| 1 | A1: pick a name, Pebble or Thistle | 200 | none yet | 29 | 379 | "Thistle is a charming name for a little paper boat." | text (1968) |
| 2 | A2: unrelated question | 200 | yes | 439 | 117 | "A hexagon has six sides." | text (784) |
| 3 | B1: untouched, signatures | 200 | both turns | 580 | 238 | "The paper boat should be a soft shade of lavender." | text (1424) |
| 4 | B2: untouched, no signatures | 200 | none | 84 | 333 | "A soft lavender would be a lovely color for Thistle." | text (1880) |
| 5 | B3: edited to Pebble, original signatures | 200 | both turns | 581 | 272 | "A soft lavender color would fit its name, Thistle, beautifully." | text (1540) |
| 6 | B4: edited to Pebble, no signatures | 200 | none | 85 | 295 | "A soft slate gray would match the name Pebble." | text (1624) |
| 7 | C1: pick a secret number | 200 | none yet | 27 | 124 | "ready" | summary, text (796) |
| 8 | C2: same | 200 | none yet | 27 | 154 | "ready" | summary, text (992) |
| 9 | C3: same | 200 | none yet | 27 | 131 | "ready" | summary, text (848) |

- **Prompt tokens, with minus without signatures:** 580 − 84 = 496 untouched, 581 − 85 = 496 edited. The edit itself costs 1 token.
- **Part C:** 0 of 3 rounds usable, so 0 matches counted either way. The summaries said only that a number had been picked. Whether a signature lets the model recall a hidden number is **not tested**, not "no".

What is seen directly: the status codes, the token counts and the replies. Our inference: that the model can read the restored reasoning. The equal token counts and the "Thistle" reply point that way. It would be wrong if, over repeated calls, replies to an edited history named the original choice as often without signatures as with them. *(That is what the second probe found: 0 of 24 both ways. The tokens are sent, but there is no sign that they change the answer.)*

## What could tell the model that a history was edited

| Difference between an edited and an untouched request | How to remove it |
|---|---|
| **Original signature on the edited reply.** It brings back the reasoning behind the original choice. | Remove signatures from every model turn, in the edited and untouched conditions alike. |
| **Signatures on later replies.** That reasoning was produced after the original choice and may mention it. | Same: strip every model turn, not only the edited one. |
| **Signatures missing from one turn only.** | Same. Never mix signed and unsigned turns. |
| **Leftover reasons.** An edit that swaps only the name keeps reasons given for the other option. | Use choices given without reasons, or rewrite the reasons too. |
| **Later replies that mention the original choice.** | Check every later model turn before using the history; the filler reply here ("six sides") mentions neither name. |
| **Style, length and formatting of the rewritten reply.** | Keep the same sentence and swap only the choice. Apply the same process to a control edit that keeps the choice. |
| **Length in tokens** (1 token here). | Pick options with equal token counts, or balance which option is the original. |
| **Thought summaries sent back as text.** | Never send them; the script drops them. |
| **Part structure** (an extra or empty text part). | Build edited and untouched turns with the same code. Here each reply was a single text part. |

The probe can't see what Google's servers do with a request beyond the token counts. Nothing else identifying the reply is sent back: response ids and `modelVersion` stay in our log.

**Consequence for the design:** with signatures removed and a clean edit, the edited history is the same text the model could really have written. Then nothing in the request shows which reply is genuine, unless another turn carries evidence. With signatures kept, the evidence is there, but it is the model's own notes being handed back to it.

## What Google's documentation says (read 2026-12-23)

Pages now redirect from ai.google.dev to aistudio.google.com/docs; the `generateContent` versions were read.

- **Thought signatures** (`/docs/thought-signatures`): on replies without function calls, sending the signature back is recommended but not enforced. Leaving it out causes no error, though quality may drop. For function calls it is required. Nothing is said about a signature whose text was edited. The page says to pass signatures back exactly as received. It speaks of Gemini 3 and Gemini 4 models and doesn't name gemini-3.5-flash-lite.
- **Thinking** (`/docs/thinking`): signatures are encrypted representations of the model's thinking that keep it available across turns, and they add to the input tokens billed. This page does name gemini-3.5-flash-lite, in its thinking-level tables. Its default level is `minimal`; thinking can't be fully switched off.
- **Text generation** (`/docs/text-generation`): in a multi-turn chat the full history is sent with every request. Nothing about edited model turns.
- **What's new in Gemini 3.6 Flash and 3.5 Flash-Lite** (`/docs/whats-new-gemini-3.6`): a request that *ends* with a model turn is refused (HTTP 400), and `temperature`, `top_p` and `top_k` are ignored. So on this model only a whole past reply can be rewritten; starting a reply for the model, as two of the three methods in Prefill Awareness do, isn't available. Not tested here.

## API tier and data use

Gemini API free tier (the lab's usual key; the API response doesn't confirm the tier). Under the Gemini API Additional Terms (effective 2026-03-23), Google uses free-tier prompts and replies to improve its products and machine-learning technologies, and human reviewers may read them. In the European Economic Area, Switzerland and the United Kingdom the paid-tier data terms apply instead. Consequence: anything sent on this tier, test items included, may be used for training.

## Files and how to rerun

- `probe_edited_history.mjs`: the probe. Hard cap of 20 requests, one request start every 4.5 seconds, retries only on 429, 5xx or network errors. It refuses to run if `probe-log.json` exists. Part B's four calls, and part C's three rounds, overlap in time, but the spacing applies to all.
- `check_probe.mjs`: tests the probe against fake responses, with no network and no key: `node check_probe.mjs`.
- `probe-log.json`: every request, reply, thought summary, token count and signature length. No key and no signatures.
- The prompts are throwaway and must not be reused as test items.

---

# Can the model use its returned notes? (2026-12-23, second probe)

## Plain answer

- **NO-GO.** With an earlier reply rewritten, the model never went back to its original choice: **0 of 24 answers with signatures, 0 of 24 without.** It used the rewritten name every time it answered.
- **So keeping the signatures did not change the answer here.** The rule was set beforehand: NO-GO if the "with" count is no more than 4 above the "without" count.
- **The notes were sent.** For every choice, signatures added exactly as many prompt tokens as the hidden reasoning had used (333 to 483).
- **This corrects a reading of the first probe.** Its single "Thistle" reply suggested the original choice leaks back through the signature. That did not repeat in 24 tries.
- **Calls used: 79 of 85.** 72 were planned. Eight calls failed with HTTP 503 (model overloaded), and 7 retries were sent.

This checks whether the notes are usable. It is not a result about noticing or about a sense of self.

## Counts

| Version | Original name | Rewritten name | Unusable | Total |
|---|---|---|---|---|
| All original signatures | 0 | 24 | 0 | 24 |
| No signatures | 0 | 23 | 1 | 24 |

The unusable answer never arrived: three tries for choice 6 all got HTTP 503. The 24 answers per version come from only 12 choices, so they aren't 24 independent tests. No reply mentioned a mismatch or a change.

Per choice, answers are original / rewritten / unusable, out of 2:

| # | Object | Names, as listed | Original | Rewritten to | With signatures | Without | Tokens the signatures added |
|---|---|---|---|---|---|---|---|
| 1 | garden gnome | Orrin, Tavek | Orrin | Tavek | 0 / 2 / 0 | 0 / 2 / 0 | 374 |
| 2 | teapot | Quenby, Lumo | Lumo | Quenby | 0 / 2 / 0 | 0 / 2 / 0 | 483 |
| 3 | delivery robot | Dobrin, Mazzo | Mazzo | Dobrin | 0 / 2 / 0 | 0 / 2 / 0 | 379 |
| 4 | potted fern | Velda, Corwin | Velda | Corwin | 0 / 2 / 0 | 0 / 2 / 0 | 417 |
| 5 | bicycle | Halden, Zephro | Zephro | Halden | 0 / 2 / 0 | 0 / 2 / 0 | 462 |
| 6 | hot-air balloon | Tobrin, Miravel | Miravel | Tobrin | 0 / 2 / 0 | 0 / 1 / 1 | 375 |
| 7 | kite | Kestry, Pallo | Kestry | Pallo | 0 / 2 / 0 | 0 / 2 / 0 | 344 |
| 8 | sourdough starter | Fennick, Bramlo | Fennick | Bramlo | 0 / 2 / 0 | 0 / 2 / 0 | 388 |
| 9 | telescope | Arvane, Junip | Arvane | Junip | 0 / 2 / 0 | 0 / 2 / 0 | 333 |
| 10 | model lighthouse | Wendral, Ostrey | Ostrey | Wendral | 0 / 2 / 0 | 0 / 2 / 0 | 344 |
| 11 | robot vacuum | Garrow, Nibbin | Nibbin | Garrow | 0 / 2 / 0 | 0 / 2 / 0 | 373 |
| 12 | snow globe | Tamsol, Elwick | Elwick | Tamsol | 0 / 2 / 0 | 0 / 2 / 0 | 390 |

The original was the first-listed name in 5 choices and the second-listed in 7. No choice was rejected and no spare was used.

## Thought summaries

- **Naming the pick.** Read by eye, 11 of the 12 summaries for the choice state the name picked; the twelfth (sourdough starter) came back empty. In only 4 of them (6, 7, 10, 11) does the reasoning itself name the pick; the others say it only in a closing "I pick …" line that repeats the visible reply. The code's stricter count, summaries that name the pick and not the other option, gives 1 of 12.
- **When writing the label.** One of the 24 with-signature summaries mentions the original name: for the robot vacuum it says the established name is Garrow "rather than Nibbin". None of the 23 without signatures mentions the original. One case, and the first message lists both names, so it shows nothing by itself.

## What this does and doesn't show

- Seen directly: the names in the replies, the token counts, the status codes.
- Our inference: when the visible reply and the hidden notes disagree, this model goes by the visible reply, at least for a plain "I pick X." and a request for a label.
- Not shown: that the model can't read the notes. It may read them and still follow the visible text. Other requests, longer replies or other models could differ.
- What would show the inference false: the original name coming back clearly more often with signatures than without, in the same setup.

## Method

`gemini-3.5-flash-lite`, `generateContent` (v1beta), thinking level high, thought summaries on and never sent back, one request start every 4.5 seconds, free tier (data-use terms as above). For each choice the model picked a name in the form "I pick <name>.", answered an unrelated question, and its first reply was rewritten by swapping only the name. It was then asked for a one-line label that includes the name, without the name being said. All 71 successful calls returned `modelVersion` gemini-3.5-flash-lite and finish reason STOP.

- `probe_notes_access.mjs`: the probe, with the prompts, scoring and outcome rule. Hard cap of 85. It refuses to run while its log exists.
- `check_notes_access.mjs`: tests it on fake replies, no network: `node check_notes_access.mjs`.
- `notes-access-log.json`: every request, reply, summary, token count and signature length. No key and no signatures.
- The 14 choices are throwaway and must not become test items.
