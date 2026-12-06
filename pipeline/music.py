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
    "mysterious": {"bpm": 118, "chords": [(57, "m"), (53, "M"), (55, "M"), (52, "M")],
                   "scale": [69, 71, 72, 74, 76, 77, 80, 81], "seed": 7},
    "playful": {"bpm": 124, "chords": [(60, "M"), (57, "m"), (53, "M"), (55, "M")],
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


def kick(dur=0.35):
    t = np.arange(int(dur * SR)) / SR
    f = 120 * np.exp(-t * 25) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def hat(dur=0.05, rng=None):
    n = int(dur * SR)
    x = (rng or np.random.default_rng(0)).standard_normal(n)
    x = np.diff(x, prepend=0)  # grof hoogdoorlaat
    return x * np.exp(-np.arange(n) / SR * 90)


def snare(dur=0.2, rng=None):
    t = np.arange(int(dur * SR)) / SR
    x = (rng or np.random.default_rng(1)).standard_normal(len(t)) * np.exp(-t * 22)
    return 0.7 * x + 0.5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30)


def generate(seconds: float, mood: str, out: Path, energy: bool = True, mutes=()) -> Path:
    """energy: drums erbij (tempo/drive voor retentie). mutes: [(t0, t1)] stiltes, bv. de 'drop' vóór de twist."""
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
        if energy:
            for b in range(4):
                add(0.32 * kick(), t + b * beat) if b in (0, 2) else add(0.16 * snare(rng=rng), t + b * beat)
            for s in range(8):
                add(0.05 * hat(rng=rng) * (1.0 if s % 2 else 0.6), t + s * beat / 2)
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
    for t0, t1 in mutes:  # korte fades zodat het niet klikt
        i0, i1 = int(t0 * SR), min(len(mix), int(t1 * SR))
        f = int(0.04 * SR)
        if i1 > i0:
            mix[i0:i1] = 0
            mix[max(0, i0 - f):i0] *= np.linspace(1, 0, min(f, i0))
            if i1 < len(mix):
                k = min(f, len(mix) - i1)
                mix[i1:i1 + k] *= np.linspace(0, 1, k)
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
