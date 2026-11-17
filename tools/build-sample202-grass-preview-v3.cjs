'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const patch=require('../art-source/sample202/grass-blend-soft.cjs');
const src='D:/CodexBuild/ark-moba-grass199-native-20261109/game',dst='D:/CodexBuild/ark-moba-grass-soil-sample202-v3/game';
assert(!fs.existsSync(dst),'Fresh preview required');fs.mkdirSync(dst,{recursive:true});
for(const ent of fs.readdirSync(src,{withFileTypes:true})){if(ent.name.startsWith('.network199'))continue;assert(!ent.isSymbolicLink());fs.cpSync(path.join(src,ent.name),path.join(dst,ent.name),{recursive:true,errorOnExist:true,force:false});}
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),htmlPath=path.join(dst,'moba_single.html'),manifestPath=path.join(dst,'assets-manifest.json');
const html=fs.readFileSync(htmlPath,'utf8'),manifest=JSON.parse(fs.readFileSync(manifestPath)),runtime=html.match(/data-runtime-05="assets\/([^"]+)"/)[1],loader=html.match(/src="assets\/(bootstrap199-[a-f0-9]+\.js)"/)[1];
const before=fs.readFileSync(path.join(dst,'assets',runtime),'utf8'),oldLoader=fs.readFileSync(path.join(dst,'assets',loader),'utf8');
assert(runtime.includes(sha(before).slice(0,20))&&loader.includes(sha(oldLoader).slice(0,20)));
const after=patch.patchRuntime(before),next='runtime-05-'+sha(after).slice(0,20)+'.js',newLoader=oldLoader.replaceAll(runtime,next),loaderName='bootstrap199-'+sha(newLoader).slice(0,20)+'.js';
const masked=s=>{const a=s.indexOf(patch.BEGIN),b=s.indexOf(patch.END,a);return s.slice(0,a)+'<GRASS>'+s.slice(b+patch.END.length)};
assert.equal(masked(before),masked(after));assert.equal(patch.patchRuntime(after),after);assert.notEqual(oldLoader,newLoader);
fs.writeFileSync(path.join(dst,'assets',next),after,{flag:'wx'});fs.writeFileSync(path.join(dst,'assets',loaderName),newLoader,{flag:'wx'});
manifest[next]={...manifest[runtime],bytes:Buffer.byteLength(after)};manifest[loaderName]={...manifest[loader],bytes:Buffer.byteLength(newLoader)};
fs.writeFileSync(manifestPath,JSON.stringify(manifest)+'\n');fs.writeFileSync(htmlPath,html.replaceAll(runtime,next).replaceAll(loader,loaderName));
console.log(JSON.stringify({game:dst,runtime:next,loader:loaderName,source:runtime,server:sha(fs.readFileSync(path.join(dst,'lan-server.cjs'))),config:sha(fs.readFileSync(path.join(dst,'lan-config.json')))}));
