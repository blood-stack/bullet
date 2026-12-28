# Publish Bullet on GitHub

Give players a working game link and developers a reproducible build, with real captures and verified metadata. The owner approved a public blood-stack/bullet repository. The source starts at 1139723 without a remote. Keep source history and the production /bullet/ route. Leave licensing unchanged and skip a release because the game has no manifest version.

- [x] Inspect the build, source, licence status and reachable history. Confirm the domain delivers all 13 game files.
- [x] Verify the initial README gap. Capture play and scope from one production Chrome session. Compose the 1280 × 640 preview from real gameplay.
- [x] Check the README, commands, links, assets and privacy gate. Create the public remote and verify GitHub metadata.
- [x] Link the game and embed in the sibling Bloodstack catalog.

## Checks and review

Run the README gate with the gh-publish contract, pnpm test, pnpm dev, and node scripts/publish.mjs --verify. Compare the remote main SHA, metadata and preview dimensions. GitHub requires the owner to upload the social preview manually. Roll back presentation with a revert and restore the previous metadata. Public clones cannot be recalled. Exclude local QA artifacts and screenshots of other sites.

## Evidence

**docs: publish Bullet with live gameplay screenshots** — The initial README gate identified the missing screenshots, hook, stack rationale, setup, usage and command reference. The revised README passed the gh-publish contract with all local paths present. Chrome captured the valley, projectile and magnified view at 1440 × 880 in the same production session. The preview is 1280 × 640 and 850,852 bytes. It uses a fourth real gameplay capture alongside the title. The GitHub social preview setting needs the owner's upload.

All ten pre-existing commit trees passed the privacy scan. The public repository was created under blood-stack with an empty default branch and set as origin. GitHub returned the requested description, ten topics and the verified game homepage. The empty remote has no main ref to rebase before the first push. Verify origin/main immediately after creation.

Blood check and lint passed with two copy-size advisories. All 18 release tests passed. pnpm test passed 14 cases and matched the 30,000-tick replay. The existing pnpm dev preview answered over Tailscale. The production byte check matched 13 files. The sibling site's inventory test first failed for the missing link, then passed. Chrome opened and closed the embed, changed the survivor count from eight to seven on desktop and touch, and verified the games unload when switching.

## December 28 presentation refresh

- [x] Compare the public game with the checkout. The demo still unlocks audio on input and Escape exits the scope. Keep the hosted build unchanged.
- [x] Put the reload decision and replay proof first. Check links, visibility, topics, social card and About before delivery.

Keep the existing gameplay captures while they represent the demo. Revert the documentation commit and restore the prior About to roll back.

**docs: distinguish the live demo from local Bullet controls** — The README checker passed with the gh-publish contract. All 14 distinct link and image targets resolved. The game returned HTTP 200. All 14 Node tests passed and the replay digests matched. The existing 1280 × 640 card keeps its title and pitch legible at 400 px. GitHub still uses the default card. Keep the ten topics and unversioned release status. Upload the artwork separately in repository settings.
