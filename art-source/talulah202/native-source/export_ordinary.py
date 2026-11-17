"""Export playable Talulah's original MeshRenderer hierarchy and native curves."""
from pathlib import Path
import sys,json,hashlib
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
sys.path.insert(0,str(REPO/'tools'))
import ark_spine_export as ark
sys.path.insert(0,str(REPO.parent/'ark-moba-collaboration/reports/theresis-11-17-assets/schema'))
import resource_manifest as schema
sha=lambda b:hashlib.sha256(b).hexdigest()
source=REPO/'tools/export-melee194-ordinary.py';code=source.read_text(encoding='utf8')
def once(old,new):
 global code
 assert code.count(old)==1,old[:100];code=code.replace(old,new)
once('REPO = HERE.parent','REPO = HERE.parents[2]')
once("choices=['chen','ascln','ulpian','mlynar','zuole','bagpipe']","choices=['talulah']")
once("assert out.is_relative_to(REPO/'reports'), 'Read-only source extraction writes reports only'","assert out.is_relative_to(HERE), 'Only this Talulah native author directory may be written'")
idx=next(ark.ROOT.glob('*.idx'));mf=schema.ROOT_TYPE.GetRootAs(idx.read_bytes()[128:]);names=[mf.Bundles(i).Name().decode() for i in range(mf.BundlesLength())];row=mf.Bundles(names.index('battle/prefabs/effects/oxi.ab'));dependencies=['battle/prefabs/effects/oxi.ab']+[names[row.AllDependencies(i)] for i in range(row.AllDependenciesLength())]
prefabs=['oxi_skill_02_buff_01','oxi_skill_02_buff_02','oxi_skill_03_buff_01','oxi_skill_03_trail_01']
start=code.index("    source=json.loads((REPO/('reports/vfx194/melee/native/native-effects-'");end=code.index('    paths=[root/r for r in relatives]',start)
code=code[:start]+'    PREFABS={n:n for n in '+repr(prefabs)+'}\n    relatives='+repr(dependencies)+'\n'+code[end:]
code=code.replace('melee194scene:','talulah202scene:')
sys.argv=[str(HERE/'export_ordinary.py'),'--hero=talulah','--out='+str(HERE/'ordinary')]
exec(compile(code,str(HERE/'export_ordinary.py'),'exec'),{'__file__':str(HERE/'export_ordinary.py'),'__name__':'__main__'})
(HERE/'ordinary-decoder-proof.json').write_text(json.dumps({'operator':'char_4247_oxi','sourceDecoder':str(source.relative_to(REPO)),'sourceDecoderSHA256':sha(source.read_bytes()),'selectedDecoderSHA256':sha(code.encode()),'exporterSHA256':sha(Path(__file__).read_bytes()),'prefabs':prefabs,'gameWrites':False,'blackSnakeBundlesRead':False},indent=2)+'\n',encoding='utf8')
