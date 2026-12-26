"""Read native E2 illustrations; preserve source canvas, alpha and original provenance."""
from pathlib import Path
import sys,io,json,hashlib
from PIL import Image
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[1]/'tools'))
import ark_spine_export as ark
OUT=HERE/'assets';OUT.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
records=[];copies=[]
for hero,char in [('viviana','char_4098_vvana'),('jian','char_4116_blkkgt')]:
    bundle=ark.ROOT/'chararts'/(char+'.ab');env=ark.UnityPy.load(str(bundle))
    objects=[o for o in env.objects if o.type.name=='Texture2D' and o.read().m_Name==char+'_2']
    assert len(objects)==1,(hero,len(objects))
    obj=objects[0];im=obj.read().image.convert('RGBA');buf=io.BytesIO();im.save(buf,format='PNG');data=buf.getvalue()
    native=OUT/(hero+'-e2-native-source.png')
    if native.exists():assert native.read_bytes()==data
    else:native.write_bytes(data)
    record={'hero':hero,'charId':char,'elite':2,'sourceBundle':str(bundle),'sourceBundleSHA256':sha(bundle.read_bytes()),'nativeName':obj.read().m_Name,'unityType':'Texture2D','pathID':str(obj.path_id),'rawObjectSHA256':sha(obj.get_raw_data()),'nativeCanvas':[im.width,im.height],'nativePNG':str(native),'nativePNGSHA256':sha(data),'alphaBounds':list(im.getchannel('A').getbbox()),'variants':{}}
    for role,limit in [('pc',2048),('mobile',1024)]:
        small=im.copy();small.thumbnail((limit,limit),Image.Resampling.LANCZOS);buf=io.BytesIO();small.save(buf,format='PNG');data=buf.getvalue();digest=sha(data);name='presentation203-'+hero+'-deploy-e2-'+role+'-'+digest[:16]+'.png';dest=OUT/name
        if dest.exists():assert dest.read_bytes()==data
        else:dest.write_bytes(data)
        row={'source':'assets/'+name,'file':name,'url':'assets/'+name,'bytes':len(data),'sha256':digest,'mime':'image/png','width':small.width,'height':small.height,'processing':'Native full canvas/alpha preserved. Deterministic Pillow LANCZOS downsample only; no avatar enlargement, crop, recolor or repaint.'}
        record['variants'][role]=row;copies.append({k:row[k]for k in ['source','file','bytes','sha256','mime']})
    records.append(record)
prior=json.loads((HERE.parents[0]/'release201/draft-e2-provenance.json').read_text(encoding='utf8'))
for row in prior['records']:
    row=dict(row);row['reuseExistingManifestAssets']=True;records.append(row)
(HERE/'deployment-copy-list.json').write_text(json.dumps({'copyList':copies},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
(HERE/'deployment-provenance.json').write_text(json.dumps({'purpose':'Deployment-only original E2 full illustrations; BP configuration, avatars and battle models remain separate.','records':records},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({'heroes':[r['hero']for r in records],'newFiles':len(copies),'newBytes':sum(r['bytes']for r in copies),'nativeCanvas':{r['hero']:r['nativeCanvas']for r in records}}))
