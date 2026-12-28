# Lower aim speed

Default to 150% of the lower speed for new players. Keep saved slider positions and the scope ratio. Apply 35% of the previous speed to mouse and swipe input. At 50%, 100 pixels should turn 1.4 degrees unscoped.

- [x] Measure mouse and scoped swipe angles in Chrome.
- [x] Check the build, replay and public release.

The maximum drops to 105% of the old normal. Revert the game and site changes together to restore the old range.

The old default failed the 150% check. All 15 tests and the 30,000-tick replay passed after tuning. Chrome measured 4.2 degrees at the default and 1.4 at 50% for 100 pixels. Headless desktop and four emulated phone sizes passed. Site commit 37a0cef was deployed directly to Vercel. All 16 public files matched. Physical phone feel remains unchecked.
