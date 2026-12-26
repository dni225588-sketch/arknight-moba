'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const W = require('./workflow.cjs');
const identity205 = require('../art-source/release205/native-identity.cjs');
const originalFiles = require('../art-source/release204/native-base203.json').files;

const {profile} = require('./formal-release-profile.cjs').locate();
const root = path.resolve(__dirname, '..');
const local = path.join(root, profile.work);
const stage = path.join(local, 'native-pc');
const reportDir = path.join(root, profile.reports, 'pc');
const dist = path.join(local, 'dist');
const { version } = profile;
const terminal=version==='2.5.3' ? require('./native2530-pc.cjs') :
  version==='2.5.2' ? require('./native2520-pc.cjs') :
  version==='2.5.1' ? require('./native2510-pc.cjs') :
  version==='2.5.0' ? require('./native2500-pc.cjs') :
  version==='2.4.9' ? require('./native2490-pc.cjs') :
  version==='2.1.2' ? require('./native2120-pc.cjs') : version==='2.1.1' ? require('./native2110-pc.cjs') : null;
const source = 'docs/releases/'+version+'-source.json';
const nativeVersion = version+'.0';
const exeName = '灰烬交汇_v'+version+'_PC.exe';
const zipName = '灰烬交汇_v'+version+'_PC.zip';
const node22 = process.versions.node.startsWith('22.') ? process.execPath :
  process.env.ARK_NODE22 || 'D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe';
const powershell = path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
const read = f => JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const asJson = x => JSON.stringify(x,null,2)+'\n';

function put(f,data) {
  fs.mkdirSync(path.dirname(f),{recursive:true});
  if (fs.existsSync(f)) assert(fs.readFileSync(f).equals(Buffer.from(data)),'Existing bytes differ: '+f);
  else fs.writeFileSync(f,data,{flag:'wx'});
}
function replace(s,old,value) {
  assert(s.includes(old),'Missing native source anchor '+old);
  return s.split(old).join(value);
}
function active() {
  const c=read(path.join(root,'docs/project-state.json')).candidate;
  assert.equal(c?.source,source);
  const ctx=W.context(root,c), m=ctx.meta;
  assert.equal(m.version,version);assert.equal(m.formalRelease,true);
  assert.equal(m.preview,false);assert.equal(m.game,profile.game);assert.equal(m.build,profile.build);
  for(const value of [m.runtime,m.bootstrap])assert(/^[a-z0-9-]+\.js$/.test(value));
  assert(/^[a-z0-9-]+$/.test(m.build)&&!m.build.includes('preview'));
  return {c,ctx,m};
}
function adapted(name,before,m,inventoryHash) {
  let body=identity205.patchFile('pc/'+name,before);
  assert(identity205.stripFile('pc/'+name,body).equals(before));
  if(!['build.ps1','guide.txt','Launcher.cs','game-inventory.cjs'].includes(name))return body;
  let s=body.toString('utf8').replaceAll('2.0.5',version)
    .replaceAll('ark-moba-release-205',m.build).replaceAll('内置云联机205-client','内置联机'+version+'-client');
  if(name==='game-inventory.cjs'){
    s=replace(s,'protocol build 205','protocol build '+m.build);
    s=replace(s,'(runtime-05-[a-f0-9]+\\.js)','('+m.runtime.replace('.','\\.')+')');
    s=replace(s,'(bootstrap199-[a-f0-9]+\\.js)','('+m.bootstrap.replace('.','\\.')+')');
    const prefix="assert(item.sha256.startsWith(name.match(/-([a-f0-9]+)\\.js$/)[1]),'Content-hashed entry script changed without renaming: '+name);";
    s=replace(s,prefix,"assert.equal(item.sha256,binding.files['assets/'+name].sha256,'Frozen entry script changed: '+name);");
    const match=' const html=fs.readFileSync';
    s=replace(s,match," const bytes=fs.readFileSync(path.join(__dirname,'formal-files.json'));assert.equal(sha(bytes),"+JSON.stringify(inventoryHash)+");const binding=JSON.parse(bytes);\n"+
      " const actual=Object.fromEntries([...roots.map(r=>[r.name,{bytes:r.bytes,sha256:r.sha256}]),...assets.map(r=>['assets/'+r.name,{bytes:r.bytes,sha256:r.sha256}])]);assert.deepEqual(actual,binding.files,'Source inventory differs from frozen release');\n"+match);
  }
  if(name==='build.ps1'){
    s=replace(s,'^runtime-05-[a-f0-9]+\\.js$','^'+m.runtime.replace('.','\\.')+'$');
    s=replace(s,"'ARK moba.exe'","'"+exeName+"'");
    s=replace(s,"'guide.txt','game-inventory.cjs','build.ps1'","'guide.txt','game-inventory.cjs','build.ps1','formal-files.json'");
  }
  if(name==='guide.txt'){
    const guide=['2.5.0','2.5.1','2.5.2','2.5.3'].includes(version) ? [
      '在「干员编成」选择仇白、赫拉格、重岳或弑君者，点击「快速演习」即可出战。',
      '仇白和赫拉格使用 Q、E、R。重岳和弑君者在 PRTS 方案下使用 Q、空格、E、R，LOL 方案下使用 Q、W、E、R。两人的 E 自动升级，需手动施放。'
    ] : ['在「干员编成」选择'+profile.operatorName+'，点击「快速演习」即可出战。'];
    s=['灰烬交汇 v'+version+' · Windows 正式版','','完整解压 ZIP 后双击「'+exeName+'」。首次启动会准备本地资源。',...guide,'联机时请与使用相同版本的服务器和队友组队。',''].join('\r\n');
  }
  if(version==='2.5.3' && name==='guide.txt')s=s.replace('首次启动会准备本地资源。','首次启动会准备本地资源。按 Alt + Enter 切换全屏。\r\n本版调整缄默德克萨斯、老鲤和歌蕾蒂娅，并修复防御塔被摧毁后仍会挡路的问题。');
  if(version==='2.5.2' && name==='guide.txt')s=s.replace('首次启动会准备本地资源。','首次启动会准备本地资源。按 Alt + Enter 切换全屏，对局加载时会保持当前模式。\r\n特雷西斯的普攻改用绯月剑弧，Q 剑气的刃口随释放方向转动。');
  if(terminal && name==='Launcher.cs')return terminal.launcher(Buffer.from(s));
  if(terminal && name==='build.ps1')return terminal.buildFile(Buffer.from(s));
  if(terminal && name==='guide.txt')s=s.replace('联机时请与使用相同版本的服务器和队友组队。','使用已解锁干员进入「血魔大君的试炼」，摧毁敌方水晶后可在本机解锁血魔大君。\r\n联机时请与使用相同版本的服务器和队友组队。');
  if(['2.1.2','2.4.9','2.5.0','2.5.1','2.5.2','2.5.3'].includes(version) && name==='guide.txt')s=s.replace('使用已解锁干员进入','在「设置 → 常规设置」开启开发模式可在本机解锁全部 BOSS，关闭后恢复试炼解锁状态。\r\n使用已解锁干员进入');
  return Buffer.from(s,'utf8');
}
function prepare(a) {
  const {m,c,ctx}=a;
  W.verifyGame(path.resolve(root,m.game),ctx,{full:true});
  put(path.join(stage,'formal-files.json'),fs.readFileSync(path.join(root,c.inventory)));
  const inputs={}, files=['Launcher.cs','build.ps1','game-inventory.cjs','guide.txt','host.cmd','launcher-art/splash-cover.png'];
  if(terminal){
    files.splice(files.indexOf('launcher-art/splash-cover.png'),1);
    const index=terminal.index(ctx);
    put(path.join(stage,'asset-sha256.txt'),index);
    inputs['asset-sha256.txt']={sourceSHA256:c.inventorySHA256,nativeSHA256:W.sha(index)};
    inputs['formal-files.json']={sourceSHA256:c.inventorySHA256,nativeSHA256:c.inventorySHA256};
    assert.equal(W.fileHash(node22),terminal.node22SHA256);
  }
  for(const name of files){
    const key='native/pc/'+name,orig=fs.readFileSync(path.join(root,key));
    assert.equal(W.sha(orig),originalFiles[key].sha256,key);
    const bytes=adapted(name,orig,m,c.inventorySHA256);
    put(path.join(stage,name),bytes);inputs[name]={sourceSHA256:originalFiles[key].sha256,nativeSHA256:W.sha(bytes)};
  }
  const launcher=fs.readFileSync(path.join(stage,'Launcher.cs'),'utf8');
  assert(launcher.includes('AssemblyFileVersion("'+nativeVersion+'")')&&launcher.includes('AssemblyVersion("'+nativeVersion+'")')&&launcher.includes('const string Build="'+m.build+'"'));
  const inventory=require(path.join(stage,'game-inventory.cjs')).inspect(path.resolve(root,m.game));
  assert.equal(inventory.runtime,m.runtime);assert.equal(inventory.loader,m.bootstrap);assert.equal(inventory.nativeVersion,nativeVersion);
  const info={schema:1,passed:true,release:true,preview:false,version,nativeVersion,build:m.build,source,sourceSHA256:c.sourceSHA256,
    inventory:c.inventory,inventorySHA256:c.inventorySHA256,runtimeSHA256:m.runtimeSHA256,fingerprint:ctx.fp,files:inputs,
    assets:inventory.assets.length,assetBytes:inventory.assetBytes,roots:inventory.roots,adapterSHA256:W.fileHash(__filename),
    preparedNativeSource:true,allGameInputsVerified:true};
  put(path.join(reportDir,'native-source.json'),asJson(info));
}
function build(a) {
  const gate=W.gate({root,phase:'package',platform:'pc'});assert.deepEqual(gate.fingerprint,a.ctx.fp);
  prepare(a);
  fs.mkdirSync(reportDir,{recursive:true});
  const out=fs.mkdtempSync(path.join(local,'pc-build-'));
  cp.execFileSync(powershell,['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(stage,'build.ps1'),
    '-NodeExe',node22,'-GameRoot',path.resolve(root,a.m.game),'-OutputRoot',path.join(out,'product')],
    {windowsHide:true,stdio:'inherit'});
  const proof=read(path.join(out,'product/build-proof.json'));
  if(terminal){
    const files=read(path.join(reportDir,'native-source.json')).files;
    assert.deepEqual(proof.sourceHashes,Object.fromEntries(Object.entries(files).map(([key,v])=>[key,v.nativeSHA256])));
    assert(!proof.embeddedResources['splash.png']&&proof.embeddedResources['asset-sha256.txt']===proof.sourceHashes['asset-sha256.txt']);
  }
  assert(proof.passed&&!proof.preview&&proof.extractionChecked);assert.equal(proof.nativeVersion,nativeVersion);
  assert.deepEqual(proof.fingerprint,a.ctx.fp);assert.equal(proof.build,a.m.build);
  assert.equal(path.basename(proof.exe.file),exeName);assert.equal(path.basename(proof.zip.file),zipName);
  assert.equal(W.fileHash(proof.zip.file),proof.zip.sha256);
  fs.mkdirSync(dist,{recursive:true});
  const zip=path.join(dist,zipName);if(!fs.existsSync(zip))fs.linkSync(proof.zip.file,zip);assert.equal(W.fileHash(zip),proof.zip.sha256);
  put(path.join(reportDir,'build.json'),asJson({...proof,source,sourceSHA256:a.c.sourceSHA256,runtimeSHA256:a.m.runtimeSHA256,
    artifact:zip,physicalBuildDirectory:path.join(out,'product')}));
}
if(require.main===module) {
  const mode=process.argv[2];assert(['--prepare','--build'].includes(mode));
  if(mode==='--prepare')prepare(active());else build(active());
}
module.exports={root,local,dist,stage,reportDir,source,version,nativeVersion,exeName,zipName,active,read,put,asJson};

