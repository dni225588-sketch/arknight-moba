"""Read the three requested operator skill icons from the installed game.

Outputs source-traced reference files only; never modifies game assets.
"""
from pathlib import Path
import sys, io, hashlib, json

repo=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(repo/'tools'))
import ark_spine_export as ark

rel='spritepack/skill_icons_4.ab'
bundle=ark.ROOT/rel
output=repo/'art-source/talulah202/assets/icons/native-reference'
output.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
source=ark.UnityPy.load(str(bundle))
wanted={f'skill_icon_skchr_oxi_{i}' for i in range(1,4)}
items=[]
for obj in source.objects:
    if obj.type.name!='Sprite':continue
    sprite=obj.read()
    if sprite.m_Name not in wanted:continue
    image=sprite.image
    stream=io.BytesIO();image.save(stream,format='PNG');content=stream.getvalue()
    target=output/(sprite.m_Name+'.png')
    if target.exists() and target.read_bytes()!=content:raise RuntimeError('Refusing to overwrite different reference '+str(target))
    target.write_bytes(content)
    items.append({'name':sprite.m_Name,'sourcePathID':str(obj.path_id),'rawObjectSHA256':sha(obj.get_raw_data()),'filename':target.name,'sha256':sha(content),'width':image.width,'height':image.height})
if {i['name'] for i in items}!=wanted:raise RuntimeError('All three original reference icons must be found')
record={'status':'operator original visual references; not new artwork','sourceBundle':rel,'bundleSHA256':sha(bundle.read_bytes()),'items':sorted(items,key=lambda i:i['name'])}
(output/'manifest.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(record,ensure_ascii=False))
