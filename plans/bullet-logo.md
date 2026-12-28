# Bullet logo set

Ship the 2026-12-28 logo sheet as the browser favicon, install icons and pause-menu wordmark without breaking the 1 MB gzip release budget.

- [x] Derive the flat mark from the sheet: bone round, blood drop, `#0c0505` plate.
- [x] Add `web/favicon.svg`, 16/32 px tab icons, 180 px Apple touch icon, 192 px manifest icon and 512 px maskable icon.
- [x] Add `web/site.webmanifest`, favicon links and the opaque plate metadata.
- [x] Add the 240 × 80 textured pause-menu wordmark and the 82 × 20 compact landscape header.
- [x] Keep the compressed `web/` tree under 1,000,000 bytes by using flat palette PNGs and shipping the 512 icon as maskable only.
- [x] Add reproducible `scripts/icons.sh` generation and cover the icon paths in `tests/boot.mjs`.
- [x] Update the asset catalogue, design snapshot, publisher list and static-server manifest MIME.
- [x] Verify the dialog at phone, landscape and desktop sizes, then run the Node suite.

## Verification

`pnpm test` passed 21/21 with a 30,000-tick digest match, and the boot suite checked the new icon paths with a 999,290-byte gzip total. `scripts/icons.sh --help`, an unknown flag, the dry run and the real regeneration all behaved as documented. Chrome captured Settings at 320 × 568, 390 × 844, 844 × 390 and 1440 × 900; the compact lockup replaced the full wordmark at 844 × 390 and 320 × 568. Real browser-tab chrome, iOS home-screen crops and physical phone installs remain unchecked.
