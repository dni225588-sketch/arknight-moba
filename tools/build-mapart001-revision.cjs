'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const W=require('./workflow.cjs'), root=path.resolve(__dirname,'..'), read=file=>fs.readFileSync(path.join(root,file));
const hash=file=>W.fileHash(path.join(root,file)), encode=value=>Buffer.from(JSON.stringify(value,null,2)+'\n');
const parent={version:'2.0.6',source:'docs/releases/MAP-ART-001-b2-source.json',inventory:'docs/releases/MAP-ART-001-b2-files.json',
  sourceSHA256:'e867109e82c0b9b59d3d11f67b9ccf8f4e9ec6ed50873e9305e8831872dada10',inventorySHA256:'0503ccac27b2acc1d963e1d749fa7f622215d3ae0b062d33994f5f5d3c9fbc56'};
const ctx=W.context(root,parent), base=ctx.meta, get=file=>read(base.game+'/'+file), tag=process.argv[2]||'b3';
assert(/^b(?:[3-9]|[1-9]\d+)$/.test(tag));
const game='.local/mapart001/game-'+tag, prefix='docs/releases/MAP-ART-001-'+tag, source=prefix+'-source.json', inventory=prefix+'-files.json';
const buildReport='reports/mapart001/build-'+tag+'.json';
for(const file of [game,source,inventory,buildReport])assert(!fs.existsSync(path.join(root,file)),'Keep prior output '+file);
for(const dir of ['.local/mapart001','docs/releases','reports/mapart001'])assert.equal(fs.realpathSync.native(path.join(root,dir)),path.join(root,dir));
W.verifyGame(path.join(root,base.game),ctx,{full:true});
for(const [file,expected] of Object.entries(base.sourceBuildInputs))assert.equal(hash(file),expected,file);
const authors=['wallshade','gardens','wall-fallback','offline','sword','bp'].map(name=>'art-source/mapart001/'+name+'.cjs');
const serverFile='art-source/mapart001/network.cjs', serverLayer=require(path.join(root,serverFile));
const layers=authors.map(name=>require(path.join(root,name)));
const oldRuntime=get('assets/'+base.runtime).toString(),runtime=layers.reduce((text,layer)=>layer.transform(text),oldRuntime),runtimeSHA256=W.sha(runtime);
assert.notEqual(oldRuntime,runtime);assert.equal(layers.slice().reverse().reduce((text,layer)=>layer.strip(text),runtime),oldRuntime);new vm.Script(runtime);
const runtimeName='mapart001-'+tag+'-'+runtimeSHA256.slice(0,16)+'.js', bootstrap='mapart001-bootstrap-'+tag+'.js';
const rewrite=text=>text.replaceAll(base.runtime,runtimeName).replaceAll(base.bootstrap,bootstrap);
const updates={'moba_single.html':Buffer.from(rewrite(get('moba_single.html').toString())),['assets/'+runtimeName]:Buffer.from(runtime),
  ['assets/'+bootstrap]:Buffer.from(rewrite(get('assets/'+base.bootstrap).toString()))};
const priorServer=get('lan-server.cjs').toString(),server=serverLayer.transform(priorServer);
assert.equal(serverLayer.strip(server),priorServer);new vm.Script(server);updates['lan-server.cjs']=Buffer.from(server);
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
authors.push(serverFile);
const builder='tools/build-mapart001-revision.cjs', meta={...base,createdAt:new Date().toISOString(),game,runtime:runtimeName,runtimeSHA256,bootstrap,
  baseSource:parent.source,baseSourceSHA256:parent.sourceSHA256,baseInventory:parent.inventory,baseInventorySHA256:parent.inventorySHA256,
  inherited:{...parent,fingerprint:ctx.fp},roots:Object.fromEntries(Object.keys(base.roots).map(f=>[f,files[f]])),
  assetBytes:Object.values(manifest).reduce((sum,row)=>sum+row.bytes,0),fileInventorySHA256:hash(inventory),
  sourceBuildInputs:{...base.sourceBuildInputs,[builder]:hash(builder),...Object.fromEntries(authors.map(name=>[name,hash(name)]))},layers:[...base.layers,...authors.map(name=>({name,sha256:hash(name)}))]};
fresh(source,encode(meta));
const entry={version:meta.version,source,inventory,sourceSHA256:hash(source),inventorySHA256:hash(inventory)};
W.verifyGame(path.join(root,game),W.context(root,entry),{full:true});
const result={passed:true,...entry,game,runtimeSHA256,fingerprint:W.fingerprint(meta),parent,changedFiles:Object.keys(updates),fullInventoryVerified:true,packagesBuilt:false};
fresh(buildReport,encode(result));console.log(JSON.stringify(result));
