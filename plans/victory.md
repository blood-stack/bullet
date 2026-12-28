# Five-wave victory

End the repeating rooftop fight after 25 kills. Keep the opening, rifle and first four resets intact. Blood owns run counts across waves and exposes them after actor memory. Chrome shows a modal over the final skyline.

- [x] Prove the old loop starts wave six in tests/replay.mjs.
- [x] Count only live shots, headshots and lethal distances. Freeze after replay five of wave five.
- [x] Verify reset, keyboard and touch via blood test --release, pnpm test and the Chrome checks in docs/smoke-tests.md.
- [x] Publish the scoped game files and verify against the public site.

Review skip input, pointer unlock and compressed size. Bullet starts clean. Preserve unrelated site edits. Revert the scoped game and site commits together to restore endless waves.

The first replay returned phase 0 instead of 4 after wave five. The corrected run held through 120 more ticks and reset cleanly. All 18 Blood and 15 Node tests passed, including native/Wasm parity. Compressed payload measured 985,303 bytes.

Headless Chrome passed desktop and four touch layouts. A scripted 26-shot run showed 96.2% accuracy, 25 headshots, one miss, 130.6 m longest and 2.64 km total. Escape stayed on victory. Tap and Enter restarted. No overflow at 1200×800, 375×667 or 667×320. No physical phone tested.

Site commit 2cc3f51 deployed from a clean archive. All 16 files matched with node scripts/publish.mjs --verify. Chrome repeated the scripted run on the public build.
