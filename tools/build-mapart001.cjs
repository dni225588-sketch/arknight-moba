'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict'), W = require('./workflow.cjs'), R = require('./repository.cjs');
const root = path.resolve(__dirname, '..');
const source = 'docs/releases/PERF-005-b1-source.json', inventory = 'docs/releases/PERF-005-b1-files.json';
const parent = {version:'2.0.6',source,inventory,sourceSHA256:'6c6ce83815f1d035d632dc4ee36b32a8a377b589441d3c79cbf5534486dee0ab',inventorySHA256:'eb29b1e932eb840e6c683faefcda8879cdf1dcfe23c2974fc4c739637eb45bd2'};
const read = file => fs.readFileSync(path.join(root,file));
const digest = file => W.fileHash(path.join(root,file));
const encode = data => JSON.stringify(data,null,2)+'\n';
function fresh(file,bytes) {
  const dest = path.join(root,file);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  assert.equal(fs.realpathSync.native(path.dirname(dest)),path.dirname(dest));
  fs.writeFileSync(dest,bytes,{flag:'wx'});
}
function build(tag) {
  assert(/^b[1-9]\d*$/.test(tag)); assert.equal(Number(process.versions.node.split('.')[0]),22);
  const ctx=W.context(root,parent), base=ctx.meta;
  W.verifyGame(path.join(root,base.game),ctx,{full:true});
  for(const [name,hash] of Object.entries(base.sourceBuildInputs)) assert.equal(digest(name),hash,name);
  const game='.local/mapart001/game-'+tag, out='docs/releases/MAP-ART-001-'+tag;
  for(const file of [game,out+'-source.json',out+'-files.json','reports/mapart001/build-'+tag+'.json']) assert(!fs.existsSync(path.join(root,file)),file+' already exists');
  const data=file=>read(base.game+'/'+file), baseRuntime=data('assets/'+base.runtime).toString();
  let runtime=baseRuntime;
  const overlay=new Map(), layers=['art-source/mapart001/terrain.cjs','art-source/mapart001/architecture.cjs'];
  const authors=['tools/build-mapart001.cjs','tools/start-mapart001.cjs',...layers];
  for(const layer of layers){
    const mod=require(path.join(root,layer));
    const next=mod.transform(runtime);assert.equal(typeof next,'string');
    if(mod.strip) assert.equal(mod.strip(next),runtime,'inverse '+layer);
    runtime=next;
    for(const record of mod.assets?.(path.join(root,base.game))??[]){
      assert(/^assets\/[^/\\:]+$/.test(record.path)&&ctx.inventory.files[record.path]&&!overlay.has(record.path));
      assert(Buffer.isBuffer(record.bytes)); overlay.set(record.path,record.bytes);
    }
    authors.push(...(mod.inputs??[]));
  }
  assert.notEqual(runtime,baseRuntime);
  for(const name of ['const CORE23','var CORE23','let CORE23']) {
    const index=baseRuntime.indexOf(name); if(index<0)continue;
    const line=baseRuntime.slice(index,baseRuntime.indexOf('\n',index));
    assert(runtime.includes(line),'Embedded core initializer changed');
  }
  new vm.Script(runtime);
  const runtimeName='mapart001-'+tag+'-'+W.sha(runtime).slice(0,16)+'.js',bootName='mapart001-bootstrap-'+tag+'.js';
  const bootstrap=data('assets/'+base.bootstrap).toString();assert(bootstrap.includes(base.runtime));
  overlay.set('assets/'+runtimeName,Buffer.from(runtime));
  overlay.set('assets/'+bootName,Buffer.from(bootstrap.replaceAll(base.runtime,runtimeName)));
  const html=data('moba_single.html').toString();assert(html.includes('content="PERF-005"'));
  overlay.set('moba_single.html',Buffer.from(html.replaceAll(base.runtime,runtimeName).replaceAll(base.bootstrap,bootName)
    .replace('content="PERF-005"','content="MAP-ART-001"').replace(/<title>[^<]*<\/title>/,'<title>灰烬交汇 · 圣堂遗迹美术预览（未正式发布）</title>')));
  const manifest=JSON.parse(data('assets-manifest.json'));delete manifest[base.runtime];delete manifest[base.bootstrap];
  for(const [file,bytes] of overlay){if(file.startsWith('assets/')){const key=file.slice(7);manifest[key]={...manifest[key],mime:manifest[key]?.mime??'text/javascript',bytes:bytes.length,sha256:W.sha(bytes)};}}
  overlay.set('assets-manifest.json',Buffer.from(JSON.stringify(manifest)+'\n'));
  const files={}, paths=[...R.rootFiles,...Object.keys(manifest).sort().map(n=>'assets/'+n)];
  for(const file of paths){
    const bytes=overlay.get(file);
    if(bytes){fresh(game+'/'+file,bytes);files[file]={bytes:bytes.length,sha256:W.sha(bytes)};}
    else if(R.rootFiles.includes(file)){fresh(game+'/'+file,data(file));files[file]=ctx.inventory.files[file];}
    else {
      const filePath=path.join(root,game,file);fs.mkdirSync(path.dirname(filePath),{recursive:true});
      assert.equal(fs.realpathSync.native(path.dirname(filePath)),path.dirname(filePath));
      fs.linkSync(path.join(root,base.game,file),filePath);files[file]=ctx.inventory.files[file];
    }
  }
  const inv=out+'-files.json', src=out+'-source.json', previewId='MAP-ART-001';
  const runtimeSHA256=W.sha(runtime), version=base.version, inputs=Object.fromEntries(authors.map(f=>[f,digest(f)]));
  fresh(inv,encode({schema:1,version,runtimeSHA256,preview:true,previewId,files}));
  const meta={...base,game,previewId,createdAt:new Date().toISOString(),runtime:runtimeName,bootstrap:bootName,runtimeSHA256,
    roots:Object.fromEntries(R.rootFiles.map(f=>[f,files[f]])),assetBytes:Object.values(manifest).reduce((sum,row)=>sum+row.bytes,0),
    identityAndCurrentLayersExactlyReversible:layers.every(f=>typeof require(path.join(root,f)).strip==='function'),
    baseSource:source,baseInventory:inventory,baseSourceSHA256:parent.sourceSHA256,baseInventorySHA256:parent.inventorySHA256,
    inherited:{...parent,fingerprint:ctx.fp},sourceBuildInputs:{...base.sourceBuildInputs,...inputs},
    layers:[...base.layers,...layers.map(name=>({name,sha256:inputs[name]}))],fileInventorySHA256:digest(inv)};
  fresh(src,encode(meta));
  const entry={version,source:src,inventory:inv,sourceSHA256:digest(src),inventorySHA256:digest(inv)};
  W.verifyGame(path.join(root,game),W.context(root,entry),{full:true});
  const report={passed:true,...entry,runtimeSHA256,game,fingerprint:W.fingerprint(meta),parent,changedFiles:[...overlay.keys()],
    unchangedRoots:R.rootFiles.filter(name=>files[name].sha256===ctx.inventory.files[name].sha256),sharedAssetsAreReadOnly:true,
    packagesBuilt:false,fullInventoryVerified:true};
  fresh('reports/mapart001/build-'+tag+'.json',encode(report));return report;
}
if(require.main===module)console.log(JSON.stringify(build(process.argv[2]||'b1')));
