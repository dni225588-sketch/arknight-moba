'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const { browserCoreRange } = require('./add-theresis.cjs');

const root = path.resolve(__dirname, '..');
process.chdir(root);
const parent = {
  version: '2.0.7',
  source: 'docs/releases/HEX-009-b2-source.json',
  sourceSHA256: 'c49ad14d9536fdc64f9275fdc6aa2dbba7438202edc911d9ff49ba2755b77c72',
  inventory: 'docs/releases/HEX-009-b2-files.json',
  inventorySHA256: 'f5e600f2f2e07d4254187a74e95ecdcbc4466fe314a1ce736102247d54cec5f5',
};
const layerFiles = ['blade', 'muzzle', 'bolt'].map(name => 'art-source/fxpos002/' + name + '.cjs');
const json = data => JSON.stringify(data, null, 2) + '\n';

function embeddedCore(runtime) {
  const offsets = browserCoreRange(runtime);
  return runtime.slice(offsets.bodyStart, offsets.bodyEnd);
}

function build(tag = 'b1') {
  assert(/^b[1-9]\d*$/.test(tag));
  const prefix = 'docs/releases/FX-POS-002-' + tag;
  const inventory = prefix + '-files.json';
  const source = prefix + '-source.json';
  const game = '.local/fxpos002/game-' + tag;
  for (const file of [source, inventory, game]) assert(!fs.existsSync(file), 'Already frozen: ' + file);
  const context = W.context(root, parent);
  const base = context.meta;
  W.verifyGame(path.resolve(base.game), context, { full: true });
  for (const [file, sha] of Object.entries(base.sourceBuildInputs)) {
    assert.equal(W.fileHash(file), sha, file);
  }

  const read = file => fs.readFileSync(path.join(base.game, file), 'utf8');
  const original = read('assets/' + base.runtime);
  const layers = layerFiles.map(file => require(path.resolve(file)));
  let runtime = original;
  for (const layer of layers) {
    const previous = runtime;
    runtime = layer.apply(previous);
    assert.notEqual(W.sha(previous), W.sha(runtime), 'Expected patch to apply');
    assert.equal(W.sha(layer.strip(runtime)), W.sha(previous), 'Inexact layer inverse');
  }
  const inverse = layers.slice().reverse().reduce((text, layer) => layer.strip(text), runtime);
  assert.equal(W.sha(inverse), base.runtimeSHA256);
  assert.equal(W.sha(embeddedCore(runtime)), W.sha(embeddedCore(original)), 'Embedded combat core changed');
  new vm.Script(runtime);

  const runtimeSHA256 = W.sha(runtime);
  const runtimeName = 'fxpos002-' + tag + '-' + runtimeSHA256.slice(0, 16) + '.js';
  const bootstrap = 'fxpos002-bootstrap-' + tag + '.js';
  const boot = read('assets/' + base.bootstrap);
  const html = read('moba_single.html');
  assert(boot.includes(base.runtime) && html.includes(base.runtime) && html.includes(base.bootstrap));
  assert(html.includes('name="ark-preview-id" content="HEX-009"') && html.includes('<title>'));
  const output = {
    ['assets/' + runtimeName]: runtime,
    ['assets/' + bootstrap]: boot.replaceAll(base.runtime, runtimeName),
    'moba_single.html': html.replaceAll(base.runtime, runtimeName).replaceAll(base.bootstrap, bootstrap)
      .replace('name="ark-preview-id" content="HEX-009"', 'name="ark-preview-id" content="FX-POS-002"')
      .replace(/<title>[^<]*<\/title>/, '<title>灰烬交汇 · 2.0.7 普攻特效修复预览</title>'),
  };
  const manifest = JSON.parse(read('assets-manifest.json'));
  const files = { ...context.inventory.files };
  for (const name of [base.runtime, base.bootstrap]) {
    delete manifest[name];
    delete files['assets/' + name];
  }
  for (const name of [runtimeName, bootstrap]) {
    const bytes = output['assets/' + name];
    manifest[name] = { mime: 'text/javascript', bytes: Buffer.byteLength(bytes), sha256: W.sha(bytes) };
  }
  output['assets-manifest.json'] = JSON.stringify(manifest) + '\n';
  for (const [name, bytes] of Object.entries(output)) {
    files[name] = { bytes: Buffer.byteLength(bytes), sha256: W.sha(bytes) };
  }

  fs.mkdirSync(path.dirname(game), { recursive: true });
  const stage = fs.mkdtempSync(path.join(path.dirname(game), 'staging-' + tag + '-'));
  const stageGame = path.join(stage, 'game');
  fs.mkdirSync(path.join(stageGame, 'assets'), { recursive: true });
  for (const name of Object.keys(files)) {
    const target = path.join(stageGame, name);
    if (Object.hasOwn(output, name)) fs.writeFileSync(target, output[name], { flag: 'wx' });
    else if (name.startsWith('assets/')) fs.linkSync(path.join(base.game, name), target);
    else fs.copyFileSync(path.join(base.game, name), target, fs.constants.COPYFILE_EXCL);
  }
  const inputs = Object.fromEntries(['tools/build-fxpos002.cjs', ...layerFiles].map(file => [file, W.fileHash(file)]));
  const previewId = 'FX-POS-002-' + tag;
  const inventoryText = json({ ...context.inventory, previewId, runtimeSHA256, files });
  const meta = { ...base, game, previewId, runtime: runtimeName, runtimeSHA256, bootstrap,
    createdAt: new Date().toISOString(), preview: true, formalRelease: false, mutableDevelopment: false,
    roots: Object.fromEntries(Object.keys(base.roots).map(name => [name, files[name]])),
    assets: Object.keys(manifest).length, assetBytes: Object.values(manifest).reduce((sum, f) => sum + f.bytes, 0),
    fileInventorySHA256: W.sha(inventoryText), baseSource: parent.source, baseSourceSHA256: parent.sourceSHA256,
    baseInventory: parent.inventory, baseInventorySHA256: parent.inventorySHA256,
    inherited: { ...parent, fingerprint: context.fp }, sourceBuildInputs: { ...base.sourceBuildInputs, ...inputs },
    layers: [...base.layers, ...layerFiles.map(name => ({ name, sha256: inputs[name] }))],
  };
  const stagedSource = path.join(stage, 'source.json');
  const stagedInventory = path.join(stage, 'files.json');
  fs.writeFileSync(stagedSource, json(meta), { flag: 'wx' });
  fs.writeFileSync(stagedInventory, inventoryText, { flag: 'wx' });
  const entry = { version: base.version, source, inventory, sourceSHA256: W.fileHash(stagedSource), inventorySHA256: W.sha(inventoryText) };
  const stageRef = file => path.relative(root, path.resolve(file)).split(path.sep).join('/');
  W.verifyGame(path.resolve(stageGame), W.context(root, { ...entry, source: stageRef(stagedSource), inventory: stageRef(stagedInventory) }), { full: true });
  fs.renameSync(stageGame, game);
  fs.copyFileSync(stagedInventory, inventory, fs.constants.COPYFILE_EXCL);
  fs.copyFileSync(stagedSource, source, fs.constants.COPYFILE_EXCL);
  return { ...entry, game, fingerprint: W.fingerprint(meta) };
}

if (require.main === module) console.log(json(build(process.argv[2])));
module.exports = { build };

