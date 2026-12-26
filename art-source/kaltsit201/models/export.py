"""Select original Kal'tsit and her traditional beast summon; no game writes."""
from pathlib import Path
import sys, json, hashlib, io

REPO=Path(__file__).resolve().parents[3]
OUT=REPO/'art-source/kaltsit201'
sys.path.insert(0,str(REPO/'tools'))
import ark_spine_export as ark
from UnityPy.classes import PPtr

sha=lambda b:hashlib.sha256(b).hexdigest()
def identity(o):return {'cab':o.assets_file.name,'pathID':str(o.path_id),'rawObjectSHA256':sha(o.get_raw_data())}
def deref(o,p):return PPtr(m_FileID=p['m_FileID'],m_PathID=p['m_PathID'],assetsfile=o.assets_file).deref()
def rawtext(o):
 b=o.read().m_Script
 return bytes(b) if isinstance(b,(bytes,bytearray)) else b.encode('utf-8','surrogateescape')
def put(rel,b,**meta):
 p=OUT/rel;p.parent.mkdir(parents=True,exist_ok=True)
 if p.exists() and p.read_bytes()!=b:raise RuntimeError('refuse overwrite differing asset '+str(p))
 if not p.exists():p.write_bytes(b)
 return {'source':p.relative_to(OUT).as_posix(),'file':sha(b)+p.suffix,'bytes':len(b),'sha256':sha(b),**meta}
def png(rel,im,**meta):
 s=io.BytesIO();im.save(s,format='PNG');return put(rel,s.getvalue(),width=im.width,height=im.height,**meta)
def source(rel):
 p=ark.ROOT/rel;return {'bundle':rel,'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())}
def write(rel,data):
 p=OUT/rel;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

result={'hero':'kaltsit','operatorKey':'char_003_kalts','petKey':'token_10002_kalts_mon3tr','sources':[],'models':{},'images':{},'icons':{},'warnings':[]}
for rel,variants in [
 ('chararts/char_003_kalts.ab', [('battle',-2852295572820630362),('battleBack',404639998535887225),('walk',4425262923992489081)]),
 ('pkgrps/btl_pfb_tokens_0.ab',[('petBattle',-8518927576819512798)])]:
 env=ark.UnityPy.load(str(ark.ROOT/rel));objs={o.path_id:o for o in env.objects};result['sources'].append(source(rel))
 for label,pid in variants:
  sd=objs[pid];d=sd.read_typetree();sk=deref(sd,d['skeletonJSON']);aa=deref(sd,d['atlasAssets'][0]);ad=aa.read_typetree();at=deref(aa,ad['atlasFile']);mat=deref(aa,ad['materials'][0]);md=mat.read_typetree();te=dict(md['m_SavedProperties']['m_TexEnvs']);rgb=deref(mat,te['_MainTex']['m_Texture']);im=rgb.read().image.convert('RGBA')
  stem=sk.read().m_Name.removesuffix('.skel');folder='models/'+label+'/'
  row={'nativeScale':d.get('scale'),'skeletonData':identity(sd),'material':identity(mat),'sourceBundle':rel,
    'skel':put(folder+stem+'.skel',rawtext(sk),native=identity(sk)),
    'atlas':put(folder+stem+'.atlas',rawtext(at),native=identity(at))}
  ap=te.get('_AlphaTex',{}).get('m_Texture',{})
  if ap.get('m_PathID'):
   alpha=deref(mat,ap);mask=alpha.read().image.getchannel('R')
   assert mask.size==im.size
   im.putalpha(mask);row['splitAlpha']={'rgb':identity(rgb),'alpha':identity(alpha),'channel':'R','decoder':'Original RGB plus material-bound original _AlphaTex R channel; native UV unchanged'}
  row['png']=png(folder+stem+'.png',im,native=identity(rgb),alphaBounds=list(im.getchannel('A').getbbox()))
  result['models'][label]=row
 if rel.startswith('chararts'):
  # Original 1024 portrait canvas; preserve exact native canvas, no synthetic crop.
  color=objs[-4557090009107211918];alpha=objs[930449487701194298];im=color.read().image.convert('RGBA');im.putalpha(alpha.read().image.getchannel('R'))
  result['images']['portrait']=png('assets/portrait-card.png',im,native=identity(color),alphaNative=identity(alpha),sourceBundle=rel,alphaBounds=list(im.getchannel('A').getbbox()))

for rel,names in [('spritepack/skill_icons_0.ab',{'skill_icon_skchr_kalts_1':'Q','skill_icon_skchr_kalts_2':'E','skill_icon_skchr_kalts_3':'R'}),('spritepack/ui_char_avatar_8.ab',{'char_003_kalts':'avatar'})]:
 env=ark.UnityPy.load(str(ark.ROOT/rel));result['sources'].append(source(rel))
 for o in env.objects:
  if o.type.name!='Sprite':continue
  d=o.read()
  if d.m_Name not in names:continue
  label=names[d.m_Name];entry=png('assets/'+('icon-'+label if label in 'QER' else label)+'.png',d.image,native=identity(o),sourceBundle=rel,nativeName=d.m_Name)
  (result['icons'] if label in 'QER' else result['images'])[label]=entry
assert set(result['icons'])==set('QER') and set(result['images'])=={'avatar','portrait'}
result['models']['petWalk']={'reuse':'petBattle','independentInstance':True,'warning':'The native summon has no authored movement until animation audit; must not substitute humanoid Mon3tr.'}
write('models/source-manifest.json',result)
copies=[]
for row in result['models'].values():
 for k in ('skel','atlas','png'):
  if k in row:copies.append(row[k])
copies+=list(result['images'].values())+list(result['icons'].values())
for c in copies:c['mime']={'.png':'image/png','.atlas':'text/plain','.skel':'application/octet-stream'}[Path(c['file']).suffix]
write('runtime-copy-list.json',{'baseDirectory':'.','copyList':[{k:c[k] for k in ('source','file','bytes','sha256','mime')} for c in copies]})
print(json.dumps({'models':list(result['models']),'images':list(result['images']),'icons':list(result['icons']),'files':len(copies),'runtimeBytes':sum(c['bytes'] for c in copies)},ensure_ascii=False))
