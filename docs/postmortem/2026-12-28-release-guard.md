# Bullet release guard

The publisher stopped before copying any files because another update had changed the site HTML and added social-preview.png. Production stayed online. The lookup for “pending site game changes concurrent edits” matched ext-stale-patch-context. Preserve the new metadata, check the committed site and retry on a clean game directory.

The first production comparison reported an HTML mismatch after Vercel returned Ready. Check the alias and served bytes before reporting success.

The publisher passed in an isolated checkout. Site commit 42ffc24 retained the committed preview from a6a37cf alongside the updated game. The production alias resolved to the new deployment. The HTML mismatch cleared without another upload. Its precise cause is unknown. Two subsequent comparisons matched all 16 files. Chrome passed desktop and four touch viewports on production. No new general guidance is needed.
