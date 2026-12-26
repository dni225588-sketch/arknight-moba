"""Export only the two original dissolve shaders of the allowed melee mesh arc."""
from pathlib import Path
HERE=Path(__file__).resolve().parent
code=(HERE/'export_shaders.py').read_text(encoding='utf8')
code=code.replace("HERE/'particles/native-assets.json'","HERE/'boss-particles/native-assets.json'")
begin=code.index('names=[');end=code.index('\nfor name in names:',begin)
code=code[:begin]+"names=['Torappu/Particles/Dissolve/Dissolve Add','Torappu/Particles/Dissolve/Dissolve AB']"+code[end:]
code=code.replace('HERE/\'shaders\'','HERE/\'boss-shaders\'')
code=code.replace("(HERE/'shader-decoder-proof.json')","(HERE/'boss-shader-decoder-proof.json')")
code=code.replace("'blackSnakeBundlesRead':False","'rejectedBundlesRead':False,'allowedSharedMeleeBundleRead':True")
exec(compile(code,str(HERE/'export_boss_shaders.py'),'exec'),{'__file__':str(HERE/'export_boss_shaders.py'),'__name__':'__main__'})
