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
    a = np.broadcast_to(a, x.shape)  # vaste of per-sample (sweep) filtercoëfficiënt
    for i, v in enumerate(x):  # eenvoudige 1-pole; korte signalen dus snel genoeg
        acc += a[i] * (v - acc)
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


def crash(dur=1.2):
    """Glas dat breekt: harde klap + rinkelende scherven (hoge, korte tonen)."""
    t = _t(dur)
    hit = _rng.standard_normal(len(t)) * np.exp(-t * 22)
    hit = hit - _lowpass(hit, 0.08)  # alleen het scherpe deel
    shards = np.zeros(len(t))
    for _ in range(26):
        d, f = _rng.uniform(0.02, 0.8), _rng.uniform(2500, 7000)
        m = t > d
        shards[m] += np.sin(2 * np.pi * f * (t[m] - d)) * np.exp(-(t[m] - d) * _rng.uniform(25, 60)) * _rng.uniform(0.3, 1)
    x = 0.9 * hit / (np.abs(hit).max() + 1e-9) + 0.45 * shards / (np.abs(shards).max() + 1e-9) + 0.5 * impact(dur)[: len(t)] * 0.6
    return 0.9 * x / np.abs(x).max()


def whirr(dur=1.4):
    """Motor die opjaagt (ventilator op max): stijgende zoem + windruis."""
    t = _t(dur)
    f = 60 + 260 * (t / dur) ** 1.5
    ph = 2 * np.pi * np.cumsum(f) / SR
    buzz = np.tanh(2 * np.sin(ph)) * 0.6 + 0.3 * np.sin(3 * ph)
    wind = _lowpass(_rng.standard_normal(len(t)), 0.05 + 0.25 * t / dur)
    env = np.minimum(1, t / 0.15) * np.minimum(1, (dur - t) / 0.1 + 0.0)
    x = (buzz + 1.5 * wind / (np.abs(wind).max() + 1e-9)) * env
    return 0.8 * x / np.abs(x).max()


def scratch(dur=0.55):
    """Plaat-kras: het moment dat alles misgaat (muziek stopt)."""
    t = _t(dur)
    # heen-en-weer 'wikka-wikka': toonhoogte volgt een snelle zaagtand
    f = 500 + 1400 * np.abs(np.sin(2 * np.pi * 3.2 * t)) * np.exp(-t * 1.5)
    tone = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.25
    noise = _rng.standard_normal(len(t))
    noise = noise - _lowpass(noise, 0.2)
    x = (tone + 0.8 * noise * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 3.2 * t)))) * np.exp(-t * 2.5)
    return 0.9 * x / np.abs(x).max()


def clink(dur=0.5):
    """Metalen deksel van een blik: korte heldere tonen."""
    t = _t(dur)
    x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(1870, 14), (2930, 18), (4410, 26), (980, 10)])
    x += 0.5 * _rng.standard_normal(len(t)) * np.exp(-t * 90)
    return 0.8 * x / np.abs(x).max()


def crunch(dur=0.7):
    """Koekje: drie knapperige hapjes."""
    t = _t(dur)
    x = np.zeros(len(t))
    for d in (0.0, 0.22, 0.43):
        m = t > d
        n = _rng.standard_normal(m.sum())
        n = n - _lowpass(n, 0.3)
        x[m] += n * np.exp(-(t[m] - d) * 30) * (_rng.random(m.sum()) > 0.55)
    return 0.8 * x / (np.abs(x).max() + 1e-9)


def sparkle(dur=1.4):
    """Schat-glinstering ('aaah'): opstijgende belletjes, voor de opbouw."""
    t = _t(dur)
    x = np.zeros(len(t))
    for k, f in enumerate([1318, 1568, 1976, 2349, 2637, 3136, 3951]):
        d = k * 0.12
        m = t > d
        x[m] += np.sin(2 * np.pi * f * (t[m] - d)) * np.exp(-(t[m] - d) * 5)
    pad = sum(np.sin(2 * np.pi * f * t) for f in (523, 659, 784)) * np.minimum(1, t / 0.6) * np.exp(-np.maximum(0, t - 0.9) * 6)
    x = x + 0.35 * pad
    return 0.7 * x / np.abs(x).max()


def crinkle(dur=0.9):
    """Plastic dat strak getrokken wordt: knisperende ruis-tikjes + 'zwiep'."""
    t = _t(dur)
    n = _rng.standard_normal(len(t))
    n = n - _lowpass(n, 0.35)
    ticks = (_rng.random(len(t)) > 0.985).astype(float) * _rng.uniform(0.3, 1, len(t))
    tk = np.convolve(ticks, np.exp(-np.arange(200) / 25), mode="same")
    env = np.minimum(1, t / 0.05) * np.exp(-t * 2.5)
    x = (0.5 * n + 2.5 * tk * n) * env
    return 0.85 * x / np.abs(x).max()


def squelch(dur=0.6):
    """Vastgeplakt aan plastic: rekkend, plakkerig 'squiek-plop'."""
    t = _t(dur)
    f = 180 + 900 * (t / dur) ** 2
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-((t - 0.35) / 0.18) ** 2)
    n = _lowpass(_rng.standard_normal(len(t)), 0.08) * np.exp(-((t - 0.3) / 0.2) ** 2)
    pop_ = np.sin(2 * np.pi * 300 * (t - 0.48)) * np.exp(-np.maximum(0, t - 0.48) * 40) * (t > 0.48)
    x = 0.7 * tone + 2.0 * n / (np.abs(n).max() + 1e-9) * 0.4 + 0.8 * pop_
    return 0.85 * x / np.abs(x).max()


def jingle(dur=1.9):
    """Eigen ijscokar-deuntje (speeldoos, zelf gecomponeerd)."""
    out = np.zeros(int(dur * SR))
    notes = [(0.0, 784), (0.18, 988), (0.36, 1175), (0.54, 988), (0.72, 1319), (0.9, 1175), (1.08, 988), (1.26, 1568)]
    for at, f in notes:
        t = _t(0.55)
        h = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 7)
        i = int(at * SR); out[i:i + len(h)] += h[: len(out) - i]
    return 0.7 * out / np.abs(out).max()


def pluck(dur=0.35):
    """Pluk haar die eraf schiet: 'plink' + omhoog glijdende toon."""
    t = _t(dur)
    f = 600 * (2 ** (t * 9))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
    x += 0.6 * np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 40)
    return 0.8 * x / np.abs(x).max()


def wig(dur=0.9):
    """Pruik vliegt eraf: 'fwoep' + cartoon-'boing'."""
    t = _t(dur)
    n = _lowpass(_rng.standard_normal(len(t)), 0.2) * np.exp(-((t - 0.12) / 0.12) ** 2)
    f = 220 + 160 * np.sin(2 * np.pi * 6 * t) * np.exp(-t * 3)
    boing = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.5) * (t > 0.08)
    x = 1.2 * n / (np.abs(n).max() + 1e-9) + 0.7 * boing
    return 0.85 * x / np.abs(x).max()


def ding(dur=0.8):
    """Glim-'ting' (kale schedel die glanst)."""
    t = _t(dur)
    x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(2637, 6), (3951, 9), (5274, 14)])
    return 0.6 * x / np.abs(x).max()


def burp(dur=0.75):
    """Komische boer: lage, ratelende toon die wegzakt."""
    t = _t(dur)
    f = 95 - 35 * (t / dur)
    rattle = 1 + 0.6 * np.sign(np.sin(2 * np.pi * 28 * t))
    tone = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * rattle
    n = _lowpass(_rng.standard_normal(len(t)), 0.05)
    env = np.minimum(1, t / 0.04) * np.exp(-np.maximum(0, t - 0.35) * 7)
    x = (tone + 3 * n / (np.abs(n).max() + 1e-9)) * env
    return 0.9 * x / np.abs(x).max()


def cash(dur=0.8):
    """Kassa: 'tsjing' + muntjes."""
    t = _t(dur)
    bell = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in ((2093, 5), (2637, 6), (3136, 7)))
    coins = np.zeros(len(t))
    for k in range(6):
        d = 0.1 + k * 0.07; m = t > d
        coins[m] += np.sin(2 * np.pi * (4200 + 300 * k) * (t[m] - d)) * np.exp(-(t[m] - d) * 40)
    x = bell + 0.6 * coins
    return 0.8 * x / np.abs(x).max()


def alarm(dur=1.6):
    """Alarm van een basis: twee tonen die elkaar afwisselen (blokgolf, wat gefilterd)."""
    t = _t(dur)
    f = np.where((t * 6).astype(int) % 2 == 0, 880, 660)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.5 + 0.5 * np.sin(ph)
    x = _lowpass(x, 0.35) * np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.1)
    return 0.7 * x / np.abs(x).max()


def wahwah(dur=1.5):
    """Sneu: 'wah-wah-wah-waaah' (dalende trombone-achtige tonen)."""
    t = _t(dur)
    x = np.zeros(len(t))
    for k, (f0, a, b) in enumerate(((311, 0.0, 0.3), (293, 0.32, 0.62), (277, 0.64, 0.94), (262, 0.96, 1.5))):
        m = (t >= a) & (t < b); tt = t[m] - a; L = b - a
        f = f0 * (1 - (0.06 if k == 3 else 0.0) * tt / L) * (1 + 0.012 * np.sin(2 * np.pi * 6 * tt))
        ph = 2 * np.pi * np.cumsum(f) / SR
        env = np.minimum(1, tt / 0.03) * np.minimum(1, (L - tt) / 0.06)
        x[m] = env * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph))
    x = _lowpass(x, 0.25)
    return 0.8 * x / np.abs(x).max()


MAKERS = {"alarm": alarm, "wahwah": wahwah, "burp": burp, "cash": cash, "pluck": pluck, "wig": wig, "ding": ding, "crinkle": crinkle, "squelch": squelch, "jingle": jingle, "scratch": scratch, "clink": clink, "crunch": crunch, "sparkle": sparkle, "crash": crash, "whirr": whirr, "poof": poof, "whoosh": whoosh, "pop": pop, "impact": impact, "riser": riser, "sting": sting}
GAIN = {"alarm": 0.35, "wahwah": 0.6, "burp": 0.8, "cash": 0.55, "pluck": 0.55, "wig": 0.75, "ding": 0.45, "crinkle": 0.6, "squelch": 0.7, "jingle": 0.5, "scratch": 0.85, "clink": 0.5, "crunch": 0.6, "sparkle": 0.45, "crash": 0.8, "whirr": 0.45, "poof": 0.75, "whoosh": 0.55, "pop": 0.45, "impact": 0.8, "riser": 0.5, "sting": 0.85}


def build_track(events: list[dict], duration: float) -> np.ndarray:
    track = np.zeros(int((duration + 3) * SR))
    cache = {}
    for ev in events:
        k = ev["type"]
        if k not in MAKERS:  # bv. "cam": alleen een camera-instructie, geen geluid
            continue
        if k not in cache:
            cache[k] = MAKERS[k]()
        s = cache[k] * GAIN[k]
        # riser eindigt óp het moment, de rest begint erop
        start = ev["t"] - (len(s) / SR if k == "riser" else 0)
        i = max(0, int(start * SR))
        track[i:i + len(s)] += s[: len(track) - i]
    return track[: int(duration * SR)]


# ---------- sfeergeluid per decor (ambience), ook zelf gesynthetiseerd ----------
def _band(n, lo, hi, seed):
    """Ruis met alleen frequenties tussen lo en hi Hz (FFT-masker, snel voor lange stukken)."""
    r = np.random.default_rng(seed)
    spec = np.fft.rfft(r.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    spec[(f < lo) | (f > hi)] = 0
    x = np.fft.irfft(spec, n)
    return x / (np.abs(x).max() + 1e-9)


def _slow(n, rate, seed, depth=0.5):
    """Langzame amplitude-golf (mensen die door elkaar praten zwellen aan en af)."""
    r = np.random.default_rng(seed)
    pts = r.uniform(1 - depth, 1, int(n / SR * rate) + 3)
    return np.interp(np.arange(n) / SR * rate, np.arange(len(pts)), pts)


def _ambience(kind, dur, seed=7):
    n = int(dur * SR)
    r = np.random.default_rng(seed)
    if kind == "diner":   # geroezemoes + bestek dat tikt + koffiemachine-ruis
        x = 0.22 * _band(n, 250, 1400, seed) * _slow(n, 3.0, seed + 1, 0.6) + 0.05 * _band(n, 60, 200, seed + 2)
        c = clink(0.3)
        for t0 in np.cumsum(r.uniform(0.9, 2.6, int(dur) + 2)):
            i = int(t0 * SR)
            if i < n: x[i:i + len(c)] += 0.12 * r.uniform(0.4, 1) * c[: n - i]
        return x
    if kind == "aeropuerto":   # grote hal: lage galm, verre stemmen, af en toe een omroep-gong
        x = 0.18 * _band(n, 40, 300, seed) + 0.1 * _band(n, 300, 1200, seed + 3) * _slow(n, 1.5, seed + 4, 0.5)
        t = _t(1.4)
        gong = sum(np.sin(2 * np.pi * f * t[: len(t)]) * np.exp(-3 * t) for f in (659, 523))
        for t0 in (1.5, 9.0, 17.0):
            i = int(t0 * SR)
            if i < n: x[i:i + len(gong)] += 0.07 * gong[: n - i]
        return x
    if kind == "escuela":   # klaslokaal: zacht roezemoes + klok die tikt
        x = 0.1 * _band(n, 300, 1600, seed) * _slow(n, 2.0, seed + 5, 0.6) + 0.04 * _band(n, 50, 200, seed + 6)
        tick = _band(int(0.012 * SR), 2000, 6000, seed + 7) * np.exp(-np.linspace(0, 6, int(0.012 * SR)))
        for k in range(int(dur)):
            i = int(k * SR)
            x[i:i + len(tick)] += 0.15 * tick[: n - i]
        return x
    if kind.startswith("pueblo"):   # buiten: wind + af en toe een vogeltje
        x = 0.12 * _band(n, 80, 600, seed) * _slow(n, 0.5, seed + 8, 0.6)
        t = _t(0.18)
        for t0 in np.cumsum(r.uniform(1.5, 4, int(dur) + 2)):
            i = int(t0 * SR)
            f0 = r.uniform(2600, 3600)
            chirp = np.sin(2 * np.pi * (f0 + 1500 * np.sin(np.pi * t / 0.18)) * t) * np.sin(np.pi * t / 0.18)
            if i < n: x[i:i + len(chirp)] += 0.05 * chirp[: n - i]
        return x
    if kind == "sala_noche":   # nacht: krekels
        x = 0.03 * _band(n, 60, 300, seed)
        t = np.arange(n) / SR
        x += 0.03 * np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 28 * t) > 0.3) * (np.sin(2 * np.pi * 0.7 * t) > 0)
        return x
    return 0.05 * _band(n, 60, 400, seed)   # binnen (sala e.d.): zachte kamertoon


def ambience_track(scenes: list[dict], duration: float, gain=0.5) -> np.ndarray:
    """Sfeergeluid per scène (op het decor), met korte crossfades; ligt zacht onder stem en muziek."""
    track = np.zeros(int(duration * SR))
    fade = int(0.15 * SR)
    for k, sc in enumerate(scenes):
        a, b = sc["start"], scenes[k + 1]["start"] if k + 1 < len(scenes) else duration
        i, j = int(a * SR), min(len(track), int(b * SR) + fade)
        if j <= i: continue
        x = _ambience(sc.get("background", ""), (j - i) / SR + 0.01, seed=7 + sum(map(ord, sc.get("background", ""))) % 50)[: j - i]
        env = np.ones(j - i); m = min(fade, (j - i) // 2)
        env[:m] = np.linspace(0, 1, m); env[-m:] = np.linspace(1, 0, m)
        track[i:j] += gain * x * env
    return track
