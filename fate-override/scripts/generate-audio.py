#!/usr/bin/env python3
"""Phase 10: original procedural score + synthesized sound effects + mix (all numpy, no samples, no licences).

Inputs : episodes/<ep>/audio-cues.json (music cues + sfx from the real narration timing),
         assets/voiceover/voiceover.wav
Outputs: assets/music/score.wav, assets/sound-effects/sfx.wav (+ one wav per effect type),
         renders/mix_raw.wav, renders/mix.wav (two-pass loudnorm to -14 LUFS + lookahead true-peak limiter at -3.0 dBTP, so the AAC master stays under -1 dBTP)
Usage  : python scripts/generate-audio.py episode-001
"""
import json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fo import SR, episode as E

rng = np.random.default_rng(1104)


# ---------------------------------------------------------------- basic dsp
def T(d):
    return np.arange(int(d * SR)) / SR


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def adsr(n, a=0.005, d=0.1, s=0.6, r=0.1):
    e = np.ones(n) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n); e[:na] = np.linspace(0, 1, na)
    nd = min(nd, n - na); e[na:na + nd] = np.linspace(1, s, nd)
    if nr and n > nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lp(x, fc):
    """first-order low-pass response applied in the frequency domain (fast for long buffers)"""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    H = 1 / np.sqrt(1 + (f / fc) ** 2)
    return np.fft.irfft(X * H, len(x)).astype(np.float32)


def hp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    H = (f / fc) / np.sqrt(1 + (f / fc) ** 2)
    return np.fft.irfft(X * H, len(x)).astype(np.float32)


def bp(x, lo, hi):
    return hp(lp(x, hi), lo)


def noise(d):
    return rng.standard_normal(int(d * SR)).astype(np.float32)


def osc(f, d, kind="sine", ph=0.0):
    t = T(d)
    f = np.broadcast_to(np.asarray(f, np.float64), t.shape) if np.ndim(f) else np.full(t.shape, float(f))
    p = 2 * np.pi * np.cumsum(f) / SR + ph
    if kind == "sine":
        return np.sin(p)
    if kind == "tri":
        return 2 / np.pi * np.arcsin(np.sin(p))
    if kind == "saw":   # band-limited-ish (few harmonics)
        return sum(np.sin(k * p) / k for k in range(1, 9)) * 0.6
    if kind == "sq":
        return sum(np.sin(k * p) / k for k in range(1, 12, 2)) * 0.8
    raise ValueError(kind)


def place(buf, x, t, gain=1.0):
    i = int(t * SR)
    if i >= len(buf) or i + len(x) <= 0:
        return
    if i < 0:
        x = x[-i:]; i = 0
    n = min(len(x), len(buf) - i)
    buf[i:i + n] += x[:n] * gain


# ---------------------------------------------------------------- instruments
def kick(d=0.35, f0=120, f1=42):
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t * 28)
    return (osc(f, d) * np.exp(-t * 9) + 0.15 * noise(d) * np.exp(-t * 90)).astype(np.float32)


def snare(d=0.22):
    t = T(d)
    return (0.55 * bp(noise(d), 900, 7000) * np.exp(-t * 18) + 0.4 * osc(190, d) * np.exp(-t * 25)).astype(np.float32)


def hat(d=0.05, open_=False):
    t = T(d if not open_ else 0.25)
    return (hp(noise(len(t) / SR), 7000) * np.exp(-t * (60 if not open_ else 12))).astype(np.float32)


def tick_snd(d=0.03):
    t = T(d)
    return (bp(noise(d), 2500, 6000) * np.exp(-t * 200)).astype(np.float32)


def bass(m, d, kind="tri"):
    n = int(d * SR)
    return (osc(mtof(m), d, kind) * adsr(n, 0.005, 0.08, 0.7, 0.06)).astype(np.float32)


def pluck(m, d, bright=1.0):
    t = T(d); f = mtof(m)
    x = np.sin(2 * np.pi * f * t) + 0.4 * bright * np.sin(4 * np.pi * f * t) + 0.15 * bright * np.sin(6 * np.pi * f * t)
    return (x * np.minimum(1, t / 0.003) * np.exp(-t * 7)).astype(np.float32)


def bell(m, d):
    t = T(d); f = mtof(m)
    x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3) + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 6)
    return (x * np.minimum(1, t / 0.002) * np.exp(-t * 2.2)).astype(np.float32)


def pad(ms, d, kind="saw", cut=1400):
    n = int(d * SR)
    x = sum(osc(mtof(m) * (1 + det), d, kind) for m in ms for det in (-0.003, 0.003))
    x = lp(x.astype(np.float32), cut) / (len(ms) * 2)
    return (x * adsr(n, min(0.6, d / 3), 0.2, 1.0, min(0.6, d / 3))).astype(np.float32)


def chord(root, kind):
    return [root, root + (3 if kind == "m" else 4), root + 7]


# ---------------------------------------------------------------- chapter scores
STYLES = {
    #            bpm  progression (root, m/M)                         drums   lead      level
    "cold_open": (90, [(45, "m"), (45, "m"), (41, "M"), (44, "M")], "pulse", "tick", 0.85),
    "countdown": (112, [(45, "m"), (43, "M"), (41, "M"), (40, "M")], "drive", None, 0.9),
    "comic_suspense": (104, [(50, "m"), (50, "m"), (46, "M"), (45, "M")], "light", "pizz", 0.8),
    "investigative": (92, [(52, "m"), (48, "M"), (55, "M"), (50, "M")], "soft", "arp", 0.75),
    "chaos": (128, [(43, "m"), (46, "M"), (41, "M"), (43, "m")], "busy", "stab", 0.85),
    "tension": (80, [(45, "m"), (45, "m"), (46, "M"), (45, "m")], "heart", None, 0.8),
    "mystery": (72, [(48, "m"), (44, "M"), (51, "M"), (43, "M")], "sparse", "bell", 0.75),
    "ending": (96, [(41, "M"), (45, "m"), (46, "M"), (48, "M")], "soft", "arp", 0.7),
}


def chapter_music(mood, dur, soft_from=None):
    bpm, prog, drums, lead, level = STYLES[mood]
    beat = 60 / bpm; bar = beat * 4
    out = np.zeros(int((dur + 2) * SR), np.float32)
    nbars = int(np.ceil(dur / bar)) + 1
    for b in range(nbars):
        t0 = b * bar
        root, kind = prog[b % len(prog)]
        soft = soft_from is not None and t0 >= soft_from
        ch = chord(root + 12, kind)
        place(out, pad(ch, bar + 0.3, "saw", 900 if mood in ("tension", "mystery", "cold_open") else 1500), t0, 0.16)
        # bass
        if drums in ("drive", "busy"):
            for k in range(8):
                place(out, bass(root - 12 + (7 if k % 4 == 3 else 0), beat / 2 * 0.9, "saw"), t0 + k * beat / 2, 0.22)
        elif drums in ("light",):   # walking pizzicato bass
            walk = [0, 3 if kind == "m" else 4, 7, 5]
            for k in range(4):
                place(out, pluck(root + walk[k], beat * 0.9, 0.6), t0 + k * beat, 0.32)
        elif drums == "pulse":
            for k in range(4):
                place(out, osc(mtof(root - 12), beat * 0.8) * np.exp(-T(beat * 0.8) * 4), t0 + k * beat, 0.3)
        elif drums == "heart":
            place(out, kick(0.3, 70, 38), t0, 0.55); place(out, kick(0.3, 70, 38), t0 + 0.28, 0.35)
            place(out, kick(0.3, 70, 38), t0 + bar / 2, 0.5); place(out, kick(0.3, 70, 38), t0 + bar / 2 + 0.28, 0.3)
        else:
            place(out, bass(root - 12, bar * 0.95, "tri"), t0, 0.25)
        # drums
        if not soft:
            for k in range(4):
                tb = t0 + k * beat
                if drums == "drive":
                    place(out, kick(), tb, 0.6); place(out, hat(), tb + beat / 2, 0.18)
                    if k % 2 == 1: place(out, snare(), tb, 0.35)
                elif drums == "busy":
                    place(out, kick(), tb, 0.55)
                    for h in range(2): place(out, hat(), tb + h * beat / 2 + beat / 4, 0.16)
                    if k % 2 == 1: place(out, snare(), tb, 0.38)
                elif drums == "light":
                    if k in (0, 2): place(out, kick(0.25, 100, 50), tb, 0.35)
                    if k in (1, 3): place(out, snare(0.12), tb, 0.12)
                    place(out, hat(), tb + beat / 2, 0.08)
                elif drums == "soft":
                    if k == 0: place(out, kick(0.3, 90, 45), tb, 0.35)
                    place(out, hat(), tb + beat / 2, 0.06)
                elif drums == "sparse":
                    if k == 0 and b % 2 == 0: place(out, kick(0.4, 70, 36), tb, 0.4)
        # lead / texture
        if lead == "tick":
            for k in range(8): place(out, tick_snd(), t0 + k * beat / 2, 0.22 if k % 2 == 0 else 0.12)
        elif lead == "pizz":
            pat = [0, None, 7, None, 12, 10, 7, None]
            for k, iv in enumerate(pat):
                if iv is not None and (b % 2 == 0 or k < 4):
                    place(out, pluck(root + 24 + iv, beat / 2, 1.0), t0 + k * beat / 2, 0.12)
        elif lead == "arp":
            for k in range(8):
                m = ch[k % 3] + 12 * (k // 3 % 2)
                place(out, pluck(m + 12, beat * 0.6, 0.5), t0 + k * beat / 2, 0.1 if not soft else 0.06)
        elif lead == "stab":
            for k in (1, 3):
                place(out, pad([n + 12 for n in ch], beat * 0.25, "sq", 2500), t0 + k * beat + beat / 2, 0.22)
        elif lead == "bell" and (b % 2 == 0):
            for k, iv in enumerate([0, 7, 12, 15 if kind == "m" else 16]):
                place(out, bell(root + 24 + iv, 1.6), t0 + k * beat, 0.08)
    return out[:int(dur * SR)] * level


# ---------------------------------------------------------------- sound effects
def mix(*parts):
    """sum arrays of different length (padded)"""
    parts = [np.asarray(x, np.float32) for x in parts]
    out = np.zeros(max(len(x) for x in parts), np.float32)
    for x in parts:
        out[:len(x)] += x
    return out


def env_exp(d, k):
    return np.exp(-T(d) * k)


def sweep(f0, f1, d, kind="sine"):
    t = T(d); f = f0 * (f1 / f0) ** (t / d)
    return osc(f, d, kind)


def S_phone_ring():
    d = 1.6; t = T(d); x = np.zeros_like(t)
    for s in (0.0, 0.5):
        seg = (t >= s) & (t < s + 0.4)
        x[seg] = (np.sin(2 * np.pi * 440 * t[seg]) + np.sin(2 * np.pi * 480 * t[seg])) * (np.sin(2 * np.pi * 20 * t[seg]) > 0)
    return x * 0.35


def S_dial():
    d = 0.9; t = T(d); x = np.zeros_like(t)
    for k, (a, b) in enumerate([(697, 1209), (852, 1336), (941, 1336)]):
        s = k * 0.25; seg = (t >= s) & (t < s + 0.14)
        x[seg] = np.sin(2 * np.pi * a * t[seg]) + np.sin(2 * np.pi * b * t[seg])
    return x * 0.2


def S_hangup():
    return mix(lp(noise(0.25), 1200) * env_exp(0.25, 30) * 1.2, kick(0.25, 160, 60) * 0.5)


def S_paper():
    d = 0.5; x = bp(noise(d), 1500, 9000) * (0.5 + 0.5 * np.abs(np.sin(T(d) * 40))) * adsr(int(d * SR), 0.02, 0.1, 0.6, 0.2)
    return x * 0.5


def S_servo():
    d = 0.7; return (osc(180 + 40 * np.sin(T(d) * 12), d, "saw") * 0.15 + bp(noise(d), 300, 2000) * 0.1) * adsr(int(d * SR), 0.05, 0.1, 0.8, 0.15)


def S_static():
    d = 1.2; return bp(noise(d), 800, 9000) * 0.3 * adsr(int(d * SR), 0.01, 0.1, 0.9, 0.3)


def S_impact_low():
    d = 2.0; return kick(d, 90, 28) * 1.0 + lp(noise(d), 300) * env_exp(d, 3) * 0.6


def S_hit():
    d = 0.8; return mix(kick(d, 150, 40) * 0.9, bp(noise(d), 200, 3000) * env_exp(d, 12) * 0.5)


def S_boom():
    d = 2.2; return kick(d, 70, 26) * 1.1 + lp(noise(d), 500) * env_exp(d, 2.5) * 0.7


def S_countdown_hit():
    d = 1.0; return mix(kick(d, 130, 38) * 0.8, bp(noise(d), 150, 5000) * env_exp(d, 10) * 0.6, pad([45, 52, 57], 1.0, "saw", 2500) * env_exp(1.0, 4) * 0.5)


def S_comic_sting():   # trombone "wah-wah"
    out = np.zeros(int(1.6 * SR), np.float32)
    for k, m in enumerate([58, 57, 56]):
        place(out, osc(mtof(m) * (1 + 0.01 * np.sin(T(0.38) * 30)), 0.38, "saw") * adsr(int(0.38 * SR), 0.03, 0.05, 0.8, 0.08), k * 0.36, 0.3)
    n = int(0.7 * SR); place(out, osc(mtof(55) * (1 + 0.02 * np.sin(T(0.7) * 34)), 0.7, "saw") * adsr(n, 0.03, 0.1, 0.8, 0.3), 1.08, 0.3)
    return lp(out, 2200)


def S_comic_hit():
    return mix(pluck(76, 0.25) * 0.4, snare(0.15) * 0.4)


def S_tick():
    out = np.zeros(int(2.0 * SR), np.float32)
    for k in range(4): place(out, tick_snd(0.04), k * 0.5, 0.7)
    return out


def S_siren(d=4.0):
    t = T(d); f = 700 + 250 * np.sin(2 * np.pi * 0.6 * t)
    return osc(f, d, "tri") * 0.18 * adsr(int(d * SR), 0.6, 0.1, 1.0, 1.0)


def S_siren_short():
    return S_siren(1.6)


def S_marker():
    d = 0.6; return bp(noise(d), 2000, 8000) * (np.sin(T(d) * 2 * np.pi * 6) > 0) * 0.25 * adsr(int(d * SR), 0.01, 0.1, 0.8, 0.1)


def S_reveal():
    d = 1.2; return mix(bell(84, d) * 0.25, bell(91, d) * 0.15) + hp(noise(d), 6000) * env_exp(d, 6) * 0.15


def S_riser(d=3.0):
    return (sweep(150, 1800, d, "saw") * 0.12 + bp(noise(d), 1000, 8000) * 0.2) * np.linspace(0, 1, int(d * SR)) ** 2


def S_riser_short():
    return S_riser(1.4)


def S_dye_pop():
    d = 1.4; return mix(kick(0.5, 200, 60) * 0.8, lp(noise(d), 1800) * env_exp(d, 3) * 0.6)


def S_door_slam():
    d = 0.8; return kick(d, 110, 50) * 0.8 + bp(noise(d), 200, 2500) * env_exp(d, 18) * 0.5


def S_car_pass(d=2.5):
    t = T(d); g = np.exp(-((t - d / 2) / (d / 5)) ** 2)
    return (lp(noise(d), 700) * 0.7 + osc(60 + 20 * (t < d / 2), d, "saw") * 0.2) * g


def S_car_away():
    d = 2.5; return (lp(noise(d), 600) * 0.6 + osc(70, d, "saw") * 0.15) * np.linspace(1, 0, int(d * SR)) ** 1.5


def S_shutter():
    d = 1.4; t = T(d); return mix(bp(noise(d), 300, 4000) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 18 * t))) * 0.4 * adsr(int(d * SR), 0.02, 0.1, 0.9, 0.1),
                                  np.concatenate([np.zeros(int(1.25 * SR)), kick(0.15, 140, 60) * 0.7]))


def S_bike_bell():
    return mix(bell(88, 0.9) * 0.3, np.concatenate([np.zeros(int(0.15 * SR)), bell(88, 0.75)]) * 0.25)


def S_squish():
    d = 0.5; return lp(noise(d), 900) * adsr(int(d * SR), 0.05, 0.1, 0.7, 0.2) * (0.5 + 0.5 * np.sin(T(d) * 60)) * 0.6


def S_camera_click():
    d = 0.2; return mix(bp(noise(d), 1500, 9000) * env_exp(d, 60) * 0.6, np.concatenate([np.zeros(int(0.08 * SR)), bp(noise(0.12), 1500, 9000) * env_exp(0.12, 80) * 0.5]))


def S_polaroid():
    return np.concatenate([S_camera_click(), bp(noise(1.0), 400, 3000) * 0.2 * adsr(int(1.0 * SR), 0.05, 0.1, 0.9, 0.2)])


def S_tv_news():
    d = 1.5; out = np.zeros(int(d * SR), np.float32)
    for k, m in enumerate([72, 79, 76, 84]): place(out, osc(mtof(m), 0.3, "sq") * adsr(int(0.3 * SR), 0.01, 0.05, 0.6, 0.1), k * 0.18, 0.12)
    return lp(out, 3500)


SFX = {k[2:]: v for k, v in globals().items() if k.startswith("S_")}
SFX_GAIN = {"phone_ring": 0.7, "siren": 0.6, "impact_low": 0.9, "boom": 0.9, "countdown_hit": 0.85, "riser": 0.6}


# ---------------------------------------------------------------- score assembly
def gain_curve(n, pts):
    """piecewise-linear gain from [(t, g), ...]"""
    tt = np.arange(n) / SR
    ts, gs = zip(*sorted(pts))
    return np.interp(tt, ts, gs).astype(np.float32)


def build_score(cues):
    dur = cues["duration"]; n = int(dur * SR)
    score = np.zeros(n, np.float32)
    chapters = cues["chapters"]; music = cues["music"]
    for c in chapters:
        s, e = (0.0 if c["id"] == "cold_open" else c["start"]), c["end"]
        cm = [m for m in music if m["chapter"] == c["id"]]
        soft = next((m["t"] - s for m in cm if m["cue"] == "section_soft"), None)
        x = chapter_music(c["mood"], e - s + 0.6, soft)
        pts = [(0, 0.0), (0.25, 1.0)]
        for m in cm:
            a, b = m["t"] - s, m["end"] - s
            if m["cue"] == "drop":       # pull the floor out before a reveal
                pts += [(a - 0.05, 1.0), (a + 0.3, 0.25), (b, 0.2)]
            elif m["cue"] == "hit":
                pts += [(a - 0.01, 0.2), (a, 1.1), (b + 1.5, 1.0)]
            elif m["cue"] == "silence":
                pts += [(a - 0.05, 1.0), (a + 0.15, 0.0)]
            elif m["cue"] == "resume":
                pts += [(a - 0.01, 0.0), (a + 1.0, 1.0)]
            elif m["cue"] == "out":
                pts += [(a, 1.0), (b + 0.4, 0.0)]
            elif m["cue"] == "swell":
                pts += [(a, 0.9), (b, 1.35)]
            elif m["cue"] == "lift":
                pts += [(a, 1.0), (b, 1.3)]
            elif m["cue"] == "outro":
                pts += [(a, 1.0), (dur - s, 0.0)]
        pts.append((e - s + 0.6, pts[-1][1]))
        # drop duplicate times keeping order
        clean = {}
        for tt, g in pts:
            clean[round(tt, 4)] = g
        x = x * gain_curve(len(x), list(clean.items()))
        xf = np.ones(len(x), np.float32); k = int(0.35 * SR); xf[-k:] = np.linspace(1, 0, k)   # crossfade tail
        place(score, x * xf, s)
    # musical accents on music cues
    for m in music:
        if m["cue"] == "hit":
            place(score, S_hit(), m["t"], 0.5)
        if m["cue"] == "lift":
            place(score, S_riser(m["end"] - m["t"] + 0.2), m["t"], 0.6)
    return score


def to_stereo(x, width=0.0):
    return np.stack([x, x], 1)


def write_wav(p, x):
    x = np.asarray(x, np.float32)
    if x.ndim == 1:
        x = x[:, None]
    with wave.open(str(p), "wb") as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def read_wav(p):
    with wave.open(str(p)) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        return a.reshape(-1, w.getnchannels()).mean(1)


def read_wav_st(p):
    """24/16-bit PCM wav -> float (n, 2)"""
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()


def measure(p):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(p), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    s = r[r.rindex("Summary:"):]
    return {"I": float(re.search(r"I:\s+(-?[\d.]+)", s).group(1)), "TP": float(re.search(r"Peak:\s+(-?[\d.]+)", s).group(1))}


def envelope(x, att=0.01, rel=0.25, hop=480):
    """voice envelope for ducking (block RMS, attack/release smoothing)"""
    nb = len(x) // hop
    r = np.sqrt(np.mean(x[:nb * hop].reshape(nb, hop) ** 2, 1) + 1e-9)
    out = np.empty_like(r); a_ = np.exp(-hop / (att * SR)); r_ = np.exp(-hop / (rel * SR)); v = 0.0
    for i, e in enumerate(r):
        v = a_ * v + (1 - a_) * e if e > v else r_ * v + (1 - r_) * e
        out[i] = v
    e = np.repeat(out, hop)[:len(x)] if len(out) else np.zeros(len(x))
    return np.pad(e, (0, len(x) - len(e)), mode="edge")


def _true_peak(x, os_=4, taps=16):
    """per-sample true-peak estimate of a mono signal: max |x| over os_ windowed-sinc interpolated phases (ITU-R BS.1770 style)"""
    tp = np.abs(x).astype(np.float32)
    k = np.arange(-taps, taps)
    for ph in range(1, os_):
        f = np.sinc(k + 1 - ph / os_) * np.hanning(2 * taps + 2)[1:-1]
        f /= f.sum()
        y = np.convolve(x, f[::-1], mode="same").astype(np.float32)
        tp = np.maximum(tp, np.abs(y))
    return tp


def _run_min(g, w):
    """min over [i, i+w) (w a power of two) by doubling"""
    m = g.copy(); k = 1
    while k < w:
        m[:-k] = np.minimum(m[:-k], m[k:]); k *= 2
    return m


def true_peak_limit(st, ceil_db=-2.5, look_ms=1.5, rel_ms=80):
    """lookahead true-peak limiter: gain never exceeds what keeps the oversampled peak under ceil_db"""
    ceil = 10 ** (ceil_db / 20)
    tp = np.maximum(_true_peak(st[:, 0]), _true_peak(st[:, 1]))
    req = np.minimum(1.0, ceil / np.maximum(tp, 1e-9)).astype(np.float32)
    L = 1 << int(np.ceil(np.log2(look_ms * SR / 1000)))           # lookahead (samples, power of two)
    m = _run_min(np.pad(req, (L, L), constant_values=1.0), 2 * L)[:len(req)]   # min over [i-L, i+L)
    c = np.concatenate([[0.0], np.cumsum(m, dtype=np.float64)])
    h = L // 2                                                    # moving average over L: smooth attack, still <= req
    idx = np.arange(len(m)); lo = np.clip(idx - h, 0, len(m)); hi = np.clip(idx + h, 0, len(m))
    sm = ((c[hi] - c[lo]) / np.maximum(hi - lo, 1)).astype(np.float32)
    blk = 48; nb = len(sm) // blk + 1                             # release, 1 ms blocks
    bm = np.pad(sm, (0, nb * blk - len(sm)), constant_values=1.0).reshape(nb, blk).min(1)
    a = np.exp(-blk / (rel_ms * SR / 1000)); v = 1.0; rel = np.empty(nb, np.float32)
    for i, b in enumerate(bm):
        v = b if b < v else a * v + (1 - a) * b
        rel[i] = v
    g = np.minimum(sm, np.repeat(rel, blk)[:len(sm)])
    return st * g[:, None], float(20 * np.log10(g.min()))


def loudnorm(src, dst, I=-14, TP=-1, LRA=11):
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-i", str(src), "-af", f"loudnorm=I={I}:TP={TP}:LRA={LRA}:print_format=json", "-f", "null", "-"]
    r = subprocess.run(cmd, capture_output=True, text=True).stderr
    j = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
    af = (f"loudnorm=I={I}:TP={TP}:LRA={LRA}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
          f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true:print_format=json")
    r2 = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", "-i", str(src), "-af", af, "-ar", str(SR), "-c:a", "pcm_s24le", str(dst)],
                        capture_output=True, text=True).stderr
    j2 = json.loads(r2[r2.rindex("{"):r2.rindex("}") + 1])
    return j, j2


def main():
    ep = sys.argv[1] if len(sys.argv) > 1 else "episode-001"
    e = E.load(ep); d = Path(e["_dir"])
    cues = json.loads((d / "audio-cues.json").read_text())
    dur = cues["duration"]; n = int(dur * SR)
    (d / "assets" / "music").mkdir(parents=True, exist_ok=True)
    (d / "assets" / "sound-effects").mkdir(parents=True, exist_ok=True)
    print("  score…")
    score = build_score(cues)
    score = score / (np.max(np.abs(score)) + 1e-9) * 0.9
    write_wav(d / "assets" / "music" / "score.wav", score)
    print("  sfx…")
    sfx = np.zeros(n, np.float32)
    for name, fn in SFX.items():
        write_wav(d / "assets" / "sound-effects" / f"{name}.wav", np.asarray(fn(), np.float32) * 0.8)
    missing = set()
    for s in cues["sfx"]:
        fn = SFX.get(s["type"])
        if not fn:
            missing.add(s["type"]); continue
        place(sfx, np.asarray(fn(), np.float32), s["t"], SFX_GAIN.get(s["type"], 0.75))
    if missing:
        print("  ! no synth for:", sorted(missing))
    write_wav(d / "assets" / "sound-effects" / "sfx.wav", sfx)
    print("  mix…")
    voice = read_wav(d / "assets" / "voiceover" / "voiceover.wav")
    voice = np.pad(voice, (0, max(0, n - len(voice))))[:n]
    env = envelope(voice)
    duck = 1.0 - 0.62 * np.clip(env / 0.05, 0, 1)            # ~ -8.5 dB under speech
    music_bus = score * duck * 0.26
    sfx_bus = sfx * (1.0 - 0.35 * np.clip(env / 0.05, 0, 1)) * 0.3
    mix = voice * 1.0 + music_bus + sfx_bus
    # gentle stereo: music slightly wide (Haas on one side), voice centred
    L = mix.copy(); R = mix.copy()
    k = int(0.012 * SR)
    R[k:] += (music_bus[:-k] - music_bus[k:]) * 0.25
    st = np.stack([L, R], 1)
    st /= max(1.0, np.max(np.abs(st)) / 0.95)
    renders = d / "renders"; renders.mkdir(exist_ok=True)
    write_wav(renders / "mix_raw.wav", st)
    write_wav(renders / "music_bus.wav", to_stereo(music_bus))
    m1, m2 = loudnorm(renders / "mix_raw.wav", renders / "mix.wav", TP=-1.5)   # 0.5 dB headroom for AAC overshoot
    print(f"  loudnorm: in {m1['input_i']} LUFS / {m1['input_tp']} dBTP  ->  out {m2['output_i']} LUFS / {m2['output_tp']} dBTP")
    # loudnorm's dynamic mode overshoots its TP target and AAC adds ~1.4 dB more: hard true-peak ceiling at -3.0 dBTP
    ln = read_wav_st(renders / "mix.wav"); gain_db = 0.0
    for _ in range(3):                                            # make up the loudness the limiter removes
        lim, gr = true_peak_limit(ln * 10 ** (gain_db / 20), -3.0)
        write_wav(renders / "mix.wav", lim)
        tp_after = measure(renders / "mix.wav")
        if abs(tp_after["I"] + 14) < 0.05:
            break
        gain_db += -14 - tp_after["I"]
    print(f"  true-peak limiter: max GR {gr:.1f} dB  ->  {tp_after['I']} LUFS / {tp_after['TP']} dBTP")
    m2["limiter"] = {"ceiling_dbtp": -3.0, "max_gain_reduction_db": round(gr, 2), "final": tp_after}
    # clean deliverable voiceover: speech only, normalised for editing (-16 LUFS is the usual VO-stem target)
    loudnorm(d / "assets" / "voiceover" / "voiceover.wav", renders / "voiceover_master.wav", I=-16, TP=-1.5)
    (renders / "loudness.json").write_text(json.dumps({"pass1": m1, "pass2": m2}, indent=1))


if __name__ == "__main__":
    main()
