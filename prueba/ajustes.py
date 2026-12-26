# Prueba de sonidos: indica a la voz el fonema exacto para las palabras con G y J dificiles.
import io, wave, re, unicodedata, numpy as np, subprocess
from piper_tts import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel
V = PiperVoice.load("cache/voces/es_AR-daniela-high.onnx"); W = WhisperModel("small", device="cpu", compute_type="int8")
def norm(t):
    t = unicodedata.normalize("NFC", t.lower()); return re.findall(r"[a-zñáéíóúü]+", t)
def sinac(w): return "".join(c for c in unicodedata.normalize("NFD", w) if unicodedata.category(c) != "Mn")
def voz(t, **a):
    b = io.BytesIO()
    with wave.open(b, "wb") as w: V.synthesize_wav(t, w, syn_config=SynthesisConfig(sentence_silence=0.3, length_scale=1.16, **a))
    pcm = subprocess.run(["ffmpeg","-v","error","-i","-","-ar","16000","-ac","1","-f","f32le","-"], input=b.getvalue(), capture_output=True).stdout
    return np.frombuffer(pcm, np.float32)
def oir(x): return [sinac(w) for w in norm(" ".join(s.text for s in W.transcribe(x, language="es", beam_size=5, condition_on_previous_text=False)[0]))]
def fon(w): return "".join("".join(p) for p in V.phonemize(w))
P = [("Gloria al Padre, y al Hijo, y al Espíritu Santo.", "Gloria"), ("El Señor nos bendiga y nos guarde.", "bendiga"),
     ("El Señor nos bendiga y nos guarde.", "Señor"), ("venga a nosotros tu reino", "venga"),
     ("por los siglos de los siglos, amén.", "siglos"), ("Gloria al Padre, y al Hijo, y al Espíritu Santo.", "Hijo"),
     ("Bendito sea el Señor, Dios de Israel.", "Bendito"), ("Bendito sea el Señor, Dios de Israel.", "Israel"),
     ("y danos hoy nuestro pan de cada día", "danos"), ("el perdón de sus pecados", "perdón")]
print("prueba de [[ ]]:", fon("Gloria"), flush=True)
for frase, pal in P:
    f0 = fon(pal); vari = {"texto": pal, "fonemas": f0, "g dura": f0.replace("ɣ", "ɡ"), "j fuerte": f0.replace("x", "χ"), "b y d duras": f0.replace("β", "b").replace("ð", "d"),
                          "todo duro": f0.replace("ɣ", "ɡ").replace("β", "b").replace("ð", "d"), "acento": f0 if "ˈ" in f0 else "ˈ" + f0}
    obj = sinac(pal.lower()); r = []
    for k, v in vari.items():
        t = frase.replace(pal, v if k == "texto" else f"[[ {v} ]]", 1)
        try: ok = sum(obj in oir(voz(t, noise_scale=ns, noise_w_scale=nw)) for ns, nw in [(0.667,0.8),(0.45,0.5),(0.3,0.3),(0.6,0.6)])
        except Exception as e: ok = "err:" + str(e)[:40]
        r.append(f"{k}={v}:{ok}/4")
    print("PALABRA", pal, " | ".join(r), flush=True)
