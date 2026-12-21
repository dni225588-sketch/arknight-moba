'use strict';
// Derive this preview wrapper from the pinned native base and its reversible packaging patches.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),W=require('./workflow.cjs'),root=path.resolve(__dirname,'..');
const prev=require('../art-source/release205/native-identity.cjs'),hex=require('../art-source/package206/android-identity.cjs');
const gate=require('./duke234-preview-gate.cjs').check();
const out=path.join(root,'.local/duke234-pack',gate.tag,'native/android'),base=require('../art-source/release204/native-base203.json'),meta=require(path.join(root,gate.source));
const report={schema:1,platform:'android',preview:true,formalRelease:false,versionCode:2010100,versionName:'2.1.1-preview',source:gate.source,runtimeSHA256:meta.runtimeSHA256,files:{}};
assert.equal(meta.game,gate.game);
function write(name,result){const file=path.join(out,name);fs.mkdirSync(path.dirname(file),{recursive:true});if(fs.existsSync(file))assert(fs.readFileSync(file).equals(result),name);else fs.writeFileSync(file,result,{flag:'wx'});}
for(const [p,item] of Object.entries(base.files)){if(!p.startsWith('native/android/'))continue;const name=p.slice(15),bytes=fs.readFileSync(path.join(root,p));assert.equal(W.sha(bytes),item.sha256,p);
 const old=prev.patchFile('android/'+name,bytes),h=hex.patchFile(name,old);assert(hex.stripFile(name,h).equals(old)&&prev.stripFile('android/'+name,old).equals(bytes));let result=h;
 if(/\.(?:ps1|xml|py|java|cjs|md|txt|html)$/i.test(name))result=Buffer.from(h.toString('utf8').replaceAll('2.0.6-preview','2.1.1-preview').replaceAll('2.0.6','2.1.1').replaceAll('2000600',String(report.versionCode)).replaceAll('preview-package206-check.cjs','duke234-preview-gate.cjs').replaceAll('海克斯预览</b>','干员预览</b>').replaceAll('灰烬交汇·海克斯预览','灰烬交汇·预览版'));
 write(name,result);report.files[name]={sourceSHA256:item.sha256,sha256:W.sha(result)};
}
const ico='app/src/main/res/mipmap/ic_launcher_preview.xml',buf=Buffer.from(hex.ICON);write(ico,buf);report.files[ico]={sha256:W.sha(buf)};write('preparation.json',Buffer.from(JSON.stringify(report,null,2)+'\n'));console.log(JSON.stringify({files:Object.keys(report.files).length,versionCode:report.versionCode,out}));
