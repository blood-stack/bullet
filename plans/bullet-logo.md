# Bullet logo set

Ship the 2026-12-28 logo sheet and the Astra high revision as the browser favicon, app mark, top-left brand and pause-menu wordmark without breaking the 1 MB gzip release budget.

- [x] Derive the flat mark: heavy bone round, larger 45-degree blood drop, `#0c0505` plate.
- [x] Add `web/favicon.svg`, `web/icon-maskable.svg` and the 180 px opaque Apple touch icon.
- [x] Add `web/site.webmanifest`, favicon links and the opaque plate metadata.
- [x] Replace the pause button with the textured BULLET wordmark and make it open Settings.
- [x] Show the larger 240 × 80 wordmark in the pause menu and scale it to 110 px when the dialog is short.
- [x] Keep the compressed `web/` tree under 1,000,000 bytes by shipping the scalable SVG icon set instead of a raster size ladder.
- [x] Add reproducible `scripts/icons.sh` Apple touch generation and cover the icon paths in `tests/boot.mjs`.
- [x] Update the asset catalogue, design snapshot, publisher list and static-server manifest MIME.
- [x] Verify the header and dialog at phone, narrow, landscape and desktop sizes, then run the Node suite.

## Verification

`pnpm test` passed 22/22 with a 30,000-tick digest match. The boot suite checked the new SVG icon paths and Apple touch size with a 999,413-byte gzip total. `scripts/icons.sh --help`, an unknown flag, the dry run and the real regeneration all behaved as documented. Astra high rendered the proof sheet and checked the red drop at 16, 32, 64 and 512 px; the 16 px mark has one connected 18-pixel red region. Headful Chrome captured gameplay at 320 × 568, 390 × 844, 844 × 390 and 1440 × 900, and Settings at 320 × 568, 390 × 844, 844 × 390 and 1440 × 900. Clicking the top-left wordmark opened Settings. `scripts/publish.mjs --verify` matched all 21 release files on https://bloodstack.dev/bullet/. Real browser-tab chrome, installed launcher masks, other browsers and physical phone installs remain unchecked.
