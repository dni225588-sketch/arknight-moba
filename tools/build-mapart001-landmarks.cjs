'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const W=require('./workflow.cjs'), root=path.resolve(__dirname,'..'), read=file=>fs.readFileSync(path.join(root,file));
const hash=file=>W.fileHash(path.join(root,file)), encode=value=>Buffer.from(JSON.stringify(value,null,2)+'\n');
const parent={version:'2.0.6',source:'docs/releases/MAP-ART-001-b1-source.json',inventory:'docs/releases/MAP-ART-001-b1-files.json',
  sourceSHA256:'f430cb469a7ec3dba76f33fc71883635df52d8d67529dcb3b62793096a05de7c',inventorySHA256:'53f7101d926a88e5e9ba1c540c3058b0e58ad8b00bdd8522d2f9bfc95d03d58b'};
const ctx=W.context(root,parent), base=ctx.meta, get=file=>read(base.game+'/'+file), tag=process.argv[2]||'b2';
assert(/^b(?:[2-9]|[1-9]\d+)$/.test(tag));
const game='.local/mapart001/game-'+tag, prefix='docs/releases/MAP-ART-001-'+tag, source=prefix+'-source.json', inventory=prefix+'-files.json';
const buildReport='reports/mapart001/build-'+tag+'.json';
for(const file of [game,source,inventory,buildReport])assert(!fs.existsSync(path.join(root,file)),'Keep prior output '+file);
for(const dir of ['.local/mapart001','docs/releases','reports/mapart001'])assert.equal(fs.realpathSync.native(path.join(root,dir)),path.join(root,dir));
W.verifyGame(path.join(root,base.game),ctx,{full:true});
for(const [file,expected] of Object.entries(base.sourceBuildInputs))assert.equal(hash(file),expected,file);
const authors=['art-source/mapart001/walls.cjs','art-source/mapart001/landmarks.cjs'];
const layers=authors.map(name=>require(path.join(root,name)));
const oldRuntime=get('assets/'+base.runtime).toString(),runtime=layers.reduce((text,layer)=>layer.transform(text),oldRuntime),runtimeSHA256=W.sha(runtime);
assert.notEqual(oldRuntime,runtime);assert.equal(layers.slice().reverse().reduce((text,layer)=>layer.strip(text),runtime),oldRuntime);new vm.Script(runtime);
const runtimeName='mapart001-'+tag+'-'+runtimeSHA256.slice(0,16)+'.js', bootstrap='mapart001-bootstrap-'+tag+'.js';
const rewrite=text=>text.replaceAll(base.runtime,runtimeName).replaceAll(base.bootstrap,bootstrap);
const updates={'moba_single.html':Buffer.from(rewrite(get('moba_single.html').toString())),['assets/'+runtimeName]:Buffer.from(runtime),
  ['assets/'+bootstrap]:Buffer.from(rewrite(get('assets/'+base.bootstrap).toString()))};
const files={...ctx.inventory.files}, manifest=JSON.parse(get('assets-manifest.json'));
for(const file of [base.runtime,base.bootstrap]){delete manifest[file];delete files['assets/'+file];}
for(const file of [runtimeName,bootstrap]){const bytes=updates['assets/'+file];manifest[file]={mime:'text/javascript',bytes:bytes.length,sha256:W.sha(bytes)};}
updates['assets-manifest.json']=Buffer.from(JSON.stringify(manifest)+'\n');
for(const [name,bytes] of Object.entries(updates))files[name]={bytes:bytes.length,sha256:W.sha(bytes)};
fs.mkdirSync(path.join(root,game));fs.mkdirSync(path.join(root,game,'assets'));
for(const file of Object.keys(files)){
  const dst=path.join(root,game,file);
  if(updates[file])fs.writeFileSync(dst,updates[file],{flag:'wx'});
  else if(file.startsWith('assets/'))fs.linkSync(path.join(root,base.game,file),dst);
  else fs.copyFileSync(path.join(root,base.game,file),dst,fs.constants.COPYFILE_EXCL);
}
const fresh=(dest,bytes)=>fs.writeFileSync(path.join(root,dest),bytes,{flag:'wx'});
fresh(inventory,encode({...ctx.inventory,runtimeSHA256,files}));
const builder='tools/build-mapart001-landmarks.cjs', meta={...base,createdAt:new Date().toISOString(),game,runtime:runtimeName,runtimeSHA256,bootstrap,
  baseSource:parent.source,baseSourceSHA256:parent.sourceSHA256,baseInventory:parent.inventory,baseInventorySHA256:parent.inventorySHA256,
  inherited:{...parent,fingerprint:ctx.fp},roots:Object.fromEntries(Object.keys(base.roots).map(f=>[f,files[f]])),
  assetBytes:Object.values(manifest).reduce((sum,row)=>sum+row.bytes,0),fileInventorySHA256:hash(inventory),
  sourceBuildInputs:{...base.sourceBuildInputs,[builder]:hash(builder),...Object.fromEntries(authors.map(name=>[name,hash(name)]))},layers:[...base.layers,...authors.map(name=>({name,sha256:hash(name)}))]};
fresh(source,encode(meta));
const entry={version:meta.version,source,inventory,sourceSHA256:hash(source),inventorySHA256:hash(inventory)};
W.verifyGame(path.join(root,game),W.context(root,entry),{full:true});
const result={passed:true,...entry,game,runtimeSHA256,fingerprint:W.fingerprint(meta),parent,changedFiles:Object.keys(updates),fullInventoryVerified:true,packagesBuilt:false};
fresh(buildReport,encode(result));console.log(JSON.stringify(result));
