'use strict';
// Explicit staging copies only. Existing hashed assets and delivered versions
// remain available; the receipt stores exact originals for rollback.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const server=require('../art-source/network199/server-patch.cjs'),client=require('../art-source/network199/client-clock.cjs'),ack=require('../art-source/network199/ack-freshness.cjs'),move=require('../art-source/network199/move-order.cjs'),heartbeat=require('../art-source/network199/adaptive-heartbeat.cjs'),baseline=require('../art-source/network199/delta-baseline.cjs');
const minionBars=require('../art-source/minions194/patch.js'),gladiia=require('../art-source/network199/gladiia-channel.cjs');
const roomElision=require('../art-source/network199/room-elision.cjs');
const grassDensity=require('../art-source/network199/grass-density.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),utf=x=>Buffer.from(x,'utf8'),read=(p,n)=>fs.readFileSync(path.join(p,n));
const MARK='.network199-staging',RECEIPT='.network199-receipt.json',BACK='.network199-original';
function target(game){assert(game,'Explicit --game is required');const real=fs.realpathSync(game),r=real.replaceAll('\\','/').toLowerCase();for(const banned of ['d:/codexbuild/ark-moba-sync197/game','d:/codexbuild/ark-moba-art199/game','d:/codexbuild/ark-moba-art199-client/game'])assert(r!==banned&&!r.startsWith(banned+'/'),'Delivered or repository game cannot be modified');assert.equal(fs.realpathSync(path.join(real,'assets')).replaceAll('\\','/').toLowerCase(),(r+'/assets'),'Staging assets must not be a symlink');return real;}
function find(source,re,label){const a=[...source.matchAll(re)];assert.equal(a.length,1,'Unique '+label+' required');return a[0][1];}
function verifyNames(html){return{runtime:find(html,/data-runtime-05="assets\/([^"]+)"/g,'runtime'),loader:find(html,/src="assets\/(bootstrap199-[a-f0-9]+\.js)"/g,'loader')};}
function calculate(game){
 const original={server:read(game,'lan-server.cjs'),html:read(game,'moba_single.html'),manifest:read(game,'assets-manifest.json')},html=original.html.toString('utf8'),manifest=JSON.parse(original.manifest),names=verifyNames(html);
 assert.equal(path.basename(names.runtime),names.runtime);assert.equal(path.basename(names.loader),names.loader);
 const source=read(game,'assets/'+names.runtime).toString('utf8'),loader=read(game,'assets/'+names.loader).toString('utf8');
 assert.equal(names.runtime,'runtime-05-'+sha(source).slice(0,20)+'.js');assert.equal(names.loader,'bootstrap199-'+sha(loader).slice(0,20)+'.js');
 assert.equal(manifest[names.runtime]?.bytes,Buffer.byteLength(source));assert.equal(manifest[names.loader]?.bytes,Buffer.byteLength(loader));
 assert(!source.includes(client.MARK),'Client already patched without matching receipt');
 const nextServer=roomElision.patchServer(move.patchServer(ack.patchServer(server.patch(original.server.toString('utf8'))))),clockRuntime=client.patch(grassDensity.patchRuntime(gladiia.patchRuntime(minionBars.patchRuntime(source)))),ackRuntime=ack.patchClient(clockRuntime),moveRuntime=move.patchClient(ackRuntime),nextRuntime=roomElision.patchClient(baseline.patch(heartbeat.patchRuntime(moveRuntime))),runtime='runtime-05-'+sha(nextRuntime).slice(0,20)+'.js';
 assert(loader.includes(names.runtime),'Loader must reference current runtime');const nextLoader=loader.replaceAll(names.runtime,runtime),loaderName='bootstrap199-'+sha(nextLoader).slice(0,20)+'.js';
 const nextHtml=html.replaceAll(names.runtime,runtime).replaceAll(names.loader,loaderName);
 assert.deepEqual(fs.readdirSync(path.join(game,'assets')).sort(),Object.keys(manifest).sort(),'Staging assets must match original manifest');
 assert(!manifest[runtime]&&!manifest[loaderName],'Generated assets already in original manifest');
 const nextManifest={...manifest,[runtime]:{...manifest[names.runtime],bytes:Buffer.byteLength(nextRuntime)},[loaderName]:{...manifest[names.loader],bytes:Buffer.byteLength(nextLoader)}};
 assert.equal(Object.keys(nextManifest).length,Object.keys(manifest).length+2);for(const s of [nextServer,nextRuntime,nextLoader])new vm.Script(s);
 assert.equal(server.strip(ack.stripServer(move.stripServer(roomElision.stripServer(nextServer)))),original.server.toString('utf8'));assert.equal(ack.stripClient(move.stripClient(heartbeat.stripRuntime(baseline.strip(roomElision.stripClient(nextRuntime))))),clockRuntime);
 const next={server:utf(nextServer),html:utf(nextHtml),manifest:utf(JSON.stringify(nextManifest)+'\n'),runtime:utf(nextRuntime),loader:utf(nextLoader)};
 return{original,next,names,nextNames:{runtime,loader:loaderName},originalSHA:Object.fromEntries(Object.entries(original).map(([k,v])=>[k,sha(v)])),patchedSHA:Object.fromEntries(Object.entries(next).map(([k,v])=>[k,sha(v)]))};
}
function verify(game,r,state){const x=state==='patched'?r.patchedSHA:r.originalSHA;for(const [k,n] of Object.entries({server:'lan-server.cjs',html:'moba_single.html',manifest:'assets-manifest.json'})){assert.equal(sha(read(game,n)),x[k],k+' differs from receipt');assert.equal(sha(read(game,BACK+'/'+k)),r.originalSHA[k],k+' backup differs from receipt');}const manifest=JSON.parse(read(game,'assets-manifest.json'));assert.deepEqual(fs.readdirSync(path.join(game,'assets')).sort(),Object.keys(manifest).sort(),'Staging assets must match manifest');for(const k of ['runtime','loader']){const old=read(game,'assets/'+r.names[k]);assert.equal(r.names[k],(k==='runtime'?'runtime-05-':'bootstrap199-')+sha(old).slice(0,20)+'.js');if(state==='patched'){const b=read(game,'assets/'+r.nextNames[k]);assert.equal(sha(b),x[k]);assert.equal(manifest[r.nextNames[k]]?.bytes,b.length);assert.equal(manifest[r.names[k]]?.bytes,old.length);}}}
function atomic(file,value){fs.mkdirSync(path.dirname(file),{recursive:true});const temp=file+'.network199-'+crypto.randomBytes(8).toString('hex')+'.tmp';try{fs.writeFileSync(temp,value,{flag:'wx'});fs.renameSync(temp,file);}finally{if(fs.existsSync(temp))fs.unlinkSync(temp);}}
function execute({game,mode='check'}){
 game=target(game);assert(fs.existsSync(path.join(game,MARK)),'Staging marker .network199-staging required');
 const rf=path.join(game,RECEIPT),r=fs.existsSync(rf)?JSON.parse(fs.readFileSync(rf,'utf8')):null;
 if(r){assert.equal(r.schema,1);assert(['patched','original'].includes(r.state));verify(game,r,r.state);}
 if(['check','apply'].includes(mode)&&r?.state==='patched')return{game,mode,state:'patched',receipt:r};
 if(mode==='revert'){assert(r?.state==='patched','No installed patch to revert');const before={},restore={},generated={};for(const [k,n] of Object.entries({server:'lan-server.cjs',html:'moba_single.html',manifest:'assets-manifest.json'})){before[k]=read(game,n);restore[k]=read(game,BACK+'/'+k);assert.equal(sha(restore[k]),r.originalSHA[k]);}for(const k of ['runtime','loader']){generated[k]=read(game,'assets/'+r.nextNames[k]);assert.equal(sha(generated[k]),r.patchedSHA[k]);}try{for(const [k,n] of Object.entries({server:'lan-server.cjs',html:'moba_single.html',manifest:'assets-manifest.json'}))atomic(path.join(game,n),restore[k]);for(const k of ['runtime','loader'])fs.unlinkSync(path.join(game,'assets',r.nextNames[k]));r.state='original';atomic(rf,utf(JSON.stringify(r,null,2)+'\n'));verify(game,r,'original');}catch(e){for(const k of ['runtime','loader']){const f=path.join(game,'assets',r.nextNames[k]);if(!fs.existsSync(f))atomic(f,generated[k]);}for(const [k,n] of Object.entries({server:'lan-server.cjs',html:'moba_single.html',manifest:'assets-manifest.json'}))atomic(path.join(game,n),before[k]);r.state='patched';atomic(rf,utf(JSON.stringify(r,null,2)+'\n'));throw e;}return{game,mode,state:r.state,receipt:r};}
 const p=calculate(game);if(mode==='check')return{game,mode,state:'original',originalSHA:p.originalSHA,patchedSHA:p.patchedSHA,names:p.names,nextNames:p.nextNames};
 assert.equal(mode,'apply');if(r){assert.deepEqual(p.originalSHA,r.originalSHA,'Original version changed');assert.deepEqual(p.patchedSHA,r.patchedSHA,'Patch version changed; create a fresh staging copy');}else assert(!fs.existsSync(path.join(game,BACK)),'Existing backup without receipt requires inspection');
 const backup=path.join(game,BACK);if(fs.existsSync(backup))assert.equal(fs.realpathSync(backup).replaceAll('\\','/').toLowerCase(),backup.replaceAll('\\','/').toLowerCase(),'Backup must not be a symlink');fs.mkdirSync(backup,{recursive:true});
 for(const [k,b] of Object.entries(p.original)){const dest=path.join(backup,k);if(fs.existsSync(dest))assert.equal(sha(fs.readFileSync(dest)),sha(b));else fs.writeFileSync(dest,b,{flag:'wx'});}
 for(const k of ['runtime','loader']){const dest=path.join(game,'assets',p.nextNames[k]);if(fs.existsSync(dest))assert.equal(sha(fs.readFileSync(dest)),p.patchedSHA[k],'Hashed asset collision');else atomic(dest,p.next[k]);}
 const receipt={schema:1,state:'patched',names:p.names,nextNames:p.nextNames,originalSHA:p.originalSHA,patchedSHA:p.patchedSHA,generatedAt:new Date().toISOString()};
 try{for(const [k,n] of Object.entries({server:'lan-server.cjs',manifest:'assets-manifest.json',html:'moba_single.html'}))atomic(path.join(game,n),p.next[k]);atomic(rf,utf(JSON.stringify(receipt,null,2)+'\n'));verify(game,receipt,'patched');}
 catch(e){for(const [k,n] of Object.entries({server:'lan-server.cjs',manifest:'assets-manifest.json',html:'moba_single.html'}))atomic(path.join(game,n),p.original[k]);if(r)atomic(rf,utf(JSON.stringify(r,null,2)+'\n'));else if(fs.existsSync(rf))fs.unlinkSync(rf);throw e;}
 return{game,mode,state:'patched',receipt};
}
if(require.main===module){try{const arg=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3);const flags=['apply','revert'].filter(x=>process.argv.includes('--'+x));assert(flags.length<2);console.log(JSON.stringify(execute({game:arg('game'),mode:flags[0]||'check'}),null,2));}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={execute,calculate,verify};
