# Adaptive 60 FPS quality

Make Auto choose the highest graphics level that still holds a stable 60 FPS, poll FPS once a second, and raise quality again when the GPU has headroom. Also stop submitting more GPU frames than the 60 Hz simulation needs on faster displays.

## Scope

- `web/runtime.js`: replace the frame-time accumulator with one-second FPS windows, missed-refresh share, a cautious upgrade probe, and a 60 Hz submission pacer.
- `web/main.js`: drive the pacer from delivered callback timestamps, keep the simulation clock separate, and reset frame pacing on pause, reset and visibility changes.
- `tests/runtime.mjs`: define the new Auto behaviour and pacing contract.
- `README.md`, this plan, and the incident report in `docs/postmortem/`.

## Assumptions

- 60 FPS is the target on every display. A 60 Hz callback arriving within 16.7 ms is on time; anything over 17.2 ms missed a refresh.
- A single stall up to 100 ms is clamped so a tab switch or GPU warmup cannot drop the level.
- Manual presets win while selected. Switching back to Auto restarts from Epic and re-measures.
- Level changes reallocate the scene texture once per change; probes are therefore cautious, with doubling backoff up to 60 s.

## Checklist

- [x] Add failing Auto tests: one-second windows, hold the highest level that holds 60, fall to Low when every level misses, recover with occasional missed refreshes.
- [x] Add the frame-pacing test across 60, 75, 90, 120, 144 and 240 Hz.
- [x] Implement the controller and pacer in `web/runtime.js`.
- [x] Wire the pacer and HUD frame gap into `web/main.js`.
- [x] Run `node --test tests/runtime.mjs`.
- [x] Run the full `pnpm test`.
- [ ] Re-measure in visible Chrome on the GTX 1070 display before claiming a sustained display rate.

## Verification

`node --test tests/runtime.mjs` passed 9/9. The simulated GPU that costs 21, 17.8, 14.5 ms at levels 0, 1, 2 settles on level 2 and holds it for at least 85% of the sampled 60 seconds. A 380 ms frame every callback falls to Low within 64 frames. The pacer draws 599-600 frames in 10 seconds at every refresh rate from 60 to 240 Hz.

Headless Chrome on the GTX 1070 measured 38.55, 40.05 and 42.65 callbacks/s with the new controller and 12 kills per 60-second sample. The stall share (frames over 17.3 ms) was about 10% at Epic, High and Medium alike, and lowering resolution to 1109 × 624 did not reduce it. CPU submission stayed at 0.2 ms median, 4.4 ms p95. That points to browser or compositor stalls in this shared headless host, not GPU load, so the measured callback rate cannot establish the user's on-screen frame rate.

## Remaining risk

Buffer reallocation on a level change is visible as a single long frame. Cooldowns limit how often it happens but cannot remove it. Frame pacing at 60 Hz on a 144 Hz panel lowers the maximum displayed rate; the simulation still advances at 60 Hz and interpolation keeps motion smooth.
