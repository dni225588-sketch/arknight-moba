'use strict';
// DEV-236-01. Local selection eligibility is separate from earned trial clears.
// No completion records, AI pools, per-command flags or trial rules are modified.
const assert=require('node:assert/strict');
function bossSettings236(){
  function busy236(){
    return !!(pending||local23||LAN.active||LAN.room||LAN.token||window.__DRAFT149S?.active||window.__REPLAY165?.active);
  }
  function paint236(){
    const btn=document.getElementById('bossDevToggle236');
    if(!btn)return;
    const on=bossDev236();
    btn.disabled=busy236();
    btn.setAttribute('aria-checked',String(on));
    btn.classList.toggle('on',on);
    btn.textContent=on?'已解锁全部 BOSS':'一键解锁所有 BOSS';
    const tip=document.getElementById('bossDevHint236');
    tip.textContent=btn.disabled?'返回编队后可切换。':on?'再次点击关闭，保留已通关的角色。':'仅本机生效，保留试炼进度。';
  }
  function refresh236(){
    paint236();
    if(busy236())return;
    metadata();
    if((selHeroKey==='duke234'&&!dukeTrialOpen234())||(selHeroKey==='theresis'&&!unlocked())){
      selHeroKey='ulpian';
      selectHero(selHeroKey);
      buildSelectPanel();
    }else mount();
  }
  function apply236(next){
    if(busy236()){paint236();return false}
    try{
      if(next)localStorage.setItem('ark-boss-dev-v1','1');
      else localStorage.removeItem('ark-boss-dev-v1');
      if(bossDev236()!==next)throw Error('storage');
    }catch{
      paint236();
      settingsTip21('开发模式保存失败，请检查本机存储权限。');
      return false;
    }
    refresh236();
    settingsTip21(next?'开发模式已开启，特雷西斯、血魔大君均可选择。':'开发模式已关闭，已恢复试炼解锁状态。');
    return true;
  }
  const render=settingsRenderGeneral21;
  settingsRenderGeneral21=function(){
    const result=render.apply(this,arguments),parent=document.getElementById('settings21General');
    if(!parent)return result;
    const row=document.createElement('div');
    row.className='st21row';row.id='bossDevRow236';
    row.innerHTML='<span id="bossDevLabel236">开发模式</span><span class="st21segwrap"><button type="button" class="st21seg" id="bossDevToggle236" role="switch" aria-labelledby="bossDevLabel236 bossDevToggle236" aria-describedby="bossDevHint236"></button></span><em id="bossDevHint236" aria-live="polite"></em>';
    parent.querySelector('#bossDevRow236')?.remove();
    parent.prepend(row);
    const btn=row.querySelector('button');
    btn.onclick=()=>apply236(!bossDev236());
    paint236();
    return result;
  };
  document.addEventListener('click',e=>{
    if(e.target?.closest?.('#settings21Reset')&&!busy236()&&bossDev236())apply236(false);
  });
  window.addEventListener('storage',e=>{
    if(e.key===null||e.key==='ark-boss-dev-v1')refresh236();
  });
}
const edits=[
  ['function dukeTrialOpen234(){', "function bossDev236(){try{return localStorage.getItem('ark-boss-dev-v1')==='1'}catch{return false}}\nfunction dukeTrialOpen234(){return bossDev236()||dukeEarned236()}\nfunction dukeEarned236(){"],
  ['c.theresisUnlocked=unlocked;c.dukeTrialUnlocked=dukeTrialOpen234();','unlocked=unlocked||bossDev236();c.theresisUnlocked=unlocked;c.dukeTrialUnlocked=dukeTrialOpen234();'],
  ['function unlocked(){try{const s=JSON.parse(localStorage.getItem(SAVE)', 'function unlocked(){return bossDev236()||theresisEarned236()}\n function theresisEarned236(){try{const s=JSON.parse(localStorage.getItem(SAVE)'],
  ['m.dukeInvalid234||dukeTrialOpen234())return;','m.dukeInvalid234||dukeEarned236())return;'],
  ['if(unlocked())return;\n  try{localStorage.setItem(SAVE,','if(theresisEarned236())return;\n  try{localStorage.setItem(SAVE,'],
  ['function roomHeroOptions(selected,team,room,exclude){return Object.values(HEROES).map(h=>{', "function roomHeroOptions(selected,team,room,exclude){return Object.values(HEROES).map(h=>{if(h.key==='theresis'&&!window.__THERESIS_TRIAL?.unlocked())return '<option value=\"theresis\" disabled>特雷西斯 · 通关试炼解锁</option>';"],
  ["Object.defineProperty(window,'__THERESIS_TRIAL',{value:Object.freeze({start,state:status,unlocked}),configurable:true});",
   "Object.defineProperty(window,'__THERESIS_TRIAL',{value:Object.freeze({start,state:status,unlocked}),configurable:true});\n("+bossSettings236.toString()+")();"]
];
module.exports=function patch(input){
  const original=input;
  for(const [a,b] of edits){
    assert.equal(input.split(a).length,2,'boss dev anchor '+a);
    input=input.replace(a,()=>b);
  }
  let check=input;
  for(const [a,b] of [...edits].reverse())check=check.replace(b,()=>a);
  assert.equal(check===original,true,'developer settings round-trip');
  return input;
};
