# Escucha los rezos grabados de un dia con Whisper y lista las palabras que no se entienden.
import json, glob, subprocess, re, unicodedata, difflib, collections, numpy as np
from faster_whisper import WhisperModel
W = WhisperModel("small", device="cpu", compute_type="int8")
def norm(t):
    t = unicodedata.normalize("NFD", t.lower()); t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.findall(r"[a-zñ]+", t)
malas = collections.Counter(); ejemplos = {}; total = 0
for f in sorted(glob.glob("sitio/dia/*.json")):
    D = json.load(open(f))
    for h, P in D.items():
        a = P["audio"].get("ar1"); 
        if not a: continue
        mp3 = "sitio/dia/" + a["f"]
        for s, c in zip(P["segs"], a["cue"]):
            ini, txt, fin = c
            if fin - txt < 0.3: continue
            pcm = subprocess.run(["ffmpeg","-v","error","-ss",str(txt),"-to",str(fin),"-i",mp3,"-ar","16000","-ac","1","-f","f32le","-"],capture_output=True).stdout
            seg, _ = W.transcribe(np.frombuffer(pcm, np.float32), language="es", beam_size=5, condition_on_previous_text=False)
            oido = norm(" ".join(x.text for x in seg)); orig = norm(s["text"]); total += len(orig)
            sm = difflib.SequenceMatcher(None, orig, oido, autojunk=False)
            for op, i1, i2, j1, j2 in sm.get_opcodes():
                if op in ("replace", "delete"):
                    for w in orig[i1:i2]:
                        if len(w) < 3: continue
                        malas[w] += 1
                        ejemplos.setdefault(w, " ".join(oido[j1:j2]) or "(nada)")
    print("listo", f, flush=True)
print("PALABRAS", total)
for w, n in malas.most_common(120): print(f"MAL {n:3d} {w} -> {ejemplos[w]}")
