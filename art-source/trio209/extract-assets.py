"""Export original default-skin art, referenced Spine rigs, voices, and attack signals.

Run with the installed PC client available: py -3 -B art-source/trio209/extract-assets.py.
No client or baseline files are modified.
"""
import hashlib
import io
import json
import re
import sys
import wave
from functools import lru_cache
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
sys.path.insert(0, str(REPO / "tools"))
import ark_spine_export as ark

OUT = HERE / "assets"
VOICE = ark.ROOT.parents[2] / "PersistentData/Bundles/audio/sound_beta_2/voice"
CHARS = {"ray": "char_4117_ray", "magallan": "char_248_mgllan", "lee": "char_322_lmlee"}
TOKENS = {"raySandTrio209": "token_10034_ray_sndbst", **{
    "magallanDrone%dTrio209" % i: "token_10005_mgllan_drone%d" % i for i in (1, 2, 3)
}}
OUT.mkdir(parents=True, exist_ok=True)
meta = {"heroes": {}, "models": {}, "audio": {}}
provenance = {}


def sha(data):
    return hashlib.sha256(data).hexdigest()


@lru_cache(None)
def bundle_hash(bundle):
    return sha(bundle.read_bytes())


def publish(data, ext, bundle, objects, transform):
    name = sha(data) + "." + ext
    path = OUT / name
    if not path.exists():
        path.write_bytes(data)
    elif path.read_bytes() != data:
        raise RuntimeError("Content-address collision: " + name)
    provenance[name] = {
        "bundle": bundle.as_posix(), "bundleSHA256": bundle_hash(bundle), "bytes": len(data),
        "objects": [{"pathID": str(o.path_id), "name": o.read().m_Name, "type": o.type.name,
                     "rawSHA256": sha(o.get_raw_data())} for o in objects],
        "transform": transform,
    }
    return "assets/" + name


def png(im):
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return buf.getvalue()


def text_bytes(o):
    raw = o.read().m_Script
    return raw.encode("utf-8", "surrogateescape") if isinstance(raw, str) else bytes(raw)


def alpha_image(tex, mask):
    im = tex.read().image.convert("RGBA")
    if mask:
        alpha = mask.read().image.getchannel("R").resize(im.size, Image.Resampling.BILINEAR)
        im.putalpha(alpha)
    return im


def export_rig(name, bundle, byid, skel_data):
    def ref(pointer):
        assert pointer["m_FileID"] == 0, pointer
        return byid[pointer["m_PathID"]]

    sd = skel_data.read_typetree()
    skel = ref(sd["skeletonJSON"])
    assert len(sd["atlasAssets"]) == 1
    atlas_cfg = ref(sd["atlasAssets"][0]).read_typetree()
    atlas = ref(atlas_cfg["atlasFile"])
    assert len(atlas_cfg["materials"]) == 1
    material = ref(atlas_cfg["materials"][0]).read_typetree()
    textures = dict(material["m_SavedProperties"]["m_TexEnvs"])
    texture = ref(textures["_MainTex"]["m_Texture"])
    ap = textures.get("_AlphaTex", {}).get("m_Texture")
    alpha = ref(ap) if ap and ap["m_PathID"] else None
    image = alpha_image(texture, alpha)
    meta["models"][name] = {
        "skel": publish(text_bytes(skel), "skel", bundle, [skel], "Original Spine skeleton"),
        "atlas": publish(text_bytes(atlas), "atlas", bundle, [atlas], "Original Spine atlas"),
        "png": publish(png(image), "png", bundle, [o for o in [texture, alpha] if o],
                       "Decoded linked material RGB, reconstructing split red-channel alpha when present"),
    }


def export_hero(hero, char):
    b = ark.ROOT / "chararts" / (char + ".ab")
    objects = list(ark.UnityPy.load(str(b)).objects)
    byid = {o.path_id: o for o in objects}
    native = {o.read().m_Name: o for o in objects if o.type.name == "Texture2D"}
    color, mask = native[char + "_2"], native.get(char + "_2[alpha]")
    im = alpha_image(color, mask)
    row = meta["heroes"][hero] = {"charId": char, "e2SourceSize": list(im.size), "icons": [None] * 3}
    for label, cap in [("pc", 1536), ("mobile", 960)]:
        copy = im.copy()
        copy.thumbnail((cap, cap), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        copy.save(buf, format="WEBP", quality=94, method=6, exact=True)
        row[label] = publish(buf.getvalue(), "webp", b, [o for o in (color, mask) if o],
                             "Full native E2 composition. Split alpha reconstructed, Lanczos resize, WebP q94")
    for o in objects:
        if o.type.name != "MonoBehaviour":
            continue
        tree = o.read_typetree()
        if "skeletonDataAsset" not in tree or not tree["skeletonDataAsset"]["m_PathID"]:
            continue
        side = byid[tree["m_GameObject"]["m_PathID"]].read().m_Name
        key = {"Front": hero + "Trio209", "Spine": hero + "WalkTrio209"}.get(side)
        if key:
            export_rig(key, b, byid, byid[tree["skeletonDataAsset"]["m_PathID"]])
    v = VOICE / (char + ".ab")
    clips = [o for o in ark.UnityPy.load(str(v)).objects if o.type.name == "AudioClip"
             and o.read().m_Name == "CN_017"]
    assert len(clips) == 1, str(v)
    wave_bytes = next(iter(clips[0].read().samples.values()))
    assert wave.open(io.BytesIO(wave_bytes)).getnframes() > 1000
    row["voice"] = publish(wave_bytes, "wav", v, clips, "Native Japanese squad-entry voice CN_017, decoded PCM")


def export_icons():
    art = ark.ROOT / "spritepack"
    by_char = {ch: hero for hero, ch in CHARS.items()}
    by_icon = {"skill_icon_skchr_%s_%d" % (ch.split("_")[-1], i): (hero, i - 1)
               for hero, ch in CHARS.items() for i in (1, 2, 3)}
    for bundle in sorted(set(art.glob("ui_char_avatar_*.ab")) | set(art.glob("skill_icons_*.ab"))):
        for obj in ark.UnityPy.load(str(bundle)).objects:
            if obj.type.name != "Sprite":
                continue
            sprite = obj.read()
            name = sprite.m_Name
            if name in by_char or name in by_icon:
                im = sprite.image.convert("RGBA")
                url = publish(png(im), "png", bundle, [obj], "Original native sprite region")
                if name in by_char:
                    meta["heroes"][by_char[name]]["avatar"] = url
                else:
                    hero, ix = by_icon[name]
                    meta["heroes"][hero]["icons"][ix] = url


def export_combat_audio():
    # Read authoritative signal -> sample associations, using the same signed flatbuffer
    # reader as the 1.9.4 operator import against the installed audio database.
    source = REPO / "art-source/jian194/extract_audio.py"
    ctx = {"__file__": str(source), "__name__": "original_signal_reader"}
    exec(compile(source.read_text(encoding="utf8").replace("c794e3498cab3d9f80c71014c6841157.bin",
                 "945fa072e7446970f0fea875a7aff19f.bin"), str(source), "exec"), ctx)
    events = {}
    for term in ("char_4117_ray.", "skchr_ray_", "chr_ray_", "ray_sndbst", "mgllan", "lmlee"):
        for row in ctx["signals"](ark.ROOT, term)["records"]:
            if "#" in row["sourceEvent"]:
                continue
            for s in row["samples"]:
                clip = Path(s["path"]).name
                if clip.startswith("p_"):
                    events.setdefault(clip, set()).add(row["sourceEvent"])
    for bundle in sorted((ark.ROOT / "audio/sound_beta_2/player").glob("*.ab")):
        if not any(n.startswith(re.sub(r"_\d+$", "", bundle.stem)) for n in events):
            continue
        for obj in ark.UnityPy.load(str(bundle)).objects:
            if obj.type.name != "AudioClip":
                continue
            clip = obj.read()
            name = clip.m_Name
            if name not in events:
                continue
            wave_bytes = next(iter(clip.samples.values()))
            wav = wave.open(io.BytesIO(wave_bytes))
            assert wav.getnframes() > 100 and wav.getsampwidth() == 2
            url = publish(wave_bytes, "wav", bundle, [obj], "Native combat clip, decoded PCM")
            meta["audio"][name] = url
            provenance[Path(url).name]["signals"] = sorted(events[name])
    return sorted(set(events) - set(meta["audio"]))


if __name__ == "__main__":
    for h, ch in CHARS.items():
        export_hero(h, ch)
    export_icons()
    token_bundle = ark.ROOT / "pkgrps/btl_pfb_tokens_0.ab"
    objects = {o.path_id: o for o in ark.UnityPy.load(str(token_bundle)).objects}
    for key, name in TOKENS.items():
        data, = [o for o in objects.values() if o.type.name == "MonoBehaviour" and
                 o.read().m_Name == name + "_SkeletonData"]
        export_rig(key, token_bundle, objects, data)
    missing = export_combat_audio()
    for h in CHARS:
        assert h + "Trio209" in meta["models"] and h + "WalkTrio209" in meta["models"]
        assert meta["heroes"][h]["avatar"] and all(meta["heroes"][h]["icons"])
    for filename, data in [("metadata.json", meta),
                           ("provenance.json", {"files": provenance, "unresolvedSignals": missing})]:
        (HERE / filename).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print("Exported", len(provenance), "files,", len(meta["audio"]), "native combat sounds. Missing", missing)
