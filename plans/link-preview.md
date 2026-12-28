# Restore Bullet link previews

- [x] Confirm missing metadata and image in Blink.
- [x] Test the image declared by the game and keep it separate from game downloads.
- [x] Verify Blink on the preview and public game. Preserve the deployed gameplay version.

Revert the metadata change to roll back. Link clients may cache older responses.

**fix: publish Bullet link previews** — The missing og:image assertion failed before the change. All 15 game tests and 23 site tests passed. Bloodstack a6a37cf reached production via the Vercel CLI. Blink read a 1280 × 640 PNG on both routes. The public bytes match the artwork. Automatic Git integration remains unavailable.
