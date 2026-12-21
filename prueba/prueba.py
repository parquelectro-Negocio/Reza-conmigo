# Prueba de claridad: graba frases con distintos ajustes y las transcribe con Whisper.
import io, wave, subprocess, itertools, sys, os, json
from piper_tts import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel
D="cache/voces"; os.makedirs(D, exist_ok=True)
subprocess.run([sys.executable,"-m","piper_tts.download_voices","--download-dir",D,"es_AR-daniela-high"],check=True)
v=PiperVoice.load(f"{D}/es_AR-daniela-high.onnx")
W=WhisperModel("small",device="cpu",compute_type="int8")
textos=["Amén.","Amén. Aleluya.","Aleluya.","Por los siglos de los siglos. Amén.","Por los siglos de los siglos, amén.","Himno.","Ahora, el himno.","Cristo ha resucitado, aleluya.","Dios mío, ven en mi auxilio."]
ajustes={"actual":dict(length_scale=1.16),"lento":dict(length_scale=1.35),"estable":dict(length_scale=1.16,noise_scale=0.4,noise_w_scale=0.4),"estable+lento":dict(length_scale=1.3,noise_scale=0.4,noise_w_scale=0.4),"muy estable":dict(length_scale=1.2,noise_scale=0.25,noise_w_scale=0.25)}
def wav(t,a):
    b=io.BytesIO()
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
    print("==",nombre,a)
    for t in textos:
        w=wav(t,a); print(f"  {t!r:42} -> {oir(w,'wav')!r}  | mp3: {oir(mp3ida(w),'mp3')!r}")
