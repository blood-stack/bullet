# Bullet — Blood 3D Sniper Showcase

Build a playable cinematic shooter. Follow the contracts below, run the replay and browser gates, then publish the static game at https://bloodstack.dev/bullet.

The [apocalypse graphics revision](apocalypse.md) supersedes the original skyline, procedural-only art and fixed quality assumptions below. Keep the initial design and its verification history here.

## 1. Creative direction

Build an original, cinematic browser FPS that demonstrates what Blood can render. **The first three seconds matter more than the next thirty minutes.**

A visitor scrolling Twitter should open the link, immediately see something spectacular, instinctively take a shot, and want to share it.

| Time | Experience |
|---|---|
| 0–0.5s | Camera races alongside a spinning brass bullet through neon-lit rain. |
| 0.5–1.2s | Close-up demonic headshot. Blood spray, fragments, impact lighting and slow motion. |
| 1.2–2s | Camera snaps back behind a detailed rifle. The bolt cycles and ejects a casing. |
| 2–3s | Another demon walks into the crosshair. The player has control. |

Use the actual simulation and renderer for the opening. Any interaction skips it. No splash screen, menu, tutorial, login or instructional overlay.

### Art direction

- Rain-soaked industrial megacity at night. The updated art direction is a dark blood-red industrial arena. Use charcoal silhouettes, scarlet emergency lights, wet concrete, atmospheric depth and a furnace glow behind the distant skyscrapers. Keep the demons dark crimson, with hot eyes and dark horns.
- Original demonic zombies with exposed muscle, horns, luminous eyes, articulated jaws and distinct silhouettes.
- Detailed first-person bolt-action rifle with machined metal, scope reflections, mechanical movement and gloved hands.
- Concentrate geometry and lighting detail where the camera gets closest. The rifle, creatures and bullet impacts receive the highest priority.
- Every mesh and animation generated procedurally in Blood. No imported character models or copied game assets.

Target cinematic fidelity through composition, materials, lighting and animation. Photorealistic AAA parity remains an aspiration.

## 2. Gameplay and controls

One rooftop overlooking an industrial district. Eight creatures roam between 80 and 200 meters away.

- Move between rooftop firing positions.
- Fire a five-round bolt-action rifle with automatic cycling, unlimited reserve ammunition and automatic empty-magazine reload.
- Gunfire alerts nearby creatures. They slowly converge on the building and gather below the parapet.
- No player damage, timer, failure state or difficulty progression.
- Clear the group for a brief cinematic finish and immediate replay.

**Heavy headshot assistance.** Acquire the closest visible head within a generous aiming cone. Smoothly attract the reticle, predict movement and compensate for bullet drop. Never target through cover. Preserve deliberate body shots.

Every lethal shot triggers a skippable 1.2-second cinematic using the recorded projectile trajectory. Freeze gameplay during playback. Show distinct head and torso impacts.

### Desktop

| Input | Action |
|---|---|
| Mouse movement over the game | Look and aim without clicking |
| Right-click | Toggle the 8× scope |
| Left mouse | Fire |
| WASD | Move |
| R | Reload |
| Escape | Release mouse |

Use [Pointer Lock](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API) with drag fallback when unavailable.

### Mobile — portrait first

Full-screen gameplay with no rotation requirement.

```text
┌─────────────────────────┐
│  •••••              8   │
│                         │
│      NEON SKYLINE       │
│                         │
│          ◉              │
│       CREATURE          │
│                         │
│                         │
│                   ◎     │
│    ◯             ◉      │
│                   ↻     │
└─────────────────────────┘
```

- Bottom-left movement stick. Bottom-right scope, fire and reload buttons.
- Swipe **anywhere outside interactive controls** to aim, including over the scope and passive HUD.
- Start at 0.08° per CSS pixel, dropping to 0.01° while scoped.
- Independent finger tracking allows simultaneous movement, aiming and firing.
- Native-resolution reticle, safe-area spacing and minimum 48 CSS-pixel controls.
- Prevent browser scrolling during gameplay through [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events).

No explanatory text. Communicate interactions through recognizable icons, motion and immediate feedback.

## 3. Blood architecture and performance

Verified locally — Blood 0.0.25, wasm-ld-19, Node 22.15.0 and NVIDIA GTX 1070.

Follow Brightwick’s existing browser architecture.

| Layer | Responsibility |
|---|---|
| `bulletcore` | Procedural geometry, animation, ballistics, collision, AI, aim assistance and cinematic camera |
| `bulletnative` | Versioned WebAssembly exports and shared typed-array buffers |
| `bullet` | Native deterministic replay and benchmark entry |
| `web/` | WebGL2 rendering, shaders, input, sound and frame scheduling |

Pin Blood 0.0.25. Compile directly to `wasm32-unknown-unknown`. Use a fixed 60 Hz simulation, interpolated rendering and swept projectile collision.

Expose initialization, reset, input, simulation stepping and frame extraction through a versioned ABI. Generate static geometry once. Upload instance transforms and animation data each frame.

### Rendering priorities

1. Physically based materials, normal detail, emissive signs and convincing wet surfaces.
2. Animated creature anatomy, weapon mechanics and close-up impact effects.
3. Instanced buildings, distance-based mesh detail, frustum culling and pooled particles.
4. Selective bloom, fog, shadows, rain and reflections within the measured frame budget.

Use adaptive resolution and reduce optional effects before compromising aiming clarity or animation smoothness. Follow [WebGL performance guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices).

| Target | Acceptance |
|---|---|
| GTX 1070 | 1080p, 60 FPS |
| Modern phones | Adaptive resolution targeting 60 FPS |
| Frame budget | 16.67 ms |
| Initial compressed payload | Target ≤1 MB |
| First rendered impact | Within 1.2 seconds of playback |
| Player control | Within 2 seconds of playback |

Measure cold-load time separately. Prioritize loading the opening shot before distant scenery.

### Prior art

| Reference | Reuse |
|---|---|
| Brightwick `35448a7` | Blood mesh generation, Wasm integration and performance measurement |
| Bond `2da0408` | Worker cards and deterministic per-file gates |
| [Three.js](https://github.com/mrdoob/three.js) | MIT, instancing design |
| [TWGL](https://github.com/greggman/twgl.js) | MIT, batched WebGL draw patterns |
| [glMatrix](https://github.com/toji/gl-matrix) | MIT, camera transform references |

Use raw WebGL2 with Blood-generated data. Avoid additional engine dependencies.

## 4. Astra swarm and worker prompt

**Lead — `gpt-6.3-astra`, xhigh. Three workers — `gpt-6.3-astra`, medium.**

The lead establishes package manifests, ABI, shared types, fixtures, build scripts and acceptance checks before parallel implementation.

| Worker | Exclusive ownership | Done-check |
|---|---|---|
| `simulation` | Rifle, projectile physics, AI, aim assist, kill-camera timeline | Deterministic native and Wasm replay |
| `modelling` | Procedural city, creatures, rifle, hands, bullet and animation | Mesh integrity, poses, joint movement and geometry budgets |
| `renderer` | WebGL2 materials, lighting, particles, HUD and touch input | Renderer checks and Chrome interaction tests |

Each lane receives sequential cards owning at most four files, isolated worktrees, fixed contracts and one deterministic check per card. The lead owns integration, visual review and performance qualification.

### Planned artifacts

- `plans/bullet.md` — complete specification, prior art, card contracts, launch commands, acceptance criteria and evidence.
- `prompts/bullet.md` — reusable compiled worker prompt.

The lead owns this record and updates it at integration. Each worker records its evidence in its report.


## 5. Target

- Expert gap — make the first hit an actual replay and measure it separately from cold load.
- Raw inputs — the approved opening timeline, indexed mesh data, an input stream and Chrome frame timestamps.
- Method — fixed steps, interpolated samples, swept hits, instancing and visual inspection at fixed replay times.
- Outside judge — compare native and browser execution and check the live build in Chrome.

User additions apply throughout. Serve the full playable game at bloodstack.dev/bullet. For every lethal shot, make an original fighting-game finisher with an emphatic zoom into the wound, suspended debris and extreme slow motion. Keep the fast return and skip gesture. No third-party characters, animations, assets or music.

## 6. Success Criteria

- [x] Empty starting folder, no existing files, Git metadata or upstream. Initialize main and save this specification and the prompt together.
- [x] Pin the toolchain, bootstrap with serve-web --init, commit the shared boundary, fixtures and RED checks before starting workers.
- [x] Run worker checks in isolated worktrees. Integrate core simulation, scene geometry and WebGL, review each diff and test again.
- [x] Compare native and Wasm over 30,000 ticks. Check drop, moving targets, cover, cycling, assistance and playback.
- [x] Test desktop, 360×800, 390×844, 430×932 and landscape with concurrent fingers. Capture projectile, impact, roaming and scope.
- [x] Check compressed transfer and record three 60 s offscreen Chrome runs covering repeated hits, frame times, hardware, drawing buffer and quality.
- [ ] Qualify three on-screen 60 s runs at 1080p. Both attempts stalled. See [frame timing](#frame-timing).
- [x] Verify tailnet HTTP response.
- [ ] Verify physical mobile use. The connected device list was empty.
- [x] Run Blood check, lint, release tests, Wasm and browser regression checks. Verify the public path and asset bytes.

Exclude multiplayer, progression, inventory, campaigns, death and onboarding. The usability goal is a first-time player landing a cinematic headshot in five seconds.

## 7. External Context

| Source | Borrow | Avoid |
|---|---|---|
| Brightwick 35448a7, brightwicknative/abi.blood, web/runtime.js, scripts/chrome.cjs | One aligned allocation, fresh views after memory growth, timed native loop, Chrome sampling | Its scene, characters and assets |
| Bond 2da0408, plans/bond.md and prompts/bond-card.md | Exclusive ownership, executable checks, report fields | Unrelated native dependencies |
| [Three.js](https://github.com/mrdoob/three.js/blob/dev/src/objects/InstancedMesh.js), [TWGL](https://github.com/greggman/twgl.js/blob/master/src/draw.js), [glMatrix](https://github.com/toji/gl-matrix/blob/master/src/mat4.js), MIT | Instance attributes, indexed batches and column-major transforms as design references | Importing engine code or an asset pipeline |

### Frozen contracts and fixtures

All dimensions in metres, Y up, -Z downrange, +X right, radians, yaw positive right and pitch positive up. Player starts at (0,9,0), roof surface 7.3, bounds x ±12, z -2 to 4, lip z -5. Street y=0. Keep corridor |x|<36 clear from z=-5 to -206 except two shared cover boxes from cover(i). Creatures face +Z, skull centre y=5.0, head radius 0.65, torso y=3.25. Give each a distinct stance or horns. Use the same poses for collision and closeups. Opening is a free shot at a separate target, then eight active opponents. Have one walk across the centre at handoff. Rifle in camera space looks down -Z, drawn separately with cleared depth and 50° vertical FOV (adapt offset for portrait). Projectile flies down local -Z, length 0.36, radius 0.055. Track it close in profile. Keep chin, eyes, horns and splatter in the closeup.

Read bulletcore/types.blood for exact public fields. Simulation owns start() -> Game, advance(mut g: Game, input: Input), sample(g: Game, alpha: f32) -> View. Game may be private internally but its type must be public, Copy, under 8 KiB. Models own geometry(mut m: Mesh, group: i32), count(group: i32, v: View) -> i32 and transform(group: i32, i: i32, v: View) -> [f32;16]. Counts are before culling. Return column-major local-to-world instanced matrices. Groups 0–7 city and cover, 8–23 enemies including shadow, 24 projectile, 25–27 spray/debris, 28–31 gun, bolt, casing, hands in view space. Skip geometry by emitting zero indices. The lead adds rain group 32. Use the shared part function (box 0, ellipsoid 1, cylinder 2, cone 3, taper 4, cheap sphere 5, cheap cone 6, smooth sphere 7). Round axes +Y, dimensions are full widths, RGB 0xRRGGBB. Material byte 0 painted, 1 wet ground, 2 windowed tower, 3 emissive, 4 gunmetal, 5 flesh, 6 bone, 7 lens, 8 brass, 9 leather, 10 contact shadow, 11 blood, 12 rain, 13 concrete, 14 neon billboard. Budget 300k vertices, 900k indices, 4096 instances.

Wasm version 1. Host owns one aligned block, init/reset, input/step, frame extraction. JS renderer interface createRenderer(canvas) returns draw(frame,width,height,quality). Frame carries vertices Uint8Array (36 bytes per vertex, f32 xyz/normal/uv, normalized RGBA8 material in A), indices Uint32Array, scene Uint32Array rows [firstIndex,indexCount,firstInstance,instanceCount], instances Float32Array matrices, and view Float32Array as documented in web/runtime.js. Use GPU static geometry once. Input via bindControls(canvas) returning read() with [right,forward,deltaYaw,deltaPitch,fire,scope,reload,skip], and update(view) for native HUD. Edge events must survive zero-step frames. JS entry and scheduling belong to the lead.

## 8. Optimized Prompt

```prompt
Complete only {{CARD}} from plans/bullet.md.

Read its design contract, owned files, fixtures and done-check.
Check git status --short first. Report any unexpected work.
Work inside {{WORKTREE}}. Other agents own adjacent systems.
Preserve their changes and the frozen interfaces.

Bullet is a Blood visual showcase for visitors with seconds
of attention. Prioritize immediate visual impact, effortless
headshots, portrait usability and stable frame pacing.

Generate all geometry and animation in Blood.
Inspect bulletcore/types.blood and blood guide before using Blood.
Use the concrete entry points, sizes and units in the plan.

Write the defining test first. Observe the expected failure.
Implement the smallest complete change and run {{CHECK}}.
Never weaken an acceptance check.

Commit only the assigned files using {{COMMIT}}.
Do not push, merge, install packages or change shared contracts.

Report status, branch, files, commands, exit codes,
exact PASS evidence and remaining risks.
```

Saved: prompts/bullet.md

## 9. Adapter Notes

Use gpt-6.3-astra medium for each implementation worker. The lead coordinates, owns shared contracts and runs acceptance. From repo root create each worktree with git worktree add -b swarm/CARD .worktrees/CARD HEAD, substituting the literal card name. Start each worker there and supply the saved template with the following values. WORKTREE is repo-relative here and resolved to an absolute path at launch.

| CARD | WORKTREE | Exclusive files | CHECK | COMMIT |
|---|---|---|---|---|
| simulation | .worktrees/simulation | bulletcore/sim.blood, bulletcore/camera.blood, bulletcore/sim_tests.blood, bulletcore/ballistics.blood | node tests/replay.mjs | feat: simulate assisted rifle fire and lethal replays |
| modelling | .worktrees/modelling | bulletcore/city.blood, bulletcore/models.blood, bulletcore/poses.blood, bulletcore/models_tests.blood | blood test bulletcore --release -k model | feat: sculpt the district, demons and rifle in Blood |
| renderer | .worktrees/renderer | web/renderer.js, web/shaders.js, web/controls.js, web/style.css | node --test tests/renderer.mjs | feat: light the rainy district and wire touch controls |

Each card begins with its defining failing check. Simulation implements the game state, collisions, prediction, camera and timed reset, then compares the native fixture and Wasm. Modelling builds primitives into the grouped meshes, checks topology, budgets and pose changes. Renderer tests the interface, draws the materials and post effects, binds controls and verifies the contract. Chrome on the complete game is the lead’s integration gate. Workers commit only assigned files. Lead records their outcomes here with integration.

## 10. Eval Set

Run the CHECK column from the card root. Also run blood check, blood lint, blood test --release, pnpm build and pnpm test. Run pnpm dev and open the printed URL in Chrome. Verify that the first hit and handoff meet the timeline, the mouse and fingers work independently, deliberate torso hits survive assistance, and replay resets the round. Inspect HUD and body language in captures. Compare the numeric fixtures across platforms and inspect Chrome’s renderer string before claiming GPU performance. The published route must deliver HTML, JS and Wasm and run a real shot.

## 11. Optimization Log

Kept the approved template. Added the initial dirty-state check and concrete API and fixture references. The evaluation uses observed results from real game code. No comparative model scores or invented hardware results.

## 12. Residual Risks

Aim assistance must respect solid geometry and close-range parallax. Slow devices can shed effects first. Memory growth invalidates typed views. A missing mobile device cannot be replaced by emulation for hardware claims. Preserve unrelated Bloodstack assets and docs. A missing Bullet upstream leaves local Git history in place. Roll back a deployment to the preceding known-good Vercel release and revert the scoped routing change. To undo gameplay changes, revert the integration commits in reverse order.

### Progress and review

1. **docs: record Bullet game plan and worker contracts** — empty directory confirmed, main initialized, no configured remote. Blood 0.0.25, wasm-ld-19 and Node 22.15.0 available. Baseline GET /bullet returned 404. Next gate is the pinned workspace.
2. **build: pin Blood and define the shared game boundary** — serve-web --init installed the free-port wrapper. The ABI test first refused missing core code. Blood check and the release ABI test passed with the stub scene. The Wasm and native entries built and matched before the simulation check failed at phase 0 instead of 1, by design. Renderer import and creature group checks failed on absent work. See the [bootstrap record](../docs/postmortem/2026-12-28-bootstrap.md). Each worktree replaces only its card's fixtures. Shared primitive math was adapted from the local Brightwick mesh generator, without its scenery or textures.

View.eye and View.look are world points. Phase 0 is gameplay, 1 the free opening, 2 a lethal shot and 3 the finish. Time is sequence seconds, clock is world seconds. Impact is seconds since contact or -1. Bolt and reload are normalized progress, zero when idle. Recoil is intensity and walk is a phase. Aim delta is consumed once. Opening uses one of the eight actor slots during playback, then restores all eight. Actor stride is a gait angle. Keep the visible victim through the impact.
3. **feat: integrate replay physics and the browser frame loop** — simulation 9400da0. Initial checks lacked visibility and frame helpers. The integrated blood check and blood test --release passed 12 tests. node tests/replay.mjs matched the 30,000-tick digest 207022868, opening, skip and assisted shot. The suite covers eight kills through reset, reloading, aimed torso, lead, obstruction, the 1.37 s trigger and shots near the roof lip. node --test tests/runtime.mjs tests/boot.mjs passed four checks after the missing modules were supplied. Audio starts with a gesture. The frustum uses the lens adjustment shared with the renderer. Chrome and payload measurements await the whole scene.
4. **feat: integrate WebGL2 and pointer controls** — renderer 0047b43. Replaced missing import with a real instanced renderer, material shaders, passive HUD and independent controls. node --test tests/renderer.mjs tests/runtime.mjs tests/boot.mjs passed 5/5 in main. The worker also exercised a synthetic triangle, a resize, quality levels 0–4, tap toggle and simultaneous movement/aim/fire in Chrome. These fixtures do not establish actual game performance.
5. **feat: integrate the crimson district and slow-motion impact scenes** — modelling 0763353. The first combined check exposed two package-private rifle functions. Renaming the constructor kept its caller and the simulation separate. See the [integration record](../docs/postmortem/2026-12-28-integration.md). The user replaced the initial blue lighting with a dark blood-red arena. The original roaming frame had only 19% of samples below luma 75. The original color test failed at tick 12. The revised opening, impact and roaming frames passed at 96%, 97% and 97%, with red dominant in each. Two model checks first reported zero samples on the curved tip and gate vent. Both passed with the revised geometry. The new rifle position clears the central enemy. The skyline and the optic share the eclipse colors.

On the assembled build, blood check, 18 release tests and pnpm test passed. The latter verified 30,000 ticks, digest 207022868, six Node checks and 48,415 gzip bytes. The device preview bound 0.0.0.0 on a free port and returned HTTP 200 at the printed tailnet address. Chrome captured opening, bolt, roaming, impact and scope. An initial scope state leak between viewport tests reproduced as 1 instead of 0. Reloading each viewport and asserting the state during a swipe passed for 360×800, 390×844, 430×932 and 844×390. Headed Chrome on the GTX 1070 reported 763 ms to the first submitted frame, 550 ms playback to impact and 1200 ms to control. The separate fresh-context headless run reported 2271 ms, 550 ms and 1217 ms. These are local timings, not mobile-network timings.

6. **docs: record Bullet production and frame timing checks** — Bullet cff9310 is the game revision. The standalone source repository has no upstream. Bloodstack published the nine files and routing change in 2a45f21 and the verification record in c4eb3a9. Both site commits reached origin/main. All 22 site checks passed. The two Vercel releases used identical static content. The final deployment dpl_DEvfCkPuAJr2ZpKY4NSwpyVP55oL reported Ready for c4eb3a9 and the bloodstack.dev alias. The existing Vercel project rejected the Git connection. Future updates still require a direct release.

The [public game](https://bloodstack.dev/bullet) returned one 307 redirect to /bullet/ and HTTP 200. The release check matched all nine files, including the Wasm MIME type. Home HTML matched Git, and /brightwick/ returned 200. A fresh Chrome page without the benchmark flag reached eight enemies and five rounds. Clicking the centre played the lethal shot and returned to seven enemies and four rounds without script or network errors. The palette check passed on production. Live Chrome also exercised the scope, reload, pointer release, drag fallback and simultaneous touches at all four sizes. One fresh headless context measured 2111 ms to first submitted frame, then 550 ms to impact and 1233 ms to player control. No physical phone appeared in the device list.

Blood lint exited 0 with large-copy advisories for Game and View. The toolchain used its temporary cache fallback. The final rebuild and replay matched the live release. The payload total was 127,796 raw bytes and 48,415 bytes when compressed with gzip. Use the [reproduction commands](../README.md#architecture-and-checks) and [manual checks](../docs/smoke-tests.md) to repeat the verification.

### Frame timing

Chrome 159 on Linux, NVIDIA GTX 1070 via ANGLE OpenGL, 1920×1080 viewport, 60 seconds per run. Each offscreen tab reported visible with zero blur or visibility events and completed 12 lethal replays. The following are requestAnimationFrame callback intervals. They do not measure presented frames.

| Run | Calls/s | Median ms | p95 ms | p99 ms | Max ms | Drawing buffer and quality levels |
|---|---:|---:|---:|---:|---:|---|
| 1 | 54.87 | 16.7 | 33.3 | 33.4 | 1050.0 | 1920×1080 at 0 and 1, 1651×929 at 2 |
| 2 | 55.23 | 16.7 | 33.3 | 33.4 | 150.0 | 1920×1080 at 0 |
| 3 | 55.17 | 16.7 | 33.3 | 49.9 | 133.3 | 1920×1080 at 0 and 1 |

Two on-screen attempts slowed to one callback per second even at 1190×670. The harness rejected 8 and 2 kills respectively, below the required 10. No blur or visibility event was observed in the instrumented second attempt. A short offscreen control measured 60 calls/s idle, 56.2 clearing WebGL and 56.6 playing at 1080p. The cause of the stalls remains unresolved. The 60 FPS target is unmet. Keep the original gates and repeat on a dedicated display. Raw samples and screenshots stay under ignored captures/.
