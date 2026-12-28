# Bullet credit link check

A Chrome check stopped after opening the credits and resuming. It expected
zero in view slot 29 and read one, although the input trace recorded no
fire or skip. Mobile interaction checks in that run did not start.

The lookup for “Bullet opening shot view counter Chrome” and its registered
fix search both stopped on an existing duplicate report hash (2bdbeb1d).
No remedy was applied. Compare the running game before and after each link
with a no-click control and inspect what the counter measures.

## Verification

The committed ledger had no matching counter fix. Its tab visibility note
covered focus emulation, not shot counting. The simulation resets to zero
after the opening. The first check recorded no baseline, so the source of
the one shot remains unknown.

The repeat check traced input from page load and compared shots, phase and
targets before and after opening each link. Both keyboard and touch kept
the values at 0, 0 and 5 through Resume. The final two-link version passed
on seven viewport sizes with no fire or skip input. No gameplay change was
needed. Keep the before and after measurements if this recurs.
