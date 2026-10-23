'use strict';
// Compare against the actual linked runtime at the start of the 186 art work.
// The older Git baseline predates independent character/HUD changes and must
// not be used to overwrite those contributions.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),game=path.join(root,'game');
const {packedChurch186}=require('./prepare-church186.cjs');
const allowJian=process.argv.includes('--allow-jian');
const snapshot=process.argv.slice(2).find(x=>!x.startsWith('--'))||'D:/CodexBuild/map-archives/2026-10-23-before-church186';
const read=(base,file)=>fs.readFileSync(path.join(base,file));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const inventory=JSON.parse(read(snapshot,'SHA256-MANIFEST.json'));
for(const row of inventory)assert.equal(sha(read(snapshot,row.path)),row.sha256,'Restoration snapshot changed: '+row.path);
const oldHTML=read(snapshot,'game/moba_single.html').toString(),html=read(game,'moba_single.html').toString();
const script=s=>s.match(/assets\/(runtime-05-[^"']+\.js)/)[1];
const oldName=script(oldHTML),name=script(html),before=read(snapshot,'game/assets/'+oldName).toString(),after=read(game,'assets/'+name).toString();
const extension=/\/\/ SANCTUARY183_BEGIN[\s\S]*?\/\/ SANCTUARY183_END/g;
assert.equal([...after.matchAll(extension)].length,1,'Exactly one visual extension');
function withoutJian(source,client){
  if(!allowJian)return source;
  const u=require('./jian186-patch-utils.cjs');
  if(client){const patch=require('./patch-jian186-client.cjs');source=patch.replaceModels(patch.replaceClient(source,''),'');}
  const range=u.installerRange(source,client?'JIAN186_CORE':'JIAN186_HERO');
  return range?source.slice(0,range.at)+source.slice(range.end):source;
}
assert.equal(sha(withoutJian(after.replace(extension,''),true)),sha(withoutJian(before.replace(extension,''),true)),'Existing combat, other characters and HUD code must remain byte-identical');
assert.equal(html.replaceAll(name,oldName),oldHTML,'Only linked art runtime may change in entry page');
const unchanged=[];
for(const row of inventory.filter(x=>x.path.replaceAll('\\','/').startsWith('game/'))){
  const relative=row.path.slice(5).replaceAll('\\','/');
  if(['moba_single.html','assets-manifest.json','assets/'+oldName].includes(relative))continue;
  if(allowJian&&relative==='lan-core.cjs'){
    assert.equal(withoutJian(read(game,relative).toString(),false),withoutJian(read(snapshot,row.path).toString(),false),'Non-Jian server code changed');unchanged.push(relative);continue;
  }
  if(allowJian&&relative==='lan-config.json'){
    const a=JSON.parse(read(game,relative)),b=JSON.parse(read(snapshot,row.path));
    assert.deepEqual(a.heroes.jian,require('./add-jian186.cjs').HERO,'Installed Jian config differs from declared source');
    delete a.heroes.jian;delete b.heroes.jian;assert.deepEqual(a,b,'Non-Jian configuration changed');unchanged.push(relative);continue;
  }
  assert.equal(sha(read(game,relative)),row.sha256,'Preserved game file changed: '+relative);unchanged.push(relative);
}
for(const file of ['lan-config.json','lan-core.cjs','lan-server.cjs','editor-map.js','PRTS地图编辑器.html'])assert(unchanged.includes(file),'Required preserved file absent from audit: '+file);
const oldManifest=JSON.parse(read(snapshot,'game/assets-manifest.json')),manifest=JSON.parse(read(game,'assets-manifest.json'));
for(const [key,value] of Object.entries(oldManifest))if(key!==oldName)assert.deepEqual(manifest[key],value,'Existing asset manifest record changed: '+key);
const nativeFiles=['church-candidates.json','TX_church_A.png','TX_church_N.png','TX_church_M.png'];
const declared=nativeFiles.map(file=>{const bytes=file==='church-candidates.json'?packedChurch186(root).bytes:read(root,'art-source/church186/native/'+file);return {file,asset:sha(bytes)+path.extname(file),bytes:bytes.length};});
const allowed=new Set([name,...declared.map(x=>x.asset)]);
const jianWalk=[];
if(allowJian){
  const meta=JSON.parse(read(root,'heroes/jian186-assets.json'));
  if(meta.walk)for(const key of ['skel','atlas','png']){
    const entry=meta.walk[key];assert(entry&&/^[a-f0-9]{64}\.(skel|atlas|png)$/.test(entry.file),'Invalid declared Jian walk asset');
    const bytes=read(game,'assets/'+entry.file);assert.equal(sha(bytes),entry.file.split('.')[0]);assert.equal(bytes.length,entry.bytes);
    assert.equal(manifest[entry.file]?.bytes,bytes.length);allowed.add(entry.file);jianWalk.push({type:key,asset:entry.file,bytes:bytes.length});
  }
}
for(const key of Object.keys(manifest))if(!(key in oldManifest))assert(allowed.has(key),'Undeclared asset added: '+key);
for(const item of declared){assert(manifest[item.asset],'Native asset absent from manifest: '+item.file);assert.equal(sha(read(game,'assets/'+item.asset)),item.asset.split('.')[0]);assert.equal(manifest[item.asset].bytes,item.bytes);}
for(const file of ['resources.js','walls.js'])assert(after.includes(read(root,'art-source/church186/'+file).toString().split('\n')[0]),'Native module missing: '+file);
const report={passed:true,baseline:snapshot,baselineRuntime:oldName,runtime:name,runtimeSHA256:sha(after),auditedGameFiles:unchanged.length,authorizedJianBlocks:allowJian,existingCombatOtherCharactersHUDUnchanged:true,mapCollisionAndNonJianServerEditorUnchanged:true,existingAssetsPreserved:true,nativeAssets:declared,jianWalkAssets:jianWalk,scope:'Art delta against actual pre-186 local snapshot; --allow-jian additionally permits only explicitly bounded Jian blocks, its one hero config and declared original walk assets. Visual quality, installed Jian checks and WebGL lifecycle are separate.'};
fs.mkdirSync(path.join(root,'reports/sanctuary'),{recursive:true});fs.writeFileSync(path.join(root,'reports/sanctuary/church186-scope.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
