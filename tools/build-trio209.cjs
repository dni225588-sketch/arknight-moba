'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const W = require('./workflow.cjs'), S = require('./trio209-state.cjs'), {browserCoreRange} = require('./add-theresis.cjs');
const sourceDir = 'art-source/trio209', {root,from,version,build,id,heroes} = S;
process.chdir(root);
const toJSON=x=>JSON.stringify(x,null,2)+'\n';
const info=b=>({bytes:Buffer.byteLength(b),sha256:W.sha(b)});
function swap(text,from,to){assert(text.includes(from),'Missing anchor '+from);return text.replaceAll(from,to);}
function immutable(file,bytes){if(fs.existsSync(file))assert(fs.readFileSync(file).equals(Buffer.from(bytes)),file);else fs.writeFileSync(file,bytes,{flag:'wx'});}
function buildGame(freeze){
  const ctx=W.context(root,from), base=ctx.meta, files={...ctx.inventory.files};
  W.verifyGame(path.resolve(base.game),ctx,{full:true});
  for(const [f,h] of Object.entries(base.sourceBuildInputs))assert.equal(W.fileHash(f),h,f);
  const read=f=>fs.readFileSync(path.join(base.game,f),'utf8');
  const net=require('../'+sourceDir+'/transport.cjs');
  const battle=require('../'+sourceDir+'/battle.cjs'), client=require('../'+sourceDir+'/client.cjs'), presentation=require('../'+sourceDir+'/presentation.cjs');
  const config=JSON.parse(read('lan-config.json'));
  const patched=battle.patchConfig(config)||config;
  Object.assign(patched,{version,build});
  for(const key of heroes)assert(patched.heroes[key],key);
  const configText=toJSON(patched), configSHA256=W.sha(configText);
  const oldCore=read('lan-core.cjs'), core=battle.patchCore(net.lanes(oldCore)), coreSHA256=W.sha(core);
  assert.notEqual(core,oldCore);new vm.Script(core);
  const capability='trio209-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
  const oldRuntime=read('assets/'+base.runtime), offsets=browserCoreRange(oldRuntime);
  const part=oldRuntime.slice(offsets.bodyStart,offsets.bodyEnd);
  const embedded=battle.patchCore(part.replaceAll('\r\n','\n'));
  let runtime=oldRuntime.slice(0,offsets.bodyStart)+embedded+'\n'+oldRuntime.slice(offsets.bodyEnd);
  runtime=net.patchClient(runtime);
  runtime=client.patchRuntime(runtime,patched);
  runtime=presentation.patchRuntime(runtime,patched);
  for(const [a,b] of [[base.build,build],[base.version,version],[base.capability,capability]])runtime=swap(runtime,a,b);
  new vm.Script(runtime);
  const runtimeSHA256=W.sha(runtime), runtimeName='trio209-'+runtimeSHA256.slice(0,16)+'.js', bootstrap='trio209-bootstrap.js';
  const html=swap(swap(swap(swap(read('moba_single.html'),base.runtime,runtimeName),base.bootstrap,bootstrap),base.version,version),'content="NAME-208"','content="'+id+'"');
  const writes=new Map(Object.entries({'lan-config.json':configText,'lan-core.cjs':core,'lan-server.cjs':net.patchServer(swap(swap(read('lan-server.cjs'),base.capability,capability),base.build,build)),'moba_single.html':html}));
  const manifest=JSON.parse(read('assets-manifest.json')); const assetSourceMap={...base.assetSourceMap};
  for(const f of [base.runtime,base.bootstrap]){delete manifest[f];delete files['assets/'+f];}
  function asset(name,bytes,mime){if(manifest[name]){assert.equal(files['assets/'+name].sha256,W.sha(bytes),name);return;}writes.set('assets/'+name,bytes);manifest[name]={mime,...info(bytes)};}
  asset(runtimeName,runtime,'text/javascript');asset(bootstrap,swap(read('assets/'+base.bootstrap),base.runtime,runtimeName),'text/javascript');
  const mimes={'.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.aac':'audio/aac','.m4a':'audio/mp4','.json':'application/json','.skel':'application/octet-stream','.atlas':'text/plain','.txt':'text/plain','.gif':'image/gif'};
  const sourceBuildInputs={...base.sourceBuildInputs}; const layerRows=[];
  for(const f of fs.readdirSync(sourceDir,{recursive:true,withFileTypes:true}).filter(e=>e.isFile())){
    const filename=path.relative(root,path.join(f.parentPath||f.path,f.name)).replaceAll('\\','/');if(f.name.startsWith('test-'))continue;sourceBuildInputs[filename]=W.fileHash(filename);
    if(filename.startsWith(sourceDir+'/assets/')){assert(/^[A-Za-z0-9][\w.-]*$/.test(f.name));const mime=mimes[path.extname(f.name)];assert(mime,f.name);asset(f.name,fs.readFileSync(filename),mime);assetSourceMap[filename]='assets/'+f.name;}
    else if(filename.endsWith('.cjs'))layerRows.push({name:filename,sha256:sourceBuildInputs[filename]});
  }
  for(const tool of ['tools/build-trio209.cjs','tools/trio209-state.cjs'])sourceBuildInputs[tool]=W.fileHash(tool);
  writes.set('assets-manifest.json',JSON.stringify(manifest)+'\n');
  for(const [n,b] of writes)files[n]=info(b);
  const inv=toJSON({...ctx.inventory,version,previewId:id,runtimeSHA256,files});
  const game=freeze?S.game:'.local/trio209/dev-'+W.sha(inv).slice(0,12);
  fs.mkdirSync(path.join(game,'assets'),{recursive:true});
  for(const n of Object.keys(files)){
    const file=path.join(game,n);
    if(writes.has(n))immutable(file,writes.get(n));
    else if(!fs.existsSync(file))fs.linkSync(path.join(base.game,n),file);
  }
  const source=freeze?S.source:path.dirname(game)+'/dev-source.json',inventory=freeze?S.inventory:path.dirname(game)+'/dev-files.json';
  const meta={...base,version,build,previewId:id,createdAt:freeze && fs.existsSync(source)?S.read(source).createdAt:new Date().toISOString(),game,bootstrap,runtime:runtimeName,runtimeSHA256,coreSHA256,configSHA256,capability,
    assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((n,x)=>n+x.bytes,0),roots:Object.fromEntries(Object.keys(base.roots).map(n=>[n,files[n]])),fileInventorySHA256:W.sha(inv),sourceBuildInputs,layers:[...base.layers,...layerRows.sort((a,b)=>a.name.localeCompare(b.name))],assetSourceMap,
    baseSource:from.source,baseSourceSHA256:from.sourceSHA256,baseInventory:from.inventory,baseInventorySHA256:from.inventorySHA256,inherited:{...from,fingerprint:ctx.fp},identityAndCurrentLayersExactlyReversible:false,embeddedCoreSHA256:W.sha(runtime.slice(browserCoreRange(runtime).bodyStart,browserCoreRange(runtime).bodyEnd)),newOperators:heroes};
  if(freeze){immutable(inventory,inv);immutable(source,toJSON(meta));}else{fs.writeFileSync(inventory,inv);fs.writeFileSync(source,toJSON(meta));}
  const entry={version,source,sourceSHA256:W.fileHash(source),inventory,inventorySHA256:W.fileHash(inventory)};
  W.verifyGame(path.resolve(game),W.context(root,entry),{full:true});if(freeze)S.register();
  console.log(JSON.stringify({game,source,runtimeSHA256,capability,assets:meta.assets,heroes}));
}
if(require.main===module)buildGame(process.argv.includes('--freeze'));
