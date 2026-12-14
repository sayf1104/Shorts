#!/usr/bin/env python3
"""THE NEIGHBOURS — pipeline voor één aflevering.

  python neighbours/make.py neighbours/episodes/ep01          # alles
  python neighbours/make.py neighbours/episodes/ep01 --from render

Stappen:
  voice    Kokoro TTS per regel  -> audio/line_NN.wav (24 kHz -> 48 kHz)
  timing   faster-whisper woordtijden (spelling altijd uit het script) + Rhubarb-mondvormen
  timeline regels achter elkaar met pauzes, beats/acties per regel -> timeline.json
  render   SVG per frame in Chromium (Playwright, parallel) -> frames/*.png
  mix      stem + geluidseffecten + muziek (ducking), -14 LUFS / -1 dBTP -> out/epNN.mp4 + cover + teksten
"""
import argparse, json, math, re, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
MODELS = ROOT / "models"
SR = 48000
FPS = 30
STEPS = ["voice", "timing", "timeline", "render", "mix"]

CAST = {   # stemmen (Kokoro, Apache-2.0). Eén stem per personage, nooit wisselen.
    "narrator": {"voice": "am_michael", "lang": "en-us", "speed": 1.0},   # verteller (derde persoon, niet in beeld)
    "gary": {"voice": "am_fenrir", "lang": "en-us", "speed": 1.0},
    "doug": {"voice": "bm_lewis", "lang": "en-gb", "speed": 0.95},
}


# ---------------------------------------------------------------- audio helpers
def read_wav(p: Path) -> np.ndarray:
    with wave.open(str(p)) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        if w.getnchannels() == 2:
            a = a.reshape(-1, 2).mean(1)
        if w.getframerate() != SR:
            x = np.arange(0, len(a), w.getframerate() / SR)
            a = np.interp(x, np.arange(len(a)), a).astype(np.float32)
    return a


def write_wav(p: Path, a: np.ndarray, sr: int = SR) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    a = np.clip(a, -1, 1)
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((a * 32767).astype(np.int16).tobytes())


def clean(text: str) -> str:
    return text.replace("*", "")


# ---------------------------------------------------------------- 1. voice
def step_voice(ep: Path, script: dict) -> None:
    from kokoro_onnx import Kokoro
    k = Kokoro(str(MODELS / "kokoro" / "kokoro-v1.0.onnx"), str(MODELS / "kokoro" / "voices-v1.0.bin"))
    for i, ln in enumerate(script["lines"], 1):
        c = CAST[ln["who"]]
        samples, sr = k.create(ln.get("say", clean(ln["text"])), voice=c["voice"], speed=c["speed"] * ln.get("speed", 1.0) * script.get("speed", 1.0), lang=c["lang"])
        a = np.asarray(samples, dtype=np.float32)
        x = np.arange(0, len(a), sr / SR)
        a = np.interp(x, np.arange(len(a)), a).astype(np.float32)
        # stilte aan begin/eind wegknippen, piek op -3 dB
        nz = np.where(np.abs(a) > 0.01)[0]
        if len(nz):
            a = a[max(0, nz[0] - int(0.03 * SR)): nz[-1] + int(0.08 * SR)]
        a *= 0.7 / (np.abs(a).max() + 1e-9)
        write_wav(ep / "audio" / f"line_{i:02d}.wav", a)
        print(f"  regel {i} ({ln['who']}): {len(a) / SR:.2f}s")


# ---------------------------------------------------------------- 2. timing
def step_timing(ep: Path, script: dict) -> None:
    from faster_whisper import WhisperModel
    m = WhisperModel(str(MODELS / "faster-whisper-small"), device="cpu", compute_type="int8")
    out = {}
    for i, ln in enumerate(script["lines"], 1):
        wav = ep / "audio" / f"line_{i:02d}.wav"
        a = read_wav(wav)
        a16 = np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
        segs, _ = m.transcribe(a16, language="en", word_timestamps=True, beam_size=5)
        heard = [w for s in segs for w in (s.words or [])]
        words = ln["text"].split()
        dur = len(a) / SR
        if len(heard) == len(words):
            times = [(w.start, w.end) for w in heard]
        else:   # aantal klopt niet: verdeel naar lettergrepen-lengte tussen eerste en laatste gehoorde woord
            t0 = heard[0].start if heard else 0.0
            t1 = heard[-1].end if heard else dur
            L = [max(2, len(re.sub(r"[^A-Za-z0-9]", "", w))) for w in words]
            acc, times = t0, []
            for n in L:
                d = (t1 - t0) * n / sum(L); times.append((acc, acc + d)); acc += d
        print(f"  regel {i}: Whisper hoorde: {' '.join(w.word.strip() for w in heard)}")
        # Rhubarb: mondvormen
        txt = ep / "audio" / f"line_{i:02d}.txt"
        txt.write_text(clean(ln.get("say", ln["text"])))
        rh = MODELS / "rhubarb" / "Rhubarb-Lip-Sync-1.14.0-Linux" / "rhubarb"
        res = subprocess.run([str(rh), "-r", "phonetic", "-f", "json", "-d", str(txt), "--extendedShapes", "GHX", str(wav)],
                             capture_output=True, text=True)
        cues = json.loads(res.stdout)["mouthCues"] if res.returncode == 0 else []
        out[str(i)] = {"dur": dur, "words": [{"w": w, "s": round(s, 3), "e": round(e, 3)} for w, (s, e) in zip(words, times)],
                       "cues": [{"s": c["start"], "e": c["end"], "v": c["value"]} for c in cues]}
    (ep / "audio" / "timing.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))


# ---------------------------------------------------------------- 3. timeline
def step_timeline(ep: Path, script: dict) -> dict:
    tm = json.loads((ep / "audio" / "timing.json").read_text())
    t = script.get("lead_in", 0.5)
    cold = script.get("cold_open")
    if cold:   # vooraf: 0,1 s + die regel + 0,25 s vasthouden + 0,4 s terugspoelen
        C = round(0.1 + tm[str(cold["line"])]["dur"] + 0.25 + 0.4, 3)
        t = C + 0.12
    lines, voice_parts = [], [np.zeros(int(t * SR), np.float32)]
    for i, ln in enumerate(script["lines"], 1):
        info = tm[str(i)]
        a = read_wav(ep / "audio" / f"line_{i:02d}.wav")
        start = t
        words = [{"w": w["w"].replace("*", ""), "kw": w["w"].startswith("*"), "s": round(start + w["s"], 3), "e": round(start + w["e"], 3)}
                 for w in info["words"]]
        lines.append({**ln, "id": i, "start": round(start, 3), "end": round(start + info["dur"], 3), "words": words,
                      "cues": [{"s": round(start + c["s"], 3), "e": round(start + c["e"], 3), "v": c["v"]} for c in info["cues"]]})
        pause = ln.get("pause", script.get("pause", 0.45))
        voice_parts += [a, np.zeros(int(pause * SR), np.float32)]
        t = start + info["dur"] + pause
    voice_parts.append(np.zeros(int(script.get("tail", 1.0) * SR), np.float32))
    voice = np.concatenate(voice_parts)
    if cold:   # stem van die regel ook vooraan (zelfde audio = zelfde mondbewegingen)
        s0 = lines[cold["line"] - 1]["start"] - 0.1
        seg = voice[int(s0 * SR): int((s0 + C - 0.4) * SR)].copy()
        voice[: len(seg)] = seg
    write_wav(ep / "audio" / "voice.wav", voice)
    dur = len(voice) / SR
    # mond-envelop per frame (luidheid) voor lijfbeweging bij het praten
    hop = SR // FPS
    n = int(math.ceil(dur * FPS))
    env = np.array([np.sqrt(np.mean(voice[k * hop:(k + 1) * hop] ** 2) + 1e-12) for k in range(n)])
    env = np.clip(env / (np.percentile(env[env > 0.01], 90) if np.any(env > 0.01) else 1), 0, 1)
    # acties: "at": "kw0" = begin van keyword 0 van de regel, "start", "end" of een getal (s na begin regel)
    events = []
    for ln in lines:
        kws = [w for w in ln["words"] if w["kw"]]
        for a in ln.get("do", []):
            at = a.get("at", "start")
            if isinstance(at, (int, float)): tt = ln["start"] + at
            elif at == "end": tt = ln["end"]
            elif at.startswith("kw"): tt = kws[int(at[2:])]["s"] if len(kws) > int(at[2:]) else ln["start"]
            else: tt = ln["start"]
            events.append({**a, "t": round(tt + a.get("dt", 0), 3), "line": ln["id"]})
        for w in kws:
            events.append({"type": "pop", "t": w["s"], "line": ln["id"]})
    if cold:   # geluiden uit dat stuk vooraan herhalen + terugspoel-geluid
        for e in list(events):
            snd = e.get("sound", "pop" if e["type"] == "pop" else None)
            if snd and s0 <= e["t"] < s0 + C - 0.4:
                events.append({"type": "fx", "t": round(e["t"] - s0, 3), "sound": snd, "gain": e.get("gain", 1.0)})
        events.append({"type": "fx", "t": 0.0, "sound": "grow"})
        events.append({"type": "fx", "t": round(C - 0.42, 3), "sound": "rewind"})
    tl = {"id": script["id"], "title": script["title"], "headline": script.get("headline", ""), "fps": FPS,
          "frames": n, "duration": round(dur, 3), "lines": lines, "events": sorted(events, key=lambda e: e["t"]),
          "env": [round(float(x), 3) for x in env], "start_state": script.get("start_state", {})}
    if cold:
        tl["cold"] = {"dur": C, "src": round(s0, 3), "rewind": 0.4, "force": cold.get("force", {})}
    (ep / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False))
    print(f"  duur {dur:.2f}s, {n} frames, {len(lines)} regels")
    return tl


# ---------------------------------------------------------------- 4. render
def step_render(ep: Path, workers: int) -> None:
    fr = ep / "frames"
    if fr.exists():
        for p in fr.glob("*.png"): p.unlink()
    fr.mkdir(exist_ok=True)
    subprocess.run(["node", str(HERE / "renderer" / "render.js"), str(ep / "timeline.json"), str(fr), str(workers)], check=True)


# ---------------------------------------------------------------- 5. mix + post
def tone(f, d, sr=SR, kind="sine"):
    t = np.arange(int(d * sr)) / sr
    if kind == "sine": return np.sin(2 * np.pi * f * t)
    if kind == "tri": return 2 / np.pi * np.arcsin(np.sin(2 * np.pi * f * t))
    return np.sign(np.sin(2 * np.pi * f * t))


def env_ad(n, a=0.005, d=0.3, sr=SR):
    t = np.arange(n) / sr
    return np.minimum(1, t / a) * np.exp(-t / d)


def sfx(kind: str) -> np.ndarray:
    rng = np.random.default_rng(len(kind))
    if kind == "click":      # lichtschakelaar
        n = int(0.06 * SR); return (rng.standard_normal(n) * env_ad(n, 0.0005, 0.006)) * 0.9
    if kind == "pop":        # keyword
        n = int(0.09 * SR); f = 600 + 900 * np.exp(-np.arange(n) / (0.02 * SR))
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(n, 0.002, 0.03) * 0.25
    if kind == "lights_on":  # zoem + glinster
        n = int(0.9 * SR); t = np.arange(n) / SR
        hum = np.sin(2 * np.pi * 100 * t) * 0.15 * np.minimum(1, t / 0.05) * np.exp(-t / 0.6)
        tw = sum(np.sin(2 * np.pi * f * t) * env_ad(n, 0.003, 0.25) * np.roll(np.ones(n), 0) * (t > k * 0.07)
                 for k, f in enumerate([1568, 2093, 2637, 3136, 2349]))
        return hum + tw * 0.08
    if kind == "power_down":  # alles valt uit
        n = int(1.2 * SR); t = np.arange(n) / SR
        f = 220 * np.exp(-t * 2.2)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35 + rng.standard_normal(n) * 0.05) * np.exp(-t / 0.5)
    if kind == "boing":
        n = int(0.5 * SR); t = np.arange(n) / SR
        f = 180 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 5)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.18) * 0.4
    if kind == "sting":      # twist
        n = int(1.4 * SR); t = np.arange(n) / SR
        return sum(np.sin(2 * np.pi * f * t) for f in [110, 138.6, 164.8]) / 3 * env_ad(n, 0.01, 0.6) * 0.5
    if kind == "crickets":
        n = int(2.0 * SR); t = np.arange(n) / SR
        g = (np.sin(2 * np.pi * 28 * t) > 0.6) * ((t % 0.7) < 0.25)
        return np.sin(2 * np.pi * 4300 * t) * g * 0.05
    n_ = lambda d: int(d * SR)
    if kind == "grow":       # voorwerp wordt groter: opzwellende toon + glinster
        n = n_(0.7); t = np.arange(n) / SR
        f = 180 * np.exp(t * 2.2)
        sw = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.05) * np.exp(-((t - 0.45) / 0.25) ** 2) * 0.3
        tw = sum(np.sin(2 * np.pi * fr * t) * (t > 0.35 + k * 0.05) * np.exp(-np.maximum(0, t - 0.35 - k * 0.05) / 0.12) for k, fr in enumerate([1568, 2093, 2637]))
        return sw + tw * 0.08
    if kind == "whoosh":
        n = n_(0.5); t = np.arange(n) / SR; x = rng.standard_normal(n)
        x = np.convolve(x, np.ones(12) / 12, mode="same")
        return x * np.sin(np.pi * t / 0.5) ** 2 * 0.5
    if kind in ("thud", "crash"):
        n = n_(0.7); t = np.arange(n) / SR
        f = 90 * np.exp(-t * 4)
        a = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.18) * 0.7 + rng.standard_normal(n) * np.exp(-t / 0.05) * 0.3
        if kind == "crash": a += rng.standard_normal(n) * np.exp(-t / 0.25) * 0.2
        return a
    if kind == "splash":
        n = n_(1.0); t = np.arange(n) / SR; x = rng.standard_normal(n)
        x = x - np.convolve(x, np.ones(30) / 30, mode="same")
        return x * np.minimum(1, t / 0.01) * np.exp(-t / 0.3) * 0.5
    if kind == "water":      # aanhoudend water/sproeier
        n = n_(2.2); t = np.arange(n) / SR; x = rng.standard_normal(n)
        x = x - np.convolve(x, np.ones(8) / 8, mode="same")
        return x * np.minimum(1, t / 0.1) * np.minimum(1, (2.2 - t) / 0.4) * 0.25
    if kind == "boom":
        n = n_(1.5); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * 55 * t) * 0.6 + rng.standard_normal(n) * 0.4) * np.exp(-t / 0.35) * 0.8
    if kind == "rocket":
        n = n_(1.6); t = np.arange(n) / SR; x = rng.standard_normal(n)
        f = 400 + 1600 * t
        return (x * 0.3 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15) * np.minimum(1, t / 0.05) * np.exp(-t / 0.9)
    if kind == "hiss":       # lucht/stoom
        n = n_(1.6); t = np.arange(n) / SR; x = rng.standard_normal(n)
        x = x - np.convolve(x, np.ones(4) / 4, mode="same")
        return x * np.minimum(1, t / 0.05) * np.exp(-t / 0.8) * 0.35
    if kind == "chirps":
        n = n_(2.0); t = np.arange(n) / SR; a = np.zeros(n)
        for k in range(14):
            i = int(rng.uniform(0, 1.7) * SR); m = n_(0.09); tt = np.arange(m) / SR
            f = rng.uniform(2500, 4200) + 2000 * tt / 0.09
            a[i:i + m] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.09) * 0.12
        return a
    if kind == "rain":
        n = n_(3.0); t = np.arange(n) / SR; x = rng.standard_normal(n)
        x = x - np.convolve(x, np.ones(3) / 3, mode="same")
        return x * np.minimum(1, t / 0.3) * np.minimum(1, (3.0 - t) / 0.6) * 0.2
    if kind == "rumble":
        n = n_(1.8); t = np.arange(n) / SR; x = np.convolve(rng.standard_normal(n), np.ones(200) / 200, mode="same")
        return x * 6 * np.minimum(1, t / 0.2) * np.exp(-t / 1.0)
    if kind == "clacks":     # dominostenen
        n = n_(2.2); a = np.zeros(n)
        for k in range(16):
            i = int(k * 0.12 * SR); m = n_(0.04)
            a[i:i + m] += rng.standard_normal(m) * env_ad(m, 0.0005, 0.008) * (0.5 + 0.3 * (k % 2))
        return a
    if kind == "bark":
        n = n_(0.9); a = np.zeros(n)
        for k in range(3):
            i = int(k * 0.28 * SR); m = n_(0.16); tt = np.arange(m) / SR
            f = 520 - 900 * tt
            a[i:i + m] += (np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.15 + rng.standard_normal(m) * 0.08) * np.sin(np.pi * tt / 0.16)
        return a
    if kind == "squish":
        n = n_(0.4); t = np.arange(n) / SR
        f = 300 * np.exp(-t * 6)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12) * 0.5
    if kind == "rewind":     # band dat terugspoelt
        n = n_(0.45); t = np.arange(n) / SR
        f = 900 + 2600 * t / 0.45 + 300 * np.sin(2 * np.pi * 38 * t)
        return (np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.08 + rng.standard_normal(n) * 0.06) * np.sin(np.pi * t / 0.45)
    if kind == "blast":      # luidspreker: één harde akkoordklap
        n = n_(1.6); t = np.arange(n) / SR
        a = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in [55, 82.4, 110, 164.8]) / 4
        return a * np.minimum(1, t / 0.005) * np.exp(-t / 0.5) * 0.45
    return np.zeros(1)


def music(dur: float, mood: str) -> np.ndarray:
    """Eigen deuntje (rechtenvrij): vrolijk walsje met belletjes (kerst) of pizzicato-baslijn."""
    sunny = mood != "xmas"
    bpm = 112 if not sunny else 116; beat = 60 / bpm
    out = np.zeros(int((dur + 2) * SR), np.float32)
    # eigen melodie (geen bestaand lied): pentatonisch, 8 maten
    mel = [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 9, 12, 9, 7]
    root = 261.63 if not sunny else 293.66
    if mood == "night": root = 246.94
    k = 0; t = 0.0
    while t < dur + 1:
        bar = int(t / (beat * 4))
        chord = [0, 4, 7] if bar % 4 in (0, 2) else ([5, 9, 12] if bar % 4 == 1 else [7, 11, 14])
        # bas op de tel
        f = root / 2 * 2 ** (chord[0] / 12)
        n = int(beat * 0.9 * SR); i = int(t * SR)
        out[i:i + n] += (tone(f, beat * 0.9, kind="tri") * env_ad(n, 0.005, 0.25) * 0.35)[: len(out) - i]
        # belletje-melodie op de achtste noten
        for h in (0, 0.5):
            note = mel[k % len(mel)]; k += 1
            fm = root * 2 * 2 ** (note / 12); n2 = int(beat * 0.5 * SR); i2 = int((t + h * beat) * SR)
            if sunny:   # marimba: korte, houtachtige toon
                b = (tone(fm, beat * 0.5) + 0.25 * tone(fm * 4.0, beat * 0.5)) * env_ad(n2, 0.002, 0.09)
            else:
                b = (tone(fm, beat * 0.5) + 0.4 * tone(fm * 2.76, beat * 0.5)) * env_ad(n2, 0.002, 0.18)
            out[i2:i2 + n2] += (b * 0.12)[: len(out) - i2]
        # sleebellen (ruis) op elke tel
        n3 = int(0.12 * SR); i3 = int(t * SR)
        rng = np.random.default_rng(k)
        hp = np.diff(rng.standard_normal(n3 + 1))
        out[i3:i3 + n3] += (hp * env_ad(n3, 0.002, 0.04) * (0.02 if sunny else 0.05))[: len(out) - i3]
        t += beat
    return out[: int(dur * SR)]


def step_mix(ep: Path, script: dict) -> None:
    tl = json.loads((ep / "timeline.json").read_text())
    voice = read_wav(ep / "audio" / "voice.wav")
    n = len(voice); dur = n / SR
    fx = np.zeros(n + SR * 3, np.float32)
    for e in tl["events"]:
        s = e.get("sound", "pop" if e["type"] == "pop" else None)
        if not s: continue
        a = sfx(s); a = a / max(1.0, float(np.abs(a).max()) / 0.7) * e.get("gain", 1.0); i = int(e["t"] * SR)
        fx[i:i + len(a)] += a[: len(fx) - i]
    fx = fx[:n]
    mu = music(dur, script.get("music", "xmas"))
    # muziek valt stil bij "music_stop" (bv. als de stroom uitvalt)
    for e in tl["events"]:
        if e["type"] == "music_stop":
            i = int(e["t"] * SR); mu[i:] *= np.exp(-np.arange(len(mu) - i) / (0.05 * SR))
    # ducking onder de stem
    hop = SR // 100
    rms = np.array([np.sqrt(np.mean(voice[k:k + hop] ** 2)) for k in range(0, n, hop)])
    duck = np.repeat(np.where(rms > 0.02, 0.35, 1.0), hop)[:n]
    duck = np.convolve(duck, np.ones(int(0.12 * SR)) / int(0.12 * SR), mode="same")
    mix = voice + fx * 0.8 + mu[:n] * 0.5 * duck
    write_wav(ep / "audio" / "mix.wav", mix * 0.8)
    out = HERE / "out" / tl["id"]; out.mkdir(parents=True, exist_ok=True)
    mp4 = out / f"{tl['id']}.mp4"
    tmp = ep / "raw.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", str(ep / "frames" / "f_%05d.png"),
                    "-i", str(ep / "audio" / "mix.wav"), "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                    "-pix_fmt", "yuv420p", "-profile:v", "high", "-c:a", "pcm_s16le", "-shortest", str(tmp)], check=True)
    # twee-pass loudnorm naar -14 LUFS / -1 dBTP
    r = subprocess.run(["ffmpeg", "-i", str(tmp), "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rindex("{"):])
    ln = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=false")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp), "-c:v", "copy", "-af", ln, "-ar", "48000", "-ac", "2",
                    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(mp4)], check=True)
    tmp.unlink()
    # korte clips: loudnorm komt soms net te laag uit -> meten en bijstellen (piek blijft onder -1 dBTP)
    r = subprocess.run(["ffmpeg", "-i", str(mp4), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)[-1]); P = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r.stderr)[-1])
    gain = min(-14 - I, -1.0 - P)
    if abs(gain) > 0.2:
        fixed = out / "tmp.mp4"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(mp4), "-c:v", "copy", "-af", f"volume={gain:.2f}dB", "-c:a", "aac", "-b:a", "192k",
                        "-movflags", "+faststart", str(fixed)], check=True)
        fixed.replace(mp4)
    # cover = gekozen frame
    ct = script.get("cover_time", 1.0)
    if "cover_line" in script: ct = tl["lines"][script["cover_line"] - 1]["end"] + script.get("cover_dt", 0.6)
    cf = min(tl["frames"] - 1, int(ct * FPS))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(ep / "frames" / f"f_{cf:05d}.png"), str(out / "cover.png")], check=True)
    # teksten
    cap = ep / "captions.md"
    if cap.exists():
        blocks = re.findall(r"```\n(.*?)```", cap.read_text(), re.S)
        for name, b in zip(["youtube_title", "youtube_description", "reels_caption", "tiktok_caption", "tiktok_pinned_comment", "youtube_tags"], blocks):
            (out / f"{name}.txt").write_text(b.strip() + "\n")
    print(f"Klaar: {mp4}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ep"); ap.add_argument("--from", dest="start", default="voice", choices=STEPS)
    ap.add_argument("--to", dest="end", default="mix", choices=STEPS)
    ap.add_argument("--workers", type=int, default=4)
    a = ap.parse_args()
    ep = Path(a.ep).resolve()
    script = json.loads((ep / "script.json").read_text())
    todo = STEPS[STEPS.index(a.start):STEPS.index(a.end) + 1]
    if "voice" in todo: print("[1] Stemmen"); step_voice(ep, script)
    if "timing" in todo: print("[2] Timing + mondvormen"); step_timing(ep, script)
    if "timeline" in todo: print("[3] Tijdlijn"); step_timeline(ep, script)
    if "render" in todo: print("[4] Beeld"); step_render(ep, a.workers)
    if "mix" in todo: print("[5] Geluid + export"); step_mix(ep, script)


if __name__ == "__main__":
    main()
