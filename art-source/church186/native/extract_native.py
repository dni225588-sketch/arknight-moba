"""Extract a bounded set of native church scene modules, without rebuilding shapes.

Run: py -3 -B art-source/church186/native/extract_native.py
Requires the existing local UnityPy 1.25.3 + lz4 + numpy installation.
No broad game scan; only the identified act26side_01 scene and its church material
bundle and StandardBloom shader bundle are read. All outputs stay in this folder.
"""
from pathlib import Path
import hashlib
import json
import math
import re
import numpy as np
import UnityPy
import lz4.block
from UnityPy.enums.BundleFile import CompressionFlags
from UnityPy.enums import TextureFormat
from UnityPy.helpers import CompressionHelper
from UnityPy.helpers.MeshHelper import MeshHandler

ROOT = Path(r'D:\Hypergryph Launcher\games\Arknights Game\Arknights_Data\StreamingAssets\AB\Windows')
OUT = Path(__file__).resolve().parent
SCENE = ROOT / 'scenes/activities/act26side/level_act26side_01/level_act26side_01.ab'
RESOURCE = ROOT / 'arts/maps/map_church/res.ab'
SHADER = ROOT / 'shaders/standardbloom.ab'
DECODER_SOURCE = Path(r'C:\Users\20769\Desktop\项目\Arknight MOBA\工具\map_tex_export.py')

# Same Arknights LZ4 variant already used by the project's map_tex_export.py.
def extra(data, cur):
    result = 0
    while cur < len(data):
        value = data[cur]
        result += value
        cur += 1
        if value != 255:
            break
    return result, cur

def decompress_lz4ak(compressed, size):
    fixed = bytearray(compressed)
    ip = op = 0
    while ip < len(fixed):
        ll, ml = fixed[ip] & 15, (fixed[ip] >> 4) & 15
        fixed[ip] = (ll << 4) | ml
        ip += 1
        if ll == 15:
            length, ip = extra(fixed, ip)
            ll += length
        ip += ll
        op += ll
        if op >= size:
            break
        offset = (fixed[ip] << 8) | fixed[ip + 1]
        fixed[ip], fixed[ip + 1] = offset & 255, offset >> 8
        ip += 2
        if ml == 15:
            length, ip = extra(fixed, ip)
            ml += length
        op += ml + 4
    return lz4.block.decompress(bytes(fixed), size)

CompressionHelper.DECOMPRESSION_MAP[CompressionFlags.LZHAM] = decompress_lz4ak

CANDIDATES = [
    'S_Outworld_WallA_8', 'S_Outworld_WallB_18', 'S_Outworld_WallC_1', 'S_Outworld_WallD_17',
    'S_Outworld_pillartypeA_26', 'S_Outworld_pillartypeB_40', 'S_Outworld_pillartypeC_23',
    'S_Outworld_wall_4', 'S_Outworld_wall_5',
    'S_Outworld_ruin_582', 'S_Outworld_ruin_585', 'S_Outworld_ruin_589',
    'S_Outworld_fenceA_12', 'S_Outworld_fenceB_17', 'S_Outworld_fenceC_9',
    'S_Outworld_doorA_3', 'S_Outworld_doorB_7', 'S_Outworld_doorC_7',
    'S_Outworld_WindowA_6', 'S_Outworld_WindowB_7',
    'S_Outworld_stair_27', 'S_Outworld_stair_31',
    'S_Outworld_flowerbedA_6', 'S_Outworld_flowerbedB_6',
    'S_Outworld_terrain_7', 'S_Outworld_terrain_8',
]

def sha(fp):
    return hashlib.sha256(Path(fp).read_bytes()).hexdigest()

def write_json(name, value):
    fp = OUT / name
    fp.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf-8')
    return fp

def v2(v):
    return [float(v.x), float(v.y)]

def v3(v):
    return [float(v.x), float(v.y), float(v.z)]

def quat(v):
    return [float(v.x), float(v.y), float(v.z), float(v.w)]

def bounds(ps):
    lo, hi = ps.min(axis=0), ps.max(axis=0)
    return {'min': lo.tolist(), 'max': hi.tolist(), 'size': (hi - lo).tolist()}

def flat(a):
    return np.asarray(a).reshape(-1).tolist()

def trs_matrix(row):
    x, y, z, w = row['rotation']
    q = np.array([x, y, z, w]); q /= np.linalg.norm(q); x, y, z, w = q
    rotation = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                         [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                         [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    out = np.eye(4); out[:3, :3] = rotation @ np.diag(row['scale']); out[:3, 3] = row['position']
    return out

def transform_chain(tr):
    result = []
    while tr:
        result.append({'gameObject': tr.m_GameObject.read().m_Name, 'position': v3(tr.m_LocalPosition),
                       'rotation': quat(tr.m_LocalRotation), 'scale': v3(tr.m_LocalScale)})
        tr = tr.m_Father.read() if tr.m_Father.m_PathID else None
    matrix = np.eye(4)
    for row in reversed(result):
        matrix = matrix @ trs_matrix(row)
    return result, matrix

def main():
    env = UnityPy.load(str(SCENE), str(RESOURCE), str(SHADER))
    materials = {}; textures = {}; material_objects = {}; objects = {}; inventory = []
    for reader in env.objects:
        if reader.type.name == 'GameObject':
            obj = reader.read(); objects[obj.m_Name] = (reader, obj)
            if obj.m_Name.startswith(('S_Outworld_', 'S_playground_high')):
                inventory.append({'name': obj.m_Name, 'pathID': reader.path_id})
        elif reader.type.name == 'Material':
            material = reader.read(); material_objects[material.m_Name] = material
    for name, material in material_objects.items():
        prop = material.m_SavedProperties
        maps = {}
        for key, value in prop.m_TexEnvs:
            unresolved = None
            try:
                texture = value.m_Texture.read() if value.m_Texture.m_PathID else None
            except FileNotFoundError as error:
                texture = None; unresolved = str(error)
            if texture:
                textures[texture.m_Name] = texture
            maps[key] = {'texture': texture.m_Name if texture else None, 'scale': v2(value.m_Scale), 'offset': v2(value.m_Offset),
                         'sourceFileID':value.m_Texture.m_FileID,'sourcePathID':value.m_Texture.m_PathID,'unresolvedExternal':unresolved}
        try:
            shader = material.m_Shader.read(); shader_name = shader.m_ParsedForm.m_Name
        except Exception:
            shader_name = None
        materials[name] = {'name': name, 'pathID': material.object_reader.path_id,
            'shader': shader_name, 'shaderFileID': material.m_Shader.m_FileID, 'shaderPathID': material.m_Shader.m_PathID,
            'keywords': list(getattr(material, 'm_ValidKeywords', []) or []),
            'floats': dict(prop.m_Floats),
            'colors': {k: [v.r, v.g, v.b, v.a] for k, v in prop.m_Colors}, 'textures': maps}
    texture_records = []
    for name, texture in sorted(textures.items()):
        image = texture.image; fp = OUT / (name + '.png'); image.save(fp)
        texture_records.append({'name': name, 'file': fp.name, 'sha256': sha(fp), 'width': image.width,
            'height': image.height, 'mode': image.mode, 'unityTextureFormat': int(texture.m_TextureFormat),
            'unityTextureFormatName': TextureFormat(texture.m_TextureFormat).name,
            'pathID': texture.object_reader.path_id,
            'note': 'BC5 stores tangent normal XY in R/G; reconstruct positive Z before ordinary RGB normal-map use.' if int(texture.m_TextureFormat)==27 else None})
    cache = {}; models = []; missing = []; validation = []
    for name in CANDIDATES:
        if name not in objects:
            missing.append(name); continue
        reader, obj = objects[name]
        components = {type(p.component.read()).__name__: p.component.read() for p in obj.m_Component}
        if 'MeshFilter' not in components or 'MeshRenderer' not in components:
            missing.append(name + ': no mesh renderer'); continue
        renderer, mesh = components['MeshRenderer'], components['MeshFilter'].m_Mesh.read()
        mesh_key = (mesh.object_reader.assets_file.name, mesh.object_reader.path_id)
        if mesh_key not in cache:
            handler = MeshHandler(mesh); handler.process(); cache[mesh_key] = (handler, handler.get_triangles())
        handler, all_triangles = cache[mesh_key]
        batch = renderer.m_StaticBatchInfo
        if not batch or not batch.subMeshCount:
            raise ValueError('Expected native static-batch module: ' + name)
        groups = []; triangles = []; material_names = []; source_submeshes = []
        for n in range(batch.subMeshCount):
            si = batch.firstSubMesh + n
            # Unity 2022 static batches in this scene have baseVertex == 0.
            assert mesh.m_SubMeshes[si].baseVertex == 0
            sub_triangles = all_triangles[si]
            ptr = renderer.m_Materials[min(n, len(renderer.m_Materials)-1)]
            material_name = ptr.read().m_Name
            if material_name not in material_names:
                material_names.append(material_name)
            groups.append({'start': len(triangles)*3, 'count': len(sub_triangles)*3, 'materialIndex': material_names.index(material_name)})
            triangles.extend(sub_triangles)
            source_submeshes.append({'index': si, 'firstByte': mesh.m_SubMeshes[si].firstByte,
                'indexCount': mesh.m_SubMeshes[si].indexCount, 'firstVertex': mesh.m_SubMeshes[si].firstVertex,
                'vertexCount': mesh.m_SubMeshes[si].vertexCount, 'material': material_name})
        used = sorted(set(index for tri in triangles for index in tri)); remap = {old: new for new, old in enumerate(used)}
        raw_positions = np.array([handler.m_Vertices[i] for i in used], dtype=float)
        raw_normals = np.array([handler.m_Normals[i] for i in used], dtype=float)
        # Static batch vertices already include the source transform chain.
        # Native battle uses XY as ground and -Z as up. Mirror X for right-handed
        # output, rotate up into Y, then reverse winding to retain outward faces.
        axis = np.array([[-1.,0.,0.],[0.,0.,-1.],[0.,1.,0.]])
        positions = raw_positions @ axis.T; normals = raw_normals @ axis.T
        initial = bounds(positions); yaw = 0
        if initial['size'][2] > initial['size'][0]:
            yaw = math.pi/2
            rotate = np.array([[0.,0.,1.],[0.,1.,0.],[-1.,0.,0.]])
            axis = rotate @ axis; positions = raw_positions @ axis.T; normals = raw_normals @ axis.T
        bb = bounds(positions); origin = np.array([(bb['min'][0]+bb['max'][0])/2, bb['min'][1], (bb['min'][2]+bb['max'][2])/2])
        positions -= origin
        normal_lengths = np.linalg.norm(normals, axis=1); normals /= np.maximum(normal_lengths, 1e-12)[:,None]
        uv = np.array([handler.m_UV0[i][:2] for i in used], dtype=float)
        indices = np.array([[remap[c], remap[b], remap[a]] for a,b,c in triangles], dtype=np.int32)
        chain, matrix = transform_chain(components['Transform'])
        model = {'id': name, 'name': name, 'positions': flat(positions), 'normals': flat(normals), 'uv': flat(uv),
            'indices': flat(indices), 'groups': groups, 'materials': material_names, 'bounds': bounds(positions),
            'canonicalYaw': yaw, 'frontAxis': 'Thickness axis is Z; front/back art needs visual inspection.',
            'source': {'scene': SCENE.as_posix(), 'gameObjectPathID': reader.path_id, 'meshName': mesh.m_Name,
                'meshPathID': mesh.object_reader.path_id, 'serializedFile': mesh.object_reader.assets_file.name,
                'firstSubMesh': batch.firstSubMesh, 'subMeshCount': batch.subMeshCount,
                'submeshes': source_submeshes, 'sourceWorldBounds': bounds(raw_positions),
                'sourceRendererBounds': 'computed from selected static-batch submesh vertices (renderer has no serialized AABB)',
                'staticBatchVerticesAlreadyWorldSpace': True,
                'transformChain': chain, 'worldMatrixRowMajor': flat(matrix),
                'worldToCanonicalLinearRowMajor': flat(axis), 'canonicalOriginBeforeRecenter': origin.tolist(),
                'lightmapIndex': renderer.m_LightmapIndex,
                'lightmapScaleOffset': [renderer.m_LightmapTilingOffset.x,renderer.m_LightmapTilingOffset.y,renderer.m_LightmapTilingOffset.z,renderer.m_LightmapTilingOffset.w]}}
        if handler.m_Tangents:
            tangents = np.array([handler.m_Tangents[i] for i in used], dtype=float)
            tangents[:,:3] = tangents[:,:3] @ axis.T; tangents[:,3] *= -1
            model['tangents'] = flat(tangents)
        if handler.m_UV1:
            model['uvLightmap'] = flat([handler.m_UV1[i][:2] for i in used])
        if handler.m_Colors:
            model['vertexColors'] = flat([handler.m_Colors[i] for i in used])
        assert len(positions)==len(normals)==len(uv)
        assert np.isfinite(positions).all() and np.isfinite(normals).all() and np.isfinite(uv).all()
        a,b,c = positions[indices[:,0]],positions[indices[:,1]],positions[indices[:,2]]
        cross = np.cross(b-a,c-a); dots = np.sum(cross*(normals[indices[:,0]]+normals[indices[:,1]]+normals[indices[:,2]]),axis=1)
        validation.append({'id':name,'vertices':len(positions),'triangles':len(indices),'degenerateTriangles':int((np.linalg.norm(cross,axis=1)<1e-10).sum()),
            'facesAgainstVertexNormals':int((dots < -1e-7).sum()),'uvMin':uv.min(axis=0).tolist(),'uvMax':uv.max(axis=0).tolist()})
        lines = ['# Native church module; original UVs, right-handed Y-up canonical pose.','mtllib church-materials.mtl','o '+name]
        lines += ['v '+' '.join(format(v,'.9g') for v in row) for row in positions]
        lines += ['vt '+' '.join(format(v,'.9g') for v in row) for row in uv]
        lines += ['vn '+' '.join(format(v,'.9g') for v in row) for row in normals]
        for group in groups:
            lines.append('usemtl '+material_names[group['materialIndex']])
            for face in indices[group['start']//3:(group['start']+group['count'])//3]:
                lines.append('f '+' '.join(f'{i+1}/{i+1}/{i+1}' for i in face))
        (OUT/(name+'.obj')).write_text('\n'.join(lines)+'\n',encoding='utf-8')
        models.append(model)
    if missing:
        raise ValueError('Candidate extraction incomplete: '+str(missing))
    mtl=[]
    for name in sorted(set(m for model in models for m in model['materials'])):
        material=materials[name];main=material['textures'].get('_MainTex',{}).get('texture')
        mtl += ['newmtl '+name,'Kd 1 1 1','Ks 0.04 0.04 0.04','Ns 8']
        if main:mtl.append('map_Kd '+main+'.png')
        mtl.append('# Normal/mask remain native; see church-materials.json for BC5 XY and metallic-alpha decoding.\n')
    (OUT/'church-materials.mtl').write_text('\n'.join(mtl)+'\n',encoding='utf-8')
    material_data={'materials':materials,'textures':texture_records,'verifiedDecoding':{
        'MT_Church':{'shader':'Torappu/Scene/StandardBloom','albedo':'TX_church_A','normal':'TX_church_N',
            'normalEncoding':'Unity BC5 signed tangent normal XY in RG, reconstruct positive Z; native PNG B is zero',
            'normalFormula':'xy=RG*2-1; z=sqrt(max(0,1-dot(xy,xy))); _BumpScale=1',
            'mask':'TX_church_M','maskInterpretation':'_MetallicGlossMap; red metallic; alpha smoothness (_SmoothnessTextureChannel=0, _GlossMapScale=1); no AO map assigned',
            'alphaTest':.5,'colorMultiplier':[.941176474,.941176474,.941176474,1]}}}
    write_json('church-materials.json',material_data)
    model_file=write_json('church-candidates.json',{'format':'native-church-modules186','version':1,
        'coordinates':'right-handed Y-up, bbox center X/Z=0, baseY=0, longer horizontal axis X; original UV0 unchanged',
        'sourceStaticBatch':'Only the renderer firstSubMesh..subMeshCount subset is extracted; object transform must NOT be applied again.',
        'materialsFile':'church-materials.json','models':models})
    write_json('scene-object-index.json',{'scene':SCENE.as_posix(),'objects':inventory})
    validation_file=write_json('native-validation.json',{'passed':all(v['facesAgainstVertexNormals']==0 for v in validation),'models':validation})
    manifest={'sourceBundles':[{'path':p.as_posix(),'bytes':p.stat().st_size,'sha256':sha(p)} for p in [SCENE,RESOURCE,SHADER]],
        'decoderProvenance':{'path':DECODER_SOURCE.as_posix(),'sha256':sha(DECODER_SOURCE)},'UnityPyVersion':UnityPy.__version__,
        'identifiedBy':'Scene external CAB-b2c7e2ef2b04e2d0dcccb3b5320dc28e matches church res.ab; material PPtr matches MT_Church pathID3018575473924119236.',
        'scannedScope':'Read one *_01 scene per activities directory (43 total) to match the known church/temple resource CAB dependency. No whole-game dump.',
        'modelCount':len(models),'modelJSON':{'file':model_file.name,'sha256':sha(model_file)},'validation':{'file':validation_file.name,'sha256':sha(validation_file)},
        'textureFiles':texture_records,'outputs':[{'file':p.name,'bytes':p.stat().st_size,'sha256':sha(p)} for p in sorted(OUT.iterdir()) if p.is_file() and p.name!='provenance.json']}
    write_json('provenance.json',manifest)
    print(json.dumps({'models':len(models),'vertices':sum(len(m['positions'])//3 for m in models),'triangles':sum(len(m['indices'])//3 for m in models),
                      'output':model_file.as_posix(),'sha256':sha(model_file),'validationPassed':all(v['facesAgainstVertexNormals']==0 for v in validation)},ensure_ascii=False))

if __name__=='__main__':
    main()
