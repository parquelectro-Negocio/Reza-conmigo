# Genera muestras de voces mas naturales para comparar. Deja todo en out/.
import os, subprocess, sys, traceback, json
os.makedirs("out", exist_ok=True)
T = ("Dios mío, ven en mi auxilio. Señor, date prisa en socorrerme. "
     "Gloria al Padre, y al Hijo, y al Espíritu Santo. Como era en el principio, ahora y siempre, "
     "por los siglos de los siglos. Amén. Aleluya. "
     "El Señor es mi pastor, nada me falta: en verdes praderas me hace recostar.")
hechas = []
def mp3(wav, nombre, desc):
    subprocess.run(["ffmpeg","-v","error","-y","-i",wav,"-ac","1","-b:a","64k",f"out/{nombre}.mp3"], check=True)
    hechas.append([nombre, desc]); print("OK", nombre, flush=True)
import soundfile as sf
try:
    from kokoro import KPipeline
    import numpy as np
    p = KPipeline(lang_code="e")
    for v, d in [("ef_dora","Kokoro, Dora (mujer)"),("em_alex","Kokoro, Alex (varón)"),("em_santa","Kokoro, Santa (varón)")]:
        a = np.concatenate([x[2] for x in p(T, voice=v, speed=0.95)]); sf.write("/tmp/k.wav", a, 24000); mp3("/tmp/k.wav", "kokoro-"+v, d)
except Exception: traceback.print_exc()
try:
    os.environ["COQUI_TOS_AGREED"] = "1"
    from TTS.api import TTS
    tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2")
    print("hablantes:", tts.speakers[:60], flush=True)
    for s, d in [("Ana Florence","XTTS, Ana (mujer)"),("Sofia Hellen","XTTS, Sofía (mujer)"),("Claribel Dervla","XTTS, Claribel (mujer)"),("Tammie Ema","XTTS, Tammie (mujer)"),("Dionisio Schuyler","XTTS, Dionisio (varón)"),("Andrew Chipper","XTTS, Andrew (varón)"),("Marcos Rudaski","XTTS, Marcos (varón)")]:
        try:
            tts.tts_to_file(text=T, speaker=s, language="es", file_path="/tmp/x.wav"); mp3("/tmp/x.wav", "xtts-"+s.split()[0].lower(), d)
        except Exception as e: print("falla", s, e)
except Exception: traceback.print_exc()
json.dump(hechas, open("out/lista.json","w"), ensure_ascii=False)
import html
items=[("../muestras/1.mp3","0. Daniela (la que usás ahora)")]+[(f"{n}.mp3",f"{i}. {d}") for i,(n,d) in enumerate(hechas,1)]
li="".join(f'<li><b>{html.escape(d)}</b><audio controls preload="none" src="{f}"></audio></li>' for f,d in items)
open("out/index.html","w").write(f'''<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Comparar voces</title><style>body{{font:18px/1.4 system-ui,sans-serif;max-width:640px;margin:auto;padding:20px}}ul{{padding:0}}li{{list-style:none;margin:0 0 22px}}audio{{width:100%;margin-top:6px}}</style><h1>Comparar voces</h1><p>Todas leen el mismo texto. Escuchalas y decile a Claude el número de la que más te guste.</p><ul>{li}</ul><p><a href="../">Volver a Rezá conmigo</a></p></html>''')
