"""Extract the default char_263_skadi art, animations, audio and shared first skill icon."""
import importlib.util
import io
import json
from pathlib import Path
import wave

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]

def load_helper(name, file):
    spec = importlib.util.spec_from_file_location(name,file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

art = load_helper("native_operator_art", HERE.parent / "trio209/extract-assets.py")
art.OUT = HERE / "assets"
art.OUT.mkdir(parents=True, exist_ok=True)
CHAR = "char_263_skadi"
art.CHARS = {"skadi":CHAR}
meta = art.meta

def dump(name, value):
    (HERE / name).write_text(json.dumps(value, ensure_ascii=False, indent=2)+"\n", encoding="utf8")

def export_audio():
    source = REPO / "art-source/jian194/extract_audio.py"
    ctx = {"__file__":str(source),"__name__":"signal_reader"}
    exec(compile(source.read_text().replace("c794e3498cab3d9f80c71014c6841157.bin",
                 "945fa072e7446970f0fea875a7aff19f.bin"),str(source),"exec"),ctx)
    events={}
    for term in ("char_263_skadi.", "skchr_skadi_", "skcom_quickattack[3]"):
        for row in ctx["signals"](art.ark.ROOT,term)["records"]:
            if "#" in row["sourceEvent"]: continue
            for signal in row["samples"]:
                events.setdefault(Path(signal["path"]).name,set()).add(row["sourceEvent"])
    sounds=art.ark.ROOT / "audio/sound_beta_2"
    for bundle in [*sorted((sounds/"player").glob("*.ab")), *sorted(sounds.glob("general_*.ab")), *sorted(sounds.glob("btl_snd_*.ab"))]:
        for obj in art.ark.UnityPy.load(str(bundle)).objects:
            if obj.type.name!="AudioClip": continue
            clip=obj.read()
            if clip.m_Name not in events: continue
            data=next(iter(clip.samples.values())); wav=wave.open(io.BytesIO(data))
            assert wav.getnframes()>100 and wav.getsampwidth()==2
            url=art.publish(data,"wav",bundle,[obj],"Native default-skin combat signal, decoded PCM")
            meta["audio"][clip.m_Name]=url
            art.provenance[Path(url).name]["signals"]=sorted(events[clip.m_Name])
    assert set(events)==set(meta["audio"]),set(events)-set(meta["audio"])

if __name__=="__main__":
    art.export_hero("skadi",CHAR)
    meta["models"] = {k.replace("Trio209","210"):v for k,v in meta["models"].items()}
    art.export_icons()
    row=meta["heroes"]["skadi"]
    shared="skill_icon_skcom_quickattack[3]"
    bundle=art.ark.ROOT/"spritepack/skill_icons_1.ab"
    obj,=[o for o in art.ark.UnityPy.load(str(bundle)).objects if o.type.name=="Sprite" and o.read().m_Name==shared]
    row["icons"][0]=art.publish(art.png(obj.read().image.convert("RGBA")),"png",bundle,[obj],"Native shared Swift Strike gamma skill icon sprite")
    assert all(row["icons"]) and len(set(row["icons"]))==3
    assert set(meta["models"])=={"skadi210","skadiWalk210"}
    export_audio()
    dump("metadata.json",meta)
    dump("provenance.json",{"hero":CHAR,"files":art.provenance})
    print("Exported",len(art.provenance),"default-skin assets",list(meta["audio"]))
