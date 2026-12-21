"""Bake the user's default attack prefab meshes by pathID; no guessed duplicate OBJ names.
Run after tools/fx251/import.py to reproduce native.json from the same user archive.
"""
from collections import Counter
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import json
import sys

here = Path(__file__).resolve().parent
root = here.parents[1]
sys.path.insert(0, str(here.parent))
from ark_spine_export import UnityPy

provenance = json.loads((root/'art-source/fx251/provenance.json').read_bytes())
# key, default prefab, renderer. Secondary meshes use the same attack event.
renderers = {
    'hellagur': [('edge', 'helage_attack_01_start', 'hammer_liang')],
    'crownslayer': [('knife', 'crosly_attack_a_start', 'liang'),
                    ('stab', 'crosly_attack_b_start', 'liang')],
    'chongyue': [('punch', 'chyue_attack_start_a', 'xian_01'),
                 ('ink', 'chyue_attack_start_a', 'xian_hei'),
                 ('wind', 'chyue_attack_start_a', '3')],
    'qiubai': [('sword', 'qiubai_attack_start_01', 'DG_01'),
               ('close', 'qiubai_attack_combat_a_start_01', 'DG_01')]
}

def contours(mesh, lengthwise):
    points, edges = [], Counter()
    for line in mesh.export().splitlines():
        if line.startswith('v '):
            x,y,z = map(float,line.split()[1:4])
            points.append((z,y) if lengthwise else (x,y))
        elif line.startswith('f '):
            ids=[int(t.split('/')[0])-1 for t in line.split()[1:]]
            edges.update(tuple(sorted(pair)) for pair in zip(ids,ids[1:]+ids[:1]))
    outer={edge for edge,n in edges.items() if n==1}
    assert outer
    scale=max(abs(a) for p in points for a in p)
    paths=[]
    while outer:
        edge=min(outer)
        outer.remove(edge)
        first,cur=edge
        path=[first]
        while cur!=first:
            path.append(cur)
            edge=next(e for e in sorted(outer) if cur in e)
            outer.remove(edge)
            cur=edge[1] if edge[0]==cur else edge[0]
        paths.append([[round(v/scale,5) for v in points[i]] for i in path])
    return paths

def bake(file):
    digest=sha256(file.read_bytes()).hexdigest()
    assert digest==provenance['sha256']
    result={'archive':digest,'parts':{},'timing':{}}
    with ZipFile(file) as z:
        for hero,nodes in renderers.items():
            meta=provenance['heroes'][hero]
            raw=(root/meta['details']).read_bytes()
            assert sha256(raw).hexdigest()==meta['detailsSHA256']
            info=json.loads(raw)
            env=UnityPy.load(z.read(meta['bundle']))
            meshes={str(o.path_id):o for o in env.objects if o.type.name=='Mesh'}
            for key,fx,node in nodes:
                part=next(x for x in info['prefabs'][fx] if x['node']==node and x['enabled'])
                oid=part['meshes'][0]
                mat=info['materials'].get(part['materials'][0],{})
                col=mat.get('colors',{})
                tint=col.get('_TintColor',col.get('_MainColor'))
                result['parts'][key]=dict(prefab=fx,node=node,pathID=oid,mesh=info['meshes'][oid],
                    tint=('#'+''.join('%02x'%round(255*tint[c]) for c in 'rgb')) if tint else None,
                    loops=contours(meshes[oid].read(), key in ('punch','ink')))
            flash=next(k for k in info['prefabs'] if 'attack' in k and 'hit' in k and 'combat' not in k and '#' not in k)
            emitters={p['node']:p['emitter'] for p in info['prefabs'][flash] if p.get('enabled') and 'emitter' in p}
            layer={'hellagur':'baoshan','qiubai':'center02','chongyue':'baoshan','crownslayer':'bao'}[hero]
            cue=emitters[layer]
            result['timing'][hero]=dict(prefab=flash,layer=layer,delay=cue['delay'],life=cue['life'])
            if hero=='qiubai':
                result['alpha']=next(p['emitter']['colorOverLife']['max']['alpha'] for p in info['prefabs']['qiubai_attack_start_01'] if p['node']=='DG_01')
    (here/'native.json').write_bytes((json.dumps(result,separators=(',',':'))+'\n').encode())

if __name__=='__main__':
    bake(Path(sys.argv[1]))
