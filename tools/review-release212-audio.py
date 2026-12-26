"""Review the game mix actually emitted by the two tested browser devices."""
import os
os.environ["OPENBLAS_NUM_THREADS"] = "1"
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.io import wavfile
from scipy.signal import correlate, resample_poly

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "reports/release212/audio"
GAME = ROOT / ".local/release212/game"

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def read_mono(file):
    hz, samples = wavfile.read(file)
    assert samples.dtype == np.int16
    samples = samples.astype(float) / 32768
    return hz, samples.mean(axis=1) if samples.ndim > 1 else samples

def normalized(a,b):
    return float(np.dot(a,b) / max(1e-12, np.linalg.norm(a)*np.linalg.norm(b)))

def identify(y, x, hz):
    # Audio callbacks on Windows can insert/drop leading silence. Align the
    # captured playback to the corresponding decoded asset first.
    lag = int(np.argmax(correlate(y,x,method="fft")) - len(x) + 1)
    i,j = max(0,-lag), max(0,lag)
    n = min(len(x)-i,len(y)-j)
    if n < hz//25: return -1, -1, lag, 0
    a,b = y[j:j+n],x[i:i+n]
    size = hz//25
    frames = [(v, normalized(a[k:k+size],b[k:k+size]))
              for k in range(0,n-size+1,size//2)
              if (v:=float(np.linalg.norm(b[k:k+size]))) > .01]
    loud = sorted(frames,reverse=True)[:6]
    match = max((v for _,v in loud),default=normalized(a,b))
    return normalized(a,b),match,lag,n

def run(device):
    folder = OUT / device
    data = json.loads((folder / "result.json").read_text(encoding="utf8"))
    assert data["passed"] and data["audioCount"] == 33
    source = json.loads((ROOT / "docs/releases/2.0.12-source.json").read_text(encoding="utf8"))
    assert source["runtimeSHA256"] == data["runtimeSHA256"]
    results=[]
    specs = [c["detail"] for c in data["checks"] if "clip" in c["detail"]]
    bank = {d["clip"]:read_mono(GAME/d["reference"]) for d in specs}
    assert len(bank)==16 and len(specs)==33
    grid=Image.new("RGB",(900,len(specs)*32+30),"#13191c");g=ImageDraw.Draw(grid)
    g.text((12,7),device+" | actual output (cyan), expected source (yellow) | waveforms aligned",fill="white")
    for i,d in enumerate(specs):
        hz,y = read_mono(folder/d["file"])
        assert hz==d["rate"] and len(y)==d["frames"] and np.max(np.abs(y))<1 and d["outputConnections"]==1
        matches={}
        aligned=None
        for label,(source_hz,src) in bank.items():
            gcd=math.gcd(source_hz,hz);x=resample_poly(src,hz//gcd,source_hz//gcd)[:int(.80*hz)]
            whole, segment, lag, n=identify(y,x,hz)
            matches[label]=(whole,segment)
            if label==d["clip"]: aligned=(x,lag,n)
        rank=sorted(matches,key=lambda k:max(matches[k]),reverse=True)
        assert rank[0]==d["clip"], (device,d["file"],rank[:3],matches[d["clip"]])
        whole, segment=matches[d["clip"]]
        assert whole>=.90 and segment>=.93,(device,d["file"],whole,segment)
        x,lag,n=aligned;a=y[max(lag,0):max(lag,0)+n];b=x[max(-lag,0):max(-lag,0)+n]
        if not n: raise RuntimeError(d["file"])
        y0=i*32+44
        g.text((7,y0-9),d["id"]+" "+d["kind"],fill="#eff4f6");g.text((816,y0-9),f"{whole:.2f}/{segment:.2f}",fill="#eff4f6")
        for samples,color,dy in ((a,"#78dbdc",-6),(b,"#dec17e",6)):
            boxes=np.array_split(samples,490);amp=max(np.max(np.abs(samples)),.0001)
            for j,block in enumerate(boxes):
                peak=float(np.max(np.abs(block)))/amp
                g.line((295+j,y0+dy-peak*5,295+j,y0+dy+peak*5),fill=color)
        results.append({**{k:d[k] for k in ("id","kind","event","clip","file","reference","peak","rms")},
              "outputSHA256":digest(folder/d["file"]),"sourceSHA256":digest(GAME/d["reference"]),
              "wholeCorrelation":whole,"peakWindowCorrelation":segment,"alignmentFrames":lag,"closestAlternative":rank[1],
              "duration":len(y)/hz})
    grid.save(folder/"audio-review.png")
    receipt={"passed":True,"device":device,"runtimeSHA256":data["runtimeSHA256"],"sourceCount":len(bank),
             "playbacks":results,"recordingScope":"Accepted commands, post-gain WebAudio output; mono playback identity, levels, isolation and onset. No physical speaker or subjective timbre claim."}
    (folder/"audio-review.json").write_text(json.dumps(receipt,indent=2)+"\n",encoding="utf8")
    print(device,len(results),"emitted sounds identified",flush=True)
if __name__=="__main__":
    for d in ("pc","phone"): run(d)

