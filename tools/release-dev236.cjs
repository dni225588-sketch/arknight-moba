'use strict';
// The release is assembled from the complete, independently verified b20 tree.
// No parent file may be opened for writing, including files shared via hard links.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..');process.chdir(root);
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),format=v=>JSON.stringify(v,null,2)+'\n';
const version='2.1.2',build='ark-moba-release-2120',releaseId='RELEASE-2120',previousFormal='docs/releases/2.1.1-source.json';
function fresh(f,v){fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,v,{flag:'wx'});}
function linkTree(files,src,dst){
 fs.mkdirSync(dst+'/assets',{recursive:true});
 for(const f of Object.keys(files)){
  if(fs.existsSync(dst+'/'+f))continue;
  if(f.startsWith('assets/'))fs.linkSync(src+'/'+f,dst+'/'+f);
  else fs.copyFileSync(src+'/'+f,dst+'/'+f,fs.constants.COPYFILE_EXCL);
 }
}
const state=json('docs/project-state.json');assert.equal(state.task.id,'DEV-236');
function verifyParent(){
 const latest=state.latestNativeDelivery;
 assert.equal(latest.source,previousFormal);assert.equal(latest.receiptSHA256,'a809620fbcb0f994a51be4f800625201601f05678751b44ffea0d74b5d97899c');
 for(const key of ['receipt','source','inventory'])assert.equal(W.fileHash(latest[key]),latest[key+'SHA256']);
 const c=json('.local/duke234/b20.json');
 assert.equal(c.sourceSHA256,'a1d58f62ba83645456144da98f7c3cbbad9e93ca421c93b9ed00094c9d674439');
 assert.equal(c.inventorySHA256,'1497e46c4f1c733c402b99656117abfac3fbd83b76ca70b7b57fd1444b00ae93');
 const ctx=W.context(root,c);W.verifyGame(path.resolve(c.game),ctx,{full:true});
 for(const [f,h] of Object.entries(ctx.meta.sourceBuildInputs))assert.equal(W.fileHash(f),h,f);
 return {c,ctx};
}
function assemble(tag){
 const {c,ctx}=verifyParent(),m=ctx.meta,game='.local/duke234/'+tag+'/game',source='docs/releases/DEV-236-'+tag+'-source.json',inventory='docs/releases/DEV-236-'+tag+'-files.json';
 for(const f of [source,inventory,game,'.local/duke234/'+tag+'.json'])assert(!fs.existsSync(f),f);
 const sourceBuildInputs={...m.sourceBuildInputs};
 for(const f of ['tools/release-dev236.cjs','tools/boss-dev236.cjs'])sourceBuildInputs[f]=W.fileHash(f);
 const src=f=>read(c.game+'/'+f),cfg=json(c.game+'/lan-config.json');
 assert.equal(cfg.version,version);assert.equal(cfg.build,m.build);cfg.build=build;
 const conf=JSON.stringify(cfg)+'\n',configSHA256=W.sha(conf);
 const core=src('lan-core.cjs'),coreSHA256=W.sha(core);assert.equal(coreSHA256,m.coreSHA256);
 const capability='duke235-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
 function rebrand(s){assert(s.includes(m.build)&&s.includes(m.capability));return s.replaceAll(m.build,build).replaceAll(m.capability,capability)}
 const server=rebrand(src('lan-server.cjs'));
 const rt=require('./boss-dev236.cjs')(rebrand(src('assets/'+m.runtime)));
 const range=browserCoreRange(rt),embeddedCoreSHA256=W.sha(rt.slice(range.bodyStart,range.bodyEnd));assert.equal(embeddedCoreSHA256,m.embeddedCoreSHA256);
 assert.deepEqual(Object.keys(cfg.heroes).filter(k=>cfg.heroes[k].lockedByDefault).sort(),['duke234','theresis']);
 new vm.Script(core);
 const runtimeSHA256=W.sha(rt),runtime='release2120-'+runtimeSHA256.slice(0,16)+'.js';
 const bs=src('assets/'+m.bootstrap).replaceAll(m.runtime,runtime);
 assert(bs.includes(runtime));
 const bootstrap='release2120-bootstrap-'+W.sha(bs).slice(0,16)+'.js';
 const html=src('moba_single.html').replaceAll(m.runtime,runtime).replaceAll(m.bootstrap,bootstrap)
   .replace('<title>灰烬交汇 2.1.2 · 血魔大君 Q / R · 审核预览 · 未正式发布</title>','<title>灰烬交汇 2.1.2 · 血魔大君 · 开发模式</title>')
   .replace('2.1.2 preview','2.1.2 integrated cloud client').replace('BOSS-235-b20',releaseId);
 assert(html.includes(runtime)&&html.includes(bootstrap)&&html.includes(releaseId)&&!html.includes('未正式发布')&&!html.includes('2.1.2 preview'));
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
 const info={...c,tag,source,inventory,acceptance:'docs/acceptance/2.1.2.json',sourceSHA256:W.fileHash(source),inventorySHA256,game,baseVersion:state.baseline.version,previousFormal,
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
 const game=trial.game,source='docs/releases/2.1.2-source.json',inventory='docs/releases/2.1.2-files.json',acceptance='docs/acceptance/2.1.2.json';
 for(const f of [source,inventory,acceptance])assert(!fs.existsSync(f),f);

 fresh(inventory,read(trial.inventory));fresh(source,format({...ctx.meta,game,testedCandidate:trial.source,testedSHA256:trial.sourceSHA256}));
 const c={...trial,game,source,inventory,acceptance,sourceSHA256:W.fileHash(source)};
 const fc=W.context(root,c);assert.deepEqual(fc.fp,ctx.fp);W.verifyGame(path.resolve(game),fc,{full:true});
 const scope=state.task.affected.map(row=>({...row,requirements:state.task.requirements.filter(t=>t.category===row.category).map(t=>t.id)}));
 const cases=W.requiredCases(scope,json(state.rules.templates)).map(({review,...row})=>({...row,status:'not_run',environment:{device:row.device},evidence:[]}));
 fresh(acceptance,format({schema:1,id:releaseId,version,status:'draft',scope,rules:W.rulesFP(root,state),fingerprint:fc.fp,cases,limitations:[]}));
 assert.equal(state.candidate.tag,'b20');state.localPreviewHistory.push(state.candidate);state.candidate=c;state.task.stage='verification';state.nextAction=state.task.nextAction='核验双端正式候选、签名及开发模式解锁，完成交付。';
 state.updatedAt=new Date().toISOString();fs.writeFileSync('docs/project-state.json',format(state));console.log('Frozen',c.source,fc.fp.runtimeSHA256);
}
if(require.main===module){
 const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag)&&Number(tag.slice(1))>=21);
 if(process.argv[3]==='freeze')freeze(tag);else assemble(tag);
}
