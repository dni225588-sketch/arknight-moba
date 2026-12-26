"""Read the three allowed shared-bundle melee hierarchies and native Animator curves.

No screen/projectile bundle is opened.  This is an exact three-prefab allowlist,
using the same provenance-checked source as export_boss_attack.py.
"""
from pathlib import Path
import hashlib,json
HERE=Path(__file__).resolve().parent
names=['enemy_bsnake_attack_01_start_02','enemy_bsnake_attack_01_start_02_reborn','enemy_bsnake_attack_01_hit']
template=(HERE/'export_ordinary.py').read_text(encoding='utf8')
template=template.replace('battle/prefabs/effects/oxi.ab','pkgrps/btl_pfb_fx_enemy_1.ab')
template=template.replace("prefabs=['oxi_skill_02_buff_01','oxi_skill_02_buff_02','oxi_skill_03_buff_01','oxi_skill_03_trail_01']",'prefabs='+repr(names))
template=template.replace('talulah202scene:','talulah202bossscene:')
template=template.replace("str(HERE/'ordinary')","str(HERE/'boss-ordinary')")
template=template.replace("(HERE/'ordinary-decoder-proof.json')","(HERE/'boss-animation-decoder-proof.json')")
template=template.replace("'operator':'char_4247_oxi'","'operator':'enemy_1515_bsnake'")
template=template.replace("'blackSnakeBundlesRead':False","'rejectedBundlesRead':False,'allowedSharedMeleeBundleRead':True")
# Reject any accidental dependency expansion into a previously refused source.
template=template.replace("prefabs="+repr(names),"assert all('screen_bsnake' not in n and 'projectile_enemy_bsnake' not in n for n in dependencies)\nprefabs="+repr(names))
template=template.replace("source=REPO/'tools/export-melee194-ordinary.py'", "assert hashlib.sha256((ark.ROOT/'pkgrps/btl_pfb_fx_enemy_1.ab').read_bytes()).hexdigest()=='79ddb3d8a12577856bf8646827037c23ba87537da118b4e12d7f04411165cd29'\nsource=REPO/'tools/export-melee194-ordinary.py'")
exec(compile(template,str(HERE/'export_boss_animation.py'),'exec'),{'__file__':str(HERE/'export_boss_animation.py'),'__name__':'__main__'})
