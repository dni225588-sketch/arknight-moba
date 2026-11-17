from pathlib import Path
import io,sys,json,hashlib
repo=Path.cwd();sys.path.insert(0,str(repo/'tools'));import ark_spine_export as ark
out=repo/'art-source/talulah202/assets/portrait-native';out.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
want=[('spritepack/ui_char_avatar_18.ab','Sprite','char_4247_oxi','avatar.png'),('spritepack/char_portrait_14.ab','Sprite','char_4247_oxi_1','portrait-card.png'),('chararts/char_4247_oxi.ab','Texture2D','char_4247_oxi_1','illustration.png')]
items=[]
for rel,typ,name,filename in want:
 source=ark.ROOT/rel; objects=[o for o in ark.UnityPy.load(str(source)).objects if o.type.name==typ and o.read().m_Name==name]
 if len(objects)!=1:raise RuntimeError('unexpected matches '+name+' '+str(len(objects)))
 o=objects[0];im=o.read().image.convert('RGBA');buf=io.BytesIO();im.save(buf,format='PNG');data=buf.getvalue();p=out/filename
 if p.exists() and p.read_bytes()!=data:raise RuntimeError('refuse overwriting differing '+str(p))
 p.write_bytes(data);items.append({'bundle':rel,'bundleSHA256':sha(source.read_bytes()),'unityType':typ,'nativeName':name,'pathID':str(o.path_id),'rawObjectSHA256':sha(o.get_raw_data()),'file':filename,'sha256':sha(data),'width':im.width,'height':im.height})
(out/'manifest.json').write_text(json.dumps({'status':'original operator assets; unchanged native RGBA','items':items},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(items,ensure_ascii=False))
