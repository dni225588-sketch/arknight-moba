import json,pathlib,hashlib
from PIL import Image,ImageDraw,ImageFont
root=pathlib.Path(__file__).resolve().parents[1]
out=root/'reports/fx-pos-001/melee'; report=json.loads((out/'report.json').read_text('utf-8'))
items=[x for x in report['runs'] if x['usesActiveSession'] is True]; assert items
font=ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc',18)
small=ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc',14)
op={'chen':'陈','bagpipe':'风笛','theresis':'特雷西斯'}
cols=2; rows=(len(items)+1)//2
canvas=Image.new('RGB',(744,42+rows*258),(23,32,36));d=ImageDraw.Draw(canvas)
d.text((12,7),'2.0.7  ·  普攻抽帧核对  /  近战',font=font,fill='white')
for i,row in enumerate(items):
 x=(i%cols)*372+6;y=(i//cols)*258+42;f=row['representativeFrame'];p=out/f['file'];assert hashlib.sha256(p.read_bytes()).hexdigest()==f['sha256']
 name=op[row['hero']]+'  ·  目标在'+('右侧' if row['screenSide']=='right' else '左侧')+'    '+str(f['ms'])+' ms'
 d.text((x+4,y),name,font=font,fill=(210,226,226));canvas.paste(Image.open(p).convert('RGB'),(x,y+26))
 d.text((x+4,y+237),'平面命中事件误差  '+str(row['hitEventErrorXZ'])+'  世界单位',font=small,fill=(161,226,205))
canvas.save(out/'review.jpg',quality=92)
