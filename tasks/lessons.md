# Bullet checks

- Blood checks private function names across the package. Run the combined workspace checks before accepting independent mesh and simulation work.
- Start each touch viewport with a fresh controller. Resetting the world alone leaves the scope toggle active.
- Keep focus and visibility evidence with frame times. A background interval can appear as a sudden drop to one callback a second even at minimum resolution.
- Start the opening simulation clock after WebGL setup. The timestamp of the first animation callback can precede GPU readiness by more than a second. Report cold load time separately.
- Keep HUD clicks after aim-sensitive mouse checks. A simulation reset leaves Chrome’s pointer position intact, changing the next relative movement.
- Check link previews against the game HTML and fetch the declared image. Repository artwork alone does not cover game links.
- Assert the kill count at victory. Reaching the dialog eventually can hide extra groups spawning after the intended last kill.
- Measure aim angles in the benchmark input hook. Rendered view components include projection and interpolation.
- Test aim assistance with a nearby head and distant ground on the same ray. Floor contacts belong to the fired trace, since a floor behind the target must leave aim assistance intact.
- For credit link checks, trace input from navigation and compare shot serial, phase and target count before and after each tab switch.
