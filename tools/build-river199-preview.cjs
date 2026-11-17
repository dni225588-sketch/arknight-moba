'use strict';
// Fresh local preview only. Shared immutable asset bytes are hardlinked; no
// original HTML, manifest, runtime or server source is modified.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const patch=require('../art-source/network199/river-sample.cjs');
const src='D:/CodexBuild/ark-moba-grass199-native-20261109/game',dst='D:/CodexBuild/ark-moba-river199-preview-v4/game';
assert(!fs.existsSync(dst),'Fresh preview required');fs.mkdirSync(dst,{recursive:true});
function linkTree(from,to){fs.mkdirSync(to,{recursive:true});for(const e of fs.readdirSync(from,{withFileTypes:true})){assert(!e.isSymbolicLink(),'No symlinks allowed');const a=path.join(from,e.name),b=path.join(to,e.name);if(e.isDirectory())linkTree(a,b);else if(e.isFile())fs.linkSync(a,b);else throw Error('Unsupported input '+a);}}
for(const e of fs.readdirSync(src,{withFileTypes:true})){
 if(e.name.startsWith('.network199')||['moba_single.html','assets-manifest.json'].includes(e.name))continue;
 assert(!e.isSymbolicLink());const a=path.join(src,e.name),b=path.join(dst,e.name);if(e.isDirectory())linkTree(a,b);else if(e.isFile())fs.linkSync(a,b);
}
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),html=fs.readFileSync(path.join(src,'moba_single.html'),'utf8'),manifest=JSON.parse(fs.readFileSync(path.join(src,'assets-manifest.json')));
const runtime=html.match(/data-runtime-05="assets\/([^"]+)"/)[1],loader=html.match(/src="assets\/(bootstrap199-[a-f0-9]+\.js)"/)[1];
const original=fs.readFileSync(path.join(src,'assets',runtime),'utf8'),oldLoader=fs.readFileSync(path.join(src,'assets',loader),'utf8');
assert(runtime.includes(sha(original).slice(0,20))&&loader.includes(sha(oldLoader).slice(0,20)));
const updated=patch.patchRuntime(original),newRuntime='runtime-05-'+sha(updated).slice(0,20)+'.js',newLoaderText=oldLoader.replaceAll(runtime,newRuntime),newLoader='bootstrap199-'+sha(newLoaderText).slice(0,20)+'.js';
assert(updated!==original&&newLoaderText!==oldLoader&&patch.patchRuntime(updated)===updated);
fs.writeFileSync(path.join(dst,'assets',newRuntime),updated,{flag:'wx'});fs.writeFileSync(path.join(dst,'assets',newLoader),newLoaderText,{flag:'wx'});
manifest[newRuntime]={...manifest[runtime],bytes:Buffer.byteLength(updated)};manifest[newLoader]={...manifest[loader],bytes:Buffer.byteLength(newLoaderText)};
fs.writeFileSync(path.join(dst,'assets-manifest.json'),JSON.stringify(manifest)+'\n',{flag:'wx'});fs.writeFileSync(path.join(dst,'moba_single.html'),html.replaceAll(runtime,newRuntime).replaceAll(loader,newLoader),{flag:'wx'});
console.log(JSON.stringify({game:dst,runtime:newRuntime,source:runtime,loader:newLoader}));
