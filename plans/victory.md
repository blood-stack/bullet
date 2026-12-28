# Single-wave victory

The player clarified the target after the five-wave release. One group of five ends the game. Remove the wave counter, keep the last replay and use the same result screen for the lowercase win preview.

- [x] Prove the first group currently resets instead of winning.
- [x] End play after kill five and check both restart paths.
- [x] Verify the single-wave release in Chrome and compare deployed bytes.

## Previous five-wave release

End the repeating rooftop fight after 25 kills. Keep the opening, rifle and first four resets intact. Blood owns run counts across waves and exposes them after actor memory. Chrome shows a modal over the final skyline.

- [x] Prove the old loop starts wave six in tests/replay.mjs.
- [x] Count only live shots, headshots and lethal distances. Freeze after replay five of wave five.
- [x] Verify reset, keyboard and touch via blood test --release, pnpm test and the Chrome checks in docs/smoke-tests.md.
- [x] Publish the scoped game files and verify against the public site.

Review skip input, pointer unlock and compressed size. Bullet starts clean. Preserve unrelated site edits. Revert the scoped game and site commits together to restore endless waves.

The first replay returned phase 0 instead of 4 after wave five. The corrected run held through 120 more ticks and reset cleanly. All 18 Blood and 15 Node tests passed, including native/Wasm parity. Compressed payload measured 985,303 bytes.

Headless Chrome passed desktop and four touch layouts. A scripted 26-shot run showed 96.2% accuracy, 25 headshots, one miss, 130.6 m longest and 2.64 km total. Escape stayed on victory. Tap and Enter restarted. No overflow at 1200×800, 375×667 or 667×320. No physical phone tested.

Site commit 2cc3f51 deployed from a clean archive. All 16 files matched with node scripts/publish.mjs --verify. Chrome repeated the scripted run on the public build.

## Live regression and developer preview

- [x] Drive the deployed loop from Chrome without replacing any scripts. Record the actual phase and dialog.
- [x] Test lowercase win, mock labeling, Escape, restart and real stats. Keep normal movement and Settings intact.
- [x] Repeat locally and after publishing. Revert both scoped commits to remove the shortcut.

The incident ledger delivery encountered the known 2026-12-28 clone hardlinks issue. Git could not link objects across filesystems to /tmp. Use the documented --no-hardlinks option and compare the rebased tip before pushing.

## Single-wave release evidence

The old run returned to play after kill five. The new run held victory through extra input and reset from Play again. All 18 Blood tests and 15 Node tests passed. The 30,000-tick digest matched. The release measured 985,163 compressed bytes.

The clean ledger clone with --no-hardlinks passed rebase and verification. Site commit df7031f replaced the intermediate shortcut build 48474cd. All 16 files matched production. The Chrome script passed locally and on the public route with five kills, a touch restart, a separate mock win and a keyboard restart. No physical phone tested. Roll back the matching game and site changes together to restore the previous five-wave rule.
