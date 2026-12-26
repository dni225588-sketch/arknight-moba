"""Trace selected default-skin effect prefabs to their actual material texture.

The MOBA supplies its own trajectories, phase timing and oriented quads. Only
the selected source layers listed here are adapted; native Unity particle
emitters and shaders are not claimed to have been reproduced wholesale.
"""
from pathlib import Path
import argparse
import importlib.util
import json

here = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("assets209", here / "extract-assets.py")
a = importlib.util.module_from_spec(spec)
spec.loader.exec_module(a)
from UnityPy.classes import PPtr

ROOT = a.ark.ROOT
effects = {
    "rayFire": "ray_attack_start_01", "rayHit": "ray_attack_hit_01", "rayProjectile": "ray_attack_trail_01",
    "raySniper": "ray_skill_03_trail_01", "raySniperHit": "ray_skill_03_hit_01",
    "magallanFire": "mgllan_attack_01_start", "magallanHit": "mgllan_attack_01_hit",
    "magallanProjectile": "mgllan_attack_01_trail", "magallanFrost": "mgllan_skill_01_buff",
    "magallanLaser": "token_mgllan_skill_02_start", "magallanSplash": "token_mgllan_skill_03_hit",
    "leeSlash": "lmlee_attack_01_start", "leeHit": "lmlee_attack_01_hit",
    "leeTalisman": "lmlee_skill_02_debuff", "leeBurst": "lmlee_skill_02_hit",
    "leeCircle": "lmlee_skill_03_range", "leeSword": "lmlee_skill_03_trail",
}
sources = [ROOT / ("battle/prefabs/effects/" + x + ".ab") for x in ("ray", "lmlee", "mgllan")]
sources += [ROOT / "pkgrps/btl_pfb_fx_token_1.ab", ROOT / "refs/fx/material.ab",
            ROOT / "refs/fx/sharedbattle.ab", ROOT / "[uc]shaders.ab",
            ROOT / "anon/bac85f8fe65f27a2b7ea13fff6de62e8.bin",
            ROOT / "anon/e553a7736ee5daa079938ed261d3d1ca.bin",
            *sorted((ROOT / "refs/fx/texture").glob("*.ab"))]


def at(o, pointer):
    return PPtr(m_FileID=pointer["m_FileID"], m_PathID=pointer["m_PathID"], assetsfile=o.assets_file).deref()


def walk(root):
    stack = [root]
    while stack:
        go = stack.pop()
        tree = go.read_typetree()
        for item in tree["m_Component"]:
            obj = at(go, item["component"])
            if obj.type.name == "Transform":
                for pointer in obj.read_typetree()["m_Children"]:
                    child = at(obj, pointer)
                    stack.append(at(child, child.read_typetree()["m_GameObject"]))
            if obj.type.name not in ("MeshRenderer", "ParticleSystemRenderer", "TrailRenderer"):
                continue
            for pointer in obj.read_typetree()["m_Materials"]:
                if not pointer["m_PathID"]:
                    continue
                material = at(obj, pointer)
                mat = material.read_typetree()
                for label, source in mat["m_SavedProperties"]["m_TexEnvs"]:
                    if label in ("_MainTex", "_BaseMap") and source["m_Texture"]["m_PathID"]:
                        tex = at(material, source["m_Texture"])
                        yield tree["m_Name"], mat["m_Name"], tex, obj, material


def load():
    env = a.ark.UnityPy.load(*(str(p) for p in sources))
    prefabs = {Path(name).stem: ptr for name, ptr in env.container.items()
               if name.startswith("dyn/battle/prefabs/effects/") and Path(name).stem in effects.values()}
    assert set(prefabs) == set(effects.values())
    return env, prefabs


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--list", action="store_true")
    args = parser.parse_args()
    env, prefabs = load()
    selected_file = here / "fx-selection.json"
    selected = {} if args.list else json.loads(selected_file.read_text())
    urls = {}
    for key, prefab in effects.items():
        ptr = prefabs[prefab]
        layers = list(walk(ptr.deref()))
        if args.list:
            print(key, list(dict.fromkeys((node, tex.read().m_Name) for node, _, tex, *_ in layers)))
            continue
        node, texture = selected[key]
        matches = [r for r in layers if r[0] == node and r[2].read().m_Name == texture]
        assert matches, key
        _, mat, tex, renderer, material = matches[0]
        bundle = next(Path(name) for name, archive in env.files.items() if archive is tex.assets_file.parent)
        image = tex.read().image.convert("RGBA")
        data = a.png(image)
        url = "assets/" + a.sha(data) + ".png"
        if Path(url).name not in a.provenance:
            a.publish(data, "png", bundle, [tex], "Decoded native source texture")
        urls[key] = url
        a.provenance[Path(urls[key]).name].setdefault("effectBindings", []).append(
            {"prefab": prefab, "prefabId": str(ptr.path_id), "rendererName": node,
             "rendererId": str(renderer.path_id), "material": mat, "materialId": str(material.path_id),
             "texture": texture, "textureSize": list(image.size)})
    if not args.list:
        (here / "fx.json").write_text(json.dumps(urls, indent=2) + "\n", encoding="utf8")
        (here / "fx-provenance.json").write_text(json.dumps(a.provenance, indent=2) + "\n", encoding="utf8")
