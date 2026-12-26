'use strict';
// Build from the last local distribution. Only unchanged assets use hard links.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs');
const root=path.resolve(__dirname,'../..');process.chdir(root);
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),fmt=v=>JSON.stringify(v,null,2)+'\n';
const [tag,mode='assemble']=process.argv.slice(2),base='.local/rel252/',trial=base+tag+'.json',stateFile='docs/project-state.json',state=json(stateFile);
assert(/^b[1-9][0-9]*$/.test(tag));assert.equal(state.task.id,'REL252');
const version='2.5.2',build='ark-moba-release-2520',releaseId='RELEASE-2520';
const write=(p,body)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,body,{flag:'wx'})};
const d=state.latestNativeDelivery,prev=state.formalCandidateHistory.find(o=>o.source===d.source);
assert.equal(d.sourceSHA256,'659322db14f2d0a5a71451a431336005fd732d3fafd0a52326931b30b4d1ac9e');
for(const k of ['source','inventory','receipt'])assert.equal(W.fileHash(d[k]),d[k+'SHA256']);
const ctx=W.context(root,prev),m=ctx.meta,src=p=>read(m.game+'/'+p),verifyInputs=obj=>{for(const [f,h] of Object.entries(obj))assert.equal(W.fileHash(f),h,f)};
verifyInputs(m.sourceBuildInputs);
const screen=require('./fullscreen.cjs');
function assemble(){
 const game=base+tag+'/game',source=base+tag+'-source.json',inventory=base+tag+'-files.json';
 for(const file of [game,source,inventory,trial])assert(!fs.existsSync(file),file);
 W.verifyGame(path.resolve(m.game),ctx,{full:false});
 const sourceBuildInputs={...m.sourceBuildInputs};
 for(const f of ['tools/rel252/build.cjs','tools/rel252/fullscreen.cjs','tools/rel252/window.html','tools/fx251/q-review/q.cjs','tools/fx251/q-review/direction.cjs','tools/fx251/ther-review/selected.cjs','tools/fx251/ther-review/crescent.js'])sourceBuildInputs[f]=W.fileHash(f);
 const cfg=JSON.parse(src('lan-config.json'));cfg.version=version;cfg.build=build;
 const raw=src('assets/'+m.runtime),pos=browserCoreRange(raw),offline=raw.slice(pos.bodyStart,pos.bodyEnd),core=src('lan-core.cjs');
 assert.equal(W.sha(offline),m.embeddedCoreSHA256);assert.equal(W.sha(core),m.coreSHA256);
 const q=require('../fx251/q-review/q.cjs').patch(raw);
 const heading=require('../fx251/q-review/direction.cjs').patch(q);
 const selected=require('../fx251/ther-review/selected.cjs').patch(heading);
 assert.equal(W.sha(selected),'f6efd309d4bcf208fb703921d6589484b74b6d9b22976a7296e1858fecbab344','Selected playtest changed');
 let rt=screen.client(selected);
 assert.equal(Object.keys(cfg.heroes).length,45);
 const conf=JSON.stringify(cfg)+'\n',configSHA256=W.sha(conf),coreSHA256=W.sha(core);
 const capability='op250-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
 const rebrand=v=>v.replaceAll(m.capability,capability).replaceAll(m.build,build).replaceAll("c.version='2.5.1'","c.version='2.5.2'");
 rt=rebrand(rt);
 const server=screen.server(rebrand(src('lan-server.cjs')));
 const rr=browserCoreRange(rt);assert(rt.slice(rr.bodyStart,rr.bodyEnd)===offline,'changed embedded core');
 assert(rt.includes(capability)&&rt.includes("c.version='2.5.2'")&&server.includes(capability));
 const runtimeSHA256=W.sha(rt),runtime='release2520-'+runtimeSHA256.slice(0,16)+'.js';
 const bs=src('assets/'+m.bootstrap).replaceAll(m.runtime,runtime),bootstrap='release2520-bootstrap-'+W.sha(bs).slice(0,16)+'.js';
 const html=src('moba_single.html').replaceAll(m.runtime,runtime).replaceAll(m.bootstrap,bootstrap).replaceAll(m.version,version).replace(m.releaseId,releaseId).replace('2.5.2 · 四干员更新','2.5.2 · 绯月');
 assert(bs.includes(runtime)&&html.includes(releaseId)&&html.includes(bootstrap));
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
 const meta={...m,version,build,game,runtime,bootstrap,createdAt:new Date().toISOString(),runtimeSHA256,coreSHA256,configSHA256,embeddedCoreSHA256:W.sha(offline),capability,releaseId,previousFormal:d.source,sourceBuildInputs,releaseInput:{source:d.source,sourceSHA256:d.sourceSHA256,inventory:d.inventory,inventorySHA256:d.inventorySHA256},roots:Object.fromEntries(Object.keys(m.roots).map(k=>[k,files[k]])),assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((n,item)=>n+item.bytes,0),fileInventorySHA256:inventorySHA256};
 delete meta.testedCandidate;delete meta.testedSHA256;
 write(source,fmt(meta));
 const c={version,baseVersion:state.baseline.version,tag,game,source,inventory,sourceSHA256:W.fileHash(source),inventorySHA256,previousFormal:d.source,acceptance:'docs/acceptance/'+version+'.json',preview:false,formalRelease:true,status:'draft',targets:['pc','android'],reviewRequired:true,userReviewed:true,reviewScope:"特雷西斯 01 绯月二稿，用户反馈「不错 这版很好」。Q 随弹道旋转和全屏修复按本次要求直接合入。",mapArtId:prev.mapArtId,fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(m.roots),'assets/'+runtime,'assets/'+bootstrap].map(f=>[f,files[f].sha256]))};
 W.verifyGame(path.resolve(game),W.context(root,c),{full:true});write(trial,fmt(c));console.log(tag,runtimeSHA256,meta.assets);
}
function freeze(){
 const t=json(trial),tc=W.context(root,t);verifyInputs(tc.meta.sourceBuildInputs);W.verifyGame(path.resolve(t.game),tc,{full:true});
 const source='docs/releases/'+version+'-source.json',inventory='docs/releases/'+version+'-files.json',acceptance=t.acceptance;
 assert.equal(state.candidate,null);for(const f of [source,inventory,acceptance])assert(!fs.existsSync(f),f);
 write(inventory,read(t.inventory));write(source,fmt({...tc.meta,testedCandidate:t.source,testedSHA256:t.sourceSHA256}));
 const c={...t,source,inventory,sourceSHA256:W.fileHash(source),status:'frozen'};
 const fc=W.context(root,c);assert.deepEqual(fc.fp,tc.fp);
 const scope=state.task.affected.map(row=>({...row,requirements:state.task.requirements.filter(t=>t.category===row.category).map(t=>t.id)}));
 const cases=W.requiredCases(scope,json(state.rules.templates)).map(({review,...row})=>({...row,status:'not_run',environment:{device:row.device},evidence:[]}));
 write(acceptance,fmt({schema:1,id:releaseId,version,status:'draft',scope,rules:W.rulesFP(root,state),fingerprint:fc.fp,cases,limitations:[]}));
 state.candidate=c;state.task.stage='verification';state.nextAction=state.task.nextAction='核验特雷西斯普攻与 Q、跨图保持全屏、双端宿主。';state.updatedAt=new Date().toISOString();fs.writeFileSync(stateFile,fmt(state));console.log('Frozen',c.source,fc.fp.runtimeSHA256,cases.length);
}
if(mode==='freeze')freeze();else {assert.equal(mode,'assemble');assemble();}
