# Bullet favicon and in-game logo: Gemini design handoff

Paste `01-bullet-favicon-prompt.md` into Gemini (Nano Banana / image + reasoning mode) as one message, and attach files `02`–`09` from the same folder.

## 1. Question

Which single logo mark should become Bullet's browser favicon and the wordmark used inside the game, and in which direction: heavy sniper round with a blood accent (A), red-eclipse disc with bone ring (B), or scope-reticle bolt hybrid (C)?

## 2. Constraints

- Brand: "Bullet" is a first-person rooftop sniper game. Player fires a bolt-action rifle at five infected closing on a rooftop in a scorched valley under a red eclipse. Every lethal shot replays in slow motion with the camera following the brass projectile.
- Tone named by the owner: badass, heavy, sniper. A small amount of blood is required; gore and photoreal meat are not.
- Must read at 16 × 16 CSS pixels on both a white tab bar and a dark tab bar.
- Must work as a flat icon: 3 colours maximum in the small variant, no gradients, no photoreal textures, no text inside the 16 px form.
- Must not read as "target practice" app, camera app, red-dot sight product, or an eclipse-weather app. A scope ring alone is a collision with those categories.
- Must not depend on CSS effects. The current icon grammar is a flat glyph in `#f33323` with a glow added by CSS only in the HUD.
- Blood must be a deliberate accent that still reads when the mark is 32 px, not a random spatter blob that turns to mud at 16 px.
- Deliver mark geometry, not a mockup in a scene. No 3D renders, no perspective, no lighting bolt. The icon is a 2D glyph.

## 3. Current setup

Measured 2026-12-28 15:49 EST, repo `blood-stack/bullet` at `b1962bd` (branch `main`).

| Asset | Current state | Evidence |
|---|---|---|
| Browser favicon | Deliberately blank: `<link rel="icon" href="data:,">` | `web/index.html` line 19 |
| Web app manifest / maskable icons | None | no `manifest` reference in `web/index.html` |
| Apple touch icon | None | no `apple-touch-icon` in `web/index.html` |
| In-game logo or wordmark | None anywhere in the repo | repo-wide search for favicon/icon/logo found only the blank line above |
| Link preview art | `assets/social-preview.png`, 1280 × 640 RGB PNG | `file` on the asset, 850,852 bytes |
| Tab theme colour | `#0c0505` | `<meta name="theme-color">` |

Colour tokens copied from `web/style.css` (measured WCAG contrast, computed fresh):

| Token | Hex | Role | Contrast on `#0c0505` |
|---|---|---|---|
| `--bone` | `#f6d1a1` | primary text and hairline | 14.00 : 1 |
| `--hot` | `#f33323` | infected eyes, remaining-kill pips, fire | 5.11 : 1 |
| background | `#0c0505` | page and tab plate | — |
| panel | `#1b0808` → `#0a0303` | HUD/menu gradient | `--bone` 13.42 : 1, `--hot` 4.89 : 1 |

Cross-surface checks that drive the design problem:

| Mark colour | On white tab (`#ffffff`) | On dark tab (`#0c0505`) |
|---|---|---|
| `#f33323` only | 3.96 : 1, fails small-glyph comfort | 5.11 : 1, fine |
| `#0c0505` silhouette | 20.20 : 1, fine | invisible |
| `#f6d1a1` element | 1.35 : 1, weak | 14.00 : 1, fine |

Consequence: a single-colour red bolt disappears into the light tab bar and a single-colour bone bolt disappears into the dark one. The mark needs its own two-colour plate or a bone outline, and that is part of the design question.

Existing art palette, sampled from `assets/social-preview.png` (8-colour median cut): `#110708` 30.7%, `#401a13` 29.6%, `#9e5740` 17.0%, `#280b08` 12.4%. The shipped art is dark, desaturated brown-red. A saturated `#f33323` glyph will pop away from that art, which is acceptable for a favicon but should be an explicit choice for the in-game wordmark.

Unverified: how the icon renders in Chrome, Safari and Firefox tab bars on this machine, and whether a 16 px blood accent survives. Only real renders can settle those.

## 4. Files to attach for context

Attachment set: [/tmp/web-handoff-bullet-favicon-KHUIvN](/tmp/web-handoff-bullet-favicon-KHUIvN) (prompt is file `01`).

1. `01-bullet-favicon-prompt.md` — this handoff as one megaprompt.
2. `02-menu-red.png` — the live in-game pause/settings menu with the current dark-red panel and typography; the wordmark must sit in this chrome.
3. `03-hud-red-default.png` — live HUD with kill pips, reticle and scope frame; shows the actual icon and line-weight language.
4. `04-social-preview.png` — the 1280 × 640 brand image used in link previews; existing art direction.
5. `05-scope.jpg` — the 8 × scope view; the game's signature image and the reason to avoid a plain scope ring.
6. `06-bolt.png` — a capture of the brass projectile the replay camera follows; the literal subject of direction A.
7. `07-index.html` — head tags and the current blank favicon line.
8. `08-style.css` — colour tokens, HUD glow and panel gradients.
9. `09-README.md` — game description, tone and the "follow the bullet" premise.

## 5. What to calculate

- Minimum usable stroke width: at 16 px a glyph stroke needs to be at least 1.5 device pixels, so every element must be at least 9 percent of the icon width. Show which elements violate that.
- Negative space: gap between the blood accent and the bolt body must be at least 1 px at 16 px, else they merge.
- Contrast: any proposed mark must clear 3 : 1 against both `#ffffff` and `#0c0505` tab backgrounds, or carry an explicit plate/outline that does.
- Maskable safe zone: for a 512 px maskable icon the guaranteed visible area is a circle of 409.6 px diameter centred in the square. Keep the mark inside it and keep the outer 10 percent as bleed.
- Apple touch 180 px: no transparency, so the plate colour must be part of the design.

## 6. Ask

1. Give three distinct directions with a one-line rationale each: (A) heavy sniper round with a blood accent, (B) red-eclipse disc with a bone ring, (C) scope-reticle bolt hybrid. Add a fourth only if it clearly beats all three.
2. For each direction, describe the flat glyph as geometry only: what shapes, what overlaps, what negative space, and the exact colours from the table above. Provide real SVG markup for the 16 px-optimised variant.
3. Render each direction at 16, 32, 64 and 512 px and place each size on both `#ffffff` and `#202124` backgrounds. State which direction you would ship.
4. For the chosen direction, say exactly where the blood accent sits and prove it still reads at 32 px. If it fails at 16 px, give the reduced form that drops it and the threshold where bleeding back in is safe.
5. Produce the three delivery files as descriptions plus SVG: `favicon.svg` (crisp any size), `icon-512.png` layout (full-bleed plate, safe zone respected), `apple-touch-icon.png` 180 px opaque layout. Also give a maskable 512 layout with the safe-zone circle drawn on the proof sheet.
6. Propose one in-game wordmark lockup for the pause menu: mark plus "BULLET" in condensed uppercase, sized relative to the existing panel typography, and say what line weight the mark needs so it does not out-shout the menu labels.
7. Name the direction you would reject and the concrete reason, and name one direction we did not list that you considered and dropped.
8. Mark every claim about real browser rendering as unverified. Do not fill gaps from memory about how Chrome or Safari crops icons.

## 7. Falsifier

Which single measured number would have to be wrong for your recommendation to fail? The intended falsifier is: if the chosen mark's blood accent merges with the bolt body at 16 px, the recommendation is void and the reduced form is the real answer.

## 8. Reuse boundaries

This doc records a design decision at `b1962bd`, 2026-12-28. Append a new dated snapshot section if the game palette or menu chrome changes; start a new file if the decision moves from "choose a mark" to "build the icon set". Never let this doc carry secrets, account data or private context; it is public-safe aggregate only.

## 2026-12-28 build snapshot

Direction A shipped: the heavy sniper round with a deliberate blood drop on a `#0c0505` plate. The owner supplied [the logo sheet](../assets/logo-set.png) with target sizes for the browser tab, maskable 512 px icon, 180 px Apple touch icon and the pause-menu wordmark. The mark now lives in `web/favicon.svg` with a maskable SVG and a 180 px Apple touch PNG. The 45-degree blood drop is larger and the bullet is heavier. The top-left BULLET wordmark is the Settings button; the pause menu shows a larger 240 × 80 textured lockup.

The 16 px proof keeps the drop as a solid red pixel cluster. Browser-tab chrome and OS home-screen rendering remain unverified on physical devices.

