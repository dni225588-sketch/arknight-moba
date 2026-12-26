'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const { browserCoreRange } = require('./add-theresis.cjs');
const client = require('../art-source/hex007/client.cjs');
const cards = require('../art-source/hex007/live-cards.json').cards;
const passiveInstaller = require('../art-source/hex007/core.cjs').installHex206.toString();
const combatInstaller = require('../art-source/hex006/combat.cjs').installHexCombat206.toString();
const { operatorCards } = require('../art-source/hex008/cards.cjs');
const { applyOperatorCore, applyOperatorNativeBodies } = require('../art-source/hex008/core.cjs');
const { applyOperatorCombat } = require('../art-source/hex008/combat.cjs');

const root = path.resolve(__dirname, '..');
const parent = {
  version: '2.0.6',
  source: 'docs/releases/MAP-ART-001-b4-source.json',
  sourceSHA256: '66127c9396ca87def1a394cfe87a2b1bcc16c83365d26aeab43da5549fc0d99b',
  inventory: 'docs/releases/MAP-ART-001-b4-files.json',
  inventorySHA256: '69ff5a5ca4d2e616c28d9a60eca50e3ad1ac25e92125a7eed4f095e9216fe370'
};
const ctx = W.context(root, parent);
const base = ctx.meta;
const read = name => fs.readFileSync(path.join(root, base.game, name), 'utf8');
const hash = name => W.fileHash(path.join(root, name));
const json = x => JSON.stringify(x, null, 2) + '\n';
const maintenance = ['tools/build-hex008.cjs', 'art-source/hex008/cards.cjs', 'art-source/hex008/core.cjs', 'art-source/hex008/combat.cjs'];
const development = process.argv.includes('--logic-only');
const name = development ? 'logic' : 'b1';
const game = '.local/hex008/game-' + name;
const dir = path.join(root, game);
const writes = {};
function replaceOnce(text, before, after) {
  assert.equal(text.split(before).length, 2, 'Expected exactly one ' + before.slice(0,65));
  return text.replace(before, () => after);
}

const nextCards = operatorCards(cards);
assert.deepEqual(nextCards.map(c => [c.id, c.rarity, c.category, c.family, c.name]), cards.map(c => [c.id, c.rarity, c.category, c.family, c.name]));
const oldUI = client.block(client.createSpec(base.assetSourceMap, cards));
const newUI = client.block(client.createSpec(base.assetSourceMap, nextCards));
const passive = applyOperatorCore(passiveInstaller);
const combat = applyOperatorCombat(combatInstaller);
function rules(text, reverse = false) {
  if (!reverse) {
    const native = applyOperatorNativeBodies(text);
    return replaceOnce(replaceOnce(native, passiveInstaller, passive), combatInstaller, combat);
  }
  const native = replaceOnce(replaceOnce(text, combat, combatInstaller), passive, passiveInstaller);
  return applyOperatorNativeBodies(native, true);
}

const previousCore = read('lan-core.cjs'), core = rules(previousCore);
assert.equal(rules(core, true), previousCore);
const coreSHA256 = W.sha(core);
const capability = 'hex206-v1-' + coreSHA256.slice(0,16) + '-' + base.configSHA256.slice(0,16);
const rt = read('assets/' + base.runtime), range = browserCoreRange(rt), originalEmbedded = rt.slice(range.bodyStart, range.bodyEnd);
const embedded = rules(originalEmbedded);
assert.equal(rules(embedded, true), originalEmbedded);
const assembled = rt.slice(0, range.bodyStart) + embedded + rt.slice(range.bodyEnd);
const beforeCap = replaceOnce(assembled, oldUI, newUI);
assert.equal(beforeCap.split(base.capability).length,6);
const runtime = beforeCap.replaceAll(base.capability, capability);
assert.equal(replaceOnce(runtime.replaceAll(capability, base.capability), newUI, oldUI), assembled);
const runtimeSHA256 = W.sha(runtime), runtimeName = 'hex008-' + name + '-' + runtimeSHA256.slice(0,16) + '.js', bootstrap = 'hex008-bootstrap-' + name + '.js';
const rewriteNames = text => text.replaceAll(base.runtime, runtimeName).replaceAll(base.bootstrap, bootstrap);
writes['lan-core.cjs'] = core;
writes['lan-server.cjs'] = replaceOnce(read('lan-server.cjs'), base.capability, capability);
writes['moba_single.html'] = rewriteNames(read('moba_single.html'));
writes['assets/' + bootstrap] = rewriteNames(read('assets/' + base.bootstrap));
writes['assets/' + runtimeName] = runtime;
for (const [file, text] of Object.entries(writes)) if (/\.c?js$/.test(file)) new vm.Script(text, { filename: file });
const marker = /data-runtime-05="assets\/([^"]+)"/;
assert.equal(writes['moba_single.html'].match(marker)[1], runtimeName);

if (development) {
  // Self-contained logic fixture. Never edits or links a frozen package's files.
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  for (const [file, text] of Object.entries({ ...writes, 'lan-config.json': read('lan-config.json') }))
    fs.writeFileSync(path.join(dir,file), text);
  console.log(game);
} else {
  const prefix = 'docs/releases/HEX-008-b1', source = prefix + '-source.json', inventory = prefix + '-files.json';
  for (const f of [dir, path.join(root,source), path.join(root,inventory)]) assert(!fs.existsSync(f),'Keep previous output ' + f);
  W.verifyGame(path.join(root, base.game), ctx, {full:true});
  for (const [file, expected] of Object.entries(base.sourceBuildInputs)) assert.equal(hash(file),expected,file);
  const files = {...ctx.inventory.files}, manifest = JSON.parse(read('assets-manifest.json'));
  for (const old of [base.runtime, base.bootstrap]) {delete files['assets/' + old]; delete manifest[old];}
  for (const script of [runtimeName,bootstrap]) {
    const text = writes['assets/' + script];
    manifest[script] = {mime:'text/javascript',bytes:Buffer.byteLength(text),sha256:W.sha(text)};
  }
  writes['assets-manifest.json'] = JSON.stringify(manifest) + '\n';
  for (const [file,text] of Object.entries(writes)) files[file] = {bytes:Buffer.byteLength(text),sha256:W.sha(text)};
  fs.mkdirSync(path.join(dir,'assets'),{recursive:true});
  for (const file of Object.keys(files)) {
    const dest = path.join(dir,file), previous = path.join(root,base.game,file);
    if (Object.hasOwn(writes,file)) fs.writeFileSync(dest,writes[file],{flag:'wx'});
    else if (file.startsWith('assets/')) fs.linkSync(previous,dest);
    else fs.copyFileSync(previous,dest,fs.constants.COPYFILE_EXCL);
  }
  const fresh = (dest,obj) => fs.writeFileSync(path.join(root,dest),json(obj),{flag:'wx'});
  fresh(inventory,{...ctx.inventory,runtimeSHA256,files});
  const inputs = Object.fromEntries(maintenance.map(file => [file,hash(file)]));
  const meta = {...base,game,createdAt:new Date().toISOString(),runtime:runtimeName,bootstrap,runtimeSHA256,coreSHA256,capability,
    previewId:'HEX-008-b1',baseSource:parent.source,baseSourceSHA256:parent.sourceSHA256,baseInventory:parent.inventory,
    baseInventorySHA256:parent.inventorySHA256,inherited:{...parent,fingerprint:ctx.fp},fileInventorySHA256:hash(inventory),
    roots:Object.fromEntries(Object.keys(base.roots).map(f=>[f,files[f]])),assetBytes:Object.values(manifest).reduce((sum,x)=>sum+x.bytes,0),
    sourceBuildInputs:{...base.sourceBuildInputs,...inputs},layers:[...base.layers,...maintenance.slice(1).map(file=>({name:file,sha256:inputs[file]}))],
    operatorTargetRevision:'HEX-008',preview:true,formalRelease:false,mutableDevelopment:false};
  fresh(source,meta);
  const entry = {version:meta.version,source,inventory,sourceSHA256:hash(source),inventorySHA256:hash(inventory)};
  W.verifyGame(dir,W.context(root,entry),{full:true});
  console.log(JSON.stringify({...entry,game,capability,fullInventoryVerified:true}));
}
