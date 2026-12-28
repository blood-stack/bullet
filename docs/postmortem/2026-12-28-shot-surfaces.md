# Ground contact and head assistance

During the shot changes, `blood test --release` returned 1. The moving-head test in `bulletcore/sim_tests.blood` got play (0) instead of replay (2) for a yaw offset of 0.023. The new brass silhouette test was also red as expected.

The 220 m aim ray crossed the floor behind a nearby target. Treating that as cover disabled head assistance. Limiting the new floor intersections to fired rounds restored all 19 native tests. The first contact fixture also pointed through the rooftop before reaching the parapet. A pitch change of −0.40 struck the roof at y = 7.3, z = −3.5446. A change of −0.26 struck the parapet at z = −4.89. Check both surfaces independently.

The lookup for “Bullet aim assist obstruction ground cover” stopped at a pre-existing duplicate report hash in the shared ledger. A direct registry search found no applicable repair.

## Concurrent Wasm builds

After 19 native tests passed, a parallel build took ownership of the source. The first `pnpm build` exited 1 with “source was superseded by a newer owner (pid 3972633, build)”. This held up the scene checks. The lookup for “Blood source was superseded by a newer owner” encountered the same ledger error. Running the build and test suite sequentially succeeded. Both preview addresses served the same 104,395-byte Wasm as the checkout.

## Chrome touch check

The first local Chrome pass cleared the desktop shot and 4K checks but stopped at the 360 px quality control. The harness measured the 46 px select inside its 110 × 50 px clickable label. Measuring the label restored all four touch checks. The registry had no graphics selector repair.

## Chrome hover sampling

A later run measured −0.0207694 radians, the 50% sensitivity turn for −85 px instead of −120 px. The drag ended in 35 px steps. The [earlier sensitivity check](2026-12-28-aim-speed.md) explains where to measure the input. Waiting for the simulation to consume the final drag delta restored the −1.68° hover check. The desktop and four emulated touch checks passed together.
