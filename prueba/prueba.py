# Prueba de claridad: graba frases con distintos ajustes y las transcribe con Whisper.
import io, wave, subprocess, itertools, sys, os, json
from piper_tts import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel
D="cache/voces"; os.makedirs(D, exist_ok=True)
W=WhisperModel("small",device="cpu",compute_type="int8")
textos=["Amén.","amén","Amén, amén.","A mén.","Ammén.","Ahmén.","Aleluya.","Aleluia.","Alelulla.","Aleluyá.","Ale luya.","Aleluya, aleluya.","Himno.","Ímno.","El himno.","Rezamos el himno.","Primer salmo.","Preces.","Responsorio.","Gloria al Padre, y al Hijo, y al Espíritu Santo. Como era en el principio, ahora y siempre, por los siglos de los siglos, amén.","Te damos gracias, Señor, aleluya."]
voces={}
for n in ["es_AR-daniela-high","es_MX-claude-high"]:
    subprocess.run([sys.executable,"-m","piper_tts.download_voices","--download-dir",D,n],check=True); voces[n]=PiperVoice.load(f"{D}/{n}.onnx")
ajustes={n+" "+k:(voces[n],a) for n in voces for k,a in {"1.16":dict(length_scale=1.16),"1.3":dict(length_scale=1.3)}.items()}
def wav(t,va):
    v,a=va; b=io.BytesIO()
    with wave.open(b,"wb") as w: v.synthesize_wav(t,w,syn_config=SynthesisConfig(sentence_silence=0.3,**a))
    return b.getvalue()
def mp3ida(wv):  # como en la app: a mp3 y de vuelta
    m=subprocess.run(["ffmpeg","-v","error","-i","-","-ar","24000","-ac","1","-c:a","libmp3lame","-b:a","48k","-f","mp3","-"],input=wv,capture_output=True).stdout
    return m
def oir(data,fmt):
    import numpy as np
    pcm=subprocess.run(["ffmpeg","-v","error","-i","-","-ar","16000","-ac","1","-f","f32le","-"],input=data,capture_output=True).stdout
    seg,_=W.transcribe(np.frombuffer(pcm,np.float32),language="es",beam_size=5,vad_filter=False)
    return " ".join(s.text.strip() for s in seg)
for nombre,a in ajustes.items():
    print("==",nombre)
    for t in textos:
        w=wav(t,a); print(f"  {t[:40]!r:44} -> {oir(w,'wav')!r}")
