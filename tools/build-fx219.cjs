'use strict';

// Build a separate PERF-219 preview from the named, immutable PERF-218 parent.
// Never write current.json. Switch the launcher only after candidate acceptance.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const W = require('./workflow.cjs');
const { browserCoreRange } = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..');
// Each pinned pointer binds the source receipt, inventory, game path and fingerprint.
const profiles = {
  crown216: ['c15', 'cc5264b4a5fb585022033dbcc61038b9020e192c7cf72733e2d055a6603cee36', 19826],
  laterano216: ['l7', 'e170f05f7ac7c185942d0f432c0f56314eb093c50f8ebc34e4f1d093fd1727ff', 19836],
};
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

function parentFor(profile, tag) {
  assert(Object.hasOwn(profiles,profile), 'Unknown map profile');
  const [parentTag, parentHash, port] = profiles[profile];
  assert(typeof tag === 'string' && /^[cl][1-9]\d*$/.test(tag) && tag[0] === parentTag[0] &&
    Number.isSafeInteger(+tag.slice(1)) && +tag.slice(1) > +parentTag.slice(1), 'Expected c16+ or l8+');
  const local = '.local/' + profile;
  const bytes = read(local + '/' + parentTag + '.json');
  assert.equal(W.sha(bytes), parentHash, 'PERF-218 parent pointer changed');
  const pinned = JSON.parse(bytes);
  const {version, source, inventory, sourceSHA256, inventorySHA256} = pinned;
  const parent = {version, source, inventory, sourceSHA256, inventorySHA256};
  const ctx = W.context(root, pinned), base = ctx.meta;
  assert.equal(base.previewId,'PERF-218');
  assert(base.preview && !base.formalRelease && base.mapArt.id === profile);
  assert.equal(base.game, local + '/' + parentTag + '/game');
  return {ctx,base,parent,parentTag,local,port};
}
module.exports = {parentFor};

function build(profile, tag) {
  const {ctx,base,parent,local} = parentFor(profile,tag);
  W.verifyGame(path.join(root, base.game), ctx, {full:true});
  const game = local + '/' + tag + '/game';
  const prefix = 'docs/releases/PERF-219-' + tag;
  const inventory = prefix + '-files.json', source = prefix + '-source.json';
  const original = read(base.game + '/assets/' + base.runtime).toString('utf8');
  const layer = require('../art-source/fx219/patch.cjs');
  assert(Array.isArray(layer.inputs), 'Missing PERF-219 source inputs');
  const inputs = new Set(['tools/build-fx219.cjs', 'art-source/fx219/patch.cjs', ...layer.inputs]);
  const sourceBuildInputs = {};
  for (const file of inputs) {
    assert(typeof file === 'string' && path.resolve(root, file).startsWith(root + path.sep), 'Input outside repository');
    sourceBuildInputs[file] = hash(file);
  }
  const runtime = layer.apply(original);
  assert.equal(typeof runtime, 'string');
  assert.notEqual(W.sha(runtime), base.runtimeSHA256);
  assert.equal(W.sha(layer.strip(runtime)), base.runtimeSHA256, 'Patch did not restore exact parent');
  assert.equal(W.sha(embeddedCore(runtime)), W.sha(embeddedCore(original)), 'Offline rules changed');
  new vm.Script(runtime);

  const runtimeSHA256 = W.sha(runtime);
  const name = profile + '-' + tag + '-' + runtimeSHA256.slice(0, 16) + '.js';
  const boot = profile + '-bootstrap-' + tag + '.js';
  const rewire = file => read(base.game + '/' + file).toString().replaceAll(base.runtime, name).replaceAll(base.bootstrap, boot);
  const files = { ...ctx.inventory.files };
  const manifest = json(base.game + '/assets-manifest.json');
  const overrides = { 'moba_single.html': Buffer.from(rewire('moba_single.html')),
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
    game, previewId: 'PERF-219', runtime: name, runtimeSHA256, bootstrap: boot,
    roots: Object.fromEntries(Object.keys(base.roots).map(f => [f, files[f]])),
    assetBytes: Object.values(manifest).reduce((sum, item) => sum + item.bytes, 0),
    fileInventorySHA256: hash(inventory), inherited: parent, sourceBuildInputs };
  writeOnce(source, encode(meta));
  const entry = { version: base.version, source, sourceSHA256: hash(source), inventory, inventorySHA256: hash(inventory) };
  const candidate = W.context(root, entry);
  for (const key of ['coreSHA256', 'configSHA256', 'mapSHA256', 'solidsSHA256', 'capability']) {
    assert.equal(candidate.fp[key], ctx.fp[key], 'Rule fingerprint changed: ' + key);
  }
  W.verifyGame(path.join(root, game), candidate, { full: true });
  const critical = Object.keys(meta.roots).concat('assets/' + name, 'assets/' + boot);
  const pointer = { ...entry, preview: true, formalRelease: false, tag, game, mapArtId: profile,
    fingerprint: W.fingerprint(meta), critical: Object.fromEntries(critical.map(f => [f, files[f].sha256])) };
  writeOnce(local + '/' + tag + '.json', encode(pointer));
  console.log('Verified', game, runtimeSHA256);
}
if (require.main === module) build(process.argv[2], process.argv[3]);
