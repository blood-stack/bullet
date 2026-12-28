# Auto quality stutter and 60 FPS target

Reported 2026-12-28 by the user: "make auto quality choose what's running at stable 60", then "poll every second fps to refresh if threshold met to increase quality if resources avail", and "reoptimize so it puts load on gpu. im lagging on med even tho i have a 1070".

## Symptom and impact

Auto kept a fixed quality level after load subsided or thrashed when a level sat near the 60 Hz budget. On the test GTX 1070 the game delivered 47.5-52.6 animation callbacks per second at 1920 x 1080, and the user reported visible lag even on Medium. Lowering resolution and removing effects did not restore 60 in the measured samples.

## Evidence

- Auto used a frame-time accumulator with a 6.5 s recovery window. One missed refresh in 18 frames reset recovery, which the earlier test reproduced.
- Three headless Chrome 159 samples on the GTX 1070 before the change: 47.50, 48.52 and 52.63 callbacks/s, 49.55 combined. P95 simulation and draw submission were each 0.6 ms.
- Three samples with the one-second-window controller: 38.55, 40.05 and 42.65 callbacks/s. The share of frames over 17.3 ms was 10.5% at Epic (1920 x 1080), 9.8% at High, 10.4% at Medium (1651 x 929) and 12.2% while the controller settled lower. Rendering at 1109 x 624 did not reduce the stall share.
- CPU submission measured 0.2 ms median and 4.4 ms p95. A blank WebGL clear page previously also capped near 56 callbacks/s on this host.
- The on-screen probe session ran at one callback per second because the test window was occluded, so on-screen pacing could not be measured here.

## Lookup

Query: `WebGL lag GTX 1070 CPU GPU frame time`, then `60 fps quality`.

The tracked helper failed before returning knowledge:

```
Duplicate report hash: 2bdbeb1d8543a3e7d53df65156c519f4e0f3a6390a589df750cef39e95952c15
Finding bond-linux-pointer-ctrl-bit: invalid or missing reference references/blood-ui-input.md#bond-linux-pointer-ctrl-bit
```

The installed fallback returned the same duplicate-hash error. Direct search of the tracked references and the repository reports found no applicable remedy. The closest evidence is `2026-12-28-integration.md`: an empty control page averaged 56.2 callbacks/s with a WebGL clear and 56.6 with the full game, and CPU submission p95 stayed below 0.5 ms. Applicability: the current stall share is also independent of GPU resolution, so it matches the host-scheduling class; no prior fix addresses it. Ledger update is outstanding because the helper rejects the current ledger integrity errors.

## Cause

Two separate problems.

1. Verified fix: the old Auto recovery restarted after every slow interval and used one threshold band, so a level near budget could flap or stay reduced. Frame-time accumulation also mixed a single stall into the average.
2. Unresolved: the measured host misses about 10% of 60 Hz refreshes at every quality level while CPU and GPU work stay low. This is not GPU load; it behaves like browser or compositor scheduling. It cannot be fixed by lowering quality.

## Remedy

`web/runtime.js` now samples one-second windows of delivered frames. It steps down when FPS is below 55 or more than 10% of frames miss one refresh, and two levels when FPS is below 30. It steps up after a clean stretch, doubles the wait after each failed probe up to 60 seconds, and restarts from Epic when the user switches back from a manual preset. A 100 ms clamp keeps one tab switch or GPU warmup from dropping the level.

`web/runtime.js` also adds a pacer that submits at most one frame per 16.7 ms step. At 144 Hz the GPU receives 60 frames per second instead of 144, removing duplicate GPU work that the 60 Hz simulation does not need.

## Verification

- `node --test tests/runtime.mjs`: 9/9 pass, including a simulated GPU that settles at level 2 for at least 85% of 60 s, a 380 ms-per-frame fall to Low, recovery with one missed refresh in 18, and 599-600 submitted frames in 10 s at every refresh rate from 60 to 240 Hz.
- Full `pnpm test` result is recorded in the plan.
- The change is activated by reloading `web/`; it is not published to bloodstack.dev by this task.

## Remaining limits

- The 10% host stall is unresolved and may degrade on-screen pacing on the user's machine too. Confirm on their visible display before claiming 60 FPS there.
- A level change reallocates the scene texture and costs one long frame. Backoff limits frequency but does not remove it.
- Frame pacing at 60 Hz on a 144 Hz panel lowers the maximum rendered rate; the simulation stays at 60 Hz with interpolation.
