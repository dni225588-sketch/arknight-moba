'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'), vm=require('node:vm');
const S=require('./release-skadi210.cjs'), W=require('./workflow.cjs'), {browserCoreRange}=require('./add-theresis.cjs');
const {root,game,version,build,base,inventory,source,frozen,read,json,hash}=S;
function change(text,from,to,count){
  assert.equal(text.split(from).length-1,count,'Unexpected occurrence count for '+from);
  return text.replaceAll(from,to);
}
function buildRelease(){
  const parent=W.context(root,base),m=parent.meta,files={...parent.inventory.files};
  W.verifyGame(path.resolve(m.game),parent,{full:true});
  for(const [file,h] of Object.entries(m.sourceBuildInputs)) assert.equal(hash(file),h,file);
  const get=n=>fs.readFileSync(path.join(m.game,n),'utf8');
  const cfg=change(get('lan-config.json'),m.build,build,1),configSHA256=W.sha(cfg);
  const capability='skadi210-v1-'+m.coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
  const rebrand=(text,n)=>{const v=change(text,m.build,build,n);assert(v.includes(m.capability));return v.replaceAll(m.capability,capability);};
  const patchFile='art-source/skadi210-formal/rank-hud.cjs';
  const rt=require(path.join(root,patchFile)).patchRuntime(rebrand(get('assets/'+m.runtime),4));
  new vm.Script(rt);const runtimeSHA256=W.sha(rt),runtime='skadi210-'+runtimeSHA256.slice(0,16)+'.js';
  const scope=browserCoreRange(rt);
  assert.equal(W.sha(rt.slice(scope.bodyStart,scope.bodyEnd)),m.embeddedCoreSHA256,'Embedded battle core changed');
  const boot=change(get('assets/'+m.bootstrap),m.runtime,runtime,1);
  const bootstrap='release210-bootstrap-'+W.sha(boot).slice(0,16)+'.js';
  let html=get('moba_single.html').replaceAll(m.runtime,runtime).replaceAll(m.bootstrap,bootstrap);
  html=change(html,'2.0.10 预览版</title>','2.0.10</title>',1);
  html=change(html,'name="ark-preview-id" content="SKADI-210"','name="ark-release-id" content="SKADI-210-FORMAL"',1);
  const server=rebrand(get('lan-server.cjs'),1);new vm.Script(server);
  const manifest=JSON.parse(get('assets-manifest.json'));
  const data=new Map([['moba_single.html',html],['lan-server.cjs',server],['lan-config.json',cfg]]);
  const info=v=>({bytes:Buffer.byteLength(v),sha256:W.sha(v)});
  for(const [before,after,content] of [[m.runtime,runtime,rt],[m.bootstrap,bootstrap,boot]]){
    const type=manifest[before].mime;delete manifest[before];delete files['assets/'+before];
    manifest[after]={mime:type,...info(content)};data.set('assets/'+after,content);
  }
  data.set('assets-manifest.json',JSON.stringify(manifest)+'\n');
  fs.mkdirSync(path.join(game,'assets'),{recursive:true});
  for(const [name,bytes] of data){files[name]=info(bytes);frozen(path.join(game,name),bytes);}
  for(const name of Object.keys(files))if(!data.has(name)&&!fs.existsSync(path.join(game,name)))fs.linkSync(path.join(m.game,name),path.join(game,name));
  frozen(inventory,json({schema:1,version,runtimeSHA256,files}));
  const inputs={...m.sourceBuildInputs};
  for(const file of [patchFile,'tools/release-skadi210.cjs','tools/build-skadi210-release.cjs'])inputs[file]=hash(file);
  const meta={...m,version,build,preview:false,formalRelease:true,releaseId:S.id,createdAt:fs.existsSync(source)?read(source).createdAt:new Date().toISOString(),game,runtime,runtimeSHA256,bootstrap,configSHA256,capability,
    fileInventorySHA256:hash(inventory),roots:Object.fromEntries(Object.keys(m.roots).map(n=>[n,files[n]])),sourceBuildInputs:inputs,
    layers:[...m.layers,{name:patchFile,sha256:inputs[patchFile]}],assetBytes:Object.values(manifest).reduce((s,v)=>s+v.bytes,0),
    baseSource:base.source,baseSourceSHA256:base.sourceSHA256,baseInventory:base.inventory,baseInventorySHA256:base.inventorySHA256,inherited:{...base,fingerprint:parent.fp}};
  delete meta.previewId;frozen(source,json(meta));
  const context=W.context(root,{version,source,sourceSHA256:hash(source),inventory,inventorySHA256:hash(inventory)});
  W.verifyGame(path.resolve(game),context,{full:true});S.register();
  fs.mkdirSync(S.reports,{recursive:true});
  S.save(S.reports+'/assembly.json',{passed:true,version,build,runtimeSHA256,fingerprint:context.fp,files:Object.keys(files).length,sourceSHA256:hash(source),embeddedCoreUnchanged:true,serverCoreUnchanged:meta.coreSHA256===m.coreSHA256});
  console.log(JSON.stringify({game,runtime,capability}));
}
buildRelease();
