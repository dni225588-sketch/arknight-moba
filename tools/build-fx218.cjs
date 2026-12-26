'use strict';

// Build a separate PERF-218 preview from the named, immutable PERF-217 parent.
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
  crown216: ['c14', '10dc60f78161e666551e5d9a757299a7c4bbc8204084ecf073ea8225f4c91a2c'],
  laterano216: ['l6', 'b7d5c177224b7d40f9afd7c422bdfd3a506266fef86e070a9785cf3f020b8d2d'],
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

function build(profile, tag) {
  assert(Object.hasOwn(profiles, profile), 'Unknown map profile');
  const [baseTag, pointerSHA256] = profiles[profile];
  assert(typeof tag === 'string' && /^[cl][1-9]\d*$/.test(tag) && tag[0] === baseTag[0] &&
    Number.isSafeInteger(Number(tag.slice(1))) && Number(tag.slice(1)) > Number(baseTag.slice(1)), 'Expected c15+ or l7+');
  const local = '.local/' + profile;
  const parentBytes = read(local + '/' + baseTag + '.json');
  assert.equal(W.sha(parentBytes), pointerSHA256, 'PERF-217 parent pointer changed');
  const pinned = JSON.parse(parentBytes);
  const {version, source: parentSource, inventory: parentInventory, sourceSHA256, inventorySHA256} = pinned;
  const parent = {version, source: parentSource, inventory: parentInventory, sourceSHA256, inventorySHA256};
  const ctx = W.context(root, pinned);
  const base = ctx.meta;
  assert.equal(base.previewId, 'PERF-217');
  assert(base.preview && !base.formalRelease && base.mapArt.id === profile);
  assert.equal(base.game, local + '/' + baseTag + '/game');
  W.verifyGame(path.join(root, base.game), ctx, { full: true });

  const game = local + '/' + tag + '/game';
  const prefix = 'docs/releases/PERF-218-' + tag;
  const inventory = prefix + '-files.json', source = prefix + '-source.json';
  const original = read(base.game + '/assets/' + base.runtime).toString('utf8');
  const layer = require('../art-source/fx218/patch.cjs');
  assert(Array.isArray(layer.inputs), 'Missing PERF-218 source inputs');
  const inputs = new Set(['tools/build-fx218.cjs', 'art-source/fx218/patch.cjs', ...layer.inputs]);
  const sourceBuildInputs = {};
  for (const file of inputs) {
    assert(typeof file === 'string' && path.resolve(root, file).startsWith(root + path.sep), 'Input outside repository');
    sourceBuildInputs[file] = hash(file);
  }
  const runtime = layer.apply(original);
  assert.equal(typeof runtime, 'string');
  assert.notEqual(W.sha(runtime), base.runtimeSHA256);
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
    game, previewId: 'PERF-218', runtime: name, runtimeSHA256, bootstrap: boot,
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
