"""Export the Texas2 base and authorized skin particle layers for the existing NATIVE10 renderer.

Requires Python UnityPy/lz4/numpy/Pillow and Node.js. Example:
  py -3 -B art-source/texas193/export_native_assets.py --ab-root <AB/Windows>
Writes only inside --out (default: this source directory), never game/assets.
The copied legacy extractor is retained byte-for-byte with its provenance hash.
"""
from pathlib import Path
from types import SimpleNamespace
from collections import Counter
import argparse, collections, hashlib, json, runpy, sys, subprocess

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
sys.path.insert(0, str(REPO / 'tools'))
import ark_spine_export as ark
from UnityPy.classes import PPtr
from UnityPy.helpers.MeshHelper import MeshHandler

EFFECT = 'battle/prefabs/effects/texas2.ab'
DEPENDENCIES = [
    '[uc]shaders.ab', 'refs/fx/material.ab', 'refs/fx/sharedbattle.ab',
    *['refs/fx/texture/' + n + '.ab' for n in ['blood', 'color', 'fire', 'flipbook', 'flow', 'lighting', 'mask', 'object']],
    *['refs/fx/texture/overseas/' + n + '.ab' for n in ['char_003_kalts_sale#14', 'char_010_chen_sale#10', 'char_103_angel_sale#8', 'char_1037_amiya3_sale#13', 'live2d/dyn_char_1037_amiya3_sale#13']],
    *['refs/fx/texture/' + n + '.ab' for n in ['pattern', 'ray', 'smoke', 'star', 'trail', 'ui', 'vein', 'water']],
    'anon/dfba18b16546da2b44cbbe0fa4019066.bin', 'anon/88b3c3ecaaefa6003de730686dd5ac53.bin'
]
LEGACY_SHA = 'f9ef84b46d539d3d570d7213476623478b4c548f5d2581b5da786c9f5a5ddc75'
PREFIX = 'texas193:'


def sha(b):
    return hashlib.sha256(b).hexdigest()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--ab-root', required=True, type=Path)
    ap.add_argument('--out', type=Path, default=HERE)
    args = ap.parse_args()
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    root = args.ab_root.resolve()
    paths = [root / r for r in [*DEPENDENCIES, EFFECT]] + [root.parents[2] / 'Resources' / 'unity default resources']
    missing = [str(p) for p in paths if not p.is_file()]
    if missing:
        raise RuntimeError('Missing original bundles: ' + ', '.join(missing))
    legacy = HERE / 'legacy_fx_export6.py'
    if sha(legacy.read_bytes()) != LEGACY_SHA:
        raise RuntimeError('Legacy extractor bytes differ from the recorded source')

    load = ark.UnityPy.load
    native = load(*(str(p) for p in paths))
    target = load(str(root / EFFECT))
    containers = {name: pointer for name, pointer in native.container.items()
                  if name.startswith('dyn/battle/prefabs/effects/texas2_')}
    if len(containers) != 74:
        raise RuntimeError('Expected the verified 74 original base/skin Texas2 FX prefabs')
    trees = {}

    def key(obj):
        return obj.assets_file.name + ':' + str(obj.path_id)

    def tree(obj):
        k = key(obj)
        if k not in trees:
            trees[k] = obj.read_typetree()
        return trees[k]

    def ref(obj, pointer):
        return PPtr(m_FileID=pointer['m_FileID'], m_PathID=pointer['m_PathID'], assetsfile=obj.assets_file).deref()

    selected = {}
    roots = []
    for name, pointer in sorted(containers.items()):
        stack = [pointer.deref()]
        seen = {}
        while stack:
            obj = stack.pop()
            if key(obj) in seen:
                continue
            seen[key(obj)] = obj
            d = tree(obj)
            if obj.type.name == 'GameObject':
                stack.extend(ref(obj, c['component']) for c in d.get('m_Component', []))
            elif obj.type.name == 'Transform':
                stack.extend([ref(obj, d['m_GameObject'])] + [ref(obj, p) for p in d.get('m_Children', [])])
            elif obj.type.name == 'Animator' and d.get('m_Controller', {}).get('m_PathID'):
                stack.append(ref(obj, d['m_Controller']))
            elif obj.type.name == 'AnimatorController':
                stack.extend(ref(obj, p) for p in d.get('m_AnimationClips', []) if p.get('m_PathID'))
        selected.update(seen)
        roots.append({'name': tree(pointer.deref()).get('m_Name', Path(name).stem), 'container': name, 'pathID': str(pointer.path_id),
                      'nativeObjectKeys': list(seen), 'particleLayers': sum(o.type.name == 'ParticleSystem' for o in seen.values())})

    # External textures/materials/meshes/shaders remain available for dereference,
    # but only Texas2 base and user-authorized skin hierarchies enter the export.
    supported_dependencies = {'Texture2D', 'Material', 'Mesh', 'Shader'}
    pool = [o for o in native.objects if key(o) in selected or o.type.name in supported_dependencies]
    priorities = {'Shader': 0, 'Texture2D': 1, 'Material': 2, 'Mesh': 3}
    pool.sort(key=lambda o: priorities.get(o.type.name, 4))
    texture_aliases = []
    for typ in supported_dependencies:
        grouped = collections.defaultdict(list)
        for obj in pool:
            if obj.type.name == typ:
                grouped[obj.path_id].append(obj)
        for pid, duplicates in grouped.items():
            if len(duplicates) < 2:
                continue
            if typ != 'Texture2D':
                raise RuntimeError('Legacy PathID-only lookup would be ambiguous for ' + typ)
            images = [obj.read().image for obj in duplicates]
            signatures = [(im.mode, im.size, sha(im.tobytes())) for im in images]
            if len(set(signatures)) != 1:
                raise RuntimeError('Texture PathID collision has different pixels: ' + str(pid))
            texture_aliases.append({'pathID': str(pid), 'rgbaSHA256': signatures[0][2],
                                    'sources': [{'cab': obj.assets_file.name, 'rawObjectSHA256': sha(obj.get_raw_data())} for obj in duplicates]})
    proxy = SimpleNamespace(objects=pool)
    ark.UnityPy.load = lambda *a, **kw: proxy
    saved_argv = sys.argv
    raw_path, texdir = out / 'native-fx6.json', out / 'textures-original'
    sys.argv = [str(legacy), str(root / EFFECT), str(raw_path), str(texdir)]
    try:
        extracted = runpy.run_path(str(legacy), run_name='__main__')
    finally:
        ark.UnityPy.load = load
        sys.argv = saved_argv

    data = json.loads(raw_path.read_text(encoding='utf-8'))
    if not data['systems']:
        raise RuntimeError('No Texas2 particle layers exported')
    # Keep 64-bit native identity as decimal strings. Never pass these as JS Number.
    for effect in data['effects']:
        effect['gameObject'] = str(effect['gameObject'])
    raw_path.write_text(json.dumps(data, ensure_ascii=True, separators=(',', ':')), encoding='utf-8')
    texture_objects = extracted['tex_by_id']
    textures = {}
    texture_settings = {}
    texture_sources = []
    (out / 'textures').mkdir(exist_ok=True)
    for pid, name in data['textures'].items():
        obj = texture_objects[int(pid)]
        image = obj.read().image
        # Encode the original decoded RGBA image unchanged; no recolour or alpha invention.
        import io
        buffer = io.BytesIO()
        image.save(buffer, format='PNG')
        png = buffer.getvalue()
        digest = sha(png)
        destination = out / 'textures' / (digest + '.png')
        destination.write_bytes(png)
        textures[PREFIX + name] = 'assets/' + digest + '.png'
        native_settings = tree(obj).get('m_TextureSettings', {})
        texture_settings[PREFIX + name] = {'wrapU': native_settings.get('m_WrapU', 0),
                                           'wrapV': native_settings.get('m_WrapV', 0),
                                           'filter': native_settings.get('m_FilterMode', 1)}
        texture_sources.append({'name': name, 'key': PREFIX + name, 'pathID': str(pid), 'cab': obj.assets_file.name,
                                'bytes': len(png), 'sha256': digest, 'width': image.width, 'height': image.height,
                                'rgbaMode': image.mode, 'file': 'textures/' + digest + '.png', 'rawObjectSHA256': sha(obj.get_raw_data())})

    go_tr, transforms = extracted['go_tr'], extracted['trans']
    objects_by_pid = {o.path_id: o for o in pool}
    material_records = {}
    decoded_meshes = {}
    mesh_records = {}
    for row, ps in zip(data['systems'], extracted['ps_objs']):
        pd = tree(ps)
        original_ps = ps.read()
        initial = original_ps.InitialModule
        row['nativeSize3D'] = {'enabled': bool(initial.size3D),
                               'x': extracted['mmfull'](initial.startSize),
                               'y': extracted['mmfull'](initial.startSizeY),
                               'z': extracted['mmfull'](initial.startSizeZ)}
        row['nativeRotation3D'] = {'enabled': bool(initial.rotation3D),
                                   'x': extracted['mmfull'](initial.startRotationX),
                                   'y': extracted['mmfull'](initial.startRotationY),
                                   'z': extracted['mmfull'](initial.startRotation)}
        size_module = original_ps.SizeModule
        row['nativeSizeOverLife'] = {'enabled': bool(size_module.enabled),
                                     'separateAxes': bool(size_module.separateAxes),
                                     'x': extracted['mmfull'](size_module.curve),
                                     'y': extracted['mmfull'](size_module.y),
                                     'z': extracted['mmfull'](size_module.z)}
        custom = original_ps.CustomDataModule
        row['customData'] = {'enabled': bool(custom.enabled), 'streams': [
            {'mode': getattr(custom, 'mode' + str(i)),
             'components': getattr(custom, 'vectorComponentCount' + str(i)),
             'curves': [extracted['mmfull'](getattr(custom, 'vector%d_%d' % (i, j))) for j in range(4)]}
            for i in range(2)]}
        goid = pd['m_GameObject']['m_PathID']
        chain, active, ancestry = [], True, []
        tid = go_tr[goid]
        while tid:
            t = transforms[tid]
            go = t.m_GameObject.deref()
            gd = tree(go)
            active = active and bool(gd.get('m_IsActive', True))
            ancestry.append({'name': gd['m_Name'], 'pathID': str(go.path_id), 'activeSelf': gd.get('m_IsActive', True)})
            chain.append({'p': [t.m_LocalPosition.x, t.m_LocalPosition.y, t.m_LocalPosition.z],
                          'r': [t.m_LocalRotation.x, t.m_LocalRotation.y, t.m_LocalRotation.z, t.m_LocalRotation.w],
                          's': [t.m_LocalScale.x, t.m_LocalScale.y, t.m_LocalScale.z]})
            tid = t.m_Father.m_PathID
        row['transformChain'] = list(reversed(chain))
        renderer = extracted['rend_by_go'].get(goid)
        row['native'] = {'particlePathID': str(ps.path_id), 'gameObjectPathID': str(goid), 'cab': ps.assets_file.name,
                         'particleComponentEnabled': pd.get('m_Enabled'), 'activeSelf': tree(objects_by_pid[goid]).get('m_IsActive', True),
                         'activeInHierarchy': active, 'rendererEnabled': bool(renderer.m_Enabled) if renderer else False,
                         'ancestry': list(reversed(ancestry)), 'rawObjectSHA256': sha(ps.get_raw_data())}
        if renderer:
            # Unity's channels have fixed semantics (UV0 is channel 4 in this
            # client), not "the first non-position channel". The legacy reader
            # mistook normals for UVs and ignored independent vertex streams.
            # Use UnityPy's version-aware decoder, preserve original mesh color,
            # and key by raw identity so distinct meshes named Plane001 never
            # overwrite each other. There is deliberately no zero-UV fallback.
            row['native']['vertexStreams'] = tree(renderer.object_reader).get('m_VertexStreams')
            mesh_pointer = getattr(renderer, 'm_Mesh', None)
            if mesh_pointer and mesh_pointer.m_PathID:
                mesh_obj = mesh_pointer.deref()
                mesh = mesh_obj.read()
                digest = sha(mesh_obj.get_raw_data())
                mesh_key = mesh.m_Name + '@' + digest[:12]
                if mesh_key not in decoded_meshes:
                    handler = MeshHandler(mesh)
                    handler.process()
                    vertices, uvs = handler.m_Vertices, handler.m_UV0
                    if not vertices or not uvs or len(vertices) != len(uvs):
                        raise RuntimeError('Native mesh has missing/inconsistent UV0: ' + mesh_key)
                    spans = [max(v[i] for v in uvs) - min(v[i] for v in uvs) for i in range(2)]
                    if any(v < .00001 or v > 16 for v in spans):
                        raise RuntimeError('Native mesh has degenerate/out-of-budget UV0: ' + mesh_key)
                    decoded = {'v': vertices, 'uv': uvs,
                               'tri': [i for triangle in handler.get_triangles()[0] for i in triangle]}
                    if handler.m_Colors:
                        # UnityPy returns this client's UNorm8 COLOR channel as
                        # raw byte values. Preserve its actual normalized alpha,
                        # which fades the mesh edges independently of texture.
                        colors = handler.m_Colors
                        if max(max(c) for c in colors) > 1:
                            color_channel = tree(mesh_obj)['m_VertexData']['m_Channels'][3]
                            if color_channel['format'] != 2:
                                raise RuntimeError('Unexpected non-normalized color format: ' + mesh_key)
                            colors = [[v / 255.0 for v in c] for c in colors]
                        decoded['color'] = colors
                    if handler.m_UV1:
                        decoded['uv1'] = handler.m_UV1
                    if handler.m_Normals:
                        decoded['normal'] = handler.m_Normals
                    decoded_meshes[mesh_key] = decoded
                    mesh_records[PREFIX + mesh_key] = {'name': mesh.m_Name, 'pathID': str(mesh_obj.path_id),
                        'cab': mesh_obj.assets_file.name, 'rawObjectSHA256': digest,
                        'decoder': 'UnityPy.helpers.MeshHelper.MeshHandler, semantic UV0, native stream offsets/formats',
                        'uvSpan': spans, 'vertexCount': len(vertices), 'vertexColors': bool(handler.m_Colors),
                        'channels': tree(mesh_obj)['m_VertexData']['m_Channels']}
                row['mesh'] = mesh_key
                row['native']['meshRawObjectSHA256'] = digest
            for mp in renderer.m_Materials:
                if not mp.m_PathID:
                    continue
                mat = mp.deref()
                md = tree(mat)
                shader = mat.read().m_Shader.deref()
                shader_form = tree(shader).get('m_ParsedForm', {})
                native_state = shader_form.get('m_SubShaders', [{}])[0].get('m_Passes', [{}])[0].get('m_State', {})
                saved_floats = dict(md.get('m_SavedProperties', {}).get('m_Floats', []))

                def state_value(v):
                    if v.get('name') in saved_floats:
                        return saved_floats[v['name']]
                    return v.get('val')

                rt = native_state.get('rtBlend0', {})
                blend = {'srcBlend': state_value(rt.get('srcBlend', {})), 'dstBlend': state_value(rt.get('destBlend', {})),
                         'zWrite': state_value(native_state.get('zWrite', {})), 'zTest': state_value(native_state.get('zTest', {})),
                         'cull': state_value(native_state.get('culling', {})), 'resolvedFromNativeShader': True}
                material_records[key(mat)] = {'name': md['m_Name'], 'pathID': str(mat.path_id), 'cab': mat.assets_file.name,
                                             'rawObjectSHA256': sha(mat.get_raw_data()), 'savedProperties': md.get('m_SavedProperties'),
                                             'shaderKeywords': md.get('m_ShaderKeywords'), 'customRenderQueue': md.get('m_CustomRenderQueue'),
                                             'shaderName': shader_form.get('m_Name'), 'nativeRenderState': native_state, 'resolvedState': blend}
                if row.get('mat') == md['m_Name']:
                    row['native']['savedBlendProperties'] = {k: saved_floats.get(k) for k in ['_SrcBlend', '_DstBlend', '_ZWrite', '_ZTest']}
                    row['shader'] = shader_form.get('m_Name')
                    row['shaderState'] = blend
                    # NATIVE10 tests _DstBlend directly. Resolve actual shader constants
                    # rather than taking stale unused floats from saved properties.
                    row['mflt'] = {**(row.get('mflt') or {}), '_SrcBlend': blend['srcBlend'], '_DstBlend': blend['dstBlend']}
        for fld in ['tex']:
            if row.get(fld):
                row[fld] = PREFIX + row[fld]
        for fld in ['texenv']:
            if row.get(fld):
                row[fld] = {k: PREFIX + v for k, v in row[fld].items()}
        if row.get('mesh'):
            row['mesh'] = PREFIX + row['mesh']
        if isinstance(row.get('trailMat'), int):
            row['trailMat'] = str(row['trailMat'])

    for root_row in roots:
        rows = [r for r in data['systems'] if r.get('effect') == root_row['name']]
        root_row['systemIndices'] = [i for i, r in enumerate(data['systems']) if r.get('effect') == root_row['name']]
        root_row['activeLayers'] = sum(r['native']['activeInHierarchy'] and r['native']['rendererEnabled'] for r in rows)
        root_row['representativeNames'] = [{'name': r['name'], 'path': r['path'], 'delay': r.get('delay', 0)} for r in rows if r.get('tex')][:8]
        root_row['delayGroups'] = dict(sorted(Counter(str(r.get('delay', 0)) for r in rows).items()))
        root_row['config'] = next(e.get('cfg', {}) for e in data['effects'] if e['name'] == root_row['name'])
    clips = []
    for obj in pool:
        if obj.type.name != 'AnimationClip':
            continue
        d = tree(obj)
        # Retain activation/property tracks as well as streamed/dense bindings.
        clips.append({'name': d.get('m_Name'), 'pathID': str(obj.path_id), 'rawObjectSHA256': sha(obj.get_raw_data()), 'data': d})
    animations = json.loads(subprocess.check_output(['node', str(HERE / 'inspect_spine.cjs'), '--repo=' + str(REPO)], text=True, encoding='utf-8'))
    sources = [{'file': __import__('os').path.relpath(p, root).replace('\\', '/'), 'bytes': p.stat().st_size, 'sha256': sha(p.read_bytes())} for p in paths]
    result = {'schemaVersion': 1, 'hero': 'texas2', 'nativeKey': 'char_1028_texas2', 'baseSkinOnly': False,
              'sourceRoot': str(root), 'sources': sources, 'legacyExtractorSHA256': LEGACY_SHA,
              'pathIDPolicy': 'Native 64-bit identifiers are decimal strings; material texture pointer records retain raw source values only for provenance.',
              'model': animations, 'prefabs': roots, 'systems': data['systems'], 'tex': textures,
              'textureSources': texture_sources, 'textureAliasesWithIdenticalPixels': texture_aliases, 'meshes': {PREFIX + n: m for n, m in decoded_meshes.items()},
              'effects': data['effects'], 'materials': material_records, 'animationClips': clips,
              'limitations': ['Use native.activeInHierarchy and rendererEnabled before selecting a layer. Do not flatten full base/skin bundles into one playback.',
                             'Particle rows retain native delay, modules, transform chain, UVs and material channel values. Runtime budgets and phase selection are owned by the caller.',
                             'Spine animation/event data is unchanged. No runtime or game asset manifest was modified.']}
    def safe(v):
        if isinstance(v, dict):
            return {k: str(n) if k == 'm_PathID' else safe(n) for k, n in v.items()}
        if isinstance(v, list):
            return [safe(n) for n in v]
        if isinstance(v, bytes):
            return {'binaryHex': v.hex()}
        return v

    compatibility = {'schemaVersion': 1, 'hero': 'texas2', 'effects': {r['name']: [row for row in data['systems'] if row.get('effect') == r['name']] for r in roots},
                     'tex': textures, 'textureSettings': texture_settings, 'meshes': result['meshes'], 'alphaFromRGB': [], 'sources': sources,
                     'provenance': {'baseSkinOnly': False, 'legacyExtractorSHA256': LEGACY_SHA, 'materials': material_records,
                                    'animationClips': clips, 'drivers': data['drivers'], 'effects': data['effects'],
                                    'textureAliasesWithIdenticalPixels': texture_aliases, 'meshes': mesh_records, 'limitations': result['limitations']}}
    native_data = out / 'native-data.json'
    native_data.write_text(json.dumps(safe(compatibility), ensure_ascii=True, separators=(',', ':')), encoding='utf-8')
    files = [{**row, 'path': str((out / row['file']).relative_to(REPO)).replace('\\', '/'),
              'file': row['sha256'] + '.png', 'url': 'assets/' + row['sha256'] + '.png'} for row in texture_sources]
    manifest = {'schemaVersion': 1, 'hero': 'texas2', 'nativeKey': 'char_1028_texas2', 'baseSkinOnly': False,
                'sources': sources, 'sourceRoot': str(root), 'model': animations, 'files': files,
                'prefabs': [{k: v for k, v in r.items() if k != 'nativeObjectKeys'} for r in roots],
                'nativeData': {'path': str(native_data.relative_to(REPO)).replace('\\', '/'), 'bytes': native_data.stat().st_size, 'sha256': sha(native_data.read_bytes())},
                'totals': {'prefabs': len(roots), 'particleLayers': len(data['systems']), 'textures': len(files), 'meshes': len(decoded_meshes), 'animationClips': len(clips)},
                'limitations': result['limitations']}
    destination = out / 'native-assets.json'
    destination.write_text(json.dumps(safe(manifest), ensure_ascii=True, separators=(',', ':')), encoding='utf-8')
    print(json.dumps({'file': str(destination), 'bytes': destination.stat().st_size, 'nativeDataBytes': native_data.stat().st_size, 'prefabs': len(roots), 'layers': len(data['systems']),
                      'textures': len(texture_sources), 'meshes': len(decoded_meshes), 'clips': len(clips),
                      'activeLayers': sum(r['native']['activeInHierarchy'] and r['native']['rendererEnabled'] for r in data['systems'])}))


if __name__ == '__main__':
    main()
