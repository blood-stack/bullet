# Bullet credits

Show “Part of bloodstack by Kevin Mok” below the wordmark and in Settings.
The name and GitHub mark link to the blood-stack organization. Kevin Mok
links to his portfolio. The final request superseded the separate showcase
link and language credit. Preserve the concurrent title and homepage work
and nine unrelated untracked site files. Bullet started clean.

## Progress and verification

- [x] Test the credit text, destinations, GitHub mark and new tabs in tests/boot.mjs. The old text failed the new assertion. All five boot tests then passed.
- [x] Share the HTML with Settings through controls.js. Keep the aiming lane clear and allow the byline to wrap in style.css.
- [x] In Chrome, follow both links by touch and keyboard from play and Settings, then resume. The shot count stayed at zero and five targets remained. See the [check notes](../docs/postmortem/2026-12-28-credit-link-check.md).
- [x] Run `node scripts/publish.mjs` and refresh the edited HTML and CSS after the wording change. Final `pnpm test` passed all 23 tests with digest 711762760 and 998,610 gzip bytes.
- [x] Compare `node --test plans/prototype-checks/*.test.mjs` before and after copying. Both runs passed 23 of 25. The two existing failures expect four rounds and a direct Blink viewer import.

## Release review

**feat: link bloodstack and Kevin Mok in Bullet** changes only presentation.
Chrome showed no credit overlap or Settings scrolling at 320×568, 390×844,
568×320, 844×390, 768×1024, 1280×720 and 1440×900. The preview answered
HTTP 200 over Tailscale. No physical phone test.

After pushing both revisions, check the Ready production SHA, run
`node scripts/publish.mjs --verify` and repeat the link checks live.
Revert the scoped game and site commits together to roll back.
