"""Extract paths and animation envelopes for the MOBA overlay from the supplied four VFX bundles."""
from collections import Counter
import hashlib, json, struct, sys
from pathlib import Path
from zipfile import ZipFile

art = Path(__file__).resolve().parents[2] / 'art-source/fx251'
textures = json.loads((art/'metadata.json').read_text(encoding='utf8'))['heroes']
# Only register the sprites used by the four default kits. Ignore skin atlases.
active = {
 'qiubai':'qiubai_01 dilie_46 star_02',
 'hellagur':'helage_01 helage_02 helage_03',
 'chongyue':'aglina_03 char_chyue_huan chyue_01 chyue_02 chyue_03 chyue_05',
 'crownslayer':'crosly_01 crosly_02 crosly_03 crosly_04 crosly_05 crosly_06 crosly_07 crosly_09 crosly_10 crosly_11'
}
tracks = {
 'draw':('qiubai','qiubai_skill_02_start_01',0),
 'thrust':('qiubai','qiubai_skill_02_start_01_up_down',0),
 'edge':('hellagur','helage_attack_01_start',3),
 'parry':('hellagur','helage_skill_02_start',0),
 'guard':('hellagur','helage_skill_02_buff',2),
 'full':('hellagur','helage_skill_03_range',2),
 'punch':('chongyue','chyue_attack_start_a',0),
 'power':('chongyue','chyue_buff_01_hit',0),
 'lift':('chongyue','chyue_skill_02_range',3),
 'charge':('chongyue','chyue_skill_03_buff',11),
 'slam':('chongyue','chyue_skill_03_hit_01',0),
 'knife':('crownslayer','crosly_attack_a_start',3),
 'veil':('crownslayer','crosly_talent_buff_01',0),
 'blades':('crownslayer','crosly_skill_03_buff',1),
 'detonate':('crownslayer','crosly_skill_03_range',0)
}
shapes = {
 'arc':('qiubai','general_ring_07_2'),
 'moon':('hellagur','daoguang__2'),
 'seal':('chongyue','char_chyue_xx_01'),
 'shards':('chongyue','general_shizi_09'),
 'cut':('crownslayer','ed_slash_x1'),
 'ring':('crownslayer','RingC02')
}

def extract_curve(doc,channel):
    # Unity StreamedClip stores one cubic polynomial per key, relative to its timestamp.
    data=doc['m_MuscleClip']['m_Clip']['data']['m_StreamedClip']['data']
    buf=struct.pack('<%dI'%len(data),*data)
    keys=[]
    index=0
    while index<len(buf):
        time,count=struct.unpack_from('<fI',buf,index)
        index+=8
        for _ in range(count):
            n,a,b,c,d=struct.unpack_from('<I4f',buf,index)
            index+=20
            if n==channel and 0<=time<=doc['m_MuscleClip']['m_StopTime']+.001:
                keys.append((time,a,b,c,d))
    assert len(keys)>1 and keys[0][-1]!=keys[-1][-1],doc['m_Name']
    result=[]
    for i in range(33):
        t=keys[0][0]+(keys[-1][0]-keys[0][0])*i/32
        ts,a,b,c,d=next(k for k in reversed(keys) if k[0]<=t)
        t-=ts
        v=((a*t+b)*t+c)*t+d
        result.append(round((v-keys[0][-1])/(keys[-1][-1]-keys[0][-1]),4))
    assert result[0]==0 and result[-1]==1
    return result

def outline(obj):
    # Collapse the static XY triangles to their outer contours. Avoid seams between faces.
    points=[]
    edges=Counter()
    for line in obj.splitlines():
        if line.startswith('v '):
            x,y,_=map(float,line.split()[1:])
            points.append((x,y))
        elif line.startswith('f '):
            f=[int(t.split('/')[0])-1 for t in line.split()[1:]]
            for a,b in zip(f,f[1:]+f[:1]):
                edges[tuple(sorted((a,b)))]+=1
    remaining={edge for edge,n in edges.items() if n==1}
    scale=max(max(abs(x),abs(y)) for x,y in points)
    loops=[]
    while remaining:
        start,last=min(remaining)
        remaining.remove((start,last))
        loop=[start]
        while last!=start:
            loop.append(last)
            side=next(e for e in sorted(remaining) if last in e)
            remaining.remove(side)
            last=side[1] if side[0]==last else side[0]
        loops.append([[round(n/scale,4) for n in points[i]] for i in loop])
    assert loops
    return loops

source=Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest()=='6b222a49e4ef3dac1c448ff1ba19e899f938ac77e7a68522533d8dd9e7e718c9'
with ZipFile(source) as z:
    curves={k:extract_curve(json.loads(z.read(f'{h}/animations/{clip}.json')),n) for k,(h,clip,n) in tracks.items()}
    geometry={k:outline(z.read(f'{h}/meshes/{m}.obj').decode('utf8')) for k,(h,m) in shapes.items()}
selected={h:{k:textures[h][k] for k in keys.split()} for h,keys in active.items()}
print('Sprites',sum(map(len,selected.values())),'curves',len(curves),'paths',len(geometry))
payload={'textures':selected,'curves':curves,'geometry':geometry,'tracks':tracks,'meshes':shapes}
(art/'playback.json').write_bytes((json.dumps(payload,separators=(',',':'))+'\n').encode())
