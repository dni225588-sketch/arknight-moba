'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const W=require('./workflow.cjs'), {browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..'),stateFile='docs/project-state.json',id='REL-225',version='2.1.0',build='ark-moba-release-2100';
const local='.local/rel225',game=local+'/game',reports='reports/rel225',source='docs/releases/'+version+'-source.json',inventory='docs/releases/'+version+'-files.json',acceptance='docs/acceptance/'+version+'.json';
const abs=f=>path.resolve(root,f), text=f=>fs.readFileSync(abs(f),'utf8'),read=f=>JSON.parse(text(f)),hash=f=>W.fileHash(abs(f)),json=x=>JSON.stringify(x,null,2)+'\n';
function frozen(f,b){
 const k=abs(f);fs.mkdirSync(path.dirname(k),{recursive:true});
 if(fs.existsSync(k))assert.equal(hash(f),W.sha(b),'Frozen file changed: '+f);
 else fs.writeFileSync(k,b,{flag:'wx'});
}
function save(f,v){const p=abs(f);fs.mkdirSync(path.dirname(p),{recursive:true});const tmp=p+'.'+process.pid+'.tmp';fs.writeFileSync(tmp,json(v),{flag:'wx'});fs.renameSync(tmp,p)}
function update(fn){const before=hash(stateFile),s=read(stateFile);fn(s);s.updatedAt=new Date().toISOString();assert.equal(hash(stateFile),before,'Concurrent change');save(stateFile,s);}
const pointers=['UI-224-u11','PERF-222-l9','PERF-222-c17'].map((name,i)=>{
 const source='docs/releases/'+name+'-source.json',inventory='docs/releases/'+name+'-files.json';
 const sourceSHA256=['de8e7ef72af7411552c1580e3d6d06bdf0a94d250d21cb9db0070cc37edd7411','5d1d74f7ff5c9504128521c5a929da952513a52d77ad77c4ce9787a8d0e9f993','0597cce050df20b6ecbda235002af4d71bcd6d12b56f544565c7951b2f187081'][i];
 assert.equal(hash(source),sourceSHA256);
 return {version:'2.0.13',source,inventory,sourceSHA256,inventorySHA256:read(source).fileInventorySHA256};
});
function begin(){
 const s=read(stateFile);if(s.task.id===id)return;
 assert.equal(s.task.id,'PERF-222');assert.equal(s.task.status,'complete');
 assert.equal(s.candidate.sourceSHA256,pointers[1].sourceSHA256);
 assert.equal(s.parallelTasks['UI-224'].candidate.sourceSHA256,pointers[0].sourceSHA256);
 assert.equal(s.latestNativeDelivery.version,'2.0.13');
 assert.equal(hash(s.latestNativeDelivery.receipt),s.latestNativeDelivery.receiptSHA256);
 for(const p of pointers)W.context(root,p);
 const requirements=[
 ['01','ui-layout',['prts-integration'],'合并 UI-221、223、224 的四套主题、主界面、设置、禁选、部署、战斗操作及七枚召唤师技能图标。保留键位、等级、偏好及旧主题。'],
 ['01a','vfx-audio',['interaction-and-battle'],'核对七种按钮反馈、独立音量与主菜单配乐，实测触发、切换与退出，复查对局技能的动作、命中和范围。'],
 ['02','pc-performance',['crown216','laterano216'],'合并两图共用的 PERF-219 和 PERF-222，电脑开局、走动、首次交战和退出实测，按实记录长帧。'],
 ['02a','map',['map-selection'],'将天律长廊单路对决、圣城之巅和云冠圣庭纳入选图，保留旧地图及已存偏好。检查双核心、通路、遮挡与碰撞不变。'],
 ['03','platform',['pc','android'],'按用户指定 2.1.0 同步版本信息，验证两端原生构建源。'],
 ['04','platform',['pc','android'],'按原命名交付电脑 ZIP、同签名安卓 APK 和游戏源码，核对包内文件、升级及启动。','deliver']
 ].map(([suffix,category,targets,text,phase])=>({id:id+'-'+suffix,category,targets,text,status:'pending',...(phase?{phase}:{})}));
 update(state=>{
   assert.deepEqual(state.task,s.task);state.taskHistory.push(state.task);state.localPreviewHistory.push(state.candidate);
   state.candidate=null;
   state.task={id,kind:'native-release',stage:'prepare',status:'in_progress',authorized:true,authorizationSource:'用户指定将截图对应的新版 UI、1V1 与本会话更新合并打包，明确版本为 2.1.0。仅本地交付。',summary:'灰烬交汇 2.1.0 双端合包。合入 PRTS 终端、天律长廊、图标、音效和电脑性能更新。',sourceBaseline:s.latestNativeDelivery.source,sourceSHA256:s.latestNativeDelivery.sourceSHA256,parents:pointers,requirements,affected:requirements.slice(0,5).map(({category,targets})=>({category,targets})),remaining:['生成隔离候选','正常入口及双端模拟回归','核对原生包与游戏源码并本地交付'],nextAction:'按指纹合并 u11 和 PERF-222，保留原 2.0.13、各试用版本及云端。'};
   state.nextAction=state.task.nextAction;
 });
 W.check({root});
}
function change(t,a,b,n){
 assert.equal(t.split(a).length-1,n,a);assert(!t.includes(b),b);
 const result=t.replaceAll(a,b);assert.equal(result.replaceAll(b,a),t);return result;
}
function core(t){const {bodyStart,bodyEnd}=browserCoreRange(t);return W.sha(t.slice(bodyStart,bodyEnd))}
function assemble(){
 const state=read(stateFile);assert.equal(state.task.id,id);
 const [ui,l9,c17]=pointers.map(p=>W.context(root,p)),m=ui.meta,base=state.latestNativeDelivery;
 const inputs={},lineage={};
 for(let ctx of [ui,l9,c17]){
  const chain=[];
  for(let i=0;i<15;i++){
   const record=ctx.meta;chain.push(ctx.entry.source);assert.equal(record.coreSHA256,base.fingerprint.coreSHA256);assert.equal(record.configSHA256,base.fingerprint.configSHA256);
   if(ctx.entry.source===base.source){assert.equal(ctx.entry.sourceSHA256,base.sourceSHA256);break;}
   for(const [f,h]of Object.entries(record.sourceBuildInputs)){assert.equal(hash(f),h,f);inputs[f]=h;}
   ctx=W.context(root,record.inherited);
  }
  assert.equal(chain.at(-1),base.source);lineage[chain[0]]=chain;
 }
 assert.equal(l9.meta.inherited.source,'docs/releases/PERF-218-l7-source.json');
 assert(lineage[pointers[0].source].includes(l9.meta.inherited.source));
 for(const label of ['MAP-220','UI-221','UI-223','UI-224'])assert(lineage[pointers[0].source].includes(state.parallelTasks[label].candidate.source));
 W.verifyGame(abs(m.game),ui,{full:true});
 const layer=require('../art-source/fx222/patch.cjs');
 for(const ctx of [l9,c17]){
  const p=ctx.meta,prior=W.context(root,p.inherited).meta;
  const t=text(p.game+'/assets/'+p.runtime);assert.equal(W.sha(t),p.runtimeSHA256);
  const before=layer.strip(t);assert.equal(W.sha(before),prior.runtimeSHA256);assert.equal(layer.apply(before),t);
 }
 const get=f=>text(m.game+'/'+f),old=get('assets/'+m.runtime);
 const cfg=change(change(get('lan-config.json'),m.build,build,1),m.version,version,1),configSHA256=W.sha(cfg);
 const capability='wall213-v1-'+m.coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
 const rebrand=(t,nb,nc)=>change(change(t,m.build,build,nb),m.capability,capability,nc);
 const t=layer.apply(old);assert.equal(layer.strip(t),old);
 const code=change(change(rebrand(t,4,5),m.version,version,1),"(isDuel?'laterano216':'verdant184')","(valid('laterano216')?'laterano216':'verdant184')",1);
 const server=rebrand(get('lan-server.cjs'),1,1);new vm.Script(code);new vm.Script(server);
 const embeddedCoreSHA256=core(code);assert.equal(embeddedCoreSHA256,core(old));
 const runtimeSHA256=W.sha(code),runtime='release2100-'+runtimeSHA256.slice(0,16)+'.js';
 const loader=change(get('assets/'+m.bootstrap),m.runtime,runtime,1),bootstrap='release2100-bootstrap-'+W.sha(loader).slice(0,16)+'.js';
 let html=change(change(get('moba_single.html'),m.version,version,2),'RELEASE-213','RELEASE-2100',1);
 html=change(html,'<title>灰烬交汇 · PRTS 终端（本地审核预览，未正式发布）</title><meta name="ark-preview" content="MAP-216">','<title>灰烬交汇 · PRTS 终端 2.1.0</title>',1);
 html=change(change(html,m.runtime,runtime,1),m.bootstrap,bootstrap,1);
 const files={...ui.inventory.files},manifest=JSON.parse(get('assets-manifest.json'));
 const data={'moba_single.html':html,'lan-config.json':cfg,'lan-server.cjs':server};
 const info=t=>({bytes:Buffer.byteLength(t),sha256:W.sha(t)});
 for(const [before,after,b] of [[m.runtime,runtime,code],[m.bootstrap,bootstrap,loader]]){
  const {mime}=manifest[before];delete manifest[before];delete files['assets/'+before];manifest[after]={mime,...info(b)};data['assets/'+after]=b;
 }
 data['assets-manifest.json']=JSON.stringify(manifest)+'\n';
 for(const [n,b]of Object.entries(data)){files[n]=info(b);frozen(game+'/'+n,b);}
 for(const n of Object.keys(files))if(!Object.hasOwn(data,n)&&!fs.existsSync(abs(game+'/'+n)))fs.copyFileSync(abs(m.game+'/'+n),abs(game+'/'+n),fs.constants.COPYFILE_EXCL);
 frozen(inventory,json({schema:1,version,runtimeSHA256,files}));
 for(const [n,h]of Object.entries(inputs))assert.equal(hash(n),h,n);
 inputs['tools/release225.cjs']=hash(__filename);
 const meta={...m,version,build,game,runtime,bootstrap,runtimeSHA256,configSHA256,capability,embeddedCoreSHA256,preview:false,formalRelease:true,releaseId:'RELEASE-2100',createdAt:fs.existsSync(abs(source))?read(source).createdAt:new Date().toISOString(),sourceBuildInputs:inputs,roots:Object.fromEntries(Object.keys(m.roots).map(k=>[k,files[k]])),assetBytes:Object.values(manifest).reduce((sum,a)=>sum+a.bytes,0),fileInventorySHA256:hash(inventory),inherited:pointers[0],performanceSources:pointers.slice(1),baseSource:base.source,baseSourceSHA256:base.sourceSHA256,baseInventory:base.inventory,baseInventorySHA256:base.inventorySHA256};
 delete meta.previewId;frozen(source,json(meta));
 const c={version,baseVersion:state.baseline.version,previousFormal:base.source,source,sourceSHA256:hash(source),inventory,inventorySHA256:hash(inventory),game,acceptance,status:'frozen',targets:['pc','android'],preview:false,formalRelease:true,reviewRequired:false,userReviewed:false,artifacts:[],fingerprint:W.fingerprint(meta)};
 const ctx=W.context(root,c);W.verifyGame(abs(game),ctx,{full:true});
 frozen(local+'/candidate.json',json(c));
 frozen(reports+'/assembly.json',json({passed:true,version,build,runtimeSHA256,fingerprint:c.fingerprint,lineage,sourceSHA256:c.sourceSHA256,embeddedCoreSHA256,changed:Object.keys(data),retained:Object.keys(files).length-Object.keys(data).length,assets:meta.assets,icons:meta.summonerIcons,menuSong:meta.menuSong}));
 if(state.candidate){assert.equal(state.candidate.sourceSHA256,c.sourceSHA256);return;}
 const scope=state.task.affected.map(r=>({...r,requirements:state.task.requirements.filter(e=>e.category===r.category).map(e=>e.id)}));
 const cases=W.requiredCases(scope,read(state.rules.templates)).map(r=>({...r,status:'not_run',environment:{device:r.device},evidence:[]}));
 frozen(acceptance,json({schema:1,id,version,status:'draft',rules:W.rulesFP(root,state),scope,cases,fingerprint:c.fingerprint,limitations:[]}));
 update(s=>{assert.equal(s.task.id,id);assert(!s.candidate);s.candidate=c;s.task.stage='acceptance';s.nextAction=s.task.nextAction='验证 2.1.0 桌面与触屏模拟、双核心、渲染和原生源。';});
 W.check({root});console.log('Verified',runtime,meta.assets,cases.length);
}
module.exports={root,id,version,build,game,local,source,inventory,acceptance,reports,stateFile,read,save,hash,json,frozen,update};
if(require.main===module){if(process.argv[2]==='begin')begin();else if(process.argv[2]==='assemble')assemble();else throw Error('Use begin or assemble');}

