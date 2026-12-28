# Five monsters per wave

Keep the first five spawns, magazine size and repeating waves. Preserve mesh group IDs and shared memory offsets.

- [x] Check the old count against the new replay expectation.
- [x] Match simulation, rendering, browser data and player instructions.
- [x] Verify the fifth kill, restart and native/WebAssembly parity.

Review the diff for unrelated number changes. Revert the scoped commits to restore eight.

The replay initially returned eight instead of five. All 18 Blood tests and 15 Node tests passed after the change, including rendering at both detail levels. The 30,000-tick replay matched. Next, publish the three changed site files and compare the live release.
