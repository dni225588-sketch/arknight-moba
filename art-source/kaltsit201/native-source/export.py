"""Reuse audited NATIVE194 decoder for exact six doctor / twenty traditional-token prefabs."""
from pathlib import Path
import sys,json,hashlib
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
kind=sys.argv[1] if len(sys.argv)>1 else 'operator'
assert kind in ['operator','pet']
template=REPO/'art-source/talulah202/native-source/export_operator.py'
code=template.read_text(encoding='utf8')
bundle='battle/prefabs/effects/kalts.ab' if kind=='operator' else 'pkgrps/btl_pfb_fx_token_1.ab'
prefix='kalts_' if kind=='operator' else 'token_kalts_'
count,layers=(6,26)if kind=='operator' else(20,104)
code=code.replace('battle/prefabs/effects/oxi.ab',bundle)
code=code.replace("name.startswith('dyn/battle/prefabs/effects/oxi_') and '#' not in name", "name.startswith('dyn/battle/prefabs/effects/"+prefix+"') and '#' not in name")
code=code.replace('if len(containers) != 17:',f'if len(containers) != {count}:').replace('verified 17 playable Talulah',f'verified {count} default Kaltsit {kind}')
code=code.replace("if len(data['systems']) != 191:",f"if len(data['systems']) != {layers}:").replace('all 191 playable Talulah',f'all {layers} default Kaltsit {kind}')
code=code.replace('talulah202native:',f'kaltsit201{kind}:').replace('char_4247_oxi','char_003_kalts'if kind=='operator'else'token_10002_kalts_mon3tr')
code=code.replace('art-source/talulah202/assets/model/source-manifest.json','art-source/kaltsit201/models/source-manifest.json')
code=code.replace("str(HERE/'particles')",f"str(HERE/'{kind}-particles')").replace("(HERE/'decoder-proof.json')",f"(HERE/'{kind}-decoder-proof.json')")
code=code.replace("HERE/'export_operator.py'","HERE/'export.py'")
exec(compile(code,str(HERE/'export.py'),'exec'),{'__file__':str(HERE/'export.py'),'__name__':'__main__'})
(HERE/f'{kind}-wrapper-proof.json').write_text(json.dumps({'template':str(template.relative_to(REPO)),'templateSHA256':hashlib.sha256(template.read_bytes()).hexdigest(),'adaptedSHA256':hashlib.sha256(code.encode()).hexdigest(),'sourceBundle':bundle,'prefix':prefix,'prefabs':count,'particleLayers':layers,'gameWrites':False},indent=2)+'\n',encoding='utf8')
