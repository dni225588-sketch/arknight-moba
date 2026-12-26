'use strict';
// REL253-07. Only a verified frozen candidate may publish this local release. Never replace a prior delivery.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
process.chdir(root);
const command = process.argv[2];
assert(process.argv.length === 3 && ['archive','register','deliver'].includes(command),
  'Use node tools/deliver-rel253.cjs archive|register|deliver');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const format = v => JSON.stringify(v, null, 2) + '\n';
const fresh = (f, body) => fs.writeFileSync(f, body, {flag:'wx'});
const hash = W.fileHash;
const python = (...args) => execFileSync('py', ['-3','-B',...args], {windowsHide:true, encoding:'utf8'});
const stateFile = 'docs/project-state.json', initialState = fs.readFileSync(stateFile, 'utf8');
const state = JSON.parse(initialState);
const c = state.candidate, task = state.task, prev = state.latestNativeDelivery;
assert.equal(task.id, 'REL253');
assert.equal(c.version, '2.5.3');
assert(/^b[1-9][0-9]*$/.test(c.tag));
assert.equal(c.acceptance, 'docs/acceptance/2.5.3.json');
assert.deepEqual([...c.targets].sort(), ['android','pc']);
assert.equal(prev.version, '2.5.2');
assert.equal(prev.receipt, 'docs/releases/2.5.2.json');
assert.equal(hash(prev.receipt), prev.receiptSHA256);
const prior = read(prev.receipt);
assert.equal(prev.directory, prior.directory);
const {profile} = require('./native2530-profile.cjs').locate(c);
const {meta, inventory, fp} = W.context(root, c), rt = fp.runtimeSHA256;
assert.equal(meta.releaseId, 'RELEASE-2530');
assert.equal(meta.build, 'ark-moba-release-2530');
assert.equal(meta.previousFormal, prev.source);
const input = meta.releaseInput;
assert.equal(input.source, 'docs/releases/COMBAT255-b3-source.json');
assert.equal(input.sourceSHA256, '130dfa7d02e601b7471637c43e3452f4e9bde8dc371111a618042a724811464b');
assert.equal(input.inventory, 'docs/releases/COMBAT255-b3-files.json');
assert.equal(input.inventorySHA256, 'a2d471022aa528d3289eb69a0df566d08f719b110a03bf06fd6e58fea146e1b3');
assert.equal(hash(input.source), input.sourceSHA256);
assert.equal(hash(input.inventory), input.inventorySHA256);
for (const [file, sha256] of Object.entries(meta.sourceBuildInputs)) assert.equal(hash(file), sha256, file);
const receiptFile = 'docs/releases/2.5.3.json', notes = 'docs/releases/2.5.3-notes.md';
const reports = profile.reports + '/', dist = profile.work + '/dist/';
const name = '灰烬交汇_v' + c.version, pcFolder = name + '_PC', exe = pcFolder + '.exe';
const sourceZip = dist + name + '_游戏源码.zip', sourceProof = reports + 'game-archive.json';
const parent = fs.realpathSync.native(path.dirname(prior.directory)), out = path.join(parent, name);
assert.equal(path.dirname(out), parent);
assert(!fs.existsSync(out), out);
assert(!fs.existsSync(receiptFile), receiptFile);
const initialAcceptance = fs.readFileSync(c.acceptance, 'utf8');
const acceptance = JSON.parse(initialAcceptance);
assert.equal(acceptance.cases.length, W.requiredCases(task.affected,read(state.rules.templates)).length);
assert.equal(acceptance.cases.filter(row => row.phase === 'deliver').length, 2);
const packageGate = W.gate({root, phase:'package'});
assert.deepEqual(packageGate.fingerprint, fp);
assert.equal(packageGate.requiredCases, acceptance.cases.length);

const sourceIndex = reports + 'maintenance-files.json';
function maintenanceSnapshot() {
  // Explicit inputs only. Never recurse into a checkout, test evidence, user profile or signing directory.
  const baseline = state.baseline, preflight = read(reports + 'preflight.json');
  assert(preflight.passed && preflight.sourceSHA256 === c.sourceSHA256);
  assert.deepEqual(preflight.fingerprint, fp);
  const templates = read('art-source/release204/native-base203.json').files;
  for (const [file,sha256] of Object.entries(preflight.inputs)) assert.equal(hash(file), sha256, file);
  for (const [file,row] of Object.entries(templates)) assert.equal(hash(file), row.sha256, file);
  const names = new Set([
    'AGENTS.md', 'package.json', stateFile, ...Object.values(state.rules),
    baseline.delivery, baseline.acceptance, baseline.source, baseline.inventory,
    prev.receipt, prev.source, prev.inventory, prior.acceptance.path,
    input.source, input.inventory,
    c.acceptance, c.source, c.inventory, notes, ...Object.keys(meta.sourceBuildInputs),
    ...Object.keys(preflight.inputs), ...Object.keys(templates),
    'tools/add-theresis.cjs', 'heroes/theresis.cjs', 'tools/jian186-patch-utils.cjs',
    'tools/deliver-rel253.cjs', 'tools/rel253/source.py', 'art-source/trio209/metadata.json',
    'tools/warm214-skirmish.cjs', 'tools/test-duke234-network.cjs', 'tools/accept211-input.cjs', 'art-source/op250/metadata.json',
    'tools/op250/ther-test.cjs', 'tools/fx251/q-review/test-direction.cjs',
    ...['rel253','combat255','combat254','perf253'].flatMap(folder => fs.readdirSync('tools/'+folder)
      .filter(f=>/^[a-z0-9-]+\.(?:cjs|py|js)$/.test(f)).map(f=>'tools/'+folder+'/'+f)),
    ...acceptance.cases.flatMap(row=>row.reuse?[row.reuse.sourceReceipt.path,row.reuse.sourceInventory.path]:[])
  ]);
  const files = {};
  for (const f of [...names].sort()) {
    assert(/^(AGENTS\.md$|package\.json$|(?:docs|heroes|native|art-source|tools)\/)/.test(f), f);
    assert(!/(?:^|\/)\.\.?(?:\/|$)|[\\:]|\.(?:pem|jks|pfx|key|keystore)$/i.test(f), f);
    const stat = fs.lstatSync(f);
    assert(stat.isFile() && !stat.isSymbolicLink(), f);
    files[f] = {bytes:stat.size, sha256:hash(f)};
  }
  return {schema:1, version:c.version, stage:'package', fingerprint:fp, files};
}
function archiveReport() {
  return {passed:true, version:c.version, runtimeSHA256:rt, fingerprint:fp, inventorySHA256:hash(c.inventory),
    sourceSHA256:hash(c.source), filesVerified:Object.keys(inventory.files).length, archive:sourceZip,
    maintenance:{index:sourceIndex,sha256:hash(sourceIndex),filesVerified:Object.keys(read(sourceIndex).files).length,
      standaloneChecks:['check','resume'],stage:'package'},
    bytes:fs.statSync(sourceZip).size, sha256:hash(sourceZip)};
}
function archive() {
  // The archiver also re-reads every entry when the ZIP already exists.
  const snapshot=maintenanceSnapshot();
  if (fs.existsSync(sourceIndex)) assert.deepEqual(read(sourceIndex),snapshot);
  else fresh(sourceIndex,format(snapshot));
  python('tools/rel253/source.py', c.game, c.inventory, sourceIndex, sourceZip, process.execPath);
  const report = archiveReport();
  assert.equal(report.inventorySHA256, c.inventorySHA256);
  assert.equal(report.sourceSHA256, c.sourceSHA256);
  if (fs.existsSync(sourceProof)) assert.deepEqual(read(sourceProof), report);
  else fresh(sourceProof, format(report));
  console.log('Source archive verified', report.filesVerified, report.bytes, report.sha256);
}
function report(file) {
  const data = read(file);
  assert.equal(data.passed, true, file);
  assert.equal(data.runtimeSHA256, rt, file);
  if (data.version) assert.equal(data.version, c.version, file);
  if (data.sourceSHA256) assert.equal(data.sourceSHA256, c.sourceSHA256, file);
  if (data.fingerprint) assert.deepEqual(data.fingerprint, fp, file);
  return {path:file, kind:'report', sha256:hash(file), runtimeSHA256:rt};
}
function image(shot) {
  const file = path.relative(root, shot.file || shot.path).split(path.sep).join('/');
  assert(file.startsWith(reports));
  assert.equal(hash(file), shot.sha256, file);
  return {path:file, kind:'image', sha256:shot.sha256, runtimeSHA256:rt};
}
const files = [], artifacts = [], platforms = {};
function include(file, sha256) {
  const filename = path.basename(file);
  assert(fs.lstatSync(file).isFile(), file);
  assert.equal(hash(file), sha256, file);
  const item = {file:path.join(out, filename), sha256, bytes:fs.statSync(file).size};
  files.push({source:file, filename, ...item});
  return item;
}
function verifyNative(platform) {
  const pc = platform === 'pc', dir = reports + platform + '/';
  const native = report(dir + 'artifact.json'), data = read(native.path), a = data.artifact;
  assert.deepEqual(data.fingerprint, fp);
  assert.equal(a.platform, platform);
  assert.equal(a.path, dist + (pc ? pcFolder + '.zip' : name + '_安卓.apk'));
  const proof = report(dir + (pc ? 'proof.json' : 'apk-integrity.json')), p = read(proof.path);
  assert.equal(a.proof.path, proof.path);
  assert.equal(a.proof.sha256, proof.sha256);
  assert.equal(p.sourceSHA256, c.sourceSHA256);
  assert.deepEqual(p.fingerprint, fp);
  assert.equal(p.mode, 'release');
  assert.equal(p.preview, false);
  const item = include(a.path, a.sha256);
  assert.equal(item.bytes, a.bytes);
  const entry = report(dir + (pc ? 'normal-entry.json' : 'apk-touch-entry.json')), view = read(entry.path);
  const trial = report(dir + 'trial-entry.json'), test = read(trial.path);
  assert.deepEqual(test.fingerprint, fp);
  assert(test.developerMode.passed && test.developerMode.restored && test.developerMode.trialRecordsUnchanged);
  assert.equal(test.battle.state.phase, 'playing');
  assert.equal(test.shots.length, 5);
  const evidence = [proof, entry, trial, native, ...test.shots.map(image)];
  const dest = platforms[platform] = {...item, proof:proof.path, proofSHA256:proof.sha256, entry, trial};
  if (pc) {
    assert.equal(p.nativeVersion, '2.5.3.0');
    assert.deepEqual(test.fullscreen,view.fullscreen);
    assert.equal(p.terminal.productVersion, c.version);
    assert.deepEqual(view.fullscreen,{method:'Alt+Enter',events:[true],stages:['roster','deployment','battle']});
    assert.equal(p.zip.sha256, a.sha256);
    assert.equal(p.zip.bytes, a.bytes);
    for (const key of ['actualHost','actualExeExtraction','allExtractedAssetHashes','nativeFromZip','normalOfflineEntry','dukeTrial'])
      assert.equal(p.checks[key], true, key);
    const launcher = report(dir + 'terminal-validated/tests.json'), cache = read(launcher.path);
    assert.equal(cache.testSHA256, hash('tools/native2530-terminal.cjs'));
    assert.equal(cache.exeSHA256, p.exeSHA256);
    assert.equal(cache.zipSHA256, a.sha256);
    assert.deepEqual(cache.nativeLayoutScales, [100,150,200]);
    assert.deepEqual(cache.isolatedCachePasses.map(row => row.repaired), [false,false,true]);
    assert.equal(cache.testedRetryAndReset, true);
    for (const file of cache.files) assert.equal(hash(file.path), file.sha256);
    evidence.push(launcher, ...view.shots.map(image));
    Object.assign(dest, {nativeVersion:p.nativeVersion, executable:path.join(out, pcFolder, exe),
      executableSHA256:p.exeSHA256, launcherTests:launcher});
  } else {
    assert.equal(p.sha256, a.sha256);
    assert.equal(p.bytes, a.bytes);
    assert.equal(view.apkSHA256, a.sha256);
    evidence.push(image(view.screenshot));
    const old = prior.platforms.android;
    assert.equal(p.applicationId, old.applicationId);
    assert.equal(p.signerSHA256, old.signerSHA256);
    assert.equal(p.previousVersionCode, old.versionCode);
    assert.equal(p.versionCode, 2050300);
    assert(p.versionCode > p.previousVersionCode);
    assert.equal(p.exactGameFiles, p.gameFiles);
    assert(p.zipCRCVerified && p.nonDebuggable && p.upgradeContinuityVerified && p.signatureVerified && p.alignmentVerified);
    for (const key of ['applicationId','versionCode','previousVersionCode','signerSHA256','upgradeContinuityVerified',
      'signatureVerified','alignmentVerified','actualAndroidDeviceTested']) dest[key] = p[key];
  }
  const row = acceptance.cases.find(x => x.target === platform && x.surface === 'package-integrity');
  assert.equal(row.phase, 'deliver');
  row.status = 'passed';
  row.environment = {device:'platform', mode:pc ? 'Windows 实际 EXE 解包、启动与对局入口' : 'APK 签名及资源核对、Edge 模拟触屏'};
  row.evidence = evidence;
  artifacts.push(a);
}

function register() {
  verifyNative('pc');
  verifyNative('android');
  const proof = report(sourceProof), details = archiveReport();
  assert.deepEqual(read(sourceProof), details);
  const gameArchive = {...include(sourceZip, details.sha256), proof};
  include(c.inventory, c.inventorySHA256);
  include(c.source, c.sourceSHA256);
  const final = task.requirements.find(row => row.id === 'REL253-07');
  assert.equal(final.phase, 'deliver');
  assert(acceptance.cases.every(row => row.status === 'passed'));
  const originalAcceptance = fs.readFileSync(c.acceptance, 'utf8');
  const originalState = fs.readFileSync(stateFile, 'utf8');
  assert.equal(originalState, initialState, 'State changed during verification');
  assert.equal(originalAcceptance, initialAcceptance, 'Acceptance changed during verification');
  final.status = 'verified';
  c.artifacts = artifacts;
  task.stage = 'deliver';
  task.remaining = ['按交付门禁核对实际文件，交付本地正式版。'];
  task.nextAction = state.nextAction = '核对并交付 2.5.3 双端正式包、游戏源码和校验清单。';
  // The gate reads the ledger on disk. Leave the prior ledger intact if it rejects a proof.
  const updatedAcceptance = format(acceptance), updatedState = format(state);
  try {
    fs.writeFileSync(c.acceptance, updatedAcceptance);
    fs.writeFileSync(stateFile, updatedState);
    const gate = W.gate({root, phase:'deliver'});
    assert(gate.passed && gate.localEvidenceVerified);
    assert.deepEqual(gate.fingerprint, fp);
    return {gate, gameArchive};
  } catch (error) {
    if (fs.readFileSync(c.acceptance, 'utf8') === updatedAcceptance) fs.writeFileSync(c.acceptance, originalAcceptance);
    if (fs.readFileSync(stateFile, 'utf8') === updatedState) fs.writeFileSync(stateFile, originalState);
    throw error;
  }
}

function stageFiles() {
  const stage = fs.mkdtempSync(path.join(parent, '.' + name + '-staging-'));
  assert.equal(path.dirname(fs.realpathSync.native(stage)), parent);
  const expected = new Map();
  for (const {filename, source, sha256} of files) {
    const dest = path.join(stage, filename);
    fs.copyFileSync(source, dest, fs.constants.COPYFILE_EXCL);
    assert.equal(hash(dest), sha256, filename);
    expected.set(filename, sha256);
  }
  // Only the two fixed, already verified PC files may be extracted.
  const folder = path.join(stage, pcFolder), guide = '使用说明.txt';
  fs.mkdirSync(folder);
  python('-c', [
    'import sys, zipfile, shutil',
    'from pathlib import Path',
    'archive, folder, *names = sys.argv[1:]',
    'with zipfile.ZipFile(archive) as z:',
    '    if sorted(z.namelist()) != sorted(names): raise ValueError("unexpected PC archive entries")',
    '    for name in names:',
    '        with z.open(name) as src, (Path(folder) / name).open("xb") as dst:',
    '            shutil.copyfileobj(src, dst, 1024 * 1024)'
  ].join('\n'), path.join(stage, pcFolder + '.zip'), folder, exe, guide);
  const pc = platforms.pc;
  expected.set(pcFolder + '/' + exe, pc.executableSHA256);
  expected.set(pcFolder + '/' + guide, read(pc.proof).terminal.resources['guide.txt']);
  const info = '更新与使用说明.md', template = fs.readFileSync(notes, 'utf8');
  assert.equal(template.split('@@EXE@@').length, 2);
  const body = template.replace('@@EXE@@', pcFolder + '/' + exe);
  fresh(path.join(stage, info), body);
  expected.set(info, W.sha(body));
  const sums = Array.from(expected, ([file,digest]) => digest + '  ' + file + '\r\n').join('');
  fresh(path.join(stage,'SHA256SUMS.txt'), sums);
  expected.set('SHA256SUMS.txt', W.sha(sums));
  assert.deepEqual(fs.readdirSync(stage).sort(), [pcFolder,info,'SHA256SUMS.txt',...files.map(i=>i.filename)].sort());
  assert.deepEqual(fs.readdirSync(folder).sort(), [exe,guide].sort());
  for (const [file,digest] of expected) assert.equal(hash(path.join(stage,file)), digest, file);
  assert.equal(fs.readFileSync(stateFile, 'utf8'), format(state));
  assert.equal(fs.readFileSync(c.acceptance, 'utf8'), format(acceptance));
  assert(!fs.existsSync(receiptFile), receiptFile);
  assert(!fs.existsSync(out), out);
  fs.renameSync(stage, out);
  for (const [file,digest] of expected) assert.equal(hash(path.join(out,file)), digest, file);
  return {path:path.join(out,'SHA256SUMS.txt'), sha256:expected.get('SHA256SUMS.txt')};
}

function deliver({gate, gameArchive}) {
  const checksums = stageFiles();
  for (const a of artifacts) a.path = platforms[a.platform].file;
  const launcherTests = platforms.pc.launcherTests;
  const delivery = {
    schema:1, passed:true, version:c.version, preview:false, formalRelease:true, createdAt:new Date().toISOString(),
    source:meta, sourceReceipt:c.source, sourceSHA256:c.sourceSHA256, inventory:c.inventory,
    inventorySHA256:c.inventorySHA256, directory:out, fingerprint:fp, platforms, gameArchive, checksums,
    acceptance:{path:c.acceptance, sha256:hash(c.acceptance)},
    validation:{workflowGate:gate, passedCases:acceptance.cases.length, launcherTests},
    cloudDeployed:false
  };
  fresh(receiptFile, format(delivery));
  (state.nativeDeliveryHistory ??= []).push(prev);
  state.latestNativeDelivery = {version:c.version, receipt:receiptFile, receiptSHA256:hash(receiptFile),
    source:c.source, sourceSHA256:c.sourceSHA256, inventory:c.inventory, inventorySHA256:c.inventorySHA256,
    fingerprint:fp, directory:out, cloudDeployed:false};
  state.project.currentDistributionVersion = c.version;
  state.project.currentMaintenanceSource = c.source;
  state.updatedAt = delivery.createdAt;
  task.stage = 'delivered';
  task.status = 'complete';
  task.remaining = [];
  task.results = {...task.results, deliveryCases:2, launcherTests, checksums};
  task.delivery = state.latestNativeDelivery;
  task.limitations = acceptance.limitations;
  task.nextAction = state.nextAction = '2.5.3 双端正式包已本地交付。后续从 2.5.3 冻结来源续接。未部署云服、未推送。电脑端已做浏览器硬件加速抽样，重负载团战仍可能掉帧。安卓真机与公网待验证。';
  fs.writeFileSync(stateFile, format(state));
  // Re-check the final paths, independently of the pre-copy distribution gate.
  assert.deepEqual(W.gate({root, phase:'deliver'}), gate);
  console.log('Delivered', out, 'cases:', gate.requiredCases);
}

if (command === 'archive') archive();
else {
  const registered = register();
  if (command === 'deliver') deliver(registered);
  else console.log('Registered', c.version, registered.gate.requiredCases);
}
