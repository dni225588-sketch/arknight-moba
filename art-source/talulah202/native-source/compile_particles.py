"""Compile exact exported operator rows into strict, compact NATIVE10 input."""
from pathlib import Path
import importlib.util,json,hashlib,math
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
source=REPO/'art-source/vfx194/melee/compile_bound_source.py'
spec=importlib.util.spec_from_file_location('talulah_native_modules',source);helper=importlib.util.module_from_spec(spec);spec.loader.exec_module(helper)
data=json.loads((HERE/'particles/native-data.json').read_text(encoding='utf8'))
for rows in data['effects'].values():
 for row in rows:
  raw=row['nativeRawPS194'];row.update(helper.modules(raw))
  custom=raw['CustomDataModule']
  assert isinstance(row['native'].get('useCustomVertexStreams'),bool),'Original renderer flag required'
  row['nativeCustomData194']={'enabled':custom['enabled'],'streams':[{'mode':custom['mode'+str(i)],'components':custom['vectorComponentCount'+str(i)],'vector':[helper.curve(custom['vector'+str(i)+'_'+str(j)]) for j in range(4)],'color':helper.gradient(custom['color'+str(i)])}for i in range(2)],'rendererStreams':row.get('native',{}).get('vertexStreams',[]),'useCustomVertexStreams':row['native']['useCustomVertexStreams']}
  row['nativeLifetime194']=helper.curve(raw['InitialModule']['startLifetime'])
  row['nativeStartColor194']=helper.gradient(raw['InitialModule']['startColor'])
  row['nativeColorOverLifetime194']={'enabled':raw['ColorModule']['enabled'],'gradient':helper.gradient(raw['ColorModule']['gradient'])}
  del row['nativeRawPS194']
  for key in ['nativeNoise194','nativeTrail194','nativeEmission194']:row.get(key,{}).pop('raw',None)
  row['nativeBirth194'].pop('raw',None)
data['provenance']={'sourceFile':'particles/native-data.json','sourceSHA256':hashlib.sha256((HERE/'particles/native-data.json').read_bytes()).hexdigest(),'compiler':'vfx194/melee/compile_bound_source.py exact module schema','compilerSHA256':hashlib.sha256(source.read_bytes()).hexdigest(),'operator':'char_4247_oxi','blackSnakeBundlesRead':False,'gameWrites':False,'limitations':['Original enabled rows, source shaders and transforms are retained; renderer support and world placement still require validation.','Non-finite raw Unity editor values remain explicit strings; inactive/no-emission scaffolds must not be turned into fabricated visible layers.']}
def safe(v):
 if isinstance(v,dict):return{k:safe(x) for k,x in v.items()}
 if isinstance(v,(list,tuple)):return[safe(x)for x in v]
 if isinstance(v,float)and not math.isfinite(v):return 'Infinity'if v>0 else '-Infinity'if v<0 else 'NaN'
 return v
target=HERE/'particles/runtime-data.json';target.write_text(json.dumps(safe(data),ensure_ascii=True,separators=(',',':'),allow_nan=False),encoding='utf8')
print(json.dumps({'path':str(target),'bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'effects':len(data['effects']),'rows':sum(len(x)for x in data['effects'].values())}))
