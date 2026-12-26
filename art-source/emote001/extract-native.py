"""Extract exactly the six user-reference emotes from the installed original client.

Run at repository root: py -3 -B art-source/emote001/extract-native.py
This never writes to the client, a frozen candidate, or an existing differing PNG.
"""
from pathlib import Path
import sys, json, hashlib, io

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import ark_spine_export as ark
from PIL import Image, ImageDraw

sha = lambda data: hashlib.sha256(data).hexdigest()
BUNDLE = ark.ROOT / 'ui/emoticon/theme/[uc]emoticon_autochess_basic_2.ab'
SELECTION = [
    (0, 'thumbsup', '赞同', 'pic_noproblem_battle'),
    (1, 'salute', '敬礼', 'pic_respect_battle'),
    (2, 'victory', '胜利', 'pic_call_battle'),
    (3, 'cool', '酷', 'pic_playingcool_battle'),
    (4, 'cry', '大哭', 'pic_sad_battle'),
    (5, 'halo', '光环', 'pic_dying_battle'),
]
assets = HERE / 'assets'
assets.mkdir(parents=True, exist_ok=True)
bundle_bytes = BUNDLE.read_bytes()
env = ark.UnityPy.load(str(BUNDLE))
records = []
for ident, slug, label, name in SELECTION:
    textures = [o for o in env.objects if o.type.name == 'Texture2D' and o.read().m_Name == name]
    sprites = [o for o in env.objects if o.type.name == 'Sprite' and o.read().m_Name == name]
    assert len(textures) == len(sprites) == 1, 'Expected one native texture and sprite: ' + name
    texture, sprite = textures[0], sprites[0]
    image = texture.read().image
    assert image.mode == 'RGBA' and image.size == (124, 124)
    buf = io.BytesIO()
    image.save(buf, format='PNG')
    data = buf.getvalue()
    filename = 'emote001-' + str(ident) + '.png'
    dest = assets / filename
    if dest.exists():
        assert dest.read_bytes() == data, 'Refuse differing existing asset overwrite: ' + filename
    else:
        dest.write_bytes(data)
    record = {
        'id': ident, 'slug': slug, 'label': label, 'file': filename,
        'path': 'art-source/emote001/assets/' + filename,
        'runtimePath': 'assets/' + filename, 'mime': 'image/png',
        'bytes': len(data), 'sha256': sha(data), 'width': image.width, 'height': image.height,
        'alphaBounds': list(image.getchannel('A').getbbox()),
        'sourceBundle': str(BUNDLE), 'sourceBundleSHA256': sha(bundle_bytes),
        'sourceObjectType': 'Texture2D', 'sourceObjectName': name,
        'sourceTexturePathID': str(texture.path_id), 'sourceTextureRawSHA256': sha(texture.get_raw_data()),
        'spritePathID': str(sprite.path_id), 'spriteRect': sprite.read_typetree()['m_Rect'],
        'sourceAssetPaths': [key for key in env.container.keys() if key.endswith('/' + name + '.png')],
        'processing': 'Native Unity texture decoded to PNG only. Native canvas, alpha and colors retained. No screenshot crop, recolor, repaint, watermark removal or AI generation.',
    }
    records.append(record)

provenance = {
    'schema': 1, 'taskId': 'EMOTE-001', 'kind': 'original-client-native-emoticon-extraction',
    'originalAssets': True, 'noRedraw': True, 'noRecolor': True, 'noScreenshotCrop': True,
    'reference': 'C:/Users/20769/AppData/Local/Temp/codex-clipboard-b33dce35-fb82-496d-a1ff-0b583b732b22.png',
    'sourceClient': str(ark.ROOT), 'sourceBundle': str(BUNDLE), 'sourceBundleBytes': len(bundle_bytes),
    'sourceBundleSHA256': sha(bundle_bytes), 'extractor': 'art-source/emote001/extract-native.py',
    'decoder': 'tools/ark_spine_export.py UnityPy with existing original-client lz4ak decoder',
    'selectionRationale': 'All twelve native images from basic and basic_2 were visually inspected. The reference thumbs-up and double-V are noproblem/call, not thanks/happy. All six exact reference matches are present in basic_2.',
    'records': records,
    'visualReview': {
        'reviewer': '/root/emote_assets', 'method': 'visual', 'status': 'passed',
        'scope': 'Original contact sheet at native pixel size and comparison to attached reference; verifies six expressions/order and transparent green terminal appearance. Not in-game HUD or target-device acceptance.',
    },
}
(HERE / 'provenance.json').write_text(json.dumps(provenance, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
catalog = {
    'schema': 1, 'id': 'EMOTE-001', 'kind': 'six native emote assets only',
    'provenance': 'art-source/emote001/provenance.json', 'referenceOrder': 'left-to-right, top-to-bottom',
    'items': [{key: row[key] for key in ['id', 'slug', 'label', 'file', 'path', 'runtimePath', 'mime', 'bytes', 'sha256', 'width', 'height', 'sourceObjectName']} for row in records],
}
(HERE / 'catalog.json').write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n', encoding='utf8')

sheet = Image.new('RGB', (600, 420), (14, 24, 28))
draw = ImageDraw.Draw(sheet)
for row in records:
    ident = row['id']
    x, y = (ident % 3) * 200 + 38, (ident // 3) * 210 + 12
    im = Image.open(assets / row['file']).convert('RGBA')
    sheet.paste(im, (x, y), im)
    draw.text((x - 25, y + 140), str(ident) + ' / ' + row['sourceObjectName'], fill=(185, 235, 224))
sheet.save(HERE / 'contact-sheet.png')
print(json.dumps({'passed': True, 'count': len(records), 'bytes': sum(row['bytes'] for row in records), 'sourceBundleSHA256': sha(bundle_bytes)}, ensure_ascii=True))
