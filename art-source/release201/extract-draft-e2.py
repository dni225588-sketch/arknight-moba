"""BP-only default Elite2 native illustrations, with bounded PC/mobile variants."""
from pathlib import Path
import sys, io, json, hashlib
from PIL import Image, ImageDraw
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[1]/'tools'))
import ark_spine_export as ark
OUT=HERE/'assets'; OUT.mkdir(exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
records=[];audits=[]
def put(path,data):
    if path.exists(): assert path.read_bytes()==data,'Refuse differing original image overwrite'
    else: path.write_bytes(data)
for hero,char in [('talulah','char_4247_oxi'),('kaltsit','char_003_kalts')]:
    bundle=ark.ROOT/'chararts'/(char+'.ab');env=ark.UnityPy.load(str(bundle))
    objects=[o for o in env.objects if o.type.name=='Texture2D' and o.read().m_Name==char+'_2'];assert len(objects)==1
    obj=objects[0];im=obj.read().image.convert('RGBA');buf=io.BytesIO();im.save(buf,format='PNG');data=buf.getvalue();source=OUT/(hero+'-e2-native-source.png');put(source,data)
    record={'hero':hero,'charId':char,'elite':2,'sourceBundle':str(bundle),'sourceBundleSHA256':sha(bundle.read_bytes()),'nativeName':obj.read().m_Name,'unityType':'Texture2D','pathID':str(obj.path_id),'rawObjectSHA256':sha(obj.get_raw_data()),'nativeCanvas':[im.width,im.height],'nativePNG':str(source),'nativePNGSHA256':sha(data),'alphaBounds':list(im.getchannel('A').getbbox()),'variants':{}}
    for label,limit in [('pc',2048),('mobile',1024)]:
        image=im.copy();image.thumbnail((limit,limit),Image.Resampling.LANCZOS);buf=io.BytesIO();image.save(buf,format='PNG');data=buf.getvalue();digest=sha(data);name='release201-'+hero+'-e2-'+label+'-'+digest[:16]+'.png';put(OUT/name,data)
        record['variants'][label]={'source':'assets/'+name,'file':name,'url':'assets/'+name,'sha256':digest,'bytes':len(data),'mime':'image/png','width':image.width,'height':image.height,'processing':'Native RGBA and canvas proportions preserved; deterministic Pillow LANCZOS downsample only, no crop, recolor or AI repaint.'}
    records.append(record)
    sprite=next(o for o in env.objects if o.type.name=='Sprite' and o.read().m_Name==char+'_2');rect=sprite.read_typetree()['m_RD']['textureRect'];box=[int(rect['x']),im.height-int(rect['y']+rect['height']),int(rect['x']+rect['width']+1),im.height-int(rect['y'])]
    mask=Image.new('L',im.size,255);ImageDraw.Draw(mask).rectangle([box[0],box[1],box[2]-1,box[3]-1],fill=0);outside=Image.composite(im.getchannel('A'),Image.new('L',im.size,0),mask);hist=outside.histogram()
    audits.append({'hero':hero,'spritePathID':str(sprite.path_id),'spriteRawObjectSHA256':sha(sprite.get_raw_data()),'textureRect':rect,'nativeCanvasClip':box,'outsideAlphaMax':outside.getextrema()[1],'outsideAlphaGt8':sum(hist[9:]),'policy':'Read-only audit: unused BC7 padding has alpha at most4/255 and no sample over8/255. Original source/canvas retained; no manual threshold, mask or repaint.'})
(HERE/'draft-e2-provenance.json').write_text(json.dumps({'purpose':'BP-only original Elite2 illustrations; does not replace shared deployment portrait, avatar, battle model or source images.','records':records},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
(HERE/'draft-e2-alpha-audit.json').write_text(json.dumps({'passed':all(a['outsideAlphaMax']<=4 for a in audits),'records':audits},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
voices=json.loads((HERE/'draft-presentation-copy-list.json').read_text(encoding='utf8'))['copyList'];voices=[r for r in voices if r['mime']=='audio/wav']
images=[{k:v[k] for k in ['source','file','sha256','mime','bytes']}for r in records for v in r['variants'].values()]
(HERE/'draft-presentation-copy-list.json').write_text(json.dumps({'copyList':voices+images},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({'images':len(images),'totalCopyFiles':len(voices+images),'bytes':sum(r['bytes']for r in voices+images),'unusedPaddingAlphaMax':[a['outsideAlphaMax']for a in audits]}))
