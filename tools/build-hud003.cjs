'use strict';
// Isolated runtime-only fix, no version promotion, packages or server updates.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),R=require('./repository.cjs'),layer=require('../art-source/hud003/lifecycle.cjs');
const shared=require('../art-source/hud003/shared-input.cjs');
const root=path.resolve(__dirname,'..'),BASE='docs/releases/2.0.4-r2-source.json',BASE_INV='docs/releases/2.0.4-r2-files.json';
const read=n=>JSON.parse(fs.readFileSync(path.join(root,n),'utf8')),hash=n=>W.fileHash(path.join(root,n));
const inputs=['art-source/hud003/lifecycle.cjs','art-source/hud003/shared-input.cjs','tools/build-hud003.cjs'];
function names(id){assert(/^b[1-9][0-9]*$/.test(id),'Use b1, b2 etc');return{game:'.local/hud003/game-'+id,source:'docs/releases/HUD-003-'+id+'-source.json',inventory:'docs/releases/HUD-003-'+id+'-files.json'};}
function context(n){const meta=read(n.source);return W.context(root,{version:meta.version,source:n.source,inventory:n.inventory,sourceSHA256:hash(n.source),inventorySHA256:hash(n.inventory)});}
function verify(id='b1'){
 const n=names(id),ctx=context(n),s=ctx.meta;assert(s.preview===true&&s.formalRelease===false&&s.previewId==='HUD-003');
 assert.equal(s.baseSourceSHA256,hash(BASE));assert.equal(s.baseInventorySHA256,hash(BASE_INV));
 for(const[p,h]of Object.entries(s.sourceBuildInputs))assert.equal(hash(p),h,'Maintenance input changed: '+p);
 require('./build-release204-r2.cjs').verify();W.verifyGame(path.join(root,s.game),ctx,{full:true});
 const base=read(BASE),before=fs.readFileSync(path.join(root,base.game,'assets',base.runtime),'utf8'),after=fs.readFileSync(path.join(root,s.game,'assets',s.runtime),'utf8');
 assert.equal(layer.stripRuntime(shared.stripRuntime(after)),before,'Exact runtime-only delta');
 for(const p of R.rootFiles.filter(p=>!['moba_single.html','assets-manifest.json'].includes(p)))assert.equal(s.roots[p].sha256,base.roots[p].sha256,'Unchanged root: '+p);
 return{passed:true,preview:true,formalRelease:false,...n,runtime:s.runtime,runtimeSHA256:s.runtimeSHA256,fingerprint:ctx.fp};
}
function build(id='b1'){
 assert.equal(Number(process.versions.node.split('.')[0]),22);const n=names(id);for(const p of Object.values(n))assert(!fs.existsSync(path.join(root,p)),'Preserve existing candidate: '+p);
 require('./build-release204-r2.cjs').verify();const base=read(BASE),baseDir=path.join(root,base.game),dest=path.join(root,n.game),authorHashes=Object.fromEntries(inputs.map(p=>[p,hash(p)]));
 const before=fs.readFileSync(path.join(baseDir,'assets',base.runtime),'utf8'),local=layer.patchRuntime(before),after=shared.patchRuntime(local);assert.equal(layer.patchRuntime(local),local);assert.equal(shared.patchRuntime(after),after);assert.equal(layer.stripRuntime(shared.stripRuntime(after)),before);new vm.Script(after);
 const runtime='runtime-05-'+W.sha(after).slice(0,20)+'.js',oldBoot=fs.readFileSync(path.join(baseDir,'assets',base.bootstrap),'utf8');assert(oldBoot.includes(base.runtime));const boot=oldBoot.replaceAll(base.runtime,runtime),bootstrap='bootstrap199-'+W.sha(boot).slice(0,20)+'.js';new vm.Script(boot);
 const manifest=JSON.parse(fs.readFileSync(path.join(baseDir,'assets-manifest.json'),'utf8'));delete manifest[base.runtime];delete manifest[base.bootstrap];for(const[p,b]of [[runtime,after],[bootstrap,boot]])manifest[p]={mime:'text/javascript',bytes:Buffer.byteLength(b),sha256:W.sha(b)};
 let html=fs.readFileSync(path.join(baseDir,'moba_single.html'),'utf8').replaceAll(base.runtime,runtime).replaceAll(base.bootstrap,bootstrap);
 assert(html.includes('<title>灰烬交汇 · 2.0.4</title>'));html=html.replace('<title>灰烬交汇 · 2.0.4</title>','<title>HUD-003 修复审核预览 · 未正式发布</title>');
 assert(html.includes('</body>'));html=html.replace('</body>','<span id="hud003Preview" style="position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:20000;padding:2px 8px;background:#182d31;color:#c4e1dc;font:11px sans-serif;pointer-events:none">HUD-003 · 修复审核预览 · 未正式发布</span></body>');
 const overrides={'moba_single.html':html,'assets-manifest.json':JSON.stringify(manifest)+'\n'};fs.mkdirSync(path.join(dest,'assets'),{recursive:true});
 for(const p of R.rootFiles)fs.writeFileSync(path.join(dest,p),overrides[p]===undefined?fs.readFileSync(path.join(baseDir,p)):overrides[p],{flag:'wx'});
 for(const p of Object.keys(manifest)){const out=path.join(dest,'assets',p);if(p===runtime)fs.writeFileSync(out,after,{flag:'wx'});else if(p===bootstrap)fs.writeFileSync(out,boot,{flag:'wx'});else fs.linkSync(path.join(baseDir,'assets',p),out);}
 R.inspectGame(dest);const files={};for(const p of [...R.rootFiles,...Object.keys(manifest).sort().map(p=>'assets/'+p)]){const f=path.join(dest,p);files[p]={bytes:fs.statSync(f).size,sha256:W.fileHash(f)};}
 const inv={schema:1,version:base.version,preview:true,runtimeSHA256:W.sha(after),files};fs.writeFileSync(path.join(root,n.inventory),JSON.stringify(inv,null,2)+'\n',{flag:'wx'});
 const meta={schema:1,version:base.version,build:base.build,preview:true,formalRelease:false,developmentCandidate:true,previewId:'HUD-003',createdAt:new Date().toISOString(),game:n.game,runtime,runtimeSHA256:inv.runtimeSHA256,bootstrap,coreSHA256:base.coreSHA256,configSHA256:base.configSHA256,roots:Object.fromEntries(R.rootFiles.map(p=>[p,files[p]])),mapSHA256:base.mapSHA256,solidsSHA256:base.solidsSHA256,capability:base.capability,assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((a,m)=>a+m.bytes,0),fileInventorySHA256:hash(n.inventory),baseSource:BASE,baseSourceSHA256:hash(BASE),baseInventory:BASE_INV,baseInventorySHA256:hash(BASE_INV),sourceBuildInputs:authorHashes,layers:inputs.slice(0,2).map(name=>({name,sha256:authorHashes[name]})),unchanged:['authoritative server and embedded core','all ranks and auto E growth','all image/model/audio/FX assets','map/collisions','published packages and native sources']};
 assert.deepEqual(Object.fromEntries(inputs.map(p=>[p,hash(p)])),authorHashes);fs.writeFileSync(path.join(root,n.source),JSON.stringify(meta,null,2)+'\n',{flag:'wx'});
 return{...verify(id),storage:{hardlinkedAssets:Object.keys(manifest).length-2,fullAssetCopy:false},runtimeExactInverse:true,packagesBuilt:false,cloudDeployed:false};
}
if(require.main===module){try{let id='b1',check=false;for(const p of process.argv.slice(2)){if(p==='--verify')check=true;else if(/^--id=b[1-9][0-9]*$/.test(p))id=p.slice(5);else throw Error('Use [--verify] [--id=b1]');}console.log(JSON.stringify(check?verify(id):build(id),null,2));}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={build,verify,names};
