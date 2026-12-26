"""FX251-01. py -3 -B tools/fx251/import.py <arknights_operator_vfx_4ops.zip>"""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import io
import json
import re
import struct
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'art-source/fx251'
ASSETS = ART / 'game/assets'
REPORTS = ROOT / 'reports/fx251/media'
EXPECTED = '6b222a49e4ef3dac1c448ff1ba19e899f938ac77e7a68522533d8dd9e7e718c9'
HEROES = dict(qiubai=33, hellagur=27, chongyue=39, crownslayer=18)


def sha(data):
    return sha256(data).hexdigest()


def dump(file, data, indent=2):
    text = json.dumps(data, indent=indent, ensure_ascii=False, allow_nan=False)+'\n'
    if not file.exists() or file.read_bytes() != text.encode():
        file.write_text(text, encoding='utf8', newline='\n')


def run(path):
    raw = path.read_bytes()
    if sha(raw) != EXPECTED:
        raise ValueError('Unexpected VFX ZIP hash')
    ASSETS.mkdir(parents=True, exist_ok=True)
    REPORTS.mkdir(parents=True, exist_ok=True)
    with ZipFile(io.BytesIO(raw)) as z:
        assert len(z.namelist()) == len(set(z.namelist())) == 999
        assert z.testzip() is None
        src = json.loads(z.read('manifest.json'))['operators']
        files, heroes = {}, {}
        provenance = {'task':'FX251-01', 'archive':path.name, 'sha256':EXPECTED, 'bytes':len(raw),
                      'members':len(z.namelist()), 'manifestSHA256':sha(z.read('manifest.json')),
                      'readmeSHA256':sha(z.read('README.md')), 'transform':'Unchanged PNG bytes.',
                      'heroes':{}}
        for hero, count in HEROES.items():
            manifest = z.read(hero+'/objects.json')
            row = json.loads(manifest)
            assert all(row[k]==v for k,v in src[hero].items()) and not row['errors']
            textures = row['lists']['textures']
            assert len(textures) == count
            bundle = hero+'/raw/'+row['source_bundle'].split('\\')[-1]
            audit = provenance['heroes'][hero] = {
                'charId':row['character_id'], 'name':row['name'], 'counts':row['counts'],
                'objectsSHA256':sha(manifest), 'bundle':bundle, 'bundleSHA256':sha(z.read(bundle)),
                'textures':{}}
            heroes[hero] = {}
            for item in sorted(textures, key=lambda i:i['file']):
                key = Path(item['file']).stem
                assert key not in heroes[hero] and item['file']==key+'.png'
                member = hero+'/textures/'+item['file']
                data = z.read(member)
                assert data.startswith(b'\x89PNG\r\n\x1a\n')
                assert struct.unpack('>II',data[16:24]) == (item['width'],item['height'])
                digest = sha(data)
                name = digest+'.png'
                if not (ASSETS/name).exists():
                    (ASSETS/name).write_bytes(data)
                if (ASSETS/name).read_bytes() != data:
                    raise ValueError('Unexpected bytes at '+name)
                files[name] = {'mime':'image/png', 'bytes':len(data), 'sha256':digest}
                heroes[hero][key] = 'assets/'+name
                audit['textures'][key] = dict(member=member, name=item['name'], width=item['width'],
                                              height=item['height'], bytes=len(data), sha256=digest)
        assert set(files) == {f.name for f in ASSETS.iterdir()}
        dump(ART/'metadata.json', {'heroes':heroes})
        dump(ART/'manifest.json', files)
        print('PNGs',sum(HEROES.values()),'unique',len(files),'bytes',sum(v['bytes'] for v in files.values()), flush=True)
        if '--textures-only' in sys.argv:
            return
        for h, audit in provenance['heroes'].items():
            inspect(z,h,audit)
        dump(ART/'provenance.json', provenance)


def ref(pointer):
    """Local path ID or external bundle slot + path ID. IDs may exceed 2^53."""
    p = pointer.get('m_PathID',0)
    if not p:
        return None
    f = pointer['m_FileID']
    return f'ext:{f}:{p}' if f else str(p)


def compact(value):
    if isinstance(value,float):
        return round(value,6)
    if isinstance(value,dict):
        return {k:compact(v) for k,v in value.items()}
    if isinstance(value,(tuple,list)):
        return [compact(v) for v in value]
    return value


def curve(row):
    state = row['minMaxState']
    if state == 0:
        return row['scalar']
    if state == 3:
        return {'range':[row['minScalar'],row['scalar']]}
    def keys(axis):
        return [[k['time'],k['value']] for k in row[axis]['m_Curve']]
    result = {'factor':row['scalar'],'max':keys('maxCurve')}
    if state == 2:
        result['min'] = keys('minCurve')
    return result


def color(row):
    def gradient(g):
        return {'rgb':[[g['ctime'+str(i)]/65535,*[g['key'+str(i)][c] for c in 'rgb']]
                       for i in range(g['m_NumColorKeys'])],
                'alpha':[[g['atime'+str(i)]/65535,g['key'+str(i)]['a']]
                         for i in range(g['m_NumAlphaKeys'])]}
    mode = row['minMaxState']
    if mode == 0:
        return list(row['maxColor'].values())
    if mode == 3:
        return {'range':[list(row['minColor'].values()),list(row['maxColor'].values())]}
    result = {'mode':mode,'max':gradient(row['maxGradient'])}
    if mode == 2:
        result['min'] = gradient(row['minGradient'])
    return result


def particle(row):
    start,em,shape,uv = (row[n+'Module'] for n in ('Initial','Emission','Shape','UV'))
    p = {'seconds':row['lengthInSec'], 'loop':row['looping'], 'simSpeed':row['simulationSpeed'],
         'awake':row['playOnAwake'], 'delay':curve(row['startDelay']),
         'life':curve(start['startLifetime']), 'speed':curve(start['startSpeed']),
         'size':curve(start['startSize']), 'rotation':curve(start['startRotation']),
         'color':color(start['startColor']), 'maxParticles':start['maxNumParticles']}
    if start['size3D']:
        p.update(sizeY=curve(start['startSizeY']),sizeZ=curve(start['startSizeZ']))
    if em['enabled']:
        p['perSecond'] = curve(em['rateOverTime'])
        p['perDistance'] = curve(em['rateOverDistance'])
        p['bursts'] = [dict(time=b['time'],count=curve(b['countCurve']),cycles=b['cycleCount'],
                            repeat=b['repeatInterval'],probability=b['probability']) for b in em['m_Bursts']]
    if shape['enabled']:
        p['shape'] = {k:shape[k] for k in ('type','angle','length','m_Position','m_Scale','m_Rotation')}
        p['shape']['mesh'] = ref(shape['m_Mesh'])
    for key in ('Size','Rotation','Velocity'):
        mod = row[key+'Module']
        if mod['enabled']:
            p[key.lower()+'OverLife'] = {k:curve(v) if isinstance(v,dict) else v for k,v in mod.items() if k!='enabled'}
    if row['ColorModule']['enabled']:
        p['colorOverLife'] = color(row['ColorModule']['gradient'])
    if uv['enabled']:
        p['uv'] = {k:uv[k] for k in ['tilesX','tilesY','mode','timeMode','fps','cycles','animationType','rowIndex','rowMode']}
        p['uv'].update(frameOverTime=curve(uv['frameOverTime']),startFrame=curve(uv['startFrame']))
    return p


def usage(paths):
    if not paths:
        return 'unbound'
    alt = sum('#' in name for name in paths)
    return 'default' if not alt else 'variant' if alt==len(paths) else 'shared'


def inspect(z,hero,out):
    sys.path.insert(0,str(ROOT/'tools'))
    from ark_spine_export import UnityPy
    env = UnityPy.load(z.read(out['bundle']))
    objects = {str(o.path_id):o for o in env.objects}
    bundle = next(o for o in objects.values() if o.type.name=='AssetBundle')
    ext = {str(i):row.path for i,row in enumerate(bundle.assets_file.externals,1)}
    data = bundle.read_typetree()
    roots = data['m_Container']
    prefab_lookup = defaultdict(list)
    catalog = {}
    for key,entry in roots:
        prefix = Path(key).stem
        at = entry['preloadIndex']
        deps = data['m_PreloadTable'][at:at+entry['preloadSize']]
        for row in deps:
            prefab_lookup[ref(row)].append(prefix)
        catalog[prefix] = {'variant':re.search(r'_([a-z0-9]+#\d+)',prefix)[1] if '#' in prefix else 'default',
                           'asset':ref(entry['asset']), 'externalRefs':sum(d['m_FileID']!=0 for d in deps),
                           'particles':0,'meshes':[],'textures':[],'animations':[]}
    out['prefabs'] = catalog
    out['dependencies'] = data['m_Dependencies']
    out['animationClips'] = {}
    out['particleSystems'] = 0
    details = {'hero':hero,'bundleSHA256':out['bundleSHA256'],'source':out['bundle'],
               'notes':['Only references with fileID 0 resolve in this supplied AB.',
                        'ext:bundleSlot:pathID identifies external references, not a decoded texture.',
                        'Emitter seconds are independent of particle lifetime or simulation speed.',
                        'Curve previews show time and value, omitting interpolation tangents. Colors retain Unity float components.',
                        'Paths containing # designate outfit variations. Actual game timing and blend depend on the host.'],
               'externalSlots':ext, 'materials':{}, 'meshes':{}, 'animationClips':{},
               'controllers':{}, 'textures':{}, 'prefabs':{}}
    names = {}
    game,transforms = {},{}
    layers = defaultdict(dict)
    for oid,obj in objects.items():
        typ = obj.type.name
        if typ not in ['GameObject','Texture2D','Material','Mesh','AnimationClip','AnimatorController','Transform',
                       'ParticleSystem','ParticleSystemRenderer','MeshRenderer','MeshFilter','Animator','TrailRenderer']:
            continue
        row = obj.read_typetree()
        if typ=='GameObject':
            game[oid] = row
        elif typ=='Transform':
            transforms[oid] = row
        elif typ=='ParticleSystem':
            layers[ref(row['m_GameObject'])]['emitter'] = particle(row)
            out['particleSystems'] += 1
        elif typ in ['ParticleSystemRenderer','MeshRenderer','TrailRenderer']:
            layer = layers[ref(row['m_GameObject'])]
            layer.update(renderer=typ,enabled=row['m_Enabled'],materials=[ref(m) for m in row['m_Materials']],
                         sortingOrder=row['m_SortingOrder'])
            if typ=='ParticleSystemRenderer':
                layer['meshes'] = [ref(row[k]) for k in ['m_Mesh','m_Mesh1','m_Mesh2','m_Mesh3'] if ref(row[k])]
                layer['mode'] = row['m_RenderMode']
        elif typ=='MeshFilter':
            layers[ref(row['m_GameObject'])]['meshes'] = [ref(row['m_Mesh'])]
        elif typ=='Animator':
            layers[ref(row['m_GameObject'])]['controller'] = ref(row['m_Controller'])
        else:
            name = names[oid] = row['m_Name']
            prefabs = sorted(set(prefab_lookup[oid]))
            if typ=='Texture2D':
                tex = out['textures'][name]
                tex.update(pathID=oid, usage=usage(prefabs), prefabs=prefabs)
                details['textures'][oid] = name
            elif typ=='Mesh':
                details['meshes'][oid] = name
            elif typ=='AnimationClip':
                clip = row['m_MuscleClip']
                source = hero+'/animations/'+name+'.json'
                listed = json.loads(z.read(source))
                assert abs(listed['m_MuscleClip']['m_StopTime']-clip['m_StopTime'])<0.000001
                anim = compact(dict(member=source,sha256=sha(z.read(source)),pathID=oid,fps=row['m_SampleRate'],
                                    seconds=clip['m_StopTime']-clip['m_StartTime'],loop=clip['m_LoopTime'],
                                    bindings=len(row['m_ClipBindingConstant']['genericBindings']),
                                    usage=usage(prefabs),prefabs=prefabs))
                out['animationClips'][name] = anim
                details['animationClips'][oid] = name
            elif typ=='Material':
                props = row['m_SavedProperties']
                details['materials'][oid] = dict(name=name,
                    textures={k:{'ref':ref(v['m_Texture']),'scale':v['m_Scale'],'offset':v['m_Offset']}
                              for k,v in props['m_TexEnvs'] if ref(v['m_Texture'])},
                    colors=dict(props['m_Colors']), floats=dict(props['m_Floats']))
            elif typ=='AnimatorController':
                details['controllers'][oid] = {'name':name,'clips':[ref(v) for v in row['m_AnimationClips']]}
            for p in prefabs:
                tag = {'Texture2D':'textures','Mesh':'meshes','AnimationClip':'animations'}.get(typ)
                if tag: catalog[p][tag].append(name)
    def walk(tid,branch):
        tf = transforms[tid]
        gid = ref(tf['m_GameObject'])
        node = game[gid]
        name = node['m_Name']
        layer = layers.get(gid,{})
        mats = [details['materials'][m] for m in layer.get('materials',[]) if m in details['materials']]
        textures = sorted({names[t['ref']] for m in mats for t in m['textures'].values() if t['ref'] in names})
        d = {'node':name,'id':gid,'active':node['m_IsActive'],'parent':ref(transforms[branch]['m_GameObject']) if branch else None,
             'position':tf['m_LocalPosition'],'scale':tf['m_LocalScale'],'rotation':tf['m_LocalRotation'],**layer}
        if textures:
            d['textures'] = textures
        yield d
        for child in tf['m_Children']:
            yield from walk(ref(child),tid)
    root_map = {ref(t['m_GameObject']):tid for tid,t in transforms.items() if not ref(t['m_Father'])}
    assert len(root_map)==len(catalog)
    for prefab,entry in catalog.items():
        rows = list(walk(root_map[entry['asset']],None))
        entry['particles'] = sum('emitter' in r for r in rows)
        entry['renderers'] = sum('renderer' in r for r in rows)
        entry['loopingParticles'] = sum(r.get('emitter',{}).get('loop',False) for r in rows)
        entry['sheetParticles'] = sum('uv' in r.get('emitter',{}) for r in rows)
        for k in ['textures','meshes','animations']:
            entry[k].sort()
        details['prefabs'][prefab] = rows
    assert sum(v['particles'] for v in catalog.values())==out['particleSystems']
    assert sum(len(v) for v in details['prefabs'].values())==out['counts']['gameobjects']
    for k,v in [('textures','textures'),('meshes','meshes'),('materials','materials'),
                ('controllers','controllers'),('animationClips','animations')]:
        assert len(details[k])==out['counts'][v], k
    out['details'] = 'reports/fx251/media/'+hero+'-particles.json'
    dump(ROOT/out['details'],compact(details),indent=None)
    out['detailsSHA256'] = sha((ROOT/out['details']).read_bytes())
    out['textureUsage'] = dict(Counter(t['usage'] for t in out['textures'].values()))
    print(hero,out['particleSystems'],'emitters',len(catalog),'prefabs',out['textureUsage'],flush=True)


if __name__ == '__main__':
    run(Path(sys.argv[1]))
