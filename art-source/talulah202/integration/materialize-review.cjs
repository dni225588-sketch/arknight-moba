'use strict';
// Produces one new self-contained local review directory, never an archive or deployment.
// Run only after the parent task selects the final overlay and visual/map revision.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p).toString('utf8'));
const uniquePath=(name,dir)=>{assert(typeof name==='string'&&name&&!/[\\/]/.test(name)&&name!=='.'&&name!=='..','plain dependency filename required');return path.join(dir,name)};
const root=path.resolve(__dirname,'../../..'),activeFile=path.join(__dirname,'materialization-active.json');
function plan(overlayArg,outArg){
 const overlay=path.resolve(overlayArg),output=path.resolve(outArg),receiptPath=path.join(overlay,'integration-overlay.json'),r=json(receiptPath),base=path.resolve(r.base),assets=path.join(base,'assets');
 assert(r.status==='INTEGRATION OVERLAY ONLY - NOT RELEASE OR COMPLETE GAME','unrecognized overlay');
 assert(!fs.existsSync(output),'refuse existing output: '+output);
 assert(!fs.existsSync(activeFile),'one materialization already recorded; review the marker before any further copy');
 const validation=json(path.join(overlay,'integration-test.json')),preflight=json(path.join(overlay,'bidirectional-preflight-test.json'));
 assert(validation.passed&&validation.sourceUnchanged&&validation.runtime===r.runtime,'selected overlay must have passed its exact-byte integration regression');
 assert(preflight.passed&&preflight.legacyMutations===0&&preflight.htmlFallbackMutations===0&&preflight.wrongFingerprintMutations===0,'bidirectional compatibility test must pass before materialization');
 for(const transport of ['lan','cloud'])assert(preflight.checks.includes(transport+' bound combat command does not wait for concurrent 1500ms handshake'),'high-RTT command regression missing '+transport);
 for(const source of [base,overlay,root]){const rel=path.relative(output,source);assert(rel.startsWith('..')||path.isAbsolute(rel),'output may not contain a source directory');}
 assert(!output.startsWith(base+path.sep)&&!output.startsWith(overlay+path.sep),'output cannot be inside source');
 const html=read(path.join(base,'moba_single.html')).toString('utf8'),runtime=html.match(/runtime-05-[a-f0-9]{20}\.js/g);assert.equal(runtime?.length,1);
 const files={core:'lan-core.cjs',server:'lan-server.cjs',html:'moba_single.html',config:'lan-config.json',manifest:'assets-manifest.json',runtime:path.join('assets',runtime[0])};
 for(const [k,f]of Object.entries(files)){assert(r.sourceBefore[k],'overlay missing frozen baseline '+k+' hash; regenerate it');assert.equal(sha(read(path.join(base,f))),r.sourceBefore[k],'baseline changed: '+f);}
 const manifest=json(path.join(overlay,'assets-manifest.json')),overrides=fs.readdirSync(path.join(overlay,'assets')).filter(n=>fs.statSync(path.join(overlay,'assets',n)).isFile());
 const entries=[],seen=new Set();
 function add(relative,source,expectedBytes,expectedSha){assert(!seen.has(relative),'duplicate destination '+relative);seen.add(relative);const stat=fs.statSync(source);assert(stat.isFile());if(expectedBytes!==undefined)assert.equal(stat.size,expectedBytes,'dependency byte mismatch '+relative);const hash=sha(read(source));if(expectedSha)assert.equal(hash,expectedSha,'dependency hash mismatch '+relative);entries.push({relative,source,bytes:stat.size,expectedSha:hash});}
 for(const name of ['lan-core.cjs','lan-server.cjs','lan-config.json','moba_single.html','assets-manifest.json']){const frozen=r.outputFiles?.[name];assert(frozen?.sha256,'selected overlay lacks frozen output proof '+name);add(name,path.join(overlay,name),frozen.bytes,frozen.sha256);}
 for(const name of overrides){const meta=manifest[name];assert(meta,'override absent from manifest '+name);add(path.join('assets',name),uniquePath(name,path.join(overlay,'assets')),meta.bytes,meta.sha256);}
 const need=new Map(r.requiredBaselineAssets.map(x=>[x.name,x]));
 for(const [name,meta]of Object.entries(manifest)){if(overrides.includes(name))continue;const x=need.get(name);assert(x,'baseline resource not frozen in overlay plan '+name);assert.equal(path.resolve(x.source),path.resolve(uniquePath(name,assets)),'baseline resource escaped source');assert.equal(x.bytes,meta.bytes);add(path.join('assets',name),x.source,meta.bytes,meta.sha256);}
 for(const x of r.requiredBaselineTopLevel){assert(!x.name.startsWith('.'),'build-only dotfile not allowed');assert.equal(path.resolve(x.source),path.resolve(uniquePath(x.name,base)));add(x.name,x.source,x.bytes);}
 const client=read(path.join(overlay,'assets',r.runtime)).toString('utf8'),server=read(path.join(overlay,'lan-server.cjs')).toString('utf8');
 assert.equal(sha(Buffer.from(client)),r.runtimeSHA256,'overlay runtime changed');
 assert.equal(sha(read(path.join(overlay,'lan-core.cjs'))),r.battleFingerprint.coreSHA256,'candidate core fingerprint changed');
 assert.equal(sha(read(path.join(overlay,'lan-config.json'))),r.battleFingerprint.configSHA256,'candidate map/configuration fingerprint changed');
 for(const marker of ['__TALULAH_BATTLE_PREVIEW202','sandboxEnemy:','本预览只允许本机'])assert(!client.includes(marker),'preview control survived');
 assert(!server.includes('localAsset=')&&!server.includes('CodexArchive'),'external source fallback survived');
 assert(server.includes("server.listen(port,process.env.ARK_BIND_HOST||'0.0.0.0',"));
 return{status:'REVIEW MATERIALIZATION PLAN ONLY',overlay,output,base,overlayReceiptSHA256:sha(read(receiptPath)),runtime:r.runtime,entries,totalBytes:entries.reduce((n,x)=>n+x.bytes,0),manifest};
}
function materialize(p){
 assert(!fs.existsSync(p.output),'output exists');assert(!fs.existsSync(activeFile),'materialization marker exists');
 // Reserve the one output before copying. Failures preserve it for diagnosis and cannot silently duplicate a full tree.
 const marker={status:'COPYING - DO NOT DISTRIBUTE',output:p.output,overlay:p.overlay,startedAt:new Date().toISOString(),plannedBytes:p.totalBytes};
 fs.writeFileSync(activeFile,JSON.stringify(marker,null,2)+'\n',{flag:'wx'});
 fs.mkdirSync(path.join(p.output,'assets'),{recursive:true});
 const copied=[];
 try{for(const x of p.entries){const bytes=read(x.source);assert.equal(bytes.length,x.bytes,'source changed during copy '+x.relative);const hash=sha(bytes);if(x.expectedSha)assert.equal(hash,x.expectedSha,'source content hash mismatch '+x.relative);const dest=path.join(p.output,x.relative);fs.writeFileSync(dest,bytes,{flag:'wx'});assert.equal(sha(read(dest)),hash,'copy differs '+x.relative);copied.push({path:x.relative,bytes:bytes.length,sha256:hash});}
 const launcher='@echo off\r\ncd /d "%~dp0"\r\nset "ARK_BIND_HOST=127.0.0.1"\r\nset "ARK_OPEN_BROWSER=1"\r\nset "PORT=18998"\r\nnode lan-server.cjs --port 18998\r\nif errorlevel 1 pause\r\n';fs.writeFileSync(path.join(p.output,'启动本机审核.cmd'),launcher,{flag:'wx'});
 const notice='本目录为本机审核候选，不是正式发布包。\r\n双击“启动本机审核.cmd”，服务仅监听127.0.0.1:18998。\r\n原游戏和联机大厅均保留；审核新角色时请选择本机大厅，云端正式服务尚未部署本候选。\r\n检查完成后关闭命令窗口。请勿将审核版与旧客户端混入同一服务器。\r\n';fs.writeFileSync(path.join(p.output,'审核说明.txt'),notice,{flag:'wx'});
 // Check every manifest dependency from the resulting directory, with no source fallback.
 for(const [name,meta]of Object.entries(p.manifest)){const b=read(path.join(p.output,'assets',name));assert.equal(b.length,meta.bytes);if(meta.sha256)assert.equal(sha(b),meta.sha256);}
 const result={status:'SELF-CONTAINED LOCAL REVIEW ONLY - NOT RELEASED OR DEPLOYED',createdAt:new Date().toISOString(),overlay:p.overlay,overlayReceiptSHA256:p.overlayReceiptSHA256,output:p.output,runtime:p.runtime,copiedFiles:copied.length,copiedBytes:copied.reduce((n,x)=>n+x.bytes,0),files:copied,launcher:{bindHost:'127.0.0.1',port:18998,started:false},checks:{manifestComplete:true,copyHashesVerified:true,sourceFallback:false,archivesCreated:false,cloudModified:false},pending:['Run real local review and whole-map/navigation checks on this exact directory.','PC/mobile device, internet match/spectator/reconnect, performance and visual/audio approval remain required.','Choose a deployment window that preserves existing old-version matches; this script never deploys.']};
 fs.writeFileSync(path.join(p.output,'review-materialization.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});marker.status=result.status;marker.completedAt=new Date().toISOString();fs.writeFileSync(activeFile,JSON.stringify(marker,null,2)+'\n');return result;
 }catch(e){marker.status='FAILED PARTIAL REVIEW COPY - DO NOT DISTRIBUTE';marker.error=String(e.message);marker.copiedFiles=copied.length;fs.writeFileSync(activeFile,JSON.stringify(marker,null,2)+'\n');throw e;}
}
if(require.main===module){const get=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3),overlay=get('overlay'),out=get('out');assert(overlay&&out,'--overlay=<selected overlay> --out=<new review directory> [--execute]');const p=plan(overlay,out);if(process.argv.includes('--execute')){const r=materialize(p);console.log(JSON.stringify({output:r.output,files:r.copiedFiles,bytes:r.copiedBytes,status:r.status}));}else console.log(JSON.stringify({status:p.status,output:p.output,files:p.entries.length,bytes:p.totalBytes,execute:false}));}
module.exports={plan,materialize};
