'use strict';
// One rebuildable, hardlinked development candidate. Published game/ stays immutable.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),assetRoot=path.join(root,'art-source/kaltsit201');
const {rootFiles,inspectGame}=require('./repository.cjs'),frozen=require('./release200-source.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'Unique integration anchor: '+a.slice(0,100));return s.replace(a,b);};
function ordinary(dir){const a=fs.lstatSync(dir);assert(a.isDirectory()&&!a.isSymbolicLink(),'Ordinary directory required: '+dir);}
function input(){return frozen.verify(require('./base200.cjs').resolve());}
function build({requireFx=false,requireRelease=false}={}){
 const before=input(),source=before.game,read=n=>fs.readFileSync(path.join(source,n));
 const target=path.join(root,'.local/kaltsit201/game');
 ordinary(root);ordinary(source);ordinary(path.join(source,'assets'));
 for(const p of [path.join(root,'.local'),path.dirname(target),target,path.join(target,'assets')]){if(!fs.existsSync(p))fs.mkdirSync(p);ordinary(p);}
 const C=require('../art-source/kaltsit201/patch-core.cjs'),UI=require('../art-source/kaltsit201/client-patch.cjs'),{HERO,SPEC}=require('../heroes/kaltsit201.cjs');
 const assets=JSON.parse(fs.readFileSync(path.join(assetRoot,'assets-meta.json')));
 let config=structuredClone(before.config);assert(!config.heroes.kaltsit,'Frozen baseline already contains Kaltsit');
 config.version='2.0.1';config.build='ark-moba-release-201';config.heroes.kaltsit=structuredClone(HERO);
 Object.assign(config.heroes.kaltsit,{battleModel:assets.modelKeys.battle,walkModel:assets.modelKeys.walk});
 const configBytes=Buffer.from(JSON.stringify(config)),core=Buffer.from(C.patchCore(read('lan-core.cjs').toString()));
 const cap='talulah202-v1-'+sha(core).slice(0,16)+'-'+sha(configBytes).slice(0,16);
 let runtime=C.patchRuntime(before.runtime);runtime=UI.patchRuntime(runtime,{hero:HERO,assets,spec:SPEC});
 const fxPath=path.join(assetRoot,'fx/integration.cjs');let fx=false,Fx=null;
 if(fs.existsSync(fxPath)){Fx=require(fxPath);runtime=Fx.patchRuntime(runtime,{assets,spec:SPEC});fx=true;}else assert(!requireFx,'Native FX/audio integration not ready');
 const releaseLayers=[];
 for(const name of ['portrait-patch.cjs','talulah-hud-patch.cjs','draft-presentation-patch.cjs','talulah-q-particles-patch.cjs']){const f=path.join(root,'art-source/release201',name);if(!fs.existsSync(f)){assert(!requireRelease,'Release presentation layer not ready: '+name);continue;}const api=require(f);runtime=api.patchRuntime(runtime);releaseLayers.push({name,api});}
 assert.equal(runtime.split('ark-moba-release-200').length,5,'Frozen release marker count');runtime=runtime.replaceAll('ark-moba-release-200','ark-moba-release-201');
 runtime=once(runtime,"c.version='2.0.0';c.build='ark-moba-release-201'","c.version='2.0.1';c.build='ark-moba-release-201'");
 assert(runtime.includes(before.meta.capability));runtime=runtime.replaceAll(before.meta.capability,cap);
 let inverse=runtime;for(const layer of releaseLayers.slice().reverse())inverse=layer.api.stripRuntime(inverse);inverse=fx?Fx.stripRuntime(inverse):inverse;inverse=C.stripRuntime(UI.stripRuntime(inverse));
 inverse=once(inverse,"c.version='2.0.1';c.build='ark-moba-release-201'","c.version='2.0.0';c.build='ark-moba-release-201'").replaceAll('ark-moba-release-201','ark-moba-release-200').replaceAll(cap,before.meta.capability);
 assert.equal(inverse,before.runtime,'Exact baseline client inverse: every prior module preserved');
 let server=once(read('lan-server.cjs').toString(),'ark-moba-release-200','ark-moba-release-201');
 server=once(server,"'evolveLogos195','talulahExtra'].includes(b.type)","'evolveLogos195','talulahExtra','kaltsitCommand201'].includes(b.type)");
 assert(server.includes(before.meta.capability));server=server.replaceAll(before.meta.capability,cap);
 assert.equal(server.replaceAll(cap,before.meta.capability).replaceAll('ark-moba-release-201','ark-moba-release-200').replace("'evolveLogos195','talulahExtra','kaltsitCommand201'].includes(b.type)","'evolveLogos195','talulahExtra'].includes(b.type)"),read('lan-server.cjs').toString(),'Exact baseline transport inverse');
 // Unit deltas copy every non-fixed property, including kaltsit201 and kaltsitPet201.
 assert(server.includes('for(const k in cur)')&&server.includes("const FIXED41=['id','kind','team','hero','name','camp','role'];"));
 const oldRuntime=before.meta.runtime,oldBoot=before.meta.bootstrap,rtBytes=Buffer.from(runtime),rtName='runtime-05-'+sha(rtBytes).slice(0,20)+'.js';
 const bootBytes=Buffer.from(once(read('assets/'+oldBoot).toString(),oldRuntime,rtName)),bootName='bootstrap199-'+sha(bootBytes).slice(0,20)+'.js';
 let html=once(once(read('moba_single.html').toString(),oldRuntime,rtName),oldBoot,bootName);
 html=once(html,'2.0.0 integrated cloud client','2.0.1 integrated cloud client');html=once(html,'name="ark-release-version" content="2.0.0"','name="ark-release-version" content="2.0.1"');
 const manifest=structuredClone(before.meta?JSON.parse(read('assets-manifest.json')):inspectGame(source).manifest);
 delete manifest[oldRuntime];delete manifest[oldBoot];
 const added=new Map();
 for(const listPath of [path.join(assetRoot,'runtime-copy-list.json'),path.join(assetRoot,'fx/runtime-copy-list.json'),...['draft-presentation-copy-list.json','talulah-q-particles-copy-list.json'].map(n=>path.join(root,'art-source/release201',n))]){
  if(!fs.existsSync(listPath))continue;
  const rows=JSON.parse(fs.readFileSync(listPath));assert(Array.isArray(rows.copyList),'Copy list schema: '+listPath);
  const base=path.resolve(path.dirname(listPath),rows.baseDirectory||'.');
  for(const row of rows.copyList){assert(/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(row.file)&&!row.file.includes('..')&&row.file.includes(row.sha256?.slice(0,16)),'Content-addressed native asset');
   const src=path.resolve(base,row.source);assert(src.startsWith(path.join(root,'art-source')+path.sep),'Native copy source inside maintained authoring tree');const b=fs.readFileSync(src);
   assert.equal(b.length,row.bytes,row.file);assert.equal(sha(b),row.sha256,row.file);
   if(added.has(row.file))assert.equal(added.get(row.file).sha256,row.sha256);added.set(row.file,{...row,src});manifest[row.file]={mime:row.mime,bytes:b.length,sha256:row.sha256};
  }
 }
 manifest[rtName]={mime:'text/javascript',bytes:rtBytes.length,sha256:sha(rtBytes)};manifest[bootName]={mime:'text/javascript',bytes:bootBytes.length,sha256:sha(bootBytes)};
 for(const [name,s]of [['runtime',runtime],['bootstrap',bootBytes.toString()],['core',core.toString()],['server',server]])new vm.Script(s,{filename:name});
 let linked=0,copied=0,existing=0;
 function content(dest,bytes){if(fs.existsSync(dest)&&sha(fs.readFileSync(dest))===sha(bytes)){existing++;return;}assert(!fs.existsSync(dest),'Immutable content-addressed asset collision: '+dest);fs.writeFileSync(dest,bytes);copied++;}
 for(const [name,meta]of Object.entries(manifest)){
  const dest=path.join(target,'assets',name);if(name===rtName){content(dest,rtBytes);continue;}if(name===bootName){content(dest,bootBytes);continue;}
  const native=added.get(name),src=native?.src||path.join(source,'assets',name);
  if(native){
   const bytes=fs.readFileSync(src);if(fs.existsSync(dest)){assert.equal(sha(fs.readFileSync(dest)),meta.sha256,name);if(fs.statSync(dest).nlink<=1){existing++;continue;}}
   // Authoring exports may be regenerated in place. Never link them into immutable assets.
   const temp=dest+'.kaltsit201-cow.tmp';assert(path.resolve(temp).startsWith(path.resolve(target,'assets')+path.sep));assert(!fs.existsSync(temp),'No unfinished candidate asset replacement');fs.writeFileSync(temp,bytes);fs.renameSync(temp,dest);copied++;continue;
  }
  if(fs.existsSync(dest)){assert.equal(fs.statSync(dest).size,meta.bytes);if(meta.sha256)assert.equal(sha(fs.readFileSync(dest)),meta.sha256);existing++;continue;}
  try{fs.linkSync(src,dest);linked++;}catch(e){if(!['EXDEV','EPERM','EACCES','ENOTSUP'].includes(e.code))throw e;fs.copyFileSync(src,dest);copied++;}
 }
 const changes={'lan-config.json':configBytes,'lan-core.cjs':core,'lan-server.cjs':Buffer.from(server),'moba_single.html':Buffer.from(html),'assets-manifest.json':Buffer.from(JSON.stringify(manifest)+'\n')};
 for(const name of rootFiles)fs.writeFileSync(path.join(target,name),changes[name]||read(name));
 inspectGame(target);
 const mapKeys=['map','solids','maps17','archivedMaps171','structures154'];for(const k of mapKeys)assert.deepEqual(config[k],before.config[k],k+' must remain unchanged');
 for(const [h,v]of Object.entries(before.config.heroes))assert.deepEqual(config.heroes[h],v,'Other hero unchanged: '+h);
 assert(C.stripCore(core.toString())===read('lan-core.cjs').toString(),'Exact reversible server module');
 input();
 const report={version:config.version,build:config.build,developmentCandidate:true,publishedGameUnchanged:true,game:target,createdAt:new Date().toISOString(),sourceVersion:'2.0.0',sourceRuntimeSHA256:before.meta.runtimeSHA256,capability:cap,runtime:rtName,bootstrap:bootName,coreSHA256:sha(core),configSHA256:sha(configBytes),runtimeSHA256:sha(rtBytes),mapSHA256:sha(Buffer.from(JSON.stringify(config.map))),solidsSHA256:sha(Buffer.from(JSON.stringify(config.solids))),assets:Object.keys(manifest).length,newNativeAssets:added.size,newNativeBytes:[...added.values()].reduce((s,x)=>s+x.bytes,0),nativeFxAudio:fx,releaseLayers:releaseLayers.map(x=>x.name),hardlinked:linked,copied,existing,heroes:Object.keys(config.heroes).length,rootFiles:Object.fromEntries(rootFiles.map(n=>{const b=fs.readFileSync(path.join(target,n));return[n,{bytes:b.length,sha256:sha(b)}];}))};
 fs.mkdirSync(path.join(root,'reports/kaltsit201'),{recursive:true});fs.writeFileSync(path.join(root,'reports/kaltsit201/build.json'),JSON.stringify(report,null,2)+'\n');return report;
}
if(require.main===module)console.log(JSON.stringify(build({requireFx:process.argv.includes('--require-fx'),requireRelease:process.argv.includes('--require-release')})));
module.exports={build};
