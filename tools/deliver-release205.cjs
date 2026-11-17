'use strict';
// The independently verified candidate is the only authority. This copies
// approved native artifacts; it never compiles, signs, promotes game/, deploys,
// pushes, deletes, or changes the project's baseline/task state.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'..'),W=require('./workflow.cjs');
const full=p=>path.resolve(ROOT,p),read=p=>JSON.parse(fs.readFileSync(full(p),'utf8').replace(/^\uFEFF/,'')),hash=p=>W.fileHash(full(p));
function deliver({notes='docs/releases/2.0.5.md'}={}){
 const gate=W.gate({root:ROOT,phase:'deliver'});assert.equal(gate.version,'2.0.5','This delivery entry is pinned to 2.0.5');
 const state=read('docs/project-state.json'),candidate=state.candidate,source=read(candidate.source);assert.equal(source.version,'2.0.5');assert.equal(source.runtimeSHA256,gate.runtimeSHA256);
 const noteFile=full(notes),noteText=fs.readFileSync(noteFile,'utf8').replace(/^\uFEFF/,'');assert(noteText.trim().length>30&&noteText.includes('2.0.5'),'Provide actual versioned release/use notes');
 const receiptFile=full('docs/releases/2.0.5.json');assert(!fs.existsSync(receiptFile),'Preserve any existing release delivery receipt');
 const destination=path.join(os.homedir(),'Desktop/项目/Arknight MOBA/灰烬交汇_v2.0.5');assert(!fs.existsSync(destination),'Fresh delivery directory required; nothing is overwritten');
 const parent=path.dirname(destination);assert(fs.statSync(parent).isDirectory(),'Existing MOBA delivery parent required');
 const platforms={},planned=[],files=[];
 function plan(input,name,expected){const file=full(input);assert(fs.lstatSync(file).isFile()&&!fs.lstatSync(file).isSymbolicLink(),'Ordinary delivery input required');assert.equal(hash(file),expected,'Delivery input digest changed: '+name);assert(path.basename(name)===name);planned.push({source:file,name,bytes:fs.statSync(file).size,sha256:expected});}
 const targets=candidate.targets.filter(p=>p==='pc'||p==='android');assert(targets.length,'No approved native delivery target');
 for(const platform of targets){
  const artifact=candidate.artifacts.find(a=>a.platform===platform);assert(artifact,'Missing approved artifact '+platform);const proof=read(artifact.proof.path);
  const name=platform==='pc'?'灰烬交汇_v2.0.5_PC.zip':'灰烬交汇_v2.0.5_安卓.apk';plan(artifact.path,name,artifact.sha256);
  platforms[platform]={file:path.join(destination,name),bytes:artifact.bytes,sha256:artifact.sha256,proof:artifact.proof.path,proofSHA256:artifact.proof.sha256,...(platform==='pc'?{nativeVersion:proof.nativeVersion}:{version:proof.version,versionCode:proof.versionCode,previousVersionCode:proof.previousVersionCode,signerSHA256:proof.signerSHA256,signatureVerified:proof.verification?.signatureVerified??proof.signatureVerified,upgradeContinuityVerified:proof.upgradeContinuityVerified===true||(Number.isInteger(proof.previousVersionCode)&&proof.versionCode>proof.previousVersionCode),actualAndroidDeviceTested:proof.actualAndroidDeviceTested===true})};
 }
 plan(candidate.source,'2.0.5-source.json',candidate.sourceSHA256);plan(candidate.inventory,'2.0.5-files.json',candidate.inventorySHA256);plan(notes,'更新与使用说明.md',hash(noteFile));
 // No directory is created until gate, notes, every input and old receipt have
 // been checked. A failed partial copy is retained, never removed/replaced.
 fs.mkdirSync(destination);
 for(const item of planned){const file=path.join(destination,item.name);fs.copyFileSync(item.source,file,fs.constants.COPYFILE_EXCL);assert.equal(fs.statSync(file).size,item.bytes);assert.equal(hash(file),item.sha256,'Copied delivery bytes differ');files.push({file,bytes:item.bytes,sha256:item.sha256});}
 const sums=files.map(f=>f.sha256+'  '+path.basename(f.file)).join('\r\n')+'\r\n',sumsFile=path.join(destination,'SHA256SUMS.txt');fs.writeFileSync(sumsFile,sums,{flag:'wx'});const sumsRow={file:sumsFile,bytes:fs.statSync(sumsFile).size,sha256:hash(sumsFile)};
 const finalGate=W.gate({root:ROOT,phase:'deliver'});assert.deepEqual(finalGate.fingerprint,gate.fingerprint,'Source changed during delivery');
 const after=read('docs/project-state.json');assert.deepEqual(after.candidate,candidate,'Candidate changed during delivery');
 const report={schema:1,passed:true,version:'2.0.5',createdAt:new Date().toISOString(),directory:destination,source,sourceReceipt:candidate.source,sourceSHA256:candidate.sourceSHA256,inventory:candidate.inventory,inventorySHA256:candidate.inventorySHA256,fingerprint:gate.fingerprint,platforms,validation:{acceptance:candidate.acceptance,acceptanceSHA256:hash(candidate.acceptance),workflowGate:finalGate},files:[...files,sumsRow],limitations:['Physical Android/WebView validation is not established by package integrity or simulated-phone UI tests.','This native delivery does not deploy or update cloud services.','Historical CORE-PARITY-001 remains a separately tracked issue; no combat parity correction is claimed here.'],baselineUpdated:false,cloudDeployed:false,githubPushed:false};
 fs.writeFileSync(receiptFile,JSON.stringify(report,null,2)+'\n',{flag:'wx'});return report;
}
if(require.main===module){try{const args=process.argv.slice(2);assert(args.length<=1&&args.every(a=>/^--notes=.+$/.test(a)),'Use optional --notes=<actual-release-notes>');const result=deliver(args[0]?{notes:args[0].slice(8)}:{});console.log(JSON.stringify({passed:true,version:result.version,directory:result.directory,files:result.files.length,platforms:Object.keys(result.platforms),receipt:'docs/releases/2.0.5.json'}));}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={deliver};
