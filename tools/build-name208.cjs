'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..');process.chdir(root);
const from={version:'2.0.7',source:'docs/releases/FX-POS-002-b2-source.json',sourceSHA256:'e76e28287b9cfefc688b081c04db07ee1c940963f57aba0dea98ee5cb56ba36b',inventory:'docs/releases/FX-POS-002-b2-files.json',inventorySHA256:'d13a23deeffd2c9597023fafc37e9017f430d718dfeac8bb7add09474d907ba5'};
const version='2.0.8',build='ark-moba-hex208-preview',game='.local/name208/game',source='docs/releases/2.0.8-preview-source.json',inventory='docs/releases/2.0.8-preview-files.json',self='tools/build-name208.cjs';
const json=x=>JSON.stringify(x,null,2)+'\n',info=b=>({bytes:Buffer.byteLength(b),sha256:W.sha(b)}),read=f=>fs.readFileSync(f,'utf8');
function put(f,b){if(fs.existsSync(f))assert(fs.readFileSync(f).equals(Buffer.from(b)),f);else fs.writeFileSync(f,b,{flag:'wx'});}
function run(){
  const ctx=W.context(root,from),base=ctx.meta;W.verifyGame(path.resolve(base.game),ctx,{full:true});
  for(const [file,h] of Object.entries(base.sourceBuildInputs))assert.equal(W.fileHash(file),h,file);
  const old=n=>read(path.join(base.game,n)),ver=[base.version,version],id=[base.build,build];
  function rewrite(s,pairs){for(const [a,b] of pairs){assert(!s.includes(b) && s.includes(a),a+' -> '+b);s=s.replaceAll(a,b);}return s;}
  const changes=[],output=new Map();
  function change(prev,next,pairs){
    const original=old(prev),v=rewrite(original,pairs);
    assert.equal(rewrite(v,pairs.slice().reverse().map(([a,b])=>[b,a])),original,'Non-reversible: '+prev);
    changes.push({from:prev,to:next,fromSHA256:W.sha(original),toSHA256:W.sha(v),reversible:true});output.set(next,v);return v;
  }
  const origRuntime=old('assets/'+base.runtime),runtime='name208-'+W.sha(rewrite(origRuntime,[ver,id])).slice(0,16)+'.js',bootstrap='name208-bootstrap.js';
  const rt=change('assets/'+base.runtime,'assets/'+runtime,[ver,id]);new vm.Script(rt);
  const getCore=v=>{const {bodyStart,bodyEnd}=browserCoreRange(v);return v.slice(bodyStart,bodyEnd);};assert.equal(W.sha(getCore(rt)),W.sha(getCore(origRuntime)));
  change('assets/'+base.bootstrap,'assets/'+bootstrap,[[base.runtime,runtime]]);
  change('lan-server.cjs','lan-server.cjs',[id]);change('lan-config.json','lan-config.json',[ver,id]);
  change('moba_single.html','moba_single.html',[[base.runtime,runtime],[base.bootstrap,bootstrap],['2.0.7 普攻特效修复预览','2.0.8 预览版'],['content="FX-POS-002"','content="NAME-208"'],['content="2.0.7','content="2.0.8']]);
  const oldM=old('assets-manifest.json'),m=JSON.parse(oldM);
  function updatedManifest(map,rows){return Object.fromEntries(Object.entries(map).map(([key,val])=>rows[key]||[key,val]));}
  const remap={[base.runtime]:[runtime,{...m[base.runtime],...info(rt)}],[base.bootstrap]:[bootstrap,{...m[base.bootstrap],...info(output.get('assets/'+bootstrap))}]};
  const manifest=updatedManifest(m,remap),ser=x=>JSON.stringify(x)+'\n',manifestText=ser(manifest);
  assert.equal(ser(updatedManifest(manifest,{[runtime]:[base.runtime,m[base.runtime]],[bootstrap]:[base.bootstrap,m[base.bootstrap]]})),oldM);
  output.set('assets-manifest.json',manifestText);changes.push({from:'assets-manifest.json',to:'assets-manifest.json',fromSHA256:W.sha(oldM),toSHA256:W.sha(manifestText),reversible:true});
  const files={...ctx.inventory.files};delete files['assets/'+base.runtime];delete files['assets/'+base.bootstrap];
  for(const [f,b] of output)files[f]=info(b);
  const runtimeSHA256=W.sha(rt),previewId='NAME-208',inv=json({...ctx.inventory,version,previewId,runtimeSHA256,files});
  const sourceBuildInputs={...base.sourceBuildInputs,[self]:W.fileHash(self)};
  const meta={...base,version,build,createdAt:'2026-11-19T13:55:57+08:00',previewId,game,bootstrap,runtime,runtimeSHA256,
    roots:Object.fromEntries(Object.keys(base.roots).map(n=>[n,files[n]])),configSHA256:files['lan-config.json'].sha256,fileInventorySHA256:W.sha(inv),assetBytes:Object.values(manifest).reduce((s,a)=>s+a.bytes,0),
    baseSource:from.source,baseSourceSHA256:from.sourceSHA256,baseInventory:from.inventory,baseInventorySHA256:from.inventorySHA256,inherited:{...from,fingerprint:ctx.fp},sourceBuildInputs,layers:[...base.layers,{name:self,sha256:sourceBuildInputs[self]}]};
  fs.mkdirSync(path.join(game,'assets'),{recursive:true});
  for(const n of Object.keys(files)){const f=path.join(game,n);if(output.has(n))put(f,output.get(n));else if(!fs.existsSync(f))fs.linkSync(path.join(base.game,n),f);}
  put(inventory,inv);put(source,json(meta));const entry={version,source,sourceSHA256:W.fileHash(source),inventory,inventorySHA256:W.fileHash(inventory)};
  W.verifyGame(path.resolve(game),W.context(root,entry),{full:true});
  const report={schema:1,passed:true,sourceRuntimeSHA256:base.runtimeSHA256,targetRuntimeSHA256:runtimeSHA256,runtimeSHA256,previousSourceSHA256:from.sourceSHA256,sourceSHA256:entry.sourceSHA256,inventorySHA256:entry.inventorySHA256,files:Object.keys(files).length,unchangedFiles:Object.keys(files).length-changes.length,changes,embeddedCombatIdentical:true,serverCombatIdentical:files['lan-core.cjs'].sha256===base.coreSHA256,capability:meta.capability,expectedNewBuild:build};
  assert(report.serverCombatIdentical);fs.mkdirSync('reports/name208',{recursive:true});put('reports/name208/source-equivalence.json',json(report));console.log(json(entry));
}
if(require.main===module)run();
