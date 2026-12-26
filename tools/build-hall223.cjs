'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..'),tag=process.argv[2];
assert(/^u[1-9][0-9]*$/.test(tag));
const read=f=>fs.readFileSync(path.join(root,f)),hash=f=>W.sha(read(f)),json=f=>JSON.parse(read(f)),encode=a=>Buffer.from(JSON.stringify(a,null,2)+'\n');
function fresh(f,bytes){const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes,{flag:'wx'})}
const parent={version:'2.0.13',source:'docs/releases/UI-221-u6-source.json',sourceSHA256:'7d41e59d74f83f4381a52ff1f50591bc0db7856aec96cd3e5a1b5181d0ce5bd4',inventory:'docs/releases/UI-221-u6-files.json',inventorySHA256:'d788f3ca93aa6d76b176ec6abe3a4a8255f02e74e0f1f62bfdaa0070a06c8b61'};
const base=json(parent.source),ctx=W.context(root,parent);
W.verifyGame(path.join(root,base.game),ctx,{full:true});
const local='.local/ui221',game=local+'/'+tag+'/game',prefix='docs/releases/UI-223-'+tag;
const sourceText=file=>read(base.game+'/'+file).toString(),original=sourceText('assets/'+base.runtime);
const ui=require('../art-source/hall223/install.cjs');
const art=['install.cjs',...ui.files].map(k=>'art-source/hall223/'+k);
const song=read('art-source/hall223/return-of-light.ogg'),ogg=W.sha(song)+'.ogg';
const runtime=ui.runtime(original,ogg);
new vm.Script(runtime);
const runtimeSHA256=W.sha(runtime),name='ui221-'+tag+'-'+runtimeSHA256.slice(0,16)+'.js',boot='ui221-bootstrap-'+tag+'.js';
const replace=t=>t.replaceAll(base.runtime,name).replaceAll(base.bootstrap,boot);
let html=ui.html(replace(sourceText('moba_single.html'))).replace(/<title>[^<]*<\/title>/,'<title>灰烬交汇 · PRTS 终端（本地审核预览，未正式发布）</title>');
const updates={['assets/'+ogg]:song,'PRTS地图编辑器.html':Buffer.from(ui.editor(sourceText('PRTS地图编辑器.html'))),'moba_single.html':Buffer.from(html),['assets/'+name]:Buffer.from(runtime),['assets/'+boot]:Buffer.from(replace(sourceText('assets/'+base.bootstrap)))};
const files={...ctx.inventory.files},manifest=JSON.parse(sourceText('assets-manifest.json'));
for(const n of [base.runtime,base.bootstrap]){delete manifest[n];delete files['assets/'+n]}
manifest[ogg]={mime:'audio/ogg',bytes:song.length,sha256:W.sha(song)};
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
const inputs=['tools/build-hall223.cjs','tools/start-ui221.cjs','tools/play-ui221.cjs',...art];
const meta={schema:1,version:base.version,build:base.build,previewId:'UI-223',menuSong:ogg,preview:true,formalRelease:false,mutableDevelopment:false,createdAt:new Date().toISOString(),
 game,runtime:name,runtimeSHA256,bootstrap:boot,coreSHA256:base.coreSHA256,configSHA256:base.configSHA256,
 roots:Object.fromEntries(Object.keys(base.roots).map(n=>[n,files[n]])),mapSHA256:base.mapSHA256,solidsSHA256:base.solidsSHA256,capability:base.capability,
 assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((sum,a)=>sum+a.bytes,0),fileInventorySHA256:hash(inv),inherited:parent,
 sourceBuildInputs:Object.fromEntries(inputs.map(n=>[n,hash(n)])),mapArt:{id:'laterano216',name:'拉特兰·天律长廊 1V1',parent:'prts-duel149h',layoutChanged:false,duelSHA256:W.sha(JSON.stringify(duel)),duelSolidsSHA256:W.sha(JSON.stringify(duel.solids23))}};
fresh(source,encode(meta));
const entry={version:meta.version,source,sourceSHA256:hash(source),inventory:inv,inventorySHA256:hash(inv)};
W.verifyGame(path.join(root,game),W.context(root,entry),{full:true});
const mapArtId='laterano216',result={...entry,preview:true,formalRelease:false,tag,game,mapArtId,fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(meta.roots),'assets/'+ogg,'assets/'+name,'assets/'+boot].map(n=>[n,files[n].sha256]))};
fresh(local+'/'+tag+'.json',encode(result));fresh('reports/ui221/build-'+tag+'.json',encode(result));
console.log('Verified',game,runtimeSHA256,mapArtId);
