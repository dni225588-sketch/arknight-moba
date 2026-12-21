'use strict';
// The release is assembled from the complete, independently verified b24 tree.
// No parent file may be opened for writing, including files shared via hard links.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..');process.chdir(root);
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),format=v=>JSON.stringify(v,null,2)+'\n';
const version='2.4.9',build='ark-moba-release-2490',releaseId='RELEASE-2490',previousFormal='docs/releases/2.1.2-source.json';
function fresh(f,v){fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,v,{flag:'wx'});}
function linkTree(files,src,dst){
 fs.mkdirSync(dst+'/assets',{recursive:true});
 for(const f of Object.keys(files)){
  if(fs.existsSync(dst+'/'+f))continue;
  if(f.startsWith('assets/'))fs.linkSync(src+'/'+f,dst+'/'+f);
  else fs.copyFileSync(src+'/'+f,dst+'/'+f,fs.constants.COPYFILE_EXCL);
 }
}
const state=json('docs/project-state.json');assert.equal(state.task.id,'REL-238');
function verifyParent(){
 const latest=state.latestNativeDelivery;
 assert.equal(latest.source,previousFormal);assert.equal(latest.receiptSHA256,'fb6bf40cc8f38f7139e731e095ae0572ede49d3c8f35d0998450d5e99b27d3c7');
 for(const key of ['receipt','source','inventory'])assert.equal(W.fileHash(latest[key]),latest[key+'SHA256']);
 const c=json('.local/duke234/b24.json');
 assert.equal(c.sourceSHA256,'687355f284fe83a65175fccc3cdf7b68484382648ebd782efb0e215bd40520d0');
 assert.equal(c.inventorySHA256,'ce1c0b76eb91ab2690ebb54009d2d0ed77b79732d55aebc82ca26b53280d6554');
 const ctx=W.context(root,c);W.verifyGame(path.resolve(c.game),ctx,{full:true});
 for(const [f,h] of Object.entries(ctx.meta.sourceBuildInputs))assert.equal(W.fileHash(f),h,f);
 return {c,ctx};
}
function assemble(tag){
 const {c,ctx}=verifyParent(),m=ctx.meta,game='.local/duke234/'+tag+'/game',source='docs/releases/REL-238-'+tag+'-source.json',inventory='docs/releases/REL-238-'+tag+'-files.json';
 for(const f of [source,inventory,game,'.local/duke234/'+tag+'.json'])assert(!fs.existsSync(f),f);
 const sourceBuildInputs={...m.sourceBuildInputs};
 for(const f of ['tools/release-rel238.cjs'])sourceBuildInputs[f]=W.fileHash(f);
 const src=f=>read(c.game+'/'+f),cfg=json(c.game+'/lan-config.json');
 assert.equal(cfg.version,'2.1.2');assert.equal(cfg.build,m.build);cfg.build=build;cfg.version=version;
 const conf=JSON.stringify(cfg)+'\n',configSHA256=W.sha(conf);
 const core=src('lan-core.cjs'),coreSHA256=W.sha(core);assert.equal(coreSHA256,m.coreSHA256);
 const capability='duke235-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
 function rebrand(s){assert(s.includes(m.build)&&s.includes(m.capability));return s.replaceAll(m.build,build).replaceAll(m.capability,capability)}
 const server=rebrand(src('lan-server.cjs'));
 const parent=src('assets/'+m.runtime);
 assert.equal(parent.split(m.version).length,2);
 const rt=rebrand(parent).replace(m.version,version);
 assert(rt.includes("c.version='2.4.9';c.build='ark-moba-release-2490'"));
 assert.equal(W.sha(rt.replaceAll(build,m.build).replaceAll(capability,m.capability).replace(version,m.version)),m.runtimeSHA256);
 assert.equal(W.sha(server.replaceAll(build,m.build).replaceAll(capability,m.capability)),m.roots['lan-server.cjs'].sha256);
 assert.equal(W.sha(JSON.stringify({...cfg,version:m.version,build:m.build})+'\n'),m.configSHA256);
 assert(rt.includes('function stream237(')&&rt.includes("hero.key!=='duke234'"));
 const range=browserCoreRange(rt),embeddedCoreSHA256=W.sha(rt.slice(range.bodyStart,range.bodyEnd));assert.equal(embeddedCoreSHA256,m.embeddedCoreSHA256);
 assert.deepEqual(Object.keys(cfg.heroes).filter(k=>cfg.heroes[k].lockedByDefault).sort(),['duke234','theresis']);
 new vm.Script(core);
 const runtimeSHA256=W.sha(rt),runtime='release2490-'+runtimeSHA256.slice(0,16)+'.js';
 const bs=src('assets/'+m.bootstrap).replaceAll(m.runtime,runtime);
 assert(bs.includes(runtime));
 const bootstrap='release2490-bootstrap-'+W.sha(bs).slice(0,16)+'.js';
 const html=src('moba_single.html').replaceAll(m.runtime,runtime).replaceAll(m.bootstrap,bootstrap)
   .replaceAll(m.version,version).replace('<title>灰烬交汇 2.4.9 · 血魔大君特效 · 审核预览 · 未正式发布</title>','<title>灰烬交汇 2.4.9 · 血魔大君</title>')
   .replace('2.4.9 preview','2.4.9 integrated cloud client').replace(m.previewId,releaseId);
 assert(!html.includes(m.version)&&!html.includes(m.previewId)&&html.includes('name="ark-release-version" content="2.4.9"'));
 assert(html.includes(runtime)&&html.includes(bootstrap)&&html.includes(releaseId)&&!html.includes('未正式发布')&&!html.includes('2.4.9 preview'));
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
 const info={...c,tag,source,inventory,acceptance:'docs/acceptance/2.4.9.json',sourceSHA256:W.fileHash(source),inventorySHA256,game,version,baseVersion:state.baseline.version,previousFormal,
  preview:false,formalRelease:true,status:'draft',targets:['pc','android'],reviewRequired:false,userReviewed:false,
  fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(m.roots),'assets/'+runtime,'assets/'+bootstrap].map(f=>[f,files[f].sha256]))};
 W.verifyGame(path.resolve(game),W.context(root,info),{full:true});
 fresh('.local/duke234/'+tag+'.json',format(info));console.log(tag,runtimeSHA256);
}
function freeze(tag){
 const trial=json('.local/duke234/'+tag+'.json'),ctx=W.context(root,trial);
 assert.equal(ctx.meta.build,build);assert.equal(trial.formalRelease,true);
 for(const [f,h]of Object.entries(ctx.meta.sourceBuildInputs))assert.equal(W.fileHash(f),h,f);
 W.verifyGame(path.resolve(trial.game),ctx,{full:true});
 const game=trial.game,source='docs/releases/2.4.9-source.json',inventory='docs/releases/2.4.9-files.json',acceptance='docs/acceptance/2.4.9.json';
 for(const f of [source,inventory,acceptance])assert(!fs.existsSync(f),f);

 fresh(inventory,read(trial.inventory));fresh(source,format({...ctx.meta,game,testedCandidate:trial.source,testedSHA256:trial.sourceSHA256}));
 const c={...trial,game,source,inventory,acceptance,sourceSHA256:W.fileHash(source),status:'frozen'};
 const fc=W.context(root,c);assert.deepEqual(fc.fp,ctx.fp);W.verifyGame(path.resolve(game),fc,{full:true});
 const scope=state.task.affected.map(row=>({...row,requirements:state.task.requirements.filter(t=>t.category===row.category).map(t=>t.id)}));
 const cases=W.requiredCases(scope,json(state.rules.templates)).map(({review,...row})=>({...row,status:'not_run',environment:{device:row.device},evidence:[]}));
 fresh(acceptance,format({schema:1,id:releaseId,version,status:'draft',scope,rules:W.rulesFP(root,state),fingerprint:fc.fp,cases,limitations:[]}));
 assert.equal(state.candidate.tag,'b24');state.localPreviewHistory.push(state.candidate);state.candidate=c;state.task.stage='verification';state.nextAction=state.task.nextAction='核验双端血魔特效、支配回归、签名与原生入口，完成本机交付。';
 state.updatedAt=new Date().toISOString();fs.writeFileSync('docs/project-state.json',format(state));console.log('Frozen',c.source,fc.fp.runtimeSHA256);
}
if(require.main===module){
 const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag)&&Number(tag.slice(1))>=25);
 if(process.argv[3]==='freeze')freeze(tag);else assemble(tag);
}
