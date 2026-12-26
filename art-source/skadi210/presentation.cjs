'use strict';
const assert = require('node:assert/strict');
const meta = require('./metadata.json');
const rigs = require('./rigs.json');
const fx = require('./fx.json');

function register(source) {
  window.__SKADI210_ASSETS = source;
  const h = HEROES.skadi, art = source.heroes.skadi;
  const rig = source.rigs[h.battleModel];
  art.mounts = rig.mounts;
  AVATARS.skadi = art.avatar;
  h.avatar = 'skadi';
  h.icons = art.icons.slice();
  h.atkAnim = rig.attack;
  h.atkEnd = rig.duration;
  ['Attack_Begin','Attack','Idle'].forEach((animation,i) => {
    h.skills[i].anim = h.skills[i].animation = animation;
  });
}

function loadRigs() {
  const data = window.__SKADI210_ASSETS;
  const inflight = new Map();
  Object.assign(MODELS,data.models);
  function calibrate(key,model) {
    if (model.skadi210) return model;
    const r=data.rigs[key], chen=MODEL_HEIGHT153.chen;
    assertAnimation(model.data,r.animation);
    const scale=chen.height*chen.scale/r.height;
    const measurement = {height:r.height,scale,bottom:r.bottom,centerX:r.centerX,expansion1517:true,skadi210:true};
    MODEL_HEIGHT153[key]=model.height153=measurement;
    Object.assign(model,{scale,bottom:r.bottom,centerX:r.centerX,skadi210:true});
    delete model.scaleCorrection149;
    return model;
  }
  function assertAnimation(skeleton,animation) {
    if(!skeleton.findAnimation(animation)) throw Error('斯卡蒂缺少原版动作 '+animation);
  }
  async function nativeModel(key) {
    if (!Object.hasOwn(data.models,key)) throw Error('未知斯卡蒂模型 '+key);
    if (models[key]) return calibrate(key,models[key]);
    if (!inflight.has(key)) {
      const pending=loadModel(MODELS[key]).then(m=>models[key]=calibrate(key,m));
      inflight.set(key,pending);
      pending.then(()=>inflight.delete(key),()=>inflight.delete(key));
    }
    return inflight.get(key);
  }
  const previous=mobileLegacyHero177;
  mobileLegacyHero177 = async function(key) {
    if(key!=='skadi') return previous.apply(this,arguments);
    await Promise.all([nativeModel(HEROES.skadi.battleModel),nativeModel(HEROES.skadi.walkModel)]);
  };
  window.__SKADI210_PRESENTATION = Object.freeze({loadModel:nativeModel});
}

function registerPortrait() {
  const src=window.__SKADI210_ASSETS.heroes.skadi, key='skadi';
  // On the original 2048 square her eyes are just left of center. The whale's
  // eye and silhouette remain above her right shoulder.
  const eye=[.48,.39], bp={portrait:MOBILE_BOOT177?src.mobile:src.pc,portraitPosition:'48% 30%',
    portraitOpacity:.55,elite:2,eye,anchor:[.70,.20]};
  const release=window.__DRAFT_PRESENTATION_RELEASE201, deploy=window.__DEPLOYMENT_E2203;
  release.portraits[key]=bp;
  release.voices[key]=src.voice;
  DRAFT_PRESENTATION149V.heroes[key]={...DRAFT_PRESENTATION149V.heroes[key],portrait:bp.portrait,skin:'精英二',voice:src.voice};
  deploy.definitions[key]={elite:2,charId:src.charId,nativeCanvas:src.e2SourceSize,
    pc:src.pc,mobile:src.mobile,eye,faceTarget:{pc:[.49,.39],mobile:[.48,.40]},
    focus:{pc:[50,50,1.36],mobile:[50,50,1.20]}};
  deploy.bpDefinitions[key]=bp;
  const style=document.createElement('style');
  style.id='skadi210-mobile-lobby';
  style.textContent=`@media (orientation:landscape) and (max-height:540px) {
  html.champion23.mobile149o.mobile152 #lanPanel .roomSeat:has(img[data-portrait19="skadi"]) {
    grid-template-columns:min(40%, 54px) minmax(0,1fr)!important;
    grid-template-rows:minmax(0,1fr) 13px!important;
    gap:0!important;
  }
  html.champion23.mobile149o.mobile152 #lanPanel .roomSeat:has(img[data-portrait19="skadi"]) .seatArt {
    grid-column:1;grid-row:1 / -1;align-self:stretch;
  }
  html.champion23.mobile149o.mobile152 #lanPanel .roomSeat:has(img[data-portrait19="skadi"]) .seatCaption {
    grid-column:2;grid-row:1;align-self:stretch;display:flex;flex-flow:column;justify-content:center;overflow:hidden;
  }
  html.champion23.mobile149o.mobile152 #lanPanel .roomSeat:has(img[data-portrait19="skadi"]) .seatState {
    grid-column:2;grid-row:2;align-self:stretch;position:static!important;inset:auto!important;
    display:block;width:auto!important;min-height:0!important;margin:0!important;line-height:12px!important;
  }
  html.champion23.mobile149o.mobile152 #lanPanel .roomSeat:has(img[data-portrait19="skadi"]) .seatCaption strong { margin:0; }
  html.champion23.mobile149o.mobile152 #lanPanel .roomSeat:has(img[data-portrait19="skadi"]) .seatCaption span { display:block!important; }
  html.champion23.mobile149o.mobile152 #lanPanel .roomSeat:has(img[data-portrait19="skadi"]) :is(.hostBadge,.seatIndex){
    font-size:7px!important;line-height:9px!important;padding:0 2px!important;
  }
}`;
  document.head.appendChild(style);
}

const frameSource='if (!window.__TRIO209_ASSETS.heroes[artwork.dataset.hero]) return;';
const frameSkadi='if (!window.__TRIO209_ASSETS.heroes[artwork.dataset.hero] && artwork.dataset.hero !== "skadi") return;';
const framing=[
  [frameSource,frameSkadi],
  ["const size=narrow ? Math.min(bounds.width*.72,Math.max(160,span*4.1))",
   "const size=artwork.dataset.hero==='skadi' ? Math.min(bounds.width*(narrow?.60:.83),span*(narrow?2.55:2.15)) : narrow ? Math.min(bounds.width*.72,Math.max(160,span*4.1))"],
  ["const targetY=upper+span*(narrow?.45:.38);",
   "const targetY=upper+span*(artwork.dataset.hero==='skadi'?(narrow?.64:.53):(narrow?.45:.38));"]
];
const blocks = {
  ART:['const MAP_CATALOG17=','('+register.toString()+')('+JSON.stringify({...meta,rigs,fx})+');'],
  AVATARS:['Object.assign(AVATARS,OFFICIAL_AVATARS1511);','OFFICIAL_AVATARS1511.skadi=window.__SKADI210_ASSETS.heroes.skadi.avatar;'],
  MODELS:['const MODEL_HEIGHT153=','('+loadRigs.toString()+')();'],
  DRAFT:['window.__EXPANSION.ready=true;scoreInit();','('+registerPortrait.toString()+')();']
};
function stripRuntime(text) {
  for(const id of Object.keys(blocks)) {
    const start='\n/* SKADI210_ART_'+id+'_BEGIN */\n', end='\n/* SKADI210_ART_'+id+'_END */\n';
    if(!text.includes(start) && !text.includes(end)) continue;
    assert.equal(text.split(start).length,2);
    assert.equal(text.split(end).length,2);
    assert(text.indexOf(start)<text.indexOf(end));
    text=text.slice(0,text.indexOf(start))+text.slice(text.indexOf(end)+end.length);
  }
  for(const [before,after] of framing) text=text.replace(after,before);
  return text;
}
function patchRuntime(source) {
  let text=stripRuntime(source);
  for(const [before,after] of framing){
    assert.equal(text.split(before).length,2,'Shared BP face framing anchor');
    text=text.replace(before,after);
  }
  for(const [id,[anchor,code]] of Object.entries(blocks)) {
    assert.equal(text.split(anchor).length,2,'Skadi presentation anchor '+id);
    text=text.replace(anchor,()=>'\n/* SKADI210_ART_'+id+'_BEGIN */\n'+code+'\n/* SKADI210_ART_'+id+'_END */\n'+anchor);
  }
  assert.equal(stripRuntime(text),stripRuntime(source));
  return text;
}
module.exports={patchRuntime,stripRuntime};
