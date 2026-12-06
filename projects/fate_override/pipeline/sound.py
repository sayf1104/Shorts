"""Original music + sound effects, synthesised from scratch with numpy (no samples, no third-party audio).

music(dur, events, tl) -> mono float32 @ 48 kHz : a light "comedic true-crime documentary" groove
    (pizzicato bass, muted marimba motif, soft pad, brushed drums) in D minor at 104 bpm.
    Cues from events.json: music:start, music:stop (dur = seconds of silence, then it comes back),
    music:swell (from here on: fuller arrangement, more drive).
sfx_track(events, dur) -> mono float32 @ 48 kHz : every SFX event mixed at its time and gain.
"""
import numpy as np

SR = 48000
BPM = 104
BEAT = 60 / BPM
rng = np.random.default_rng(7)


# ------------------------------------------------------------------ primitives
def t_(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.005, d=0.2, sustain=0.0, r=None):
    """attack / exponential decay envelope of n samples"""
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    dec = np.exp(-np.maximum(0, t - a) / max(d, 1e-4))
    e = e * (sustain + (1 - sustain) * dec)
    if r:
        rn = int(r * SR)
        if rn < n:
            e[-rn:] *= np.linspace(1, 0, rn)
    return e


def noise(d):
    return rng.standard_normal(int(d * SR))


def lp(x, cutoff):
    """one-pole low-pass (cutoff may be an array)"""
    a = np.exp(-2 * np.pi * np.asarray(cutoff, float) / SR) * np.ones(len(x))
    y = np.empty_like(x)
    s = 0.0
    for i in range(len(x)):  # small buffers only
        s = (1 - a[i]) * x[i] + a[i] * s
        y[i] = s
    return y


def lp_fast(x, cutoff):
    """fixed-cutoff low-pass via FFT brickwall-ish rolloff (for long buffers)"""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


def hp_fast(x, cutoff):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (cutoff / np.maximum(f, 1e-3)) ** 4)
    return np.fft.irfft(X, len(x))


def bp_fast(x, lo, hi):
    return hp_fast(lp_fast(x, hi), lo)


def sweep(f0, f1, d, shape="exp"):
    t = t_(d)
    if shape == "exp":
        f = f0 * (f1 / f0) ** (t / d)
    else:
        f = f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR), f


def add(buf, x, t, g=1.0):
    i = int(round(t * SR))
    if i >= len(buf) or i + len(x) <= 0:
        return
    if i < 0:
        x, i = x[-i:], 0
    n = min(len(x), len(buf) - i)
    buf[i:i + n] += g * x[:n]


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return x * (peak / m)


def mtof(m):
    return 440 * 2 ** ((m - 69) / 12)


# ------------------------------------------------------------------ instruments
def kick(g=1.0):
    d = 0.35
    s, _ = sweep(150, 45, d)
    return g * s * env(len(s), 0.001, 0.12)


def snare(g=1.0):
    d = 0.25
    n = bp_fast(noise(d), 900, 7000) * env(int(d * SR), 0.001, 0.07)
    tone = np.sin(2 * np.pi * 190 * t_(d)) * env(int(d * SR), 0.001, 0.05)
    return g * (0.8 * norm(n, 1) + 0.35 * tone)


def hat(g=1.0, open_=False):
    d = 0.18 if open_ else 0.05
    return g * norm(hp_fast(noise(d), 7000), 1) * env(int(d * SR), 0.0005, 0.06 if open_ else 0.012)


def pluck_bass(m, d=0.4, g=1.0):
    f = mtof(m)
    t = t_(d)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    return g * x * env(len(t), 0.004, 0.16)


def marimba(m, d=0.5, g=1.0):
    f = mtof(m)
    t = t_(d)
    x = np.sin(2 * np.pi * f * t) * env(len(t), 0.002, 0.18) + 0.25 * np.sin(2 * np.pi * f * 3.93 * t) * env(len(t), 0.001, 0.03)
    return g * x


def pad(chord, d, g=1.0):
    t = t_(d)
    x = np.zeros(len(t))
    for m in chord:
        f = mtof(m)
        for det in (-0.12, 0.0, 0.12):
            ph = rng.uniform(0, 6.28)
            x += np.sin(2 * np.pi * f * (1 + det / 100) * t + ph) + 0.3 * np.sin(4 * np.pi * f * (1 + det / 100) * t + ph)
    x = lp_fast(x, 1800)
    e = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.25)
    return g * norm(x, 1) * e


# ------------------------------------------------------------------ music
# D minor, i - VI - III - VII  (Dm - Bb - F - C), 2 bars each chord = 8 bars loop
CHORDS = [[50, 53, 57], [46, 50, 53], [45, 48, 53], [48, 52, 55]]
ROOTS = [38, 34, 41, 36]
BASS_PAT = [0, None, 0, 7, None, 0, 12, 10]       # 8th notes per bar, semitone offsets
MOTIF = [(0, 74), (0.75, 77), (1.5, 76), (2.0, 74), (3.0, 69), (3.5, 72)]   # beats within a 4-beat bar


def music(dur, events, tl):
    n = int(dur * SR) + SR
    drums = np.zeros(n)
    bass = np.zeros(n)
    keys = np.zeros(n)
    pads = np.zeros(n)
    swell_t = next((e["t"] for e in events if e["type"] == "music:swell"), 1e9)

    bar = 4 * BEAT
    nb = int(dur / bar) + 2
    for b in range(nb):
        t0 = b * bar
        ci = (b // 2) % 4
        big = t0 >= swell_t - 1e-3
        # drums: half-time feel; kick 1 & 2.5 (+3.75 in full section), snare on 3, 8th hats
        for kb in ([0, 1.5] + ([2.75] if big else [])):
            add(drums, kick(1.0), t0 + kb * BEAT)
        add(drums, snare(0.55), t0 + 2 * BEAT)
        if big:
            add(drums, snare(0.25), t0 + 3.5 * BEAT)
        for h in range(8):
            add(drums, hat(0.22 if h % 2 else 0.32, open_=(h == 7 and b % 2 == 1)), t0 + h * BEAT / 2)
        # bass
        for i, off in enumerate(BASS_PAT):
            if off is not None:
                add(bass, pluck_bass(ROOTS[ci] + off, 0.38, 0.9 if i == 0 else 0.7), t0 + i * BEAT / 2)
        # marimba motif every other bar (sparse = room for the voice); transposed with the chord
        if b % 2 == 0 or big:
            tr = [0, -4, -5, -2][ci]
            for bt, m in MOTIF:
                add(keys, marimba(m + tr, 0.45, 0.55), t0 + bt * BEAT)
        if b % 2 == 0:
            add(pads, pad(CHORDS[ci], 2 * bar + 0.3, 0.5), t0)

    x = 0.9 * drums + 0.75 * bass + 0.45 * keys + 0.38 * pads
    x = x[:int(dur * SR)]

    # gain automation: start / stops / swell
    g = np.ones(len(x))
    tt = np.arange(len(x)) / SR
    for e in events:
        if e["type"] == "music:stop":
            a, d = e["t"], e.get("dur", 0.8)
            g[(tt >= a) & (tt < a + d)] = 0
            # short fade-back so it doesn't click
            m = (tt >= a + d) & (tt < a + d + 0.08)
            g[m] = np.minimum(g[m], (tt[m] - a - d) / 0.08)
    g *= np.where(tt >= swell_t, 1.15, 1.0)
    # gentle fade-in from 0 (impact covers the start) and a short fade-out at the very end for the loop
    g *= np.minimum(1, tt / 0.04)
    g *= np.minimum(1, (dur - tt) / 0.08)
    x = x * g
    return norm(x, 0.8).astype(np.float32)


# ------------------------------------------------------------------ SFX
def s_impact():
    d = 1.4
    s, _ = sweep(90, 32, d)
    body = s * env(len(s), 0.001, 0.35)
    crack = norm(lp_fast(noise(0.3), 5000), 1) * env(int(0.3 * SR), 0.0005, 0.04)
    out = body.copy()
    out[:len(crack)] += 0.7 * crack
    return out


def s_riser():
    d = 1.3
    s, f = sweep(180, 1400, d)
    n = bp_fast(noise(d), 1500, 9000) * (t_(d) / d) ** 2
    e = (t_(d) / d) ** 1.6
    return 0.6 * s * e + 0.5 * norm(n, 1) * e


def s_whoosh():
    d = 0.42
    t = t_(d)
    shape = np.sin(np.pi * t / d) ** 2
    n = noise(d)
    # band moves upward
    lo = bp_fast(n, 300, 1500)
    hi = bp_fast(n, 1500, 6000)
    mix = (1 - t / d) * lo + (t / d) * hi
    return norm(mix, 1) * shape


def s_boom():
    d = 1.6
    s, _ = sweep(70, 28, d)
    rumble = lp_fast(noise(d), 220)
    out = s * env(len(s), 0.002, 0.45) + 1.2 * norm(rumble, 1) * env(len(s), 0.01, 0.5)
    pop = bp_fast(noise(0.12), 800, 6000) * env(int(0.12 * SR), 0.0005, 0.03)
    out[:len(pop)] += 0.6 * norm(pop, 1)
    return out


def s_splash():
    d = 0.9
    n = bp_fast(noise(d), 600, 5000) * env(int(d * SR), 0.01, 0.22)
    bub = np.zeros(int(d * SR))
    for k in range(10):
        f0 = rng.uniform(500, 1400)
        s, _ = sweep(f0, f0 * 1.8, 0.06)
        add(bub, s * env(len(s), 0.002, 0.02), rng.uniform(0.02, 0.5), 0.3)
    return norm(n, 1) * 0.8 + bub


def s_hit():
    d = 0.35
    s, _ = sweep(160, 60, d)
    return s * env(len(s), 0.001, 0.07) + 0.5 * norm(lp_fast(noise(d), 2500), 1) * env(int(d * SR), 0.0005, 0.03)


def s_siren():
    d = 2.2
    t = t_(d)
    f = 760 + 230 * np.sin(2 * np.pi * 1.35 * t)  # wail-ish two-tone
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    x = np.sign(x) * np.abs(x) ** 0.6  # a bit of grit
    x = lp_fast(x, 2600)
    e = np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.6)
    return norm(x, 1) * e * 0.55   # sounds distant


def s_cuff():
    out = np.zeros(int(0.45 * SR))
    for k, tt in enumerate((0, 0.07, 0.11, 0.2)):
        c = norm(bp_fast(noise(0.05), 2500, 9000), 1) * env(int(0.05 * SR), 0.0003, 0.008)
        ring = np.sin(2 * np.pi * 3200 * t_(0.12)) * env(int(0.12 * SR), 0.0005, 0.03)
        add(out, c, tt, 0.8)
        add(out, ring, tt, 0.25)
    return out


def s_flash():
    d = 0.35
    c = norm(hp_fast(noise(d), 3000), 1) * env(int(d * SR), 0.0005, 0.02)
    whine = sweep(2500, 6000, d)[0] * env(int(d * SR), 0.05, 0.1) * 0.15
    return c + whine


def s_dial():
    out = np.zeros(int(1.0 * SR))
    for i, (a, b) in enumerate([(697, 1209), (770, 1336), (852, 1477), (697, 1336), (941, 1209)]):
        x = (np.sin(2 * np.pi * a * t_(0.11)) + np.sin(2 * np.pi * b * t_(0.11))) * env(int(0.11 * SR), 0.003, 1, 1, 0.01)
        add(out, x, i * 0.17, 0.4)
    return out


def s_ring():
    out = np.zeros(int(1.6 * SR))
    for k in range(2):
        t = t_(0.6)
        x = (np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 20 * t)))
        add(out, lp_fast(x, 3000) * env(len(t), 0.005, 1, 1, 0.05), k * 0.85, 0.4)
    return out


def s_paper():
    d = 0.5
    n = noise(d)
    am = np.abs(np.convolve(rng.standard_normal(int(d * SR)), np.ones(400) / 400, "same")) * 8
    return norm(bp_fast(n, 1500, 8000), 1) * np.clip(am, 0, 1) * env(int(d * SR), 0.01, 0.3)


def s_marker():
    out = np.zeros(int(0.6 * SR))
    for k in range(3):
        d = 0.14
        x = norm(bp_fast(noise(d), 2000, 7000), 1) * np.sin(np.pi * t_(d) / d)
        add(out, x, k * 0.16, 0.5)
    return out


def s_error():
    d = 0.5
    t = t_(d)
    x = np.sign(np.sin(2 * np.pi * 220 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 233 * t)) * 0.5
    return lp_fast(x, 2500) * env(len(t), 0.005, 1, 1, 0.05) * np.where(t < 0.2, 1, np.where(t < 0.25, 0, 1)) * 0.6


def s_bass():
    d = 1.4
    s, _ = sweep(55, 40, d)
    return s * env(len(s), 0.01, 0.6)


def s_engine():
    d = 2.5
    t = t_(d)
    f = 38 + 6 * np.sin(2 * np.pi * 0.7 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    x = np.sign(x) * np.abs(x) ** 0.4 + 0.3 * lp_fast(noise(d), 300)
    return lp_fast(x, 700) * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.8) * 0.6


def s_brake():
    d = 0.9
    t = t_(d)
    f = 2300 + 300 * np.sin(2 * np.pi * 9 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * bp_fast(noise(d), 1500, 4000)
    return x * env(len(t), 0.03, 1, 1, 0.3) * 0.35


def s_door():
    d = 0.6
    clunk = s_hit()[:int(0.3 * SR)]
    latch = norm(bp_fast(noise(0.04), 2000, 8000), 1) * env(int(0.04 * SR), 0.0003, 0.008)
    out = np.zeros(int(d * SR))
    add(out, latch, 0, 0.5)
    add(out, clunk, 0.03, 0.9)
    return out


def s_thud():
    d = 0.5
    s, _ = sweep(110, 45, d)
    return s * env(len(s), 0.001, 0.1) + 0.4 * norm(lp_fast(noise(d), 600), 1) * env(len(s), 0.001, 0.06)


def s_kaching():
    out = np.zeros(int(1.2 * SR))
    add(out, s_hit()[:int(0.15 * SR)], 0, 0.3)
    for f, tt in ((2093, 0.06), (2637, 0.12)):
        t = t_(0.9)
        x = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t)) * env(len(t), 0.001, 0.3)
        add(out, x, tt, 0.45)
    return out


def s_scratch():
    d = 0.5
    t = t_(d)
    f = 400 + 900 * np.abs(np.sin(2 * np.pi * 3 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + 0.6 * norm(bp_fast(noise(d), 500, 4000), 1) * np.abs(np.sin(2 * np.pi * 3 * t))
    return x * env(len(t), 0.005, 1, 1, 0.05)


def s_boing():
    d = 0.7
    t = t_(d)
    f = 180 * (1 + 0.5 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 4)) * (1 + t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.25)


def s_squish():
    d = 0.4
    t = t_(d)
    n = bp_fast(noise(d), 300, 2500)
    am = (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t)) * np.sin(np.pi * t / d)
    return norm(n, 1) * am * 0.8


def s_sparkle():
    out = np.zeros(int(1.0 * SR))
    for k, m in enumerate([84, 88, 91, 96, 100]):
        t = t_(0.5)
        add(out, np.sin(2 * np.pi * mtof(m) * t) * env(len(t), 0.001, 0.12), k * 0.06, 0.3)
    return out


def s_beep():
    t = t_(0.22)
    return np.sin(2 * np.pi * 1760 * t) * env(len(t), 0.003, 1, 1, 0.02) * 0.4


def s_zoom():
    d = 0.6
    s, _ = sweep(300, 2400, d)
    servo = np.sign(s) * 0.2
    return lp_fast(servo + 0.3 * s, 3000) * env(int(d * SR), 0.02, 1, 1, 0.1) * 0.6


def s_reveal():
    d = 1.6
    out = s_hit() * 0.8
    out = np.concatenate([out, np.zeros(int(d * SR) - len(out))])
    for m in (62, 65, 69, 74):
        t = t_(d)
        out += 0.2 * np.sin(2 * np.pi * mtof(m) * t) * env(len(t), 0.005, 0.6)
    return out


def s_tv():
    d = 0.5
    n = norm(hp_fast(noise(d), 2000), 1) * env(int(d * SR), 0.002, 1, 1, 0.15) * 0.5
    whine = np.sin(2 * np.pi * 15625 / 2 * t_(d)) * 0.03
    pop = s_hit()[:int(0.1 * SR)] * 0.4
    n[:len(pop)] += pop
    return n + whine


def s_sad():
    """sad trombone: four descending notes, the last one wobbling"""
    out = np.zeros(int(2.6 * SR))
    notes = [(58, 0.0, 0.35), (57, 0.4, 0.35), (56, 0.8, 0.35), (55, 1.2, 1.2)]
    for m, st, d in notes:
        t = t_(d)
        f = mtof(m) * (1 + (0.025 * np.sin(2 * np.pi * 5.5 * t) if d > 1 else 0))
        ph = 2 * np.pi * np.cumsum(f * np.ones(len(t))) / SR
        x = sum(np.sin(k * ph) / k ** 0.9 for k in range(1, 9))
        add(out, lp_fast(x, 1800) * env(len(t), 0.03, 1, 1, 0.15), st, 0.35)
    return out


def s_pop():
    d = 0.12
    s, _ = sweep(400, 1200, d)
    return s * env(len(s), 0.001, 0.03)


SFX = {k[2:]: v for k, v in globals().items() if k.startswith("s_") and callable(v)}
LEVEL = {"siren": 0.6, "engine": 0.7, "riser": 0.8, "tv": 0.7, "pop": 0.6, "whoosh": 0.7}


def sfx_track(events, dur):
    buf = np.zeros(int(dur * SR) + SR)
    cache = {}
    missing = set()
    for e in events:
        ty = e["type"]
        if ty.startswith("music:"):
            continue
        if ty not in SFX:
            missing.add(ty)
            continue
        if ty not in cache:
            cache[ty] = norm(np.asarray(SFX[ty](), float), 1.0)
        x = cache[ty]
        t = e["t"]
        if ty == "riser":          # ends on the hit that follows
            t = t if t > 0 else 0  # (hook riser rises under the first line)
        add(buf, x, t, e.get("gain", 1.0) * LEVEL.get(ty, 1.0))
    if missing:
        print("sound: no synth for", sorted(missing))
    buf = buf[:int(dur * SR)]
    tt = np.arange(len(buf)) / SR
    buf *= np.minimum(1, (dur - tt) / 0.03)
    return norm(buf, 0.8).astype(np.float32)
