# Bullet

[Play at bloodstack.dev/bullet](https://bloodstack.dev/bullet). Bullet is a rooftop sniper game rendered from procedural Blood geometry. It opens on a slow-motion shot through a red industrial skyline. Expect stylized gore and a brief impact flash. Any input skips the opening.

## Play

Aim at the eight horned creatures. A nearby clear head attracts the reticle. Aim lower for a torso hit. Gunfire draws the survivors toward the rooftop. The fifth shot triggers an automatic reload. Clear the street and the next group arrives after a short camera move. Progress stays in memory and resets on reload.

| Action | Desktop | Touch |
|---|---|---|
| Look | Move the locked mouse or drag if lock is unavailable | Swipe outside the controls, including across the scope |
| Move | WASD | Left stick |
| Fire | Left click or Space | Bullet button |
| Scope | Hold the right button | Tap the sight to toggle |
| Reload | R | Circular arrow |
| Skip a replay | Click or use a movement key | Tap the view |
| Release the pointer | Escape | — |

## Run locally

Use Blood 0.0.25, wasm-ld-19, Node 22 and pnpm. The workspace pins the compiler and locks the math package. No runtime packages or downloaded art are required. Use a browser with WebGL2, WebAssembly and graphics acceleration. Sound starts on the first gesture.

```sh
pnpm dev
```

The server builds the module and serves only `web/` on a free port. With Tailscale active, use the printed phone address. For a loopback-only session, run `pnpm build` followed by `node scripts/serve.mjs static --dir web --host 127.0.0.1`.

## Architecture and checks

`bulletcore` owns the fixed 60 Hz simulation, swept projectile path, camera, meshes and poses. `bulletnative` exports the versioned memory contract. The browser uploads static indexed geometry once, streams visible instance matrices and draws the HUD at native resolution. `bullet` runs the native replay. The [plan](plans/bullet.md) records the contracts, model budget, worker cards and checks.

```sh
blood check
blood lint
blood test --release
pnpm build
pnpm test
blood run bullet --release
```

The native entry prints JSON with elapsed nanoseconds and a digest over 30,000 simulated ticks. The Node suite rebuilds Wasm, compares the digest and checks game transitions, mesh bounds, audio, timing and compressed size.

For optional browser checks, make playwright-core resolvable through NODE_PATH and install Google Chrome. Use the URL printed by the preview in place of the example. The Chrome harness writes screenshots and raw measurements under ignored `captures/`. The palette check samples actual framebuffer values.

```sh
node tests/palette.cjs http://127.0.0.1:3000/
node scripts/chrome.cjs http://127.0.0.1:3000/
node scripts/chrome.cjs http://127.0.0.1:3000/ --measure
```

Leave the benchmark in front for three 60-second samples. The harness rejects focus changes and runs with fewer than ten kills. The optional `--headless` flag measures a separate, offscreen Chrome session. It cannot measure display presentation. See the [manual checks](docs/smoke-tests.md).

## Release

The site ships the built game from the sibling Bloodstack checkout. Run `node scripts/publish.mjs` to test and copy the nine release files into a clean `../bloodstack/plans/prototype/bullet/`. Review and commit that directory with the site changes. Deploy the committed static site and its Vercel configuration to the existing Bloodstack project. Run `node scripts/publish.mjs --verify` to compare the public route, Wasm content type and all nine responses against the local release. The copy command never deploys by itself.
