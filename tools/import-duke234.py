"""BOSS-234-07. Import the curated subset of the supplied ZIP. No installation paths."""
from pathlib import Path
from hashlib import sha256
import sys
from io import BytesIO
from ark_spine_export import UnityPy
import json
import zipfile

root = Path(__file__).resolve().parents[1] / 'art-source' / 'duke234'
out = root / 'source'
out.mkdir(exist_ok=True)
audit = json.loads((root / 'archive-audit.json').read_text('utf8'))
archive = Path(sys.argv[1])
with archive.open('rb') as stream:
    digest = sha256()
    for part in iter(lambda: stream.read(1024 * 1024), b''):
        digest.update(part)
if digest.hexdigest() != audit['sha256']:
    raise ValueError('Expected the audited archive')
index = {'archiveSHA256': digest.hexdigest(), 'rigs': {}, 'sfx': {}, 'sources': {}}
keys = {'boss':'duke234','touch':'touch','gift':'gift','amber':'amber234','spawn':'spawn234'}

with zipfile.ZipFile(archive) as z:
    by_name = {i.filename.replace('\\','/'):i for i in z.infolist()}
    if len(by_name) != len(z.infolist()) or z.testzip() is not None:
        raise ValueError('Ambiguous or corrupt input')
    def take(key, name, check=None, data=None):
        if data is None:
            data = z.read(by_name[name])
        digest = sha256(data).hexdigest()
        if check and check != digest:
            raise ValueError(name)
        if Path(key).name != key or '/' in key or '\\' in key:
            raise ValueError(key)
        target = out / key
        if target.exists():
            if target.read_bytes() != data:
                raise ValueError('Source collision ' + key)
        else:
            with target.open('xb') as dst:
                dst.write(data)
        index['sources'][key] = {'member': name, 'sha256': digest, 'bytes': len(data)}
        return key
    for row in json.loads((root / 'library-inventory.json').read_text('utf8'))['rows']:
        key, unit = keys[row['role']], row['id']
        folder = 'sanguinarch_stage_enemies/enemies/'+unit+'/'
        base = folder+'spine/'+unit
        expected = {Path(f['path']).suffix:f['sha256'] for f in row['files']}
        if sha256(z.read(by_name[base+'.png'])).hexdigest() != expected['.png']:
            raise ValueError(unit)
        # ZIP includes the final, straight-alpha texture. Skeleton and atlas are unchanged.
        rig = {k:take(unit+'.'+k, base+'.'+k, expected['.'+k]) for k in ['atlas','skel']}
        rig['png'] = take(unit+'_merged.png', base+'_merged.png')
        index['rigs'][key] = rig
        for name in sorted(by_name):
            if not name.startswith(folder+'sfx/') or not name.endswith('.wav'):
                continue
            sound = Path(name).stem
            if key == 'duke234' or sound in ('e_atk_bldcyst','e_atk_bldwrmbr'):
                index['sfx'][sound] = take(sound+'.wav', name)
    # Decode shared effect materials from the attached bundle only. Keep the
    # original channels intact. Colour and opacity are applied by the renderer.
    bundle = 'sanguinarch_stage_enemies/raw_bundles/effects/trap.984751.ab'
    raw = z.read(by_name[bundle])
    env = UnityPy.load(raw)
    wants = ('AVG_blood_07', 'AVG_flow_01', 'trail_05', 'star_05', 'ray_78_2', 'trail_47_AVG')
    textures = {o.m_Name:o for o in (v.read() for v in env.objects if v.type.name == 'Texture2D') if o.m_Name in wants}
    index['materials'] = {}
    for name in wants:
        buf = BytesIO()
        textures[name].image.save(buf, format='PNG')
        key = 'fx_' + name + '.png'
        index['materials'][name] = take(key, bundle, data=buf.getvalue())
        index['sources'][key].update(texture=name, bundleSHA256=sha256(raw).hexdigest())
    index['avatar'] = take('avatar.png','sanguinarch_icon/icon_enemies_4.699052/Sprite_enemy_1547_blord.png')
    index['portrait'] = take('portrait.png','sanguinarch_avg/avg_npc_410_1.bce5a7/avg_npc_410_1_merged.png')
if set(index['rigs']) != set(keys.values()) or len(index['sfx']) != 9:
    raise ValueError('Incomplete selection')
(out/'source.json').write_text(json.dumps(index,indent=2,ensure_ascii=False)+'\n',encoding='utf8',newline='\n')
print(len(index['sources']), 'verified originals, bytes',sum(v['bytes'] for v in index['sources'].values()))
