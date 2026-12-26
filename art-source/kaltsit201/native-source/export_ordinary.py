"""Source-only ordinary mesh/controller export, scoped to default doctor and beast effects."""
from pathlib import Path
import sys,json,hashlib
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
sys.path.insert(0,str(REPO/'tools'));import ark_spine_export as ark
sys.path.insert(0,str(REPO.parent/'ark-moba-collaboration/reports/theresis-11-17-assets/schema'));import resource_manifest as schema
source=REPO/'tools/export-melee194-ordinary.py';code=source.read_text(encoding='utf8')
def once(a,b):
 global code
 assert code.count(a)==1,a;code=code.replace(a,b)
once('REPO = HERE.parent','REPO = HERE.parents[2]')
once("choices=['chen','ascln','ulpian','mlynar','zuole','bagpipe']","choices=['kaltsit']")
once("assert out.is_relative_to(REPO/'reports'), 'Read-only source extraction writes reports only'","assert out.is_relative_to(HERE), 'Only this Kaltsit source author directory may be written'")
idx=next(ark.ROOT.glob('*.idx'));mf=schema.ROOT_TYPE.GetRootAs(idx.read_bytes()[128:]);names=[mf.Bundles(i).Name().decode()for i in range(mf.BundlesLength())]
dependencies=[];prefabs=[]
for kind,bundle in [('operator','battle/prefabs/effects/kalts.ab'),('pet','pkgrps/btl_pfb_fx_token_1.ab')]:
 row=mf.Bundles(names.index(bundle));dependencies+=[bundle]+[names[row.AllDependencies(i)]for i in range(row.AllDependenciesLength())]
 d=json.loads((HERE/f'{kind}-particles/native-data.json').read_text(encoding='utf8'));prefabs+=list(d['effects'])
start=code.index("    source=json.loads((REPO/('reports/vfx194/melee/native/native-effects-'");end=code.index('    paths=[root/r for r in relatives]',start)
code=code[:start]+'    PREFABS={n:n for n in '+repr(prefabs)+'}\n    relatives='+repr(list(dict.fromkeys(dependencies)))+'\n'+code[end:]
code=code.replace('melee194scene:','kaltsit201scene:')
sys.argv=[str(HERE/'export_ordinary.py'),'--hero=kaltsit','--out='+str(HERE/'ordinary')]
exec(compile(code,str(HERE/'export_ordinary.py'),'exec'),{'__file__':str(HERE/'export_ordinary.py'),'__name__':'__main__'})
(HERE/'ordinary-decoder-proof.json').write_text(json.dumps({'sourceDecoder':str(source.relative_to(REPO)),'sourceDecoderSHA256':hashlib.sha256(source.read_bytes()).hexdigest(),'selectedDecoderSHA256':hashlib.sha256(code.encode()).hexdigest(),'prefabs':prefabs,'gameWrites':False,'limitations':['Ordinary exporter does not implement SkinnedMeshRenderer or TrailRenderer; raw particle exporter retains their source records.']},indent=2)+'\n',encoding='utf8')
