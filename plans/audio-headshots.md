# Bullet sound and headshots

Keep every load silent until the top-right sound button is activated. Replace the continuous noise with quiet recorded wind and layer a heavy hit over lethal contact. Remove the victim's entire head on impact and spray blood from the neck.

## Scope and progress

- [x] Cover mute and replay boundaries in Chrome and Blood.
- [x] Update web audio, HUD, release list, pose data and shader. Keep torso hits, simulation and the compressed size limit intact.
- [x] Verify assets, replay, browser and touch. Document controls and licensing.

## Verification and review

The old global input listener starts a looping noise buffer even on zoom. Check both imported and procedural creatures. Keep sound optional on download failure. Revert the commit to restore prior effects. Site deployment is separate.

## Delivery

**feat: start muted and add recorded impacts and explosive headshots**

- Before implementation, `blood test --release` failed the head visibility assertion and Chrome reported that zoom created an audio context.
- After implementation, `blood check`, `blood lint`, `blood test --release` (18 tests) and `pnpm test` (14 tests and matching 30,000-tick replay) exited 0. Lint retained two existing large-copy advisories. The compressed build is 982,316 bytes.
- With playwright-core on NODE_PATH, `node scripts/chrome.cjs http://127.0.0.1:3009 --headless` exited 0. Desktop and four touch sizes passed. Chrome decoded both samples, started one wind loop and one impact, suspended on mute and stayed muted on reload. The impact capture showed a severed neck and burst. The tailnet preview answered HTTP 200.
- The incident ledger check passed. Physical speakers and phone hardware remain unchecked. The separate Bloodstack site still needs its normal release to publish these files.
