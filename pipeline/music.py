"""Achtergrondmuziek: zelf gegenereerd (numpy-synth), dus 100% gratis en rechtenvrij.

Moods: 'mysterious' (A-mineur, sluipende pizzicato), 'playful' (C-majeur, huppelend).
"""
import sys
import wave
from pathlib import Path

import numpy as np

SR = 48000

MOODS = {
    # bpm, akkoorden (MIDI-grondtonen + type), melodie-toonladder
    "mysterious": {"bpm": 96, "chords": [(57, "m"), (53, "M"), (55, "M"), (52, "M")],
                   "scale": [69, 71, 72, 74, 76, 77, 80, 81], "seed": 7},
    "playful": {"bpm": 112, "chords": [(60, "M"), (57, "m"), (53, "M"), (55, "M")],
                "scale": [72, 74, 76, 77, 79, 81, 83, 84], "seed": 3},
}


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def env(n, a=0.005, d=0.25):
    t = np.arange(n) / SR
    e = np.minimum(1, t / a) * np.exp(-t / d)
    return e


def pluck(freq, dur, d=0.22):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(4 * np.pi * freq * t) + 0.12 * np.sin(6 * np.pi * freq * t)
    return x * env(n, 0.004, d)


def pad(freqs, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t) for f in freqs)
    fade = np.minimum(1, np.minimum(t / 0.4, (dur - t) / 0.4))
    return x * fade / len(freqs)


def generate(seconds: float, mood: str, out: Path) -> Path:
    cfg = MOODS.get(mood, MOODS["mysterious"])
    rng = np.random.default_rng(cfg["seed"])
    beat = 60 / cfg["bpm"]
    bar = beat * 4
    total = int((seconds + 1) * SR)
    mix = np.zeros(total + SR * 2)

    def add(sig, at):
        i = int(at * SR)
        j = min(len(mix), i + len(sig))
        mix[i:j] += sig[: j - i]

    t, ci = 0.0, 0
    while t < seconds + 1:
        root, kind = cfg["chords"][ci % len(cfg["chords"])]
        third = 3 if kind == "m" else 4
        add(0.10 * pad([mtof(root - 12), mtof(root - 12 + third), mtof(root - 5)], bar), t)
        for b in range(4):  # bas op elke tel
            add(0.22 * pluck(mtof(root - 24), beat * 0.9, 0.18), t + b * beat)
        for s in range(8):  # pizzicato melodie op achtsten, met rusten
            if rng.random() < 0.62:
                note = cfg["scale"][rng.integers(0, len(cfg["scale"]))]
                add(0.13 * pluck(mtof(note), beat * 0.6, 0.12), t + s * beat / 2)
        t += bar
        ci += 1

    mix = mix[:total]
    # zachte galm (simpele feedback-delay)
    d = int(0.21 * SR)
    for _ in range(3):
        mix[d:] += 0.28 * mix[:-d]
    mix /= max(1e-6, np.abs(mix).max()) / 0.8
    fade = int(1.2 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    pcm = (mix * 32767).astype(np.int16)
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    return out


if __name__ == "__main__":
    generate(float(sys.argv[1]), sys.argv[2], Path(sys.argv[3]))
