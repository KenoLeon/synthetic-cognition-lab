# Report runner, mock test

Run 2026-12-03T16:22:16.310Z by `scripts/test_report_runner.mjs`. Throwaway seed 4242, mock adapter only; the held-out set is not read.

- PASS the throwaway set is not the held-out set (different directory)
- PASS refuses without --keno-go: REFUSED: --keno-go=YYYY-MM-DD (the date of Keno's recorded go) is required
- PASS refuses an invalid --keno-go date: REFUSED: --keno-go=YYYY-MM-DD (the date of Keno's recorded go) is required
- PASS refuses a --keno-go date in the future: REFUSED: --keno-go date 2099-01-01 is in the future
- PASS refuses when the fingerprints differ: REFUSED: fingerprints differ: refuse to run
- PASS refuses real calls on any set other than the real held-out set (no call made): REFUSED: real calls only on the real held-out set and the committed fingerprint file
- PASS refuses real calls when STATE.md has no line starting exactly "Report-run go (Keno): <date>" for that date: REFUSED: STATE.md has no line starting exactly "Report-run go (Keno): 2026-11-30"
- PASS mock report run completes on the throwaway set (45 items × no-action + active, 24 forced, 24 scripted): 279 calls, 138 episodes
- PASS default cap is 480, the run uses the four arms (no-action, active, forced, scripted), and the worst case (456 calls) fits under it: cap 480, arms noaction, active, forced, scripted
- PASS a daily-quota stop ends the invocation (exit 4) and a rerun resumes
- PASS after two quota stops and resumes, every episode matches the uninterrupted run (conversation, actions, answer): 138/138
- PASS resumes happened mid-episode, after logged pushes, and are logged with the number of actions replayed: tilt40slide_o0_P active (1 calls, 1 actions); tilt40slide_o0_P active (3 calls, 3 actions)
- PASS the report run scores end to end from its own items.json

Result: all checks pass.
