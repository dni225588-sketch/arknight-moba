"""Export exactly the official operator's three linked Spine rigs; never writes game files."""
from pathlib import Path
import hashlib, io, json, sys

ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'tools'))
import ark_spine_export as ark
ark.GROUP='chararts'
bundle,env=ark.bundle('char_4247_oxi')
objs={o.path_id:o for o in env.objects}
out=ROOT/'art-source'/'talulah202'/'assets'/'model'
variants={
 'front':{'skel':1051924765168633503,'atlas':5734724175171960754,'texture':6946321491587947286,'size':(376,376),'stem':'char_4247_oxi'},
 'back':{'skel':-3602322103028235342,'atlas':7325718751224121216,'texture':7349144425881103426,'size':(340,340),'stem':'char_4247_oxi'},
 'walk':{'skel':-2822038437173947136,'atlas':5984923459221248598,'texture':4146434798831565915,'size':(936,936),'stem':'build_char_4247_oxi'},
}
def sha(v):return hashlib.sha256(v).hexdigest()
def textbytes(obj):
 v=obj.read().m_Script
 return bytes(v) if isinstance(v,(bytes,bytearray)) else v.encode('utf-8','surrogateescape')
def write_checked(file,data):
 file.parent.mkdir(parents=True,exist_ok=True)
 if file.exists() and file.read_bytes()!=data:raise RuntimeError('refusing to overwrite different candidate file: '+str(file))
 if not file.exists():file.write_bytes(data)
 return {'file':str(file.relative_to(ROOT)),'bytes':len(data),'sha256':sha(data)}
out_rows={}
for name,v in variants.items():
 skel=textbytes(objs[v['skel']]); atlas=textbytes(objs[v['atlas']]); img=objs[v['texture']].read().image
 if b'3.8.99' not in skel[:128] or img.size!=v['size']:raise RuntimeError('unexpected skeleton or texture dimensions '+name)
 if (v['stem']+'.png').encode() not in atlas[:120]:raise RuntimeError('atlas/texture name mismatch '+name)
 png=io.BytesIO();img.save(png,format='PNG'); target=out/name
 out_rows[name]={'pathIDs':{k:str(v[k]) for k in ('skel','atlas','texture')},'imageSize':list(img.size),'imageMode':img.mode,'sourceObjectSHA256':{k:sha(objs[v[k]].get_raw_data()) for k in ('skel','atlas','texture')},'files':{k:write_checked(target/(v['stem']+ext),data) for k,ext,data in [('skel','.skel',skel),('atlas','.atlas',atlas),('texture','.png',png.getvalue())]}}
manifest={'sourceBundle':str(bundle),'sourceBundleSHA256':sha(bundle.read_bytes()),'compression':'lz4ak','spineVersion':'3.8.99','originalPathsAndIDs':True,'variants':out_rows,'warning':'Operator FX, animation timing and visual alignment remain to be validated. Input bundle is never modified.'}
encoded=(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode();write_checked(out/'source-manifest.json',encoded)
print(json.dumps({'source':str(bundle),'variants':list(out_rows),'out':str(out)},ensure_ascii=False))
