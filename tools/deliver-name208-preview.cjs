'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'),sfile='docs/project-state.json',pkg='reports/name208/package/',gate=require('./name208-preview-gate.cjs').check();
const read=p=>JSON.parse(fs.readFileSync(path.resolve(root,p),'utf8').replace(/^\uFEFF/,'')),ref=p=>({path:p,sha256:W.fileHash(path.resolve(root,p))});
function write(p,data){fs.writeFileSync(path.resolve(root,p),JSON.stringify(data,null,2)+'\n');}
function put(p,bytes){const b=Buffer.from(bytes);if(fs.existsSync(p))assert(fs.readFileSync(p).equals(b),p);else fs.writeFileSync(p,b,{flag:'wx'});}
const s=read(sfile),r={},evidence={},files=[],fp=gate.testedSourceFingerprint;
for(const [key,file] of Object.entries({pc:pkg+'pc-distribution-inventory.json',android:pkg+'android-distribution-inventory.json',host:pkg+'pc-host/native-host.json',battle:pkg+'pc-battle.json',apk:pkg+'android-proof.json',rules:'reports/name208/events.json',source:'reports/name208/source-equivalence.json'})){
  const d=r[key]=read(file);assert(d.passed && d.runtimeSHA256===fp.runtimeSHA256,key);evidence[key]=ref(file);
}
for(const platform of ['pc','android']){
  const d=r[platform],f=d.artifact;
  assert.equal(d.sourceSHA256,gate.sourceSHA256);assert.equal(d.inventorySHA256,gate.inventorySHA256);
  assert.equal(d.verifiedPackagedFiles+d.intentionalOmissions.length,gate.files);
  assert.equal(path.basename(f),'灰烬交汇_v2.0.8_'+(platform==='pc'?'PC预览版.zip':'安卓预览版.apk'));
  assert.equal(path.basename(path.dirname(f)),'灰烬交汇_v2.0.8_预览版');
  assert.equal(fs.statSync(f).size,d.bytes);assert.equal(W.fileHash(f),d.artifactSHA256);
  files.push({platform,file:f,bytes:d.bytes,sha256:d.artifactSHA256});
}
assert(r.host.testedExeFromZip && r.host.cleanup);assert.equal(r.host.nativeVersion,'2.0.8.0');assert.equal(r.host.zip.sha256,r.pc.artifactSHA256);
assert.equal(r.apk.nativeVersion,'2.0.8-preview');assert.equal(r.apk.versionCode,2000800);assert(r.apk.previousPreview.sameSignature && r.apk.previousPreview.sameApplicationId && r.apk.verification.signatureVerified);
assert.equal(r.apk.artifact.sha256,r.android.artifactSHA256);assert.equal(ref(r.battle.screenshot.path).sha256,r.battle.screenshot.sha256);
const desktop=path.dirname(files[0].file);assert.equal(path.dirname(files[1].file),desktop);
const documents={};for(const [name,file] of Object.entries({'更新与使用说明.md':'docs/releases/2.0.8-preview.md','2.0.8-preview-source.json':gate.source,'2.0.8-preview-files.json':gate.inventory})){
  put(path.join(desktop,name),fs.readFileSync(path.join(root,file)));documents[name]=ref(file);
}
put(path.join(desktop,'SHA256SUMS.txt'),[...files.map(x=>[x.sha256,path.basename(x.file)]),...Object.entries(documents).map(([n,v])=>[v.sha256,n])].map(x=>x.join('  ')).join('\r\n')+'\r\n');
const a=read(s.candidate.acceptance);for(const row of a.cases){
  const target=row.target;row.status='passed';let e=evidence[target];
  if(row.surface==='native-source'){
    const stage=target==='pc'?'.local/name208/native-pc':'.local/name208-package/native/android';
    const src=read(stage+'/preparation.json');assert.equal(src.source,gate.source);
    assert.equal(src.runtimeSHA256||src.fingerprint.runtimeSHA256,fp.runtimeSHA256);
    for(const [n,h] of Object.entries(src.files))assert.equal(ref(stage+'/'+n).sha256,h.sha256,n);
    const file=pkg+target+'-native-source.json';write(file,{passed:true,runtimeSHA256:fp.runtimeSHA256,platform:target,sourceSHA256:gate.sourceSHA256,prepared:ref(stage+'/preparation.json'),fileCount:Object.keys(src.files).length});e=evidence[target+'Native']=ref(file);
  }
  row.evidence=[{...e,kind:'report',runtimeSHA256:fp.runtimeSHA256}];
}
write(s.candidate.acceptance,a);
const receipt='docs/releases/2.0.8-preview.json',record={schema:1,id:s.task.id,version:'2.0.8',preview:true,formalRelease:false,releaseApproval:false,passed:true,directory:desktop,source:ref(gate.source),inventory:ref(gate.inventory),acceptance:ref(s.candidate.acceptance),testedSourceFingerprint:fp,files,evidence,documents,android:{applicationId:r.apk.applicationId,signerSHA256:r.apk.signerSHA256,versionCode:r.apk.versionCode,nativeVersion:r.apk.nativeVersion,actualAndroidDeviceTested:r.apk.actualAndroidDeviceTested},cloudDeployed:false,githubPushed:false};
const bytes=JSON.stringify(record,null,2)+'\n';put(path.join(root,receipt),bytes);put(path.join(desktop,'交付回执.json'),bytes);
s.candidate.previewDelivery=receipt;s.candidate.previewArtifacts=files;s.task.status='complete';s.task.stage='preview_delivered';s.task.requirements[0].status='verified';s.task.remaining=[];s.task.evidence=receipt;s.task.evidenceSHA256=ref(receipt).sha256;
s.latestPreviewDelivery={version:'2.0.8',preview:true,receipt,receiptSHA256:ref(receipt).sha256,directory:desktop,source:record.source,testedSourceFingerprint:fp,platforms:['pc','android'],androidApplicationId:r.apk.applicationId,cloudDeployed:false};s.nextAction=s.task.nextAction='后续更新从 2.0.8 预览来源续接；正式发布及部署另行验收。';s.updatedAt=new Date().toISOString();write(sfile,s);assert(W.check({root}).passed);console.log(desktop);
