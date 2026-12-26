'use strict';
// REL-225-03. Full package gates remain in the stock native builders. No stage
// changes project-state, publishes files, or modifies a previous delivery.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const file = p => path.join(root,p);
const read = p => JSON.parse(fs.readFileSync(file(p), 'utf8').replace(/^\uFEFF/,''));
const node = (task,...args) => execFileSync(process.execPath, [file('tools/'+task+'.cjs'),...args],
  {cwd:root, stdio:'inherit', windowsHide:true});
const shell = path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe');
const commands = ['prepare','pc','android','verify-pc','verify-android'];
function main(command) {
  // The parent may be PowerShell 7. Let the nested Windows PowerShell 5.1
  // discover its matching Microsoft.PowerShell.Utility, including Get-FileHash.
  if(process.platform==='win32')delete process.env.PSModulePath;
  assert(commands.includes(command) && process.argv.length===3, 'Use node tools/native225.cjs '+commands.join('|'));
  const {profile} = require('./formal-release-profile.cjs').locate();
  assert.deepEqual(profile,require('./native225-profile.json'));
  const {candidate} = read('docs/project-state.json');
  const {fp,meta} = W.context(root,candidate);
  const report = (target,name) => read(profile.reports+'/'+target+'/'+name+'.json');
  const prepared = target => {
    const info = report(target,'native-source');
    assert.equal(info.passed,true);
    assert.equal(info.version,profile.version);
    assert.equal(info.runtimeSHA256,meta.runtimeSHA256);
    assert.equal(info.sourceSHA256,candidate.sourceSHA256);
    assert.deepEqual(info.fingerprint,fp);
    if(target==='pc') assert.equal(info.nativeVersion,profile.version+'.0');
    else assert.equal(info.versionCode,profile.versionCode);
  };
  if(command==='prepare') {
    const previous = read(profile.previousOfficial);
    for (const target of ['pc','android']) {
      const old = previous.platforms[target];
      assert.equal(fs.statSync(old.file).size,old.bytes);
      assert.equal(W.fileHash(old.file),old.sha256);
    }
    assert.equal(previous.platforms.android.versionCode,profile.previousCode);
    node('build-formal-pc','--prepare');
    node('prepare-formal-android');
    prepared('pc');
    prepared('android');
    return;
  }
  const platform = command.replace(/^verify-/,'');
  prepared(platform);
  if(command==='pc') return node('build-formal-pc','--build');
  if(command==='android') return execFileSync(shell,[
    '-NoProfile','-ExecutionPolicy','Bypass','-File',file('tools/build-formal-android.ps1')
  ],{cwd:root,stdio:'inherit',windowsHide:true});
  if(platform==='pc') {
    node('verify-formal-pc');
  } else {
    // The Android constructor already validates content, alignment, signature
    // and upgrade continuity. Repeat the independent archive audit before touch QA.
    const python=path.join(process.env.USERPROFILE,'AppData/Local/Programs/Python/Python312/python.exe');
    execFileSync(python,['-B',file('tools/verify-formal-android.py'),'--build-dir',file(profile.work+'/android-build')],
      {cwd:root,stdio:'inherit',windowsHide:true});
    node('native225-apk-entry');
  }
  const pc=platform==='pc';
  const proof=report(platform,pc?'proof':'apk-integrity');
  const entry=report(platform,pc?'normal-entry':'apk-touch-entry');
  assert(proof.passed && entry.passed);
  assert.equal(proof.version,profile.version);
  assert.deepEqual(proof.fingerprint,fp);
  assert.equal(proof.sourceSHA256,candidate.sourceSHA256);
  assert.equal(entry.runtimeSHA256,meta.runtimeSHA256);
  const name='灰烬交汇_v'+profile.version+(pc?'_PC.zip':'_安卓.apk');
  const binary=file(profile.work+'/dist/'+name);
  const digest=W.fileHash(binary);
  assert.equal(digest,pc?proof.zip.sha256:proof.sha256);
  if(pc) {
    assert(proof.checks.actualHost && proof.checks.actualExeExtraction && proof.checks.allExtractedAssetHashes);
    assert.equal(proof.nativeVersion,profile.version+'.0');
  } else {
    assert.equal(entry.apkSHA256,digest);
    assert.equal(proof.versionCode,profile.versionCode);
    assert.equal(proof.previousVersionCode,profile.previousCode);
    assert.equal(proof.signerSHA256,read(profile.previousOfficial).platforms.android.signerSHA256);
    assert(proof.upgradeContinuityVerified && proof.signatureVerified && proof.alignmentVerified);
  }
  console.log(JSON.stringify({passed:true,platform,binary,sha256:digest,runtimeSHA256:meta.runtimeSHA256}));
}
if(require.main===module) main(process.argv[2]);
