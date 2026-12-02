'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const W=require('./workflow.cjs'),S=require('./release-equip212.cjs');
const {profile}=require('./formal-release-profile.cjs').locate();

function main(mode){
  assert(['stage','deliver'].includes(mode));
  const state=S.read(S.stateFile), c=state.candidate;
  assert.equal(state.task.id,S.id);assert.equal(c.source,S.source);assert.equal(c.version,profile.version);
  const ctx=W.context(S.root,c),receipt=S.read(c.acceptance),prior=S.read(profile.previousOfficial);
  const out=path.join(path.dirname(prior.directory),'灰烬交汇_v'+profile.version);
  const staging=path.join(path.dirname(out),'.待交付-'+S.id);
  const deliveryRoot=fs.realpathSync.native(path.dirname(prior.directory));
  for(const pathToCheck of [out,staging]){
    assert.equal(path.dirname(path.resolve(pathToCheck)).toLowerCase(),deliveryRoot.toLowerCase());
    if(fs.existsSync(pathToCheck))assert.equal(fs.realpathSync.native(pathToCheck).toLowerCase(),path.resolve(pathToCheck).toLowerCase());
  }
  const files=[],platforms={},artifacts=[];
  const disk=p=>path.resolve(S.root,p);
  function report(relative){
    const p=profile.reports+'/'+relative,r=S.read(p);
    assert.equal(r.passed,true,p);assert.equal(r.runtimeSHA256||r.fingerprint?.runtimeSHA256||r.workflowFingerprint?.runtimeSHA256,ctx.fp.runtimeSHA256,p);
    return {r,ref:{path:p,sha256:S.hash(p),kind:'report',runtimeSHA256:ctx.fp.runtimeSHA256}};
  }
  for(const [platform,suffix,proofFile,entryFile] of [['pc','PC.zip','proof.json','normal-entry.json'],['android','安卓.apk','apk-integrity.json','apk-touch-entry.json']]){
    const name='灰烬交汇_v'+profile.version+'_'+suffix,input=profile.work+'/dist/'+name;
    const {r,ref}=report(platform+'/'+proofFile),entry=report(platform+'/'+entryFile);
    const bytes=fs.statSync(input).size,sha256=S.hash(input);
    assert.equal(sha256,r.zip?.sha256||r.sha256);assert.equal(r.version,profile.version);assert.deepEqual(r.fingerprint||r.workflowFingerprint,ctx.fp);
    const item=entry.r.activeEquipment;
    assert.equal(item.item,'arena_2003');assert.equal(item.effect,'potion');assert(Number.isSafeInteger(item.eventId)&&item.eventId>0);
    assert.equal(item.inventoryBefore+1,item.inventoryAfterPurchase);assert.equal(item.inventoryBefore,item.inventoryAfterUse);
    let info;
    if(platform==='pc'){
      assert(r.checks.actualHost&&r.checks.actualExeExtraction&&r.checks.allExtractedAssetHashes);
      assert.equal(r.nativeVersion,profile.version+'.0');info={nativeVersion:r.nativeVersion};
    }else{
      assert.equal(entry.r.apkSHA256,sha256);assert.equal(r.previousVersionCode,prior.platforms.android.versionCode);
      assert.equal(r.applicationId,prior.platforms.android.applicationId);assert.equal(r.signerSHA256,prior.platforms.android.signerSHA256);
      assert(r.upgradeContinuityVerified&&r.versionCode>r.previousVersionCode);
      info=Object.fromEntries(['applicationId','versionCode','previousVersionCode','signerSHA256','upgradeContinuityVerified','actualAndroidDeviceTested'].map(k=>[k,r[k]]));
    }
    artifacts.push({platform,path:input,bytes,sha256,proof:{path:ref.path,sha256:ref.sha256}});
    platforms[platform]={file:path.join(out,name),bytes,sha256,proof:ref.path,proofSHA256:ref.sha256,...info};
    files.push({name,input,sha256});
    Object.assign(receipt.cases.find(row=>row.target===platform&&row.surface==='package-integrity'),{status:'passed',environment:{device:'platform',platform},evidence:[ref,entry.ref]});
  }
  files.push(...[S.source,S.inventory,'docs/releases/'+profile.version+'.md'].map(input=>({name:input.endsWith('.md')?'更新与使用说明.md':path.basename(input),input,sha256:S.hash(input)})));
  const sums=files.map(f=>f.sha256+'  '+f.name).join('\r\n')+'\r\n';
  const dest=fs.existsSync(out)?out:staging;
  fs.mkdirSync(dest,{recursive:true});
  assert.equal(fs.realpathSync.native(dest).toLowerCase(),path.resolve(dest).toLowerCase());
  for(const file of files){
    const p=path.join(dest,file.name);
    if(dest===staging&&!fs.existsSync(p))fs.copyFileSync(disk(file.input),p,fs.constants.COPYFILE_EXCL);
    assert.equal(S.hash(p),file.sha256,p);
  }
  const sumsPath=path.join(dest,'SHA256SUMS.txt');
  if(dest===staging&&!fs.existsSync(sumsPath))fs.writeFileSync(sumsPath,sums,{flag:'wx'});
  assert.equal(fs.readFileSync(sumsPath,'utf8'),sums);
  assert.deepEqual(fs.readdirSync(dest).sort(),[...files.map(f=>f.name),'SHA256SUMS.txt'].sort());
  if(mode==='stage'){
    const copies=Object.fromEntries(Object.entries(platforms).map(([key,value])=>[key,{...value,file:path.join(dest,path.basename(value.file))}]));
    S.save(profile.reports+'/staged-packages.json',{passed:true,version:profile.version,formalRelease:true,directory:dest,sourceSHA256:c.sourceSHA256,runtimeSHA256:ctx.fp.runtimeSHA256,fingerprint:ctx.fp,platforms:copies});
    console.log('Both native packages validated from their actual content and copied to '+dest);
    return;
  }
  const cleanup=report('cleanup.json');
  const cleanupCase=receipt.cases.find(r=>r.target==='old-build-cleanup');
  assert.equal(cleanupCase.status,'passed');cleanupCase.evidence=[...cleanupCase.evidence.filter(e=>e.path!==cleanup.ref.path),cleanup.ref];
  c.artifacts=artifacts;
  for(const r of state.task.requirements.filter(r=>r.phase==='deliver'))r.status='verified';
  S.save(S.acceptance,receipt);S.save(S.stateFile,state);
  const gate=W.gate({root:S.root,phase:'deliver'});
  if(dest===staging)fs.renameSync(staging,out);
  for(const file of files)assert.equal(S.hash(path.join(out,file.name)),file.sha256);
  S.save(profile.reports+'/delivery-gate.json',gate);
  const file='docs/releases/'+profile.version+'.json';
  S.frozen(file,S.json({schema:1,passed:true,version:profile.version,preview:false,formalRelease:true,
    createdAt:fs.existsSync(file)?S.read(file).createdAt:new Date().toISOString(),directory:out,source:ctx.meta,sourceReceipt:S.source,sourceSHA256:c.sourceSHA256,
    inventory:S.inventory,inventorySHA256:c.inventorySHA256,fingerprint:ctx.fp,platforms,acceptance:{path:S.acceptance,sha256:S.hash(S.acceptance)},
    validation:{workflowGate:gate,cleanup:cleanup.ref},cloudDeployed:false}));
  if(state.latestNativeDelivery.version!==profile.version)(state.nativeDeliveryHistory??=[]).push(state.latestNativeDelivery);
  state.latestNativeDelivery={version:profile.version,receipt:file,receiptSHA256:S.hash(file),source:S.source,sourceSHA256:c.sourceSHA256,inventory:S.inventory,inventorySHA256:c.inventorySHA256,fingerprint:ctx.fp,directory:out,cloudDeployed:false};
  state.project.currentDistributionVersion=profile.version;state.project.currentMaintenanceSource=S.source;
  Object.assign(state.task,{status:'complete',stage:'delivered',remaining:[],cleanup:cleanup.ref,nextAction:'2.0.12 双端正式包已交付。云端版本见 latestCloudDeployment。'});
  state.nextAction=state.task.nextAction;state.updatedAt=new Date().toISOString();S.save(S.stateFile,state);console.log(out);
}
main(process.argv[2]);
