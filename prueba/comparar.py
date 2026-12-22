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
    for s, d in [("Ana Florence","XTTS, Ana (mujer)"),("Sofia Hellen","XTTS, Sofía (mujer)"),("Claribel Dervla","XTTS, Claribel (mujer)"),("Tammie Ema","XTTS, Tammie (mujer)"),("Dionisio Schuyler","XTTS, Dionisio (varón)"),("Andrew Chipper","XTTS, Andrés (varón)"),("Marcos Rudaski","XTTS, Marcos (varón)")]:
        try:
            tts.tts_to_file(text=T, speaker=s, language="es", file_path="/tmp/x.wav"); mp3("/tmp/x.wav", "xtts-"+s.split()[0].lower(), d)
        except Exception as e: print("falla", s, e)
except Exception: traceback.print_exc()
json.dump(hechas, open("out/lista.json","w"), ensure_ascii=False)
