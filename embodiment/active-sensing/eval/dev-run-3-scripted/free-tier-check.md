# Free-tier check before the scripted-arm dev check (2026-12-03 UTC; 2026-12-02 local)

- **Key's tier.** The key in the repo root `.env.local` was confirmed by Keno on 2026-12-01 as free tier, with no billing on its project. The API offers no call that shows a project's billing, so this session can't verify that independently. Key fingerprint (first 8 hex digits of its SHA-256): `6b9eb00b`, the same as dev run 2, recorded in the probe file and in `run.jsonl`.
- **Probe call** (`scripts/gemini_probe.mjs`, 2026-12-03 04:05:35 UTC, file `../probe/probe-2026-12-03.json`): HTTP 200, `modelVersion` gemini-3.5-flash-lite, `serviceTier: "standard"` (a processing tier, not billing). The response mentions no billing or paid tier.
- **Tier terms** (logged on every call): Gemini API free (unpaid) tier. Its terms let Google use inputs and outputs to improve its products, and human review is possible. Dev items only; no held-out item is sent (`scripts/run.mjs` refuses any other set).
