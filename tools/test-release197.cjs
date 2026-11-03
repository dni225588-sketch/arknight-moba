'use strict';
// Keep the historical name for CI callers, but never apply a 197 receipt to 199.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm'),U=require('./jian186-patch-utils.cjs'),R=require('./release197-source.cjs');
const root=path.resolve(__dirname,'..'),game=path.join(root,'game'),read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
function safeRelative(name,prefix){assert(typeof name==='string'&&!path.isAbsolute(name)&&name.startsWith(prefix)&&!name.includes('\\')&&!name.split('/').some(part=>part==='..'||part===''),'Safe release member required: '+name);}
function verifyFiles(rows,prefix){
 assert(Array.isArray(rows)&&rows.length,'A real nonempty source receipt is required');const seen=new Set();
 for(const row of rows){safeRelative(row.path,prefix);assert(!seen.has(row.path),'Duplicate receipt member '+row.path);seen.add(row.path);assert(Number.isSafeInteger(row.bytes)&&row.bytes>=0&&/^[a-f0-9]{64}$/.test(row.sha256),'Complete byte/hash receipt required');const file=path.join(root,row.path),stat=fs.lstatSync(file);assert(stat.isFile()&&!stat.isSymbolicLink(),'Ordinary receipt source file required');const bytes=fs.readFileSync(file);assert.equal(bytes.length,row.bytes,row.path);assert.equal(U.sha256(bytes),row.sha256,row.path);}
 return seen;
}
function historicalReceipt(){
 const receipt=read(path.join(root,'docs/releases/1.9.7.json'));assert.equal(receipt.version,'1.9.7');assert.equal(receipt.build,'ark-moba-release-197');assert.equal(receipt.runtimeSHA256,R.ACCEPTED197,'Retain the real accepted historical 197 runtime receipt');
 assert.equal(receipt.files.find(row=>row.path==='game/assets-manifest.json')?.sha256,'0c178a9ee164ecb303f3de0e09396a980d49774805b3f85913d8520344e3f8f6','The old receipt must not be regenerated from the current release');return receipt;
}
function nativeSources(receipt){
 const provenance=read(path.join(root,'native/source-provenance197.json')),snapshot=read(path.join(root,'native/game-snapshot197.json')),historical=historicalReceipt();
 assert.equal(snapshot.version,historical.version);assert.equal(snapshot.build,historical.build);assert.equal(snapshot.runtimeSHA256,historical.runtimeSHA256);
 for(const[name,meta]of Object.entries(provenance.files)){safeRelative('native/release197/'+name,'native/release197/');const expected=meta.templateSHA256||meta.originalSHA256;assert(/^[a-f0-9]{64}$/.test(expected));assert.equal(U.sha256(fs.readFileSync(path.join(root,'native/release197',name))),expected,'Retained native template changed: '+name);}
 let current=0;
 if(receipt.version==='1.9.9'){
  const rows=receipt.nativeSources;assert(Array.isArray(rows)&&rows.length>=8,'1.9.9 nativeSources receipt is required; old native metadata cannot attest the new PC client');
  for(const row of rows)assert(!/\.(exe|dll|apk|aab|jks|keystore|pem|key|p12|pfx|zip|bundle)$/i.test(row.path),'Only maintainable native source belongs in the source receipt');
  const seen=verifyFiles(rows,'native/');for(const name of['Launcher.cs','build.ps1','game-inventory.cjs','test-source.cjs','host.cmd','guide.txt','README.md','launcher-art/splash-cover.png'])assert(seen.has('native/pc/'+name),'Current PC source is absent from the release receipt: '+name);current=rows.length;
 }
 return{retained197Templates:Object.keys(provenance.files).length,currentNativeSources:current,oldGameSnapshotAppliedToCurrentGame:false};
}
function run(){
 const config=read(path.join(game,'lan-config.json'));assert(['1.9.7','1.9.9'].includes(config.version),'Unsupported installed release');const receipt=read(path.join(root,'docs/releases',config.version+'.json'));assert.equal(receipt.version,config.version);assert.equal(receipt.build,config.build);historicalReceipt();
 if(process.argv.includes('--native-sources-only')){console.log(JSON.stringify({passed:true,mode:'retained-and-current-native-source-hashes',version:config.version,...nativeSources(receipt)}));return;}
 const members=verifyFiles(receipt.files,'game/'),manifest=read(path.join(game,'assets-manifest.json'));
 const expected=['moba_single.html','lan-server.cjs','lan-core.cjs','lan-config.json','assets-manifest.json','PRTS地图编辑器.html','editor-map.js','地图工作室说明.txt'].map(name=>'game/'+name).concat(Object.keys(manifest).map(name=>'game/assets/'+name));
 assert.deepEqual([...members].sort(),expected.sort(),'The release receipt must enumerate the whole current game, without missing or stale assets');
 const {html,runtime,source}=R.read();assert.equal(U.sha256(source),receipt.runtimeSHA256);assert(receipt.runtimeSHA256.startsWith(runtime.match(/-([a-f0-9]+)\.js$/)[1]));new vm.Script(source);R.baseline196();
 assert.equal(Object.keys(config.heroes).length,34);assert(config.heroes.viviana.implemented);
 const serial=R.serialLoader(game,html);assert(serial.name.startsWith(config.version==='1.9.7'?'bootstrap197-':'bootstrap199-'),'Loader family must match the actual installed release');new vm.Script(serial.source);
 const ids=new Set();for(const group of serial.groups)for(const object of group.objects){
  safeRelative('game/'+object.url,'game/assets/');assert(!ids.has(object.id),'Duplicate serial data object');ids.add(object.id);
  const bytes=fs.readFileSync(path.join(game,object.url));assert.equal(bytes.length,object.bytes);
  // The authored Viviana manifest has always used a 20-character address;
  // the original split-data objects use complete SHA-256 addresses. Its full
  // hash is independently required by the current release receipt above.
  const address=object.name==='ASSETS_VIVIANA196'?object.url.match(/^assets\/viviana196-assets-([a-f0-9]{20})\.json$/):object.url.match(/-([a-f0-9]{64})\.json$/);
  assert(address,'Declared external data URL format: '+object.name);assert(U.sha256(bytes).startsWith(address[1]),'External data content address must match actual bytes: '+object.name);JSON.parse(bytes);
 }
 const native=config.version==='1.9.9'?nativeSources(receipt):null;
 console.log(JSON.stringify({passed:true,receiptVersion:receipt.version,deliveredFiles:receipt.files.length,installedRuntimeSHA256:U.sha256(source),externalDataObjects:ids.size,exactOptimizationInverse:true,acceptedHistorical197SHA256:R.ACCEPTED197,acceptedHistorical196SHA256:R.ACCEPTED196,version:config.version,native}));
}
// ci-regression deliberately requires this file from its exit handler, so the
// final integrity assertion must run on require as well as direct execution.
run();module.exports={run,verifyFiles,historicalReceipt,nativeSources};
