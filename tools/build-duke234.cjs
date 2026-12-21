'use strict';
// Build only into a fresh, local preview, never mutate a hard-linked parent.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const {hero,patchCore}=require('./duke234-core.cjs'),trial=require('./duke234-trial.cjs');
const unlock=require('./duke234-unlock.cjs'),prof=require('./duke234-professions.cjs'),trans=require('./duke234-transition.cjs');
const root=path.resolve(__dirname,'..'),loc=f=>path.join(root,f),read=f=>fs.readFileSync(loc(f),'utf8'),json=f=>JSON.parse(read(f));
const hash=f=>W.fileHash(loc(f)),format=o=>JSON.stringify(o,null,2)+'\n';
function write(file,data){
 fs.mkdirSync(path.dirname(loc(file)),{recursive:true});
 fs.writeFileSync(loc(file),data,{flag:'wx'});
}
function engine(code){
 const changed=unlock.patchUnlockCore(trial.patchTrialCore(patchCore(code)));
 assert.equal(patchCore(trial.stripTrialCore(unlock.stripUnlockCore(changed)),true),code);
 return changed;
}
function build(tag){
 assert(/^b[1-9]\d*$/.test(tag));
 const version='2.1.1',buildID='ark-moba-duke234-211-preview';
 const task=json('art-source/duke234/task.json'),parent={version:'2.1.0',source:task.sourceBaseline,sourceSHA256:task.sourceSHA256,
 inventory:'docs/releases/THER-233-m2-files.json',inventorySHA256:'f2352ed800c63967363783647fd9d28f454fdd50b5b952b4a28ae91ece0aa2a8'};
 const ctx=W.context(root,parent),base=ctx.meta;
 W.verifyGame(loc(base.game),ctx,{full:true});
 const game='.local/duke234/'+tag+'/game',prefix='docs/releases/BOSS-234-'+tag,source=prefix+'-source.json',inventory=prefix+'-files.json';
 assert(!fs.existsSync(loc(game))&&!fs.existsSync(loc(source)),'Choose a new tag');
 const inputs=['tools/build-duke234.cjs','tools/import-duke234.py','tools/ark_spine_export.py','art-source/duke234/court-sound.js',
 ...fs.readdirSync(loc('art-source/duke234/source')).sort().map(n=>'art-source/duke234/source/'+n),...['core','trial','pool','chests','hud','visual','unlock','professions','transition'].map(k=>'tools/duke234-'+k+'.cjs'),
 ...fs.readdirSync(loc('art-source/duke234')).filter(n=>/^(battle|hero|task|hud-|visual-(client|pool)|trial-(client|core))/.test(n)&&/\.(cjs|js|json|svg)$/.test(n)).sort().map(n=>'art-source/duke234/'+n),
 ...['patch.cjs','court.js','paving.js','reliquaries.js','scene.js'].map(n=>'art-source/map231/'+n)];
 const sourceBuildInputs=Object.fromEntries(inputs.map(n=>[n,hash(n)]));
 const src=n=>read(base.game+'/'+n),config=JSON.parse(src('lan-config.json'));
 config.version=version;config.build=buildID;assert(!config.heroes.duke234);config.heroes.duke234=hero;
 const core=engine(src('lan-core.cjs')),raw=src('assets/'+base.runtime),pos=browserCoreRange(raw);
 const offline=engine(raw.slice(pos.bodyStart,pos.bodyEnd));
 let runtime=raw.slice(0,pos.bodyStart)+offline+raw.slice(pos.bodyEnd);
 runtime=trial.patchTrialClient(runtime);
 const args={game:loc(game),core,config};
 runtime=require('./duke234-hud.cjs').patchHud({...args,runtime}).runtime;
 runtime=require('./duke234-visual.cjs').patchVisual({...args,runtime}).runtime;
 runtime=trans.patchTransition(prof.patchProfessions(unlock.patchUnlock(runtime)));
 const configText=JSON.stringify(config)+'\n',configSHA256=W.sha(configText),coreSHA256=W.sha(core);
 const capability='duke234-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
 const server=unlock.patchUnlockServer(src('lan-server.cjs')).replaceAll(base.capability,capability).replaceAll(base.build,buildID);
 runtime=runtime.replaceAll(base.capability,capability).replaceAll(base.build,buildID).replaceAll("c.version='2.1.0'","c.version='2.1.1'");
 const check=browserCoreRange(runtime);
 assert.equal(runtime.slice(check.bodyStart,check.bodyEnd),offline,'client patch touched embedded combat');
 for(const [file,code]of Object.entries({core,server,runtime}))new vm.Script(code,{filename:file});
 const runtimeSHA256=W.sha(runtime),name='duke234-'+tag+'-'+runtimeSHA256.slice(0,16)+'.js',boot='duke234-bootstrap-'+tag+'.js';
 const rewire=f=>src(f).replaceAll(base.runtime,name).replaceAll(base.bootstrap,boot);
 const files={...ctx.inventory.files},manifest=JSON.parse(src('assets-manifest.json'));
 for(const old of [base.runtime,base.bootstrap]){delete files['assets/'+old];delete manifest[old];}
 function entry(file,data,mime){
   const bytes=Buffer.byteLength(data),sha256=W.sha(data);
   files[file]={bytes,sha256};if(mime)manifest[file.slice(7)]={mime,bytes,sha256};
 }
 for(const n of fs.readdirSync(loc(game+'/assets'))){
   const mime={svg:'image/svg+xml',png:'image/png',atlas:'text/plain',skel:'application/octet-stream',wav:'audio/wav'}[n.split('.').pop()];
   const f='assets/'+n,data=fs.readFileSync(loc(game+'/'+f));
   assert(mime&&n.split('.')[0]===W.sha(data),'Invalid preview asset '+n);
   if(files[f])assert.equal(files[f].sha256,W.sha(data));
   entry(f,data,mime);
 }
 function add(f,data,mime){entry(f,data,mime);write(game+'/'+f,data);}
 add('assets/'+name,runtime,'text/javascript');add('assets/'+boot,rewire('assets/'+base.bootstrap),'text/javascript');
 add('lan-core.cjs',core);add('lan-config.json',configText);add('lan-server.cjs',server);
 add('moba_single.html',prof.patchProfessionHTML(rewire('moba_single.html')).replace('#selectCards [data-theresis-lock]{','#selectCards :is([data-theresis-lock],[data-duke-lock]){').replaceAll('2.1.0','2.1.1').replace('integrated cloud client','preview').replace('RELEASE-2100','PREVIEW-211').replace("title.textContent = '天律长廊';","title.textContent = profile==='sanguine231'?'猩红长廊':'天律长廊';").replace(/<title>[^<]*<\/title>/,'<title>灰烬交汇 2.1.1 · 血魔大君的试炼 · 预览 · 未正式发布</title>'));
 add('assets-manifest.json',JSON.stringify(manifest)+'\n');
 for(const f of Object.keys(files)){
   const dest=loc(game+'/'+f);if(fs.existsSync(dest))continue;
   const old=loc(base.game+'/'+f);if(f.startsWith('assets/'))fs.linkSync(old,dest);else fs.copyFileSync(old,dest,fs.constants.COPYFILE_EXCL);
 }
 for(const n of inputs)assert.equal(hash(n),sourceBuildInputs[n],'Source changed '+n);
 write(inventory,format({...ctx.inventory,version,build:buildID,runtimeSHA256,files}));
 const meta={...base,version,build:buildID,game,createdAt:new Date().toISOString(),coreSHA256,configSHA256,capability,embeddedCoreSHA256:W.sha(offline),
   runtime:name,bootstrap:boot,runtimeSHA256,preview:true,formalRelease:false,releaseId:null,previewId:task.id,
   roots:Object.fromEntries(Object.keys(base.roots).map(f=>[f,files[f]])),assets:Object.keys(manifest).length,
   assetBytes:Object.values(manifest).reduce((n,item)=>n+item.bytes,0),fileInventorySHA256:hash(inventory),inherited:parent,
   sourceBuildInputs,baseSource:parent.source,baseSourceSHA256:parent.sourceSHA256,baseInventory:parent.inventory,
   baseInventorySHA256:parent.inventorySHA256,trialArt:'sanguine231'};
 write(source,format(meta));
 const info={version,baseVersion:base.version,source,sourceSHA256:hash(source),inventory,inventorySHA256:hash(inventory),game,preview:true,formalRelease:false,tag,
  mapArtId:meta.mapArt.id,fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(meta.roots),'assets/'+name,'assets/'+boot].map(f=>[f,files[f].sha256]))};
 W.verifyGame(loc(game),W.context(root,info),{full:true});
 write('.local/duke234/'+tag+'.json',format(info));console.log('Verified',game,runtimeSHA256);
}
module.exports={engine};
if(require.main===module)build(process.argv[2]);
