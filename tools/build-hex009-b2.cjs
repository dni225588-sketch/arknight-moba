'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const ui = require('../art-source/hex007/client.cjs');
const { operatorCards } = require('../art-source/hex008/cards.cjs');
const { applyOperatorCore } = require('../art-source/hex008/core.cjs');
const { applyRelicRules } = require('../art-source/hex009/rules.cjs');
const { newCards } = require('../art-source/hex009/cards.cjs');

const {correctPassive,correctCombat}=require('../art-source/hex009/target-scope.cjs');
const {applyTargetCopy}=require('../art-source/hex009/target-copy.cjs');
const rawCombat=require('../art-source/hex006/combat.cjs').installHexCombat206.toString();
const oldCombat=require('../art-source/hex008/combat.cjs').applyOperatorCombat(rawCombat);
const root = path.resolve(__dirname, '..');
const parent = {version:'2.0.6',source:'docs/releases/HEX-008-b1-source.json',sourceSHA256:'a49c9ff7f155ef2b5a7d5a6ce1a4e8cdd25f3d15f8faf9b5b613b650e029c95e',inventory:'docs/releases/HEX-008-b1-files.json',inventorySHA256:'dcfab6e9dd0e267a49c4835f73025950966cead19078c1e934350a6ed3e6fc89'};
const ctx = W.context(root,parent), base = ctx.meta;
const build = 'ark-moba-hex207-preview', version = '2.0.7';
const tag = process.argv.includes('--logic-only') ? 'logic-b2' : 'b2';
const game = '.local/hex009/game-' + tag, destination = path.join(root,game);
const prefix = 'docs/releases/HEX-009-' + tag, source = prefix+'-source.json', inventory = prefix+'-files.json';
const read = file => fs.readFileSync(path.join(root,base.game,file),'utf8');
const hash = file => W.fileHash(path.join(root,file));
const writeJSON = (file,data) => fs.writeFileSync(path.join(root,file),JSON.stringify(data,null,2)+'\n',{flag:'wx'});

function edit(text, replacements, reverse = false) {
  const entries = reverse ? replacements.toReversed().map(([a,b,count])=>[b,a,count]) : replacements;
  for (const [before, after, count = 1] of entries) {
    assert.equal(text.split(before).length-1,count,'Count of '+before.slice(0,70));
    text = text.split(before).join(after);
  }
  return text;
}

const files = {...ctx.inventory.files}, manifest = JSON.parse(read('assets-manifest.json')), writes = {};
const assetMap = {...base.assetSourceMap};
const oldCards = operatorCards(require('../art-source/hex007/live-cards.json').cards);
const cards = applyTargetCopy([...oldCards, ...newCards]);
assert.deepEqual(newCards.map(c=>c.id),['NC04','NC05']);
assert.equal(new Set(cards.map(c=>c.id)).size,63);
for (const card of newCards) {
  assert.equal(card.category,'collectible');assert.equal(card.rarity,6);
  const bytes = fs.readFileSync(path.join(root,card.icon));
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const digest = W.sha(bytes);
  const matching = Object.keys(manifest).find(name => name.endsWith('.png') &&
    files['assets/'+name]?.sha256 === digest);
  const name = matching || 'hex009-'+digest+'.png';
  if (matching) assert.equal(files['assets/'+matching].bytes,bytes.length);
  else manifest[name] = {mime:'image/png',bytes:bytes.length,sha256:digest};
  assetMap[card.icon] = 'assets/'+name;
  if (!matching || tag==='logic-b2') writes[assetMap[card.icon]] = bytes;
}
const catalogue = array => JSON.stringify({version:'hex206-v1',cards:array.map(({id,name,category,rarity,family})=>({id,name,category,rarity,family:family||null}))});
const installer = applyOperatorCore(require('../art-source/hex007/core.cjs').installHex206.toString());
const changes = [[installer,correctPassive(applyRelicRules(installer))],[oldCombat,correctCombat(rawCombat)],[catalogue(oldCards),catalogue(cards)]];
const previousCore = read('lan-core.cjs'), core = edit(previousCore,changes);
assert.equal(edit(core,changes,true),previousCore);
const config = edit(read('lan-config.json'),[[base.build,build],[base.version,version]]);
const configSHA256 = W.sha(config), coreSHA256 = W.sha(core);
const capability = 'hex206-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
const previousRuntime = read('assets/'+base.runtime);
const clientChanges = [...changes,[ui.block(ui.createSpec(base.assetSourceMap,oldCards)),ui.block(ui.createSpec(assetMap,cards))],[base.version,version],[base.build,build,4],[base.capability,capability,5]];
const runtime = edit(previousRuntime,clientChanges);
assert.equal(edit(runtime,clientChanges,true),previousRuntime);
const runtimeSHA256 = W.sha(runtime), runtimeName = 'hex009-'+tag+'-'+runtimeSHA256.slice(0,16)+'.js', bootstrap = 'hex009-bootstrap-'+tag+'.js';
writes['lan-core.cjs'] = core;
writes['lan-config.json'] = config;
writes['lan-server.cjs'] = edit(read('lan-server.cjs'),[[base.capability,capability],[base.build,build]]);
writes['assets/'+runtimeName] = runtime;
writes['assets/'+bootstrap] = read('assets/'+base.bootstrap).replaceAll(base.runtime,runtimeName);
writes['moba_single.html'] = edit(read('moba_single.html'),[[base.version,version,2],['name="ark-preview-id" content="MAP-ART-001"','name="ark-preview-id" content="HEX-009"']]).replaceAll(base.runtime,runtimeName).replaceAll(base.bootstrap,bootstrap);
for (const [name, value] of Object.entries(writes)) if (/\.c?js$/.test(name)) new vm.Script(value,{filename:name});
for (const name of [base.runtime,base.bootstrap]) {delete manifest[name];delete files['assets/'+name];}
for (const name of [runtimeName,bootstrap]) {const text=writes['assets/'+name];manifest[name]={mime:'text/javascript',bytes:Buffer.byteLength(text),sha256:W.sha(text)};}
writes['assets-manifest.json'] = JSON.stringify(manifest)+'\n';

if (tag==='b2') {
  for (const p of [game,source,inventory]) assert(!fs.existsSync(path.join(root,p)),'Preserve frozen '+p);
  W.verifyGame(path.join(root,base.game),ctx,{full:true});
}
fs.mkdirSync(path.join(destination,'assets'),{recursive:true});
for (const [name,bytes] of Object.entries(writes)) {
  fs.writeFileSync(path.join(destination,name),bytes,{flag:tag==='b2'?'wx':'w'});
  files[name]={bytes:Buffer.byteLength(bytes),sha256:W.sha(bytes)};
}
if (tag==='b2') {
  for (const name of Object.keys(files)) if (!Object.hasOwn(writes,name)) {
    const from=path.join(root,base.game,name),to=path.join(destination,name);
    if (name.startsWith('assets/')) fs.linkSync(from,to);
    else fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);
  }
  for (const [name,digest] of Object.entries(base.sourceBuildInputs)) assert.equal(hash(name),digest,name);
  writeJSON(inventory,{...ctx.inventory,version,runtimeSHA256,files});
  const maintenance=['tools/build-hex009-b2.cjs','art-source/hex009/target-scope.cjs','art-source/hex009/target-copy.cjs','art-source/hex009/survivor.cjs','art-source/hex009/cards.cjs','art-source/hex009/rules.cjs','art-source/hex009/art-provenance.json',...newCards.map(c=>c.icon)];
  const inputs=Object.fromEntries(maintenance.map(file=>[file,hash(file)]));
  const meta={...base,version,createdAt:new Date().toISOString(),build,game,runtime:runtimeName,runtimeSHA256,bootstrap,coreSHA256,configSHA256,capability,
    operatorTargetRevision:'friendly-roster-and-card-specific-targets',previewId:'HEX-009-b2',preview:true,formalRelease:false,mutableDevelopment:false,implementedCardCount:cards.length,
    baseSource:parent.source,baseSourceSHA256:parent.sourceSHA256,baseInventory:parent.inventory,baseInventorySHA256:parent.inventorySHA256,inherited:{...parent,fingerprint:ctx.fp},
    assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((n,f)=>n+f.bytes,0),assetSourceMap:assetMap,
    roots:Object.fromEntries(Object.keys(base.roots).map(f=>[f,files[f]])),fileInventorySHA256:hash(inventory),sourceBuildInputs:{...base.sourceBuildInputs,...inputs},
    layers:[...base.layers,...maintenance.slice(1,3).map(name=>({name,sha256:inputs[name]}))]};
  writeJSON(source,meta);
  const entry={version,source,sourceSHA256:hash(source),inventory,inventorySHA256:hash(inventory)};
  W.verifyGame(destination,W.context(root,entry),{full:true});
  console.log(JSON.stringify({...entry,game,capability,cardCount:cards.length}));
} else console.log(game);
