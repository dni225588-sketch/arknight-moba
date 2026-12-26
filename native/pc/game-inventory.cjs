'use strict';
// Read-only game validation shared by the source build and its lightweight tests.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT_FILES=['moba_single.html','lan-server.cjs','lan-core.cjs','lan-config.json','assets-manifest.json','PRTS地图编辑器.html','editor-map.js','地图工作室说明.txt'];
const sha=buffer=>crypto.createHash('sha256').update(buffer).digest('hex');
function ordinary(file,directory=false){const stat=fs.lstatSync(file);assert(!stat.isSymbolicLink()&&(directory?stat.isDirectory():stat.isFile()),'Ordinary '+(directory?'directory':'file')+' required: '+file);return stat;}
function readJson(file){return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));}
function resolvePlannedPath(file){
 let cursor=path.resolve(file);const suffix=[];
 while(!fs.lstatSync(cursor,{throwIfNoEntry:false})){const parent=path.dirname(cursor);assert(parent!==cursor,'No existing path ancestor');suffix.unshift(path.basename(cursor));cursor=parent;}
 const resolved=fs.realpathSync.native(cursor);assert(fs.statSync(resolved).isDirectory(),'A directory path or fresh child directory is required');return path.join(resolved,...suffix);
}
function inspect(game){
 game=path.resolve(game);ordinary(game,true);ordinary(path.join(game,'assets'),true);
 const roots=ROOT_FILES.map(name=>{const file=path.join(game,name),stat=ordinary(file);return{name,bytes:stat.size,sha256:sha(fs.readFileSync(file))};});
 const config=readJson(path.join(game,'lan-config.json'));assert.equal(config.version,'2.0.3','This native source targets game 2.0.3');assert.equal(config.build,'ark-moba-release-203','This native source targets protocol build 203');
 const manifest=readJson(path.join(game,'assets-manifest.json'));assert(manifest&&typeof manifest==='object'&&!Array.isArray(manifest),'Manifest must be an object');
 const names=Object.keys(manifest).sort();assert(names.length,'Manifest must not be empty');
 const disk=fs.readdirSync(path.join(game,'assets'),{withFileTypes:true});
 assert(disk.every(entry=>entry.isFile()&&!entry.isSymbolicLink()),'No directories or links may appear in game/assets');
 assert.deepEqual(disk.map(entry=>entry.name).sort(),names,'Every asset must occur exactly once in the manifest; no unlisted asset is bundled');
 const assets=names.map(name=>{
  assert(/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)&&!name.includes('..'),'Unsafe manifest basename: '+name);
  assert(!/\.(exe|dll|msi|apk|aab|jks|keystore|pem|key|p12|pfx|zip|bundle)$/i.test(name),'Application packages and signing material do not belong in assets: '+name);
  const meta=manifest[name],file=path.join(game,'assets',name),stat=ordinary(file);assert(meta&&Number.isSafeInteger(meta.bytes)&&meta.bytes===stat.size,'UTF-8/resource byte count mismatch: '+name);
  return{name,bytes:stat.size,sha256:sha(fs.readFileSync(file))};
 });
 const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8');
 const runtime=html.match(/data-runtime-05\s*=\s*["']assets\/(runtime-05-[a-f0-9]+\.js)["']/)?.[1];
 const loader=html.match(/src=["']assets\/(bootstrap199-[a-f0-9]+\.js)["']/)?.[1];
 assert(runtime&&loader,'The current game entry must reference content-hashed runtime and loader');
 for(const name of[runtime,loader]){const item=assets.find(entry=>entry.name===name);assert(item,'Entry script is absent from manifest: '+name);assert(item.sha256.startsWith(name.match(/-([a-f0-9]+)\.js$/)[1]),'Content-hashed entry script changed without renaming: '+name);new vm.Script(fs.readFileSync(path.join(game,'assets',name),'utf8'),{filename:name});}
 return{version:config.version,nativeVersion:'2.0.3.0',build:config.build,runtime,loader,roots,assets,assetBytes:assets.reduce((sum,item)=>sum+item.bytes,0)};
}
function verifyExtracted(game,inventory){
 for(const item of[...inventory.roots,...inventory.assets.map(entry=>({...entry,name:'assets/'+entry.name}))]){const file=path.join(game,item.name),stat=ordinary(file);assert.equal(stat.size,item.bytes,item.name);assert.equal(sha(fs.readFileSync(file)),item.sha256,item.name);}
 const names=fs.readdirSync(path.join(game,'assets')).sort();assert.deepEqual(names,inventory.assets.map(item=>item.name).sort(),'Extracted asset set differs from source manifest');
 return true;
}
function cli(){
 const arg=name=>process.argv.find(value=>value.startsWith('--'+name+'='))?.slice(name.length+3),game=arg('game');
 if(arg('resolve-path')){console.log(JSON.stringify(resolvePlannedPath(arg('resolve-path'))));return;}
 assert(game,'--game=<directory> is required');
 if(arg('verify-extracted')){const inventory=readJson(arg('verify-extracted'));verifyExtracted(path.resolve(game),inventory);console.log(JSON.stringify({passed:true,extractedAssets:inventory.assets.length}));return;}
 const inventory=inspect(game);
 if(arg('verify'))assert.deepEqual(inventory,readJson(arg('verify')),'Game changed during native build');
 if(arg('out')){const out=path.resolve(arg('out'));assert(!fs.existsSync(out),'Fresh inventory output required');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(inventory,null,2)+'\n');}
 console.log(JSON.stringify({passed:true,version:inventory.version,build:inventory.build,assets:inventory.assets.length,assetBytes:inventory.assetBytes,runtime:inventory.runtime}));
}
if(require.main===module){try{cli();}catch(error){console.error(error.message);process.exitCode=1;}}
module.exports={ROOT_FILES,sha,inspect,verifyExtracted,resolvePlannedPath};
