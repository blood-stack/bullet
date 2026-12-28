# Escape settings

Pause the simulation while editing settings. Preserve the HUD shortcuts and muted startup.

- [x] Exercise Escape, pause, resume and touch in Chrome.
- [x] Share quality and audio controls, scale mouse and touch aim, and add optional diagnostics.
- [x] Verify replay, compressed size and browser behavior. Update controls and smoke checks.

Check pointer unlock, stale inputs and resume timing. Revert this change to restore Escape as pointer release.

## Verification

Chrome initially failed “Escape opens settings”. After implementation, desktop and four touch sizes passed, including pointer release, frozen replay, resume, graphics, master gain and muted reload. A 100-pixel mouse movement produced 0.13963 radians at 100% and 0.06981 at 50%. Checked portrait and landscape screenshots. The build and all 14 tests passed with a matching 30,000-tick replay. Physical devices and speakers remain unchecked.
