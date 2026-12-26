'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..'),tag=process.argv[2];
assert(/^c[1-9][0-9]*$/.test(tag));
const read=f=>fs.readFileSync(path.join(root,f)),hash=f=>W.sha(read(f)),json=f=>JSON.parse(read(f)),encode=a=>Buffer.from(JSON.stringify(a,null,2)+'\n');
function fresh(f,bytes){const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes,{flag:'wx'})}
const src='docs/releases/2.0.13-source.json',inventory='docs/releases/2.0.13-files.json',base=json(src);
const parent={version:'2.0.13',source:src,inventory,sourceSHA256:'a345de4f23f961e83badba29a354ef2ed0b341268dc003828a1373e11a857545',inventorySHA256:'4b1d00e57673759fc4bb2bfd38938d03b3477997d08e4e16a7f1eb02ef94b94c'};
const ctx=W.context(root,parent);W.verifyGame(path.join(root,base.game),ctx,{full:true});
const local='.local/crown216',game=local+'/'+tag+'/game',prefix='docs/releases/MAP-216-'+tag;
const sourceText=file=>read(base.game+'/'+file).toString(),original=sourceText('assets/'+base.runtime);
const art=['terrain','canopy','shrines','banks','crags','island','clouds','highland','thresholds','towers'].map(k=>'art-source/map216/'+k+'.js');
const code=art.map(f=>read(f).toString()).join('\n');
const edits=[
 ['function sentinelInstance183(team) {', 'function sentinelInstance183(team, inner = false) {'],
 ['  const result = sentinelInstance183(team);','  const result = sentinelInstance183(team, inner);'],
 [`  for (const low of [false, true]) {
    const lod = low || mobile ? 'low' : 'high';
    model.lods[lod].geometries.forEach((part, index) => {
      const mesh = new THREE.Mesh(sentinelGeometry183(lod, index), sentinelMaterial183(part.material, team));`,
  `  if (crownActive216(MAP)) {
    crownTower216(g, nodes, parts, team, inner, mobile);
  } else for (const low of [false, true]) {
    const lod = low || mobile ? 'low' : 'high';
    model.lods[lod].geometries.forEach((part, index) => {
      const mesh = new THREE.Mesh(sentinelGeometry183(lod, index), sentinelMaterial183(part.material, team));`],
 ["color:inherit;background:var(--panel,#eef2ee);border:1px solid currentColor;border-radius:2px';","color:#143231;background:#f2f5ec;border:1px solid #7d928a;border-radius:2px;color-scheme:light';"],
 ['  cityQuietPavingInk188(regions, boxes);', '  cityQuietPavingInk188(regions, boxes); if(crownActive216(MAP)){const a=CITY_SURFACES187.canvas;crownInlay216(a.getContext(\'2d\'),MAP,a.width);CITY_SURFACES187.texture.needsUpdate=true;}'],
 ['const profiles = Object.freeze({\n    verdant184:', "const profiles = Object.freeze({\n    ...(MAP.id==='sanctuary-forest-185' && MAP.layout185 ? {crown216:Object.freeze({id:'crown216',label:'云冠圣庭 · 自然圣城',description:'青石城门、日月祭坛与悬空云崖。沿用圣堂遗迹的路线与规则。'})}:{}),\n    verdant184:"],
 ["isNew: () => active === 'verdant184',","isNew: () => active === 'verdant184' || active === 'crown216',"],
 ['function cityPaintSurfaces187(map) {',code+'\nfunction cityPaintSurfaces187(map) {'],
 ['  mapArt001Gardens(ctx, map);','  if(crownActive216(map)) gardenFloor216(ctx,map); else mapArt001Gardens(ctx, map);'],
 ['function sanctuaryColumnWall183(root, w) {', `function sanctuaryColumnWall183(root, w) {
  if (crownActive216(MAP) && crownHighlandWall216(w)) {
    arenaWallHeight163(w, w.points[0].x, w.points[0].z);
    arenaWallAO162(root, w.points, 2.5);
    return true;
  }`],
 ['  installSanctuaryWalls001(root);','  installSanctuaryWalls001(root);\n  if(crownActive216(MAP) && !root.userData.crown216) crown216(root);'],
 ["{shallow:'#729b8c',middle:'#326f72',deep:'#214e59',foam:'#b7d1c2',silt:'#596f58',sky:'#699899'}","(crownActive216(MAP)?{shallow:'#609d8a',middle:'#16777e',deep:'#103e56',foam:'#90c5b0',silt:'#709f7c',sky:'#87bbcf'}:{shallow:'#729b8c',middle:'#326f72',deep:'#214e59',foam:'#b7d1c2',silt:'#596f58',sky:'#699899'})"]
];
let runtime=original;
for(const [a,b] of edits){assert.equal(runtime.split(a).length,2,a.slice(0,90));runtime=runtime.replace(a,()=>b)}
let undo=runtime;for(const [a,b] of edits.slice().reverse())undo=undo.replace(b,()=>a);
assert(undo===original,'non reversible patch');new vm.Script(runtime);
const runtimeSHA256=W.sha(runtime),name='crown216-'+tag+'-'+runtimeSHA256.slice(0,16)+'.js',boot='crown216-bootstrap-'+tag+'.js';
const replace=t=>t.replaceAll(base.runtime,name).replaceAll(base.bootstrap,boot);
let html=replace(sourceText('moba_single.html')).replace(/<title>[^<]*<\/title>/,'<title>灰烬交汇 · 云冠圣庭（本地审核预览，未正式发布）</title><meta name="ark-preview" content="MAP-216">');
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
const inputs=['tools/build-crown216.cjs','tools/start-crown216.cjs','tools/play-crown216.cjs',...art];
const meta={schema:1,version:base.version,build:base.build,previewId:'MAP-216',preview:true,formalRelease:false,mutableDevelopment:false,createdAt:new Date().toISOString(),
 game,runtime:name,runtimeSHA256,bootstrap:boot,coreSHA256:base.coreSHA256,configSHA256:base.configSHA256,
 roots:Object.fromEntries(Object.keys(base.roots).map(n=>[n,files[n]])),mapSHA256:base.mapSHA256,solidsSHA256:base.solidsSHA256,capability:base.capability,
 assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((sum,a)=>sum+a.bytes,0),fileInventorySHA256:hash(inv),inherited:parent,
 sourceBuildInputs:Object.fromEntries(inputs.map(n=>[n,hash(n)])),mapArt:{id:'crown216',name:'云冠圣庭',parent:'sanctuary-forest-185',layoutChanged:false}};
fresh(source,encode(meta));
const entry={version:meta.version,source,sourceSHA256:hash(source),inventory:inv,inventorySHA256:hash(inv)};
W.verifyGame(path.join(root,game),W.context(root,entry),{full:true});
const mapArtId='crown216',result={...entry,preview:true,formalRelease:false,tag,game,mapArtId,fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(meta.roots),'assets/'+name,'assets/'+boot].map(n=>[n,files[n].sha256]))};
fresh(local+'/'+tag+'.json',encode(result));fs.writeFileSync(path.join(root,local,'current.json'),encode(result));fresh('reports/crown216/build-'+tag+'.json',encode(result));
console.log('Verified',game,runtimeSHA256,mapArtId);

