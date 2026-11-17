"""Read operator oxi prefab metadata in memory. No assets are exported or modified."""
from pathlib import Path
import sys, json, hashlib
from collections import Counter
REPO = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / 'tools'))
import ark_spine_export as ark
from UnityPy.classes import PPtr
bundle = ark.ROOT / 'battle/prefabs/effects/oxi.ab'
native_meta=REPO/'art-source/talulah202/native-source/particles/native-assets.json'
if native_meta.exists():
    deps=json.loads(native_meta.read_text(encoding='utf8'))['sources']
    env=ark.UnityPy.load(*(str(ark.ROOT/x['file']) if x['file']!='@unity-default-resources' else str(ark.ROOT.parents[2]/'Resources/unity default resources') for x in deps))
else: env = ark.UnityPy.load(str(bundle))
cache = {}
def ident(o): return o.assets_file.name + ':' + str(o.path_id)
def tree(o):
    k=ident(o)
    if k not in cache: cache[k]=o.read_typetree()
    return cache[k]
def ref(o,p): return PPtr(m_FileID=p['m_FileID'],m_PathID=int(p['m_PathID']),assetsfile=o.assets_file).deref()
def ptr(p): return {'fileID':p['m_FileID'],'pathID':str(p['m_PathID'])}
prefabs = {}
for name,pointer in sorted(env.container.items()):
    if not name.startswith('dyn/battle/prefabs/effects/oxi_'): continue
    root=pointer.deref(); seen={}; todo=[root]
    while todo:
        o=todo.pop()
        if ident(o) in seen: continue
        seen[ident(o)]=o
        d=tree(o)
        if o.type.name=='GameObject': todo += [ref(o,c['component']) for c in d.get('m_Component',[])]
        if o.type.name=='Transform': todo += [ref(o,d['m_GameObject'])]+[ref(o,p) for p in d.get('m_Children',[])]
    nodes={str(tree(o)['m_GameObject']['m_PathID']):o for o in seen.values() if o.type.name=='Transform'}
    byid={str(o.path_id):o for o in nodes.values()}
    def node_path(o):
        d=tree(o); t=nodes.get(str(d.get('m_GameObject',{}).get('m_PathID'))); out=[]
        while t:
            td=tree(t);out.append(tree(ref(t,td['m_GameObject']))['m_Name']);t=byid.get(str(td['m_Father']['m_PathID']))
        return '/'.join(reversed(out))
    systems=[]; renderers=[]; drivers=[]
    for o in seen.values():
        d=tree(o)
        if o.type.name=='ParticleSystem':
            init=d.get('InitialModule',{});em=d.get('EmissionModule',{});shape=d.get('ShapeModule',{})
            systems.append({'path':node_path(o),'pathID':str(o.path_id),'length':d.get('lengthInSec'),'looping':d.get('looping'),'startDelay':d.get('startDelay'),'simulationSpace':d.get('moveWithTransform'),'initialModuleKeys':list(init),'shapeType':shape.get('type'),'shapeEnabled':shape.get('enabled'),'emissionEnabled':em.get('enabled'),'burstCount':em.get('m_BurstCount'),'rawTypeTreeBytes':len(json.dumps(d,default=str))})
        elif o.type.name in ['ParticleSystemRenderer','MeshRenderer','TrailRenderer']:
            mats=[]
            for p in d.get('m_Materials',[]):
                row=ptr(p)
                try:
                    mat=ref(o,p);md=tree(mat);row['name']=md.get('m_Name');row['savedPropertyKeys']=list(md.get('m_SavedProperties',{}));row['textures']=[{'slot':k,**ptr(v['m_Texture'])} for k,v in md.get('m_SavedProperties',{}).get('m_TexEnvs',[])]
                except Exception as e: row['unresolved']=type(e).__name__
                mats.append(row)
            renderers.append({'path':node_path(o),'type':o.type.name,'pathID':str(o.path_id),'enabled':d.get('m_Enabled'),'renderMode':d.get('m_RenderMode'),'materials':mats,'mesh':ptr(d['m_Mesh']) if d.get('m_Mesh') else None})
        elif o.type.name=='MonoBehaviour':
            try: script=tree(ref(o,d['m_Script']));klass=script.get('m_Namespace','')+'.'+script.get('m_ClassName','')
            except Exception: klass='UNRESOLVED'
            drivers.append({'path':node_path(o),'pathID':str(o.path_id),'script':klass,'raw':d})
    prefabs[name]={'rootPathID':str(root.path_id),'objects':dict(Counter(o.type.name for o in seen.values())),'systems':systems,'renderers':renderers,'drivers':drivers}
report={'readOnly':True,'bundle':str(bundle),'bytes':bundle.stat().st_size,'sha256':hashlib.sha256(bundle.read_bytes()).hexdigest(),'prefabCount':len(prefabs),'objects':dict(Counter(o.type.name for o in env.objects)),'prefabs':prefabs,'limitations':['No raw particle system or mesh payload is exported.','Native dependencies may remain unresolved; this inventory alone is not a NATIVE10 data bundle.']}
def safe(v):
    import math
    if isinstance(v,dict):return{k:str(x) if k=='m_PathID' else safe(x)for k,x in v.items()}
    if isinstance(v,(list,tuple)):return[safe(x)for x in v]
    if isinstance(v,float)and not math.isfinite(v):return 'Infinity'if v>0 else '-Infinity'if v<0 else 'NaN'
    return v
out=Path(__file__).parent/'operator-source-inventory.json';out.write_text(json.dumps(safe(report),ensure_ascii=False,indent=2,allow_nan=False),encoding='utf8')
print(json.dumps({'out':str(out),'prefabs':len(prefabs),'objects':report['objects'],'selected':{k:v['objects'] for k,v in prefabs.items() if any(t in k for t in ['skill_01','skill_03','attack_start','skill_02'])}},ensure_ascii=False))
