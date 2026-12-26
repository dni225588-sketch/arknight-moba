"""Compile selected native modules with the existing exact source decoder."""
from pathlib import Path
import sys
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
template=(REPO/'art-source/talulah202/native-source/compile_particles.py').read_text(encoding='utf8')
for kind in ['operator','pet']:
 code=template.replace('particles/native-data.json',kind+'-particles/native-data.json').replace('particles/runtime-data.json',kind+'-particles/runtime-data.json').replace('char_4247_oxi','char_003_kalts'if kind=='operator'else'token_10002_kalts_mon3tr')
 exec(compile(code,str(HERE/'compile_particles.py'),'exec'),{'__file__':str(HERE/'compile_particles.py'),'__name__':'__main__'})
