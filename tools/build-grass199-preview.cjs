'use strict';
// Writes only to a fresh isolated preview; never writes the input or a release.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const patch=require('../art-source/network199/grass-density.cjs');
const src='D:/CodexBuild/ark-moba-room-elision-20261106-clean/game',dst='D:/CodexBuild/ark-moba-grass199-preview/game';
assert(!fs.existsSync(dst),'Fresh preview required');
fs.mkdirSync(dst,{recursive:true});
for(const ent of fs.readdirSync(src,{withFileTypes:true})){
 if(ent.name.startsWith('.network199'))continue;
 assert(!ent.isSymbolicLink(),'Preview input cannot contain symlinks');
 fs.cpSync(path.join(src,ent.name),path.join(dst,ent.name),{recursive:true,errorOnExist:true,force:false});
}
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),htmlPath=path.join(dst,'moba_single.html'),manifestPath=path.join(dst,'assets-manifest.json');
const html=fs.readFileSync(htmlPath,'utf8'),manifest=JSON.parse(fs.readFileSync(manifestPath));
const runtime=html.match(/data-runtime-05="assets\/([^"]+)"/)[1],loader=html.match(/src="assets\/(bootstrap199-[a-f0-9]+\.js)"/)[1];
const original=fs.readFileSync(path.join(dst,'assets',runtime),'utf8'),oldLoader=fs.readFileSync(path.join(dst,'assets',loader),'utf8');
assert(runtime.includes(sha(original).slice(0,20))&&loader.includes(sha(oldLoader).slice(0,20)));
const updated=patch.patchRuntime(original),newRuntime='runtime-05-'+sha(updated).slice(0,20)+'.js',newLoaderText=oldLoader.replaceAll(runtime,newRuntime),newLoader='bootstrap199-'+sha(newLoaderText).slice(0,20)+'.js';
assert(newLoaderText!==oldLoader);assert.equal(patch.patchRuntime(updated),updated);
fs.writeFileSync(path.join(dst,'assets',newRuntime),updated,{flag:'wx'});fs.writeFileSync(path.join(dst,'assets',newLoader),newLoaderText,{flag:'wx'});
manifest[newRuntime]={...manifest[runtime],bytes:Buffer.byteLength(updated)};manifest[newLoader]={...manifest[loader],bytes:Buffer.byteLength(newLoaderText)};
fs.writeFileSync(manifestPath,JSON.stringify(manifest)+'\n');fs.writeFileSync(htmlPath,html.replaceAll(runtime,newRuntime).replaceAll(loader,newLoader));
console.log(JSON.stringify({game:dst,runtime:newRuntime,source:runtime,loader:newLoader}));
