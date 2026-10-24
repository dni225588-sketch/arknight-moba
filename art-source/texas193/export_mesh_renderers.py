"""Export missing native Texas E/R MeshRenderer geometry and actual animation.

Only writes this independent source set, never game or existing visual authors.
Run: py -3 -B art-source/texas193/export_mesh_renderers.py
"""
from pathlib import Path
import argparse, hashlib, io, json, math, struct, sys, zlib

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
sys.path.insert(0, str(REPO / 'tools'))
import ark_spine_export as ark
from UnityPy.classes import PPtr
from UnityPy.helpers.MeshHelper import MeshHandler
from export_native_assets import DEPENDENCIES, EFFECT

PREFABS = {
    'dash': 'texas2_skill_02_start_iteration#1',
    'dashSecond': 'texas2_skill_02_start_02_iteration#1',
    'sword': 'texas2_skill_03_hit_02',
    'vanish': 'texas2_skill_03_start',
    'rainAura': 'texas2_skill_03_buff',
    'swordSkin': 'texas2_skill_03_hit_02_iteration#1',
    'vanishSkin': 'texas2_skill_03_start_iteration#1',
}

def sha(b): return hashlib.sha256(b).hexdigest()
def clean(v, key=''):
    if isinstance(v, dict): return {k: clean(x, k) for k, x in v.items()}
    if isinstance(v, (list, tuple)): return [clean(x) for x in v]
    if key == 'm_PathID': return str(v)
    if isinstance(v, float) and not math.isfinite(v): return 'Infinity' if v > 0 else '-Infinity' if v < 0 else 'NaN'
    return v
def encoded(v): return json.dumps(clean(v), ensure_ascii=True, separators=(',', ':'), allow_nan=False).encode()

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--ab-root', type=Path, default=Path(r'D:/Hypergryph Launcher/games/Arknights Game/Arknights_Data/StreamingAssets/AB/Windows'))
    ap.add_argument('--out', type=Path, default=HERE)
    args = ap.parse_args(); root, out = args.ab_root.resolve(), args.out.resolve()
    assert out == HERE, 'Independent source export is fixed to this source folder'
    paths = [root / n for n in [*DEPENDENCIES, EFFECT]] + [root.parents[2] / 'Resources' / 'unity default resources']
    assert all(p.is_file() for p in paths), 'Native dependencies must exist'
    env = ark.UnityPy.load(*(str(p) for p in paths))
    cache, meshes, mesh_meta, materials, textures, settings, assets, clips, controllers = {}, {}, {}, {}, {}, {}, [], {}, {}
    texdir, meshdir = out / 'mesh-renderer-textures', out / 'mesh-renderer-meshes'
    texdir.mkdir(exist_ok=True); meshdir.mkdir(exist_ok=True)
    def identity(o): return o.assets_file.name + ':' + str(o.path_id)
    def tree(o):
        k = identity(o)
        if k not in cache: cache[k] = o.read_typetree()
        return cache[k]
    def ref(o, p): return PPtr(m_FileID=p['m_FileID'], m_PathID=int(p['m_PathID']), assetsfile=o.assets_file).deref()
    def provenance(o): return {'pathID': str(o.path_id), 'cab': o.assets_file.name, 'rawObjectSHA256': sha(o.get_raw_data())}
    def save_unique(p, b):
        if p.exists(): assert p.read_bytes() == b, 'Existing independent asset differs: ' + str(p)
        else: p.write_bytes(b)
    def export_texture(o):
        key = 'texas193mesh:' + identity(o)
        if key in textures: return key
        im = o.read().image; buf = io.BytesIO(); im.save(buf, format='PNG'); b = buf.getvalue(); h = sha(b); p = texdir / (h + '.png'); save_unique(p, b)
        textures[key] = 'assets/' + h + '.png'; st = tree(o).get('m_TextureSettings', {})
        settings[key] = {'wrapU': st.get('m_WrapU', 0), 'wrapV': st.get('m_WrapV', 0), 'filter': st.get('m_FilterMode', 1)}
        assets.append({'key': key, 'name': tree(o)['m_Name'], 'file': p.name, 'url': textures[key], 'path': p.relative_to(REPO).as_posix(), 'bytes': len(b), 'sha256': h, 'width': im.width, 'height': im.height, 'rgbaMode': im.mode, 'rgbaSHA256': sha(im.tobytes()), **provenance(o)})
        return key
    def export_mesh(o):
        raw_hash = sha(o.get_raw_data()); mesh = o.read(); key = 'texas193mesh:' + mesh.m_Name + '@' + raw_hash[:12]
        if key in meshes: return key
        h = MeshHandler(mesh); h.process(); v, uv = h.m_Vertices, h.m_UV0
        assert v and uv and len(v) == len(uv), 'Native mesh semantic UV0 required: ' + key
        spans = [max(p[i] for p in uv) - min(p[i] for p in uv) for i in range(2)]
        assert all(.00001 < n < 16 for n in spans), 'Native mesh UV0 span invalid: ' + key
        sub = [[i for tri in group for i in tri] for group in h.get_triangles()]
        decoded = {'v': v, 'uv': uv, 'tri': [i for group in sub for i in group], 'submeshes': sub}
        if h.m_Colors:
            cols = h.m_Colors
            if max(max(c) for c in cols) > 1:
                assert tree(o)['m_VertexData']['m_Channels'][3]['format'] == 2, 'Unexpected COLOR encoding'
                cols = [[n / 255 for n in c] for c in cols]
            decoded['color'] = cols
        if h.m_UV1: decoded['uv1'] = h.m_UV1
        if h.m_Normals: decoded['normal'] = h.m_Normals
        b = encoded(decoded); p = meshdir / (sha(b) + '.json'); save_unique(p, b); meshes[key] = decoded
        mesh_meta[key] = {'name': mesh.m_Name, **provenance(o), 'decodedSHA256': sha(b), 'file': p.relative_to(REPO).as_posix(), 'vertexCount': len(v), 'uvSpan': spans, 'vertexColors': bool(h.m_Colors), 'channels': tree(o)['m_VertexData']['m_Channels'], 'decoder': 'UnityPy MeshHandler semantic UV0; original normalized COLOR and all submeshes'}
        return key
    def export_material(o):
        key = 'texas193mesh:' + identity(o)
        if key in materials: return key
        d = tree(o); saved = d.get('m_SavedProperties', {}); floats = dict(saved.get('m_Floats', [])); cols = dict(saved.get('m_Colors', [])); texenv, texst = {}, {}
        for name, spec in saved.get('m_TexEnvs', []):
            if spec['m_Texture']['m_PathID']: texenv[name] = export_texture(ref(o, spec['m_Texture']))
            texst[name] = {'s': [spec['m_Scale']['x'], spec['m_Scale']['y']], 'o': [spec['m_Offset']['x'], spec['m_Offset']['y']]}
        shader = ref(o, d['m_Shader']); form = tree(shader).get('m_ParsedForm', {}); state = form.get('m_SubShaders', [{}])[0].get('m_Passes', [{}])[0].get('m_State', {})
        def value(p): return floats.get(p.get('name'), p.get('val'))
        rt = state.get('rtBlend0', {}); blend = {'srcBlend': value(rt.get('srcBlend', {})), 'dstBlend': value(rt.get('destBlend', {})), 'zWrite': value(state.get('zWrite', {})), 'zTest': value(state.get('zTest', {})), 'cull': value(state.get('culling', {})), 'resolvedFromNativeShader': True}
        materials[key] = {'name': d['m_Name'], **provenance(o), 'shader': form.get('m_Name'), 'shaderProvenance': provenance(shader), 'shaderState': blend, 'mflt': {**floats, '_SrcBlend': blend['srcBlend'], '_DstBlend': blend['dstBlend']}, 'mcol': {n: [c['r'], c['g'], c['b'], c['a']] for n, c in cols.items()}, 'texenv': texenv, 'texenv_st': texst, 'keywords': d.get('m_ShaderKeywords'), 'renderQueue': d.get('m_CustomRenderQueue'), 'rawSavedProperties': saved, 'rawRenderState': state}
        return key
    result = {}
    for key, name in PREFABS.items():
        ptr = env.container['dyn/battle/prefabs/effects/' + name.lower() + '.prefab']; go = ptr.deref(); objects, todo = {}, [go]
        while todo:
            o = todo.pop(); k = identity(o)
            if k in objects: continue
            objects[k] = o; d = tree(o)
            if o.type.name == 'GameObject': todo.extend(ref(o, c['component']) for c in d.get('m_Component', []))
            elif o.type.name == 'Transform': todo.extend([ref(o, d['m_GameObject'])] + [ref(o, p) for p in d.get('m_Children', [])])
        transforms = {tree(o)['m_GameObject']['m_PathID']: o for o in objects.values() if o.type.name == 'Transform'}
        root_tid = transforms[go.path_id].path_id
        by_tid = {o.path_id: o for o in transforms.values()}; nodes, path_by_tid, node_by_go = [], {}, {}
        def node(o):
            d = tree(o); chain, ancestry, active, cur = [], [], True, o
            while cur:
                t = tree(cur); g = ref(cur, t['m_GameObject']); gd = tree(g); active = active and bool(gd.get('m_IsActive', True))
                chain.append({'name': gd['m_Name'], 'transformPathID': str(cur.path_id), 'p': list(t['m_LocalPosition'].values()), 'r': list(t['m_LocalRotation'].values()), 's': list(t['m_LocalScale'].values())})
                ancestry.append(gd['m_Name']); father = t['m_Father']['m_PathID']; cur = by_tid.get(father)
            names = list(reversed(ancestry)); ordered = list(reversed(chain))
            for i, t in enumerate(ordered): t['relativePath'] = '/'.join(names[1:i+1])
            p = '/'.join(names[1:]); row = {'name': names[-1], 'path': p, 'pathCRC32': zlib.crc32(p.encode()) & 0xffffffff, 'gameObjectPathID': str(d['m_GameObject']['m_PathID']), 'transformPathID': str(o.path_id), 'parentTransformPathID': str(d['m_Father']['m_PathID']), 'activeSelf': tree(ref(o, d['m_GameObject'])).get('m_IsActive', True), 'activeInHierarchy': active, 'transformChain': ordered, 'trs': chain[0], **provenance(o)}
            return row
        for o in transforms.values():
            n = node(o); nodes.append(n); path_by_tid[o.path_id] = n['path']; node_by_go[int(n['gameObjectPathID'])] = n
        rows, trails, animator_rows, drivers = [], [], [], []
        for o in objects.values():
            d = tree(o); typ = o.type.name
            if typ in ['MeshRenderer', 'TrailRenderer', 'LineRenderer']:
                n = node_by_go[d['m_GameObject']['m_PathID']]; mats = [export_material(ref(o, p)) for p in d.get('m_Materials', []) if p['m_PathID']]
                r = {**n, 'rendererType': typ, 'rendererEnabled': bool(d.get('m_Enabled')), 'rendererProvenance': provenance(o), 'materials': mats, 'rawRenderer': d}
                if typ == 'MeshRenderer':
                    gd = tree(ref(o, d['m_GameObject'])); filters = [ref(o, c['component']) for c in gd['m_Component'] if ref(o, c['component']).type.name == 'MeshFilter']; assert len(filters) == 1
                    mf = filters[0]; r['mesh'] = export_mesh(ref(mf, tree(mf)['m_Mesh'])); r['meshFilterProvenance'] = provenance(mf); rows.append(r)
                else: trails.append(r)
            elif typ == 'Animator':
                n = node_by_go[d['m_GameObject']['m_PathID']]; ar = {'path': n['path'], **provenance(o), 'raw': d, 'clips': []}
                if d['m_Controller']['m_PathID']:
                    co = ref(o, d['m_Controller']); cd = tree(co); ck = identity(co); controllers[ck] = {'name': cd['m_Name'], **provenance(co), 'raw': cd}; ar['controller'] = ck
                    for p in cd.get('m_AnimationClips', []):
                        if not p['m_PathID']: continue
                        clip = ref(co, p); clip_key = identity(clip); clips[clip_key] = {'name': tree(clip)['m_Name'], **provenance(clip), 'raw': tree(clip)}; ar['clips'].append(clip_key)
                animator_rows.append(ar)
            elif typ == 'MonoBehaviour': drivers.append({**provenance(o), 'raw': d})
        assert rows and all(r['activeInHierarchy'] and r['rendererEnabled'] for r in rows), 'Expected active original MeshRenderers'
        result[key] = {'name': name, 'root': provenance(go), 'nodes': nodes, 'renderers': rows, 'trailRenderers': trails, 'animators': animator_rows, 'drivers': drivers}
    # Decode the original streamed cubic coefficients / dense frames / constants.
    # No resampling or fabricated start/end timeline replaces the native curves.
    props = {}
    for m in materials.values():
        for n in m['mflt']: props[(zlib.crc32(n.encode()) & 0x0fffffff, 8)] = n
        for n in m['mcol']: props[(zlib.crc32(n.encode()) & 0x0fffffff, 4)] = n
        for n in m['texenv_st']: props[(zlib.crc32((n+'_ST').encode()) & 0x0fffffff, 0)] = n+'_ST'
    for ck, c in clips.items():
        raw = c['raw']; muscle = raw['m_MuscleClip']; body = muscle['m_Clip']['data']; stream = body['m_StreamedClip']; data = struct.pack('<'+'I'*len(stream['data']), *stream['data']); offset, frames, channels = 0, [], {}
        while offset < len(data):
            t, count = struct.unpack_from('<fI', data, offset); offset += 8; keys = []
            assert count < 100000 and offset + count * 20 <= len(data), 'Invalid original streamed clip'
            for _ in range(count):
                index, *coef = struct.unpack_from('<I4f', data, offset); offset += 20; row = {'time': t, 'coeff': coef, 'value': coef[3]}; keys.append({'index': index, **row}); channels.setdefault(index, []).append(row)
            frames.append({'time': t, 'keys': keys})
        assert offset == len(data)
        dense, const = body['m_DenseClip'], body.get('m_ConstantClip', {'data': []}); bindings, cursor = [], 0
        allpaths = {}
        for p in result.values():
            for animator in p['animators']:
                if ck not in animator['clips']: continue
                prefix = animator['path']
                for n in p['nodes']:
                    if prefix and n['path'] != prefix and not n['path'].startswith(prefix+'/'): continue
                    relative = n['path'][len(prefix):].lstrip('/') if prefix else n['path']
                    allpaths[zlib.crc32(relative.encode()) & 0xffffffff] = n['path']
        for binding in raw['m_ClipBindingConstant']['genericBindings']:
            typ, att, custom = binding['typeID'], binding['attribute'], binding['customType']; size = {1:3, 2:4, 3:3, 4:3}.get(att, 1) if typ == 4 else 1
            row = {**binding, 'pathString': allpaths.get(binding['path']), 'curveIndex': cursor, 'components': size}
            if typ == 4: row['property'] = {1:'m_LocalPosition',2:'m_LocalRotation',3:'m_LocalScale',4:'localEulerAnglesRaw'}.get(att, 'unknown-transform-'+str(att))
            elif typ == 1 and att == zlib.crc32(b'm_IsActive'): row['property'] = 'm_IsActive'
            elif typ in [23,96] and custom == 22:
                group = att >> 28; base = 4 if 4 <= group <= 7 else 0 if group <= 3 else 8; prop = props.get((att & 0x0fffffff, base)); row['property'] = ('material.'+prop+('.'+('xyzw' if base == 0 else 'rgba')[group-base] if base != 8 else '')) if prop else None
            row['channels'] = []
            for index in range(cursor, cursor+size):
                if index < stream['curveCount']: row['channels'].append({'kind':'streamed-cubic', 'index':index, 'keys':channels.get(index, [])})
                elif index < stream['curveCount']+dense['m_CurveCount']:
                    i = index-stream['curveCount']; row['channels'].append({'kind':'dense-linear', 'index':index, 'beginTime':dense['m_BeginTime'], 'sampleRate':dense['m_SampleRate'], 'values':dense['m_SampleArray'][i::dense['m_CurveCount']]})
                else:
                    i = index-stream['curveCount']-dense['m_CurveCount']; assert i < len(const['data']), 'Binding exceeds original animation channels'; row['channels'].append({'kind':'constant', 'index':index, 'value':const['data'][i]})
            bindings.append(row); cursor += size
        assert cursor == stream['curveCount']+dense['m_CurveCount']+len(const['data']), 'Original binding/channel count mismatch'
        missing = sorted({b['path'] for b in bindings if b['pathString'] is None})
        if 'skill_02' in c['name']: assert not missing, 'Unresolved E animation target path '+c['name']+' '+str(missing)
        # Shared R controllers include a binding for an object absent from this
        # prefab. Unity ignores it too. Keep its original CRC/data, never guess
        # another target with a similar name.
        c['unboundNativePathCRC32'] = missing
        for values in channels.values():
            previous = None
            for keyframe in values:
                keyframe['outSlope'] = keyframe['coeff'][2]
                dt = keyframe['time']-previous['time'] if previous else 0
                keyframe['inSlope'] = ((3*previous['coeff'][0]*dt+2*previous['coeff'][1])*dt+previous['coeff'][2]) if previous and math.isfinite(dt) else 0
                keyframe['in'], keyframe['out'] = keyframe['inSlope'], keyframe['outSlope']
                previous = keyframe
        c['curves'] = {n:raw[n] for n in ['m_PositionCurves','m_RotationCurves','m_EulerCurves','m_ScaleCurves','m_FloatCurves','m_PPtrCurves']}
        c['decoded'] = {'startTime': muscle['m_StartTime'], 'stopTime': muscle['m_StopTime'], 'sampleRate':raw['m_SampleRate'], 'loop':muscle['m_LoopTime'], 'bindings':bindings, 'streamedFrames':frames, 'streamedCurveCount':stream['curveCount'], 'denseCurveCount':dense['m_CurveCount'], 'constantCurveCount':len(const['data']), 'sampling':'streamed cubic: ((coeff[0]*dt+coeff[1])*dt+coeff[2])*dt+coeff[3] from preceding native key; dense linear; original constant channels'}
    source_records = [{'file': str(p), 'bytes': p.stat().st_size, 'sha256':sha(p.read_bytes())} for p in paths]
    db = {'schemaVersion':1, 'hero':'texas2', 'sourceRoot':str(root), 'prefabs':result, 'meshes':meshes, 'meshProvenance':mesh_meta, 'materials':materials, 'tex':textures, 'textureSettings':settings, 'assets':assets, 'animationClips':clips, 'controllers':controllers, 'provenance':{'sources':source_records, 'exporterSHA256':sha(Path(__file__).read_bytes()), 'noProductWrites':True, 'geometry':'original MeshRenderer+MeshFilter with semantic UV0, normalized vertex COLOR, original transforms', 'animation':'original AnimatorController/AnimationClip raw payload plus lossless streamed cubic/dense/constant channel decoding', 'missingFromParticleExport':True}}
    destination = out / 'mesh-renderers-source.json'; destination.write_bytes(encoded(db))
    print(json.dumps({'passed':True, 'path':str(destination), 'bytes':destination.stat().st_size, 'sha256':sha(destination.read_bytes()), 'prefabs':{k:len(p['renderers']) for k,p in result.items()}, 'meshes':len(meshes), 'materials':len(materials), 'textures':len(textures), 'clips':len(clips), 'unresolvedMaterialBindings':sum(b.get('property') is None for c in clips.values() for b in c['decoded']['bindings'])}))

if __name__ == '__main__': main()
