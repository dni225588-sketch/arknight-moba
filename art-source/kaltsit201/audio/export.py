"""Decode only signal-identified default Kal'tsit/beast Mon3tr audio, unchanged PCM."""
from pathlib import Path
import sys,io,json,array,wave,math,hashlib
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
sys.path.insert(0,str(REPO/'tools'));import ark_spine_export as ark
sha=lambda b:hashlib.sha256(b).hexdigest()
reader_path=REPO/'art-source/jian194/extract_audio.py'
reader=reader_path.read_text(encoding='utf8').replace('c794e3498cab3d9f80c71014c6841157.bin','945fa072e7446970f0fea875a7aff19f.bin')
ctx={'__file__':str(reader_path),'__name__':'kaltsit_audio_source_reader'};exec(compile(reader,str(reader_path),'exec'),ctx)
data=ctx['signals'](ark.ROOT,'kalts')
records=[r for r in data['records'] if any(s in r['sourceEvent'] for s in ['char_003_kalts.','token_10002_kalts_mon3tr','skchr_kalts_','projectile_chr_kalts_token'])]
wanted={Path(s['path']).name for r in records for s in r['samples']}
assert not any('kalts2' in r['sourceEvent'] for r in records)
clips={};out=HERE/'native';out.mkdir(parents=True,exist_ok=True)
for sub in ['player','.']:
 for bundle in sorted((ark.ROOT/'audio/sound_beta_2'/sub).glob('*.ab')):
  env=ark.UnityPy.load(str(bundle));bundle_sha=None
  for o in env.objects:
   if o.type.name!='AudioClip':continue
   d=o.read()
   if d.m_Name not in wanted:continue
   assert d.m_Name not in clips,d.m_Name
   samples=d.samples;assert len(samples)==1;name,b=next(iter(samples.items()));assert name.endswith('.wav')
   w=wave.open(io.BytesIO(b));assert w.getsampwidth()==2;pcm=array.array('h',w.readframes(w.getnframes()));rms=math.sqrt(sum(x*x for x in pcm)/len(pcm))/32768;peak=max(map(abs,pcm))/32768;assert rms>.0001 and peak>.001
   p=out/(d.m_Name+'.wav')
   if p.exists():assert p.read_bytes()==b,'refuse changed PCM overwrite'
   else:p.write_bytes(b)
   if bundle_sha is None:bundle_sha=sha(bundle.read_bytes())
   clips[d.m_Name]={'source':p.relative_to(HERE.parent).as_posix(),'file':sha(b)+'.wav','url':'assets/'+sha(b)+'.wav','bytes':len(b),'sha256':sha(b),'mime':'audio/wav','sourceBundle':str(bundle.relative_to(ark.ROOT)).replace('\\','/'),'bundleSHA256':bundle_sha,'pathID':str(o.path_id),'nativeChannels':d.m_Channels,'nativeRate':d.m_Frequency,'channels':w.getnchannels(),'rate':w.getframerate(),'seconds':w.getnframes()/w.getframerate(),'rms':rms,'peak':peak,'events':[r['sourceEvent']for r in records if any(Path(s['path']).name==d.m_Name for s in r['samples'])]}
assert set(clips)==wanted,sorted(wanted-set(clips))
manifest={'hero':'kaltsit','pet':'token_10002_kalts_mon3tr','sourceBundle':data['sourceBundle'],'sourceBundleSHA256':data['sourceBundleSHA256'],'sourceAssetSHA256':data['sha256'],'records':records,'clips':clips,'format':'Native decoded PCM16 WAV; unchanged gain, sample rate, channel count and duration; original event scalar fields retained without invented interpretations.'}
(HERE/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({'clips':len(clips),'bytes':sum(c['bytes']for c in clips.values()),'names':sorted(clips)},ensure_ascii=False))
