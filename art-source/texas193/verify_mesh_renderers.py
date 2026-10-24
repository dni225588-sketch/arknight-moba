"""Independently verify the new native MeshRenderer source against Unity bytes.

No exports, candidate patching, game writes, GPU, or visual acceptance occur here.
"""
from pathlib import Path
import hashlib, io, json, math, struct, sys, zlib
from PIL import Image

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
sys.path.insert(0, str(REPO / 'tools'))
import ark_spine_export as ark
from UnityPy.classes import PPtr
from UnityPy.helpers.MeshHelper import MeshHandler


def sha(data): return hashlib.sha256(data).hexdigest()
def normalize(v):
    if isinstance(v, dict): return {k: str(x) if k == 'm_PathID' else normalize(x) for k, x in v.items()}
    if isinstance(v, (tuple, list)): return [normalize(x) for x in v]
    if isinstance(v, float) and not math.isfinite(v): return 'Infinity' if v > 0 else '-Infinity' if v < 0 else 'NaN'
    return v


def main():
    source = HERE / 'mesh-renderers-source.json'
    data = json.loads(source.read_bytes())
    guarded = sorted([*REPO.glob('game/*.html'), *REPO.glob('game/*.json'), *REPO.glob('game/*.js'),
                      *REPO.glob('game/assets/runtime*.js'), *REPO.glob('game/server/*.cjs')])
    before = {str(p.relative_to(REPO)): sha(p.read_bytes()) for p in guarded}
    checks, details = 0, {}

    def check(ok, label):
        nonlocal checks
        assert ok, label
        checks += 1

    check(data['provenance']['noProductWrites'] is True, 'export declares product isolation')
    check(data['provenance']['exporterSHA256'] == sha((HERE / 'export_mesh_renderers.py').read_bytes()), 'exporter exact hash')
    paths = []
    for row in data['provenance']['sources']:
        p = Path(row['file']); check(p.is_file() and p.stat().st_size == row['bytes'] and sha(p.read_bytes()) == row['sha256'], 'original bundle exact hash ' + str(p))
        paths.append(str(p))
    env = ark.UnityPy.load(*paths)
    objects = {o.assets_file.name + ':' + str(o.path_id): o for o in env.objects}
    def original(row):
        o = objects[row['cab'] + ':' + row['pathID']]
        check(sha(o.get_raw_data()) == row['rawObjectSHA256'], 'native object hash ' + row['cab'] + ':' + row['pathID'])
        return o
    def deref(o, p): return PPtr(m_FileID=p['m_FileID'], m_PathID=int(p['m_PathID']), assetsfile=o.assets_file).deref()

    mesh_rows = []
    for key, meta in data['meshProvenance'].items():
        o = original(meta); obj = o.read(); handler = MeshHandler(obj); handler.process()
        actual = data['meshes'][key]; file = REPO / meta['file']
        check(file.is_file() and sha(file.read_bytes()) == meta['decodedSHA256'], 'mesh asset exact bytes ' + key)
        check(json.loads(file.read_bytes()) == actual, 'embedded/file mesh same ' + key)
        check(normalize(handler.m_Vertices) == actual['v'], 'source vertex positions exact ' + key)
        check(normalize(handler.m_UV0) == actual['uv'], 'source semantic UV0 exact ' + key)
        triangles = [[index for tri in sub for index in tri] for sub in handler.get_triangles()]
        check(triangles == actual['submeshes'] and [i for sub in triangles for i in sub] == actual['tri'], 'all original submeshes exact ' + key)
        if handler.m_Colors:
            colors = handler.m_Colors
            if max(max(c) for c in colors) > 1:
                check(o.read_typetree()['m_VertexData']['m_Channels'][3]['format'] == 2, 'COLOR is UNorm8 ' + key)
                colors = [[v / 255 for v in c] for c in colors]
            check(normalize(colors) == actual['color'], 'source vertex COLOR exact ' + key)
        check(len(actual['uv']) == len(actual['v']) and all(math.isfinite(x) for uv in actual['uv'] for x in uv), 'valid semantic UV0 ' + key)
        check(all(0 <= i < len(actual['v']) for i in actual['tri']), 'valid triangle indices ' + key)
        mesh_rows.append({'mesh': key, 'vertices': len(actual['v']), 'triangles': len(actual['tri']) // 3, 'uvSpan': meta['uvSpan'], 'decodedSHA256': meta['decodedSHA256']})

    for asset in data['assets']:
        o = original(asset); p = REPO / asset['path']; im = Image.open(io.BytesIO(p.read_bytes())); native = o.read().image
        check(p.stat().st_size == asset['bytes'] and sha(p.read_bytes()) == asset['sha256'], 'texture PNG hash ' + asset['name'])
        check(im.mode == native.mode == asset['rgbaMode'] and im.size == native.size == (asset['width'], asset['height']), 'native texture dimensions/mode ' + asset['name'])
        check(im.tobytes() == native.tobytes() and sha(native.tobytes()) == asset['rgbaSHA256'], 'decoded source texture pixels exact ' + asset['name'])
    for key, material in data['materials'].items():
        o = original(material); tree = o.read_typetree(); original(material['shaderProvenance'])
        check(normalize(tree['m_SavedProperties']) == material['rawSavedProperties'], 'native saved material properties exact ' + material['name'])
        check(all(t in data['tex'] for t in material['texenv'].values()), 'all material textures exported ' + material['name'])

    expected_counts = {'dash': 3, 'dashSecond': 3, 'sword': 4, 'vanish': 3, 'rainAura': 4, 'swordSkin': 3, 'vanishSkin': 2}
    for key, prefab in data['prefabs'].items():
        check(len(prefab['renderers']) == expected_counts[key], 'native MeshRenderer count ' + key)
        root = original(prefab['root'])
        for n in prefab['nodes']:
            o = original(n); native = o.read_typetree()
            check(n['transformPathID'] == str(o.path_id), 'transform ID exact ' + key + '/' + n['path'])
            check(n['pathCRC32'] == zlib.crc32(n['path'].encode()) & 0xffffffff, 'path CRC exact ' + key + '/' + n['path'])
            chain = n['transformChain']
            check(chain[0]['relativePath'] == '' and chain[-1]['relativePath'] == n['path'], 'root-relative transform chain ' + key + '/' + n['path'])
            for i, t in enumerate(chain):
                check(t['relativePath'] == '/'.join(x['name'] for x in chain[1:i+1]), 'chain path exact ' + key + '/' + n['path'])
                obj = objects[n['cab'] + ':' + t['transformPathID']]; tt = obj.read_typetree()
                check(t['p'] == list(tt['m_LocalPosition'].values()) and t['r'] == list(tt['m_LocalRotation'].values()) and t['s'] == list(tt['m_LocalScale'].values()), 'native p/r/s exact ' + key + '/' + t['relativePath'])
        for r in prefab['renderers']:
            renderer = original(r['rendererProvenance']); mf = original(r['meshFilterProvenance'])
            check(renderer.type.name == 'MeshRenderer' and mf.type.name == 'MeshFilter', 'ordinary native renderer/filter class ' + key + '/' + r['path'])
            check(r['mesh'] in data['meshes'] and all(m in data['materials'] for m in r['materials']), 'native geometry/material references complete ' + key + '/' + r['path'])
            check(r['activeInHierarchy'] and r['rendererEnabled'], 'actual source renderer enabled ' + key + '/' + r['path'])
            mesh = deref(mf, mf.read_typetree()['m_Mesh'])
            check(sha(mesh.get_raw_data()) == data['meshProvenance'][r['mesh']]['rawObjectSHA256'], 'MeshFilter references exported native mesh ' + key + '/' + r['path'])
        for ar in prefab['animators']:
            original(ar); check(ar['controller'] in data['controllers'], 'native Animator controller present ' + key)
            check(all(c in data['animationClips'] for c in ar['clips']), 'native Animator clips present ' + key)
    for controller in data['controllers'].values():
        o = original(controller); check(normalize(o.read_typetree()) == controller['raw'], 'complete original AnimatorController retained')

    def sample(ch, time):
        if ch['kind'] == 'constant': return ch['value']
        if ch['kind'] == 'dense-linear':
            pos = max(0, min(len(ch['values']) - 1, (time - ch['beginTime']) * ch['sampleRate']))
            lo, hi = math.floor(pos), math.ceil(pos); return ch['values'][lo] * (1 - (pos-lo)) + ch['values'][hi] * (pos-lo)
        keys = ch['keys']; previous = keys[0]
        for row in keys:
            if row['time'] > time: break
            previous = row
        dt = time - previous['time']; a, b, c, d = previous['coeff']
        return ((a * dt + b) * dt + c) * dt + d

    clips, unknown, e_motion = [], [], {}
    for key, clip in data['animationClips'].items():
        o = original(clip); raw = o.read_typetree(); check(normalize(raw) == clip['raw'], 'complete original AnimationClip retained ' + clip['name'])
        body = raw['m_MuscleClip']['m_Clip']['data']; stream = body['m_StreamedClip']; packed = struct.pack('<' + 'I' * len(stream['data']), *stream['data']); offset = 0; expected = []
        while offset < len(packed):
            time, count = struct.unpack_from('<fI', packed, offset); offset += 8; rows = []
            for _ in range(count):
                index, a, b, c, d = struct.unpack_from('<I4f', packed, offset); offset += 20
                rows.append((index, time, [a, b, c, d]))
            expected.append(rows)
        actual = clip['decoded']; frames = actual['streamedFrames']
        check(len(frames) == len(expected) and offset == len(packed), 'all native streamed frame boundaries exact ' + clip['name'])
        for frame, rows in zip(frames, expected):
            check(len(frame['keys']) == len(rows), 'native frame key count ' + clip['name'])
            for row, (index, time, coef) in zip(frame['keys'], rows):
                check(row['index'] == index and row['time'] == time and row['coeff'] == coef and row['value'] == coef[3], 'native streamed time/value/cubic exact ' + clip['name'])
        check(len(actual['bindings']) == len(raw['m_ClipBindingConstant']['genericBindings']), 'generic binding count exact ' + clip['name'])
        check(sum(b['components'] for b in actual['bindings']) == stream['curveCount'] + body['m_DenseClip']['m_CurveCount'] + len(body['m_ConstantClip']['data']), 'every original animation channel bound ' + clip['name'])
        for exported, native in zip(actual['bindings'], raw['m_ClipBindingConstant']['genericBindings']):
            check(all(exported[k] == normalize(v) for k, v in native.items()), 'native generic binding exact ' + clip['name'])
            for ch in exported['channels']:
                if ch['kind'] == 'constant': check(ch['value'] == body['m_ConstantClip']['data'][ch['index'] - stream['curveCount'] - body['m_DenseClip']['m_CurveCount']], 'constant native channel exact ' + clip['name'])
                elif ch['kind'] == 'dense-linear':
                    dense = body['m_DenseClip']; i = ch['index'] - stream['curveCount']; check(ch['values'] == dense['m_SampleArray'][i::dense['m_CurveCount']], 'dense native samples exact ' + clip['name'])
                else:
                    native_rows = [(t, coef) for frame in expected for idx, t, coef in frame if idx == ch['index']]
                    check([(r['time'], r['coeff']) for r in ch['keys']] == native_rows, 'streamed channel assignment exact ' + clip['name'])
                check(all(math.isfinite(sample(ch, t)) for t in [0, .06, .1, .2, .3, .5]), 'finite actual-curve samples ' + clip['name'])
            if not exported.get('property'): unknown.append({'clip': clip['name'], 'path': exported['pathString'], 'typeID': exported['typeID'], 'customType': exported['customType'], 'attribute': exported['attribute']})
        if 'skill_02' in clip['name']:
            check(not clip['unboundNativePathCRC32'] and all(b.get('property') for b in actual['bindings']), 'all E paths and properties decoded ' + clip['name'])
            e_motion[clip['name']] = []
            for b in actual['bindings']:
                if b.get('property') in ['localEulerAnglesRaw', 'material._Amount', 'material._TintColor.a']:
                    vals = [[sample(ch, t) for ch in b['channels']] for t in [0, .06, .1, .2, .3, .5]]
                    e_motion[clip['name']].append({'path': b['pathString'], 'property': b['property'], 'times': [0,.06,.1,.2,.3,.5], 'values': vals})
            check(any(len({tuple(v) for v in row['values']}) > 1 for row in e_motion[clip['name']] if row['property'] == 'localEulerAnglesRaw'), 'E native blade rotation really animates ' + clip['name'])
            check(any(len({tuple(v) for v in row['values']}) > 1 for row in e_motion[clip['name']] if row['property'] == 'material._Amount'), 'E native dissolve really animates ' + clip['name'])
        clips.append({'name': clip['name'], 'bindings': len(actual['bindings']), 'streamedChannels': actual['streamedCurveCount'], 'denseChannels': actual['denseCurveCount'], 'constantChannels': actual['constantCurveCount'], 'unboundNativePathCRC32': clip['unboundNativePathCRC32'], 'stopTime': actual['stopTime']})
    check(all(row['typeID'] == 96 and row['customType'] == 30 for row in unknown), 'only original TrailRenderer custom30 properties remain intentionally unresolved')
    after = {str(p.relative_to(REPO)): sha(p.read_bytes()) for p in guarded}
    check(before == after, 'all guarded product bytes unchanged')
    report = {'passed': True, 'checks': checks, 'sourceJSON': str(source), 'sourceSHA256': sha(source.read_bytes()), 'verifierSHA256': sha(Path(__file__).read_bytes()),
              'sourceUnchanged': before == after, 'guardedProductFiles': before, 'noProductWrites': True, 'prefabs': expected_counts,
              'meshes': mesh_rows, 'textures': len(data['assets']), 'materials': len(data['materials']), 'clips': clips,
              'unresolvedNativeTrailProperties': unknown, 'nativeEMotionSamples': e_motion,
              'limitations': ['CPU source verification only; rendered visual acceptance belongs to the real browser/GPU harness.', 'R shared clips retain original absent-node bindings. They must not be redirected to a different renderer.', 'TrailRenderer customType 30 attributes are retained as source metadata, not invented MeshRenderer animation.']}
    destination = HERE / 'mesh-renderers-verification.json'; destination.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'passed': True, 'checks': checks, 'sourceSHA256': report['sourceSHA256'], 'report': str(destination), 'sourceUnchanged': before == after, 'meshCount':len(mesh_rows), 'textureCount':len(data['assets']), 'clipCount':len(clips)}))


if __name__ == '__main__': main()
