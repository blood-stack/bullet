#!/usr/bin/env bash
# Regenerate Bullet's favicon and app icons from web/favicon.svg.
#
# Usage:
#   scripts/icons.sh                 # write the PNG set used by the game
#   scripts/icons.sh --dry-run       # print the commands without writing
#   scripts/icons.sh --help
#
# Requires ImageMagick's `convert`. The SVG is the source of truth; rerun this
# after changing its plate, bullet or blood-drop geometry.
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
source_svg="$root/web/favicon.svg"
dry_run=false

usage() {
  cat <<'EOF'
Usage: scripts/icons.sh [--dry-run] [--help]

Regenerate web/favicon-16.png, web/favicon-32.png, web/apple-touch-icon.png,
web/icon-192.png and web/icon-maskable-512.png from web/favicon.svg.

Options:
  --dry-run   Print the conversion commands without writing files.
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

run() {
  if $dry_run; then
    printf '+'
    printf ' %q' "$@"
    printf '\n'
  else
    "$@"
  fi
}

# Full-bleed maskable plate: the sheet keeps the mark inside the safe circle.
sed 's/rx="96"/rx="0"/' "$source_svg" > "$tmp/maskable.svg"
# Apple touch keeps a 180 px opaque plate with 70 percent artwork (126 px).
sed 's/<g id="mark">/<g id="mark" transform="translate(256 256) scale(.7) translate(-256 -256)">/' \
  "$source_svg" > "$tmp/apple.svg"

run convert -background none "$source_svg" -resize 16x16 -colors 8 -type palette "$root/web/favicon-16.png"
run convert -background none "$source_svg" -resize 32x32 -colors 8 -type palette "$root/web/favicon-32.png"
run convert -background '#0c0505' "$tmp/apple.svg" -resize 180x180 -colors 8 -type palette "$root/web/apple-touch-icon.png"
run convert -background none "$source_svg" -resize 192x192 -colors 8 -type palette "$root/web/icon-192.png"
run convert -background none "$tmp/maskable.svg" -resize 512x512 -colors 8 -type palette "$root/web/icon-maskable-512.png"

if $dry_run; then
  echo "icons.sh: dry run; no files written" >&2
else
  echo "icons.sh: regenerated 5 PNG icons from web/favicon.svg"
fi
