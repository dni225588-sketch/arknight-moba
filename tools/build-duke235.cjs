'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');process.chdir(root);
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs'),patch=require('./duke235.cjs');
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),format=v=>JSON.stringify(v,null,2)+'\n';
const stateFile='docs/project-state.json',state=json(stateFile),prior=state.latestNativeDelivery,tag=process.argv[2];
assert(/^b[2-9]\d$/.test(tag));assert.equal(state.task.id,'BOSS-235');assert.equal(prior.version,'2.1.1');
assert.equal(prior.receiptSHA256,'a809620fbcb0f994a51be4f800625201601f05678751b44ffea0d74b5d97899c');
for(const k of ['receipt','source','inventory'])assert.equal(W.fileHash(prior[k]),prior[k+'SHA256']);
const ctx=W.context(root,prior),m=ctx.meta,from=m.game;
W.verifyGame(path.resolve(from),ctx,{full:true});
for(const [file,digest] of Object.entries(m.sourceBuildInputs))assert.equal(W.fileHash(file),digest,file);
const version='2.1.2',build='ark-moba-duke235-preview-'+tag,game='.local/duke234/'+tag+'/game',key='BOSS-235-'+tag;
const source='docs/releases/'+key+'-source.json',inventory='docs/releases/'+key+'-files.json',acceptance='docs/acceptance/'+key+'.json',local='.local/duke234/'+tag+'.json';
for(const f of [game,source,inventory,acceptance,local])assert(!fs.existsSync(f),f);
const original=f=>read(from+'/'+f),cfg=json(from+'/lan-config.json'),hero=cfg.heroes.duke234;
cfg.version=version;cfg.build=build;cfg.heroes.duke234=patch.spec235(hero);
const config=JSON.stringify(cfg)+'\n',configSHA256=W.sha(config),core=patch.patchCore(original('lan-core.cjs')),coreSHA256=W.sha(core);
const capability='duke235-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
const brand=s=>{assert(s.includes(m.capability)&&s.includes(m.build));return s.replaceAll(m.capability,capability).replaceAll(m.build,build).replaceAll(m.version,version)};
const server=brand(original('lan-server.cjs')),raw=original('assets/'+m.runtime),off=browserCoreRange(raw);
const embedded=raw.slice(off.bodyStart,off.bodyEnd);assert.equal(W.sha(embedded),m.embeddedCoreSHA256);
const rt=brand(patch.patchHud(patch.patchCore(raw),hero,cfg.heroes.duke234)),pos=browserCoreRange(rt);
assert.equal(W.sha(rt.slice(pos.bodyStart,pos.bodyEnd)),W.sha(patch.patchCore(embedded)));
const embeddedCoreSHA256=W.sha(rt.slice(pos.bodyStart,pos.bodyEnd));
const runtimeSHA256=W.sha(rt),runtime='duke235-'+runtimeSHA256.slice(0,16)+'.js';
const bs=original('assets/'+m.bootstrap).replaceAll(m.runtime,runtime),bootstrap='duke235-bootstrap-'+W.sha(bs).slice(0,16)+'.js';
const html=original('moba_single.html').replaceAll(m.runtime,runtime).replaceAll(m.bootstrap,bootstrap).replaceAll(m.version,version)
 .replace('血魔大君的试炼</title>','血魔大君 Q / R · 审核预览 · 未正式发布</title>').replace('integrated cloud client','preview').replace('RELEASE-2110',key);
assert(html.includes(runtime)&&html.includes(bootstrap)&&html.includes('未正式发布')&&html.includes(key)&&bs.includes(runtime));
for(const [file,body] of Object.entries({server,core,bs,rt}))new vm.Script(body,{filename:file});
const files={...ctx.inventory.files},manifest=json(from+'/assets-manifest.json');
for(const old of [m.runtime,m.bootstrap]){delete files['assets/'+old];delete manifest[old]}
fs.mkdirSync(game+'/assets',{recursive:true});
const fresh=(f,body)=>fs.writeFileSync(f,body,{flag:'wx'});
function add(n,body){
 const row={sha256:W.sha(body),bytes:Buffer.byteLength(body)};
 files[n]=row;if(n.startsWith('assets/'))manifest[n.slice(7)]={mime:'text/javascript',...row};
 fresh(game+'/'+n,body);
}
add('assets/'+runtime,rt);add('assets/'+bootstrap,bs);add('lan-server.cjs',server);add('lan-core.cjs',core);
add('lan-config.json',config);add('moba_single.html',html);add('assets-manifest.json',JSON.stringify(manifest)+'\n');
for(const n of Object.keys(files)){
 if(fs.existsSync(game+'/'+n))continue;
 if(n.startsWith('assets/'))fs.linkSync(from+'/'+n,game+'/'+n);
 else fs.copyFileSync(from+'/'+n,game+'/'+n,fs.constants.COPYFILE_EXCL);
}
fresh(inventory,format({schema:1,version,runtimeSHA256,files,build}));
const inventorySHA256=W.fileHash(inventory),sourceBuildInputs={...m.sourceBuildInputs};
for(const p of ['tools/duke235.cjs','tools/build-duke235.cjs'])sourceBuildInputs[p]=W.fileHash(p);
const meta={...m,version,build,game,createdAt:new Date().toISOString(),runtime,bootstrap,runtimeSHA256,coreSHA256,configSHA256,embeddedCoreSHA256,capability,sourceBuildInputs,
 releaseId:null,previewId:key,preview:true,formalRelease:false,mutableDevelopment:false,previousFormal:prior.source,releaseInput:{source:prior.source,sourceSHA256:prior.sourceSHA256,inventory:prior.inventory,inventorySHA256:prior.inventorySHA256},
 roots:Object.fromEntries(Object.keys(m.roots).map(k=>[k,files[k]])),assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((a,b)=>a+b.bytes,0),fileInventorySHA256:inventorySHA256};
delete meta.testedCandidate;delete meta.testedSHA256;fresh(source,format(meta));
const c={version,baseVersion:state.baseline.version,source,sourceSHA256:W.fileHash(source),inventory,inventorySHA256,game,preview:true,formalRelease:false,tag,previousFormal:prior.source,
 mapArtId:state.formalCandidateHistory.at(-1).mapArtId,fingerprint:W.fingerprint(meta),critical:Object.fromEntries([...Object.keys(m.roots),'assets/'+runtime,'assets/'+bootstrap].map(k=>[k,files[k].sha256])),status:'draft',targets:[],reviewRequired:false,userReviewed:false,acceptance};
W.verifyGame(path.resolve(game),W.context(root,c),{full:true});
const scope=state.task.affected.map(d=>({...d,requirements:state.task.requirements.filter(q=>q.category===d.category).map(q=>q.id)}));
const cases=W.requiredCases(scope,json(state.rules.templates)).map(({review,...row})=>({...row,status:'not_run',environment:{device:row.device},evidence:[]}));
fresh(acceptance,format({schema:1,id:key,version,status:'draft',scope,rules:W.rulesFP(root,state),fingerprint:c.fingerprint,cases,limitations:['本地审核预览，未发布。']}));
if(state.candidate)state.localPreviewHistory.push(state.candidate);
state.candidate=c;state.updatedAt=new Date().toISOString();state.task.stage='verification';
state.nextAction=state.task.nextAction='验证血魔大君 Q、R 双核、联机和画面。';
fs.writeFileSync(stateFile,format(state));fresh(local,format(c));console.log(key,runtimeSHA256,cases.length);
