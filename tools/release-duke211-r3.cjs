'use strict';
// The release is assembled from the complete, independently verified b15 tree.
// No parent file may be opened for writing, including files shared via hard links.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..');process.chdir(root);
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),format=v=>JSON.stringify(v,null,2)+'\n';
const version='2.1.1',build='ark-moba-release-2110',releaseId='RELEASE-2110',previousFormal='docs/releases/2.1.0-source.json';
function fresh(f,v){fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,v,{flag:'wx'});}
function linkTree(files,src,dst){
 fs.mkdirSync(dst+'/assets',{recursive:true});
 for(const f of Object.keys(files)){
  if(fs.existsSync(dst+'/'+f))continue;
  if(f.startsWith('assets/'))fs.linkSync(src+'/'+f,dst+'/'+f);
  else fs.copyFileSync(src+'/'+f,dst+'/'+f,fs.constants.COPYFILE_EXCL);
 }
}
const state=json('docs/project-state.json');
function verifyParent(){
 const latest=state.latestNativeDelivery;
 assert.equal(latest.source,previousFormal);
 for(const key of ['receipt','source','inventory'])assert.equal(W.fileHash(latest[key]),latest[key+'SHA256']);
 const c=json('.local/duke234/b15.json');
 assert.equal(c.sourceSHA256,'a64dcf25e72cc41ea028ff092803291072155828e7ef3cc9e57bbf54ad48c8e1');
 assert.equal(c.inventorySHA256,'01d19d7253a6caf1e1bd9aad637899c16e4ccf4cd2029943227cd1c1b73ba14e');
 const ctx=W.context(root,c);W.verifyGame(path.resolve(c.game),ctx,{full:true});
 for(const [f,h] of Object.entries(ctx.meta.sourceBuildInputs))assert.equal(W.fileHash(f),h,f);
 return {c,ctx};
}
function assemble(tag){
 const {c,ctx}=verifyParent(),m=ctx.meta,game='.local/duke234/'+tag+'/game',source='docs/releases/BOSS-234-'+tag+'-source.json',inventory='docs/releases/BOSS-234-'+tag+'-files.json';
 for(const f of [source,inventory,game,'.local/duke234/'+tag+'.json'])assert(!fs.existsSync(f),f);
 const sourceBuildInputs={...m.sourceBuildInputs};
 for(const f of ['tools/release-duke211-r3.cjs','tools/duke211-possession-delta.cjs','tools/theresis211-seat.cjs','tools/duke234-legibility.cjs','tools/accept211-display-fix.cjs'])sourceBuildInputs[f]=W.fileHash(f);
 const src=f=>read(c.game+'/'+f),cfg=json(c.game+'/lan-config.json');
 assert.equal(cfg.version,version);assert.equal(cfg.build,m.build);cfg.build=build;
 const conf=JSON.stringify(cfg)+'\n',configSHA256=W.sha(conf);
 function releaseBody(code){
   const key="Object.assign(saved,{x:q.x,z:q.z,target:null,dest:null,path:null,anim:'idle',input:{x:0,z:0},attackUntil:0,cd:0,aiThink:0});";
   assert.equal(code.split(key).length,2);
   return code.replace(key,key+"Object.assign(saved,{goal:null,attack188:null,attackMoveUntil153:0,protectedMove194:null,explicitAttack194:null,autoAttackChase200:null,inputTime:m.t});")
 }
 const core=releaseBody(src('lan-core.cjs')),coreSHA256=W.sha(core);
 const capability='duke234-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
 function rebrand(s){assert(s.includes(m.build)&&s.includes(m.capability));return s.replaceAll(m.build,build).replaceAll(m.capability,capability)}
 const server=require('./duke211-possession-delta.cjs')(rebrand(src('lan-server.cjs')));
 let rt=rebrand(src('assets/'+m.runtime));
 const at='const portrait={portrait:DUKE_ART234.portrait,';
 assert.equal(rt.split(at).length,2);
 rt=rt.replace(at,at+"voice:DUKE_ART234.sfx.e_atk_bldmnrchbr,");
 rt=require('./accept211-display-fix.cjs').patchLobby(rt);
 rt=require('./duke234-legibility.cjs').patchLegibility(rt);
 rt=require('./theresis211-seat.cjs')(rt);
 const range=browserCoreRange(rt);assert.equal(W.sha(rt.slice(range.bodyStart,range.bodyEnd)),m.embeddedCoreSHA256);
 rt=releaseBody(rt);const finalRange=browserCoreRange(rt),embeddedCoreSHA256=W.sha(rt.slice(finalRange.bodyStart,finalRange.bodyEnd));assert.notEqual(embeddedCoreSHA256,m.embeddedCoreSHA256);new vm.Script(core);
 const runtimeSHA256=W.sha(rt),runtime='release2110-'+runtimeSHA256.slice(0,16)+'.js';
 const bs=src('assets/'+m.bootstrap).replaceAll(m.runtime,runtime);
 assert(bs.includes(runtime));
 const bootstrap='release2110-bootstrap-'+W.sha(bs).slice(0,16)+'.js';
 const html=src('moba_single.html').replaceAll(m.runtime,runtime).replaceAll(m.bootstrap,bootstrap)
   .replace('<title>灰烬交汇 2.1.1 · 血魔大君的试炼 · 预览 · 未正式发布</title>','<title>灰烬交汇 2.1.1 · 血魔大君的试炼</title>')
   .replace('2.1.1 preview','2.1.1 integrated cloud client').replace('PREVIEW-211',releaseId);
 assert(html.includes(runtime)&&html.includes(bootstrap)&&html.includes(releaseId)&&!html.includes('未正式发布')&&!html.includes('2.1.1 preview'));
 for(const [name,code]of Object.entries({rt,bs,server}))new vm.Script(code,{filename:name});
 const files={...ctx.inventory.files},manifest=json(c.game+'/assets-manifest.json');
 for(const old of [m.runtime,m.bootstrap]){delete files['assets/'+old];delete manifest[old];}
 function add(f,body){
  files[f]={bytes:Buffer.byteLength(body),sha256:W.sha(body)};
  if(f.startsWith('assets/'))manifest[f.slice(7)]={mime:'text/javascript',...files[f]};
  fresh(game+'/'+f,body);
 }
 add('assets/'+runtime,rt);add('assets/'+bootstrap,bs);add('lan-server.cjs',server);add('lan-core.cjs',core);add('lan-config.json',conf);add('moba_single.html',html);
 add('assets-manifest.json',JSON.stringify(manifest)+'\n');
 linkTree(files,c.game,game);
 fresh(inventory,format({...ctx.inventory,version,build,runtimeSHA256,files}));
 const inventorySHA256=W.fileHash(inventory);
 const meta={...m,version,build,game,createdAt:new Date().toISOString(),runtime,bootstrap,runtimeSHA256,configSHA256,capability,coreSHA256,embeddedCoreSHA256,
  releaseId,previewId:null,preview:false,formalRelease:true,mutableDevelopment:false,sourceBuildInputs,
  previousFormal,releaseInput:{source:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256},
  roots:Object.fromEntries(Object.keys(m.roots).map(k=>[k,files[k]])),assets:Object.keys(manifest).length,
  assetBytes:Object.values(manifest).reduce((n,item)=>n+item.bytes,0),fileInventorySHA256:inventorySHA256};
 fresh(source,format(meta));
 const info={...c,tag,source,inventory,sourceSHA256:W.fileHash(source),inventorySHA256,game,baseVersion:state.baseline.version,previousFormal,
  preview:false,formalRelease:true,status:'frozen',targets:['pc','android'],reviewRequired:false,userReviewed:false,
  fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(m.roots),'assets/'+runtime,'assets/'+bootstrap].map(f=>[f,files[f].sha256]))};
 W.verifyGame(path.resolve(game),W.context(root,info),{full:true});
 fresh('.local/duke234/'+tag+'.json',format(info));console.log(tag,runtimeSHA256);
}
function freeze(tag){
 const trial=json('.local/duke234/'+tag+'.json'),ctx=W.context(root,trial);
 assert.equal(ctx.meta.build,build);assert.equal(trial.formalRelease,true);
 for(const [f,h]of Object.entries(ctx.meta.sourceBuildInputs))assert.equal(W.fileHash(f),h,f);
 W.verifyGame(path.resolve(trial.game),ctx,{full:true});
 const game='.local/duke234/formal/game',source='docs/releases/2.1.1-source.json',inventory='docs/releases/2.1.1-files.json',acceptance='docs/acceptance/2.1.1.json';
 for(const f of [source,inventory,game,acceptance])assert(!fs.existsSync(f),f);
 linkTree(ctx.inventory.files,trial.game,game);
 fresh(inventory,read(trial.inventory));fresh(source,format({...ctx.meta,game,testedCandidate:trial.source,testedSHA256:trial.sourceSHA256}));
 const c={...trial,game,source,inventory,acceptance,sourceSHA256:W.fileHash(source)};
 const fc=W.context(root,c);assert.deepEqual(fc.fp,ctx.fp);W.verifyGame(path.resolve(game),fc,{full:true});
 const scope=state.task.affected.map(row=>({...row,requirements:state.task.requirements.filter(t=>t.category===row.category).map(t=>t.id)}));
 const cases=W.requiredCases(scope,json(state.rules.templates)).map(({review,...row})=>({...row,status:'not_run',environment:{device:row.device},evidence:[]}));
 fresh(acceptance,format({schema:1,id:releaseId,version,status:'draft',scope,rules:W.rulesFP(root,state),fingerprint:fc.fp,cases,limitations:[]}));
 assert.equal(state.candidate.tag,'b18');(state.retiredCandidates??=[]).push(json('.local/duke234/retired-b18/state.json'));state.candidate=c;
 state.updatedAt=new Date().toISOString();fs.writeFileSync('docs/project-state.json',format(state));console.log('Frozen',c.source,fc.fp.runtimeSHA256);
}
if(require.main===module){
 const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag)&&Number(tag.slice(1))>=16);
 if(process.argv[3]==='freeze')freeze(tag);else assemble(tag);
}
