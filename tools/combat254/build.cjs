'use strict';
// Build from the last local distribution. Only unchanged assets use hard links.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs');
const root=path.resolve(__dirname,'../..');process.chdir(root);
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),fmt=v=>JSON.stringify(v,null,2)+'\n';
const [tag,mode='assemble']=process.argv.slice(2),base='.local/combat254/',trial=base+tag+'.json',stateFile='docs/project-state.json',state=json(stateFile);
assert(/^b[1-9][0-9]*$/.test(tag));assert.equal(state.task.id,'COMBAT254');
const version='2.5.2',build='ark-moba-release-2520',releaseId='COMBAT254-'+tag;
const write=(p,body)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,body,{flag:'wx'})};
const prev=state.localPreviewHistory.find(o=>o.source==='docs/releases/PERF253-b4-source.json'),d=prev;
assert.equal(d.sourceSHA256,'86a695014d31832ba98eeed33d0654f2253ac16fc8c88461acc3589ee8eae277');
for(const k of ['source','inventory'])assert.equal(W.fileHash(d[k]),d[k+'SHA256']);
const ctx=W.context(root,prev),m=ctx.meta,src=p=>read(m.game+'/'+p),verifyInputs=obj=>{for(const [f,h] of Object.entries(obj))assert.equal(W.fileHash(f),h,f)};
verifyInputs(m.sourceBuildInputs);

function assemble(){
 const game=base+tag+'/game',source=base+tag+'-source.json',inventory=base+tag+'-files.json';
 for(const file of [game,source,inventory,trial])assert(!fs.existsSync(file),file);
 W.verifyGame(path.resolve(m.game),ctx,{full:false});
 const sourceBuildInputs={...m.sourceBuildInputs};

 const modules=['wisadel','gladiia','duke','shield',...(tag==='b1'?[]:['attacks'])];
 const inputs=['build.cjs','start.cjs',...modules.map(n=>n+'.cjs')];
 if(tag!=='b1')inputs.push('native.json','extract.py','basic.js');
 for(const f of inputs){const k='tools/combat254/'+f;sourceBuildInputs[k]=W.fileHash(k)}
 let cfg=JSON.parse(src('lan-config.json'));
 const raw=src('assets/'+m.runtime),pos=browserCoreRange(raw);
 let offline=raw.slice(pos.bodyStart,pos.bodyEnd),core=src('lan-core.cjs');
 assert.equal(W.sha(offline),m.embeddedCoreSHA256);assert.equal(W.sha(core),m.coreSHA256);
 let rt=raw;
 for(const name of modules){
  const patch=require('./'+name+'.cjs');
  if(patch.config)cfg=patch.config(cfg);
  if(patch.core){offline=patch.core(offline);core=patch.core(core)}
  rt=patch.client(rt);
 }
 const conf=JSON.stringify(cfg)+'\n',coreSHA256=W.sha(core),configSHA256=W.sha(conf);
 const capability='op250-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
 const check=browserCoreRange(rt);
 assert.equal(W.sha(rt.slice(check.bodyStart,check.bodyEnd)),m.embeddedCoreSHA256);
 rt=(rt.slice(0,check.bodyStart)+offline+rt.slice(check.bodyEnd)).replaceAll(m.capability,capability);
 const server=src('lan-server.cjs').replaceAll(m.capability,capability).replaceAll('性能优化试玩预览','战斗调整试玩预览');
 const rr=browserCoreRange(rt);assert(rt.slice(rr.bodyStart,rr.bodyEnd)===offline,'changed embedded core');
 assert(rt.includes(capability)&&rt.includes("c.version='2.5.2'")&&server.includes(capability));
 const runtimeSHA256=W.sha(rt),runtime='combat254-'+runtimeSHA256.slice(0,16)+'.js';
 const bs=src('assets/'+m.bootstrap).replaceAll(m.runtime,runtime),bootstrap='combat254-bootstrap-'+W.sha(bs).slice(0,16)+'.js';
 const html=src('moba_single.html').replaceAll(m.runtime,runtime).replaceAll(m.bootstrap,bootstrap).replaceAll(m.version,version).replace(m.releaseId,releaseId).replace('2.5.2 · 性能优化试玩预览','2.5.2 · 战斗调整试玩预览');
 assert(html.includes('战斗调整试玩预览')&&server.includes('战斗调整试玩预览'));assert(bs.includes(runtime)&&html.includes(releaseId)&&html.includes(bootstrap));
 for(const [filename,code]of Object.entries({rt,bs,core,server}))new vm.Script(code,{filename});
 const files={...ctx.inventory.files},manifest=JSON.parse(src('assets-manifest.json'));
 for(const old of [m.runtime,m.bootstrap]){delete files['assets/'+old];delete manifest[old]}
 function add(f,body,mime){
  files[f]={bytes:Buffer.byteLength(body),sha256:W.sha(body)};
  if(mime)manifest[f.slice(7)]={mime,...files[f]};
  write(game+'/'+f,body);
 }
 add('assets/'+runtime,rt,'text/javascript');add('assets/'+bootstrap,bs,'text/javascript');add('lan-core.cjs',core);add('lan-server.cjs',server);add('lan-config.json',conf);add('moba_single.html',html);
 add('assets-manifest.json',JSON.stringify(manifest)+'\n');
 for(const f of Object.keys(files)){
  if(fs.existsSync(game+'/'+f))continue;
  if(f.startsWith('assets/'))fs.linkSync(m.game+'/'+f,game+'/'+f);
  else fs.copyFileSync(m.game+'/'+f,game+'/'+f,fs.constants.COPYFILE_EXCL);
 }
 write(inventory,fmt({...ctx.inventory,version,build,runtimeSHA256,files}));
 const inventorySHA256=W.fileHash(inventory);
 const meta={...m,version,preview:true,formalRelease:false,build,game,runtime,bootstrap,createdAt:new Date().toISOString(),runtimeSHA256,coreSHA256,configSHA256,embeddedCoreSHA256:W.sha(offline),capability,releaseId,previousFormal:prev.previousFormal,sourceBuildInputs,releaseInput:{source:d.source,sourceSHA256:d.sourceSHA256,inventory:d.inventory,inventorySHA256:d.inventorySHA256},roots:Object.fromEntries(Object.keys(m.roots).map(k=>[k,files[k]])),assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((n,item)=>n+item.bytes,0),fileInventorySHA256:inventorySHA256};
 delete meta.testedCandidate;delete meta.testedSHA256;
 write(source,fmt(meta));
 const c={version,baseVersion:state.baseline.version,tag,game,source,inventory,sourceSHA256:W.fileHash(source),inventorySHA256,previousFormal:prev.previousFormal,acceptance:'docs/acceptance/'+releaseId+'.json',preview:true,formalRelease:false,status:'draft',targets:['pc'],reviewRequired:false,userReviewed:false,mapArtId:prev.mapArtId,fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(m.roots),'assets/'+runtime,'assets/'+bootstrap].map(f=>[f,files[f].sha256]))};
 W.verifyGame(path.resolve(game),W.context(root,c),{full:true});write(trial,fmt(c));write(base+tag+'/start.cjs',read('tools/combat254/start.cjs'));write(base+tag+'/启动战斗调整试玩.cmd','@echo off\r\ncd /d "%~dp0"\r\nnode start.cjs\r\nif errorlevel 1 pause\r\n');console.log(tag,runtimeSHA256,meta.assets);
}
function freeze(){
 assert.notEqual(tag,'b1','b1 excludes the four-operator overlay');
 const t=json(trial),tc=W.context(root,t);verifyInputs(tc.meta.sourceBuildInputs);W.verifyGame(path.resolve(t.game),tc,{full:true});
 const source='docs/releases/'+releaseId+'-source.json',inventory='docs/releases/'+releaseId+'-files.json',acceptance=t.acceptance;
 assert.equal(state.candidate,null);for(const f of [source,inventory,acceptance])assert(!fs.existsSync(f),f);
 write(inventory,read(t.inventory));write(source,fmt({...tc.meta,testedCandidate:t.source,testedSHA256:t.sourceSHA256}));
 const c={...t,source,inventory,sourceSHA256:W.fileHash(source),status:'frozen'};
 const fc=W.context(root,c);assert.deepEqual(fc.fp,tc.fp);
 const scope=state.task.affected.map(row=>({...row,requirements:state.task.requirements.filter(t=>t.category===row.category).map(t=>t.id)}));
 const cases=W.requiredCases(scope,json(state.rules.templates)).map(({review,...row})=>({...row,status:'not_run',environment:{device:row.device},evidence:[]}));
 write(acceptance,fmt({schema:1,id:releaseId,version,status:'draft',scope,rules:W.rulesFP(root,state),fingerprint:fc.fp,cases,limitations:[]}));
 state.candidate=c;state.task.stage='verification';state.nextAction=state.task.nextAction='核验战斗调整的规则与实际表现，保留未完项。';state.updatedAt=new Date().toISOString();fs.writeFileSync(stateFile,fmt(state));console.log('Frozen',c.source,fc.fp.runtimeSHA256,cases.length);
}
if(mode==='freeze')freeze();else {assert.equal(mode,'assemble');assemble();}
