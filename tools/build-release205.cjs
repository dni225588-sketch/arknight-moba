'use strict';
// RELEASE-205: merge the frozen emote/HUD chain, then identity and view lock.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),R=require('./repository.cjs'),I=require('../art-source/release205/game-identity.cjs'),V=require('../art-source/release205/view-lock.cjs');
const ROOT=path.resolve(__dirname,'..'),BASE='docs/releases/EMOTE-001-b3-source.json',BASE_INV='docs/releases/EMOTE-001-b3-files.json';
const read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8')),hash=p=>W.fileHash(path.join(ROOT,p));
const authors=['tools/build-release205.cjs','art-source/release205/game-identity.cjs','art-source/release205/view-lock.cjs','art-source/release205/native-identity.cjs','tools/prepare-native205.cjs','tools/build-android-release205.ps1','tools/deliver-release205.cjs','tools/test-release205-native-source.cjs','tools/test-release205-pc-host.cjs'];
function names(id='b1'){assert(/^b[1-9][0-9]*$/.test(id));return{game:'.local/release205/game-'+id,source:'docs/releases/2.0.5-'+id+'-source.json',inventory:'docs/releases/2.0.5-'+id+'-files.json'};}
function inputs(){return Object.fromEntries(authors.map(p=>[p,hash(p)]));}
function context(n){const m=read(n.source);return W.context(ROOT,{version:m.version,source:n.source,inventory:n.inventory,sourceSHA256:hash(n.source),inventorySHA256:hash(n.inventory)});}
function verify(id='b1'){
 const n=names(id),ctx=context(n),m=ctx.meta,b=read(BASE);assert.equal(m.version,'2.0.5');assert.equal(m.baseSourceSHA256,hash(BASE));assert.equal(m.baseInventorySHA256,hash(BASE_INV));assert.deepEqual(m.sourceBuildInputs,inputs());
 require('./build-emote001.cjs').verify('b3');W.verifyGame(path.join(ROOT,n.game),ctx,{full:true});
 const runtime=fs.readFileSync(path.join(ROOT,n.game,'assets',m.runtime),'utf8'),before=fs.readFileSync(path.join(ROOT,b.game,'assets',b.runtime),'utf8');
 assert.equal(V.stripRuntime(I.runtime(runtime,b.capability,m.capability,true)),before,'Every inherited runtime byte reverses exactly');
 const server=fs.readFileSync(path.join(ROOT,n.game,'lan-server.cjs'),'utf8');assert.equal(I.server(server,b.capability,m.capability,true),fs.readFileSync(path.join(ROOT,b.game,'lan-server.cjs'),'utf8'));
 for(const p of ['lan-core.cjs','PRTS地图编辑器.html','editor-map.js','地图工作室说明.txt'])assert.equal(m.roots[p].sha256,b.roots[p].sha256,p);
 const config=fs.readFileSync(path.join(ROOT,n.game,'lan-config.json'),'utf8');assert.equal(config.replace('"version":"2.0.5","build":"ark-moba-release-205"','"version":"2.0.4","build":"ark-moba-release-204"'),fs.readFileSync(path.join(ROOT,b.game,'lan-config.json'),'utf8'));
 return{passed:true,version:m.version,...n,runtime:m.runtime,runtimeSHA256:m.runtimeSHA256,fingerprint:ctx.fp,identityAndCameraExactInverse:true,inheritedEmoteAndHUDFrozen:true,assets:m.assets,packagesBuilt:false,cloudDeployed:false};
}
function build(id='b1'){
 assert.equal(Number(process.versions.node.split('.')[0]),22);const n=names(id);for(const p of Object.values(n))assert(!fs.existsSync(path.join(ROOT,p)),'Preserve frozen '+p);
 require('./build-emote001.cjs').verify('b3');const b=read(BASE),old=path.join(ROOT,b.game),dest=path.join(ROOT,n.game),frozenInputs=inputs();
 const oldConfig=fs.readFileSync(path.join(old,'lan-config.json'),'utf8'),config=oldConfig.replace('"version":"2.0.4","build":"ark-moba-release-204"','"version":"2.0.5","build":"ark-moba-release-205"');assert.notEqual(config,oldConfig);
 const configSHA=W.sha(config),cap='talulah202-v1-'+b.coreSHA256.slice(0,16)+'-'+configSHA.slice(0,16);
 const before=fs.readFileSync(path.join(old,'assets',b.runtime),'utf8'),runtimeBytes=I.runtime(V.patchRuntime(before),b.capability,cap);assert.equal(V.stripRuntime(I.runtime(runtimeBytes,b.capability,cap,true)),before);new vm.Script(runtimeBytes);
 const runtime='runtime-05-'+W.sha(runtimeBytes).slice(0,20)+'.js',oldBoot=fs.readFileSync(path.join(old,'assets',b.bootstrap),'utf8'),boot=oldBoot.replaceAll(b.runtime,runtime),bootstrap='bootstrap199-'+W.sha(boot).slice(0,20)+'.js';assert.notEqual(boot,oldBoot);new vm.Script(boot);
 const server=I.server(fs.readFileSync(path.join(old,'lan-server.cjs'),'utf8'),b.capability,cap);new vm.Script(server);
 const manifest=read(b.game+'/assets-manifest.json');delete manifest[b.runtime];delete manifest[b.bootstrap];for(const[p,bytes]of [[runtime,runtimeBytes],[bootstrap,boot]])manifest[p]={mime:'text/javascript',bytes:Buffer.byteLength(bytes),sha256:W.sha(bytes)};
 const html=I.html(fs.readFileSync(path.join(old,'moba_single.html'),'utf8')).replaceAll(b.runtime,runtime).replaceAll(b.bootstrap,bootstrap);
 const overrides={'moba_single.html':html,'lan-config.json':config,'lan-server.cjs':server,'assets-manifest.json':JSON.stringify(manifest)+'\n'};
 fs.mkdirSync(path.join(dest,'assets'),{recursive:true});for(const p of R.rootFiles)fs.writeFileSync(path.join(dest,p),overrides[p]===undefined?fs.readFileSync(path.join(old,p)):overrides[p],{flag:'wx'});
 for(const p of Object.keys(manifest)){const out=path.join(dest,'assets',p);if(p===runtime)fs.writeFileSync(out,runtimeBytes,{flag:'wx'});else if(p===bootstrap)fs.writeFileSync(out,boot,{flag:'wx'});else fs.linkSync(path.join(old,'assets',p),out);}
 R.inspectGame(dest);const files={};for(const p of [...R.rootFiles,...Object.keys(manifest).sort().map(p=>'assets/'+p)])files[p]={bytes:fs.statSync(path.join(dest,p)).size,sha256:W.fileHash(path.join(dest,p))};
 const inv={schema:1,version:'2.0.5',runtimeSHA256:W.sha(runtimeBytes),files};fs.writeFileSync(path.join(ROOT,n.inventory),JSON.stringify(inv,null,2)+'\n',{flag:'wx'});
 const m={schema:1,version:'2.0.5',build:'ark-moba-release-205',preview:false,formalRelease:true,createdAt:new Date().toISOString(),game:n.game,runtime,runtimeSHA256:inv.runtimeSHA256,bootstrap,coreSHA256:b.coreSHA256,configSHA256:configSHA,roots:Object.fromEntries(R.rootFiles.map(p=>[p,files[p]])),mapSHA256:b.mapSHA256,solidsSHA256:b.solidsSHA256,capability:cap,assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((a,x)=>a+x.bytes,0),fileInventorySHA256:hash(n.inventory),baseSource:BASE,baseSourceSHA256:hash(BASE),baseInventory:BASE_INV,baseInventorySHA256:hash(BASE_INV),sourceBuildInputs:frozenInputs,layers:[...b.layers,...['art-source/release205/view-lock.cjs','art-source/release205/game-identity.cjs'].map(name=>({name,sha256:hash(name)}))],emotes:b.emotes,merged:['2.0.4 R2','HUD-003 B2','EMOTE-001 B3'],unchanged:['authoritative combat and emote core','all existing image/model/audio/FX assets including six native emotes','map/collisions and retained old maps','HEX-001 review-only drafts','published historical packages and receipts']};assert.deepEqual(inputs(),frozenInputs);fs.writeFileSync(path.join(ROOT,n.source),JSON.stringify(m,null,2)+'\n',{flag:'wx'});
 const result={...verify(id),storage:{hardlinkedAssets:Object.keys(manifest).length-2,fullAssetCopy:false}};fs.mkdirSync(path.join(ROOT,'reports/release205'),{recursive:true});fs.writeFileSync(path.join(ROOT,'reports/release205/assembly-'+id+'.json'),JSON.stringify(result,null,2)+'\n');return result;
}
if(require.main===module){try{const args=process.argv.slice(2);assert(args.every(a=>a==='--verify'||/^--id=b[1-9][0-9]*$/.test(a)));const id=args.find(a=>a.startsWith('--id='))?.slice(5)||'b1';console.log(JSON.stringify(args.includes('--verify')?verify(id):build(id),null,2));}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={build,verify,names};
