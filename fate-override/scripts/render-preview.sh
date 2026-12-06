#!/usr/bin/env bash
# Phase 11: low-cost preview. Renders every Nth frame (default: one frame per second) and builds contact sheets.
#   scripts/render-preview.sh episode-001 [step]
set -e
cd "$(dirname "$0")/.."
EP=${1:-episode-001}; STEP=${2:-30}
OUT=episodes/$EP/renders/preview
node scripts/render.js episodes/$EP/timeline.json "$OUT" --workers 4 --step "$STEP" --resume
ls "$OUT"/full/f_*.jpg | split -l 48 - "$OUT/list_"
for l in "$OUT"/list_*; do
  ffmpeg -loglevel error -y -f concat -safe 0 -i <(sed "s|^|file '$PWD/|;s|$|'|" "$l") -vf "scale=320:180,tile=6x8" -frames:v 1 "$OUT/sheet_${l##*_}.jpg"
done
rm -f "$OUT"/list_*
echo "contact sheets: $OUT/sheet_*.jpg"
