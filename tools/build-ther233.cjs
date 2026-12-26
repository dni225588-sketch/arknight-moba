'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const W = require('./workflow.cjs');
const { browserCoreRange } = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file));
const hash = file => W.fileHash(path.join(root, file));
const json = file => JSON.parse(read(file));
const encode = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');

// A retry may complete a partial candidate, but may never change existing bytes.
function writeOnce(file, bytes) {
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest)) {
    assert.equal(W.fileHash(dest), W.sha(bytes), 'Existing candidate differs: ' + file);
  } else {
    fs.writeFileSync(dest, bytes, { flag: 'wx' });
  }
}

function embeddedCore(runtime) {
  const { bodyStart, bodyEnd } = browserCoreRange(runtime);
  return runtime.slice(bodyStart, bodyEnd);
}


function build(tag) {
  assert(/^m[1-9][0-9]*$/.test(tag));
  const parent = {
  "version": "2.1.0",
  "source": "docs/releases/AIM-229-b4-source.json",
  "sourceSHA256": "780c306d8d69bc23b6582d56abd9b323c95eec5af8765da549a718fcd8fdec57",
  "inventory": "docs/releases/AIM-229-b4-files.json",
  "inventorySHA256": "d9bc63f10acb9680a4a24e953c69e4f03d87f089505cac957f963583e239c5b2"
};
  const ctx = W.context(root,parent), base = ctx.meta;
  const local='.local/ther233';
  W.verifyGame(path.join(root, base.game), ctx, {full:true});
  const game = local + '/' + tag + '/game';
  const prefix = 'docs/releases/THER-233-' + tag;
  const inventory = prefix + '-files.json', source = prefix + '-source.json';
  const original = read(base.game + '/assets/' + base.runtime).toString('utf8');
  const layer = require('../art-source/ther233/patch.cjs');
  const inputs = new Set(['tools/build-ther233.cjs', 'art-source/ther233/patch.cjs', 'art-source/ther233/touch.js','art-source/ther233/preview.js']);
  const sourceBuildInputs = {};
  for (const file of inputs) {
    assert(typeof file === 'string' && path.resolve(root, file).startsWith(root + path.sep), 'Input outside repository');
    sourceBuildInputs[file] = hash(file);
  }
  const parentCore=read(base.game+'/lan-core.cjs').toString('utf8');
  const core=layer.core(parentCore),coreSHA256=W.sha(core);
  const capability='ther233-v1-'+coreSHA256.slice(0,16)+'-'+base.configSHA256.slice(0,16);
  function rebind(code,n){
    assert.equal(code.split(base.capability).length,n+1);
    return code.replaceAll(base.capability,capability);
  }
  const server=rebind(read(base.game+'/lan-server.cjs').toString('utf8'),1);
  const runtime=rebind(layer.runtime(original),5);
  const embeddedCoreSHA256=W.sha(embeddedCore(runtime));
  assert.equal(W.sha(embeddedCore(original)),base.embeddedCoreSHA256);
  assert.equal(embeddedCore(runtime), layer.core(embeddedCore(original)));
  assert.equal(layer.core(core,true),parentCore);
  assert.equal(W.sha(layer.runtime(runtime.replaceAll(capability,base.capability),true)),base.runtimeSHA256);
  for(const code of [core,server,runtime])new vm.Script(code);

  const runtimeSHA256 = W.sha(runtime);
  const name = 'ther233-' + tag + '-' + runtimeSHA256.slice(0, 16) + '.js';
  const boot = 'ther233-bootstrap-' + tag + '.js';
  const rewire = file => read(base.game + '/' + file).toString().replaceAll(base.runtime, name).replaceAll(base.bootstrap, boot);
  const files = { ...ctx.inventory.files };
  const manifest = json(base.game + '/assets-manifest.json');
  const overrides = { 'lan-core.cjs':Buffer.from(core), 'lan-server.cjs':Buffer.from(server), 'moba_single.html': Buffer.from(rewire('moba_single.html').replace('<title>技能瞄准优化 ·','<title>特雷西斯命中修复 ·')),
    ['assets/' + name]: Buffer.from(runtime), ['assets/' + boot]: Buffer.from(rewire('assets/' + base.bootstrap)) };
  for (const old of [base.runtime, base.bootstrap]) {
    delete files['assets/' + old];
    delete manifest[old];
  }
  for (const entry of [name, boot]) {
    const bytes = overrides['assets/' + entry];
    manifest[entry] = { mime: 'text/javascript', bytes: bytes.length, sha256: W.sha(bytes) };
  }
  overrides['assets-manifest.json'] = Buffer.from(JSON.stringify(manifest) + '\n');
  for (const [file, bytes] of Object.entries(overrides)) {
    files[file] = { bytes: bytes.length, sha256: W.sha(bytes) };
    writeOnce(game + '/' + file, bytes);
  }
  for (const file of Object.keys(files)) {
    if (Object.hasOwn(overrides, file)) continue;
    const dest = path.join(root, game, file), old = path.join(root, base.game, file);
    if (fs.existsSync(dest)) continue; // verified against the full inventory below
    if (file.startsWith('assets/')) fs.linkSync(old, dest);
    else fs.copyFileSync(old, dest, fs.constants.COPYFILE_EXCL);
  }
  writeOnce(inventory, encode({ ...ctx.inventory, runtimeSHA256, files }));
  for (const file of inputs) assert.equal(hash(file), sourceBuildInputs[file], 'Source changed during build: ' + file);
  const meta = { ...base, createdAt: fs.existsSync(path.join(root, source)) ? json(source).createdAt : new Date().toISOString(),
    game, coreSHA256, embeddedCoreSHA256, capability, preview:true, formalRelease:false, releaseId:null, previewId: 'THER-233', runtime: name, runtimeSHA256, bootstrap: boot,
    roots: Object.fromEntries(Object.keys(base.roots).map(f => [f, files[f]])),
    assetBytes: Object.values(manifest).reduce((sum, item) => sum + item.bytes, 0),
    fileInventorySHA256: hash(inventory), inherited: parent, sourceBuildInputs,
    baseSource:parent.source,baseSourceSHA256:parent.sourceSHA256,baseInventory:parent.inventory,baseInventorySHA256:parent.inventorySHA256 };
  writeOnce(source, encode(meta));
  const entry = { version: base.version, source, sourceSHA256: hash(source), inventory, inventorySHA256: hash(inventory) };
  const candidate = W.context(root, entry);
  for (const key of ['configSHA256', 'mapSHA256', 'solidsSHA256']) {
    assert.equal(candidate.fp[key], ctx.fp[key], 'Rule fingerprint changed: ' + key);
  }
  W.verifyGame(path.join(root, game), candidate, { full: true });
  const critical = Object.keys(meta.roots).concat('assets/' + name, 'assets/' + boot);
  const pointer = { ...entry, preview: true, formalRelease: false, tag, game, mapArtId: base.mapArt.id,
    fingerprint: W.fingerprint(meta), critical: Object.fromEntries(critical.map(f => [f, files[f].sha256])) };
  writeOnce(local + '/' + tag + '.json', encode(pointer));
  console.log('Verified', game, runtimeSHA256);
}
if (require.main === module) build(process.argv[2]);
