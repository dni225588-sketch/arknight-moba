'use strict';
// Optional, isolated preview adapter. Never used to approve or deliver a formal build.
// Only the host identity changes. The embedded game uses the exact frozen inventory.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const cp=require('node:child_process'), W=require('./workflow.cjs');
const base=require('../art-source/release204/native-base203.json').files;
const identity=require('../art-source/release205/native-identity.cjs');
const pc=require('../art-source/package206/pc-identity.cjs');
const apk=require('../art-source/package206/android-identity.cjs');
const {locate}=require('./native225-profile.cjs');
const root=path.resolve(__dirname,'..'), file=n=>path.join(root,n);
const read=n=>JSON.parse(fs.readFileSync(file(n),'utf8').replace(/^\uFEFF/,''));
const stage='.local/rel225/preview', dist=stage+'/dist';
function put(relative,bytes) {
  const dest=file(stage+'/'+relative);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  if (fs.existsSync(dest)) assert(fs.readFileSync(dest).equals(Buffer.from(bytes)),dest);
  else fs.writeFileSync(dest,bytes,{flag:'wx'});
}
function source(full=true) {
  const {task,candidate:c}=read('docs/project-state.json');
  assert(task.authorized && task.id==='REL-225' && c.status==='frozen');
  const {profile}=locate(c);
  const ctx=W.context(root,c);
  for (const [name,hash] of Object.entries(ctx.meta.sourceBuildInputs)) assert.equal(W.fileHash(file(name)),hash,name);
  W.verifyGame(file(c.game),ctx,{full});
  const assembly=read('reports/rel225/assembly.json');
  assert(assembly.passed && assembly.sourceSHA256===c.sourceSHA256);
  assert.deepEqual(assembly.fingerprint,ctx.fp);
  const binding={passed:true,previewOnly:true,preview:true,formalRelease:false,releaseApproval:false,
    version:profile.version,game:c.game,source:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,
    inventorySHA256:c.inventorySHA256,testedSourceFingerprint:ctx.fp,files:Object.keys(ctx.inventory.files).length};
  return {ctx,profile,binding};
}
function adapt(target,s) {
  const {ctx,profile,binding}=s, m=ctx.meta;
  const files={};
  const record=JSON.stringify({...binding,build:m.build,runtime:m.runtime,bootstrap:m.bootstrap,
    fingerprint:ctx.fp,files:ctx.inventory.files},null,2)+'\n';
  const id=W.sha(record);
  if (target==='pc') files['preview-game-binding.json']=Buffer.from(record);
  if (target==='android') files['app/src/main/res/mipmap/ic_launcher_preview.xml']=Buffer.from(apk.ICON);
  const prefix='native/'+target+'/';
  for(const [source,item] of Object.entries(base)) {
    if(!source.startsWith(prefix)) continue;
    const n=source.slice(prefix.length), bytes=fs.readFileSync(file(source));
    assert.equal(W.sha(bytes),item.sha256,source);
    if(target==='pc') {
      const patched=pc.patchFile(n,bytes,id);
      assert(pc.stripFile(n,patched,bytes,id).equals(bytes));
      if(!['build.ps1','Launcher.cs','game-inventory.cjs','guide.txt'].includes(n)){files[n]=patched;continue;}
      let text=patched.toString().replaceAll('2.0.6',profile.version)
        .replaceAll('ark-moba-hex206-preview',m.build)
        .replaceAll('海克斯206-preview-client','REL225-preview-client')
        .replaceAll('protocol build hex206-preview','protocol build '+m.build)
        .replaceAll('hex207-bootstrap-dev\\.js',m.bootstrap.replace('.','\\.'))
        .replace('_PC_海克斯预览.zip','_PC预览版.zip').replace('_海克斯预览.exe','_PC预览版.exe')
        .replaceAll('海克斯预览','审核预览');
      if(n==='guide.txt') text='灰烬交汇 v2.1.0 · 电脑审核预览（未正式发布）\r\n完整解压后双击「灰烬交汇_v2.1.0_PC预览版.exe」。使用独立缓存，服务器版本需要匹配。\r\n';
      files[n]=Buffer.from(text);
    } else {
      const prev=identity.patchFile('android/'+n,bytes), patched=apk.patchFile(n,prev);
      assert(apk.stripFile(n,patched).equals(prev)&&identity.stripFile('android/'+n,prev).equals(bytes));
      if(!/\.(?:ps1|xml|py|java|cjs|md|txt|html|js)$/i.test(n)){files[n]=patched;continue;}
      let text=patched.toString().replaceAll('2.0.6-preview',profile.version+'-preview')
        .replaceAll('2000600',String(profile.versionCode))
        .replaceAll('talulah202-v1',m.capability.split('-v1-')[0]+'-v1')
        .replaceAll('preview-package206-check.cjs','native225-preview.cjs')
        .replaceAll('海克斯预览','审核预览').replaceAll('离线海克斯与局域网预览','离线与局域网预览');
      if(n==='prepare-assets.cjs') text=text.replace("fs.writeFileSync(path.join(destination,'assets-manifest.json'),JSON.stringify(input.manifest))",
        "assert.equal(input.excluded.length,0);fs.copyFileSync(path.join(input.game,'assets-manifest.json'),path.join(destination,'assets-manifest.json'))");
      files[n]=Buffer.from(text);
    }
  }
  const text=n=>files[n].toString();
  if(target==='pc') {
    assert(text('build.ps1').includes('preview-only')&&text('build.ps1').includes('灰烬交汇_v2.1.0_PC预览版.zip'));
    assert(text('Launcher.cs').includes('未正式发布')&&text('Launcher.cs').includes('REL225-preview-client'));
    assert(text('game-inventory.cjs').includes(m.bootstrap.replace('.','\\.')));
  } else {
    assert(text('app/src/main/AndroidManifest.xml').includes(apk.APP));
    assert(text('app/src/main/AndroidManifest.xml').includes('2.1.0-preview'));
    assert(text('build.ps1').includes('Independent preview source cannot be published')&&text('build.ps1').includes('native225-preview.cjs'));
    assert(text('prepare-assets.cjs').includes('input.excluded.length,0'));
  }
  return files;
}
function build(target,s) {
  const dir=file(stage+'/'+target), out=file(stage+'/'+target+'-build');
  assert(!fs.existsSync(out),'Existing preview build is immutable');
  for (const [n,bytes] of Object.entries(adapt(target,s))) put(target+'/'+n,bytes);
  const pcBuild=target==='pc';
  const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
  const node=process.env.ARK_NODE22||'D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe';
  const args=pcBuild?[path.join(dir,'build.ps1'),'-GameRoot',file(s.profile.game),'-OutputRoot',out,'-NodeExe',node,'-Preview'] :
    [file('tools/native225-preview.ps1'),'-NodeBin',node];
  cp.execFileSync(ps,['-NoProfile','-ExecutionPolicy','Bypass','-File',...args],{windowsHide:true,stdio:'inherit',cwd:root});
  assert.deepEqual(source().binding,s.binding);
  const report=read(stage+'/'+target+'-build/'+(pcBuild?'build-proof-preview.json':'verification/apk-integrity.json'));
  assert(report.passed&&report.preview&&report.packageKind==='preview'&&!report.workflowFingerprint);
  if(pcBuild) {
    assert(report.extractionChecked&&report.nativeVersion==='2.1.0.0');
    assert.deepEqual(report.fingerprint,s.ctx.fp);
  } else {
    assert(report.mode==='preview-signed'&&report.applicationId===apk.APP&&report.signatureVerified&&report.alignmentVerified);
    assert(report.signerSHA256==='727dc5c837b5ae28b72f7d544e0027cd1aca55af9a9ebf33cdd6a5aeddca8d20');
    assert(report.versionCode===s.profile.versionCode&&!report.upgradeOfFormal);
    assert.deepEqual(report.testedSourceFingerprint,s.ctx.fp);
    const inventory=read(stage+'/android-build/verification/asset-snapshot.json');
    const files={...s.ctx.inventory.files};
    for(const key of ['lan-config.json','lan-core.cjs','lan-server.cjs','PRTS地图编辑器.html','地图工作室说明.txt']) delete files[key];
    assert.deepEqual(inventory.files,files);
  }
  const src=pcBuild?report.zip.file:report.apk, hash=pcBuild?report.zip.sha256:report.sha256;
  assert.equal(W.fileHash(src),hash);
  const dest=file(dist+'/灰烬交汇_v2.1.0_'+(pcBuild?'PC预览版.zip':'安卓预览版.apk'));
  fs.mkdirSync(file(dist),{recursive:true});
  fs.linkSync(src,dest);
  assert.equal(W.fileHash(dest),hash);
  console.log(JSON.stringify({preview:true,formalRelease:false,target,dest,sha256:hash}));
}
if (require.main===module) {
  const op=process.argv[2];
  assert([undefined,'audit','pc','android'].includes(op)&&process.argv.length<=3);
  const s=source(op!=='audit');
  if(op==='audit') {
    for(const target of ['pc','android']) console.log(target,Object.keys(adapt(target,s)).length);
  } else if(op===undefined) console.log(JSON.stringify(s.binding));
  else build(op,s);
}
