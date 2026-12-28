#!/usr/bin/env bash
# Regenerate Bullet's raster Apple touch icon from web/favicon.svg.
#
# Usage:
#   scripts/icons.sh                 # write web/apple-touch-icon.png
#   scripts/icons.sh --dry-run       # print the command without writing
#   scripts/icons.sh --help
#
# The scalable SVG favicon and maskable SVG are the shipped browser and app
# icons. iOS still needs an opaque 180 px PNG, so only that raster is generated.
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
source_svg="$root/web/favicon.svg"
dry_run=false

usage() {
  cat <<'EOF'
Usage: scripts/icons.sh [--dry-run] [--help]

Regenerate web/apple-touch-icon.png from web/favicon.svg.

Options:
  --dry-run   Print the conversion command without writing the file.
  --help      Show this help and exit.
EOF
}

for arg in "$@"; do
  case "$arg" in
    --dry-run) dry_run=true ;;
    -h|--help) usage; exit 0 ;;
    *) echo "icons.sh: unknown option: $arg (try --help)" >&2; exit 2 ;;
  esac
done

if ! command -v convert >/dev/null 2>&1; then
  echo "icons.sh: ImageMagick convert is required (install imagemagick)" >&2
  exit 3
fi
if [[ ! -r "$source_svg" ]]; then
  echo "icons.sh: missing or unreadable source: $source_svg" >&2
  exit 2
fi

tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT

# Apple touch keeps an opaque plate with 70 percent artwork inside it.
sed 's/<g id="mark">/<g id="mark" transform="translate(256 256) scale(.7) translate(-256 -256)">/' \
  "$source_svg" > "$tmp/apple.svg"

if $dry_run; then
  printf '+ convert -background "#0c0505" %q -resize 180x180 -colors 8 -type palette %q\n' \
    "$tmp/apple.svg" "$root/web/apple-touch-icon.png"
  echo "icons.sh: dry run; no file written" >&2
else
  convert -background '#0c0505' "$tmp/apple.svg" -resize 180x180 -colors 8 -type palette \
    "$root/web/apple-touch-icon.png"
  echo "icons.sh: regenerated web/apple-touch-icon.png"
fi
