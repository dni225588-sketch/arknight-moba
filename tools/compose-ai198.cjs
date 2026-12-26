'use strict';
// Compose the AI update from the frozen 1.9.7 product. Run after copying this
// file into the canonical repository's tools directory, or pass --root=... .
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const arg=k=>process.argv.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3);
const root=path.resolve(arg('root')||path.join(__dirname,'..'));
const source=path.resolve(arg('source')||'D:/CodexBuild/ark-moba-art197/game');
const target=path.resolve(arg('target')||'D:/CodexBuild/ark-moba-art198/game');
const out=path.resolve(arg('out')||path.join(root,'reports/ai-retreat198/composition.json'));
const OLD='ark-moba-release-197',NEW='ark-moba-release-198';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),hash=p=>sha(fs.readFileSync(p));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const text=p=>fs.readFileSync(p,'utf8');
function unique(s,n,label=n){const at=s.indexOf(n);assert(at>=0&&s.indexOf(n,at+n.length)<0,'Expected one '+label);return at;}
function bytesEqual(a,b,label){assert(Buffer.from(a).equals(Buffer.from(b)),label);}
function safeRelative(p){assert(p&&!path.isAbsolute(p)&&!p.split(/[\\/]/).some(v=>v==='..'),'Unsafe relative file '+p);}
function atomic(file,value){fs.mkdirSync(path.dirname(file),{recursive:true});const tmp=file+'.ai198-'+process.pid+'.tmp';assert(!fs.existsSync(tmp));fs.writeFileSync(tmp,value);try{fs.renameSync(tmp,file);}catch(e){try{fs.unlinkSync(tmp);}catch{}throw e;}}
function changedVersion(s){return s.replaceAll(OLD,NEW).replace("c.version='1.9.7';c.build='"+NEW+"'","c.version='1.9.8';c.build='"+NEW+"'");}
function originalVersion(s){return s.replaceAll(NEW,OLD).replace("c.version='1.9.8';c.build='"+OLD+"'","c.version='1.9.7';c.build='"+OLD+"'");}
function compose(){
 assert.notEqual(source.toLowerCase(),target.toLowerCase(),'Cannot modify the frozen base');
 const A=require(path.join(root,'tools/add-theresis.cjs'));
 const P=require(path.join(root,'art-source/ai-retreat198/patch.cjs'));
 const V=require(path.join(root,'art-source/ai-retreat198/vision.cjs'));
 const author=path.join(root,'art-source/ai-retreat198/patch.cjs'),authorBefore=hash(author);
 const visionAuthor=path.join(root,'art-source/ai-retreat198/vision.cjs'),visionAuthorBefore=hash(visionAuthor);
 for(const name of ['patchCore','stripCore','patchRuntime','stripRuntime'])assert.equal(typeof P[name],'function','Patch API '+name);
 const frozenPath=path.join(path.dirname(source),'verification/game-freeze197.json'),freeze=read(frozenPath);
 assert(freeze.passed&&freeze.build===OLD&&freeze.version==='1.9.7','Frozen 197 product required');
 const frozenHash=hash(frozenPath),sourceHashes={};let frozenBytes=0;
 // Verify every source byte before creating or updating the candidate.
 for(const [rel,meta] of Object.entries(freeze.files)){
  assert(rel.startsWith('game/'),'Unexpected freeze member '+rel);safeRelative(rel);
  const name=rel.slice(5),file=path.join(source,name),stat=fs.statSync(file);
  assert(stat.isFile()&&stat.size===meta.bytes,'Frozen size changed '+rel);
  const actual=hash(file);assert.equal(actual,meta.sha256,'Frozen hash changed '+rel);sourceHashes[name]=actual;frozenBytes+=stat.size;
 }
 const html=text(path.join(source,'moba_single.html')),manifest=read(path.join(source,'assets-manifest.json'));
 const serialTags=[...html.matchAll(/<script\b[^>]*>/gi)].map(m=>m[0]).filter(t=>/\bsrc=["']assets\/bootstrap197-[a-f\d]+\.js["']/i.test(t));
 assert.equal(serialTags.length,1,'One serial 197 loader');
 const runtime=serialTags[0].match(/\bdata-runtime-05=["']assets\/(runtime-05-[a-f\d]+\.js)["']/i)?.[1];
 const loader=serialTags[0].match(/\bsrc=["']assets\/(bootstrap197-[a-f\d]+\.js)["']/i)?.[1];
 assert(runtime&&loader&&manifest[runtime]&&manifest[loader]);assert.equal(loader,freeze.loader);
 const originalRuntime=text(path.join(source,'assets',runtime)),originalCore=text(path.join(source,'lan-core.cjs'));
 const sourceRange=A.browserCoreRange(originalRuntime),originalBrowserCore=originalRuntime.slice(sourceRange.bodyStart,sourceRange.bodyEnd);
 const preparedCore=P.patchCore(originalCore),aiPreparedRuntime=P.patchRuntime(originalRuntime),preparedRuntime=V.patchRuntime(aiPreparedRuntime);
 assert.notEqual(preparedCore,originalCore,'AI core update must change server');assert.notEqual(preparedRuntime,originalRuntime,'AI core update must change client');
 bytesEqual(P.stripCore(preparedCore),originalCore,'Exact inverse server AI patch');
 bytesEqual(P.stripRuntime(V.stripRuntime(preparedRuntime)),originalRuntime,'Exact inverse client AI and overview patches');
 bytesEqual(P.patchCore(preparedCore),preparedCore,'Server patch idempotency');
 bytesEqual(P.patchRuntime(aiPreparedRuntime),aiPreparedRuntime,'Client AI patch idempotency');
 bytesEqual(V.stripRuntime(preparedRuntime),aiPreparedRuntime,'Exact inverse player overview removal');
 bytesEqual(V.patchRuntime(preparedRuntime),preparedRuntime,'Player overview patch idempotency');
 const patchedRange=A.browserCoreRange(preparedRuntime),patchedBrowserCore=preparedRuntime.slice(patchedRange.bodyStart,patchedRange.bodyEnd);
 bytesEqual(patchedBrowserCore,P.patchCore(originalBrowserCore),'Both engines receive the same AI source transformation');
 const aiRange=A.browserCoreRange(aiPreparedRuntime);
 bytesEqual(aiPreparedRuntime.slice(0,aiRange.bodyStart),originalRuntime.slice(0,sourceRange.bodyStart),'AI client prefix preserved outside CORE23');
 bytesEqual(aiPreparedRuntime.slice(aiRange.bodyEnd),originalRuntime.slice(sourceRange.bodyEnd),'AI client suffix preserved outside CORE23');
 bytesEqual(V.stripRuntime(preparedRuntime),aiPreparedRuntime,'Only bounded overview edits outside AI core');
 const nextCore=changedVersion(preparedCore),nextRuntime=changedVersion(preparedRuntime);
 bytesEqual(originalVersion(nextCore),preparedCore,'Server version transform inverse');
 bytesEqual(originalVersion(nextRuntime),preparedRuntime,'Client version transform inverse');
 new vm.Script(nextCore,{filename:'lan-core198.cjs'});new vm.Script(nextRuntime,{filename:'runtime198.js'});
 const runtimeSHA256=sha(nextRuntime),newRuntime='runtime-05-'+runtimeSHA256.slice(0,20)+'.js';
 const originalLoader=text(path.join(source,'assets',loader));unique(originalLoader,runtime,'serial runtime dependency');
 const nextLoader=changedVersion(originalLoader.replaceAll(runtime,newRuntime));new vm.Script(nextLoader,{filename:'bootstrap198.js'});
 bytesEqual(originalVersion(nextLoader).replaceAll(newRuntime,runtime),originalLoader,'Loader only changes runtime and release identity');
 const loaderSHA256=sha(nextLoader),newLoader='bootstrap198-'+loaderSHA256.slice(0,20)+'.js';
 const groupsText=originalLoader.match(/const groups=(\[[\s\S]*?\]),pending=new Map/)[1];
 const nextGroups=nextLoader.match(/const groups=(\[[\s\S]*?\]),pending=new Map/)[1];bytesEqual(nextGroups.replaceAll(newRuntime,runtime),groupsText,'Only group runtime dependency changes');
 const groups=JSON.parse(groupsText),dataOnly=gs=>gs.map(({slot,objects})=>({slot,objects}));
 assert.deepEqual(dataOnly(JSON.parse(nextGroups)),dataOnly(groups),'All split data objects unchanged');
 assert.equal(groups.reduce((n,g)=>n+g.objects.length,0),46,'Preserve all external data objects');
 const config=read(path.join(source,'lan-config.json'));assert.equal(config.build,OLD);assert.equal(config.version,'1.9.7');
 const nextConfig={...config,version:'1.9.8',build:NEW};assert.deepEqual({...nextConfig,version:config.version,build:config.build},config,'Only config release identity changes');
 const originalServer=text(path.join(source,'lan-server.cjs')),nextServer=changedVersion(originalServer);new vm.Script(nextServer,{filename:'lan-server198.cjs'});
 bytesEqual(originalVersion(nextServer),originalServer,'Server host only changes release identity');
 const nextHtml=changedVersion(html.replaceAll(runtime,newRuntime).replaceAll(loader,newLoader));
 bytesEqual(originalVersion(nextHtml).replaceAll(newRuntime,runtime).replaceAll(newLoader,loader),html,'HTML only updates linked code and release identity');
 const nextManifest={...manifest};delete nextManifest[runtime];delete nextManifest[loader];
 nextManifest[newRuntime]={...manifest[runtime],bytes:Buffer.byteLength(nextRuntime)};
 nextManifest[newLoader]={...manifest[loader],bytes:Buffer.byteLength(nextLoader)};
 const changed=new Map([
  ['lan-core.cjs',nextCore],['lan-config.json',JSON.stringify(nextConfig)+'\n'],['lan-server.cjs',nextServer],
  ['moba_single.html',nextHtml],['assets-manifest.json',JSON.stringify(nextManifest)+'\n'],
  ['assets/'+newRuntime,nextRuntime],['assets/'+newLoader,nextLoader]
 ]);
 // Exact allowlist: all frozen members except superseded code are copied as is.
 let preservedFiles=0,preservedAssets=0,preservedBytes=0;
 for(const [name,expected] of Object.entries(sourceHashes)){
  if(changed.has(name)||name==='assets/'+runtime||name==='assets/'+loader)continue;safeRelative(name);
  const a=path.join(source,name),b=path.join(target,name);fs.mkdirSync(path.dirname(b),{recursive:true});
  if(fs.existsSync(b))assert.equal(hash(b),expected,'Existing immutable candidate member '+name);else fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL);
  assert.equal(hash(b),expected,'Preserved candidate member '+name);preservedFiles++;preservedBytes+=fs.statSync(b).size;if(name.startsWith('assets/'))preservedAssets++;
 }
 for(const [name,data]of changed)atomic(path.join(target,name),data);
 for(const [name,entry] of Object.entries(nextManifest)){
  assert.equal(path.basename(name),name,'Asset basename required');assert.equal(fs.statSync(path.join(target,'assets',name)).size,entry.bytes,'Manifest UTF-8 byte count '+name);
 }
 const finalRange=A.browserCoreRange(nextRuntime),finalBrowserCore=nextRuntime.slice(finalRange.bodyStart,finalRange.bodyEnd);
 const changedFiles=Object.fromEntries([...changed].map(([name,data])=>[name,{bytes:Buffer.byteLength(data),sha256:sha(data)}]));
 const externalData=Object.fromEntries(groups.flatMap(g=>g.objects.map(o=>[o.name,o])));
 assert.equal(hash(author),authorBefore,'AI source changed during composition');assert.equal(hash(frozenPath),frozenHash,'Freeze declaration changed');
 assert.equal(hash(visionAuthor),visionAuthorBefore,'Player overview source changed during composition');
 // All original immutable source members are revalidated after composition.
 for(const [name,expected]of Object.entries(sourceHashes))assert.equal(hash(path.join(source,name)),expected,'Source was mutated '+name);
 const proof={passed:true,createdAt:new Date().toISOString(),version:'1.9.8',build:NEW,source,target,
  frozenSource:{path:frozenPath,sha256:frozenHash,files:Object.keys(sourceHashes).length,bytes:frozenBytes,allFilesVerified:true},
  runtime:newRuntime,runtimeSHA256,loader:newLoader,loaderSHA256,
  coreSHA256:sha(nextCore),browserCoreSHA256:sha(finalBrowserCore),sourceCoreSHA256:sha(originalCore),sourceBrowserCoreSHA256:sha(originalBrowserCore),sourceRuntimeSHA256:sha(originalRuntime),
  htmlSHA256:sha(nextHtml),configSHA256:changedFiles['lan-config.json'].sha256,manifestSHA256:changedFiles['assets-manifest.json'].sha256,
  assets:Object.keys(nextManifest).length,preservedAssets,preservedFiles,preservedBytes,externalDataObjects:46,externalDataGroupsSHA256:sha(JSON.stringify(dataOnly(groups))),externalData,
  heroes:Object.keys(config.heroes).length,heroConfigUnchanged:true,itemConfigUnchanged:true,mapConfigUnchanged:true,sourceUnchanged:true,existingAssetsUnchanged:true,
  inverseExact:true,patchIdempotent:true,clientOutsideCoreOnlyOverviewRemoval:true,aiClientOutsideCoreUnchanged:true,sameAITransformationBothEngines:true,
  changedFiles,aiPatchSHA256:authorBefore,playerOverviewRemovalSHA256:visionAuthorBefore,toolSHA256:hash(__filename)};
 atomic(out,JSON.stringify(proof,null,2)+'\n');return proof;
}
if(require.main===module){const p=compose();console.log(JSON.stringify({passed:p.passed,build:p.build,target:p.target,runtime:p.runtime,runtimeSHA256:p.runtimeSHA256,coreSHA256:p.coreSHA256,preservedAssets:p.preservedAssets,externalDataObjects:p.externalDataObjects,out}));}
module.exports={compose};
