#!/usr/bin/env bash
# One-time setup for FATE OVERRIDE (all free / open-source). Models go to ../models (shared with the Shorts studio).
set -euo pipefail
cd "$(dirname "$0")"
python3 -m pip install -q numpy sherpa-onnx faster-whisper espeakng-loader phonemizer-fork
command -v ffmpeg >/dev/null || { echo "install ffmpeg"; exit 1; }
node -e "require('playwright')" 2>/dev/null || { npm install --no-save playwright && npx playwright install chromium; }
M=../models; mkdir -p "$M"
if [ ! -f "$M/kokoro-multi-lang-v1_0/model.onnx" ]; then
  echo "== Kokoro-82M v1.0 (Apache-2.0) from the sherpa-onnx GitHub releases"
  curl -fsSL https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2 | tar xj -C "$M"
fi
if [ ! -f "$M/faster-whisper-small/model.bin" ]; then
  echo "== Whisper small: run ../setup.sh --whisper-npm-mirror (no Hugging Face) or let faster-whisper download it"
fi
echo "ready: python3 scripts/produce.py episode-001"
