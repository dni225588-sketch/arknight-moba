"""Export three allowed ordinary melee prefabs from the separately verified shared bundle.

This never opens screen_bsnake or projectile_enemy_bsnake bundles. All hierarchy
selection is an exact allowlist, not the full 62-prefab historical collection.
"""
from pathlib import Path
import sys,json,hashlib
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
sys.path.insert(0,str(REPO/'tools'))
import ark_spine_export as ark
bundle=ark.ROOT/'pkgrps/btl_pfb_fx_enemy_1.ab'
expected='79ddb3d8a12577856bf8646827037c23ba87537da118b4e12d7f04411165cd29'
assert hashlib.sha256(bundle.read_bytes()).hexdigest()==expected,'shared melee source differs from the existing verified manifest'
names=['enemy_bsnake_attack_01_start_02','enemy_bsnake_attack_01_start_02_reborn','enemy_bsnake_attack_01_hit']
template=(HERE/'export_operator.py').read_text(encoding='utf8')
template=template.replace('battle/prefabs/effects/oxi.ab','pkgrps/btl_pfb_fx_enemy_1.ab')
template=template.replace("name.startswith('dyn/battle/prefabs/effects/oxi_') and '#' not in name",'name in '+repr(['dyn/battle/prefabs/effects/'+n+'.prefab'for n in names]))
template=template.replace('if len(containers) != 17:','if len(containers) != 3:').replace('Expected verified 17 playable Talulah original prefabs','Expected only three allowed ordinary melee Black Snake prefabs')
template=template.replace("if len(data['systems']) != 191:","if len(data['systems']) != 19:").replace('Expected all 191 playable Talulah original particle layers','Expected 19 layers in the selected three melee prefabs')
template=template.replace('talulah202native:','talulah202boss:').replace('char_4247_oxi','enemy_1515_bsnake')
template=template.replace('art-source/talulah202/assets/model/source-manifest.json','D:/CodexArchive/Codex/塔露拉_JT8-3_BOSS_素材整理/sources.json')
template=template.replace("str(HERE/'particles')","str(HERE/'boss-particles')").replace("(HERE/'decoder-proof.json')","(HERE/'boss-decoder-proof.json')")
template=template.replace("'blackSnakeBundlesRead':False","'rejectedBundlesRead':False,'allowedSharedMeleeBundleRead':True")
exec(compile(template,str(HERE/'export_boss_attack.py'),'exec'),{'__file__':str(HERE/'export_boss_attack.py'),'__name__':'__main__'})
