"""Geluidseffecten, zelf gesynthetiseerd (numpy) dus rechtenvrij.

whoosh  - bij elke scènewissel (filtered noise sweep)
pop     - bij een keyword in de ondertitel
impact  - bij de hook en bij schrikmomenten (lage dreun + klap)
riser   - spanning opbouwen vlak voor de twist
sting   - 'dun-dun-DUUN' op het twist-woord
"""
import numpy as np

SR = 48000
_rng = np.random.default_rng(1234)


def _t(sec):
    return np.arange(int(sec * SR)) / SR


def _lowpass(x, a):
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):  # eenvoudige 1-pole; korte signalen dus snel genoeg
        acc += a * (v - acc)
        y[i] = acc
    return y


def whoosh(dur=0.32):
    t = _t(dur)
    n = _rng.standard_normal(len(t))
    # sweep: filter opent en sluit
    a = 0.02 + 0.35 * np.sin(np.pi * t / dur) ** 2
    y = np.empty_like(n)
    acc = 0.0
    for i in range(len(n)):
        acc += a[i] * (n[i] - acc)
        y[i] = acc
    env = np.sin(np.pi * t / dur) ** 1.5
    return 0.9 * y * env / (np.abs(y).max() + 1e-9)


def pop(dur=0.09):
    t = _t(dur)
    f = 900 * np.exp(-t * 30) + 380
    ph = 2 * np.pi * np.cumsum(f) / SR
    return 0.7 * np.sin(ph) * np.exp(-t * 38)


def impact(dur=0.9):
    t = _t(dur)
    f = 110 * np.exp(-t * 6) + 38
    ph = 2 * np.pi * np.cumsum(f) / SR
    boom = np.sin(ph) * np.exp(-t * 4.5)
    clap = _lowpass(_rng.standard_normal(len(t)), 0.5) * np.exp(-t * 28)
    return 0.95 * np.tanh(1.6 * (boom + 0.5 * clap))


def riser(dur=1.1):
    t = _t(dur)
    f = 180 * (2 ** (3 * t / dur))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.4 * np.sin(2 * ph)
    noise = _lowpass(_rng.standard_normal(len(t)), 0.15)
    env = (t / dur) ** 2
    return 0.45 * (0.6 * tone + 0.8 * noise / (np.abs(noise).max() + 1e-9)) * env


def sting():
    def hit(freq, dur, decay):
        t = _t(dur)
        x = sum(np.sin(2 * np.pi * freq * m * t) / m for m in (1, 2, 3, 4)) + 0.5 * np.sin(2 * np.pi * freq / 2 * t)
        return np.tanh(1.4 * x) * np.exp(-t * decay)
    out = np.zeros(int(2.2 * SR))
    for at, f, d, dec in [(0.0, 146.8, 0.25, 9), (0.27, 138.6, 0.25, 9), (0.56, 123.5, 1.6, 2.2)]:
        h = hit(f, d, dec)
        i = int(at * SR)
        out[i:i + len(h)] += h
    imp = impact(0.9)
    i = int(0.56 * SR)
    out[i:i + len(imp)] += 0.6 * imp
    return 0.6 * out / np.abs(out).max()


def poof(dur=0.6):
    """Transformatie: zachte 'pfff'-wolk + omhoog glijdende 'bloop'."""
    t = _t(dur)
    noise = _lowpass(_rng.standard_normal(len(t)), 0.25) * np.exp(-t * 7)
    f = 220 * (2 ** (t * 5))
    bloop = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    sparkle = sum(np.sin(2 * np.pi * fr * t) * np.exp(-(t - d) * 18) * (t > d) for fr, d in [(1760, 0.12), (2349, 0.18), (2960, 0.24)])
    x = 0.8 * noise / (np.abs(noise).max() + 1e-9) + 0.6 * bloop + 0.18 * sparkle
    return 0.9 * x / np.abs(x).max()


MAKERS = {"poof": poof, "whoosh": whoosh, "pop": pop, "impact": impact, "riser": riser, "sting": sting}
GAIN = {"poof": 0.75, "whoosh": 0.55, "pop": 0.45, "impact": 0.8, "riser": 0.5, "sting": 0.85}


def hit(dur=0.8):
    """Documentaire-accent: zachte, diepe sub-dreun (geen cartoon-pop)."""
    t = _t(dur)
    f = 70 * np.exp(-t * 5) + 34
    ph = 2 * np.pi * np.cumsum(f) / SR
    return 0.9 * np.sin(ph) * np.exp(-t * 5.5) * np.minimum(1, t / 0.004)


MAKERS["hit"], GAIN["hit"] = hit, 0.6


def build_track(events: list[dict], duration: float) -> np.ndarray:
    track = np.zeros(int((duration + 3) * SR))
    cache = {}
    for ev in events:
        k = ev["type"]
        if k not in cache:
            cache[k] = MAKERS[k]()
        s = cache[k] * GAIN[k]
        # riser eindigt óp het moment, de rest begint erop
        start = ev["t"] - (len(s) / SR if k == "riser" else 0)
        i = max(0, int(start * SR))
        track[i:i + len(s)] += s[: len(track) - i]
    return track[: int(duration * SR)]
