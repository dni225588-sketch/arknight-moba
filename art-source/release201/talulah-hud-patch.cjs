'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),{talulahHudState201}=require('./talulah-hud-state.cjs');
const MARKERS=['KEYS','VIEW'].map(k=>({begin:'/* RELEASE201_TALULAH_HUD_'+k+'_BEGIN */',end:'/* RELEASE201_TALULAH_HUD_'+k+'_END */'}));
const ANCHORS=[' const adapter=TalulahInput202.make({',' function pt(e){const r=mapCanvas.getBoundingClientRect(),ndc=new THREE.Vector2'];
function stripRuntime(s){for(const m of MARKERS){const a=s.indexOf(m.begin);if(a<0){assert(!s.includes(m.end),'Orphan HUD marker');continue;}const b=s.indexOf(m.end,a);assert(b>=0&&s.indexOf(m.begin,a+m.begin.length)<0,'Ambiguous HUD marker');assert(s[a-1]==='\n'&&s[b+m.end.length]==='\n','HUD boundaries changed');s=s.slice(0,a-1)+s.slice(b+m.end.length+1);}return s;}
function insert(s,i,code){const a=s.indexOf(ANCHORS[i]);assert(a>=0&&s.indexOf(ANCHORS[i],a+ANCHORS[i].length)<0,'Missing/duplicate Talulah HUD anchor');return s.slice(0,a)+'\n'+MARKERS[i].begin+'\n'+code+'\n'+MARKERS[i].end+'\n'+s.slice(a);}
const CSS=`#talulah202-preview-hud .t202-rank201{position:absolute;left:3px;bottom:3px;z-index:3;padding:0 2px;background:#071012ed;color:#fff6df;font:700 9px/12px sans-serif;pointer-events:none;white-space:nowrap}#talulah202-preview-hud .t202-skill{transition:none!important;animation:none!important}#talulah202-preview-hud .t202-skill[data-state201="unlearned"]{filter:grayscale(1) brightness(.62)!important;opacity:.75;border-color:#687a7c!important;cursor:not-allowed}#talulah202-preview-hud .t202-skill[data-state201="disabled"]{filter:grayscale(.8) brightness(.68)!important;border-color:#667374!important}#talulah202-preview-hud .t202-skill[data-cooldown201="true"]{filter:saturate(.55) brightness(.72);border-color:#6a7c82!important}#talulah202-preview-hud .t202-skill[data-active201="true"]{border-color:#efbf6d!important;box-shadow:inset 0 0 0 1px #efbf6d88}#talulah202-preview-hud .t202-skill[data-state201="aiming"]{border-color:#ffc473!important}#talulah202-preview-hud .t202-skill[data-state201="mana"]{filter:saturate(.45) brightness(.72);border-color:#5a819d!important}@media(max-height:550px),(pointer:coarse){#talulah202-preview-hud .t202-rank201{left:4px;bottom:13px;font-size:8px;line-height:10px;padding:0 1px}}`;
function patchRuntime(source){const original=stripRuntime(source);let s=insert(original,0,`// Four Talulah skills only. Ordinary three-slot operator bindings stay untouched.
 if(TalulahInput202.DEFAULTS.prts.w!=='Space'||TalulahInput202.DEFAULTS.lol.extra!=='KeyE')throw Error('Unexpected Talulah key contract');
 TalulahInput202.DEFAULTS.prts.extra='KeyE';`);
 const code=`${talulahHudState201.toString()}
 const hudStyle201=document.createElement('style');hudStyle201.id='talulahHudStyle201';hudStyle201.textContent=${JSON.stringify(CSS)};document.head.appendChild(hudStyle201);
 let hudWrites201=0;
 function state201(action){const i=action==='q'?0:action==='w'?1:2;return talulahHudState201(LAN.me,action,action!=='extra'&&canLearn(i),adapter.pending);}
 const activate201=adapter.activate,key201=adapter.key;
 adapter.activate=function(action){if(state201(action).disabled)return false;return activate201.apply(this,arguments);};
 adapter.key=function(code,repeat){const action=Object.keys(adapter.bindings).find(k=>adapter.bindings[k]===code);if(action&&state201(action).disabled)return true;return key201.apply(this,arguments);};
 const render201=renderHud;
 renderHud=function(){const result=render201.apply(this,arguments);if(!enabled)return result;
  for(const action of ['q','w','extra','r']){const b=field.querySelector('[data-talulah-skill="'+action+'"]');if(!b)continue;const s=state201(action),key=adapter.bindings[action]==='Space'?'空格':adapter.bindings[action].replace('Key','');
   let rank=b.querySelector('.t202-rank201');if(!rank){rank=document.createElement('span');rank.className='t202-rank201';b.appendChild(rank);hudWrites201++;}if(rank.textContent!==s.rankText){rank.textContent=s.rankText;hudWrites201++;}
   for(const [k,v]of Object.entries({state201:s.state,rank201:String(s.rank),active201:String(s.active),cooldown201:String(s.cooldown),autoRank201:String(s.automatic)}))if(b.dataset[k]!==v){b.dataset[k]=v;hudWrites201++;}
   if(b.disabled!==s.disabled){b.disabled=s.disabled;hudWrites201++;}const keyEl=b.querySelector('.t202-key');if(keyEl.textContent!==key)keyEl.textContent=key;
   const text=s.label+' · '+key+' · 等级 '+s.rankText+' · '+s.reason+(s.automatic?'（随角色等级成长）':'');b.title=text;b.setAttribute('aria-label',text);b.setAttribute('aria-disabled',String(s.disabled));const plus=b.parentElement.querySelector('.t202-plus');if(plus)plus.hidden=!s.upgradable;
  }return result;
 };
 window.__TALULAH_HUD_RELEASE201=Object.freeze({inspect:()=>({enabled,scheme:currentScheme(),bindings:adapter.bindings,writes:hudWrites201,skills:['q','w','extra','r'].map(state201)})});`;
 s=insert(s,1,code);new vm.Script(s,{filename:'release201-talulah-hud-runtime.js'});assert.equal(stripRuntime(s),original,'HUD patch must strip exactly');return s;}
module.exports={patchRuntime,stripRuntime,MARKERS,CSS};
