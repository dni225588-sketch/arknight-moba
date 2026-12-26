const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const W=require(path.resolve('tools/workflow.cjs'));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const save=(p,x)=>fs.writeFileSync(p,JSON.stringify(x,null,2)+'\n');
const stateFile='docs/project-state.json', state=read(stateFile), candidate=state.candidate;
const deliveryFile='docs/releases/2.0.7-preview.json', d=read(deliveryFile);
assert(d.passed && d.preview && !d.cloudDeployed && !d.formalRelease);
assert.deepEqual(d.testedSourceFingerprint,candidate.fingerprint);
const receipt=read('docs/acceptance/HEX-009-b2-package.json');
const proof=p=>({path:p,sha256:W.fileHash(p),kind:'report',runtimeSHA256:candidate.fingerprint.runtimeSHA256});
for(const row of receipt.cases.filter(r=>r.phase==='deliver')) {
 const platform=row.target,p=d.proofs[platform].path,data=read(p),productPath='reports/hex009/b2/'+platform+'-product-rules.json',product=read(productPath);
 assert.equal(W.fileHash(p),d.proofs[platform].sha256);assert(data.passed && product.passed);assert.equal(product.runtimeSHA256,candidate.fingerprint.runtimeSHA256);assert.equal(data.runtimeSHA256,candidate.fingerprint.runtimeSHA256);
 const binary=d.files.find(f=>f.file.endsWith(platform==='pc'?'.zip':'.apk'));assert(binary);assert.equal(binary.sha256,data.artifact.sha256);assert.equal(binary.sha256,product.artifact);assert.equal(W.fileHash(binary.file),binary.sha256);assert.equal(fs.statSync(binary.file).size,data.artifact.bytes);
 Object.assign(row,{status:'passed',evidence:[proof(p),proof(productPath)]});
}
assert(receipt.cases.every(caseRow=>caseRow.status==='passed'));
const finalFile='docs/acceptance/HEX-009.json';receipt.packageAcceptance=proof('docs/acceptance/HEX-009-b2-package.json');delete receipt.packageAcceptance.kind;
receipt.results={implementedCards:63,scope:'双核心击杀归属、己方团队增益与攻击目标、成品复验；本机双人联机握手和三款主题卡面。',loopbackRoom:proof('reports/hex009/b2/room.json')};receipt.delivery={path:deliveryFile,sha256:W.fileHash(deliveryFile)};save(finalFile,receipt);
W.receiptShape(receipt,W.context(process.cwd(),candidate),{templates:read(state.rules.templates)});
state.latestPreviewDelivery={version:d.version,preview:true,receipt:deliveryFile,receiptSHA256:W.fileHash(deliveryFile),directory:d.directory,source:d.source,testedSourceFingerprint:d.testedSourceFingerprint,platforms:['pc','android'],androidApplicationId:'cn.prts.arknightmoba.hexpreview',cloudDeployed:false};
state.candidate.previewArtifacts=d.files.filter(f=>/\.(apk|zip)$/i.test(f.file)).map(f=>({file:f.file,sha256:f.sha256,bytes:f.bytes}));state.candidate.acceptance=finalFile;state.candidate.previewDelivery=deliveryFile;
state.task.status='complete';state.task.stage='delivered';state.task.remaining=[];state.task.delivery=deliveryFile;
state.task.nextAction='2.0.7 双端本地预览已交付；安卓真机和公网联机仍未实测。';state.nextAction=state.task.nextAction;
if(!state.maintenanceSources.some(s=>s.area==='hex009-distance-relics'))state.maintenanceSources.push({area:'hex009-distance-relics',paths:['art-source/hex009/','tools/build-hex009-b2.cjs','tools/test-hex009-survivor.cjs','tools/test-hex009-resolved-scope.cjs','tools/test-hex009-resolved-distance.cjs','tools/test-hex009-card-ui.cjs','tools/build-hex009-b2-package.ps1','tools/hex209-b2-prepare.cjs','tools/hex209-b2-gate.cjs','tools/hex209-b2-proofs.cjs','tools/hex209-b2-host.cjs','tools/hex209-b2-product.cjs','tools/hex209-b2-android.py','tools/hex209-b2-deliver.cjs','tools/finalize-hex009-b2.cjs',finalFile,deliveryFile],verification:'冻结源码、成品验证及交付回执绑定同一2.0.7指纹。'});
state.updatedAt=new Date().toISOString();save(stateFile,state);
console.log(JSON.stringify(d.files.filter(f=>/\.(apk|zip)$/.test(f.file))));
