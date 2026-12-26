"""Map specific Skadi default-skin prefab layers to original textures."""
import argparse
import importlib.util
import json
from pathlib import Path

here=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("source_assets",here/"extract-assets.py")
source=importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)
helper=source.load_helper("prefab_layers",here.parent/"trio209/extract-fx.py")
effects={
    "slash":"skadi_attack_01_start", "slashAlt":"skadi_attack_02_start",
    "hit":"skadi_attack_01_hit","hitHeavy":"skadi_attack_02_hit",
    "surge":"skadi_skill_02_start","channel":"skadi_skill_03_buff",
}
helper.effects=effects
helper.sources=[helper.ROOT/"battle/prefabs/effects/skadi.ab",*[
    p for p in helper.sources if p.parent.name!="effects"
]]
if __name__=="__main__":
    env,prefabs=helper.load()
    listing=argparse.ArgumentParser()
    listing.add_argument("--list",action="store_true")
    preview=listing.parse_args().list
    selected={} if preview else json.loads((here/"fx-selection.json").read_text())
    urls={}
    for key,prefab in effects.items():
        ptr=prefabs[prefab]; layers=list(helper.walk(ptr.deref()))
        if preview:
            print(key,list(dict.fromkeys((node,tex.read().m_Name) for node,mat,tex,r,m in layers)))
            continue
        layer,texture=selected[key]
        matched=[r for r in layers if r[0]==layer and r[2].read().m_Name==texture]
        assert matched,key
        _,mat,tex,renderer,material=matched[0]
        bundle=next(Path(p) for p,archive in env.files.items() if archive is tex.assets_file.parent)
        data=source.art.png(tex.read().image.convert("RGBA"))
        url="assets/"+source.art.sha(data)+".png"
        if Path(url).name not in source.art.provenance:
            source.art.publish(data,"png",bundle,[tex],"Decoded linked texture from Skadi's original prefab")
        source.art.provenance[Path(url).name].setdefault("bindings",[]).append({
            "prefab":prefab,"prefabId":str(ptr.path_id),"layer":layer,"renderer":str(renderer.path_id),
            "material":mat,"materialId":str(material.path_id),"texture":texture})
        urls[key]=url
    if not preview:
        source.dump("fx.json",urls)
        source.dump("fx-provenance.json",source.art.provenance)
