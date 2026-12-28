# Missing Bullet link image

Blink showed “No preview image” for the game. The HTML had a title but no social metadata and the asset path returned 404. The artwork lived outside the served directory. GitHub repository settings only affect repository links.

Memory and stored-fix searches for “og:image missing social preview Blink” found no applicable repair. The ranger preview script finding concerns terminal file previews. Verify the actual game response and the image it names.

The regression test failed on og:image as expected. Truncating the Node test stream with head also caused EPIPE. Use the full TAP stream for verification.

The existing Bloodstack project still rejected Git connection for blood-stack/bloodstack-site. Its production aliases include bloodstack.dev. Use the site's documented committed archive deployment and verify the public bytes separately. Automatic deployment remains unavailable.

The site privacy gate flagged four IP address candidates before publication. Inspect their provenance before proceeding.

The privacy lookup returned unrelated browser storage guidance. The site's routing plan documented the unchanged public DNS addresses. The exact four-file publication passed the scoped privacy check.

Resolved by adding static Open Graph and Twitter tags and publishing the PNG with the game. Blink read the same 850,852-byte PNG from local and public pages after deployment. The new regression test passed. Run node scripts/check-preview.mjs to verify both tags and the published bytes after future releases.
