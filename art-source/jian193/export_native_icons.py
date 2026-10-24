"""Extract the three exact original Jian skill sprites, without resizing/repainting.

  py -3 -B art-source/jian193/export_native_icons.py --ab-root <AB/Windows>
"""
from pathlib import Path
import argparse, hashlib, io, json, sys

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
sys.path.insert(0, str(REPO / 'tools'))
import ark_spine_export as ark


def sha(b):
    return hashlib.sha256(b).hexdigest()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--ab-root', required=True, type=Path)
    ap.add_argument('--out', type=Path, default=HERE)
    args = ap.parse_args()
    relative = 'spritepack/skill_icons_2.ab'
    source = args.ab_root.resolve() / relative
    env = ark.UnityPy.load(str(source))
    out = args.out.resolve()
    (out / 'icons').mkdir(parents=True, exist_ok=True)
    icons = {}
    for obj in env.objects:
        if obj.type.name != 'Sprite':
            continue
        sprite = obj.read()
        if sprite.m_Name not in ['skill_icon_skchr_blkkgt_' + str(n) for n in [1, 2, 3]]:
            continue
        index = int(sprite.m_Name[-1])
        image = sprite.image
        if image.size != (128, 128):
            raise RuntimeError('Unexpected original skill icon dimensions')
        buffer = io.BytesIO()
        image.save(buffer, format='PNG')
        png = buffer.getvalue()
        digest = sha(png)
        destination = out / 'icons' / (digest + '.png')
        destination.write_bytes(png)
        icons[['Q', 'E', 'R'][index-1]] = {'name': sprite.m_Name, 'nativeSkillIndex': index, 'spritePathID': str(obj.path_id),
                                        'spriteRawSHA256': sha(obj.get_raw_data()), 'path': str(destination.relative_to(REPO)).replace('\\', '/'),
                                        'file': digest + '.png', 'url': 'assets/' + digest + '.png', 'sha256': digest,
                                        'bytes': len(png), 'width': image.width, 'height': image.height, 'mode': image.mode,
                                        'sourceBundle': relative, 'synthetic': False}
    if set(icons) != {'Q', 'E', 'R'}:
        raise RuntimeError('All three exact original skill sprites are required')
    result = {'hero': 'jian', 'nativeKey': 'char_4116_blkkgt', 'sourceBundle': relative,
              'sourceBundleBytes': source.stat().st_size, 'sourceBundleSHA256': sha(source.read_bytes()),
              'icons': {k: icons[k] for k in ['Q', 'E', 'R']}, 'resized': False, 'recoloured': False}
    (out / 'icons.json').write_text(json.dumps(result, ensure_ascii=True, indent=2) + '\n', encoding='utf-8')
    manifest_path = out / 'native-assets.json'
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
        manifest['icons'] = result['icons']
        manifest['files'] = [f for f in manifest['files'] if not f.get('spritePathID')] + list(result['icons'].values())
        manifest['totals']['skillIcons'] = 3
        manifest['iconSource'] = {k: v for k, v in result.items() if k != 'icons'}
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=True, separators=(',', ':')), encoding='utf-8')
    print(json.dumps(result, separators=(',', ':')))


if __name__ == '__main__':
    main()
