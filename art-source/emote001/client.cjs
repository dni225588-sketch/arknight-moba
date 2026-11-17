'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* EMOTE001_CLIENT_BEGIN */',END='/* EMOTE001_CLIENT_END */',ANCHOR='window.__EXPANSION.ready=true;scoreInit();';
const AIM_ANCHOR=' function pt(e){const r=mapCanvas.getBoundingClientRect(),ndc=new THREE.Vector2';
const AIM_BLOCK='\n/* EMOTE001_CANCEL_AIM_BEGIN */\n window.__EMOTE001_CANCEL_TALULAH_AIM=()=>adapter.cancel();\n/* EMOTE001_CANCEL_AIM_END */\n';
const CSS=`
#emote001-ui{--e-bg:#172b30f5;--e-text:#e2efeb;--e-line:#799d98;--e-accent:#a0f6d2;color:var(--e-text);font:12px/1.4 'Microsoft YaHei',sans-serif}
html.industrial20:not(.champion23) #emote001-ui{--e-bg:#e6eee9fa;--e-text:#203633;--e-line:#5f8178;--e-accent:#0c7b63}
html.champion23 #emote001-ui{--e-bg:#152c39f5;--e-text:#edf1e6;--e-line:#b8a767;--e-accent:#a5f4d3}
#emote001-button{position:fixed;z-index:250;right:18px;top:145px;width:48px;height:48px;box-sizing:border-box;border:1px solid var(--e-line);border-radius:5px;background:var(--e-bg);color:var(--e-text);display:grid;place-items:center;padding:2px;cursor:pointer;touch-action:manipulation;pointer-events:auto}
#emote001-button img{width:34px;height:34px;object-fit:contain;pointer-events:none}
#emote001-button .emote001-cd{position:absolute;right:1px;bottom:1px;min-width:12px;background:#0d1e24eb;color:#e0ffeb;font:bold 10px/13px sans-serif;text-align:center;pointer-events:none}
#emote001-button .emote001-cd:empty{display:none}
#emote001-button[aria-expanded=true]{border-color:var(--e-accent);box-shadow:0 0 0 1px var(--e-accent)}
#emote001-panel{position:fixed;right:18px;top:201px;width:246px;z-index:251;box-sizing:border-box;background:var(--e-bg);border:1px solid var(--e-line);border-top:2px solid var(--e-accent);padding:8px;color:var(--e-text);box-shadow:0 5px 22px #00141b88;pointer-events:auto}
#emote001-panel header{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:0 0 7px;font-size:12px}
#emote001-panel header button{width:24px;height:24px;border:0;background:transparent;color:var(--e-text);font:20px/20px sans-serif;cursor:pointer}
#emote001-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
#emote001-grid button{box-sizing:border-box;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;border:1px solid #537f7899;border-radius:5px;background:#10282c;color:#d3eee5;padding:4px 0;cursor:pointer;touch-action:manipulation;font:11px/15px 'Microsoft YaHei',sans-serif}
#emote001-grid button img{width:49px;height:49px;object-fit:contain;pointer-events:none}
#emote001-grid button:hover:not(:disabled),#emote001-grid button:focus-visible{border-color:#aeffdd;outline:1px solid #aeffdd}
#emote001-grid button:disabled{opacity:.48;cursor:default}
#emote001-status{display:block;min-height:15px;margin-top:6px;font-size:10px;opacity:.8}
#emote001-ui[hidden],#emote001-button[hidden],#emote001-panel[hidden]{display:none!important}
#emote001-bubbles{position:fixed;inset:0;z-index:85;overflow:hidden;pointer-events:none!important}
#emote001-bubbles .emote001-bubble{position:absolute;width:70px;height:70px;transform:translate(-50%,-100%);pointer-events:none!important;filter:drop-shadow(0 2px 3px #052d2280)}
#emote001-bubbles .emote001-bubble img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none!important}
@media(max-height:550px),(pointer:coarse){
 #emote001-button{right:calc(var(--m-safe-right,0px) + 79px);top:calc(var(--m-safe-top,0px) + 63px);width:44px;height:44px}
 #emote001-button img{width:32px;height:32px}
 #emote001-panel{right:calc(var(--m-safe-right,0px) + 156px);top:calc(var(--m-safe-top,0px) + clamp(52px,100vh - 336px,56px));width:324px;padding:4px;box-shadow:0 2px 10px #00141b55}
 #emote001-panel header,#emote001-status{display:none}
 #emote001-grid{grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
 #emote001-grid button{min-width:44px;min-height:44px;padding:1px 0;font-size:10px;line-height:12px}
 #emote001-grid button img{width:30px;height:30px}
 #emote001-bubbles .emote001-bubble{width:56px;height:56px}
}
`;
function installEmote001(spec){
 const style=document.createElement('style');style.id='emote001-style';style.textContent=spec.css;document.head.appendChild(style);
 const ui=document.createElement('aside');ui.id='emote001-ui';ui.hidden=true;
 const toggle=document.createElement('button');toggle.id='emote001-button';toggle.type='button';toggle.setAttribute('aria-label','表情');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','emote001-panel');
 const icon=document.createElement('img');icon.src=spec.items[0].runtimePath;icon.alt='';toggle.appendChild(icon);const badge=document.createElement('span');badge.className='emote001-cd';toggle.appendChild(badge);
 const panel=document.createElement('section');panel.id='emote001-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','选择表情');
 const header=document.createElement('header'),title=document.createElement('b');title.textContent='表情';const close=document.createElement('button');close.type='button';close.dataset.emote001Close='1';close.textContent='×';close.setAttribute('aria-label','关闭表情');header.append(title,close);
 const grid=document.createElement('div');grid.id='emote001-grid';const choices=[];
 for(const item of spec.items){const b=document.createElement('button');b.type='button';b.dataset.emote001Id=String(item.id);b.title=item.label;b.setAttribute('aria-label','发送表情：'+item.label);const img=document.createElement('img');img.src=item.runtimePath;img.alt='';const label=document.createElement('span');label.textContent=item.label;b.append(img,label);grid.appendChild(b);choices.push(b);}
 const status=document.createElement('small');status.id='emote001-status';status.setAttribute('role','status');panel.append(header,grid,status);ui.append(toggle,panel);document.body.appendChild(ui);
 const overlay=document.createElement('div');overlay.id='emote001-bubbles';overlay.setAttribute('aria-hidden','true');document.body.appendChild(overlay);
 const bubbles=new Map(),seen=new Set(),expired=new Map();let open=false,pending=false,disposed=false,frameId=0,lastScope=null,lastClock=0,requestGeneration=0,ackReadyAt=0,ackUntil=0,lastError='',lastStatus='',lastBadge='',lastTitle='',lastDisabled=null;
 const now=()=>Number(LAN.snapshot?.time)||0;
 function ready(){return !!(LAN.active&&LAN.me?.alive&&!gameResult&&!LAN.snapshot?.winner&&!window.__HUD003_SHARED?.blocked()&&!(MOBILE_BOOT177&&innerHeight>innerWidth)&&performance.now()-LAN.lastRx<=2500);}
 function cooldown(){return Math.max(0,Math.max(Number(LAN.me?.emote001ReadyAt)||0,performance.now()<ackUntil?ackReadyAt:0)-now());}
 function setOpen(value){open=!!value&&ready();panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open){stopAim();window.__EMOTE001_CANCEL_TALULAH_AIM?.();lastError='';}else if(ui.contains(document.activeElement))document.activeElement.blur();return open;}
 function clear(){for(const b of bubbles.values())b.node.remove();bubbles.clear();expired.clear();seen.clear();setOpen(false);pending=false;ackReadyAt=0;ackUntil=0;lastError='';requestGeneration++;}
 function send(id){if(!ready()||pending||cooldown()>.025||!Number.isInteger(id)||id<0||id>=6)return false;const generation=requestGeneration;pending=true;setOpen(false);Promise.resolve(lanCmd({type:'emote001',id})).then(reply=>{if(disposed||generation!==requestGeneration)return;const accepted=reply===true||reply?.accepted===true;if(accepted){ackReadyAt=now()+5;ackUntil=performance.now()+1000;}else lastError='暂时无法发送';}).catch(()=>{if(generation===requestGeneration)lastError='连接暂不可用';}).finally(()=>{if(generation===requestGeneration)pending=false;});return true;}
 toggle.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();setOpen(!open);toggle.blur();});close.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();setOpen(false);close.blur();});
 for(const b of choices)b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();send(Number(b.dataset.emote001Id));b.blur();});
 // Down/start belongs to this UI; release events must still reach the existing
 // global mouse/touch cleanup when a held attack or drag ends over the panel.
 for(const name of ['pointerdown','mousedown','touchstart','contextmenu'])ui.addEventListener(name,e=>{e.stopPropagation();if(name==='contextmenu')e.preventDefault();});
 window.addEventListener('pointerdown',e=>{if(open&&!ui.contains(e.target))setOpen(false);},true);
 window.addEventListener('keydown',e=>{if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable]'))return;if(e.code==='Escape'&&open){setOpen(false);e.preventDefault();e.stopImmediatePropagation();return;}if(e.code==='KeyM'&&!e.repeat&&!keyConflict21('KeyM',null)&&ready()){setOpen(!open);e.preventDefault();e.stopImmediatePropagation();}},true);
 window.addEventListener('blur',()=>setOpen(false));
 function displayReady(){if(!LAN.snapshot||gameResult||LAN.snapshot.winner||window.__LOAD_UI?.blocking)return false;if(window.__REPLAY165?.active)return true;const d=document.getElementById('matchDeployment'),select=document.getElementById('select'),lobby=document.getElementById('lanPanel');return !!(LAN.active&&performance.now()-LAN.lastRx<=2500&&(local23||LAN.room?.phase==='playing')&&!(d&&!d.hidden)&&!(select&&select.style.display==='flex')&&!(lobby&&!lobby.hidden));}
 function frame(){if(disposed)return;const time=now(),replaying=!!window.__REPLAY165?.active,scope=replaying?'replay:'+window.__REPLAY165.meta?.id:local23||((LAN.token&&LAN.room?.code)||null);if(scope!==lastScope||time<lastClock-.1){clear();lastScope=scope;}lastClock=time;const can=ready();if(ui.hidden===can)ui.hidden=!can;if(!can&&open)setOpen(false);const left=cooldown(),disabled=!can||pending||left>.025,label=left>.025?Math.ceil(left)+'s':'';if(label!==lastBadge){badge.textContent=label;lastBadge=label;}if(disabled!==lastDisabled){for(const b of choices)b.disabled=disabled;lastDisabled=disabled;}const hint=lastError||(pending?'正在发送…':left>.025?'冷却 '+Math.ceil(left)+' 秒':'显示 2.5 秒 · 冷却 5 秒');if(hint!==lastStatus){status.textContent=hint;lastStatus=hint;}const title=keyConflict21('KeyM',null)?'表情':'表情 · M';if(title!==lastTitle){toggle.title=title;lastTitle=title;}
  seen.clear();const wall=performance.now();if(displayReady())for(const u of LAN.snapshot.units||[]){const em=u.emote001;if(u.kind!=='hero'||!u.alive||u.visible===false||!em||!Number.isInteger(em.id)||em.id<0||em.id>=6||!(em.end>time)||em.start>time+.1)continue;const height=(u.barY||HEROES[u.hero]?.barY||8.2)*CHAR_SCALE,point=worldToScreen(u.x,height,u.z);if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<25||point.x>innerWidth-25||point.y<55||point.y>innerHeight+70)continue;const owner=String(u.id),key=String(em.seq);if(expired.get(owner)===key)continue;let b=bubbles.get(owner);if(!b||b.key!==key){if(b)b.node.remove();expired.delete(owner);const node=document.createElement('div');node.className='emote001-bubble';node.dataset.emote001Owner=owner;node.dataset.emote001Id=String(em.id);const image=document.createElement('img');image.src=spec.items[em.id].runtimePath;image.alt='';node.appendChild(image);overlay.appendChild(node);b={node,key,id:em.id,seq:em.seq,deadline:wall+Math.max(0,em.end-time)*1000+250};bubbles.set(owner,b);}if(!replaying&&wall>b.deadline){expired.set(owner,key);continue;}seen.add(owner);b.node.style.left=point.x.toFixed(1)+'px';b.node.style.top=(point.y-25).toFixed(1)+'px';b.node.style.opacity=String(Math.min(1,Math.max(0,(em.end-time)/.22)));}
  for(const[owner,b]of bubbles)if(!seen.has(owner)){b.node.remove();bubbles.delete(owner);}frameId=requestAnimationFrame(frame);
 }
 const previousClear=combatClear;combatClear=function(){clear();return previousClear.apply(this,arguments);};
 window.addEventListener('pagehide',()=>{disposed=true;cancelAnimationFrame(frameId);clear();ui.remove();overlay.remove();style.remove();},{once:true});
 window.__EMOTE001=Object.freeze({inspect:()=>({ready:ready(),open,cooldown:cooldown(),pending,clock:now(),bubbles:[...bubbles].map(([owner,b])=>({owner,id:b.id,seq:b.seq})),icons:spec.items.map(i=>({id:i.id,label:i.label,path:i.runtimePath})),scopeActive:!!lastScope})});
 frameId=requestAnimationFrame(frame);
}
function block(items){assert.equal(items.length,6);return'\n'+BEGIN+'\n('+installEmote001.toString()+')('+JSON.stringify({items:items.map(({id,label,runtimePath})=>({id,label,runtimePath})),css:CSS})+');\n'+END+'\n';}
function stripRuntime(source,items){if(!source.includes(BEGIN)){assert(!source.includes(END)&&!source.includes(AIM_BLOCK),'Orphan emote client layer');return source;}const b=block(items);assert.equal(source.split(b).length,2,'Changed/duplicate emote client layer');let s=source.replace(b,'');assert.equal(s.split(AIM_BLOCK).length,2,'Changed/duplicate emote aim bridge');s=s.replace(AIM_BLOCK,'');assert(!s.includes(BEGIN)&&!s.includes(END));return s;}
function patchRuntime(source,items){const base=stripRuntime(source,items);assert.equal(base.split(ANCHOR).length,2);assert.equal(base.split(AIM_ANCHOR).length,2);const out=base.replace(AIM_ANCHOR,AIM_BLOCK+AIM_ANCHOR).replace(ANCHOR,block(items)+ANCHOR);new vm.Script(out,{filename:'emote001-client.js'});assert.equal(stripRuntime(out,items),base);return out;}
module.exports={BEGIN,END,ANCHOR,CSS,installEmote001,block,patchRuntime,stripRuntime};
