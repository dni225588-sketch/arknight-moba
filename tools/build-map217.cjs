'use strict';

// Build isolated performance previews. Existing launchers read the profile's
// current.json; building a candidate does not select it.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const W = require('./workflow.cjs');
const { browserCoreRange } = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..');
const profiles = {
  crown216: ['c12', '5b94c817801709d78d14dd5043778602fda3bdf5a5b7770dd50014724ca99b7f', '22a9956b1a0e7e7b7cf86b40127afa8cebd359b108321bf0c3e4c76fbffd06d9'],
  laterano216: ['l4', '766419f896c09c1cd5787ac893caa78f0eb3bc082a6f923af0339c5a246aa9c4', '974c475487421777dbb843bcdc60d17837d56ffb6b98642cd57f3af6ddb75f91'],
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
  const [baseTag, sourceSHA256, inventorySHA256] = profiles[profile];
  assert(/^[cl][1-9]\d*$/.test(tag) && tag[0] === baseTag[0] && Number(tag.slice(1)) >= Number(baseTag.slice(1)) + 2);
  const local = '.local/' + profile;
  const parent = { version: '2.0.13', source: 'docs/releases/MAP-216-' + baseTag + '-source.json',
    inventory: 'docs/releases/MAP-216-' + baseTag + '-files.json', sourceSHA256, inventorySHA256 };
  const ctx = W.context(root, parent);
  const base = ctx.meta;
  W.verifyGame(path.join(root, base.game), ctx, { full: true });
  const game = local + '/' + tag + '/game';
  const prefix = 'docs/releases/PERF-217-' + tag;
  const inventory = prefix + '-files.json', source = prefix + '-source.json';
  const original = read(base.game + '/assets/' + base.runtime).toString('utf8');
  const layer = require('../art-source/perf217/patch.cjs');
  const combat = require('../art-source/perf217/combat.cjs');
  const towers = require('../art-source/perf217/towers.cjs');
  const runtime = towers.apply(combat.apply(layer.apply(original)));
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
  const inputs = ['tools/build-map217.cjs', ...layer.inputs, 'art-source/perf217/combat.cjs', 'art-source/perf217/towers.cjs'];
  const meta = { ...base, createdAt: fs.existsSync(path.join(root, source)) ? json(source).createdAt : new Date().toISOString(),
    game, previewId: 'PERF-217', runtime: name, runtimeSHA256, bootstrap: boot,
    roots: Object.fromEntries(Object.keys(base.roots).map(f => [f, files[f]])),
    assetBytes: Object.values(manifest).reduce((sum, item) => sum + item.bytes, 0),
    fileInventorySHA256: hash(inventory), inherited: parent, sourceBuildInputs: Object.fromEntries(inputs.map(f => [f, hash(f)])) };
  writeOnce(source, encode(meta));
  const entry = { version: base.version, source, sourceSHA256: hash(source), inventory, inventorySHA256: hash(inventory) };
  W.verifyGame(path.join(root, game), W.context(root, entry), { full: true });
  const critical = Object.keys(meta.roots).concat('assets/' + name, 'assets/' + boot);
  const pointer = { ...entry, preview: true, formalRelease: false, tag, game, mapArtId: profile,
    fingerprint: W.fingerprint(meta), critical: Object.fromEntries(critical.map(f => [f, files[f].sha256])) };
  writeOnce(local + '/' + tag + '.json', encode(pointer));
  console.log('Verified', game, runtimeSHA256);
}
if (require.main === module) build(process.argv[2], process.argv[3]);
