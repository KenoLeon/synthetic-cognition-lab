# Active Sensing: released report set

The private held-out set used once for the Active Sensing report run (2026-12-03, gemini-3.5-flash-lite, free tier of the Gemini API), released with the report on 2026-12-04. The set is **retired**: it is not used for tuning or for another report run; the next report set gets a new seed.

- `heldout/items.json`, `heldout/seed.json`: the 45 items (scene, sense setting, body orientation, first readings, scorer-side truth) and the seed they came from. Their fingerprints were committed before the run (`../../heldout-fingerprint.json`).
- `report-run/episodes/`: the 138 per-episode logs (messages exactly as sent, replies, pushes, timing; the provider's opaque thought signatures are kept here and stripped only from the workbench's copy).
- `report-run/`: the run log (`run.jsonl`), item list, scores with the evidence check and with the frozen check (`scores*.json`, `.md`), matched random pushes, hypotheses and extra analyses.

`MANIFEST.txt` lists every file with its sha256 and size; `node scripts/verify_release.mjs` (from `embodiment/active-sensing/`) checks them. Line endings are kept byte-exact (`.gitattributes`). How to re-score: the technical supplement, section S10.
