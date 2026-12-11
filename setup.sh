#!/usr/bin/env bash
# Eenmalige installatie van alle (gratis) tools en modellen.
# Gebruik: ./setup.sh [--whisper-npm-mirror]
set -euo pipefail
cd "$(dirname "$0")"

echo "== Python-pakketten"
python3 -m pip install -q -r requirements.txt

echo "== ffmpeg / node"
command -v ffmpeg >/dev/null || { echo "Installeer ffmpeg (bv. apt install ffmpeg / brew install ffmpeg)"; exit 1; }
command -v node >/dev/null || { echo "Installeer Node.js 18+"; exit 1; }
if ! node -e "require('playwright')" 2>/dev/null; then
  echo "== Playwright + Chromium"
  npm install --no-save playwright && npx playwright install chromium
fi

mkdir -p models
echo "== Piper-stemmen (fallback-TTS, lokaal)"
for v in en_US-ryan-high en_GB-northern_english_male-medium en_GB-jenny_dioco-medium en_US-kristin-medium \
         es_MX-claude-high es_MX-ald-medium es_ES-sharvard-medium es_AR-daniela-high; do
  if [ ! -f "models/vits-piper-$v/$v.onnx" ]; then
    curl -fsSL "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-$v.tar.bz2" | tar xj -C models
    echo "   $v"
  fi
done
echo "== Kokoro (natuurlijke stemmen, o.a. 'Pepe Learns English'; Apache-2.0, GitHub-release van kokoro-onnx)"
mkdir -p models/kokoro
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -f "models/kokoro/$f" ] || curl -fsSL -o "models/kokoro/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
echo "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5  models/kokoro/kokoro-v1.0.onnx
bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d  models/kokoro/voices-v1.0.bin" | sha256sum -c --quiet
echo "== Rhubarb Lip Sync 1.14.0 (mondvormen per frame, MIT, GitHub-release)"
if [ ! -x models/rhubarb/Rhubarb-Lip-Sync-1.14.0-Linux/rhubarb ]; then
  mkdir -p models/rhubarb
  curl -fsSL -o /tmp/rhubarb.zip "https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v1.14.0/Rhubarb-Lip-Sync-1.14.0-Linux.zip"
  (cd models/rhubarb && unzip -oq /tmp/rhubarb.zip) && rm -f /tmp/rhubarb.zip
fi

if [ "${1:-}" = "--whisper-npm-mirror" ] && [ ! -f models/faster-whisper-small/model.bin ]; then
  echo "== Whisper small (CTranslate2) via npm-mirror (voor omgevingen zonder Hugging Face)"
  tmp=$(mktemp -d); W=models/faster-whisper-small; mkdir -p "$W"
  for p in 0 1 2 3; do
    curl -fsSL "https://registry.npmjs.org/@skillninja/shortmovie-telop-model-p$p/-/shortmovie-telop-model-p$p-1.0.0.tgz" | tar xz -C "$tmp" --transform "s|^package|p$p|"
  done
  cat "$tmp"/p0/model.bin.part0 "$tmp"/p1/model.bin.part1 "$tmp"/p2/model.bin.part2 "$tmp"/p3/model.bin.part3 > "$W/model.bin"
  cp "$tmp"/p0/{config.json,tokenizer.json,vocabulary.json,preprocessor_config.json} "$W/"
  echo "ca732cb1379efc49417d028465f543d83a39de2c61f3027678de103dc404ce73  $W/model.bin" | sha256sum -c -
  rm -rf "$tmp"
else
  echo "== Whisper: faster-whisper downloadt 'small' automatisch bij de eerste run (of gebruik --whisper-npm-mirror)"
fi
echo "Klaar. Test: python make_video.py videos/video_01"
