from pathlib import Path
import json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools'))
import ark_spine_export as ark
UnityPy=ark.UnityPy
root=Path(r'D:/Hypergryph Launcher/games/Arknights Game/Arknights_Data/StreamingAssets/AB/Windows')
for rel in ['battle/prefabs/effects/texas2.ab','charpack/char_1028_texas2.ab','skinpack/char_1028_texas2.ab']:
 e=UnityPy.load(str(root/rel));a={o.assets_file.name:o.assets_file for o in e.objects}
 print(json.dumps({'file':rel,'containers':list(e.container.keys()),'externals':{k:[getattr(x,'path',getattr(x,'pathName',str(x))) for x in v.externals] for k,v in a.items()}},ensure_ascii=False))
