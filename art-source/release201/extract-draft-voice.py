"""Only native Japanese CN_017 squad-entry voices for the two new operators."""
from pathlib import Path
import sys,io,json,hashlib,wave,array,math
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[1]/'tools'))
import ark_spine_export as ark
ROOT=Path('D:/Hypergryph Launcher/games/Arknights Game/Arknights_Data/PersistentData/Bundles')
OUT=HERE/'assets';OUT.mkdir(exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest();records=[];copies=[]
for hero,char in [('talulah','char_4247_oxi'),('kaltsit','char_003_kalts')]:
    bundle=ROOT/'audio/sound_beta_2/voice'/(char+'.ab');objects=[o for o in ark.UnityPy.load(str(bundle)).objects if o.type.name=='AudioClip' and o.read().m_Name=='CN_017'];assert len(objects)==1
    obj=objects[0];data=obj.read();samples=data.samples;assert len(samples)==1;name,blob=next(iter(samples.items()));assert name.lower().endswith('.wav')
    wav=wave.open(io.BytesIO(blob));assert wav.getsampwidth()==2;pcm=array.array('h',wav.readframes(wav.getnframes()));rms=math.sqrt(sum(v*v for v in pcm)/len(pcm))/32768;assert rms>.0001
    digest=sha(blob);filename='release201-'+hero+'-squad-'+digest[:16]+'.wav';target=OUT/filename
    if target.exists():assert target.read_bytes()==blob,'Refuse differing original PCM overwrite'
    else:target.write_bytes(blob)
    records.append({'hero':hero,'charId':char,'voiceTitle':'编入队伍','placeType':'SQUAD','voiceId':'CN_017','language':'JP','sourceBundle':str(bundle),'sourceBundleSHA256':sha(bundle.read_bytes()),'assetFile':obj.assets_file.name,'pathID':str(obj.path_id),'nativeClipName':data.m_Name,'nativeRate':data.m_Frequency,'decodedRate':wav.getframerate(),'channels':wav.getnchannels(),'seconds':wav.getnframes()/wav.getframerate(),'bytes':len(blob),'rms':rms,'sha256':digest,'url':'assets/'+filename,'source':'assets/'+filename,'unchangedPCM':True,'excludedCaptainVoice':'CN_018'})
    copies.append({'source':'assets/'+filename,'file':filename,'sha256':digest,'mime':'audio/wav','bytes':len(blob)})
(HERE/'draft-voice-provenance.json').write_text(json.dumps({'purpose':'Native original JP squad-entry selected by explicit BP pick; same CN_017/SQUAD mapping as prior draft-presentation149v/voice-sources.json and ceobe-assets149w/voice-source.json; no guessed CN_006/captain replacement.','records':records},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
copyfile=HERE/'draft-presentation-copy-list.json';images=[r for r in json.loads(copyfile.read_text(encoding='utf8'))['copyList'] if r['mime']=='image/png']if copyfile.exists()else[]
copyfile.write_text(json.dumps({'copyList':copies+images},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({'originalJPClips':len(copies),'bytes':sum(r['bytes']for r in copies)}))
