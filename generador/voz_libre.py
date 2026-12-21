# Voz libre (Piper). Recibe una linea JSON por frase {t, voz, f, escala} y deja el MP3 en f.
import sys, json, os, io, wave, subprocess, pathlib
from piper_tts import PiperVoice, SynthesisConfig
DIR = pathlib.Path(os.environ.get("VOCES", "cache/voces")); DIR.mkdir(parents=True, exist_ok=True)
voces = {}
def voz(n):
    if n not in voces:
        m = DIR / f"{n}.onnx"
        if not m.exists():
            subprocess.run([sys.executable, "-m", "piper_tts.download_voices", "--download-dir", str(DIR), n], check=True, stdout=sys.stderr)
        voces[n] = PiperVoice.load(str(m))
    return voces[n]
for linea in sys.stdin:
    p = json.loads(linea)
    try:
        b = io.BytesIO()
        with wave.open(b, "wb") as w:
            voz(p["voz"]).synthesize_wav(p["t"], w, syn_config=SynthesisConfig(length_scale=p["escala"], sentence_silence=0.45))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "-", "-ar", "24000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k",
                        "-reservoir", "0", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", p["f"]], input=b.getvalue(), check=True)
        r = {"ok": 1}
    except Exception as e:
        r = {"error": str(e)[:300]}
    print(json.dumps(r), flush=True)
