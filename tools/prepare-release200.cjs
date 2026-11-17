'use strict';
throw new Error("RETIRED_HISTORICAL_PUBLISHER: This version-specific historical entry is disabled. It must not promote game, deliver files, or rewrite published release records. Use the current isolated candidate and docs/workflow.md; historical source remains for audit.");
// Promote the approved review bytes, preserving a complete source rollback.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const {rootFiles,inspectGame}=require('./repository.cjs');
const root=path.resolve(__dirname,'..'),source=path.resolve(process.argv.find(x=>x.startsWith('--source='))?.slice(9)||'D:/CodexBuild/ark-moba-review203-20261110');
const expectedRuntime='b780a145f118826763b2a71618fe263f6bb1dc5c4c349357af639845c6cb0b84';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),read=f=>fs.readFileSync(path.join(source,f)),json=f=>JSON.parse(read(f));
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'Unique release anchor: '+a.slice(0,80));return s.replace(a,b);};
const safeRoot=p=>{const r=path.resolve(p);assert(r.startsWith(root+path.sep),'Outside checkout: '+r);return r;};
const ordinary=p=>{assert(!fs.lstatSync(p).isSymbolicLink(),'No reparse/symlink source: '+p);};
ordinary(root);ordinary(source);ordinary(path.join(source,'assets'));
const original=inspectGame(source),htmlBefore=read('moba_single.html').toString(),oldRuntime=htmlBefore.match(/data-runtime-05="assets\/([^\"]+)"/)[1],oldBoot=htmlBefore.match(/src="assets\/(bootstrap199-[a-f0-9]+\.js)"/)[1];
assert.equal(sha(read('assets/'+oldRuntime)),expectedRuntime,'Only the approved radius-2.05 review may be promoted');
const core=read('lan-core.cjs'),configBefore=json('lan-config.json'),config={...configBefore,version:'2.0.0',build:'ark-moba-release-200'},configBytes=Buffer.from(JSON.stringify(config));
const mapData=c=>Object.fromEntries(['map','solids','maps17','archivedMaps171','structures154'].map(k=>[k,c[k]]));
assert.equal(config.heroes.talulah.skills[2].impactRadius,2.05);assert.equal(config.heroes.talulah.disabled,false);
const oldCapability='talulah202-v1-'+sha(core).slice(0,16)+'-'+sha(read('lan-config.json')).slice(0,16),capability='talulah202-v1-'+sha(core).slice(0,16)+'-'+sha(configBytes).slice(0,16);
const inputRuntime=read('assets/'+oldRuntime).toString();let runtime=inputRuntime;
assert.equal((runtime.match(/ark-moba-release-199/g)||[]).length,4);runtime=runtime.replaceAll('ark-moba-release-199','ark-moba-release-200');
runtime=once(runtime,"c.version='1.9.9';c.build='ark-moba-release-200'","c.version='2.0.0';c.build='ark-moba-release-200'");
assert(runtime.includes(oldCapability));runtime=runtime.replaceAll(oldCapability,capability);
assert(!runtime.includes('__TALULAH_BATTLE_PREVIEW202')&&!runtime.includes('sandboxEnemy:'));
const runtimeBytes=Buffer.from(runtime),runtimeName='runtime-05-'+sha(runtimeBytes).slice(0,20)+'.js';
const bootBytes=Buffer.from(once(read('assets/'+oldBoot).toString(),oldRuntime,runtimeName)),bootName='bootstrap199-'+sha(bootBytes).slice(0,20)+'.js';
let html=once(once(htmlBefore,oldRuntime,runtimeName),oldBoot,bootName);html=once(html,'1.9.9.1 integrated cloud client','2.0.0 integrated cloud client');
html=html.replace('</head>','<meta name="ark-release-version" content="2.0.0"></head>');
let server=once(read('lan-server.cjs').toString(),'ark-moba-release-199','ark-moba-release-200');assert(server.includes(oldCapability));server=server.replaceAll(oldCapability,capability);
const manifest={...original.manifest},removed=[],reachable=html+'\n'+runtime+'\n'+bootBytes;
for(const name of Object.keys(manifest))if(/^(?:runtime-05-|bootstrap199-)/.test(name)&&![runtimeName,bootName].includes(name)){
 assert(!reachable.includes(name),'Old entrypoint remains referenced: '+name);removed.push({name,bytes:manifest[name].bytes});delete manifest[name];
}
manifest[runtimeName]={mime:'text/javascript',bytes:runtimeBytes.length,sha256:sha(runtimeBytes)};manifest[bootName]={mime:'text/javascript',bytes:bootBytes.length,sha256:sha(bootBytes)};
for(const [name,s]of [[runtimeName,runtime],[bootName,bootBytes.toString()],['lan-core.cjs',core.toString()],['lan-server.cjs',server]])new vm.Script(s,{filename:name});
const stage=safeRoot(path.join(root,'.local','release200-game-stage')),backup=safeRoot(path.join(root,'.local','release200-source-backup')),target=safeRoot(path.join(root,'game'));
assert(!fs.existsSync(stage)&&!fs.existsSync(backup),'Fresh adoption paths required');
if(fs.existsSync(path.join(root,'.local')))ordinary(path.join(root,'.local'));ordinary(target);
fs.mkdirSync(path.join(stage,'game','assets'),{recursive:true});const game=path.join(stage,'game');
const changed={'lan-core.cjs':core,'lan-server.cjs':Buffer.from(server),'lan-config.json':configBytes,'moba_single.html':Buffer.from(html),'assets-manifest.json':Buffer.from(JSON.stringify(manifest)+'\n')};
for(const name of rootFiles)fs.writeFileSync(path.join(game,name),changed[name]||read(name));
let linked=0,copied=0;
for(const [name,meta]of Object.entries(manifest)){
 const dest=path.join(game,'assets',name);if(name===runtimeName){fs.writeFileSync(dest,runtimeBytes);continue;}if(name===bootName){fs.writeFileSync(dest,bootBytes);continue;}
 const src=path.join(source,'assets',name),bytes=fs.readFileSync(src);assert.equal(bytes.length,meta.bytes,name);if(meta.sha256)assert.equal(sha(bytes),meta.sha256,name);else if(/^[a-f0-9]{64}\./.test(name))assert.equal(sha(bytes),name.slice(0,64),name);
 try{fs.linkSync(src,dest);linked++;}catch(e){if(!['EXDEV','EPERM','EACCES','ENOTSUP'].includes(e.code))throw e;fs.copyFileSync(src,dest);copied++;}
}
inspectGame(game);assert.deepEqual(mapData(JSON.parse(fs.readFileSync(path.join(game,'lan-config.json')))),mapData(configBefore));
assert.equal(sha(read('assets/'+oldRuntime)),expectedRuntime,'Review input changed');
const beforeGame={runtime:require('./jian186-patch-utils.cjs').linkedRuntime(fs.readFileSync(path.join(target,'moba_single.html'),'utf8')),configSHA256:sha(fs.readFileSync(path.join(target,'lan-config.json')))};
fs.mkdirSync(backup,{recursive:true});const saved=safeRoot(path.join(backup,'game'));
fs.renameSync(target,saved);try{fs.renameSync(game,target);}catch(e){fs.renameSync(saved,target);throw e;}
const report={version:'2.0.0',build:'ark-moba-release-200',status:'SOURCE CANDIDATE - PACKAGES AND DEPLOYMENT NOT YET ATTESTED',createdAt:new Date().toISOString(),source,approvedReviewRuntime:oldRuntime,approvedReviewSHA256:expectedRuntime,game:target,backup:saved,beforeGame,runtime:runtimeName,runtimeSHA256:sha(runtimeBytes),bootstrap:bootName,coreSHA256:sha(core),configSHA256:sha(configBytes),capability,hardlinkedAssets:linked,copiedAssets:copied,assets:Object.keys(manifest).length,removedObsoleteEntrypoints:removed,unchangedCombatCore:true,unchangedMap:sha(Buffer.from(JSON.stringify(mapData(configBefore))))===sha(Buffer.from(JSON.stringify(mapData(config)))),rootFiles:Object.fromEntries(rootFiles.map(name=>{const b=fs.readFileSync(path.join(target,name));return[name,{bytes:b.length,sha256:sha(b)}];}))};
fs.mkdirSync(path.join(root,'reports','release200'),{recursive:true});fs.writeFileSync(path.join(root,'reports','release200','game-adoption.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:report.version,game:target,runtime:runtimeName,capability,assets:report.assets,hardlinked:linked,copied,obsoleteEntrypointsRemoved:removed.length,backup:saved}));
