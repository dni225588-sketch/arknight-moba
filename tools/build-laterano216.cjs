'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..'),tag=process.argv[2];
assert(/^l[1-9][0-9]*$/.test(tag));
const read=f=>fs.readFileSync(path.join(root,f)),hash=f=>W.sha(read(f)),json=f=>JSON.parse(read(f)),encode=a=>Buffer.from(JSON.stringify(a,null,2)+'\n');
function fresh(f,bytes){const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes,{flag:'wx'})}
const parent={version:'2.0.13',source:'docs/releases/MAP-216-c12-source.json',inventory:'docs/releases/MAP-216-c12-files.json',sourceSHA256:'5b94c817801709d78d14dd5043778602fda3bdf5a5b7770dd50014724ca99b7f',inventorySHA256:'22a9956b1a0e7e7b7cf86b40127afa8cebd359b108321bf0c3e4c76fbffd06d9'};
const base=json(parent.source),ctx=W.context(root,parent);
W.verifyGame(path.join(root,base.game),ctx,{full:true});
const local='.local/laterano216',game=local+'/'+tag+'/game',prefix='docs/releases/MAP-216-'+tag;
const sourceText=file=>read(base.game+'/'+file).toString(),original=sourceText('assets/'+base.runtime);
const art=['skyline','gardens','sanctum','paving','canal','rose','pits','laterano'].map(k=>'art-source/map216/laterano/'+k+'.js');
const code=art.map(f=>read(f).toString()).join('\n');
const edits=[
 ["if(!objective)continue;const g=heroFacility179(key,'N');","if(!objective || (crownActive216(MAP)&&lateranoActive216()))continue;const g=heroFacility179(key,'N');"],
 ["tile(1,'crescent',moon,8.85,lunar);","if(lateranoActive216())tile(1,'codex',moon,8.10,()=>lateranoRose216(c,true));else tile(1,'crescent',moon,8.85,lunar);"],
 ["tile(2,'sunburst',sun,9.08,solar);","if(lateranoActive216())tile(2,'matins',sun,8.10,()=>lateranoRose216(c,false));else tile(2,'sunburst',sun,9.08,solar);"],
 ["{crown216:Object.freeze({id:'crown216'", "{laterano216:Object.freeze({id:'laterano216',label:'拉特兰 · 圣城之巅',description:'高架拱廊、柏树庭园与金顶钟楼。沿用圣堂遗迹的路线和规则。'}),crown216:Object.freeze({id:'crown216'"],
 ["isNew: () => active === 'verdant184' || active === 'crown216',","isNew: () => active === 'verdant184' || active === 'crown216' || active === 'laterano216',"],
 ["&& !!map.layout185 && MAP_ART184.active==='crown216';","&& !!map.layout185 && (MAP_ART184.active==='crown216'||lateranoActive216());"],
 ['function crown216(root){',code+'\nfunction crown216(root){\n  if(lateranoActive216())return lateranoScene216(root);'],
 ["if(crownActive216(map)) gardenFloor216(ctx,map); else mapArt001Gardens(ctx, map);","if(crownActive216(map)&&lateranoActive216()) lateranoFloor216(ctx,map); else if(crownActive216(map)) gardenFloor216(ctx,map); else mapArt001Gardens(ctx, map);"],
 ["crownInlay216(a.getContext('2d'),MAP,a.width);","if(lateranoActive216())lateranoInlay216(a.getContext('2d'),MAP,a.width);else crownInlay216(a.getContext('2d'),MAP,a.width);"],
 ["(crownActive216(MAP)?{shallow:'#609d8a'","(lateranoActive216()?{shallow:'#68c2b6',middle:'#24899b',deep:'#134966',foam:'#c3e6d7',silt:'#85baab',sky:'#99c7e2'}:crownActive216(MAP)?{shallow:'#609d8a'"],
 ["if(crownActive216(MAP) && !root.userData.crown216) crown216(root);","if(crownActive216(MAP) && !root.userData.crown216 && !root.userData.laterano216) crown216(root);"]
];
let runtime=original;
for(const [a,b] of edits){assert.equal(runtime.split(a).length,2,a.slice(0,90));runtime=runtime.replace(a,()=>b)}
let undo=runtime;for(const [a,b] of edits.slice().reverse())undo=undo.replace(b,()=>a);
assert(undo===original,'non reversible patch');new vm.Script(runtime);
const runtimeSHA256=W.sha(runtime),name='laterano216-'+tag+'-'+runtimeSHA256.slice(0,16)+'.js',boot='laterano216-bootstrap-'+tag+'.js';
const replace=t=>t.replaceAll(base.runtime,name).replaceAll(base.bootstrap,boot);
let html=replace(sourceText('moba_single.html')).replace(/<title>[^<]*<\/title>/,'<title>灰烬交汇 · 拉特兰·圣城之巅（本地审核预览，未正式发布）</title>');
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
const inputs=['tools/build-laterano216.cjs','tools/start-laterano216.cjs','tools/play-laterano216.cjs',...art];
const meta={schema:1,version:base.version,build:base.build,previewId:'MAP-216',preview:true,formalRelease:false,mutableDevelopment:false,createdAt:new Date().toISOString(),
 game,runtime:name,runtimeSHA256,bootstrap:boot,coreSHA256:base.coreSHA256,configSHA256:base.configSHA256,
 roots:Object.fromEntries(Object.keys(base.roots).map(n=>[n,files[n]])),mapSHA256:base.mapSHA256,solidsSHA256:base.solidsSHA256,capability:base.capability,
 assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((sum,a)=>sum+a.bytes,0),fileInventorySHA256:hash(inv),inherited:parent,
 sourceBuildInputs:Object.fromEntries(inputs.map(n=>[n,hash(n)])),mapArt:{id:'laterano216',name:'拉特兰·圣城之巅',parent:'sanctuary-forest-185',layoutChanged:false}};
fresh(source,encode(meta));
const entry={version:meta.version,source,sourceSHA256:hash(source),inventory:inv,inventorySHA256:hash(inv)};
W.verifyGame(path.join(root,game),W.context(root,entry),{full:true});
const mapArtId='laterano216',result={...entry,preview:true,formalRelease:false,tag,game,mapArtId,fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(meta.roots),'assets/'+name,'assets/'+boot].map(n=>[n,files[n].sha256]))};
fresh(local+'/'+tag+'.json',encode(result));fs.writeFileSync(path.join(root,local,'current.json'),encode(result));fresh('reports/laterano216/build-'+tag+'.json',encode(result));
console.log('Verified',game,runtimeSHA256,mapArtId);

