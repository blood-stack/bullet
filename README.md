# Bullet

[Play Bullet in your browser](https://bloodstack.dev/bullet/) · Defend a rooftop and follow each lethal shot in slow motion.

Part of [bloodstack](https://github.com/blood-stack) by [Kevin Mok](https://kevin-mok.com/).

Five infected are closing in. Your rifle never runs dry, and every shot draws the survivors closer.

![A scoped rifle overlooks infected walkers in a scorched valley under a red eclipse](assets/valley.jpg)

**Before you play** — Expect stylized gore and a brief flash. The game starts muted. Enable sound with the speaker or in Settings. Click, tap or use a movement key to skip the opening.

**How the shot works** — Each shot starts with a 0.2-second view of the round leaving the muzzle and the spent case tumbling away. Blood [traces the bullet](bulletcore/ballistics.blood) in 1/60-second steps, accounting for gravity and moving targets. Hits on the roof, parapet, masonry or ground throw sparks along the rebound without dealing extra damage. On a lethal hit, the [replay camera](bulletcore/camera.blood) follows the spinning round and its glowing wake right up to impact. The launch fits inside the 1.2-second replay. Click or tap to skip it.

![The replay camera tracks a spinning brass projectile across the valley](assets/flight.jpg)

## Tech Stack

| Layer | Why it’s here |
|---|---|
| [Blood](bulletcore) | A fixed 60 Hz simulation drives aim assistance, bullet drop, hits and the replay camera. The same code runs in the native replay test. |
| [WebAssembly](bulletnative) | Shared memory lets the browser read geometry and visible instances directly from Blood. |
| [WebGL2 and GLSL](web/shaders.js) | Instanced drawing reuses mesh data across the valley. Shaders animate the infected, project shadows and light the scene. |
| [JavaScript](web/main.js) | Connects the browser’s mouse, keyboard, touch and audio APIs to the game without runtime packages. |

## Setup

Install [Blood 0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25), wasm-ld-19, Node 22 and pnpm. Clone this repository and run the following from its root.

```sh
pnpm dev
```

Open the printed URL in a current browser with graphics acceleration, WebGL2, WebAssembly, WebP and DecompressionStream. The workspace pins Blood and the math package. All game art is included.

The server builds the module and serves only `web/` on a free port. With Tailscale active, use the printed phone address. For loopback only, run `pnpm build` followed by `node scripts/serve.mjs static --dir web --host 127.0.0.1`.

## Usage

Press Escape or tap the BULLET wordmark at the top left to open Settings in the [live game](https://bloodstack.dev/bullet/).

![The 8× scope lines up a shot between the glowing eyes of an infected target](assets/scope.jpg)

Aim at the five infected. A nearby clear head attracts the reticle. Aim lower for a torso hit. Gunfire draws the survivors toward the rooftop. Ammunition is unlimited. Kill all five to win. There is only one wave. After the last replay, check your accuracy, headshots, longest kill and total kill range. “Warning shots” are misses. Play again starts a fresh run. Refreshing the page resets progress.

For a developer preview, type `win` during play. No console or Enter needed. The screen labels its numbers as mock stats. Play again discards the current run.

| Action | Desktop | Touch |
|---|---|---|
| Look | Move the mouse over the game, with or without pointer lock | Swipe outside the controls, including across the scope |
| Move | WASD | Left stick |
| Fire | Left click or Space | Bullet button |
| Scope | Right-click to toggle zoom | Tap the sight to toggle |
| Skip a replay | Click or use a movement key | Tap the view |
| Pause and open Settings | Escape releases the pointer and pauses. Press Escape again or choose Resume. | Tap the BULLET wordmark at the top left, then Resume. |
| Sound | Click the speaker or toggle Sound in Settings | Tap the top-right speaker |
| Graphics | Press Q to cycle, or choose a preset in Settings | Tap the upper-right selector |

The game saves volume and mouse or swipe sensitivity when storage is available. Sensitivity defaults to 150%. An unscoped 100-pixel movement turns 4.2 degrees at that setting and 1.4 degrees at 50%. Volume at 100% matches the original game. The FPS and resolution readout is on by default; debug options can add camera coordinates and both debug toggles remember their state.

**Auto** samples frame delivery in one-second windows and keeps the highest level that still holds 60 FPS. It steps down when fewer than 55 FPS arrive or over 10% of frames miss a refresh, then probes one level back up after a clean stretch. Failed upgrades wait twice as long before the next try, up to a minute, so Auto settles instead of flapping. Frames are submitted at most once per 60 Hz step, so a 144 Hz display does not run the game two and a half times. Low, Medium, High and Epic stay fixed. The browser remembers your selection when storage is available. High and Epic project long shadows from the scenery and walkers. At 1080p and 1× display scale, Epic renders at 2400 × 1350 before display. Its buffer tops out at 8.29 megapixels, enough for native 3840 × 2160. All levels keep the high-detail victim for close-ups and preserve the same aiming and shot simulation.

## Commands

```sh
blood check
blood lint
blood test --release
pnpm build
pnpm test
blood run bullet --release
```

These commands need no additional arguments. Set `BLOOD_WASM_LD` to override the default `wasm-ld-19` executable. The native entry prints JSON with elapsed nanoseconds and a digest over 30,000 simulated ticks. The Node suite rebuilds Wasm, compares the digest and checks game transitions, mesh bounds, audio, timing and compressed size.

For optional browser checks, make playwright-core resolvable through NODE_PATH and install Google Chrome. Use the URL printed by the preview in place of the example. The Chrome harness writes screenshots and raw measurements under ignored `captures/`. The palette check samples actual framebuffer values.

```sh
node tests/palette.cjs http://127.0.0.1:3000/
node scripts/chrome.cjs http://127.0.0.1:3000/
node scripts/chrome.cjs http://127.0.0.1:3000/ --measure
node scripts/victory.cjs http://127.0.0.1:3000/
```

The victory check kills five targets in Chrome, then types `win` on a fresh page. Omit the URL to test production.

Leave the benchmark in front for three 60-second samples. The harness rejects focus changes and runs with fewer than ten kills. The optional `--headless` flag measures a separate, offscreen Chrome session. It cannot measure display presentation. See the [manual checks](docs/smoke-tests.md).

Frame rate depends on the GPU. [Three 1080p viewport runs](plans/apocalypse.md#performance) averaged 49.55 animation callbacks per second in headless Chrome on a GTX 1070 with Auto enabled. Those runs do not establish display or phone frame rates.

## Release for site maintainers

Link previews use [the public PNG](https://bloodstack.dev/bullet/social-preview.png) even when testing locally. Run `node scripts/check-preview.mjs` to verify the published tags and PNG, or append a local preview URL to check that page. The publisher copies [the artwork](assets/social-preview.png) separately so players do not download it during startup.

Regenerate the artwork after a logo, HUD or palette change. The script serves `web/`, captures the running game with its live HUD, and composes the card from the same wordmark the page ships. It needs Google Chrome and playwright-core, so point `NODE_PATH` at a checkout that resolves it and review the PNG before publishing.

```sh
NODE_PATH=/path/to/node_modules node scripts/social-preview.mjs
```

The site ships the built game from the sibling Bloodstack checkout. Run `node scripts/publish.mjs` to test and copy the 16 release files into a clean `../bloodstack/plans/prototype/bullet/`. Review and commit that directory with the site changes. Deploy the committed static site and its Vercel configuration to the existing Bloodstack project. Run `node scripts/publish.mjs --verify` to compare the public route, Wasm content type and all 16 responses against the local release. The copy command never deploys by itself.

## License

The [model and texture sources](docs/assets.md) are CC0. The repository does not currently grant an open-source license for the game code.
