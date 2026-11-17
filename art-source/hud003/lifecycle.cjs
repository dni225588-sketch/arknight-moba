'use strict';
// HUD-003. Add a lifecycle gate without changing any rank, combat or FX rule.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* HUD003_COMBAT_STAGE_BEGIN */',END='/* HUD003_COMBAT_STAGE_END */';
const ANCHOR=" function pt(e){const r=mapCanvas.getBoundingClientRect(),ndc=new THREE.Vector2";
const OLD="enabled=!!(LAN.active&&(local23||LAN.room?.phase==='playing')&&LAN.me?.hero==='talulah');document.documentElement.classList.toggle('talulah-preview-active',enabled);renderHud();draw();";
const NEXT="const combatStage003=combatReady003();document.documentElement.classList.toggle('hud003-noncombat',!combatStage003);const nextEnabled003=combatStage003&&LAN.me?.hero==='talulah';if(enabled&&!nextEnabled003)adapter.cancel();enabled=!!nextEnabled003;document.documentElement.classList.toggle('talulah-preview-active',enabled);renderHud();draw();";
function combatReady003(){
 if(!LAN.active||(!local23&&LAN.room?.phase!=='playing')||window.__LOAD_UI?.blocking)return false;
 if(window.__HUD003_SHARED?.displayBlocked?.())return false;
 const select=document.getElementById('select'),deployment=document.getElementById('matchDeployment'),lobby=document.getElementById('lanPanel');
 return !(select&&select.style.display==='flex'||deployment&&!deployment.hidden||lobby&&!lobby.hidden);
}
// Replay has no local Match/playing room. Preserve its ordinary read-only HUD;
// shared-input still rejects skill commands there. Talulah's old live-only
// adapter remains hidden, matching the released replay behavior.
const CSS='html.hud003-noncombat #talulah202-preview-hud,html.hud003-noncombat #talulah202-preview-aim,html.hud003-noncombat:not(.replaying165) .dockSkills,html.hud003-noncombat:not(.replaying165) .tacticalSkills,html.hud003-noncombat:not(.replaying165) #mobileControls149o .mobileSkill149o,html.hud003-noncombat:not(.replaying165) #mobileControls149o .mobileLearn149o{visibility:hidden!important;pointer-events:none!important}';
const CODE=`${combatReady003.toString()}
 const lifecycleStyle003=document.createElement('style');lifecycleStyle003.id='hud003Lifecycle';lifecycleStyle003.textContent=${JSON.stringify(CSS)};document.head.appendChild(lifecycleStyle003);
 document.documentElement.classList.toggle('hud003-noncombat',!combatReady003());
 for(const action003 of ['activate','key','confirm','point']){const prior003=adapter[action003];adapter[action003]=function(){if(!combatReady003()||window.__HUD003_SHARED?.blocked?.()){if(adapter.pending)adapter.cancel();return action003==='key'&&Object.values(adapter.bindings).includes(arguments[0]);}return prior003.apply(this,arguments);};}
 window.__HUD003_STAGE=Object.freeze({inspect:()=>({ready:combatReady003(),enabled,pending:adapter.pending,loading:!!window.__LOAD_UI?.blocking,deployment:!!document.getElementById('matchDeployment')&&!document.getElementById('matchDeployment').hidden})});`;
const BLOCK='\n'+BEGIN+'\n'+CODE+'\n'+END+'\n';
const LEARN="const learn=()=>{const i=action==='q'?0:action==='w'?1:2;if(!canLearn(i))return;";
const LEARN_GATED="const learn=()=>{const i=action==='q'?0:action==='w'?1:2;if(!combatReady003()||!canLearn(i))return;";
function once(s,a,b){assert.equal(s.split(a).length,2,'Missing/duplicate lifecycle anchor: '+a.slice(0,90));return s.replace(a,b);}
function stripRuntime(source){if(!source.includes(BEGIN)){assert(!source.includes(END)&&!source.includes(NEXT)&&!source.includes(LEARN_GATED),'Orphan lifecycle patch');return source;}let s=once(source,BLOCK,'');s=once(s,NEXT,OLD);s=once(s,LEARN_GATED,LEARN);assert(!s.includes(BEGIN)&&!s.includes(END));return s;}
function patchRuntime(source){const base=stripRuntime(source);let s=once(base,ANCHOR,BLOCK+ANCHOR);s=once(s,OLD,NEXT);s=once(s,LEARN,LEARN_GATED);new vm.Script(s,{filename:'hud003-lifecycle.js'});assert.equal(stripRuntime(s),base,'Lifecycle must reverse exactly');return s;}
module.exports={BEGIN,END,OLD,NEXT,BLOCK,CSS,CODE,combatReady003,patchRuntime,stripRuntime};
