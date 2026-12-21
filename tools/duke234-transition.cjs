'use strict';
// BOSS-234-14: paint the actual offline roster while its resources are loading.
// Leave LAN deployment, draft turns, per-operator serialization and the countdown alone.
function patchTransition(runtime){
 function swap(from,to){
  const i=runtime.indexOf(from);
  if(i<0||runtime.lastIndexOf(from)!==i)throw Error('Transition anchor missing or ambiguous: '+from.slice(0,100));
  runtime=runtime.slice(0,i)+to+runtime.slice(i+from.length);
 }
 const base='function offlineDeploy81(snap,done){';
 const start=runtime.indexOf('  /* 该元素在联机流程里由 deploymentUpdate',runtime.indexOf(base));
 const stop=runtime.indexOf('  const st=document.getElementById("deploymentStatus");',start);
 if(start<0||stop<=start||stop-start>4000)throw Error('Offline roster template changed');
 const template=runtime.slice(start,stop);
 swap(template,`  const el=takeDeployment234(snap);
`);
 swap(base,`
const deployments234=new WeakMap();
function mountDeployment234(snap){
${template}
 return el;
}
function openDeployment234(snap){
 if(!local23||LAN.token||!snap?.roster?.length||deployments234.has(snap))return;
 const el=mountDeployment234(snap);
 const view={el,status:el.querySelector('#deploymentStatus'),match:local23};
 deployments234.set(snap,view);
 // A rAF callback is before paint. Yield a task too, with a hidden-window fallback.
 view.paint=new Promise(resolve=>{
  const timer=setTimeout(resolve,120);
  requestAnimationFrame(()=>setTimeout(()=>{clearTimeout(timer);resolve();},0));
 });
}
function takeDeployment234(snap){
 const view=deployments234.get(snap);
 deployments234.delete(snap);
 return view?.status?.isConnected?view.el:mountDeployment234(snap);
}
function closeDeployment234(snap){
 const view=deployments234.get(snap);
 if(view?.status?.isConnected)view.el.hidden=true;
 deployments234.delete(snap);
}
function deploymentNote234(snap,text){
 const st=deployments234.get(snap)?.status;
 if(st?.isConnected)st.textContent=text;
}
function prepareDeployment234(snap){
 const view=deployments234.get(snap);
 if(!view)return mobilePrepareSnapshot177(snap);
 // Both the special-model gate and the generic offline gate prepare this snapshot.
 // Reuse only this exact local deployment's in-flight work, including every FX hook.
 return view.work||=view.paint.then(()=>{
  if(local23!==view.match||LAN.token){closeDeployment234(snap);return;}
  return mobilePrepareSnapshot177(snap);
 });
}
${base}`);
 const gate='const deployBase=offlineDeploy81;offlineDeploy81=function(snap,done){';
 swap(gate,gate+'openDeployment234(snap);');
 swap('async function prepareModels(s){if(RESOURCE_ON_DEMAND197)await mobilePrepareSnapshot177(s);',
      'async function prepareModels(s){if(RESOURCE_ON_DEMAND197)await prepareDeployment234(s);');
 swap('return deployBase.call(this,snap,done);}).catch(error=>{L.error=',
      'return deployBase.call(this,snap,done);closeDeployment234(snap);}).catch(error=>{closeDeployment234(snap);if(local23===match&&LAN.id===id&&!LAN.token){local23=null;LAN.active=false;mobileError177(error);}L.error=');
 swap('mobilePrepareSnapshot177(snap).then(()=>{MOBILE177.waiting=false;',
      'prepareDeployment234(snap).then(()=>{MOBILE177.waiting=false;');
 swap('if(local23!==match||LAN.id!==actor||LAN.token)return;return deploy(snap,',
      'if(local23!==match||LAN.id!==actor||LAN.token)return closeDeployment234(snap);return deploy(snap,');
 swap('}).catch(error=>{MOBILE177.waiting=false;if(el)delete el.dataset.mobilePreparing177;',
      '}).catch(error=>{closeDeployment234(snap);MOBILE177.waiting=false;if(el)delete el.dataset.mobilePreparing177;');
 swap("mobileStage177('roster models preparing');for(const h of mobileSnapshotHeroes177(s))await mobileEnsureHero177(h);",
      `mobileStage177('roster models preparing');
 const roster234=mobileSnapshotHeroes177(s);
 const audio234=async()=>{for(const h of roster234)await mobilePrepareAudioHero177(h);};
 // Independent serial audio queue can run while the model queue advances.
 const sound234=deployments234.has(s)&&audioCtx?audio234():null;
 let ready234=0;
 deploymentNote234(s,'正在准备干员与特效 0 / '+roster234.length);
 for(const h of roster234){
  await mobileEnsureHero177(h);
  deploymentNote234(s,'正在准备干员与特效 '+(++ready234)+' / '+roster234.length);
 }
 deploymentNote234(s,'正在准备战场单位');`);
 swap("if(audioCtx){mobileStage177('roster audio preparing');for(const h of mobileSnapshotHeroes177(s))await mobilePrepareAudioHero177(h);}",
      `if(audioCtx){mobileStage177('roster audio preparing');deploymentNote234(s,'正在准备战斗音效');await (sound234||audio234());}
 deploymentNote234(s,'正在校验战场资源');`);
 // TextureLoader already signals completion. Serial mobile FX otherwise cost at least
 // 25 ms for every texture regardless of how fast local decoding completed.
 for(const source of ['MLYNAR32.tex[name]','SKILL_VFX_TEXTURES[k]','ORIGINAL_FX10.tex[name]']){
  swap('.load('+source+',undefined,undefined,RESOURCE_ON_DEMAND197?()=>{t.userData.resourceError177=true;}:undefined)',
       '.load('+source+',RESOURCE_ON_DEMAND197?textureLoaded234:undefined,undefined,RESOURCE_ON_DEMAND197?()=>{t.userData.resourceError177=true;textureLoaded234(t);}:undefined)');
 }
 const textureStart=runtime.indexOf('function mobileTextureReady177(t){');
 const textureEnd=runtime.indexOf('function mobileFxRoots177(h){',textureStart);
 if(textureStart<0||textureEnd<=textureStart||textureEnd-textureStart>800)throw Error('Texture readiness handler changed');
 swap(runtime.slice(textureStart,textureEnd),`
const textureWatchers234=new WeakMap();
function textureLoaded234(t){textureWatchers234.get(t)?.forEach(wake=>wake());}
function mobileTextureReady177(t){
 if(!t||t.image?.width)return Promise.resolve(t);
 if(t.userData?.resourceError177)return Promise.reject(Error('特效贴图加载失败'));
 return new Promise((resolve,reject)=>{
  // Other skin loaders can insert a texture into the same cache. Keep the original
  // readiness fallback for those and support multiple references to one texture.
  const watchers=textureWatchers234.get(t)||new Set();
  textureWatchers234.set(t,watchers);
  const started=Date.now();
  let timer;
  const finish=()=>{
   clearTimeout(timer);
   if(!t.image?.width&&!t.userData?.resourceError177&&Date.now()-started<=30000){
    timer=setTimeout(finish,25);
    return;
   }
   watchers.delete(finish);
   if(t.image?.width)resolve(t);
   else reject(Error(t.userData?.resourceError177?'特效贴图加载失败':'特效贴图加载超时'));
  };
  watchers.add(finish);
  finish();
 });
}
`);
 swap("const covered=()=>!LAN.active&&(S.pending||document.getElementById('draftPanel149s')?.hidden===false);",
      "const covered=()=>!LAN.active&&(S.pending||document.getElementById('draftPanel149s')?.hidden===false||document.getElementById('matchDeployment')?.hidden===false);");
 return runtime;
}
module.exports={patchTransition};

