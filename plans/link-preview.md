# Restore Bullet link previews

- [x] Confirm missing metadata and image in Blink.
- [x] Test the image declared by the game and keep it separate from game downloads.
- [x] Verify Blink on the preview and public game. Preserve the deployed gameplay version.
- [x] Regenerate the artwork from the running build: current wordmark, live HUD with FPS and resolution, and the site links.
- [x] Correct the shared description: five infected, one rifle, unlimited rounds.

Revert the metadata change to roll back. Link clients may cache older responses.

**fix: publish Bullet link previews** — The missing og:image assertion failed before the change. All 15 game tests and 23 site tests passed. Bloodstack a6a37cf reached production via the Vercel CLI. Blink read a 1280 × 640 PNG on both routes. The public bytes match the artwork. Automatic Git integration remains unavailable.

**feat: regenerate the Bullet card** — `scripts/social-preview.mjs` serves `web/`, runs the game until the HUD reports at least 55 FPS, freezes the frame, and composes the 1280 × 640 card from `web/logo.svg` and the real capture. The earlier card carried a stale wordmark, no frame counter and the retired five-round rifle line. The script rejects a card over 1 MB and quantizes the palette once. `pnpm test` passed 24/24 after the new metadata and artwork assertions.
