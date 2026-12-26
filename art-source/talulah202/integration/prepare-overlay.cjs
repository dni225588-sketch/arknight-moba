'use strict';
// Writes only a new, isolated integration overlay. Never modifies a source game.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'../../..'),preview=path.join(root,'art-source/talulah202/runtime-preview/build');
const T=require('../../client199/texas-q-buffer199.cjs'),P=require('../patch-core.cjs');
const Cap=require('./capability.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique integration anchor '+a.slice(0,70));return s.replace(a,b)};
function prepare(out){
 const receipt=json(path.join(preview,'receipt.json')),base=path.resolve(receipt.sourceGame),htmlBase=read(path.join(base,'moba_single.html'));
 const linked=s=>{const r=s.match(/runtime-05-[a-f0-9]{20}\.js/g);assert.equal(r?.length,1);return r[0]};
 const baseRuntimeName=linked(htmlBase),baseRuntime=read(path.join(base,'assets',baseRuntimeName));
 assert.equal(sha(fs.readFileSync(path.join(preview,'assets',receipt.runtime))),receipt.runtimeSHA,'preview receipt mismatch');
 assert.equal(sha(fs.readFileSync(path.join(root,'art-source/talulah202/core.js'))),receipt.coreSourceSHA,'preview core stale');
 assert.equal(sha(fs.readFileSync(path.join(root,'art-source/talulah202/spec.json'))),receipt.specSHA,'preview spec stale');
 const output=path.resolve(out),allowed=path.resolve(__dirname,'staging');
 assert(output.startsWith(allowed+path.sep),'output must be a child of integration/staging');
 assert(!fs.existsSync(output),'refuse to overwrite an existing candidate');
 const baseCore=read(path.join(base,'lan-core.cjs')),baseServer=read(path.join(base,'lan-server.cjs'));
 const sourceBefore={core:sha(baseCore),server:sha(baseServer),runtime:sha(baseRuntime),html:sha(htmlBase),config:sha(fs.readFileSync(path.join(base,'lan-config.json'))),manifest:sha(fs.readFileSync(path.join(base,'assets-manifest.json')))};
 let runtime=read(path.join(preview,'assets',receipt.runtime));
 runtime=once(runtime,"preference={mode:'local'};","if(native()&&preference.mode!=='cloud')preference={mode:'cloud'};");
 runtime=once(runtime,"function setMode(next,address){if(next!=='local')throw Error('本预览只允许本机');","function setMode(next,address){");
 const debugLine=runtime.split('\n').filter(l=>l.startsWith(' window.__TALULAH_BATTLE_PREVIEW202='));assert.equal(debugLine.length,1,'one preview control line');
 runtime=once(runtime,debugLine[0]+'\n','');
 runtime=once(runtime,'function ensureTalulahCalibrated202(){','let talulahCalibrationResult202;\nfunction ensureTalulahCalibrated202(){');
 runtime=runtime.replaceAll('window.__TALULAH_MODEL_CALIBRATION202','talulahCalibrationResult202');
 const core=T.patchCore(read(path.join(preview,'lan-core.cjs')));
 const configBytes=fs.readFileSync(path.join(preview,'lan-config.json')),capability='talulah202-v1-'+sha(Buffer.from(core)).slice(0,16)+'-'+sha(configBytes).slice(0,16);
 runtime=Cap.patchRuntime(T.patchRuntime(runtime),capability);
 const allowedServer=once(baseServer,"'autoEquip171','customBuild171','costAi159G','evolveLogos195'","'autoEquip171','customBuild171','costAi159G','evolveLogos195','talulahExtra'");
 // Prove only the intended whitelist token differs from the network-optimized baseline.
 assert.equal(allowedServer.replace("'evolveLogos195','talulahExtra'","'evolveLogos195'"),baseServer);
 const server=Cap.patchServer(allowedServer,capability);
 assert.equal(P.stripCore(T.stripCore(core)),baseCore,'only Talulah and Texas change the core');
 assert(!runtime.includes('__TALULAH_BATTLE_PREVIEW202')&&!runtime.includes('sandboxEnemy:')&&!runtime.includes('本预览只允许本机'));
 assert(server.includes("server.listen(port,process.env.ARK_BIND_HOST||'0.0.0.0',"),'baseline listener retained');
 assert.equal(server.includes('LIVE_BACKPRESSURE199_BEGIN'),baseServer.includes('LIVE_BACKPRESSURE199_BEGIN'));
 assert.equal(runtime.includes('ROOM_ELISION_CLIENT199'),baseRuntime.includes('ROOM_ELISION_CLIENT199'));
 new vm.Script(runtime);new vm.Script(core);new vm.Script(server);
 const bytes=Buffer.from(runtime),runtimeName='runtime-05-'+sha(bytes).slice(0,20)+'.js';
 let html=read(path.join(preview,'moba_single.html'));html=once(html,receipt.runtime,runtimeName);
 const oldBoot=receipt.bootstrap,boot=once(read(path.join(preview,'assets',oldBoot)),receipt.runtime,runtimeName),bootBytes=Buffer.from(boot),bootName='bootstrap199-'+sha(bootBytes).slice(0,20)+'.js';html=once(html,oldBoot,bootName);
 const manifest=json(path.join(preview,'assets-manifest.json'));manifest[runtimeName]={mime:'text/javascript',bytes:bytes.length,sha256:sha(bytes)};manifest[bootName]={mime:'text/javascript',bytes:bootBytes.length,sha256:sha(bootBytes)};
 const inventory=json(path.join(root,'art-source/talulah202/runtime-preview/resource-inventory-audit.json'));
 assert.equal(inventory.runtime,receipt.runtime,'resource inventory stale; audit current build first');
 const assets=new Map();for(const row of inventory.rows){const name=path.basename(row.output),data=fs.readFileSync(row.output);assert.equal(sha(data),row.sha256);if(assets.has(name))assert.equal(sha(assets.get(name)),sha(data),'conflicting source aliases '+name);else assets.set(name,data);const mime=manifest[name]?.mime||{png:'image/png',wav:'audio/wav',skel:'application/octet-stream',atlas:'text/plain',json:'application/json'}[path.extname(name).slice(1)];assert(mime,'asset mime '+name);manifest[name]={mime,bytes:data.length,sha256:sha(data)};}
 for(const v of receipt.emittedAssets||[]){const name=typeof v==='string'?v:v.file||v.name;assert(name&&/^[A-Za-z0-9._-]+$/.test(name)&&name!=='.'&&name!=='..','invalid emitted filename');const meta=typeof v==='string'?manifest[name]:v;assert(meta?.sha256,'emitted manifest metadata missing '+name);const file=path.join(preview,'assets',name),data=fs.readFileSync(file);assert.equal(data.length,meta.bytes,'emitted byte mismatch '+name);assert.equal(sha(data),meta.sha256,'emitted hash mismatch '+name);if(assets.has(name))assert.equal(sha(assets.get(name)),sha(data));else assets.set(name,data);manifest[name]={mime:meta.mime,bytes:data.length,sha256:meta.sha256};}
 assert(assets.size>=37,'missing Talulah dependencies');
 // Runtime is inserted under a content hash; retained historic manifest entries are resolved from base assets.
 assets.set(runtimeName,bytes);assets.set(bootName,bootBytes);
 const missing=[];for(const [name,value] of Object.entries(manifest)){if(assets.has(name))continue;const source=path.join(base,'assets',name);if(!fs.existsSync(source)){// Obsolete preview entries are not candidate dependencies.
   if(name===receipt.runtime||name===oldBoot){delete manifest[name];continue;}
   throw Error('baseline manifest dependency missing: '+name);
 }const stat=fs.statSync(source);assert.equal(stat.size,value.bytes,'baseline manifest byte mismatch '+name);missing.push({name,source,bytes:stat.size});}
 fs.mkdirSync(path.join(output,'assets'),{recursive:true});
 for(const [name,data]of assets)fs.writeFileSync(path.join(output,'assets',name),data);
 for(const [name,data]of [['lan-core.cjs',core],['lan-server.cjs',server],['lan-config.json',read(path.join(preview,'lan-config.json'))],['moba_single.html',html],['assets-manifest.json',JSON.stringify(manifest)]])fs.writeFileSync(path.join(output,name),data);
 const topLevel=fs.readdirSync(base,{withFileTypes:true}).filter(e=>e.isFile()&&!e.name.startsWith('.')&&!['lan-core.cjs','lan-server.cjs','lan-config.json','moba_single.html','assets-manifest.json'].includes(e.name)).map(e=>({name:e.name,source:path.join(base,e.name),bytes:fs.statSync(path.join(base,e.name)).size}));
 const sourceBuildInputs=['runtime-preview/build.cjs','runtime-preview/client-hook.js','runtime-preview/animation-hook.js','fx/three-adapter.cjs','fx/events.cjs','fx/native-bridge.js','fx/native-materials.js','runtime-preview/native-bridge.js','model-calibration.js','input-prototype/controller.js','native-source/compile-runtime.cjs','native-source/runtime-copy-list.json','native-source/shader-equivalence.json','native-source/export_operator.py','native-source/compile_particles.py','native-source/export_ordinary.py','native-source/compile_ordinary.cjs','native-source/particles/runtime-data.json','native-source/ordinary/runtime-data.json','native-source/export_boss_attack.py','native-source/compile_boss_particles.py','native-source/export_boss_animation.py','native-source/compile_boss_ordinary.cjs','native-source/export_boss_shaders.py','native-source/compare_boss_shader_proofs.cjs','native-source/boss-shader-equivalence.json','native-source/boss-particles/runtime-data.json','native-source/boss-ordinary/runtime-data.json','integration/prepare-overlay.cjs','integration/capability.cjs','../sanctuary203/index.cjs','../sanctuary203/map-edits.json','../sanctuary203/runtime-edits.json'].filter(p=>fs.existsSync(path.join(root,'art-source/talulah202',p))).map(p=>({path:p,sha256:sha(fs.readFileSync(path.join(root,'art-source/talulah202',p)))}));
 const report={status:'INTEGRATION OVERLAY ONLY - NOT RELEASE OR COMPLETE GAME',createdAt:new Date().toISOString(),base,previewRuntime:receipt.runtime,runtime:runtimeName,runtimeSHA256:sha(bytes),bootstrap:bootName,sourceBefore,sourceBuildInputs,battleFingerprint:{coreSHA256:sha(Buffer.from(core)),configSHA256:sha(configBytes)},changedAssetCount:assets.size,changedAssetBytes:[...assets.values()].reduce((s,x)=>s+x.length,0),requiredBaselineAssets:missing,requiredBaselineTopLevel:topLevel,checks:{previewControlsRemoved:true,localModeRestrictionRemoved:true,externalAssetFallbackNotIntroduced:true,baselineListenerRetained:true,networkServerExactExceptWhitelistAndCapability:true,serverCoreOnlyTexasAndTalulah:true,roomElisionClientRetained:true,clientCapability:capability,syntax:true},pending:['Overlay lacks unchanged baseline files: update the single self-contained review through update-review.cjs; materialize-review.cjs is only for its first creation. Do not run or package this overlay alone.','No cloud/installed-game hash verification; the base is a local candidate only.','Capability rejects ordinary old clients but is a compatibility claim, not cryptographic asset attestation.','Cross-network, spectator, reconnect, Android physical device, audio and visual acceptance remain pending.','Includes the sanctuary203 map/collision candidate and selected Talulah VFX; final artifact visual/playtest approval remains required.']};
 report.outputFiles=Object.fromEntries(['lan-core.cjs','lan-server.cjs','lan-config.json','moba_single.html','assets-manifest.json'].map(name=>{const b=fs.readFileSync(path.join(output,name));return[name,{bytes:b.length,sha256:sha(b)}];}));
 for(const name of ['test-overlay.cjs','test-capability-preflight.cjs','materialize-review.cjs','update-review.cjs','test-update-review.cjs','test-review-ui.cjs']){const file=path.join(__dirname,name);sourceBuildInputs.push({path:'integration/'+name,sha256:sha(fs.readFileSync(file))});}
 for(const name of ['../../heroes/talulah202.cjs','runtime-preview/r-area.js','runtime-preview/test-r-area.cjs']){const file=path.join(root,'art-source/talulah202',name);if(fs.existsSync(file))sourceBuildInputs.push({path:name,sha256:sha(fs.readFileSync(file))});}
 for(const name of ['core.js','spec.json','patch-core.cjs','fx/native-scene.js','fx/native-vertex-functions.js']){const file=path.join(root,'art-source/talulah202',name);if(fs.existsSync(file))sourceBuildInputs.push({path:name,sha256:sha(fs.readFileSync(file))});}
 fs.writeFileSync(path.join(output,'integration-overlay.json'),JSON.stringify(report,null,2)+'\n');
 const after={core:sha(read(path.join(base,'lan-core.cjs'))),server:sha(read(path.join(base,'lan-server.cjs'))),runtime:sha(read(path.join(base,'assets',baseRuntimeName))),html:sha(read(path.join(base,'moba_single.html'))),config:sha(fs.readFileSync(path.join(base,'lan-config.json'))),manifest:sha(fs.readFileSync(path.join(base,'assets-manifest.json')))};assert.deepEqual(after,sourceBefore,'source changed during preparation');
 return{output,runtime:runtimeName,changedAssetCount:assets.size,changedAssetBytes:report.changedAssetBytes,missingBaselineAssets:missing.length,missingBaselineBytes:missing.reduce((s,x)=>s+x.bytes,0),sourceUnchanged:true};
}
if(require.main===module){const arg=process.argv.find(x=>x.startsWith('--out='))?.slice(6);assert(arg,'use --out=<new child of integration/staging>');console.log(JSON.stringify(prepare(arg)));}
module.exports={prepare};
