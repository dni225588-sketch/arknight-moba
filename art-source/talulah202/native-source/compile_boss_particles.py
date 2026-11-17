"""Compile only the selected separately allowed Black Snake melee prefab rows."""
from pathlib import Path
HERE=Path(__file__).resolve().parent
code=(HERE/'compile_particles.py').read_text(encoding='utf8').replace("'particles/","'boss-particles/").replace("'char_4247_oxi'","'enemy_1515_bsnake'").replace("'blackSnakeBundlesRead':False","'rejectedBundlesRead':False,'allowedSharedMeleeBundleRead':True")
exec(compile(code,str(HERE/'compile_boss_particles.py'),'exec'),{'__file__':str(HERE/'compile_boss_particles.py'),'__name__':'__main__'})
