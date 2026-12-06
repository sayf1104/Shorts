#!/usr/bin/env bash
# Phase 12: full frame render (graphics + CLEAN frames from the same render). Resumable: re-run to continue.
#   scripts/render-final.sh episode-001 [workers]
set -e
cd "$(dirname "$0")/.."
EP=${1:-episode-001}; W=${2:-4}
OUT=episodes/$EP/renders/frames
until node scripts/render.js episodes/$EP/timeline.json "$OUT" --workers "$W" --clean --resume; do
  echo "render crashed, resuming in 5 s"; sleep 5
done
echo DONE > "$OUT/DONE"
