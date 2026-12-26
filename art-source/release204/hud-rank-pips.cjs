'use strict';
// HUD-002: restore the segmented rank strip beneath the independent four-skill
// controls. Read the existing authoritative state helper; never infer levels.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* RELEASE204_TALULAH_HUD_RANK_PIPS_BEGIN */';
const END='/* RELEASE204_TALULAH_HUD_RANK_PIPS_END */';
const ANCHOR=' function pt(e){const r=mapCanvas.getBoundingClientRect(),ndc=new THREE.Vector2';
const CSS=`
#talulah202-preview-hud{--t204-pip:var(--gold,#eac768)}
html.industrial20 #talulah202-preview-hud{--t204-pip:var(--signal20,#f0e724)}
html.champion23 #talulah202-preview-hud{--t204-pip:var(--prts-cyan,#38bcb6)}
#talulah202-preview-hud .t202-wrap{height:61px;overflow:visible}
#talulah202-preview-hud .t202-skill{height:55px}
#talulah202-preview-hud .t204-rank-pips{position:absolute;box-sizing:border-box;left:3px;right:3px;top:58px;height:3px;display:flex;gap:3px;pointer-events:none!important}
#talulah202-preview-hud .t204-rank-pips i{display:block;flex:1;min-width:0;height:100%;background:#344754;pointer-events:none!important;transition:none!important;animation:none!important}
#talulah202-preview-hud .t204-rank-pips i.on{background:var(--t204-pip)}
@media(max-height:550px),(pointer:coarse){
 #talulah202-preview-hud .t202-wrap{height:calc(61 * var(--t204-u))}
 #talulah202-preview-hud .t202-skill{height:100%}
 #talulah202-preview-hud .t204-rank-pips{left:50%;right:auto;top:calc(100% + 3px);width:calc(36 * var(--t204-u));height:3px;transform:translateX(-50%);gap:2px}
 #talulah202-preview-hud .t204-rank-pips i.on{background:var(--m151-hot,var(--t204-pip))}
}
`;
const CODE=` const rankStyle204=document.createElement('style');rankStyle204.id='talulahHudRankPips204';rankStyle204.textContent=${JSON.stringify(CSS)};document.head.appendChild(rankStyle204);
 let rankPipWrites204=0,rankPipCreated204=0;
 const renderRankPips204=renderHud;
 renderHud=function(){const result=renderRankPips204.apply(this,arguments);if(!enabled)return result;
  for(const action of ['q','w','extra','r']){const button=field.querySelector('[data-talulah-skill="'+action+'"]');if(!button)continue;const s=state201(action),wrap=button.parentElement;let pips=wrap.querySelector('.t204-rank-pips');
   if(!pips){pips=document.createElement('span');pips.className='t204-rank-pips';pips.setAttribute('role','img');wrap.appendChild(pips);rankPipCreated204++;}
   if(pips.dataset.max!==String(s.max)){while(pips.children.length>s.max)pips.lastElementChild.remove();while(pips.children.length<s.max){const i=document.createElement('i');i.setAttribute('aria-hidden','true');pips.appendChild(i);}pips.dataset.max=String(s.max);rankPipWrites204++;}
   if(pips.dataset.rank!==String(s.rank)){for(let i=0;i<pips.children.length;i++)pips.children[i].classList.toggle('on',i<s.rank);pips.dataset.rank=String(s.rank);pips.setAttribute('aria-label',s.label+'等级 '+s.rank+'/'+s.max);rankPipWrites204++;}
  }return result;
 };
 window.__TALULAH_HUD_RANK204=Object.freeze({inspect:()=>({writes:rankPipWrites204,created:rankPipCreated204,rows:[...field.querySelectorAll('.t204-rank-pips')].map(p=>({action:p.parentElement.querySelector('[data-talulah-skill]')?.dataset.talulahSkill,rank:Number(p.dataset.rank),max:Number(p.dataset.max),count:p.children.length,lit:p.querySelectorAll('i.on').length}))})});`;
const BLOCK='\n'+BEGIN+'\n'+CODE+'\n'+END+'\n';
function stripRuntime(source){assert.equal(typeof source,'string');if(!source.includes(BEGIN)){assert(!source.includes(END),'Orphan Talulah rank-pips marker');return source;}assert.equal(source.split(BLOCK).length,2,'Missing, modified or duplicate Talulah rank-pips block');const out=source.replace(BLOCK,'');assert(!out.includes(BEGIN)&&!out.includes(END),'Extra Talulah rank-pips marker');return out;}
function patchRuntime(source){const base=stripRuntime(source);assert.equal(base.split(ANCHOR).length,2,'Missing or duplicate Talulah overlay anchor');assert(base.includes('/* RELEASE204_TALULAH_HUD_SAFEAREA_END */')&&base.includes('/* RELEASE201_TALULAH_HUD_VIEW_END */'),'Existing layout, safearea and rank state helper are required');const out=base.replace(ANCHOR,BLOCK+ANCHOR);new vm.Script(out,{filename:'release204-talulah-hud-rank-pips.js'});assert.equal(stripRuntime(out),base,'Rank-pips layer must reverse exactly');return out;}
module.exports={BEGIN,END,ANCHOR,CSS,CODE,BLOCK,patchRuntime,stripRuntime};
