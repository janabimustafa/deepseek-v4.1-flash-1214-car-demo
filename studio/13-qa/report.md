# Agent 13 — QA & Interaction Report

Date: 2026-12-14
Commands:
- `node tests/flow.mjs` — exited 0 (report only; checks failed)
- `node tests/touch.mjs` — exited 0, all passed

## SUMMARY
- flow: `SUMMARY 28/30 passed`
- touch: `SUMMARY 9/9 passed`

## FAIL lines (verbatim)
- `FAIL door opens in showroom`
- `FAIL throttle accelerates — {"speed":11.7,"z":-0.49,"x":0}`

## Top 3 remaining interaction risks
1. Showroom door toggle is broken or its state is not applied; blocks door-related interaction checks.
2. Keyboard throttle moves the car only ~0.5 unit; acceleration may depend on frame rate under software WebGL.
3. Touch passes while keyboard flow fails; input paths may diverge (keyboard vs. pointer handling).

