"""Makes the narration. One recording per beat, each in its speaker's voice, joined with short gaps.

    python voice.py <story folder> [target seconds]

Only the script text goes out, to Microsoft's free text-to-speech. Unchanged lines are reused.
"""
import asyncio, hashlib, json, os, subprocess, sys, wave
import numpy as np
import edge_tts

SR, FPS, FF = 48000, 30, os.environ.get("FFMPEG", "ffmpeg")
story = os.path.abspath(sys.argv[1]); target = float(sys.argv[2]) if len(sys.argv) > 2 else None
cast = json.load(open(os.path.join(os.path.dirname(__file__), "..", "cast.json"), encoding="utf8"))
plan = json.load(open(os.path.join(story, "plan.json"), encoding="utf8"))
cache = os.path.join(story, "audio"); os.makedirs(cache, exist_ok=True)
narrator = plan.get("narrator") or next(iter(plan["cast"]))


def voice_of(b):
    role = b.get("speaker") or narrator
    v = cast[plan["cast"].get(role, role)].get("voice")
    if not v: sys.exit(f"'{role}' has no voice (animals can't speak). Choose another speaker.")
    return v


async def speak(text, v, path):
    """One line from Microsoft's voices. The service sometimes goes quiet, so give up after 25 s and try again."""
    async def go():
        words = []; audio = b""
        async for x in edge_tts.Communicate(text, v["name"], rate=v["rate"], pitch=v["pitch"], boundary="WordBoundary").stream():
            if x["type"] == "audio": audio += x["data"]
            elif x["type"] == "WordBoundary": words.append([x["text"], x["offset"] / 1e7, x["duration"] / 1e7])
        return words, audio
    for n in range(4):
        try:
            words, audio = await asyncio.wait_for(go(), 25)
            if words: open(path, "wb").write(audio); return words
            why = "no speech came back"
        except Exception as e: why = str(e) or type(e).__name__
        if n < 3: print(f"voice service: {why}. Trying again..."); await asyncio.sleep(1 + 2 * n)
    sys.exit(f"The voice service did not answer ({why}) for: {text}\nCheck the internet and run voice again; finished lines are kept.")


async def line(b):
    v = voice_of(b); text = b.get("say") or b["text"]
    key = hashlib.sha1(json.dumps([text, v]).encode()).hexdigest()[:12]; mp3, meta = (os.path.join(cache, key + e) for e in (".mp3", ".json"))
    if not os.path.exists(meta):
        words = await speak(text, v, mp3)
        json.dump(words, open(meta, "w"))
    raw = subprocess.run([FF, "-v", "error", "-i", mp3, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy(), json.load(open(meta))


def trim(a, words):
    """Cut the silence the voice service adds around each line."""
    loud = np.where(np.abs(a) > 0.012)[0]; s = max(0, loud[0] - int(.02 * SR)); e = min(len(a), loud[-1] + int(.06 * SR))
    return a[s:e], [[w, max(0, t - s / SR), d] for w, t, d in words]


async def main():
    parts = [trim(*await line(b)) for b in plan["beats"]]
    gap = [b.get("gap", .08 if i else 0) for i, b in enumerate(plan["beats"])]
    total = sum(len(a) for a, _ in parts) / SR + sum(gap); speed = min(1.3, max(.85, total / target)) if target else 1.0
    if abs(speed - 1) > .02:
        sped = []
        for a, w in parts:
            raw = subprocess.run([FF, "-v", "error", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-i", "-", "-af", f"atempo={speed}", "-f", "f32le", "-"], input=a.tobytes(), capture_output=True, check=True).stdout
            sped.append((np.frombuffer(raw, np.float32), [[x, t / speed, d / speed] for x, t, d in w]))
        parts = sped
    t = 0.0; beats = []; out = []
    for i, ((a, w), g) in enumerate(zip(parts, gap)):
        hold = plan["beats"][i].get("hold", 0); n = round((g + len(a) / SR + hold) * FPS) / FPS          # beats start on whole frames
        seg = np.zeros(round(n * SR), np.float32); s = round(g * SR); m = min(len(a), len(seg) - s); peak = np.sqrt(np.mean(a ** 2)) + 1e-6; seg[s:s + m] = a[:m] * (.1 / peak); out.append(seg)
        beats.append({"t0": round(t, 4), "t1": round(t + n, 4), "voice": round(t + g, 4), "words": w}); t += n
    x = np.clip(np.concatenate(out + [np.zeros(int(plan.get("tail", .35) * SR), np.float32)]), -.98, .98)
    f = wave.open(os.path.join(story, "audio", "voice.wav"), "wb"); f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype(np.int16).tobytes()); f.close()
    k = SR // FPS; e = np.array([np.sqrt(np.mean(x[i:i + k] ** 2)) for i in range(0, len(x), k)]); e = np.clip((e / (np.percentile(e[e > .01], 92)) - .1) * 1.05, 0, 1)
    json.dump({"beats": beats, "env": [round(float(v), 2) for v in e]}, open(os.path.join(story, "timings.json"), "w"))
    nw = sum(len(w) for _, w in parts); print(f"voice: {t:.1f} s, {nw} words, {nw / t:.1f} words/s" + (f", speed x{speed:.2f}" if speed != 1 else ""))

if __name__ == "__main__":
    print("narrator voice: " + voice_of({})["name"])
    asyncio.run(main())
