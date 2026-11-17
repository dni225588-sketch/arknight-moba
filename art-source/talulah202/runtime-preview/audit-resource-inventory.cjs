'use strict';
// Read-only with respect to all game/build files. Writes one isolated audit report.
const fs=require('fs'), path=require('path'), crypto=require('crypto'), assert=require('assert/strict');
const root=path.resolve(__dirname,'../../..'), source=path.join(root,'art-source/talulah202'), build=path.join(__dirname,'build'), assets=path.join(build,'assets');
const readJson=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const receipt=readJson(path.join(build,'receipt.json')), runtime=fs.readFileSync(path.join(assets,receipt.runtime),'utf8');
assert.equal(digest(path.join(assets,receipt.runtime)),receipt.runtimeSHA,'runtime differs from build receipt');
const manifest=readJson(path.join(build,'assets-manifest.json')), audio=readJson(path.join(build,'sound-manifest.json'));
const icons=readJson(path.join(source,'assets/icons/native-reference/manifest.json'));
const extra=readJson(path.join(source,'assets/icons/guarding-flame-e-manifest.json'));
const portraits=readJson(path.join(source,'assets/portrait-native/manifest.json'));
const operatorFx=readJson(path.join(source,'fx/operator-native/provenance.json'));
const nativeAudio=readJson(path.join(source,'audio/operator-native/manifest.json'));
const rows=[];
function add(category,src,dest,method,reference,expected) {
 const output=path.join(assets,dest); assert(fs.existsSync(src),'missing source '+src); assert(fs.existsSync(output),'missing build asset '+dest);
 const sourceSha=digest(src),outputSha=digest(output); assert.equal(sourceSha,outputSha,'source/output mismatch '+dest);
 if(expected)assert.equal(sourceSha,expected,'provenance mismatch '+dest);
 const bytes=fs.statSync(output).size,entry=manifest[dest];
 if(entry){assert.equal(entry.bytes,bytes,'manifest byte count mismatch '+dest);assert.equal(entry.sha256,outputSha,'manifest hash mismatch '+dest);assert(typeof entry.mime==='string'&&entry.mime.length>0,'manifest MIME missing '+dest);}
 rows.push({category,source:path.resolve(src),output:path.resolve(output),bytes,sha256:outputSha,reference,lookup:method,listedInGameManifest:!!entry});
}
for(const [kind,stem] of [['front','char_4247_oxi'],['walk','build_char_4247_oxi']])for(const ext of ['skel','atlas','png'])add('operator-model',path.join(source,'assets/model',kind,stem+'.'+ext),`talulah202-${kind}.${ext}`,'literal in generated runtime','assets/model/source-manifest.json');
for(const name of ['fire_29','star_21','smoke_26','trail_05','star_02','star_56'])add('fx-boss',path.join(source,'preview/fx',name+'.png'),`talulah202-fx-${name}.png`,'loaded from dynamic texture list','preview/fx/provenance.json');
for(const name of ['amiya2_08','yato2_02','zuole_sale_17_03','enemy_bldbld_02','trail_420','star_294','flow_363','flow_365','fire_78']){const v=operatorFx.textures.find(x=>x.file===name+'.png');assert(v);add('fx-operator',path.join(source,'fx/operator-native',v.file),`talulah202-fx-${name}.png`,'loaded from dynamic texture list','fx/operator-native/provenance.json',v.sha256);}
for(const [action,index] of [['q',1],['w',2],['r',3]]){const v=icons.items.find(x=>x.name==='skill_icon_skchr_oxi_'+index);assert(v);add('skill-icon-native',path.join(source,'assets/icons/native-reference',v.filename),`talulah202-icon-${action}.png`,'dynamic HUD action','assets/icons/native-reference/manifest.json',v.sha256);}
add('skill-icon-custom',path.join(source,'assets/icons',extra.png.file),'talulah202-icon-extra.png','dynamic HUD action','assets/icons/guarding-flame-e-manifest.json',extra.png.sha256);
for(const [f,d] of [['avatar.png','talulah202-avatar.png'],['illustration.png','talulah202-illustration.png']]){const v=portraits.items.find(x=>x.file===f);assert(v);add('operator-portrait',path.join(source,'assets/portrait-native',f),d,'literal in generated runtime','assets/portrait-native/manifest.json',v.sha256);}
for(const [key,v] of Object.entries(audio.files)){assert.equal(v.file,`talulah202-sfx-${key}.wav`);if(v.kind==='operator')assert(Object.values(nativeAudio.clips).some(x=>x.sha256===v.sha256),'audio missing native provenance '+key);add('sound-'+v.kind,v.source,v.file,'soundFiles dictionary loaded by client hook','build/sound-manifest.json',v.sha256);}
const nativeCopies=readJson(path.join(source,'native-source/runtime-copy-list.json'));
for(const entry of nativeCopies.items)add('native-runtime',entry.source,entry.file,'native runtime JSON and referenced textures','native-source/runtime-copy-list.json',entry.sha256);
assert.equal(rows.length,37+nativeCopies.items.length);assert(rows.every(x=>x.listedInGameManifest),'required asset missing from manifest');
for(const literal of ['talulah202-avatar.png','talulah202-illustration.png','talulah202-front.skel','talulah202-walk.skel','talulah202-icon-','talulah202-fx-','talulah202-sfx-'])assert(runtime.includes(literal),'runtime reference missing: '+literal);
const all=fs.readdirSync(assets).filter(x=>x.startsWith('talulah202-')),referenced=new Set(rows.map(x=>path.basename(x.output))),other=all.filter(x=>!referenced.has(x));
const inputs=['heroes/talulah202.cjs','art-source/talulah202/core.js','art-source/talulah202/spec.json','art-source/talulah202/patch-core.cjs','art-source/talulah202/model-calibration.js','art-source/talulah202/input-prototype/controller.js','art-source/talulah202/fx/events.cjs','art-source/talulah202/fx/three-adapter.cjs','art-source/talulah202/runtime-preview/client-hook.js','art-source/talulah202/runtime-preview/build.cjs'].map(p=>({path:path.join(root,p),sha256:digest(path.join(root,p))}));
const report={status:'ISOLATED PREVIEW AUDIT - NOT RELEASE',auditedAt:new Date().toISOString(),sourceGame:receipt.sourceGame,runtime:receipt.runtime,runtimeSHA256:receipt.runtimeSHA,sourceCoreMatchesReceipt:digest(path.join(source,'core.js'))===receipt.coreSourceSHA,sourceSpecMatchesReceipt:digest(path.join(source,'spec.json'))===receipt.specSHA,rows,otherBuildAssets:other,inputs,limitations:['This inventories the exact static build copy table and runtime loader lists; it does not trace every branch exercised during a live battle.','Other build assets may be stale or copied but unreferenced; do not delete them on the basis of this report.','The operator and BOSS source provenance does not establish redistribution rights.','The preview shares the baseline game assets; those existing dependencies are not enumerated here.']};
const target=path.join(__dirname,'resource-inventory-audit.json');fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({target,count:rows.length,unlisted:rows.filter(x=>!x.listedInGameManifest).length,other,sourceCoreMatchesReceipt:report.sourceCoreMatchesReceipt,sourceSpecMatchesReceipt:report.sourceSpecMatchesReceipt}));
