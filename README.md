# Bullet

**A browser sniper game on a fixed 60 Hz clock, where every lethal shot is traced in
1/60-second steps and then replayed in slow motion from inside the round.**

[Play Bullet](https://bloodstack.dev/bullet/) · [Changelog](CHANGELOG.md) ·
[Manual checks](docs/smoke-tests.md) · [Scene assets](docs/assets.md) · Part of
[bloodstack](https://github.com/blood-stack) by [Kevin Mok](https://kevin-mok.com/).

![A scoped rifle overlooks infected walkers in a scorched valley under a red eclipse](assets/valley.jpg)

*The rooftop spawn in the running game: five infected, the eclipse over the sky shader, and the
graphics level reading `AUTO` in the HUD. Captured from the build in this repo.*

Five infected are closing in, your rifle never runs dry, and every shot draws the survivors
closer. The game exists to show that a slow-motion camera and a bullet that obeys gravity can be
the same simulation as the shot itself: `bulletcore/ballistics.blood` traces the round at 1/60-second
steps, and `bulletcore/camera.blood` follows the same trace to impact, so the replay cannot show a
shot that did not happen. The same core runs in the native replay test and in the browser, and
`pnpm test` compares their digests after 30,000 ticks.

**Before you play** — Expect stylized gore and a brief flash. The game starts muted; enable sound
with the speaker or in Settings. Click, tap or use a movement key to skip the opening.

## What you can do today

| Try it | What happens |
|---|---|
| Aim at the five infected | A nearby clear head attracts the reticle; aim lower for a torso hit. Unscoped sensitivity defaults to 150%: a 100-pixel move turns 4.2°, or 1.4° at 50%. |
| Fire | Rounds are unlimited, and gunfire pulls the survivors toward the rooftop. Kill all five to win; there is one wave. |
| Watch a lethal hit | A 0.2-second muzzle-and-case view, then the replay camera follows the spinning round and its glowing wake to impact, inside the 1.2-second replay. Click or tap to skip. |
| Finish the run | Accuracy, headshots, longest kill and total kill range. "Warning shots" are misses. Play again starts fresh; refreshing the page resets progress. |
| Type `win` during play | Developer preview of the victory screen. Its numbers are labelled mock stats, and Play again discards the run. |
| Press Q or open Settings | Cycle Auto, Low, Medium, High and Epic. Auto keeps the highest level that holds 60 FPS: it steps down below 55 FPS or when over 10% of frames miss a refresh, and probes back up after a clean stretch with a doubling backoff up to a minute. At 1080p and 1× scale, Epic renders at 2400 × 1350 and its buffer tops out at 8.29 MP, enough for 3840 × 2160. |

| Action | Desktop | Touch |
|---|---|---|
| Look | Mouse, with or without pointer lock | Swipe outside the controls, including across the scope |
| Move, fire | WASD, left click or Space | Left stick, Bullet button |
| Scope | Right-click toggles zoom | Tap the sight to toggle |
| Pause and settings | Escape releases the pointer and pauses; Escape again resumes | Tap the BULLET wordmark at the top left, then Resume |
| Sound, graphics | Speaker, or Sound in Settings; Q cycles graphics | Top-right speaker and graphics selector |

Volume and sensitivity are saved when storage is available. Frames are submitted at most once per
60 Hz step, so a 144 Hz display does not run the game two and a half times. The FPS and resolution
readout is on by default.

## Tech stack

| Layer | Where it lives | Why |
|---|---|---|
| [Blood](https://github.com/anomalyco/blood) 0.0.26 | `bulletcore/`, pinned in `workspace.blood` | One fixed 60 Hz simulation drives aim assistance, bullet drop, hits and the replay camera, and the native replay test runs the same code. |
| WebAssembly | `bulletnative/` | Shared memory lets the browser read geometry and visible instances directly from Blood. |
| WebGL2 and GLSL | `web/shaders.js` | Instanced drawing reuses mesh data across the valley; shaders animate the infected, project shadows and light the scene. |
| JavaScript | `web/main.js` | Connects mouse, keyboard, touch and audio without runtime packages. |

## Build, run, verify

Install Blood 0.0.26 (the `workspace.blood` pin — [CHANGELOG.md](CHANGELOG.md) records the move
from 0.0.25), wasm-ld-19, Node 22 and pnpm. Clone this repository and run from its root:

```sh
pnpm dev
```

Open the printed URL in a current browser with graphics acceleration, WebGL2, WebAssembly, WebP
and DecompressionStream. The server builds the module and serves only `web/` on a free port; with
Tailscale active, use the printed phone address. For loopback only, run `pnpm build` then
`node scripts/serve.mjs static --dir web --host 127.0.0.1`.

```sh
blood check
blood lint
blood test --release
pnpm build
pnpm test
blood run bullet --release
```

These need no arguments. `BLOOD_WASM_LD` overrides the default `wasm-ld-19`. The native entry
prints JSON with elapsed nanoseconds and a digest over 30,000 ticks; the Node suite rebuilds
Wasm, compares that digest, and checks transitions, mesh bounds, audio, timing and compressed size.

Browser checks are optional: make playwright-core resolvable through `NODE_PATH` and install
Google Chrome, then use the URL your preview printed. Screenshots and raw measurements land in
the ignored `captures/`.

```sh
node tests/palette.cjs http://127.0.0.1:3000/
node scripts/chrome.cjs http://127.0.0.1:3000/
node scripts/chrome.cjs http://127.0.0.1:3000/ --measure
node scripts/victory.cjs http://127.0.0.1:3000/
```

The palette check samples real framebuffer values. The victory check kills five targets in Chrome,
then types `win` on a fresh page. Leave the benchmark in front for three 60-second samples: the
harness rejects focus changes and runs with fewer than ten kills, so `--headless` measures a
separate offscreen session that cannot measure display presentation.

## Honest limits

- Frame rate depends on the GPU. Three 1080p viewport runs averaged **49.55** animation callbacks
  per second in headless Chrome on a GTX 1070 with Auto enabled
  ([plan](plans/apocalypse.md#performance)). Those runs do not establish display or phone frame rates.
- There is one wave of five infected and no progression beyond the summary screen.
- The `win` preview is a labelled developer fixture, not a game mode.
- Link previews always use [the public PNG](https://bloodstack.dev/bullet/social-preview.png), even
  locally; `node scripts/check-preview.mjs` verifies the published tags and image.
- The [model and texture sources](docs/assets.md) are CC0. The repository does not currently grant
  an open-source license for the game code.

## Release for site maintainers

Regenerate the card after a logo, HUD or palette change: the script serves `web/`, captures the
running game with its live HUD, and composes the card from the same wordmark the page ships. It
needs Google Chrome and playwright-core, so point `NODE_PATH` at a checkout that resolves it and
review the PNG before publishing.

```sh
NODE_PATH=/path/to/node_modules node scripts/social-preview.mjs
node scripts/publish.mjs
node scripts/publish.mjs --verify
```

`publish.mjs` tests and copies the 16 release files into a clean `../bloodstack/plans/prototype/bullet/`;
review and commit that directory with the site changes. The publisher copies the artwork separately,
so players never download it during startup. `--verify` compares the public route, Wasm content type
and all 16 responses against the local release. The copy never deploys by itself.
