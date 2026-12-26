"""OP250-02. Compile the four selected default outfits from the supplied archives only.
Run py -3 -B tools/op250/media.py <directory containing both ZIPs>.
The two original E icon renders are maintained alongside their source SVGs.
"""
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import wave
import zipfile

from PIL import Image

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / 'tools'))
from ark_spine_export import UnityPy

OUT = REPO / 'art-source/op250'
GAME = OUT / 'game'
TMP = REPO / '.local/op250/media-work'
ARCHIVES = {
    'qiubai_hellagur': '8d105737ebc36146da62407cac34e908a53bbe067357bc3907132c39a1115b90',
    'chongyue_crownslayer': '907a283e2f3abed45d1468456bf8956d1c7c7010169f2291267eedb59f37c557',
}
# Each eye is on the full, square _2 source. Card targets adapt independently of BP.
CONFIG = {
    'qiubai': ('char_4082_qiubai', [.577, .345], [1.92, 1.69], [.54, .28],
               ['Combat_A','Skill_2','Skill_3_Loop'], 'qiubai.ee7efe', ['qiubai_01','dilie_46']),
    'hellagur': ('char_188_helage', [.274, .529], [2.12, 1.79], [.372, .325],
                 ['Skill','Skill_2','Skill_3_Loop'], 'helage.a75d86', ['helage_01','helage_02','helage_03']),
    'chongyue': ('char_2024_chyue', [.487, .356], [1.98, 1.75], [.482, .302],
                 ['Skill_1','Skill_2_Begin','Skill_1_Charged','Skill_3'], 'effects__chyue.4eb99b',
                 ['chyue_01','chyue_02','chyue_03','char_chyue_huan']),
    'crownslayer': ('char_1502_crosly', [.50, .48], [2.22, 1.86], [.485, .33],
                    ['Skill_1_A','Skill_2_End','Skill_1_B','Skill_3_End'], 'effects__crosly.80a295',
                    ['crosly_01','crosly_02','crosly_03','crosly_04','crosly_05','crosly_06','crosly_10','crosly_11']),
}
MIMES = dict(skel='application/octet-stream', atlas='text/plain', png='image/png',
             webp='image/webp', wav='audio/wav')
manifest, provenance = {}, {'archives': {}, 'files': {}}
metadata = {'heroes': {}, 'models': {}, 'audio': {}}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def dump(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2)+'\n', encoding='utf8', newline='\n')


def image_bytes(im, kind='PNG', **kwargs):
    b = io.BytesIO()
    im.save(b, kind, **kwargs)
    return b.getvalue()


def publish(data, ext, source, transform, objects=()):
    digest = sha(data)
    name = digest + '.' + ext
    path = GAME / 'assets' / name
    if path.exists():
        if path.read_bytes() != data:
            raise ValueError('Content-address collision: ' + name)
    else:
        path.write_bytes(data)
    manifest[name] = {'mime': MIMES[ext], 'bytes': len(data), 'sha256': digest}
    provenance['files'].setdefault(name, []).append({
        **source, 'transform': transform,
        'objects': [{'name': o.read().m_Name, 'type': o.type.name, 'pathID': str(o.path_id),
                     'rawSHA256': sha(o.get_raw_data())} for o in objects]
    })
    return 'assets/' + name


def text_bytes(obj):
    raw = obj.read().m_Script
    return raw.encode('utf8','surrogateescape') if isinstance(raw,str) else bytes(raw)


def export_model(byid, ptr, source):
    def at(pointer):
        assert pointer['m_FileID'] == 0, pointer
        return byid[pointer['m_PathID']]
    sk = at(ptr).read_typetree()
    binary = at(sk['skeletonJSON'])
    assert len(sk['atlasAssets']) == 1
    atlas = at(sk['atlasAssets'][0]).read_typetree()
    assert len(atlas['materials']) == 1
    listing = at(atlas['atlasFile'])
    mat = at(atlas['materials'][0]).read_typetree()
    textures = dict(mat['m_SavedProperties']['m_TexEnvs'])
    texture = at(textures['_MainTex']['m_Texture'])
    alpha_ptr = textures.get('_AlphaTex', {}).get('m_Texture')
    alpha = at(alpha_ptr) if alpha_ptr and alpha_ptr['m_PathID'] else None
    image = texture.read().image.convert('RGBA')
    if alpha:
        image.putalpha(alpha.read().image.getchannel('R').resize(image.size,Image.Resampling.BILINEAR))
    assert image.getchannel('A').getextrema() == (0, 255)
    return {
        'skel': publish(text_bytes(binary),'skel',source,'Native Spine skeleton',[binary]),
        'atlas': publish(text_bytes(listing),'atlas',source,'Native Spine atlas',[listing]),
        'png': publish(image_bytes(image),'png',source,
                       'Decoded linked Spine RGB and red-channel alpha' if alpha else 'Decoded linked Spine RGBA',
                       [o for o in (texture,alpha) if o]),
    }


def export(hero, z, by_name):
    char, eye, zoom, target, motions, effect_bundle, fx_names = CONFIG[hero]
    prefix = hero + '/'
    def member(rel):
        path = prefix + rel
        raw = z.read(by_name[path])
        return raw, {'archive':Path(z.filename).name, 'member':path, 'memberSHA256':sha(raw)}
    def sprite(rel, what):
        raw, src = member(rel)
        im = Image.open(io.BytesIO(raw))
        assert im.width == im.height and im.mode == 'RGBA', (rel, im.size, im.mode)
        return publish(raw, 'png', src, what)

    ab = ('chararts__' if effect_bundle.startswith('effects__') else '') + char + '.ab'
    raw, src = member('raw_bundles/' + ab)
    objects = list(UnityPy.load(raw).objects)
    byid = {o.path_id:o for o in objects}
    color, = [o for o in objects if o.type.name == 'Texture2D' and o.read().m_Name == char + '_2']
    im = color.read().image
    assert im.mode == 'RGBA' and im.width == im.height and im.getchannel('A').getextrema() == (0,255)
    row = metadata['heroes'][hero] = dict(
        charId=char, e2SourceSize=list(im.size), eye=eye, motions=motions,
        bp=dict(portraitPosition='%d%% %d%%'%(round(eye[0]*100),round(eye[1]*100)),
                portraitOpacity=.55, elite=2, eye=eye, anchor=[.64 if hero == 'hellagur' else .7,.24]),
        faceTarget=dict(pc=target,mobile=[target[0],round(target[1]+.035,3)]),
        focus=dict(pc=[round(eye[0]*100),round(eye[1]*100),zoom[0]],
                   mobile=[round(eye[0]*100),round(eye[1]*100),zoom[1]]))
    for key, cap in [('pc',1536),('mobile',960)]:
        variant = im.resize((cap,cap),Image.Resampling.LANCZOS)
        row[key] = publish(image_bytes(variant,'WEBP',quality=94,method=6,exact=True),
                           'webp',src,'Full E2 square canvas, Lanczos to %d, WebP Q94'%cap,[color])
    for obj in objects:
        if obj.type.name != 'MonoBehaviour':
            continue
        tree = obj.read_typetree()
        ptr = tree.get('skeletonDataAsset')
        if not ptr or not ptr['m_PathID']:
            continue
        side = byid[tree['m_GameObject']['m_PathID']].read().m_Name
        key = {'Front':hero+'250','Spine':hero+'Walk250'}.get(side)
        if key:
            assert key not in metadata['models']
            metadata['models'][key] = export_model(byid,ptr,{**src,'side':side})
    row['avatar'] = sprite('avatars/images/Sprite_'+char+'.png','Native square avatar sprite, unchanged')
    row['icons'] = [sprite('skill_icons/images/Sprite_skill_icon_skchr_'+char.split('_')[-1]+'_'+str(i)+'.png',
                           'Original skill icon sprite, unchanged') for i in (1,2,3)]
    if len(motions) == 4:
        svg = OUT / (hero+'-e.svg')
        row['icons'].insert(2,publish(svg.with_suffix('.png').read_bytes(),'png',
                        {'svg':svg.name,'svgSHA256':sha(svg.read_bytes())},'Original E icon rendered with media-icons.cjs'))
    assert len(row['icons']) == len(motions)
    voice_report = json.loads(member('voice_jp/_report.json')[0].decode('utf-8-sig'))
    row['battleVoices'] = []
    for idx in [17,25,26,27,28]:
        rel = 'voice_jp/audio/CN_%03d.wav'%idx
        raw, source = member(rel)
        with wave.open(io.BytesIO(raw)) as wav:
            assert wav.getnframes() > 1000 and wav.getsampwidth() == 2
            source.update(seconds=wav.getnframes()/wav.getframerate(), sampleRate=wav.getframerate())
        match = [r for r in voice_report if str(r['bundle']).replace('\\','/').endswith('/'+char+'.ab')]
        assert len(match) == 1 and any(str(p).replace('\\','/').endswith(rel) for p in match[0]['files'])
        source['bundle'] = match[0]['bundle']
        url = publish(raw, 'wav', source, 'Japanese squad-entry voice' if idx == 17 else 'Japanese in-battle line')
        if idx == 17:
            row['voice'] = url
        else:
            row['battleVoices'].append(url)
    raw, src = member('raw_bundles/'+effect_bundle+'.ab')
    fx = {o.read().m_Name:o for o in UnityPy.load(raw).objects if o.type.name == 'Texture2D'}
    row['fx'] = {name:publish(image_bytes(fx[name].read().image.convert('RGBA')),'png',src,
                         'Decoded effect texture, retaining original regions and channels',[fx[name]]) for name in fx_names}
    print('Exported', hero, char, im.size, flush=True)


def main():
    directory = Path(sys.argv[1])
    (GAME/'assets').mkdir(parents=True,exist_ok=True)
    TMP.mkdir(parents=True,exist_ok=True)
    for pair, digest in ARCHIVES.items():
        path = directory / ('arknights_materials_'+pair+'.zip')
        with path.open('rb') as f:
            if hashlib.file_digest(f,'sha256').hexdigest() != digest:
                raise ValueError('Source digest mismatch: '+path.name)
        with zipfile.ZipFile(path) as z:
            by_name = {i.filename.replace('\\','/'):i for i in z.infolist()}
            assert len(by_name) == len(z.infolist())
            provenance['archives'][path.name] = {'sha256':digest,'bytes':path.stat().st_size,'members':len(by_name)}
            for hero in pair.split('_'):
                export(hero,z,by_name)
    assert len(metadata['models']) == 8
    draft = TMP/'models.json'
    dump(draft,metadata)
    subprocess.run(['node',str(Path(__file__).with_name('media-measure.cjs')),str(draft)],check=True)
    complete = json.loads(draft.read_text('utf8'))
    assert {f.name for f in (GAME/'assets').iterdir()} == set(manifest), 'Unreferenced game assets'
    dump(OUT/'metadata.json',complete)
    dump(OUT/'provenance.json',provenance)
    dump(OUT/'manifest.json',manifest)
    print('Published',len(manifest),'assets,',sum(m['bytes'] for m in manifest.values()),'bytes')


if __name__ == '__main__':
    main()
