#!/usr/bin/env python3
"""Phase 7: asset manifest. All 3D assets are procedural (built in code at render time), so 'generating' them
means writing the manifests that document what exists: characters, environments, animation clips, graphics,
music cues and sound effects, with their licence (all original). Usage: python scripts/generate-assets.py episode-001
"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fo import FO, episode as E

ep = sys.argv[1] if len(sys.argv) > 1 else "episode-001"
d = Path(E.load(ep)["_dir"]) / "assets"
src = FO / "src"
chars = re.findall(r"^\s{2}(\w+):\s*\{", (src / "components" / "characters.js").read_text(), re.M)
clips = re.findall(r"^\s{2}(\w+): \(t, c\)", (src / "components" / "actions.js").read_text(), re.M)
sets = re.findall(r"export function (build\w+)", "".join(p.read_text() for p in (src / "scenes").glob("sets_*.js")))
gfx = sorted(set(re.findall(r'case "(\w+)"', (src / "graphics" / "overlay.js").read_text())))
sfx = sorted(p.stem for p in (d / "sound-effects").glob("*.wav") if p.stem != "sfx")
man = {
    "characters": {"ids": chars, "source": "src/components/characters.js + rig.js (procedural rig, generic designs, no likenesses)"},
    "environments": {"builders": sets, "source": "src/scenes/sets_*.js (procedural geometry + canvas textures)"},
    "animations": {"clips": clips, "source": "src/components/actions.js (procedural keyframe-free clips)"},
    "graphics": {"overlay_types": gfx, "source": "src/graphics/overlay.js (HTML/CSS, fonts: Anton/Oswald/Inter, OFL)"},
    "music": {"file": "music/score.wav", "source": "scripts/generate-audio.py (numpy synthesis, original)"},
    "sound-effects": {"types": sfx, "source": "scripts/generate-audio.py (numpy synthesis, original)"},
    "voiceover": {"files": "voiceover/beat_NNN.wav, voiceover.wav", "source": "Kokoro-82M v1.0 (Apache-2.0) via sherpa-onnx"},
    "licence": "All visual/audio assets are original to this project. Third-party code/fonts: see README.md.",
}
for k, v in man.items():
    if isinstance(v, dict):
        (d / k).mkdir(parents=True, exist_ok=True)
        (d / k / "manifest.json").write_text(json.dumps(v, indent=1))
(d / "manifest.json").write_text(json.dumps(man, indent=1))
print(f"  {len(chars)} characters · {len(sets)} environments · {len(clips)} clips · {len(gfx)} graphic types · {len(sfx)} sfx")
