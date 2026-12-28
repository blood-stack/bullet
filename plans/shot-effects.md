# Per-shot rifle and impact effects

Show the round clearing the muzzle and a tumbling case on every player shot. Keep the opening, skippable 72-tick kill replay, aim, 44-tick cycle and five-kill victory. Misses stay in play. A deflection is visual only and requires a surface. Sky misses never spark.

## Scope and progress

- [x] Read the shot, replay, scene and controls paths. The initial tree was clean at `a464cab`. Local-only delivery was requested. See the [shared checkout incident](../docs/postmortem/2026-12-28-shot-surfaces.md#shared-checkout-changed-during-verification).
- [x] Reproduce missing launch and contact frames in the packed scene. Check scoped and unscoped shots, interpolation, skip and reset.
- [x] Use the existing rifle, brass and projectile meshes. Compose a short launch within the existing shot, then track the lethal flight or return to aim. Keep effects on the simulation clock.
- [x] Record first solid contact and reflect a bounded burst. Keep hit accounting and lethal audio separate.
- [x] Rebuild Wasm, run regression checks, inspect Chrome frames and update the smoke checks.
- [x] Refine bullet travel with Astra high. Compare the moving projectile and wake at desktop and phone sizes.
- [ ] Verify the final build, Chrome flows and frame intervals with the new chase.

The launch spans 0–200 ms, then the scope returns on a miss. Group 33 uses one instanced draw for six muzzle sparks or eight impact streaks on Low. Phase 0 impact lasts 260 ms after first contact. The projectile and weapon share world coordinates during launch. Keep the 34-group Wasm and JS renderer together.

## Flight refinement

At 0.38 seconds the camera swept past the round. The new head and torso regression failed with a signed separation of −0.3897039 m. Orbiting the moving tip until contact kept the projectile ahead of the camera in all 20 chase samples per shot. The lethal impact time remains 0.52 seconds.

The renderer test first failed because `projectWake` was missing. Projection now uses the transformed base and tip of group 24 and clips the wake to the muzzle. The existing composite draws the tapered core, twisting thread and bow wave. Low skips the refraction sample. The copper shader filters fine grooves as the projectile recedes. The camera captures at ticks 21 and 26 cover both sides of the previous failure.

Blood 0.0.25 passed check, lint and 20/20 release tests. The Wasm build and 18/18 Node tests passed. The 30,000-tick digest was `711762760` on both targets. The gzip total was 991,098 of 1,000,000 bytes. All 15 files matched on loopback and Tailscale. The 104,420-byte Wasm had SHA-256 `f26c07e0c1a33abb109f99163a6a55b84b98e5187227d3c27070bd5ed3ff7fee`. See `output/playwright/flight-suite.log`.

## Verification and review

RED against the original module, `node --test --test-name-pattern='live rounds|solid misses' tests/scene.mjs` exited 1. Both new tests failed at the expected assertions, "rifle at launch" and "short visible ricochet".

Two more focused RED runs found an unwanted victim sound on stone and a subpixel streak at range. After rebuilding with the workspace compiler, `node --test --test-name-pattern='live rounds|solid misses|silent until' tests/scene.mjs tests/boot.mjs` passed all three checks. Chrome showed excessive red spill at ignition and the side view exposed the ends of the first-person gloves. The final pass tightened the light radius, extended the sleeves and lowered the casing arc.

Watch for a second casing after skip, a stale surface after a miss, effects under the sight mask, or clipping on narrow screens. Preserve the packed view and static asset pack. Roll back the scoped source, checks and docs together, then rebuild web/bullet.wasm.

## Browser verification

- [x] Shape the group 30 brass case in `bulletcore/models.blood` for the close-up. The neck, mouth and rim test failed against the cylinder, then passed with 1,056 triangles and one draw.
- [x] Check the lead streak follows the actual reflected direction. The original fan failed that assertion. The final test checks the direction and length on four surfaces.
- [x] Check `scripts/chrome.cjs` against the shot serial, unlimited rounds and actual touch targets. Capture the launch on a lethal shot and a miss, then compare the contact and clear frames on Low. Keep existing captures intact while checking the local preview on port 3010.

The first pass cropped the brass near tick 8 at pitch −0.13. The lower arc keeps the mouth and rim visible. Checked the lighter muzzle flash, sleeves, casing and projectile at ticks 6 and 8, the scoped ground sparks at tick 22 and the unscoped masonry rebound at tick 21. The flash and existing chase use the same scene pass. The opening has its own bolt ejection.

## First pass evidence

- With Blood 0.0.25, `blood check`, `blood lint`, `blood test --release`, `pnpm build` and `pnpm test` exited 0. All 19 Blood and 17 Node tests passed. Native and Wasm matched digest `-1955543283` over 30,000 ticks. Gzip measured 989,865 of 1,000,000 bytes. The compiler used its temporary cache and reported two large-copy advisories for Game and View.
- `node scripts/chrome.cjs http://127.0.0.1:3010/ --headless`, `node scripts/victory.cjs http://127.0.0.1:3010/` and `node tests/palette.cjs http://127.0.0.1:3010/` passed. Chrome covered desktop, 4K, 360×800, 390×844, 430×932, 844×390, five kills, pointer release, mock victory and both restart paths.
- All 15 files returned HTTP 200 and matched local bytes over loopback and Tailscale. Wasm was 104,395 bytes, MIME `application/wasm`, SHA-256 `85035efa6f41fc2ddd259effdac9510cc68b8216557097857ac01324a6a803e0`.
- Eight ground shots on Low in headless Chrome at 390×844, DPR 3, buffer 484×1047, produced 542 samples and zero WebGL or page errors. Median and p95 callback intervals were 16.7 and 16.8 ms in launch, contact and play. The GTX 1070 measurement does not establish phone GPU performance. The raw data and test log are under ignored `output/playwright/`.
- A second Chrome check over Tailscale counted 13 instanced draws at launch, 18 at ground contact and 17 after clearance. The eight-triangle spark mesh drew once per active frame and stayed absent on a sky miss and after clearance. All samples returned WebGL error code 0.
- The local `output/playwright/shot-preview.mp4` shows a ground shot and a lethal shot. It contains 189 canvas frames at 60 fps, without HUD or audio.
