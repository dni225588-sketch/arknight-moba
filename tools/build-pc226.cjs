'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const W = require('./workflow.cjs');
// PC-226 is a shell revision. Consume the exact 2.1.0 game without rebranding it.
const adapt=require('../art-source/pc226/adapt.cjs');
const profile={version:'2.1.0',work:'.local/pc226',reports:'reports/pc226',game:'.local/rel225/game',build:'ark-moba-release-2100'};
const root = path.resolve(__dirname, '..');
const local = path.join(root, profile.work);
const stage = path.join(local, 'native-pc');
const reportDir = path.join(root, profile.reports, 'pc');
const dist = path.join(local, 'dist');
const { version } = profile;
const source = 'docs/releases/'+version+'-source.json';
const nativeVersion = version+'.0';
const exeName = '灰烬交汇_v'+version+'_PC.exe';
const zipName = '灰烬交汇_v'+version+'_PC_R1.zip';
const node22='D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe';
const powershell = path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
const read = f => JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const asJson = x => JSON.stringify(x,null,2)+'\n';

function put(f,data) {
  fs.mkdirSync(path.dirname(f),{recursive:true});
  if (fs.existsSync(f)) assert(fs.readFileSync(f).equals(Buffer.from(data)),'Existing bytes differ: '+f);
  else fs.writeFileSync(f,data,{flag:'wx'});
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

const original='reports/rel225/native/pc/native-source.json';
const temp=path.join(local,'temp');
const platformEnv={...process.env,TMP:temp,TEMP:temp};
function prepare({m,c,ctx}){
  assert.equal(c.sourceSHA256,'20bbf0217120b8d4eb990be358ddfbfd3f0799dd681631f20254e975c0d87e23');
  assert.equal(W.fileHash(path.join(root,original)),'b2a448efa3c23cf15e767c606322ffe523e053895b665648aed25a7ebb7c20c5');
  const parent=read(path.join(root,original)),prev=read(path.join(root,'docs/releases/2.1.0.json'));
  assert.deepEqual(ctx.fp,parent.fingerprint);assert.equal(W.fileHash(prev.platforms.pc.file),prev.platforms.pc.sha256);
  assert.equal(W.fileHash(node22),'33b1bc1a8aca11fd5a4f2699e51019c63c0af30cf437701d07af69be7706771b');
  W.verifyGame(path.resolve(root,m.game),ctx,{full:true});
  fs.mkdirSync(temp,{recursive:true});fs.mkdirSync(reportDir,{recursive:true});
  const update={};
  for(const [name,item] of Object.entries(parent.files)){
    const raw=fs.readFileSync(path.join(root,'.local/rel225/native-pc',name));
    assert.equal(W.sha(raw),item.nativeSHA256);
    if(name==='launcher-art/splash-cover.png')continue;
    const data=name==='Launcher.cs'?adapt.launcher(raw):name==='build.ps1'?adapt.build(raw):raw;
    put(path.join(stage,name),data);update[name]=W.sha(data);
  }
  put(path.join(stage,'formal-files.json'),fs.readFileSync(path.join(root,c.inventory)));
  const table=Object.entries(ctx.inventory.files).filter(([key])=>key.startsWith('assets/'));
  assert.equal(table.length,m.assets);
  const index=table.map(([name,item])=>item.sha256+' '+name.slice(7)+'\n').join('');
  put(path.join(stage,'asset-sha256.txt'),index);
  update['asset-sha256.txt']=W.sha(index);update['formal-files.json']=c.inventorySHA256;
  const inventory=require(path.join(stage,'game-inventory.cjs')).inspect(path.resolve(root,m.game));
  assert.equal(inventory.runtime,m.runtime);assert.equal(inventory.loader,m.bootstrap);assert.equal(inventory.nativeVersion,nativeVersion);
  const inputs=['tools/build-pc226.cjs','art-source/pc226/adapt.cjs','art-source/pc226/Start.cs','art-source/pc226/Terminal.cs'];
  const record={schema:1,passed:true,task:'PC-226',version,nativeVersion,productVersion:'2.1.0+pc.1',source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,
    inventorySHA256:c.inventorySHA256,fingerprint:ctx.fp,runtimeSHA256:m.runtimeSHA256,game:m.game,files:update,
    sourceBuildInputs:Object.fromEntries(inputs.map(k=>[k,W.fileHash(path.join(root,k))])),parent:original,previousZIP:prev.platforms.pc.sha256,
    assets:table.length,allGameInputsVerified:true};
  put(path.join(reportDir,'native-source.json'),asJson(record));
  put(path.join(root,'docs/releases/PC-226-source.json'),asJson(record));
}
function build(a) {
  const gate=W.gate({root,phase:'package',platform:'pc'});assert.deepEqual(gate.fingerprint,a.ctx.fp);
  prepare(a);assert.deepEqual(a.c.targets,['pc']);assert.equal(a.c.acceptance,'docs/acceptance/PC-226.json');
  fs.mkdirSync(reportDir,{recursive:true});
  const out=fs.mkdtempSync(path.join(local,'pc-build-'));
  cp.execFileSync(powershell,['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(stage,'build.ps1'),
    '-NodeExe',node22,'-GameRoot',path.resolve(root,a.m.game),'-OutputRoot',path.join(out,'product')],
    {windowsHide:true,env:platformEnv,stdio:'inherit'});
  const proof=read(path.join(out,'product/build-proof.json'));
  assert.deepEqual(proof.sourceHashes,read(path.join(reportDir,'native-source.json')).files);
  assert(!proof.embeddedResources['splash.png']&&proof.embeddedResources['asset-sha256.txt']===proof.sourceHashes['asset-sha256.txt']);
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
