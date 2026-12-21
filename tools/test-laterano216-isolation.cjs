'use strict';
// Exercise the foreground launcher up to the server boundary without opening
// a socket, starting a child, or writing user settings.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.resolve(root,f),'utf8'),json=f=>JSON.parse(read(f));
const old=json('.local/crown216/current.json'),info=json('.local/laterano216/current.json');
const src=json(info.source),source=json(old.source),oldContext=W.context(root,old);
assert.equal(old.tag,'c12');assert.equal(src.inherited.sourceSHA256,old.sourceSHA256);assert.equal(src.inherited.inventorySHA256,old.inventorySHA256);
const oldDir=W.verifyGame(path.join(root,old.game),oldContext,{full:true});
const current=W.context(root,info),newDir=W.verifyGame(path.join(root,info.game),current,{full:true});
assert.notEqual(oldDir,newDir);
for(const profile of [source,src])for(const [f,h] of Object.entries(profile.sourceBuildInputs))assert.equal(W.fileHash(path.join(root,f)),h,f);
for(const k of ['configSHA256','coreSHA256','mapSHA256','solidsSHA256','capability'])assert.equal(info.fingerprint[k],old.fingerprint[k]);
assert.notEqual(info.fingerprint.runtimeSHA256,old.fingerprint.runtimeSHA256);
const launch=(key,target,port)=>{
 const startScript='start-'+key+'.cjs',entry='play-'+key+'.cjs';
 const executed=[],writes=[],opens=[],delays=[],gets=[];
 const proc={argv:['node',entry,'current'],execPath:'node',env:{},chdir:dir=>executed.push(dir)};
 const scratch={...fs,mkdirSync:dir=>writes.push(dir)};
 let loaded=false;
 const localRequire=id=>{
   if(id==='node:fs')return scratch;
   if(id==='node:http')return {get:(url,_options,cb)=>{
     gets.push(url);
     return {on:(event,fn)=>{
       if(event==='error'&&!loaded)return fn();
       if(event==='error'&&loaded){
         const html=read(target.game+'/moba_single.html');
         cb({statusCode:200,setEncoding(){},on(event,fn){if(event==='data')fn(html);if(event==='end')fn()}});
       }
     }};
   }};
   if(id==='node:child_process')return {execFile:(bin,args)=>opens.push(args.at(-1))};
   if(id==='./'+startScript){run(startScript);return}
   if(path.isAbsolute(id)){assert.equal(id,path.resolve(root,target.game,'lan-server.cjs'));loaded=true;return}
   assert(['node:path','node:crypto','node:assert/strict'].includes(id),id);return require(id);
 };
 function run(f){
   vm.runInNewContext(read('tools/'+f),{process:proc,require:localRequire,__dirname,console:{log(){},error(){throw Error('Launcher error')}},setTimeout:fn=>delays.push(fn)},{filename:f});
 }
 run(entry);
 assert(loaded);assert.equal(delays.length,1);delays.shift()();
 const url='http://127.0.0.1:'+port+'/?map=sanctuary-forest-185&mapArt184='+key;
 assert.deepEqual(opens,[url]);assert.equal(gets.length,2);
 assert.deepEqual(executed,[path.resolve(root,target.game)]);assert.equal(String(proc.argv.at(-1)),String(port));
 assert.equal(proc.env.ARK_BIND_HOST,'127.0.0.1');assert.equal(proc.env.ARK_PUBLIC_MODE,'0');
 const base=path.resolve(root,'.local',key,'sessions',target.tag)+path.sep;
 assert(writes.length===5&&writes.every(f=>f.startsWith(base)));
 return {tag:target.tag,profile:key,url,game:target.game,session:base.slice(root.length+1).split(path.sep).join('/'),startScript,entry};
};
const crown=launch('crown216',old,19826),laterano=launch('laterano216',info,19836);
assert.notEqual(crown.session,laterano.session);
const browser=json('reports/laterano216/'+info.tag+'/pc-prts/browser.json');
assert.equal(browser.passed,true);assert.equal(browser.actualRuntime,info.fingerprint.runtimeSHA256);
assert.deepEqual(browser.switches,[{active:'crown216',old:true,city:false},{active:'laterano216',old:false,city:true}]);
const report={passed:true,tag:info.tag,runtimeSHA256:info.fingerprint.runtimeSHA256,fingerprint:info.fingerprint,
  runnerSHA256:W.fileHash(__filename),environment:'Verified both file trees. Simulated HTTP, filesystem writes and process start for launcher checks. No network.',
  priorFingerprint:old.fingerprint,oldFilesVerified:Object.keys(oldContext.inventory.files).length,newFilesVerified:Object.keys(current.inventory.files).length,
  crown,laterano,switches:browser.switches,layoutChanged:false,collisionChanged:false};
fs.writeFileSync(path.join(root,'reports/laterano216',info.tag,'isolation.json'),JSON.stringify(report,null,2)+'\n');
console.log('Verified',report.oldFilesVerified,'old files and',report.newFilesVerified,'new files. Launcher targets and sessions are separate.');
