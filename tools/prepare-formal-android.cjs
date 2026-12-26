'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const W = require('./workflow.cjs');
const base = require('../art-source/release204/native-base203.json');
const adapter205 = require('../art-source/release205/native-identity.cjs');

const {profile} = require('./formal-release-profile.cjs').locate();
const root = path.resolve(__dirname, '..');
const game = profile.game;
const sourcePath = 'docs/releases/'+profile.version+'-source.json';
const native = path.join(root,profile.work,'native-android');
const reports = path.join(root,profile.reports,'android');
const previousSourceHash = '29cdc4f3324c5491d86058a3fdc7e160b238ccead7f13430b06bc3559fab617c';
const json = v => JSON.stringify(v, null, 2) + '\n';
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function immutable(file, bytes) {
  fs.mkdirSync(path.dirname(file), {recursive:true});
  if (fs.existsSync(file)) {
    assert(fs.readFileSync(file).equals(Buffer.from(bytes)), 'Reproduction differs from native file '+file);
  } else {
    fs.writeFileSync(file, bytes, {flag:'wx'});
  }
}
function current() {
  const meta=read(path.join(root,sourcePath));
  assert.equal(meta.version,profile.version);assert.equal(meta.build,profile.build);
  assert.equal(meta.game,game);
  assert(!meta.preview && meta.formalRelease===true, 'Expected formal game metadata');
  assert(/^[a-zA-Z0-9][\w.-]+\.js$/.test(meta.runtime));
  const cap=/^([a-z0-9]+)-v1-[0-9a-f]{16}-[0-9a-f]{16}$/.exec(meta.capability);
  assert(cap,'Malformed Android protocol capability');
  const bytes=fs.readFileSync(path.join(root,game,'assets',meta.runtime));
  assert.equal(W.sha(bytes),meta.runtimeSHA256);assert(bytes.includes(meta.capability));
  return {meta,capabilityFamily:cap[1]};
}
function adapt(name, before, {meta,capabilityFamily}) {
  if(!/\.(?:ps1|java|js|cjs|html|xml|md)$/.test(name))return before;
  let src=before.toString('utf8');
  const changes=[];
  if(src.includes('2.0.5'))changes.push(['2.0.5',profile.version]);
  if(src.includes('2000500'))changes.push(['2000500',String(profile.versionCode)]);
  if(src.includes('talulah202-v1'))changes.push(['talulah202-v1',capabilityFamily+'-v1']);
  if(name==='build.ps1')changes.push(["$runtimeFile -notmatch '^runtime-05-[a-f0-9]+\\.js$'","$runtimeFile -cne '"+meta.runtime+"'"]);
  if(name==='prepare-assets.cjs')changes.push(["fs.writeFileSync(path.join(destination,'assets-manifest.json'),JSON.stringify(input.manifest))","if(input.excluded.length)fs.writeFileSync(path.join(destination,'assets-manifest.json'),JSON.stringify(input.manifest));else fs.copyFileSync(path.join(input.game,'assets-manifest.json'),path.join(destination,'assets-manifest.json'))"]);
  for(const [from,to] of changes){assert(src.includes(from),name+' source anchor');src=src.split(from).join(to);}
  return Buffer.from(src);
}
function prepare(){
  const spec=current(), prevFiles={},files={};
  const names=Object.keys(base.files).filter(k=>k.startsWith('native/android/')).sort();
  for(const k of names) {
    const bytes=fs.readFileSync(path.join(root,k));
    assert.equal(W.sha(bytes),base.files[k].sha256);
    const name=k.slice('native/android/'.length),base205=adapter205.patchFile('android/'+name,bytes);
    assert(adapter205.stripFile('android/'+name,base205).equals(bytes));
    prevFiles[name]={bytes:base205.length,sha256:W.sha(base205)};
    files[name]=adapt(name,base205,spec);
  }
  assert.equal(W.sha(json({version:1,files:prevFiles})),previousSourceHash,'Formal 2.0.5 wrapper lineage diverges');
  for(const [name,bytes] of Object.entries(files))immutable(path.join(native,name),bytes);
  const shell=files['app/src/main/assets/shell/index.html'].toString('utf8');
  assert(shell.includes('MOBILE TERMINAL · v'+profile.version) && !shell.includes('2.0.5') && !shell.includes('-preview'));
  assert(files['app/src/main/AndroidManifest.xml'].toString().includes('package="cn.prts.arknightmoba"'));
  const sourceInfo=require(path.join(native,'source-info.cjs')).inspect();
  assert.deepEqual(Object.keys(sourceInfo.files).sort(),Object.keys(files).sort());
  const java=path.join(process.env.USERPROFILE,'dev/jdk17/jdk-17.0.20+8');
  const scratch=path.join(root,profile.work,'android-source-tests');
  fs.mkdirSync(scratch,{recursive:true});const run=fs.mkdtempSync(path.join(scratch,'run-'));
  const opts={cwd:root,windowsHide:true,stdio:'inherit'};
  cp.execFileSync(process.execPath,[path.join(native,'test.cjs'),'--java-home',java,'--output-root',path.join(run,'native')],opts);
  const bridge=read(path.join(run,'native','native-cli.json'));
  assert(bridge.passed && bridge.javaProxyTests>0 && bridge.jsBridgeTests>0);
  const report={passed:true,version:spec.meta.version,versionCode:profile.versionCode,applicationId:'cn.prts.arknightmoba',
    runtimeSHA256:spec.meta.runtimeSHA256,fingerprint:W.fingerprint(spec.meta),source:sourcePath,sourceSHA256:W.fileHash(path.join(root,sourcePath)),
    sourceSnapshotSHA256:W.sha(json(sourceInfo)),previousNativeSourceSHA256:previousSourceHash,checks:bridge,
    capability:spec.meta.capability,wrapperFiles:names.length,actualAndroidDeviceTested:false};
  immutable(path.join(reports,'native-source.json'),json(report));
  console.log(JSON.stringify({version:report.version,source:report.sourceSnapshotSHA256,tests:[bridge.javaProxyTests,bridge.jsBridgeTests]}));
}
module.exports={prepare,current,metaFile:sourcePath};
if(require.main===module)prepare();
