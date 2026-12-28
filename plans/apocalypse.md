# Bullet desktop and apocalypse pass

Replace the industrial skyline with a scorched valley, collapsed buildings, an abandoned abbey, burnt vehicles and mutated walkers. Improve desktop clarity while preserving the original dark red direction, touch controls and cinematic shots. The user's new request for open models supersedes the procedural-only restriction in the first [plan](bullet.md).

## Decisions and scope

Bullet starts clean at b05dabc, without an upstream. Bloodstack starts at c4eb3a9 with nine unrelated untracked assets and documents. Preserve all nine. Ship the updated game at the existing /bullet route. Use CC0 assets with published sources. Simplify offline, check in the compact release data, decode meshes once in Blood and draw instanced WebGL batches. Keep third-party downloads, conversion tools and source GLBs outside gameplay. Avoid delivery of the original multi-megabyte models. Retain the existing 1 MB gzip check. Keep the shared physics and eight-enemy loop.

| Work | Files | Done check |
|---|---|---|
| Source mapping and desktop review | Read-only ABI, rendering, tests and release paths | Identify required interfaces and current resolution, framing and detail limits |
| Mesh preparation and gameplay | scripts, web assets, bulletcore, bulletnative, tests | Imported groups are bounded, animated, textured and visible with the same collision and replay behavior |
| Rendering and interaction | web, scripts/chrome.cjs, tests | All four presets stay fixed, Auto responds to timing, controls work with touch and pointer lock |
| Delivery | README, docs, plans, publish script, Bloodstack route and checks | Compare committed release to public paths and play a live shot |

## Checklist

- [x] Compare existing PC and phone captures. Confirm 2.35 MP cap, distant actor detail on spawn, clipped eclipse and the repeated neon towers on desktop.
- [x] Locate licensed sniper, creature, building and terrain meshes. Check source geometry, terms and textures.
- [x] Run the defining failures, then implement the compressed pack, texture layers and Blood transforms.
- [x] Replace the district, update the shader lighting and compose landscape and portrait shots.
- [x] Add Auto, Low, Medium, High and Epic, storage validation and accessible HUD control.
- [x] Check native and Wasm replay, shots, release size, Chrome visuals, manual modes, performance and mobile inputs.
- [x] Document the release, validate the site, deliver and verify production.

## Checks and risks

Run blood check, blood lint, blood test --release, pnpm test, node tests/palette.cjs and the Chrome harness against the preview. Compare play, scope, intro, head impact, landscape and emulated phones. Inspect 4K resolution, multi-touch, keyboard and preset persistence. Run the site's node --test plans/prototype-checks/*.test.mjs, then node scripts/publish.mjs --verify. Record timings separately from cold load. Protect the centre of the firing lane, check body detail and silhouette against fog. Manual Epic can exceed a slow GPU's budget. Recover with Auto. Revert the game and site changes and restore the previous Ready Vercel deployment to roll back.

## Progress and review

The desktop review found a 2.35 MP hard ceiling and a 49 m high-detail cutoff while actors start at 85–191 m. The old camera cropped the top of the eclipse. Adapt the field of view to the desktop aspect ratio without changing the reticle or aim simulation.

The new examples failed as expected. The original quality function returned 4 on an Epic override, the pack was missing, the old skyline emitted window material 2, and the impact clump stayed fixed during recoil. The revised native check rejects neon tower materials. Both levels of each creature, the rifle, bolt, two buildings, car and two ground meshes now enter the same aligned Blood mesh buffers. A malformed pack is refused. Chrome rendered all views, and the preview returned HTTP 200 over Tailscale.

The user's subsequent [Cold Bore reference](https://coldbore.alexmichael.net/sniper/) changes the realism target. Its playable and magnified views were inspected in Chrome. Keep Bullet's first-person controls, red eclipse and original shot timeline. Add terrain depth, physically projected shadows on the ground, natural cloud detail, a muted range of stone and metal colours and a wider optic. Do not import assets or code from the reference.


## Release evidence

**feat: render Bullet's scorched valley with adaptive graphics** — The original low-detail skyline has been replaced with two types of animated infected, a scoped marksman rifle, an abbey, broken buildings, wrecks, rubble, layered mountain geometry and instanced vegetation. [Art sources](../docs/assets.md) document the CC0 licences and the offline conversion. Rebuilding from the 15 verified originals into an empty directory reproduced the four packed files byte for byte. The complete 13-file build measures 1,016,505 bytes before compression and 924,310 with per-file gzip.

- Blood check and lint passed with two copy-size advisories for Game and View. All 18 release tests passed. The compiler used its temporary cache fallback.
- pnpm test rebuilt the module and passed 14 tests. Native and WebAssembly replay matched digest 207022868 over 30,000 ticks. Blood still owns game state, trajectories, camera, instance transforms, geometry import, bounds and visibility. JavaScript loads the assets and submits draws to WebGL2.
- The original ridge obscured the eclipse. The failing clearance and cover test now passes. The plain firing lane still uses the two simulation cover positions. Higher-quality shadow projection assumes this floor is level. Foliage, stones and distant structures are scenery.
- Startup and recovery checks cover old first-callback timestamps and occasional or persistent slow frames. The [incident record](../docs/postmortem/2026-12-28-apocalypse-checks.md) includes the before and after. Chrome's framebuffer passed the crimson palette checks on opening, impact and play.
- Bloodstack main 3d79d40 passed all 23 site tests after rebase. The route test first failed for missing sky.webp. An isolated privacy scan passed for the staged paths. Every game byte matched the source build.
- The existing blood-home Vercel project still had no Git connection. The CLI dry run matched all 31 paths in the committed static directory and configuration. Vercel deployment dpl_BTnyQw9SAim1SJoYqJcsLWF98rkk reported Ready with main 3d79d40 and bloodstack.dev. The bare URL redirected once to /bullet/ and returned 200. All 13 production responses matched the local release, including the Wasm MIME check. The homepage matched the committed HTML and /brightwick/ returned 200. Roll back to the previous Ready deployment dpl_DEvfCkPuAJr2ZpKY4NSwpyVP55oL if necessary.

## Performance

The first timing run revealed that an occasional missed refresh could keep the desktop on Low after load subsided. Replaying 3,200 frame intervals with one missed refresh per 18 frames reproduced it. Auto now accumulates headroom with a penalty for delays. It reduces quality with sustained missed frames, including very slow updates. Manual levels bypass adaptation.

The final benchmark used three 60-second samples with Auto, a 1920 × 1080 viewport and offscreen Google Chrome 159 on a GTX 1070. Every sample included 12 lethal shots with zero blur or visibility events. Captures are ignored. The measured rate counts animation callbacks, so the test cannot establish on-screen presentation rate.

| Sample | Frames | Frames/s | Median ms | p95 ms | p99 ms | Longest ms | Native resolution frames |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 2,850 | 47.50 | 16.7 | 33.4 | 83.3 | 399.9 | 2,850 |
| 2 | 2,911 | 48.52 | 16.7 | 33.4 | 83.3 | 499.9 | 909 |
| 3 | 3,158 | 52.63 | 16.7 | 33.4 | 66.6 | 150.0 | 3,158 |

The combined rate was 49.55 callbacks/s. Auto held native resolution for 6,917 of 8,919 frames. No sample reached the 60 FPS goal. P95 simulation and draw submission were each 0.6 ms, excluding GPU completion. Frame delivery still stalls on this shared host. The earlier on-screen issues are documented in the original plan. Use the manual checks on a dedicated display and a physical phone before making a sustained frame-rate claim.

The later [adaptive 60 FPS quality](adaptive-quality.md) pass replaced the frame-time accumulator with one-second FPS windows, cautious upgrade probes and a 60 Hz submission pacer. Three more 60-second headless samples recorded 38.55, 40.05 and 42.65 callbacks/s. The stall share was about 10% at Epic, High and Medium, and lowering the buffer to 1109 × 624 did not reduce it. CPU submission stayed at 0.2 ms median. This host's stalls are not GPU-load-bound, so the new controller cannot remove them; the pacer only stops faster displays from submitting more than 60 frames.

## Production review

- The final live Chrome run measured 2.72 seconds from navigation to the first frame submission. From graphics readiness, impact took 541 ms and control returned in 1,208 ms. The full-width 8× sight, lethal close-up, reload, skip, movement and drag fallback passed.
- Switching presets on a 1920 × 1080 viewport produced widths of 1,109, 1,651, 1,920 and 2,400 without firing. Epic produced an error-free 3,840 × 2,160 buffer at 4K. Q returned to Auto, Medium persisted through reload, and an invalid stored mode fell back to Auto.
- The first phone sequence had one navigation timeout. Four traced reloads then passed, and all touch gestures passed in isolated Chrome sessions at 360 × 800, 390 × 844, 430 × 932 and 844 × 390. The root cause of the isolated timeout is unconfirmed. The live crimson palette check passed for all three frames.
- The test machine had no attached phone. The portrait and landscape evidence comes from browser emulation. Raw screenshots and timing samples remain under captures/. The art direction is stylized dark red, using the reference for terrain depth, sight framing and lighting.
- The verification record was registered in the shared incident ledger, applied to its live copy and checked with no unregistered aliases. The source repository has no configured upstream. Commit its plan, sources, compact assets and tests together. The verified static build is already published from Bloodstack.

## Desktop mouse controls

- [x] Test unlocked hover and right-click toggling in Chrome before changing controls.
- [x] Share the existing scope toggle and limit unlocked hover to the canvas. Check shooting, dragging and touch.

Bloodstack publishes this web directory. Revert both releases together if needed.

**feat: aim on hover and toggle the scope with right-click** — Chrome timed out waiting for zoom after a full click on the old build. The updated game passed the same check, second-click release, hover without firing, drag, lethal shot, graphics and four simulated touch sizes. All 14 tests and the 30,000-tick replay passed.
