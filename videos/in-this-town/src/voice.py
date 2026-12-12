"""Narration + huss takes with Kokoro TTS.  usage: python3 voice.py <dir with kokoro-v1.0.onnx + voices-v1.0.bin>  (writes wavs + lines.json there)"""
import soundfile as sf, numpy as np, json, sys, os
os.chdir(sys.argv[1])
from kokoro_onnx import Kokoro
k = Kokoro("kokoro-v1.0.onnx","voices-v1.0.bin")
V="am_fenrir"
lines = ["In this town, nobody sleeps.","Not the baker.","Not the mayor.","Not even Grandma Rose.",
 "Every night at three A M, the whole town hears it.","Nobody knows where it's coming from.","Except me.",
 "Because it's me.","Tomorrow, I start at two."]
info=[]
for i,t in enumerate(lines):
    a,sr=k.create(t,voice=V,speed=1.12,lang="en-us")
    # trim silence
    idx=np.where(np.abs(a)>0.01)[0]; a=a[max(0,idx[0]-240):idx[-1]+480]
    sf.write(f"line{i}.wav",a,sr); info.append({"i":i,"text":t,"dur":round(len(a)/sr,3)})
    print(i, round(len(a)/sr,2), t)
for j,(t,sp) in enumerate([("Huss!",1.0),("Huss.",1.1),("Hhuss!",1.0)]):
    a,sr=k.create(t,voice=V,speed=sp,lang="en-us"); idx=np.where(np.abs(a)>0.01)[0]; a=a[max(0,idx[0]-120):idx[-1]+240]
    sf.write(f"huss{j}.wav",a,sr); print('huss',j,round(len(a)/sr,2))
json.dump(info,open("lines.json","w"),indent=1)
