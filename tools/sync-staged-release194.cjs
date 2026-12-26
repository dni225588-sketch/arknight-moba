'use strict';
if(process.argv.includes('--apply'))throw new Error("RETIRED_HISTORICAL_APPLY: Historical canonical-source promotion is disabled. Keep this entry read-only and create an isolated candidate with the current workflow.");
// Synchronize the exact reviewed release bytes to the development checkout.
// The PC-only Radmin payload remains excluded from the private source repo.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),U=require('./jian186-patch-utils.cjs');
const root=path.resolve(__dirname,'..'),arg=k=>process.argv.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3),stage=path.resolve(arg('stage')||'D:/CodexBuild/ark-moba-art194'),game=path.join(root,'game'),staged=path.join(stage,'game'),read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),hf=p=>U.sha256(fs.readFileSync(p));
const proof=read(path.join(stage,'verification/staged-game194.json')),expected=arg('expected-sha'),apply=process.argv.includes('--apply');
assert(proof.passed===true&&proof.version==='1.9.4'&&proof.build==='ark-moba-release-194'&&proof.releaseOnlyMetadataAndNotice===true&&proof.coreByteIdentical===true&&proof.unchangedGameplayConfiguration===true,'Actual metadata-only release staging required');
assert.equal(path.resolve(proof.canonical).toLowerCase(),root.toLowerCase(),'Stage belongs to another checkout');assert.equal(expected,proof.runtimeSHA256,'Explicit actual staged SHA required');
const names=['moba_single.html','lan-server.cjs','lan-core.cjs','lan-config.json','assets-manifest.json','PRTS地图编辑器.html','editor-map.js','地图工作室说明.txt'];
for(const name of names)assert.equal(hf(path.join(staged,name)),proof.hashes[name],'Staged source changed: '+name);
assert.equal(hf(path.join(staged,'assets',proof.runtime)),expected);assert.equal(proof.runtime,'runtime-05-'+expected.slice(0,20)+'.js');
const manifest=read(path.join(staged,'assets-manifest.json')),radmin='e16711e2e3e59f6603f51f437197215b1914a3d8316e1f633260178b959921f7.exe';
assert(manifest[radmin]?.mime==='application/octet-stream'&&manifest[radmin].bytes===54277224,'Expected PC-only source exclusion');assert.equal(hf(path.join(staged,'assets',radmin)),radmin.slice(0,-4),'Exact PC-only Radmin payload');delete manifest[radmin];
const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8'),oldRuntime=U.linkedRuntime(html),currentSHA=hf(path.join(game,'assets',oldRuntime)),already=currentSHA===expected,currentConfig=read(path.join(game,'lan-config.json')),nextConfig=read(path.join(staged,'lan-config.json'));
assert.equal(nextConfig.version,'1.9.4');assert.equal(nextConfig.build,'ark-moba-release-194');assert.equal(hf(path.join(game,'lan-core.cjs')),proof.hashes['lan-core.cjs'],'Gameplay core cannot be replaced by a different revision');
assert.deepEqual({...nextConfig,version:currentConfig.version,build:currentConfig.build},currentConfig,'Only release config metadata may change');
if(!already){assert.equal(currentSHA,proof.canonicalRuntimeSHA256);assert.equal(oldRuntime,proof.canonicalRuntime);for(const name of names)assert.equal(hf(path.join(game,name)),proof.canonicalHashes[name],'Canonical input changed: '+name);}
for(const[file,meta]of Object.entries(manifest)){
 assert(file===path.basename(file)&&!/[\\/]/.test(file)&&!/\.(?:exe|apk|jks|keystore)$/i.test(file),'Unsafe source asset');
 if(file===proof.runtime)continue;
 const actual=path.join(game,'assets',file);assert.equal(fs.statSync(actual).size,meta.bytes,'Existing native asset size: '+file);assert.equal(hf(actual),hf(path.join(staged,'assets',file)),'Existing native asset differs: '+file);
}
const packageFile=path.join(root,'package.json'),pkg=read(packageFile),nextPackage=Buffer.from(JSON.stringify({...pkg,version:'1.9.4'},null,2)+'\n');
const changes=[...['moba_single.html','lan-server.cjs','lan-core.cjs','lan-config.json'].map(n=>[path.join(game,n),fs.readFileSync(path.join(staged,n))]),[path.join(game,'assets-manifest.json'),Buffer.from(JSON.stringify(manifest))],[path.join(game,'assets',proof.runtime),fs.readFileSync(path.join(staged,'assets',proof.runtime))],[packageFile,nextPackage]],removals=oldRuntime===proof.runtime?[]:[path.join(game,'assets',oldRuntime)];
const before=changes.map(([f])=>[f,fs.existsSync(f)?hf(f):null]);
if(already){for(const[f,b]of changes)assert(fs.readFileSync(f).equals(b),'Previously synced source changed: '+f);}
if(apply){for(const[f,h]of before)assert.equal(fs.existsSync(f)?hf(f):null,h,'Concurrent source change: '+f);U.commitFiles(changes,removals);}
const report={kind:'release194-source-sync',passed:true,mode:apply?'applied':'check-only',alreadySynced:already,stage,game,runtime:proof.runtime,runtimeSHA256:expected,coreSHA256:proof.hashes['lan-core.cjs'],excludedPCPayload:radmin,assets:Object.keys(manifest).length,releaseAccepted:false,note:'Source synchronization does not approve the build or publish a release.'};
if(arg('out')){fs.mkdirSync(path.dirname(path.resolve(arg('out'))),{recursive:true});fs.writeFileSync(path.resolve(arg('out')),JSON.stringify(report,null,2)+'\n');}console.log(JSON.stringify(report));
