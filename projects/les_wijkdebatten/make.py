"""Wijkdebatten Feijenoord - social video (1080x1920, ~30 s) voor Stichting L.E.S.

Losse productie naast het Dorpsdrama-kanaal. Foto's -> Ken Burns + teksten (PIL) -> ffmpeg.
Gebruik: python projects/les_wijkdebatten/make.py <fotomap> <uitvoermap>
"""
import subprocess, sys, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pipeline.music import pad, pluck, kick, hat, snare, mtof, SR  # noqa: E402
from pipeline.sfx import whoosh, impact, pop  # noqa: E402

W, H, FPS = 1080, 1920, 30
BPM = 120
BEAT = 60 / BPM
YELLOW = (255, 214, 10)
NAVY = (14, 27, 61)
F_BLACK = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
F_BOLD = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"

# foto (bestand), pan: (cx, cy, zoom) begin -> eind, in bronpixels (2576x1932)
# tekst: regels (tekst, stijl) ; stijl: big | hl (geel kader) | small | list
SCENES = [
    dict(img="c77e1eb4", beats=8, a=(1950, 966, 1.12), b=(1250, 966, 1.0), hook=True,
         lines=[("JONGERENRAAD FEIJENOORD", "small"), ("WIJKDEBATTEN", "big"), ("FEIJENOORD", "hl")]),
    dict(img="e9ede5bb", beats=6, a=(900, 1000, 1.05), b=(1150, 966, 1.15),
         lines=[("Alles zelf", "big"), ("voorbereid", "hl")],
         items=["Onderwerp kiezen", "Onderzoek doen", "Bronnen checken", "Argumenten bouwen"]),
    dict(img="3482a933", beats=6, a=(1610, 760, 1.85), b=(1450, 900, 1.35),
         lines=[("Onderwerp:", "small"), ("Meer dan een", "big"), ("pleintje", "hl")]),
    dict(img="ba09e950", beats=6, a=(1500, 966, 1.0), b=(1800, 966, 1.08),
         lines=[("En dan:", "small"), ("het debat", "big"), ("met de wijk", "hl")]),
    dict(img="b1a27411", beats=6, a=(1750, 900, 1.15), b=(1750, 966, 1.0),
         lines=[("Thema van de avond", "small"), ("Vrijheid", "big"), ("Gelijkheid", "big"), ("Solidariteit", "hl")]),
    dict(img="4c15b702", beats=6, a=(800, 966, 1.0), b=(1600, 966, 1.0),
         lines=[("Bewoners en", "big"), ("betrokkenen", "big"), ("praten mee", "hl")]),
    dict(img="dc315cae", beats=6, a=(1000, 1000, 1.12), b=(900, 966, 1.0),
         lines=[("Echte", "big"), ("gesprekken", "big"), ("aan één tafel", "hl")]),
    dict(img="fb252809", beats=6, a=(900, 1000, 1.0), b=(950, 1000, 1.12),
         lines=[("Samen", "big"), ("sterker", "hl")]),
    dict(img="a2e78c81", beats=10, a=(1290, 966, 1.0), b=(1290, 966, 1.06), end=True, lines=[]),
]


def font(path, size):
    return ImageFont.truetype(path, size)


def fit(txt, size, maxw):
    """Grootste lettergrootte <= size waarbij de regel binnen maxw past."""
    while size > 60 and font(F_BLACK, size).getbbox(txt)[2] > maxw:
        size -= 4
    return font(F_BLACK, size)


def grade(im):
    im = ImageEnhance.Contrast(im).enhance(1.08)
    im = ImageEnhance.Color(im).enhance(1.12)
    a = np.asarray(im).astype(np.float32)
    a[..., 0] *= 1.03
    a[..., 2] *= 0.97
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def ease(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def back_out(t):
    t = min(1, max(0, t))
    c = 1.6
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2


def kenburns(src, a, b, t, punch):
    cx = a[0] + (b[0] - a[0]) * ease(t)
    cy = a[1] + (b[1] - a[1]) * ease(t)
    z = (a[2] + (b[2] - a[2]) * ease(t)) * punch
    sh = src.height / z
    sw = sh * W / H
    cx = min(max(cx, sw / 2), src.width - sw / 2)
    cy = min(max(cy, sh / 2), src.height - sh / 2)
    s = sw / W
    return src.transform((W, H), Image.AFFINE, (s, 0, cx - sw / 2, 0, s, cy - sh / 2), Image.BICUBIC)


def text_layer(txt, style):
    """Geeft RGBA-afbeelding van één tekstregel."""
    if style == "big":
        f = fit(txt, 132, 900)
        bb = f.getbbox(txt)
        im = Image.new("RGBA", (bb[2] + 40, bb[3] + 40), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).text((20, 26), txt, font=f, fill=(0, 0, 0, 170))
        im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(8)))
        ImageDraw.Draw(im).text((20, 20), txt, font=f, fill="white")
        return im
    if style == "hl":
        f = fit(txt, 132, 860)
        bb = f.getbbox(txt)
        pw, ph = 34, 18
        im = Image.new("RGBA", (bb[2] + 2 * pw, bb[3] - bb[1] + 2 * ph + 12), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((0, 0, im.width - 1, im.height - 13), radius=22, fill=YELLOW)
        d.text((pw, ph - bb[1]), txt, font=f, fill=NAVY)
        return im.rotate(1.5, resample=Image.BICUBIC, expand=True)
    if style == "small":
        f = font(F_BOLD, 50)
        bb = f.getbbox(txt)
        im = Image.new("RGBA", (bb[2] + 52, bb[3] - bb[1] + 30), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=im.height // 2, fill=(*NAVY, 220))
        d.text((26, 15 - bb[1]), txt, font=f, fill=YELLOW)
        return im
    if style == "item":
        f = font(F_BOLD, 58)
        bb = f.getbbox(txt)
        im = Image.new("RGBA", (bb[2] + 120, bb[3] - bb[1] + 34), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=18, fill=(255, 255, 255, 235))
        d.ellipse((24, im.height // 2 - 17, 58, im.height // 2 + 17), fill=YELLOW)
        d.text((78, 17 - bb[1]), txt, font=f, fill=NAVY)
        return im
    raise ValueError(style)


def gradient():
    g = np.zeros((H, W, 4), np.uint8)
    y = np.arange(H)[:, None]
    bot = np.clip((y - 820) / 900, 0, 1) ** 1.3 * 215
    top = np.clip((420 - y) / 420, 0, 1) ** 1.5 * 140
    g[..., 3] = np.maximum(bot, top).astype(np.uint8)
    # lichte vignet
    xx = (np.arange(W)[None, :] - W / 2) / (W / 2)
    yy = (y - H / 2) / (H / 2)
    v = np.clip((xx ** 2 + yy ** 2) - 0.6, 0, 1) * 90
    g[..., 3] = np.maximum(g[..., 3], v.astype(np.uint8))
    return Image.fromarray(g, "RGBA")


def tag():
    """Vaste kopregel bovenin: merk."""
    f = font(F_BLACK, 40)
    t1, t2 = "STICHTING L.E.S.", "  ×  JONGERENRAAD"
    w1 = f.getbbox(t1)[2]
    w2 = font(F_BOLD, 40).getbbox(t2)[2]
    im = Image.new("RGBA", (w1 + w2 + 60, 76), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, im.width - 1, 75), radius=38, fill=(255, 255, 255, 235))
    d.text((30, 14), t1, font=f, fill=NAVY)
    d.text((30 + w1, 16), t2, font=font(F_BOLD, 40), fill=(60, 70, 100))
    return im


def end_card(bg, t):
    """Laatste beeld: geblurde foto + titel + info."""
    base = bg.filter(ImageFilter.GaussianBlur(14))
    ov = Image.new("RGBA", (W, H), (*NAVY, int(185 * ease(t / 0.4))))
    base = Image.alpha_composite(base.convert("RGBA"), ov)
    rows = [
        (text_layer("WIJKDEBATTEN", "big"), 560),
        (text_layer("FEIJENOORD", "hl"), 720),
        (text_layer("Jongeren maken de wijk", "item"), 960),
        (text_layer("bespreekbaar", "item"), 1060),
    ]
    for i, (lay, y) in enumerate(rows):
        p = ease((t - 0.25 - i * 0.15) / 0.35)
        if p <= 0:
            continue
        lay2 = lay.copy()
        lay2.putalpha(lay2.getchannel("A").point(lambda v: int(v * p)))
        base.alpha_composite(lay2, ((W - lay.width) // 2, int(y + 50 * (1 - p))))
    p = ease((t - 1.2) / 0.5)
    if p > 0:
        d = ImageDraw.Draw(base)
        f1, f2 = font(F_BLACK, 56), font(F_BOLD, 38)
        a = int(255 * p)
        for txt, f, y, c in [
            ("Praat jij de volgende keer mee?", f1, 1230, (*YELLOW, a)),
            ("Wijkbijeenkomst 8 december 2026", f2, 1330, (255, 255, 255, a)),
            ("Huis van de Wijk De Dam, Rotterdam", f2, 1380, (255, 255, 255, a)),
        ]:
            w = f.getbbox(txt)[2]
            d.text(((W - w) // 2, y), txt, font=f, fill=c)
    return base.convert("RGB")


def render(photos: Path, out: Path):
    out.mkdir(parents=True, exist_ok=True)
    srcs = {s["img"]: grade(ImageOps.exif_transpose(Image.open(next(photos.glob(s["img"] + "*")))).convert("RGB")) for s in SCENES}
    grad, brand = gradient(), tag()
    starts, t = [], 0.0
    for s in SCENES:
        starts.append(t)
        t += s["beats"] * BEAT
    total = t
    n = int(round(total * FPS))
    layers = [[text_layer(txt, st) for txt, st in s["lines"]] for s in SCENES]
    items = [[text_layer(x, "item") for x in s.get("items", [])] for s in SCENES]

    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-crf", "17",
                           "-preset", "medium", "-pix_fmt", "yuv420p", str(out / "video_noaudio.mp4")],
                          stdin=subprocess.PIPE)
    for fi in range(n):
        tt = fi / FPS
        si = max(i for i, st in enumerate(starts) if st <= tt + 1e-6)
        s, lt = SCENES[si], tt - starts[si]
        dur = s["beats"] * BEAT
        if s.get("end"):
            prev = kenburns(srcs[s["img"]], s["a"], s["b"], lt / dur, 1.0)
            frame = end_card(prev, lt)
        else:
            punch = 1 + 0.07 * (1 - ease(lt / 0.35))
            frame = kenburns(srcs[s["img"]], s["a"], s["b"], lt / dur, punch).convert("RGBA")
            frame.alpha_composite(grad)
            # tekst: regels van onder naar boven gestapeld, eindigend op y=1440
            lays = layers[si]
            its = items[si]
            heights = [l.height - (14 if st == "big" else 0) for l, (_, st) in zip(lays, s["lines"])]
            y = 1440 - sum(heights) - (len(its) * 100 + 30 if its else 0)
            y = max(y, 700)
            for k, (lay, h) in enumerate(zip(lays, heights)):
                p = (lt - 0.12 - k * 0.11) / 0.32
                if p > 0:
                    pe = back_out(p)
                    a = ease(p * 1.6)
                    l2 = lay
                    if a < 1:
                        l2 = lay.copy()
                        l2.putalpha(l2.getchannel("A").point(lambda v: int(v * a)))
                    frame.alpha_composite(l2, (70, int(y + 70 * (1 - pe))))
                y += h
            y += 30
            for k, lay in enumerate(its):  # lijstje: één item per tel
                p = (lt - 0.55 - k * BEAT * 0.9) / 0.25
                if p > 0:
                    pe = back_out(p)
                    frame.alpha_composite(lay, (int(70 - 120 * (1 - pe)), y))
                y += 100
            frame = frame.convert("RGB")
        frame = frame.convert("RGBA")
        frame.alpha_composite(brand, ((W - brand.width) // 2, 215))
        # voortgangsbalk
        d = ImageDraw.Draw(frame)
        d.rectangle((0, 0, int(W * tt / total), 12), fill=YELLOW)
        frame = frame.convert("RGB")
        # witte flits bij scènewissel
        if si > 0 and lt < 0.12:
            frame = Image.blend(frame, Image.new("RGB", (W, H), "white"), 0.7 * (1 - lt / 0.12))
        ff.stdin.write(frame.tobytes())
        if fi % 90 == 0:
            print(f"frame {fi}/{n}", flush=True)
    ff.stdin.close()
    ff.wait()
    return starts, total


def music(total, starts, path):
    """Warme, optimistische track: C - G - Am - F, 120 bpm, drums vanaf tel 1."""
    rng = np.random.default_rng(11)
    mix = np.zeros(int((total + 2) * SR))

    def add(sig, at, g=1.0):
        i = int(at * SR)
        j = min(len(mix), i + len(sig))
        if j > i:
            mix[i:j] += g * sig[: j - i]

    chords = [(60, [0, 4, 7]), (55, [0, 4, 7]), (57, [0, 3, 7]), (53, [0, 4, 7])]
    bar = 4 * BEAT
    t, ci = 0.0, 0
    while t < total + 1:
        root, iv = chords[ci % 4]
        add(pad([mtof(root - 12 + x) for x in iv] + [mtof(root + iv[1])], bar), t, 0.12)
        for b in range(4):
            add(pluck(mtof(root - 24), BEAT * 0.9, 0.2), t + b * BEAT, 0.24)
            add(kick(), t + b * BEAT, 0.34)  # four-on-the-floor
            if b % 2:
                add(snare(rng=rng), t + b * BEAT, 0.17)
        for s in range(8):
            add(hat(rng=rng), t + s * BEAT / 2 + BEAT / 4, 0.06)
            note = root + 12 + iv[[0, 1, 2, 1, 0, 2, 1, 2][s]] + (12 if s in (3, 6) else 0)
            add(pluck(mtof(note), BEAT * 0.5, 0.16), t + s * BEAT / 2, 0.11)
        t += bar
        ci += 1
    d = int(0.25 * SR)
    for _ in range(2):
        mix[d:] += 0.22 * mix[:-d]
    mix /= np.abs(mix).max() / 0.7
    # sfx
    add(impact(), 0.0, 0.5)
    for st in starts[1:]:
        add(whoosh(), st - 0.12, 0.35)
    end = starts[-1]
    for k in range(4):
        add(pop(), end + 0.25 + k * 0.15, 0.25)
    mix = mix[: int((total + 0.05) * SR)]
    fade = int(1.5 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())


def loudnorm_mux(out: Path):
    import json
    v, a, dst = out / "video_noaudio.mp4", out / "music.wav", out / "wijkdebatten_feijenoord.mp4"
    flt = "loudnorm=I=-14:TP=-1:LRA=11"
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(a), "-af", flt + ":print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    m = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
    flt2 = (f"{flt}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
            f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(v), "-i", str(a), "-af", flt2,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                    "-movflags", "+faststart", "-shortest", str(dst)], check=True)
    return dst


if __name__ == "__main__":
    photos, out = Path(sys.argv[1]), Path(sys.argv[2])
    starts, total = render(photos, out)
    music(total, starts, out / "music.wav")
    print(loudnorm_mux(out), f"{total:.1f} s")
