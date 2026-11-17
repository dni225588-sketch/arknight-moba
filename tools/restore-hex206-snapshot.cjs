'use strict';
// Restore the exact reviewed local preview from tracked files. This is not a
// build, a new freeze, release approval, or a substitute for missing evidence.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'..');
const SOURCE='docs/releases/HEX-007-b1-source.json',SOURCE_SHA256='94f6d7a4e0348ba510af4ae5c30e52ec3e74725ae3b9e4acc6bf45fb2b30b26f';
const INVENTORY='docs/releases/HEX-007-b1-files.json',INVENTORY_SHA256='79c598938f54e3bde2c62940d4e5c5883ff59f6fc02316ac66dc04322b66f62e';
const SNAPSHOT='frozen/hex206-preview/game',DESTINATION='.local/hex207/game-b1';
const RUNTIME_SHA256='319400bf102533ec49029d67fca719e0b0435dabdabd9a2c83fbc9007936c3d5';
function hash(file){const h=crypto.createHash('sha256'),buffer=Buffer.alloc(1024*1024),fd=fs.openSync(file,'r');try{let n;while((n=fs.readSync(fd,buffer,0,buffer.length,null)))h.update(buffer.subarray(0,n));}finally{fs.closeSync(fd);}return h.digest('hex');}
function inside(child,parent){const relative=path.relative(parent,child);return relative!==''&&!path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith('..'+path.sep);}
function safePlannedTarget(target){let existing=target;while(!fs.existsSync(existing)){const parent=path.dirname(existing);assert.notEqual(parent,existing,'No existing parent for target');existing=parent;}const planned=path.resolve(fs.realpathSync.native(existing),path.relative(existing,target));assert(inside(planned,fs.realpathSync.native(ROOT)),'Restore target escapes this repository');}
function names(directory,prefix=''){assert(!fs.lstatSync(directory).isSymbolicLink(),'Snapshot directory cannot be a link');return fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{const full=path.join(directory,entry.name),stat=fs.lstatSync(full);assert(!stat.isSymbolicLink(),'Snapshot entry cannot be a link: '+prefix+entry.name);if(stat.isDirectory())return names(full,prefix+entry.name+'/');assert(stat.isFile(),'Unexpected snapshot entry: '+prefix+entry.name);return[prefix+entry.name];}).sort();}
function pinnedMetadata(){
 assert.equal(Number(process.versions.node.split('.')[0]),22,'Use Node.js 22');
 assert.equal(hash(path.join(ROOT,SOURCE)),SOURCE_SHA256,'Frozen source receipt changed');assert.equal(hash(path.join(ROOT,INVENTORY)),INVENTORY_SHA256,'Frozen file inventory changed');
 const meta=JSON.parse(fs.readFileSync(path.join(ROOT,SOURCE),'utf8')),inventory=JSON.parse(fs.readFileSync(path.join(ROOT,INVENTORY),'utf8'));
 assert.equal(meta.version,'2.0.6');assert.equal(meta.game,DESTINATION);assert.equal(meta.preview,true);assert.equal(meta.formalRelease,false);assert.equal(meta.mutableDevelopment,false);assert.equal(meta.runtimeSHA256,RUNTIME_SHA256);assert.equal(inventory.version,'2.0.6');assert.equal(inventory.runtimeSHA256,RUNTIME_SHA256);assert.equal(meta.fileInventorySHA256,INVENTORY_SHA256);
 assert.equal(Object.keys(inventory.files).length,3692,'Unexpected frozen file count');
 for(const[name,row]of Object.entries(inventory.files)){assert(name&&!path.isAbsolute(name)&&!name.includes('\\')&&!name.includes(':')&&!name.split('/').some(part=>!part||part==='.'||part==='..'),'Unsafe frozen path: '+name);assert(Number.isSafeInteger(row.bytes)&&row.bytes>=0,'Invalid byte count: '+name);assert(/^[a-f0-9]{64}$/.test(row.sha256),'Invalid SHA256: '+name);}
 assert.equal(inventory.files['assets/'+meta.runtime].sha256,meta.runtimeSHA256);for(const[name,row]of Object.entries(meta.roots))assert.deepEqual(inventory.files[name],row,'Frozen root differs: '+name);
 return{meta,inventory};
}
function verifyDirectory(directory,inventory){
 assert(fs.lstatSync(directory).isDirectory(),'Expected complete game directory: '+directory);assert.deepEqual(names(directory),Object.keys(inventory.files).sort(),'Frozen snapshot file set differs');
 for(const[name,row]of Object.entries(inventory.files)){const file=path.join(directory,name);assert.equal(fs.statSync(file).size,row.bytes,'Frozen byte count differs: '+name);assert.equal(hash(file),row.sha256,'Frozen SHA256 differs: '+name);}
}
function restore({verifyOnly=false}={}){
 const{meta,inventory}=pinnedMetadata(),source=path.join(ROOT,SNAPSHOT),target=path.join(ROOT,DESTINATION);safePlannedTarget(source);verifyDirectory(source,inventory);
 const report={schema:1,id:'HEX-206-tracked-snapshot',passed:true,version:meta.version,preview:true,formalRelease:false,releaseApproval:false,snapshot:SNAPSHOT,source:SOURCE,sourceSHA256:SOURCE_SHA256,inventory:INVENTORY,inventorySHA256:INVENTORY_SHA256,runtimeSHA256:RUNTIME_SHA256,files:Object.keys(inventory.files).length,scope:'Exact frozen file bytes only; no visual, audio, device, performance or release acceptance is created.'};
 if(verifyOnly)return{...report,mode:'verify-only',outputCreated:false,restored:false};
 safePlannedTarget(target);
 if(fs.existsSync(target)){verifyDirectory(target,inventory);return{...report,mode:'verified-existing',game:DESTINATION,outputCreated:false,restored:false};}
 fs.mkdirSync(path.dirname(target),{recursive:true});fs.mkdirSync(target);
 for(const name of Object.keys(inventory.files).sort()){
  const from=path.join(source,name),to=path.join(target,name);fs.mkdirSync(path.dirname(to),{recursive:true});
  if(name.startsWith('assets/')&&!['assets/'+meta.runtime,'assets/'+meta.bootstrap].includes(name)){
   try{fs.linkSync(from,to);continue;}catch(error){if(!['EXDEV','EPERM','EACCES','ENOSYS','ENOTSUP'].includes(error.code))throw error;}
  }
  fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);
 }
 verifyDirectory(target,inventory);return{...report,mode:'restored',game:DESTINATION,outputCreated:true,restored:true};
}
if(require.main===module){try{const args=process.argv.slice(2);assert(args.length===0||args.length===1&&args[0]==='--verify-only','Use only optional --verify-only');console.log(JSON.stringify(restore({verifyOnly:args[0]==='--verify-only'})));}catch(error){console.error(error.stack);process.exitCode=1;}}
module.exports={restore,pinnedMetadata,verifyDirectory,SNAPSHOT,DESTINATION,SOURCE};
