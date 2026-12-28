# Changelog

## Blood 0.0.26

- Pin the bullet compiler to Blood 0.0.26 and refresh the locked Blood packages.
- Re-encode `sky.webp` at quality 87 (method 6, 2.4 KB gzip smaller, SSIM 0.996 vs the previous encode) so the 0.0.26 wasm growth keeps the 22-file web bundle under the 1 MB gzip budget.
