'use strict';
// PERF-222-02. Node-only checks of one isolated candidate, e.g. node tools/verify-fx222.cjs c17.
// The launcher and dual-engine fixture see an in-memory alias for current.json.
// All receipts, including the fixture's detailed output, go under reports/perf222/validation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const W = require('./workflow.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');

const root = path.resolve(__dirname, '..');
const abs = f => path.resolve(root, f);
const read = f => fs.readFileSync(abs(f), 'utf8');
const json = f => JSON.parse(read(f));
const hash = f => W.fileHash(abs(f));
const tag = process.argv[2];
assert(process.argv.length === 3 && /^[cl][1-9]\d*$/.test(tag), 'Expected one c17+ or l9+ candidate');
const profile = tag[0] === 'c' ? 'crown216' : 'laterano216';
const {parentTag, port, ctx:base, parent} = require('./build-fx222.cjs').parentFor(profile,tag);
const local = '.local/' + profile + '/';
const pointer = local + tag + '.json', current = abs(local + 'current.json');
const prefix = 'reports/perf222/validation/' + tag;
const report = {schema:1, id:'PERF-222-02', tag, profile, parentTag, pointer, passed:false,
  runnerSHA256:hash(__filename), environment:'Node ' + process.version + ' on ' + process.platform,
  limitations:['Launcher HTTP and process start simulated in a VM. No GPU or network measurements.',
    'Audio bytes checked for equivalence. Playback was not measured.']};

function equivalence(target) {
  const {meta, fp} = target;
  const {source, sourceSHA256, inventorySHA256} = parent;
  assert.deepEqual(meta.inherited,parent);
  assert.equal(meta.version,parent.version);
  assert.deepEqual(meta.mapArt, base.meta.mapArt);
  assert.notEqual(fp.runtimeSHA256, base.fp.runtimeSHA256);
  for (const key of ['configSHA256','coreSHA256','mapSHA256','solidsSHA256','capability']) {
    assert.equal(fp[key], base.fp[key], key);
  }
  W.verifyGame(abs(base.meta.game), base, {full:true});
  const retained = ({meta:m, inventory:i}) => {
    const files = {...i.files};
    for (const f of ['moba_single.html','assets-manifest.json','assets/'+m.runtime,'assets/'+m.bootstrap]) delete files[f];
    return files;
  };
  const common = retained(target);
  assert.deepEqual(common, retained(base), 'Unexpected asset or game file change');
  const assets = m => {
    const manifest = json(m.game+'/assets-manifest.json');
    delete manifest[m.runtime];
    delete manifest[m.bootstrap];
    return manifest;
  };
  const shared = assets(meta);
  assert.deepEqual(shared, assets(base.meta), 'Asset manifest differs outside runtime/bootstrap');
  const audio = Object.keys(shared).filter(f=>shared[f].mime.startsWith('audio/')).sort();
  assert.equal(Object.keys(common).length,3802);
  assert.equal(audio.length,458);
  assert(audio.every(f=>common['assets/'+f]));
  const rewire = file => W.sha(read(base.meta.game+'/'+file)
    .replaceAll(base.meta.runtime, meta.runtime).replaceAll(base.meta.bootstrap, meta.bootstrap));
  assert.equal(hash(meta.game+'/moba_single.html'), rewire('moba_single.html'));
  assert.equal(hash(meta.game+'/assets/'+meta.bootstrap), rewire('assets/'+base.meta.bootstrap));
  const code = read(meta.game+'/assets/'+meta.runtime);
  const original = read(base.meta.game+'/assets/'+base.meta.runtime);
  const layer = require('../art-source/fx222/patch.cjs');
  const inputs = new Set(['tools/build-fx222.cjs', 'art-source/fx222/patch.cjs', ...layer.inputs]);
  assert.deepEqual(meta.sourceBuildInputs,Object.fromEntries([...inputs].map(file=>[file,hash(file)])));
  assert.equal(W.sha(layer.apply(original)),fp.runtimeSHA256,'Patch replay mismatch');
  assert.equal(W.sha(layer.strip(code)),base.fp.runtimeSHA256,'Patch removal mismatch');
  const coreHash = js => {
    const {bodyStart,bodyEnd} = browserCoreRange(js);
    return W.sha(js.slice(bodyStart,bodyEnd));
  };
  const embeddedCoreSHA256 = coreHash(code);
  assert.equal(embeddedCoreSHA256, coreHash(original));
  return {passed:true, exactReplay:true, exactStrip:true, parentSource:source, parentSourceSHA256:sourceSHA256, parentInventorySHA256:inventorySHA256,
    parentRuntimeSHA256:base.fp.runtimeSHA256, identicalFiles:Object.keys(common).length, embeddedCoreSHA256,
    identicalAudioFiles:audio.length, audioInventorySHA256:W.sha(JSON.stringify(audio.map(f=>[f,common['assets/'+f]])))};
}

// Never modify node:fs or either real pointer. Only the fixture that gets this view sees the alias.
const view = {
  readFileSync(file, ...args) {
    return fs.readFileSync(file === current ? abs(pointer) : file, ...args);
  }
};
function launcher(entry) {
  const file = 'tools/test-laterano216-isolation.cjs', code = read(file);
  const start = code.indexOf('const launch='), stop = code.indexOf('const crown=launch(');
  assert(start > 0 && stop > start);
  const body = code.slice(start, stop);
  const launch = vm.compileFunction(body+'\nreturn launch;',
    ['root','fs','vm','path','read','__dirname','assert','require'], {filename:abs(file)})
    (root,view,vm,path,read,__dirname,assert,require);
  const result = launch(profile,entry,port);
  assert.equal(result.game,entry.game);
  return {passed:true, source:file, sha256:hash(file), fixtureSHA256:W.sha(body), ...result,
    playSHA256:hash('tools/'+result.entry), startSHA256:hash('tools/'+result.startScript)};
}

function engines(target) {
  // Run the original suite unedited, including its full on-disk verification of the candidate.
  const file = 'tools/test-'+profile+'.cjs', source = read(file);
  const normal = abs('reports/'+profile+'/'+tag+'/integrity.json');
  const output = prefix+'-integrity.json';
  let wrote = false;
  const io = {...view,
    mkdirSync(dir) { assert.equal(dir,path.dirname(normal)); },
    writeFileSync(dest, data) {
      assert.equal(dest,normal);
      assert(!wrote);
      fs.writeFileSync(abs(output),data);
      wrote = true;
    }
  };
  const workflow = {...W, fileHash:file=>W.fileHash(file === normal ? abs(output) : file)};
  const load = id=>id==='node:fs' ? io : id==='./workflow.cjs' ? workflow : require(id);
  load.resolve = require.resolve;
  vm.compileFunction(source,['require','__dirname','__filename'],{filename:abs(file)})(load,__dirname,abs(file));
  assert(wrote);
  const data = json(output);
  assert(data.passed && data.integrity.fullInventoryVerified, data.failure);
  assert.equal(data.runtimeSHA256,target.fp.runtimeSHA256);
  assert.equal(data.runnerSHA256,W.sha(source));
  assert.deepEqual(data.fingerprint,target.fp);
  assert.equal(data.integrity.embeddedCoreSHA256,report.equivalence.embeddedCoreSHA256);
  assert.equal(data.integrity.identicalFiles,report.equivalence.identicalFiles);
  const runs = {};
  for (const [id,r] of Object.entries(data.engines)) {
    assert(r.passed && r.natural.seconds===70 && r.bots.seconds===12 && r.bots.players.length===10);
    runs[id] = {seconds:r.natural.seconds, waves:r.natural.waves.length, lanePaths:r.paths.lanes.length,
      campPaths:r.paths.camps.length, towerHits:r.outerTowerHits.length, bots:r.bots.players.length, botSeconds:r.bots.seconds};
  }
  assert(runs.server && runs.offline);
  return {passed:true, test:file, sha256:hash(file), fixtureSHA256:data.fixtureSHA256, path:output,
    integritySHA256:hash(output), geometry:data.geometry, inventory:data.integrity, runs, limitations:data.limitations};
}

function check() {
  const entry = json(pointer), target = W.context(root,entry), {meta,fp} = target;
  Object.assign(report,{runtimeSHA256:fp.runtimeSHA256, fingerprint:fp, game:entry.game,
    source:entry.source, sourceSHA256:entry.sourceSHA256, pointerHash:hash(pointer)});
  assert.equal(entry.tag,tag);
  assert(entry.preview===true && entry.formalRelease===false);
  const critical=Object.keys(meta.roots).concat('assets/'+meta.runtime,'assets/'+meta.bootstrap);
  assert.deepEqual(entry.critical,Object.fromEntries(critical.map(f=>[f,target.inventory.files[f].sha256])));
  assert.equal(entry.game,local+tag+'/game');
  assert.equal(entry.game,meta.game);
  assert.equal(entry.source,'docs/releases/PERF-222-'+tag+'-source.json');
  assert.equal(entry.inventory,'docs/releases/PERF-222-'+tag+'-files.json');
  assert.equal(entry.mapArtId,profile);
  assert.equal(meta.previewId,'PERF-222');
  assert(meta.preview===true && meta.formalRelease===false);
  assert.deepEqual(entry.fingerprint,fp);
  report.equivalence = equivalence(target);
  report.launcher = launcher(entry);
  report.engines = engines(target);
  const test = 'art-source/perf217/test.cjs';
  const result = JSON.parse(execFileSync(process.execPath,[test,pointer],{cwd:root,encoding:'utf8',windowsHide:true}));
  assert(result.passed && result.tag===tag && result.testedViews===19 && result.runtimeSHA256===fp.runtimeSHA256);
  report.geometry = {...result,test,sha256:hash(test)};
  assert.equal(report.pointerHash,hash(pointer));
  assert.equal(hash(meta.game+'/assets/'+meta.runtime),fp.runtimeSHA256);
  report.passed = true;
}

fs.mkdirSync(path.dirname(abs(prefix)),{recursive:true});
try { check(); }
catch (error) { report.error=error.stack; console.error(error.stack); process.exitCode=1; }
finally {
  fs.writeFileSync(abs(prefix+'.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({passed:report.passed, path:prefix+'.json', sha256:hash(prefix+'.json')}));
}
