'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const W=require('./workflow.cjs'), S=require('./skadi210-state.cjs'), {browserCoreRange}=require('./add-theresis.cjs');
const {root,from,version,build,id}=S, dir='art-source/skadi210';
process.chdir(root);
const json=x=>JSON.stringify(x,null,2)+'\n', info=x=>({bytes:Buffer.byteLength(x),sha256:W.sha(x)});
function replace(text,a,b){assert(text.includes(a),'Missing '+a);return text.replaceAll(a,b);}
function roster(text){return replace(replace(text,"'nearl2','viviana','lee'],jungle:","'nearl2','viviana','lee','skadi'],jungle:"),"'chen','viviana','ray'],mid:","'chen','viviana','ray','skadi'],mid:");}
function put(f,b){if(fs.existsSync(f))assert(fs.readFileSync(f).equals(Buffer.from(b)),'Frozen source differs: '+f);else fs.writeFileSync(f,b,{flag:'wx'});}
function buildGame(freeze){
 const parent=W.context(root,from), base=parent.meta, files={...parent.inventory.files}, inputs={...base.sourceBuildInputs};
 W.verifyGame(path.resolve(base.game),parent,{full:true});for(const [f,h] of Object.entries(inputs))assert.equal(W.fileHash(f),h,f);
 const read=f=>fs.readFileSync(path.join(base.game,f),'utf8');
 const battle=require('../'+dir+'/battle.cjs'),client=require('../'+dir+'/client.cjs'),presentation=require('../'+dir+'/presentation.cjs');
 const config=JSON.parse(read('lan-config.json')), cfg=battle.patchConfig(config)||config;Object.assign(cfg,{version,build});
 assert.equal(cfg.heroes.skadi.name,'斯卡蒂');assert.equal(cfg.heroes.skadi.skills.length,3);
 const configText=json(cfg), serverCore=battle.patchCore(roster(read('lan-core.cjs'))),coreSHA256=W.sha(serverCore),configSHA256=W.sha(configText);
 new vm.Script(serverCore);const capability='skadi210-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
 let rt=roster(read('assets/'+base.runtime));const off=browserCoreRange(rt);
 rt=rt.slice(0,off.bodyStart)+battle.patchCore(rt.slice(off.bodyStart,off.bodyEnd))+'\n'+rt.slice(off.bodyEnd);
 rt=presentation.patchRuntime(client.patchRuntime(rt,cfg),cfg);
 for(const [a,b] of [[base.build,build],[base.version,version],[base.capability,capability]])rt=replace(rt,a,b);
 new vm.Script(rt);const runtimeSHA256=W.sha(rt),runtime='skadi210-'+runtimeSHA256.slice(0,16)+'.js',bootstrap='skadi210-bootstrap.js';
 let html=read('moba_single.html');for(const [a,b] of [[base.runtime,runtime],[base.bootstrap,bootstrap],[base.version,version],['content="TRIO-209"','content="'+id+'"']])html=replace(html,a,b);
 const writes=new Map(Object.entries({'lan-config.json':configText,'lan-core.cjs':serverCore,'lan-server.cjs':replace(replace(roster(read('lan-server.cjs')),base.capability,capability),base.build,build),'moba_single.html':html}));
 const manifest=JSON.parse(read('assets-manifest.json')), assetSourceMap={...base.assetSourceMap};
 for(const n of [base.runtime,base.bootstrap]){delete manifest[n];delete files['assets/'+n];}
 function asset(n,b,mime){if(manifest[n]){assert.equal(files['assets/'+n].sha256,W.sha(b),n);return;}
   writes.set('assets/'+n,b);manifest[n]={mime,...info(b)};}
 asset(runtime,rt,'text/javascript');asset(bootstrap,replace(read('assets/'+base.bootstrap),base.runtime,runtime),'text/javascript');
 for(const f of fs.readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('test-'))){
   const name=path.relative(root,path.join(f.parentPath||f.path,f.name)).replaceAll('\\','/');if(name.includes('/__pycache__/'))continue;
   inputs[name]=W.fileHash(name);
   if(name.startsWith(dir+'/assets/')){assert(/^[\w.-]+$/.test(f.name));const mime={png:'image/png',webp:'image/webp',jpg:'image/jpeg',atlas:'text/plain',skel:'application/octet-stream',json:'application/json',wav:'audio/wav',ogg:'audio/ogg',mp3:'audio/mpeg'}[f.name.split('.').pop()];assert(mime,f.name);
     asset(f.name,fs.readFileSync(name),mime);assetSourceMap[name]='assets/'+f.name;}
 }
 const builder='tools/build-skadi210.cjs';for(const f of [builder,'tools/skadi210-state.cjs'])inputs[f]=W.fileHash(f);
 writes.set('assets-manifest.json',JSON.stringify(manifest)+'\n');for(const [n,b] of writes)files[n]=info(b);
 const inv=json({...parent.inventory,version,previewId:id,runtimeSHA256,files}),game=freeze?S.game:'.local/skadi210/dev-'+W.sha(inv).slice(0,12);
 const source=freeze?S.source:'.local/skadi210/dev-source.json',inventory=freeze?S.inventory:'.local/skadi210/dev-files.json';
 fs.mkdirSync(path.join(game,'assets'),{recursive:true});
 for(const n of Object.keys(files)){const dest=path.join(game,n);if(writes.has(n))put(dest,writes.get(n));else if(!fs.existsSync(dest))fs.linkSync(path.join(base.game,n),dest);}
 const offsets=browserCoreRange(rt);
 const meta={...base,version,build,previewId:id,createdAt:freeze&&fs.existsSync(source)?S.read(source).createdAt:new Date().toISOString(),game,bootstrap,runtime,runtimeSHA256,coreSHA256,configSHA256,capability,roots:Object.fromEntries(Object.keys(base.roots).map(f=>[f,files[f]])),fileInventorySHA256:W.sha(inv),sourceBuildInputs:inputs,layers:[...base.layers,{name:builder,sha256:inputs[builder]}],newOperators:['skadi'],assetSourceMap,assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((sum,x)=>sum+x.bytes,0),baseSource:from.source,baseSourceSHA256:from.sourceSHA256,baseInventory:from.inventory,baseInventorySHA256:from.inventorySHA256,inherited:{...from,fingerprint:parent.fp},embeddedCoreSHA256:W.sha(rt.slice(offsets.bodyStart,offsets.bodyEnd))};
 delete meta.priorCandidate;
 const save=freeze?put:fs.writeFileSync;save(inventory,inv);save(source,json(meta));
 const entry={version,source,sourceSHA256:W.fileHash(source),inventory,inventorySHA256:W.fileHash(inventory)};
 W.verifyGame(path.resolve(game),W.context(root,entry),{full:true});if(freeze)S.register();console.log(JSON.stringify({game,runtime,version,capability,assets:meta.assets}));
}
if(require.main===module)buildGame(process.argv.includes('--freeze'));
