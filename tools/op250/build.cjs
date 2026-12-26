'use strict';
// Build from the last local distribution. Only unchanged assets use hard links.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs');
const root=path.resolve(__dirname,'../..');process.chdir(root);
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),fmt=v=>JSON.stringify(v,null,2)+'\n';
const [tag,mode='assemble']=process.argv.slice(2),base='.local/op250/',trial=base+tag+'.json',stateFile='docs/project-state.json',state=json(stateFile);
assert(/^b[1-9][0-9]*$/.test(tag));assert.equal(state.task.id,'OP250');
const version='2.5.0',build='ark-moba-release-2500',releaseId='RELEASE-2500',ids=['qiubai','hellagur','chongyue','crownslayer'];
const write=(p,body)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,body,{flag:'wx'})};
const d=state.latestNativeDelivery,prev=state.formalCandidateHistory.find(o=>o.source===d.source);
assert.equal(d.sourceSHA256,'2fcd8d59f072096a3cf3b8a5ad8637483059925df89eb1d940a9380389ed701f');
for(const k of ['source','inventory','receipt'])assert.equal(W.fileHash(d[k]),d[k+'SHA256']);
const ctx=W.context(root,prev),m=ctx.meta,src=p=>read(m.game+'/'+p),verifyInputs=obj=>{for(const [f,h] of Object.entries(obj))assert.equal(W.fileHash(f),h,f)};
verifyInputs(m.sourceBuildInputs);
const art='art-source/op250/';
function assemble(){
 const game=base+tag+'/game',source=base+tag+'-source.json',inventory=base+tag+'-files.json';
 for(const file of [game,source,inventory,trial])assert(!fs.existsSync(file),file);
 W.verifyGame(path.resolve(m.game),ctx,{full:false});
 const battle=require('./battle.cjs'),client=require('./client.cjs'),fx=require('./fx.cjs'),metadata=json(art+'metadata.json'),delta=json(art+'manifest.json');
 const sourceBuildInputs={...m.sourceBuildInputs};
 for(const f of [...fs.readdirSync('tools/op250').filter(f=>/^(build|client|battle|core|fx|media|court|ther-client|ther-core|ther-visual).+/.test(f)&&/\.(js|cjs|py|json|svg)$/.test(f)).map(f=>'tools/op250/'+f),art+'metadata.json',art+'manifest.json',art+'provenance.json',art+'sfx.json',art+'chongyue-e.svg',art+'crownslayer-e.svg'])sourceBuildInputs[f]=W.fileHash(f);
 const cfg=JSON.parse(src('lan-config.json'));cfg.version=version;cfg.build=build;battle.build(cfg);
 const raw=src('assets/'+m.runtime),pos=browserCoreRange(raw),oldOffline=raw.slice(pos.bodyStart,pos.bodyEnd);
 assert.equal(W.sha(oldOffline),m.embeddedCoreSHA256);
 const court=require('./court.cjs'),ther=require('./ther-core.cjs'),therUI=require('./ther-client.cjs');
 const rules=text=>court.core(ther.patch(battle.patch(text)));
 const core=rules(src('lan-core.cjs')),offline=rules(oldOffline);
 const initial=raw.slice(0,pos.bodyStart)+offline+raw.slice(pos.bodyEnd);
 let rt=client.patch(initial,cfg,metadata);
 rt=therUI.patch(court.patch(fx.patch(rt,cfg,metadata)));
 for(const k of ids){assert(cfg.heroes[k]?.skills?.length===3,k);assert(rt.includes(k)&&core.includes(k));}
 assert.equal(Object.keys(cfg.heroes).length,45);
 const conf=JSON.stringify(cfg)+'\n',configSHA256=W.sha(conf),coreSHA256=W.sha(core);
 const capability='op250-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
 const rebrand=v=>v.replaceAll(m.capability,capability).replaceAll(m.build,build).replaceAll("c.version='2.4.9'","c.version='2.5.0'");
 rt=rebrand(rt);
 const server=rebrand(src('lan-server.cjs'));
 const rr=browserCoreRange(rt);assert(rt.slice(rr.bodyStart,rr.bodyEnd)===offline,'changed embedded core');
 assert(rt.includes(capability)&&rt.includes("c.version='2.5.0'")&&server.includes(capability));
 const runtimeSHA256=W.sha(rt),runtime='release2500-'+runtimeSHA256.slice(0,16)+'.js';
 const bs=src('assets/'+m.bootstrap).replaceAll(m.runtime,runtime),bootstrap='release2500-bootstrap-'+W.sha(bs).slice(0,16)+'.js';
 const html=src('moba_single.html').replaceAll(m.runtime,runtime).replaceAll(m.bootstrap,bootstrap).replaceAll(m.version,version).replace(m.releaseId,releaseId).replace('2.5.0 · 血魔大君</title>','2.5.0 · 四干员更新</title>');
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
 for(const [key,v] of Object.entries(delta)){
  assert(key===path.basename(key)&&v.mime&&v.sha256,key);
  const f='assets/'+key,body=fs.readFileSync(art+'game/'+f);
  assert.equal(W.sha(body),v.sha256,key);assert.equal(body.length,v.bytes);
  if(files[f]){assert.equal(files[f].sha256,v.sha256,key);continue;}
  add(f,body,v.mime);
 }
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
 const c={version,baseVersion:state.baseline.version,tag,game,source,inventory,sourceSHA256:W.fileHash(source),inventorySHA256,previousFormal:d.source,acceptance:'docs/acceptance/'+version+'.json',preview:false,formalRelease:true,status:'draft',targets:['pc','android'],reviewRequired:false,userReviewed:false,mapArtId:prev.mapArtId,fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(m.roots),'assets/'+runtime,'assets/'+bootstrap].map(f=>[f,files[f].sha256]))};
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
 state.candidate=c;state.task.stage='verification';state.nextAction=state.task.nextAction='核验四干员展示、逻辑、特效及双端宿主。';state.updatedAt=new Date().toISOString();fs.writeFileSync(stateFile,fmt(state));console.log('Frozen',c.source,fc.fp.runtimeSHA256,cases.length);
}
if(mode==='freeze')freeze();else {assert.equal(mode,'assemble');assemble();}
