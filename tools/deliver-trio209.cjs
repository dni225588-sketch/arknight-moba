'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),S=require('./trio209-product.cjs'),W=require('./workflow.cjs');
process.chdir(S.root);
const ref=f=>({path:f.replaceAll('\\','/'),sha256:W.fileHash(path.resolve(f))});
const pkg='reports/trio209/b2/package/', prefix='reports/trio209/b2/';
const dir=path.join(process.env.USERPROFILE,'Desktop','项目','Arknight MOBA','灰烬交汇_v2.0.9_预览版');
const fileFor=p=>path.join(dir,'灰烬交汇_v2.0.9_'+(p==='pc'?'PC预览版.zip':'安卓预览版.apk'));
function copyVerified(original,dest,digest){assert.equal(W.fileHash(original),digest);fs.mkdirSync(path.dirname(dest),{recursive:true});if(!fs.existsSync(dest))fs.copyFileSync(original,dest,fs.constants.COPYFILE_EXCL);assert.equal(W.fileHash(dest),digest);}
function put(dest,text){if(fs.existsSync(dest))assert.equal(fs.readFileSync(dest,'utf8'),text);else fs.writeFileSync(dest,text,{flag:'wx'});}
function run(){
  const {check}=require('./trio209-preview-gate.cjs'),gate=check(),fp=gate.testedSourceFingerprint;
  const state=S.read(S.stateFile),c=state.candidate,a=S.read(c.acceptance);
  const pc=S.read('.local/trio209-b2/pc-build/build-proof-preview.json'),host=S.read(pkg+'pc-host/native-host.json'),pcBattle=S.read(pkg+'pc-battle.json');
  assert(pc.passed && pc.extractionChecked && host.passed && host.cleanup && host.testedExeFromZip && host.inventoryChecked && pcBattle.passed);
  assert.deepEqual(host.fingerprint,fp);assert.equal(pcBattle.runtimeSHA256,fp.runtimeSHA256);
  assert.equal(host.zip.sha256,pc.zip.sha256);assert.equal(host.nativeVersion,'2.0.9.0');for(const id of S.heroes)assert(pcBattle.operators[id].enteredBattle);
  copyVerified(pc.zip.file,fileFor('pc'),pc.zip.sha256);
  if(process.argv.includes('--copy-pc')){console.log(fileFor('pc'));return;}
  const apk=S.read(pkg+'android-proof.json');
  assert(apk.passed && apk.verification.signatureVerified && apk.previousPreview.sameSignature && apk.previousPreview.sameApplicationId && apk.versionCode===2000901);
  assert.equal(apk.runtimeSHA256,fp.runtimeSHA256);assert.equal(apk.artifact.sha256,W.fileHash(fileFor('android')));
  const files=[],evidence={};
  function proof(label,file){const report=S.read(file);assert(report.passed,file);assert.equal(report.runtimeSHA256,fp.runtimeSHA256,file);evidence[label]=ref(file);return report;}
  for(const platform of ['pc','android']){
    const d=proof(platform,pkg+platform+'-distribution-inventory.json');assert.equal(path.resolve(d.artifact),fileFor(platform));
    assert.equal(d.artifactSHA256,W.fileHash(d.artifact));assert.equal(d.sourceSHA256,gate.sourceSHA256);assert.equal(d.inventorySHA256,gate.inventorySHA256);
    assert.equal(d.verifiedPackagedFiles+d.intentionalOmissions.length,gate.files);
    files.push({platform,file:fileFor(platform),bytes:d.bytes,sha256:d.artifactSHA256});
  }
  proof('apk',pkg+'android-proof.json');proof('host',pkg+'pc-host/native-host.json');proof('battle',pkg+'pc-battle.json');
  proof('rules',prefix+'rules-final.json');proof('network',prefix+'network/proof.json');
  for(const id of S.heroes)proof('combat-'+id,prefix+'client-final/'+id+'-client.json');
  const views={};for(const device of ['pc','mobile'])views[device]=proof(device+'Presentation',prefix+'presentation-final/'+device+'/report.json');
  for(const key of ['pc','mobile']){assert.equal(views[key].documentSHA256,S.read(S.source).roots['moba_single.html'].sha256);assert(views[key].visualReview);assert.equal(views[key].visual.length,36);}
  const spectatorFile=prefix+'network/reconnect-spectator.json';
  const spectator=fs.existsSync(spectatorFile)?proof('reconnectSpectator',spectatorFile):null;
  for(const row of a.cases){
    const {category,surface,target,device,theme}=row;
    let receipt=null,img=null,note=null;const phone=device==='mobile-simulated',v=views[phone?'mobile':'pc'];
    if(category==='rules'&&surface!=='rank-growth')receipt=evidence.rules;
    if(category==='platform'&&surface==='package-integrity')receipt=evidence[target];
    if(category==='network'&&(surface==='command-and-delta'||surface==='visibility'&&target!=='lee'))receipt=evidence.network;
    if(category==='network'&&spectator&&(surface==='reconnect'||surface==='spectator')&&(surface==='reconnect'?spectator.owner?.hero===target:[spectator.owner?.hero,spectator.opponent?.hero].includes(target)))receipt=evidence.reconnectSpectator;
    if(category==='vfx-audio'&&device==='pc'&&['audio','cleanup'].includes(surface)){receipt=evidence['combat-'+target];note='浏览器运行原版音频的解码、播放和技能结束清理检查。';}
    if(category==='operator'){
      const view={'select-avatar':'menu','detail-avatar':'detail','bp-background':'draft','deployment':'deployment'}[surface];
      const shot=view && v.visual.find(s=>s.view===view&&s.key===target&&s.theme===theme);
      if(shot){const location=shot.file.replaceAll('\\','/');img=ref(location);assert.equal(img.sha256,shot.sha256);
        receipt=evidence[(phone?'mobile':'pc')+'Presentation'];note='审看最终候选对应设备和主题的构图、干员身份与前景遮挡。';}
    }
    if(receipt){row.status='passed';row.evidence=[{...receipt,kind:'report',runtimeSHA256:fp.runtimeSHA256}];if(img)row.evidence.push({...img,kind:'image',runtimeSHA256:fp.runtimeSHA256});
      if(note&&row.review)row.review={by:'Codex',method:row.review,note};if(['pc','mobile-simulated'].includes(device))row.environment.renderer='software';}
  }
  S.save(c.acceptance,a);
  const documents={};for(const [name,f] of Object.entries({'更新与使用说明.md':'docs/releases/2.0.9-preview.md','2.0.9-preview-source.json':S.source,'2.0.9-preview-files.json':S.inventory})){documents[name]=ref(f);copyVerified(f,path.join(dir,name),documents[name].sha256);}
  put(path.join(dir,'SHA256SUMS.txt'),[...files.map(f=>[f.sha256,path.basename(f.file)]),...Object.entries(documents).map(([n,v])=>[v.sha256,n])].map(v=>v.join('  ')).join('\r\n')+'\r\n');
  const receipt='docs/releases/2.0.9-preview.json',record={schema:1,id:S.id,version:S.version,passed:true,preview:true,formalRelease:false,releaseApproval:false,directory:dir,source:ref(S.source),inventory:ref(S.inventory),acceptance:ref(c.acceptance),testedSourceFingerprint:fp,files,documents,evidence,android:{applicationId:apk.applicationId,nativeVersion:apk.nativeVersion,versionCode:apk.versionCode,signerSHA256:apk.signerSHA256,actualAndroidDeviceTested:false},cloudDeployed:false,githubPushed:false};
  const rendered=JSON.stringify(record,null,2)+'\n';put(receipt,rendered);put(path.join(dir,'交付回执.json'),rendered);
  c.previewDelivery=receipt;c.previewArtifacts=files;
  state.latestPreviewDelivery={version:S.version,preview:true,receipt,receiptSHA256:ref(receipt).sha256,directory:dir,source:record.source,testedSourceFingerprint:fp,platforms:['pc','android'],androidApplicationId:apk.applicationId,cloudDeployed:false};
  state.task.stage='preview_delivered';state.task.status='complete';state.task.evidence=receipt;state.task.evidenceSHA256=ref(receipt).sha256;
  for(const r of state.task.requirements)r.status='implemented';
  state.task.requirements.find(r=>r.category==='platform').status='verified';
  state.task.remaining=['正式发布的未测矩阵项见 '+c.acceptance+'，包括安卓真机与真机外放。'];
  state.task.nextAction=state.nextAction='下一次从 2.0.9 双端预览的冻结来源续接。';state.updatedAt=new Date().toISOString();S.save(S.stateFile,state);
  assert(W.check({root:S.root}).passed);console.log(JSON.stringify(files));
}
run();
