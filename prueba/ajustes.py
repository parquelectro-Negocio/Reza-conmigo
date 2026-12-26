# 1) Compara ajustes de Daniela midiendo errores con Whisper sobre laudes y visperas reales.
# 2) Prueba formas de escribir las palabras dificiles.
import json, glob, io, wave, re, unicodedata, difflib, numpy as np, subprocess, itertools
from piper_tts import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel
V = PiperVoice.load("cache/voces/es_AR-daniela-high.onnx"); W = WhisperModel("small", device="cpu", compute_type="int8")
def norm(t):
    t = unicodedata.normalize("NFD", t.lower()); t = "".join(c for c in t if unicodedata.category(c) != "Mn"); return re.findall(r"[a-zñ]+", t)
def voz(t, **a):
    b = io.BytesIO()
    with wave.open(b, "wb") as w: V.synthesize_wav(t, w, syn_config=SynthesisConfig(sentence_silence=0.3, **a))
    pcm = subprocess.run(["ffmpeg","-v","error","-i","-","-ar","16000","-ac","1","-f","f32le","-"], input=b.getvalue(), capture_output=True).stdout
    return np.frombuffer(pcm, np.float32)
def oir(x): return norm(" ".join(s.text for s in W.transcribe(x, language="es", beam_size=5, condition_on_previous_text=False)[0]))
segs = []
for f in sorted(glob.glob("sitio/dia/*.json")):
    D = json.load(open(f))
    for h in ("laudes", "visperas"):
        segs += [s["text"] for s in D[h]["segs"] if len(s["text"]) > 15]
segs = segs[:70]
print("segmentos", len(segs), "palabras", sum(len(norm(s)) for s in segs), flush=True)
AJ = {"actual": dict(length_scale=1.16), "estable": dict(length_scale=1.16, noise_scale=0.45, noise_w_scale=0.5),
      "muy estable": dict(length_scale=1.16, noise_scale=0.3, noise_w_scale=0.3), "lento y estable": dict(length_scale=1.28, noise_scale=0.45, noise_w_scale=0.5),
      "expresivo": dict(length_scale=1.16, noise_scale=0.8, noise_w_scale=0.9)}
for n, a in AJ.items():
    err = tot = 0
    for t in segs:
        o = norm(t); h = oir(voz(t, **a)); tot += len(o)
        err += sum(max(i2 - i1, j2 - j1) for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, o, h, autojunk=False).get_opcodes() if op != "equal")
    print(f"AJUSTE {n:16s} errores {100*err/tot:.1f}%", flush=True)
# formas de escribir
P = [("Gloria al Padre, y al Hijo, y al Espíritu Santo.", "gloria", ["Gloria","Glooria","Glória","Gglória","Guloria"]),
     ("Gloria al Padre, y al Hijo, y al Espíritu Santo.", "hijo", ["Hijo","Ijo","Íjo","Híjo","Hijjo"]),
     ("por los siglos de los siglos, amén.", "siglos", ["siglos","síglos","sigglos","siiglos"]),
     ("El Señor nos bendiga y nos guarde.", "bendiga", ["bendiga","bendíga","bendigga","bendiiga"]),
     ("El Señor nos bendiga y nos guarde.", "señor", ["Señor","Seññor","Señór","Seniór"]),
     ("Bendito sea el Señor, Dios de Israel.", "israel", ["Israel","Isrrael","Israél","Isra-el","Is-rael"]),
     ("venga a nosotros tu reino", "venga", ["venga","vénga","vengga"]),
     ("José, hijo de Jacob.", "jose", ["José","Jjosé","Josée"]),
     ("el juramento que juró a nuestro padre Abrahán", "juramento", ["juramento","jjuramento","jurramento"])]
for frase, obj, cands in P:
    base = re.search(r"\b" + cands[0] + r"\b", frase, re.I)
    r = []
    for c in cands:
        t = frase[:base.start()] + c + frase[base.end():]
        ok = sum(obj in oir(voz(t, length_scale=1.16, noise_scale=ns, noise_w_scale=nw)) for ns, nw in [(0.667,0.8),(0.45,0.5),(0.3,0.3)])
        r.append(f"{c}:{ok}/3")
    print("PALABRA", obj, " ".join(r), flush=True)
