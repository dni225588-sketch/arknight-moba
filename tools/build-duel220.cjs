'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..'),tag=process.argv[2];
assert(/^d[1-9][0-9]*$/.test(tag));
const read=f=>fs.readFileSync(path.join(root,f)),hash=f=>W.sha(read(f)),json=f=>JSON.parse(read(f)),encode=a=>Buffer.from(JSON.stringify(a,null,2)+'\n');
function fresh(f,bytes){const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes,{flag:'wx'})}
const parent={version:'2.0.13',source:'docs/releases/PERF-218-l7-source.json',sourceSHA256:'9968dd3e9cef913aa42d0935c04328fa5c51b43beece8819209930cae17a5417',inventory:'docs/releases/PERF-218-l7-files.json',inventorySHA256:'d996a68cb7d17dbfa450dda332f938047bdb04b36b72dbb56b93678c069d761b'};
const base=json(parent.source),ctx=W.context(root,parent);
W.verifyGame(path.join(root,base.game),ctx,{full:true});
const local='.local/duel220',game=local+'/'+tag+'/game',prefix='docs/releases/MAP-220-'+tag;
const sourceText=file=>read(base.game+'/'+file).toString(),original=sourceText('assets/'+base.runtime);
const art=['paving','gardens','skycity','chapels','scene'].map(k=>'art-source/map220/'+k+'.js');
const code=art.map(f=>read(f).toString()).join('\n');
const runtime=require('../art-source/map220/patch.cjs')(original,code);
new vm.Script(runtime);
const runtimeSHA256=W.sha(runtime),name='duel220-'+tag+'-'+runtimeSHA256.slice(0,16)+'.js',boot='duel220-bootstrap-'+tag+'.js';
const replace=t=>t.replaceAll(base.runtime,name).replaceAll(base.bootstrap,boot);
let html=replace(sourceText('moba_single.html')).replace(/<title>[^<]*<\/title>/,'<title>灰烬交汇 · 拉特兰·天律长廊 1V1（本地审核预览，未正式发布）</title>');
const updates={'moba_single.html':Buffer.from(html),['assets/'+name]:Buffer.from(runtime),['assets/'+boot]:Buffer.from(replace(sourceText('assets/'+base.bootstrap)))};
const files={...ctx.inventory.files},manifest=JSON.parse(sourceText('assets-manifest.json'));
for(const n of [base.runtime,base.bootstrap]){delete manifest[n];delete files['assets/'+n]}
for(const n of [name,boot]){let buf=updates['assets/'+n];manifest[n]={mime:'text/javascript',bytes:buf.length,sha256:W.sha(buf)}}
updates['assets-manifest.json']=Buffer.from(JSON.stringify(manifest)+'\n');
for(const [f,b] of Object.entries(updates))files[f]={bytes:b.length,sha256:W.sha(b)};
fs.mkdirSync(path.join(root,game,'assets'),{recursive:true});
for(const file of Object.keys(files)){
 const dest=path.join(root,game,file);
 if(updates[file])fs.writeFileSync(dest,updates[file],{flag:'wx'});
 else if(file.startsWith('assets/'))fs.linkSync(path.join(root,base.game,file),dest);
 else fs.copyFileSync(path.join(root,base.game,file),dest,fs.constants.COPYFILE_EXCL);
}
const inv=prefix+'-files.json',source=prefix+'-source.json';fresh(inv,encode({...ctx.inventory,runtimeSHA256,files}));
const duel=JSON.parse(sourceText('lan-config.json')).maps17['prts-duel149h'].map;
const inputs=['tools/build-duel220.cjs','tools/start-duel220.cjs','tools/play-duel220.cjs','art-source/map220/patch.cjs',...art];
const meta={schema:1,version:base.version,build:base.build,previewId:'MAP-220',preview:true,formalRelease:false,mutableDevelopment:false,createdAt:new Date().toISOString(),
 game,runtime:name,runtimeSHA256,bootstrap:boot,coreSHA256:base.coreSHA256,configSHA256:base.configSHA256,
 roots:Object.fromEntries(Object.keys(base.roots).map(n=>[n,files[n]])),mapSHA256:base.mapSHA256,solidsSHA256:base.solidsSHA256,capability:base.capability,
 assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((sum,a)=>sum+a.bytes,0),fileInventorySHA256:hash(inv),inherited:parent,
 sourceBuildInputs:Object.fromEntries(inputs.map(n=>[n,hash(n)])),mapArt:{id:'laterano216',name:'拉特兰·天律长廊 1V1',parent:'prts-duel149h',layoutChanged:false,duelSHA256:W.sha(JSON.stringify(duel)),duelSolidsSHA256:W.sha(JSON.stringify(duel.solids23))}};
fresh(source,encode(meta));
const entry={version:meta.version,source,sourceSHA256:hash(source),inventory:inv,inventorySHA256:hash(inv)};
W.verifyGame(path.join(root,game),W.context(root,entry),{full:true});
const mapArtId='laterano216',result={...entry,preview:true,formalRelease:false,tag,game,mapArtId,fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(meta.roots),'assets/'+name,'assets/'+boot].map(n=>[n,files[n].sha256]))};
fresh(local+'/'+tag+'.json',encode(result));fresh('reports/duel220/build-'+tag+'.json',encode(result));
console.log('Verified',game,runtimeSHA256,mapArtId);
