# Bullet scene assets

The game ships four visual files and two optional recordings. The table links the source art and describes how to reproduce the files when an asset changes. All art below is offered under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The game makes no third-party asset requests.

| Source | Use in Bullet |
|---|---|
| 3DAssets.dev [Marksman Rifle and Bipod](https://3dassets.dev/assets/fps-survival-forest-outpost-weapon-marksman-rifle-e20c7bc2) | Receiver, barrel, stock and moving bolt. Blood builds the optic, hands and ejecting brass. |
| Mint [Scary Monster Creature](https://mint.gg/free-3d-models/scary-monster-creature) and [Shambling Zombie Character](https://mint.gg/free-3d-models/shambling-zombie-character) | Two infected silhouettes. The converter aligns both heads to the game's hit volumes and produces two detail levels each. |
| Mint [Destroyed Building Ruins](https://mint.gg/free-3d-models/destroyed-building-ruins), [Ruined Gothic Abbey](https://mint.gg/free-3d-models/ruined-gothic-abbey) and [Wrecked Crashed Car](https://mint.gg/free-3d-models/wrecked-crashed-car) | Structures and wrecks outside the firing lane. The two solid cover positions use Blood geometry. |
| Mint [Gravel Pile](https://mint.gg/free-3d-models/gravel-pile) and [Volcanic Lava Rock](https://mint.gg/free-3d-models/volcanic-lava-rock) | Instanced rubble and stones around the heightfield and valley floor. |
| Poly Haven [Burned Ground 01](https://polyhaven.com/a/burned_ground_01), [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02) and [Broken Wall](https://polyhaven.com/a/broken_wall) | Diffuse colours and surface normals for scorched terrain, worn steel, stone and concrete. |
| Poly Haven [Kloppenheim 06 Pure Sky](https://polyhaven.com/a/kloppenheim_06_puresky) | The upper half of a tonemapped cloud panorama. The shader adds crimson light, haze and the eclipse. |

## Rebuild the art

Ordinary game builds use the committed files. To regenerate them from the Bullet root, use Node 22, npm and curl. The optional converters and downloads go into the ignored output directory. The first conversion requires network access. Later runs can use the verified cache.

```sh
npm install --prefix output/converter --ignore-scripts --no-audit --no-fund meshoptimizer@1.3.0 sharp@0.34.5
env NODE_PATH=./output/converter/node_modules node scripts/pack.cjs output/sources
pnpm test
```

The converter only handles the pinned GLBs. It checks every source against [the SHA-256 manifest](../scripts/sources.sha256) before conversion. Review both the licence and the mesh layout if a source changes. Reject an unexpected hash until that review is complete.

| File | Contents | Bytes |
|---|---|---:|
| ruins.bin | Gzip-compressed BLT1 mesh groups with local indices, quantized positions, UVs, normals and material IDs | 481,332 |
| surfaces.webp | Eight 512 × 512 diffuse layers | 259,340 |
| normals.webp | Eight 384 × 384 normal layers | 51,106 |
| sky.webp | 3,072 × 768 cloud panorama | 80,168 |

The two close models use 8,100 and 6,400 triangles. Distant versions use 1,448 and 1,450. The rifle and bolt use 6,068 triangles before the optic. Blood validates the decompressed groups, populates the shared scene buffers and culls instances. WebGL uploads the buffers once. Visible bodies use the simulation's stride and impact clocks for motion. The original mesh-only initializer remains available to the native fixture.

## Sound effects

Both recordings use [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The game fetches them locally on first unmute. If a recording fails to load, gameplay and synthesized weapon sounds continue.

- `wind.mp3` uses [Wind by felix.blume](https://github.com/Muges/ambientsounds#sounds). The first 19 seconds are low-pass filtered at 850 Hz and mixed to mono. A two-second equal-power overlap joins the end to the beginning. The 17-second loop uses 16 kHz MP3 at 24 kbps.
- `impact.mp3` layers Kenney’s [Impact Sounds](https://github.com/Boyquotes/kenney-impact-sounds-for-godot/tree/999dd1684873f8b020a3aa5b26e713da21688924/addons/kenney%20impact%20sounds) clips `impact_punch_heavy_000` and `impact_soft_heavy_000`. The soft hit plays at 75% speed with a 43 ms delay. The mix uses 24 kHz mono MP3 at 80 kbps. Headshots play the mix slower and louder than body hits.

## Brand mark and app icons

The 2026-12-28 sheet [logo-set.png](../assets/logo-set.png) and the Astra high [raster proof](../assets/logo-proof.png) define the shipped mark: a heavy bone sniper round with a large 45-degree blood drop on a `#0c0505` plate. It is a flat three-colour glyph, so it stays legible when a browser draws it at 16 pixels. The SVG is the source of truth; `scripts/icons.sh` regenerates the 180 px Apple touch raster with ImageMagick.

| File | Use |
|---|---|
| `web/favicon.svg` | Scalable browser tab icon with the rounded plate and the 45-degree blood drop |
| `web/icon-maskable.svg` | Full-bleed maskable icon inside the 409.6 px safe circle |
| `web/apple-touch-icon.png` | 180 px opaque iOS icon, 70 percent artwork inside the plate |
| `web/logo.svg` | Textured wordmark for the top-left Settings button and the pause menu |
| `web/index.html` | Inline [GitHub mark from Simple Icons](https://github.com/simple-icons/simple-icons/blob/develop/icons/github.svg) ([CC0](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md)) for the Blood Stack organization link |

The top-left BULLET wordmark opens Settings. On short screens the menu shows the same wordmark at up to 110 px wide. The larger SVG set keeps the whole game under the 1 MB gzip guard, so the raster size ladder is not shipped. Browsers that need a raster app icon use the 180 px Apple touch PNG.

The wordmark letterforms are outlines from [Anton](https://github.com/googlefonts/AntonFont), licensed under the [SIL Open Font License 1.1](anton-ofl.txt). The outlines are baked into the SVG, so the game loads no font at runtime and makes no third-party asset request.

```sh
scripts/icons.sh
scripts/icons.sh --dry-run
```

