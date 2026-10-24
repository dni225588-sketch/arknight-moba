'use strict';
// Rebuild sanctuary art and synchronize its four authored side-gap seals.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const gates = require('./close-sanctuary-gaps.cjs');
const forestLayout = require('../art-source/verdant185/layout.cjs');
const { packedChurch186 } = require('./prepare-church186.cjs');
const { packedCity187, assetSpecs: cityAssetSpecs187 } = require('./prepare-city187.cjs');
const root = path.resolve(__dirname, '..'), game = path.join(root, 'game');
execFileSync(process.execPath, [path.join(__dirname, 'close-sanctuary-gaps.cjs'), '--apply'], { cwd: root });
const assetDir = path.join(game, 'assets');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const htmlPath = path.join(game, 'moba_single.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const oldName = html.match(/assets\/(runtime-05-[^"']+\.js)/)?.[1];
assert(oldName && path.basename(oldName) === oldName, 'A single linked runtime is required');
const oldPath = path.join(assetDir, oldName), bytes = fs.readFileSync(oldPath);
let source = gates.patchRuntime(bytes.toString('utf8'));
const markerStart = '// SANCTUARY183_BEGIN', markerEnd = '// SANCTUARY183_END';
const start = source.indexOf(markerStart), end = source.indexOf(markerEnd);
if (start >= 0) {
  assert(end > start && source.indexOf(markerStart, start + 1) < 0, 'Ambiguous sanctuary extension');
}
const manifestPath = path.join(game, 'assets-manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const integrationPath = path.join(root, 'reports', 'sanctuary', 'integration.json');
const priorIntegration = fs.existsSync(integrationPath) ? JSON.parse(fs.readFileSync(integrationPath, 'utf8')) : null;
const sourceDir = path.join(root, 'art-source', 'sanctuary');
const sentinelDir = path.join(root, 'art-source', 'sentinel-tower');
const coreDir = path.join(root, 'art-source', 'sanctum-core');
const verdantDir = path.join(root, 'art-source', 'verdant184');
const forestDir = path.join(root, 'art-source', 'verdant185');
const churchDir = path.join(root, 'art-source', 'church186');
const cityDir = path.join(root, 'art-source', 'city187');
const assets = {};
for (const [key, name] of Object.entries({
  slab: 'sanctuary-ivory-ashlar-albedo-v1.png',
  medallion: 'sanctuary-radial-plaza-albedo-v1.png',
  trim: 'sanctuary-cathedral-trim-v1.png'
})) {
  const data = fs.readFileSync(path.join(sourceDir, name));
  const filename = hash(data) + '.png';
  const destination = path.join(assetDir, filename);
  if (!fs.existsSync(destination)) fs.writeFileSync(destination, data, { flag: 'wx' });
  else assert.equal(hash(fs.readFileSync(destination)), hash(data));
  manifest[filename] = { mime: 'image/png', bytes: data.length };
  assets[key] = 'assets/' + filename;
}
for (const [key, name] of Object.entries({
  sentinelModel: 'sentinel-tower.json', sentinelBaseColor: 'sentinel-basecolor-1024.png',
  sentinelNormal: 'sentinel-normal-1024.png', sentinelORM: 'sentinel-orm-1024.png'
})) {
  const data = fs.readFileSync(path.join(sentinelDir, name));
  const filename = hash(data) + path.extname(name);
  const destination = path.join(assetDir, filename);
  if (!fs.existsSync(destination)) fs.writeFileSync(destination, data, { flag: 'wx' });
  else assert.equal(hash(fs.readFileSync(destination)), hash(data));
  manifest[filename] = { mime: name.endsWith('.json') ? 'application/json' : 'image/png', bytes: data.length };
  assets[key] = 'assets/' + filename;
}
let extension = fs.readFileSync(path.join(sourceDir, 'highground.js'), 'utf8');
for (const [key, name] of Object.entries({
  verdantMoss: 'moss-floor-v1.png', verdantSlate: 'slate-rock-v1.png'
})) {
  const data = fs.readFileSync(path.join(verdantDir, name));
  const filename = hash(data) + '.png', destination = path.join(assetDir, filename);
  if (!fs.existsSync(destination)) fs.writeFileSync(destination, data, { flag: 'wx' });
  else assert.equal(hash(fs.readFileSync(destination)), hash(data));
  manifest[filename] = { mime: 'image/png', bytes: data.length };
  assets[key] = 'assets/' + filename;
}
{
  const data = fs.readFileSync(path.join(coreDir, 'sanctum-core.json'));
  const filename = hash(data) + '.json', destination = path.join(assetDir, filename);
  if (!fs.existsSync(destination)) fs.writeFileSync(destination, data, { flag: 'wx' });
  else assert.equal(hash(fs.readFileSync(destination)), hash(data));
  manifest[filename] = { mime: 'application/json', bytes: data.length };
  assets.sanctumCoreModel = 'assets/' + filename;
}
for (const [key,name] of Object.entries({forestStone:'slate185.png',forestMoss:'moss185.png',forestCity:'white-city185.png'})) {
  const data=fs.readFileSync(path.join(forestDir,name)),filename=hash(data)+'.png',destination=path.join(assetDir,filename);
  if(!fs.existsSync(destination))fs.writeFileSync(destination,data,{flag:'wx'});
  else assert.equal(hash(fs.readFileSync(destination)),hash(data));
  manifest[filename]={mime:'image/png',bytes:data.length};assets[key]='assets/'+filename;
}
for (const [key,name] of Object.entries({churchModels:'church-candidates.json',churchAlbedo:'TX_church_A.png',churchNormal:'TX_church_N.png',churchMask:'TX_church_M.png'})) {
  const data=key==='churchModels'?packedChurch186(root).bytes:fs.readFileSync(path.join(churchDir,'native',name)),filename=hash(data)+path.extname(name),destination=path.join(assetDir,filename);
  if(!fs.existsSync(destination))fs.writeFileSync(destination,data,{flag:'wx'});else assert.equal(hash(fs.readFileSync(destination)),hash(data));
  manifest[filename]={mime:name.endsWith('.json')?'application/json':'image/png',bytes:data.length};assets[key]='assets/'+filename;
}
for (const [token,name] of Object.entries({__CITY187_MODELS__:'city-models.json',...cityAssetSpecs187})) {
  const data=token==='__CITY187_MODELS__'?packedCity187(root).bytes:fs.readFileSync(path.join(cityDir,name));
  const filename=hash(data)+path.extname(name),destination=path.join(assetDir,filename);
  if(!fs.existsSync(destination))fs.writeFileSync(destination,data,{flag:'wx'});else assert.equal(hash(fs.readFileSync(destination)),hash(data));
  manifest[filename]={mime:name.endsWith('.json')?'application/json':'image/png',bytes:data.length};
  assets[token]='assets/'+filename;
}
extension = extension.replace(markerEnd, fs.readFileSync(path.join(sentinelDir, 'runtime.js'), 'utf8').trimEnd() + '\n'
  + fs.readFileSync(path.join(coreDir, 'runtime.js'), 'utf8').trimEnd() + '\n'
  + ['profile.js', 'terrain.js', 'jungle.js', 'water.js'].map(file => fs.readFileSync(path.join(verdantDir, file), 'utf8').trimEnd()).join('\n')
  + '\n' + ['layout-runtime.js','terrain.js','forest.js'].map(file => fs.readFileSync(path.join(forestDir,file),'utf8').trimEnd()).join('\n')
  + '\n' + ['resources.js','walls.js'].map(file=>fs.readFileSync(path.join(churchDir,file),'utf8').trimEnd()).join('\n')
  + '\n' + ['resources.js','boundary.js','paving188.js','surfaces.js','jungle188.js','board188.js','runtime.js','grass188.js'].map(file=>fs.readFileSync(path.join(cityDir,file),'utf8').trimEnd()).join('\n')
  + '\n' + markerEnd);
extension = extension.replace('__SANCTUARY_SLAB__', assets.slab).replace('__SANCTUARY_MEDALLION__', assets.medallion).replace('__SANCTUARY_TRIM__', assets.trim);
extension = extension.replace('__SENTINEL_MODEL__', assets.sentinelModel).replace('__SENTINEL_BASECOLOR__', assets.sentinelBaseColor)
  .replace('__SENTINEL_NORMAL__', assets.sentinelNormal).replace('__SENTINEL_ORM__', assets.sentinelORM);
extension = extension.replace('__SANCTUM_CORE_MODEL__', assets.sanctumCoreModel);
extension = extension.replace('__VERDANT_MOSS184__', assets.verdantMoss).replace('__VERDANT_SLATE184__', assets.verdantSlate);
extension = extension.replace('__FOREST_STONE185__',assets.forestStone).replace('__FOREST_MOSS185__',assets.forestMoss).replace('__FOREST_CITY185__',assets.forestCity);
extension = extension.replace('__CHURCH_MODELS186__',assets.churchModels).replace('__CHURCH_ALBEDO186__',assets.churchAlbedo).replace('__CHURCH_NORMAL186__',assets.churchNormal).replace('__CHURCH_MASK186__',assets.churchMask);
for(const [token,file] of Object.entries(assets))if(token.startsWith('__CITY187_'))extension=extension.replaceAll(token,file);
extension = extension.replace('// SANCTUARY183_CONTOUR_HELPERS', fs.readFileSync(path.join(sourceDir, 'contour.js'), 'utf8').replace(/^if \(typeof module.*$/m, ''));
assert(!extension.includes('__SANCTUARY_'), 'Unresolved sanctuary asset');
assert(!extension.includes('__SENTINEL_'), 'Unresolved Sentinel tower asset');
assert(!extension.includes('__SANCTUM_CORE_'), 'Unresolved Sanctum core asset');
assert(!extension.includes('__VERDANT_'), 'Unresolved Verdant terrain asset');
assert(!extension.includes('__FOREST_'), 'Unresolved Forest185 asset');
assert(!extension.includes('__CHURCH_'), 'Unresolved original church asset');
assert(!extension.includes('__CITY187_'), 'Unresolved original city187 asset');
const hook = '\ninitClient23();';
assert.equal(source.split(hook).length, 2, 'Expected one runtime initialization hook');
source = start >= 0
  ? source.slice(0, start) + extension.trimEnd() + source.slice(end + markerEnd.length)
  : source.replace(hook, '\n' + extension.trimEnd() + '\n' + hook);
// A render-only guard skips the old rock batches for highground column islands.
// It reads the same authored wall polygons as navigation and the map editor.
const wallGuard = '\n    // SANCTUARY183_WALL_REPLACEMENT\n    if(sanctuaryColumnWall183(root,w))continue;';
const wallFunction = source.indexOf('function arenaWalls163(root){');
assert(wallFunction >= 0, 'Expected original wall renderer');
const wallLoop = source.indexOf('for(const w of MAP.walls23||[]){', wallFunction);
assert(wallLoop > wallFunction && wallLoop - wallFunction < 15000, 'Expected wall render loop');
const wallInsertion = wallLoop + 'for(const w of MAP.walls23||[]){'.length;
if (!source.includes('// SANCTUARY183_WALL_REPLACEMENT')) {
  source = source.slice(0, wallInsertion) + wallGuard + source.slice(wallInsertion);
}
assert.equal(source.split(wallGuard).length, 2, 'Expected one column render guard');
assert.equal(source.indexOf(wallGuard), wallInsertion, 'Column guard moved outside wall renderer');
source=forestLayout.patchRuntime(source);
new vm.Script(source, { filename: 'sanctuary-runtime.js' });
const output = Buffer.from(source), filename = 'runtime-05-' + hash(output).slice(0, 20) + '.js';
const outputPath = path.join(assetDir, filename);
if (filename !== oldName) fs.writeFileSync(outputPath, output);
manifest[filename] = { mime: 'application/javascript', bytes: output.length };
delete manifest[oldName];
const retiredCore = priorIntegration?.assets?.sanctumCoreModel;
const retiredChurch = priorIntegration?.assets?.churchModels;
if (retiredCore && retiredCore !== assets.sanctumCoreModel) {
  assert(/^assets\/[a-f0-9]{64}\.json$/.test(retiredCore), 'Unexpected generated core path');
  const retiredPath = path.resolve(game, retiredCore);
  assert.equal(path.dirname(retiredPath), assetDir, 'Retired core must remain inside asset directory');
  assert(bytes.includes(Buffer.from(retiredCore)), 'Retired core must belong to the superseded runtime');
  delete manifest[path.basename(retiredPath)];
}
if (filename === oldName) manifest[filename] = { mime: 'application/javascript', bytes: output.length };
if(retiredChurch&&retiredChurch!==assets.churchModels){
  assert(/^assets\/[a-f0-9]{64}\.json$/.test(retiredChurch),'Unexpected generated church path');
  assert(bytes.includes(Buffer.from(retiredChurch)),'Retired church must belong to superseded runtime');
  delete manifest[path.basename(retiredChurch)];
}
const retiredCity187=[];
for(const [key,old] of Object.entries(priorIntegration?.assets||{}))if(key.startsWith('__CITY187_')&&old!==assets[key]){
  assert(/^assets\/[a-f0-9]{64}\.(json|png)$/.test(old),'Unexpected retired city187 asset');
  assert(bytes.includes(Buffer.from(old)),'Retired city asset must belong to superseded runtime');
  if(!Object.values(assets).includes(old)){delete manifest[path.basename(old)];retiredCity187.push(old);}
}
fs.writeFileSync(htmlPath, html.replaceAll(oldName, filename));
fs.writeFileSync(manifestPath, JSON.stringify(manifest));
const configPath=path.join(game,'lan-config.json');
const configInput188=fs.readFileSync(configPath,'utf8');
const configOutput188=JSON.stringify(forestLayout.applyToConfig(JSON.parse(configInput188)));
if(configOutput188!==configInput188)fs.writeFileSync(configPath,configOutput188);
for(const [name,patch] of [['lan-core.cjs',forestLayout.patchCore],['lan-server.cjs',forestLayout.patchServer],['PRTS地图编辑器.html',forestLayout.patchEditor]]){
  const file=path.join(game,name),before=fs.readFileSync(file,'utf8'),after=patch(before);
  if(after!==before)fs.writeFileSync(file,after);
}
// Retire only the superseded linked runtime, after replacing the references.
if (filename !== oldName) {
  assert(path.dirname(oldPath) === assetDir && /^runtime-05-[a-f0-9]+\.js$/.test(oldName));
  fs.unlinkSync(oldPath);
}
if (retiredCore && retiredCore !== assets.sanctumCoreModel) {
  const retiredPath = path.resolve(game, retiredCore);
  assert.equal(path.dirname(retiredPath), assetDir);
  if (fs.existsSync(retiredPath)) fs.unlinkSync(retiredPath);
}
if(retiredChurch&&retiredChurch!==assets.churchModels){
  const retiredPath=path.resolve(game,retiredChurch);assert.equal(path.dirname(retiredPath),assetDir);
  if(fs.existsSync(retiredPath))fs.unlinkSync(retiredPath);
}
for(const old of retiredCity187){const file=path.resolve(game,old);assert.equal(path.dirname(file),assetDir);if(fs.existsSync(file))fs.unlinkSync(file);}
const report = {
  runtime: filename, runtimeSHA256: hash(output), previousRuntime: oldName,
  assets, extensionSHA256: hash(extension),
  change: 'Native church / latelan / unrealshapes boundary masonry, highground paving and three-lane architecture; old map and church186 cosmetic profile retained'
};
fs.mkdirSync(path.join(root, 'reports', 'sanctuary'), { recursive: true });
fs.writeFileSync(path.join(root, 'reports', 'sanctuary', 'integration.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
