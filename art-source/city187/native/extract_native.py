"""Export only the approved native GA-1 / MT-10 city modules.

No whole-game dump. Mesh subranges and original material coordinates are kept;
only the existing church186 canonical coordinate conversion is applied.
"""
from pathlib import Path
import hashlib
import json
import math
import runpy
import numpy as np

OUT = Path(__file__).resolve().parent
REPO = OUT.parents[2]
BASE = REPO / 'art-source/church186/native'
helpers = runpy.run_path(str(BASE / 'extract_native.py'), run_name='city187_decoder')
UnityPy = helpers['UnityPy']
MeshHandler = helpers['MeshHandler']
ROOT = helpers['ROOT']
TextureFormat = helpers['TextureFormat']
bounds = helpers['bounds']
flat = helpers['flat']
transform_chain = helpers['transform_chain']
SHADER = ROOT / 'shaders/standardbloom.ab'

SPECS = [
    {'group': 'latelan', 'activity': 'act16side', 'level': '01', 'resource': 'map_latelan', 'material': 'MT_Latelan',
     'models': ['S_playground_lowg146', 'S_playground_highG33', 'S_outworld_langan195', 'S_outworld_langan164'],
     'textures': ['TX_latelan_D', 'TX_latelan_N', 'TX_latelan_M', 'TX_latelan_E']},
    {'group': 'unreal', 'activity': 'act42side', 'level': '10', 'resource': 'map_unrealshapes', 'material': 'MT_Unrealshapes',
     'models': ['S_playground_Low_356', 'S_playground_Low_349', 'S_playground_high_73', 'S_outworld_stonebase_5',
                'S_outworld_pillar_18', 'S_outworld_railing1_12', 'S_outworld_parterre4_21',
                'S_outworld_parterre1_6', 'S_outworld_out_265'],
     'textures': ['TX_Unrealshapes_D', 'TX_Unrealshapes_M', 'TX_Unrealshapes_E']},
]
CHURCH_IDS = ['S_Outworld_WallB_18', 'S_Outworld_WallC_1', 'S_Outworld_WallD_17']


def sha(data):
    return hashlib.sha256(data).hexdigest()


def file_record(fp):
    return {'path': fp.as_posix(), 'bytes': fp.stat().st_size, 'sha256': sha(fp.read_bytes())}


def write_json(name, data):
    (OUT / name).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf-8')


def native_model(reader, obj, scene, group, cache):
    components = {type(p.component.read()).__name__: p.component.read() for p in obj.m_Component}
    renderer = components['MeshRenderer']
    mesh = components['MeshFilter'].m_Mesh.read()
    key = (mesh.object_reader.assets_file.name, mesh.object_reader.path_id)
    if key not in cache:
        handler = MeshHandler(mesh)
        handler.process()
        cache[key] = (handler, handler.get_triangles())
    handler, all_triangles = cache[key]
    batch = renderer.m_StaticBatchInfo
    assert batch and batch.subMeshCount, 'Expected static-batch module: ' + obj.m_Name
    triangles = []
    groups = []
    materials = []
    submeshes = []
    for n in range(batch.subMeshCount):
        si = batch.firstSubMesh + n
        assert mesh.m_SubMeshes[si].baseVertex == 0
        subset = all_triangles[si]
        material = renderer.m_Materials[min(n, len(renderer.m_Materials) - 1)].read().m_Name
        if material not in materials:
            materials.append(material)
        groups.append({'start': len(triangles) * 3, 'count': len(subset) * 3, 'materialIndex': materials.index(material)})
        triangles.extend(subset)
        submeshes.append({'index': si, 'firstByte': mesh.m_SubMeshes[si].firstByte,
                          'indexCount': mesh.m_SubMeshes[si].indexCount, 'firstVertex': mesh.m_SubMeshes[si].firstVertex,
                          'vertexCount': mesh.m_SubMeshes[si].vertexCount, 'material': material})
    used = sorted(set(i for tri in triangles for i in tri))
    remap = {old: new for new, old in enumerate(used)}
    raw_positions = np.array([handler.m_Vertices[i] for i in used], dtype=float)
    raw_normals = np.array([handler.m_Normals[i] for i in used], dtype=float)
    uv = np.array([handler.m_UV0[i][:2] for i in used], dtype=float)
    raw_indices = [[remap[a], remap[b], remap[c]] for a, b, c in triangles]
    raw_mesh_data = {'positions': flat(raw_positions), 'normals': flat(raw_normals), 'uv': flat(uv), 'indices': flat(raw_indices)}
    raw_mesh_sha = sha(json.dumps(raw_mesh_data, separators=(',', ':'), allow_nan=False).encode('utf-8'))
    # Exactly the same coordinate convention as church186, with no source TRS reapplied.
    axis = np.array([[-1., 0., 0.], [0., 0., -1.], [0., 1., 0.]])
    positions = raw_positions @ axis.T
    yaw = 0
    if bounds(positions)['size'][2] > bounds(positions)['size'][0]:
        yaw = math.pi / 2
        axis = np.array([[0., 0., 1.], [0., 1., 0.], [-1., 0., 0.]]) @ axis
        positions = raw_positions @ axis.T
    bb = bounds(positions)
    origin = np.array([(bb['min'][0] + bb['max'][0]) / 2, bb['min'][1], (bb['min'][2] + bb['max'][2]) / 2])
    positions -= origin
    normals = raw_normals @ axis.T
    normals /= np.maximum(np.linalg.norm(normals, axis=1), 1e-12)[:, None]
    indices = np.array([[remap[c], remap[b], remap[a]] for a, b, c in triangles], dtype=np.int32)
    chain, matrix = transform_chain(components['Transform'])
    model = {'id': obj.m_Name, 'name': obj.m_Name, 'group': group, 'positions': flat(positions), 'normals': flat(normals),
             'uv': flat(uv), 'indices': flat(indices), 'groups': groups, 'materials': materials, 'bounds': bounds(positions),
             'canonicalYaw': yaw, 'frontAxis': 'Thickness axis Z; source facade orientation retained and requires placement review.',
             'source': {'scene': scene.as_posix(), 'gameObjectPathID': reader.path_id, 'meshName': mesh.m_Name,
                        'meshPathID': mesh.object_reader.path_id, 'serializedFile': mesh.object_reader.assets_file.name,
                        'firstSubMesh': batch.firstSubMesh, 'subMeshCount': batch.subMeshCount, 'submeshes': submeshes,
                        'sourceWorldBounds': bounds(raw_positions), 'staticBatchVerticesAlreadyWorldSpace': True,
                        'transformChain': chain, 'worldMatrixRowMajor': flat(matrix), 'worldToCanonicalLinearRowMajor': flat(axis),
                        'canonicalOriginBeforeRecenter': origin.tolist(), 'rawSelectedMeshSHA256': raw_mesh_sha,
                        'canonicalConversion': 'church186: mirror X, -Z up, optional yaw, recenter only; UV0 unchanged',
                        'lightmapIndex': renderer.m_LightmapIndex,
                        'lightmapScaleOffset': [renderer.m_LightmapTilingOffset.x, renderer.m_LightmapTilingOffset.y,
                                               renderer.m_LightmapTilingOffset.z, renderer.m_LightmapTilingOffset.w]}}
    if handler.m_Tangents:
        tangents = np.array([handler.m_Tangents[i] for i in used], dtype=float)
        tangents[:, :3] = tangents[:, :3] @ axis.T
        tangents[:, 3] *= -1
        model['tangents'] = flat(tangents)
    if handler.m_UV1:
        model['uvLightmap'] = flat([handler.m_UV1[i][:2] for i in used])
    if handler.m_Colors:
        model['vertexColors'] = flat([handler.m_Colors[i] for i in used])
    assert np.isfinite(positions).all() and np.isfinite(normals).all() and np.isfinite(uv).all()
    a, b, c = positions[indices[:, 0]], positions[indices[:, 1]], positions[indices[:, 2]]
    cross = np.cross(b - a, c - a)
    dots = np.sum(cross * (normals[indices[:, 0]] + normals[indices[:, 1]] + normals[indices[:, 2]]), axis=1)
    validation = {'id': model['id'], 'group': group, 'vertices': len(positions), 'triangles': len(indices),
                  'degenerateTriangles': int((np.linalg.norm(cross, axis=1) < 1e-10).sum()),
                  'facesAgainstVertexNormals': int((dots < -1e-7).sum()),
                  'uvMin': uv.min(axis=0).tolist(), 'uvMax': uv.max(axis=0).tolist(),
                  'originalUVUnchanged': np.array_equal(uv, np.array([handler.m_UV0[i][:2] for i in used]))}
    return model, validation


def main():
    models = []
    materials = {}
    validation = []
    bundles = [file_record(SHADER)]
    texture_files = []
    for spec in SPECS:
        name = 'level_' + spec['activity'] + '_' + spec['level']
        scene = ROOT / 'scenes/activities' / spec['activity'] / name / (name + '.ab')
        resource = ROOT / 'arts/maps' / spec['resource'] / 'res.ab'
        bundles += [file_record(scene), file_record(resource)]
        env = UnityPy.load(str(scene), str(resource), str(SHADER))
        objects = {}
        textures = {}
        native_material = None
        for reader in env.objects:
            if reader.type.name == 'GameObject':
                obj = reader.read()
                if obj.m_Name in spec['models']:
                    objects[obj.m_Name] = (reader, obj)
            elif reader.type.name == 'Texture2D':
                tex = reader.read()
                if tex.m_Name in spec['textures']:
                    textures[tex.m_Name] = tex
            elif reader.type.name == 'Material':
                mat = reader.read()
                if mat.m_Name == spec['material']:
                    native_material = mat
        assert set(objects) == set(spec['models']), 'Missing native model: ' + spec['group']
        assert set(textures) == set(spec['textures']), 'Missing native texture: ' + spec['group']
        mat = native_material
        assert mat is not None
        keywords = list(getattr(mat, 'm_ValidKeywords', []))
        props = mat.m_SavedProperties
        tex_props = {}
        for key, value in props.m_TexEnvs:
            try:
                texture = value.m_Texture.read() if value.m_Texture.m_PathID else None
                texture_name = texture.m_Name if texture else None
            except FileNotFoundError:
                texture_name = None
            tex_props[key] = {'texture': texture_name, 'scale': helpers['v2'](value.m_Scale), 'offset': helpers['v2'](value.m_Offset)}
        try:
            shader_name = mat.m_Shader.read().m_ParsedForm.m_Name
        except FileNotFoundError:
            shader_name = None
        materials[spec['group']] = {'name': mat.m_Name, 'pathID': mat.object_reader.path_id, 'shader': shader_name,
                                    'keywords': keywords, 'floats': dict(props.m_Floats),
                                    'colors': {k: [v.r, v.g, v.b, v.a] for k, v in props.m_Colors},
                                    'textures': tex_props, 'normalEnabled': '_NORMALMAP' in keywords,
                                    'normalEncoding': 'BC5-RG-positive-Z' if spec['group'] == 'latelan' else 'disabled-original-keyword',
                                    'metallicChannel': 'R', 'smoothnessChannel': 'A',
                                    'emissionEnabled': '_EMISSION' in keywords,
                                    'dissolveEnabled': False, 'staticAdaptation': True}
        for name, texture in sorted(textures.items()):
            fp = OUT / (name + '.png')
            texture.image.save(fp)
            texture_files.append({'name': name, 'file': fp.name, 'sha256': sha(fp.read_bytes()),
                                  'width': texture.m_Width, 'height': texture.m_Height,
                                  'unityTextureFormat': int(texture.m_TextureFormat),
                                  'unityTextureFormatName': TextureFormat(texture.m_TextureFormat).name,
                                  'group': spec['group'], 'pathID': texture.object_reader.path_id})
        cache = {}
        for name in spec['models']:
            model, checked = native_model(*objects[name], scene, spec['group'], cache)
            assert model['materials'] == [spec['material']]
            assert checked['originalUVUnchanged']
            models.append(model)
            validation.append(checked)
    church_bytes = (BASE / 'church-candidates.json').read_bytes()
    church = json.loads(church_bytes)
    church_validation = json.loads((BASE / 'native-validation.json').read_text(encoding='utf-8'))
    for model_id in CHURCH_IDS:
        model = next(m for m in church['models'] if m['id'] == model_id)
        models.append({**model, 'group': 'church'})
        checked = next(v for v in church_validation['models'] if v['id'] == model_id)
        validation.append({**checked, 'group': 'church', 'originalUVUnchanged': True, 'sourceModelDataUnmodified': True})
    materials['church'] = {'name': 'MT_Church', 'reuse': 'CHURCH186.material()', 'texturesReused': True}
    write_json('city-materials.json', {'materials': materials, 'textures': texture_files})
    write_json('city-candidates.json', {'format': 'native-city-modules187', 'version': 1,
                                      'coordinates': church['coordinates'], 'sourceStaticBatch': church['sourceStaticBatch'],
                                      'materialsFile': 'city-materials.json', 'models': models})
    write_json('native-validation.json', {'passed': all(v['facesAgainstVertexNormals'] == 0 and v['degenerateTriangles'] == 0 for v in validation),
                                          'models': validation})
    write_json('provenance.json', {'sourceBundles': bundles, 'churchReuse': {'file': (BASE / 'church-candidates.json').as_posix(),
                                                                           'sha256': sha(church_bytes), 'modelIDs': CHURCH_IDS,
                                                                           'meshArraysUnmodified': True},
                                   'decoderSource': file_record(BASE / 'extract_native.py'), 'UnityPyVersion': UnityPy.__version__,
                                   'modelCount': len(models), 'textures': texture_files,
                                   'derivedRuntimeTextures': [{'key': 'structuralStone', 'sourceTexture': 'TX_Unrealshapes_D',
                                      'sourceSHA256': next(t['sha256'] for t in texture_files if t['name'] == 'TX_Unrealshapes_D'),
                                      'sourcePixels': [1424, 384, 160, 160], 'sourceSize': [2048, 2048],
                                      'neutralize': .65, 'luminanceWeights': [.2126, .7152, .0722], 'noBrightnessGain': True,
                                      'seamMethod': 'four mirrored quadrants; opposing borders match', 'outputPC': 512, 'outputMobile': 256,
                                      'fileModified': False, 'generatedOnce': True}],
                                   'excluded': ['S_Outworld_wall_4 open shell', 'babyroom toys', 'water', 'sky', 'BG planes', 'furniture'],
                                   'outputs': [file_record(OUT / name) for name in ['city-candidates.json', 'city-materials.json', 'native-validation.json']]})
    print(json.dumps({'models': len(models), 'triangles': sum(len(m['indices']) // 3 for m in models),
                      'textures': len(texture_files), 'validation': validation}, ensure_ascii=False))


if __name__ == '__main__':
    main()
