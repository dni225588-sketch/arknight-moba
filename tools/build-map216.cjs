'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..'),tag=process.argv[2];
assert(/^b[1-9][0-9]*$/.test(tag));
const read=f=>fs.readFileSync(path.join(root,f)),hash=f=>W.sha(read(f)),json=f=>JSON.parse(read(f)),encode=a=>Buffer.from(JSON.stringify(a,null,2)+'\n');
function fresh(f,bytes){const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes,{flag:'wx'})}
const src='docs/releases/2.0.13-source.json',inventory='docs/releases/2.0.13-files.json',base=json(src);
const parent={version:'2.0.13',source:src,inventory,sourceSHA256:'a345de4f23f961e83badba29a354ef2ed0b341268dc003828a1373e11a857545',inventorySHA256:'4b1d00e57673759fc4bb2bfd38938d03b3477997d08e4e16a7f1eb02ef94b94c'};
const ctx=W.context(root,parent);W.verifyGame(path.join(root,base.game),ctx,{full:true});
const local='.local/map216',game=local+'/'+tag+'/game',prefix='docs/releases/MAP-216-'+tag;
const draft=local+'/maps/自定义_sanctuary-forest-185.json',mapFileSHA256=hash(draft);
const layout='art-source/map216/layout.cjs',art='art-source/map216/tide-art.js';
assert.deepEqual(require(path.join(root,layout))(),json(draft),'Stored draft and authored map differ');
assert(!fs.existsSync(path.join(root,local,tag)),'Use a new tag for each build');
const sourceText=file=>read(base.game+'/'+file).toString();
const original=sourceText('assets/'+base.runtime),layer=read(art).toString();
const start='function buildArena160(){',end='collisionAndLayoutUnchanged:true};buildBrush9();arenaReleaseFountains161();buildFountains18();';
const insert='\n/* MAP216 START */\n'+layer+'\n/* MAP216 END */\n',tail='if(MAP.tide216===true)tideArt216(root);';
for(const anchor of [start,end])assert.equal(original.split(anchor).length,2,anchor);
const card='function mapMini17(m){', branch='if(m.tide216===true)return tideMini216(m);';assert.equal(original.split(card).length,2);
const runtime=original.replace(card,card+branch).replace(start,()=>insert+start).replace(end,()=>end+tail);
assert.equal(runtime.replace(card+branch,card).replace(insert,'').replace(end+tail,end),original);new vm.Script(runtime);
const runtimeSHA256=W.sha(runtime),name='map216-'+tag+'-'+runtimeSHA256.slice(0,16)+'.js',boot='map216-bootstrap-'+tag+'.js';
const replace=t=>t.replaceAll(base.runtime,name).replaceAll(base.bootstrap,boot);
let html=replace(sourceText('moba_single.html')).replace(/<title>[^<]*<\/title>/,'<title>灰烬交汇 · 镜潮水庭（本地审核预览，未正式发布）</title><meta name="ark-preview" content="MAP-216">');
const updates={'moba_single.html':Buffer.from(html),['assets/'+name]:Buffer.from(runtime),['assets/'+boot]:Buffer.from(replace(sourceText('assets/'+base.bootstrap)))};
const files={...ctx.inventory.files},manifest=JSON.parse(sourceText('assets-manifest.json'));
for(const n of [base.runtime,base.bootstrap]){delete manifest[n];delete files['assets/'+n]}
for(const n of [name,boot]){let buf=updates['assets/'+n];manifest[n]={mime:'text/javascript',bytes:buf.length,sha256:W.sha(buf)}}
updates['assets-manifest.json']=Buffer.from(JSON.stringify(manifest)+'\n');
for(const [f,b] of Object.entries(updates))files[f]={bytes:b.length,sha256:W.sha(b)};
fresh(local+'/'+tag+'/map.json',read(draft));fs.mkdirSync(path.join(root,game,'assets'),{recursive:true});
for(const file of Object.keys(files)){
 const dest=path.join(root,game,file);
 if(updates[file])fs.writeFileSync(dest,updates[file],{flag:'wx'});
 else if(file.startsWith('assets/'))fs.linkSync(path.join(root,base.game,file),dest);
 else fs.copyFileSync(path.join(root,base.game,file),dest,fs.constants.COPYFILE_EXCL);
}
const inv=prefix+'-files.json',source=prefix+'-source.json';fresh(inv,encode({...ctx.inventory,runtimeSHA256,files}));
const inputs=['tools/build-map216.cjs','tools/start-map216.cjs',layout,art];
const meta={schema:1,version:base.version,build:base.build,previewId:'MAP-216',preview:true,formalRelease:false,mutableDevelopment:false,createdAt:new Date().toISOString(),
 game,runtime:name,runtimeSHA256,bootstrap:boot,coreSHA256:base.coreSHA256,configSHA256:base.configSHA256,
 roots:Object.fromEntries(Object.keys(base.roots).map(n=>[n,files[n]])),mapSHA256:base.mapSHA256,solidsSHA256:base.solidsSHA256,capability:base.capability,
 assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((sum,a)=>sum+a.bytes,0),fileInventorySHA256:hash(inv),inherited:parent,
 sourceBuildInputs:Object.fromEntries(inputs.map(n=>[n,hash(n)])),customMap:{id:json(draft).id,name:json(draft).name,mapFileSHA256,storage:'isolated native map studio',file:local+'/'+tag+'/map.json'}};
fresh(source,encode(meta));
const entry={version:meta.version,source,sourceSHA256:hash(source),inventory:inv,inventorySHA256:hash(inv)};
W.verifyGame(path.join(root,game),W.context(root,entry),{full:true});
const result={...entry,preview:true,formalRelease:false,tag,game,mapFileSHA256,fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(meta.roots),'assets/'+name,'assets/'+boot].map(n=>[n,files[n].sha256]))};
fresh(local+'/'+tag+'.json',encode(result));fs.writeFileSync(path.join(root,local,'current.json'),encode(result));fresh('reports/map216/build-'+tag+'.json',encode(result));
console.log('Verified',game,runtimeSHA256,mapFileSHA256);

