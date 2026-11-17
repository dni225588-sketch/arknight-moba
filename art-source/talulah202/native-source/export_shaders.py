"""Export only shader text/assembly used by playable Talulah, for semantic audit."""
from pathlib import Path
import sys,json,hashlib
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
sys.path.insert(0,str(REPO/'tools'))
import ark_spine_export as ark
sha=lambda b:hashlib.sha256(b).hexdigest()
metadata=json.loads((HERE/'particles/native-assets.json').read_text(encoding='utf8'))
paths=[ark.ROOT/x['file'] for x in metadata['sources'] if x['file']!='@unity-default-resources']+[ark.ROOT.parents[2]/'Resources/unity default resources']
shared_env=ark.UnityPy.load(*(str(p)for p in paths))
source=REPO/'art-source/vfx194/shared/export_custom_shaders.py';original=source.read_text(encoding='utf8')
names=['Torappu/Particles/Ram/Disturb(CustomData)','Torappu/Particles-L2D/Ram/Disturb(CustomData)','Torappu/Particles/AlphaBlend','Torappu/Particles/Additive','Legacy Shaders/Particles/Alpha Blended Premultiply','Particles/Standard Unlit','Torappu/Particles/Disturb/Disturb(CustomData)','Torappu/Particles/Ram/VertexDisturb(CustomData)']
for name in names:
 code=original.replace("sys.path.insert(0,str(HERE.parents[2]/'tools'))","sys.path.insert(0,str(HERE.parents[2]/'tools'))")
 code=code.replace("out=HERE/'custom-material-proof'","out=HERE/'shaders'")
 assert code.count("env=ark.UnityPy.load(str(AB/'[uc]shaders.ab'))")==1
 code=code.replace("env=ark.UnityPy.load(str(AB/'[uc]shaders.ab'))",'env=shared_env')
 sys.argv=[str(HERE/'export_shaders.py'),'--shader='+name]
 exec(compile(code,str(HERE/'export_shaders.py'),'exec'),{'__file__':str(HERE/'export_shaders.py'),'__name__':'__main__','shared_env':shared_env})
(HERE/'shader-decoder-proof.json').write_text(json.dumps({'source':str(source.relative_to(REPO)),'sourceSHA256':sha(source.read_bytes()),'exporterSHA256':sha(Path(__file__).read_bytes()),'names':names,'gameWrites':False,'blackSnakeBundlesRead':False},indent=2)+'\n',encoding='utf8')
