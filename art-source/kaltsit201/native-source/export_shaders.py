"""Read current original programs to verify equivalence to retained native194 renderers."""
from pathlib import Path
import sys,json
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
sys.path.insert(0,str(REPO/'tools'));import ark_spine_export as ark
meta=json.loads((HERE/'pet-particles/native-assets.json').read_text(encoding='utf8'))
paths=[ark.ROOT/r['file']for r in meta['sources']if r['file']!='@unity-default-resources']+[ark.ROOT.parents[2]/'Resources/unity default resources']
env=ark.UnityPy.load(*(str(p)for p in paths));source=REPO/'art-source/vfx194/shared/export_custom_shaders.py';code=source.read_text(encoding='utf8').replace("out=HERE/'custom-material-proof'","out=HERE/'shaders'").replace("env=ark.UnityPy.load(str(AB/'[uc]shaders.ab'))",'env=shared_env')
for shader in ['Torappu/Particles/Disturb/Disturb Origin','Torappu/Particles/Dissolve/Dissolve AB (VertexColor Major)','Torappu/Particles/Dissolve/Dissolve Add (VertexColor Major)']:
 sys.argv=[str(HERE/'export_shaders.py'),'--shader='+shader]
 exec(compile(code,str(HERE/'export_shaders.py'),'exec'),{'__file__':str(HERE/'export_shaders.py'),'__name__':'__main__','shared_env':env})
