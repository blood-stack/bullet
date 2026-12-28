# Apocalypse visual checks, 2026-12-28

The reference game's front page opened in an isolated Chrome DevTools session, but the sniper view displayed a graphics card warning. Its WebGL context failed at BindToCurrentSequence. This blocked review of the reference in that session. Bullet's separate Playwright session had already drawn on the GTX 1070.

The lookup “Chrome headless WebGPU adapter unavailable NVIDIA Vulkan” found ext-sandboxed-webgl-renderer-readiness. The console established a WebGL issue. Use the existing Chrome gameplay harness configuration to verify the reference separately. No change to browser settings or the other game's code is required.

Resolved for visual inspection. A clean Chrome Playwright process with the same OpenGL backend as the Bullet harness displayed the title, play and magnified views after the reference finished loading. The screenshots showed mountain layers, ground shadows and a full-width reticle. The original browser session's driver initialization remains undiagnosed. No reference code or game assets were imported.

The first full Chrome check after adding ridge geometry reached impact in 1,283 ms against the 1,200 ms gate. Handoff took 1,950 ms. The test stopped before scope verification. Investigate the first graphics submission and requestAnimationFrame timing before rerunning. Keep the same time gates.

Lookup “WebGL Chrome requestAnimationFrame shader compilation impact cold frame timing” found the sandboxed WebGL readiness record. The GTX 1070 drew the game successfully, so its workaround does not explain this frame pacing issue. No registered first-draw fix matched. Measure the callback gaps on cold Chrome launches and isolate GPU setup from playback.

The callback trace measured a first timestamp of 1,256 ms and callback entry at 2,479 ms, then normal frame intervals. The startup regression assigned six ticks to an interval of one tick. Clamp the clock to graphics readiness for the first callback and use the same origin for timing the opening. Keep cold navigation timing separate.

The clock test first returned six ticks instead of one. It passed with the initialization bound. Headless hardware Chrome now reached the opening hit at 544 ms, handing control over at 1,227 ms. Full-width scope, desktop, four graphic levels and all four touch configurations passed with WebGL error 0, including the 3,840 by 2,160 buffer.

The repository visibility refresh used a native GitHub flag unsupported by the local gh-axi wrapper. The wrapper rejected --json before any mutation. Earlier project metadata and the Vercel read still identify blood-home and its unconnected Git source. Check the wrapper's own view output before staging.

Lookup “gh-axi repo view unknown flag --json” had no applicable entry or stored fix. The wrapper's help supports a positional repository. Both plain view calls confirmed public visibility and main. Use the ordinary wrapper output for these reads.

The desktop measurement also revealed prolonged Low quality after a burst of GPU delays. In the first 60 seconds, 2,061 of 2,812 frames used Low. Every slow interval restarted a 6.5 second recovery window. A test with one missed refresh in 18 frames stayed at Low even after 3,200 frames. The clock and WebGL lookups above concern startup and rendering availability. Neither solves Auto recovery. Keep accumulated headroom with a penalty for slow frames. Verify graphics with measured gameplay as well as the frame sequence. The new test now returns to full detail and persistent 380 ms frames still reduce quality.

The first 60-second check after the recovery change kept all 2,850 frames at full 1920 × 1080, with 12 lethal shots and no browser focus changes. The new check reached 47.5 callbacks per second on the shared host. This verifies recovery behavior only. The three final samples and performance limits are in the [graphics plan](../../plans/apocalypse.md). The public files matched the updated application on bloodstack.dev.

On the first live run, Google Chrome passed desktop, modes and 360 × 800. The reload before the 390 × 844 check timed out after 30 seconds waiting for the load event. The remaining production phone checks and palette check were still pending. This follows a successful byte comparison and local checks at all four sizes. Check resource timing and isolate each phone context before repeating.

Lookup “Playwright page.reload Timeout 30000ms navigation waiting for load Chrome” returned issuance redirects, tab visibility and unrelated click or host workarounds. None explains a normal same-path reload on the foreground page. The registered pinentry remedy is unrelated. Time the production requests and repeat the exact navigation pattern with network event logging.

Seven direct production reads, including the HTML and all art, returned HTTP 200 in 122–182 ms. A second Chrome session traced four actual reloads with the same sequence of phone sizes. Each reached gameplay in 1.42–1.62 seconds over HTTP/2 and reported no failed resources. The original delay could not be reproduced in isolation. Run the multi-finger tests in fresh contexts so a prior input gesture, audio session, pointer state or graphics context cannot carry over. Keep the separate reload checks and the original timeouts.

Final public checks passed. Scope, aim, movement and firing worked concurrently at 360 × 800, 390 × 844, 430 × 932 and 844 × 390. The desktop interaction, preference reload, 4K buffer, invalid storage and three palette samples passed. The isolated reload delay has no confirmed root cause. Keep the context isolation and report request failures on subsequent runs.
