"""HEX-005: extract selected original collectible sprites, without recolouring.

Run from the repository root with the installed client's bundles available.
The generated small PNGs are the review assets; client bundles stay external.
"""
from pathlib import Path
import hashlib
import io
import json
import sys

REPO = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "tools"))
import ark_spine_export as ark

OUT = Path(__file__).resolve().parent
BASE = ark.ROOT
UPDATED = BASE.parents[2] / "PersistentData" / "Bundles"
ITEMS = [
    ("C01", "rogue_1_relic_n04", 1),
    ("C02", "rogue_5_relic_return_23", 5),
    ("C03", "rogue_3_relic_hand_1", 3),
    ("C04", "rogue_2_relic_fight_149", 2),
    ("C05", "rogue_3_relic_hand_5", 3),
    ("UC01", "rogue_6_relic_legacy_102", 6),
    ("UC02", "rogue_6_relic_legacy_88", 6),
    ("UC03", "rogue_6_relic_legacy_20", 6),
    ("UC04", "rogue_5_relic_return_7", 5),
    ("UC05", "rogue_4_relic_legacy_175", 4),
    ("NC01", "rogue_6_relic_legacy_15", 6),
    ("NC02", "rogue_6_relic_legacy_45", 6),
    ("NC03", "rogue_6_relic_legacy_57", 6),
]
ADDITIONS = [
    ("UC06", "rogue_6_relic_legacy_111", 6),
    ("UC07", "rogue_6_relic_legacy_92", 6),
    ("UC08", "rogue_6_relic_legacy_91", 6),
    ("UC09", "rogue_1_relic_c05", 1),
    ("UC10", "rogue_2_relic_curse_8", 2),
    ("UC11", "rogue_2_relic_fight_41", 2),
    ("UC12", "rogue_2_relic_grace_83", 2),
]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main():
    addition_mode = "--additions" in sys.argv
    items = ADDITIONS if addition_mode else ITEMS
    outputs = []
    for group in range(1, 7):
        wanted = {native: card for card, native, g in items if g == group}
        if not wanted:
            continue
        rel = f"spritepack/ui_roguelike_topic_item_h1_rogue_{group}_0.ab"
        source = UPDATED / rel
        if not source.is_file():
            source = BASE / rel
        bundle_hash = sha(source.read_bytes())
        idx = next(source.parents[1].glob("*.idx"))
        idx_hash = sha(idx.read_bytes())
        env = ark.UnityPy.load(str(source))
        found = set()
        for obj in env.objects:
            if obj.type.name != "Sprite":
                continue
            sprite = obj.read()
            if sprite.m_Name not in wanted:
                continue
            card = wanted[sprite.m_Name]
            image = sprite.image
            buffer = io.BytesIO()
            image.save(buffer, format="PNG", optimize=True)
            data = buffer.getvalue()
            filename = f"{card}-{sprite.m_Name}.png"
            (OUT / filename).write_bytes(data)
            texture_obj = sprite.m_RD.texture.deref()
            texture = texture_obj.read()
            outputs.append({
                "id": card,
                "nativeItemId": sprite.m_Name,
                "path": f"art-source/hex005/collectibles/{filename}",
                "sha256": sha(data),
                "bytes": len(data),
                "width": image.width,
                "height": image.height,
                "mode": image.mode,
                "sourceBundle": str(source).replace("\\", "/"),
                "bundleRelativePath": rel,
                "sourceBundleSHA256": bundle_hash,
                "sourceIndex": str(idx).replace("\\", "/"),
                "sourceIndexSHA256": idx_hash,
                "sourceAsset": f"dyn/arts/ui/rogueliketopic/itempic/{sprite.m_Name}.png",
                "spriteObject": {"pathId": str(obj.path_id), "name": sprite.m_Name, "serializedSHA256": sha(obj.get_raw_data())},
                "textureObject": {"pathId": str(texture_obj.path_id), "name": texture.m_Name, "serializedSHA256": sha(texture_obj.get_raw_data()), "width": texture.m_Width, "height": texture.m_Height},
                "extraction": "UnityPy Sprite.image: native atlas rect/rotation restored; original RGBA; no recolour, AI redrawing, screenshot crop or rescaling",
                "prtsIconURL": f"https://torappu.prts.wiki/assets/roguelike_topic_itempic/{sprite.m_Name}.png",
            })
            found.add(sprite.m_Name)
        if found != set(wanted):
            raise RuntimeError(f"Missing sprites: {set(wanted) - found}")
    outputs.sort(key=lambda row: [i[0] for i in items].index(row["id"]))
    result = {"schema": 1, "task": "HEX-005", "status": "native-extraction-only", "sourceType": "installed-original-client", "sprites": outputs, "totalPNGBytes": sum(i["bytes"] for i in outputs)}
    filename = "addition-native-provenance.json" if addition_mode else "native-provenance.json"
    (OUT / filename).write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"count": len(outputs), "totalPNGBytes": result["totalPNGBytes"], "dimensions": {i["id"]: [i["width"], i["height"]] for i in outputs}}, ensure_ascii=False))


if __name__ == "__main__":
    main()
