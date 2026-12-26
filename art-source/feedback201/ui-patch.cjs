'use strict';
// Feedback 2.0.1 -> 2.0.2: draft bans are not pick entitlements. All edits are
// local, exact and reversible; the formal 2.0.1 renderer/source remains intact.
const assert=require('node:assert/strict'),vm=require('node:vm');
const MARK='FEEDBACK201_UI_';
const seatCSS=`#draftPanel149s .draftSlotArt149s .feedbackSeatFrame201{display:block;position:absolute;inset:0;overflow:hidden}#draftPanel149s .draftSlotArt149s .feedbackSeatImage201{display:block;position:absolute;left:50%;top:28%;width:calc(100% * var(--seat-scale201));height:auto;max-width:none;max-height:none;object-fit:initial;transform:translate(var(--seat-x201),var(--seat-y201));pointer-events:none}#draftPanel149s .draftSlotArt149s .feedbackSeatFallback201{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}`;
const seatCode=`
 // Own nested image avoids the broadcast direct-child cover rule and generic
 // portraitImage19 left/top rule. Eye is anchored in this seat's art frame.
 const seatStyleFeedback201=document.createElement('style');seatStyleFeedback201.id='feedbackSeatStyle201';seatStyleFeedback201.textContent=${JSON.stringify(seatCSS)};document.head.appendChild(seatStyleFeedback201);
 function seatPortraitFeedback201(key,extra){const h=draftHero149x(key);if(!h||previewOnly149x(key))return portrait(key,extra);const p=PORTRAITS19[h.avatar||key];if(!p||!p.src||!p.w||!p.h||!p.eye||!p.face)return '<span class="portraitFrame19 draftPortrait149s"><span class="feedbackSeatFrame201">'+portraitImage19(h.avatar||key,esc(h.name)).replace('portraitImage19','feedbackSeatFallback201')+'</span></span>';const scale=p.w/p.face*.40*(p.weight||1),style='--seat-scale201:'+scale+';--seat-x201:'+(-p.eye[0]/p.w*100)+'%;--seat-y201:'+(-p.eye[1]/p.h*100)+'%';return '<span class="portraitFrame19 draftPortrait149s"><span class="feedbackSeatFrame201" style="'+style+'"><img class="feedbackSeatImage201" data-feedback-seat-hero201="'+esc(key)+'" src="'+esc(p.src)+'" alt="'+esc(h.name)+'" decoding="async"></span></span>';}
`;
const inputCode=`
 function visiblePanelFeedback201(id){const n=document.getElementById(id);if(!n)return false;const s=getComputedStyle(n);return s.display!=='none'&&s.visibility!=='hidden'&&n.getClientRects().length>0;}
 function editableFeedback201(n){return !!(n?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(n?.tagName||''));}
 function worldInputFeedback201(allowDead=false){return !!(enabled&&LAN.active&&LAN.me?.id===LAN.id&&(allowDead||LAN.me?.alive!==false)&&!LAN.spectator&&!LAN.replay&&!window.__REPLAY165?.active&&!gameResult&&!window.__LOAD_UI?.blocking&&!editableFeedback201(document.activeElement)&&!['costPanel147','matchBoard','settings21','lanPanel','draftPanel149s','matchDeployment'].some(visiblePanelFeedback201)&&!document.getElementById('shop')?.classList.contains('open'));}
 const activateFeedback201=adapter.activate,keyFeedback201=adapter.key,confirmFeedback201=adapter.confirm;
 adapter.activate=function(){if(!worldInputFeedback201()){adapter.cancel();return false;}return activateFeedback201.apply(this,arguments);};
 adapter.key=function(){if(!worldInputFeedback201()){adapter.cancel();return false;}return keyFeedback201.apply(this,arguments);};
 adapter.confirm=function(){if(!worldInputFeedback201()){adapter.cancel();return false;}return confirmFeedback201.apply(this,arguments);};
 function cancelModalAimFeedback201(){if(enabled&&adapter.pending&&!worldInputFeedback201()){adapter.cancel();g.clearRect(0,0,overlay.width,overlay.height);}}
 // A panel's target onclick has already run when these bubble listeners fire.
 // Cancel in that input turn even if a slow renderer has not drawn a new frame.
 window.addEventListener('click',cancelModalAimFeedback201);window.addEventListener('keyup',cancelModalAimFeedback201);
 const drawFeedback201=draw;
 draw=function(){if(!worldInputFeedback201()){adapter.cancel();g.clearRect(0,0,overlay.width,overlay.height);return;}return drawFeedback201.apply(this,arguments);};
 const renderFeedback201=renderHud;
 renderHud=function(){const result=renderFeedback201.apply(this,arguments);if(!enabled)return result;for(const action of ['q','w','extra','r']){const b=field.querySelector('[data-talulah-skill="'+action+'"]');if(!b)continue;const key=adapter.bindings[action]==='Space'?'空格':adapter.bindings[action].replace('Key',''),hint=action==='extra'?' · 自动成长，无需加点（Ctrl+E 说明）':' · Ctrl+'+key+' 升级';b.title+=hint;b.setAttribute('aria-label',b.title);const plus=b.parentElement.querySelector('.t202-plus');if(plus){plus.title='升级'+labels[action]+' · Ctrl+'+key;plus.setAttribute('aria-label',plus.title);}}return result;};
`;
const oldKey=" window.addEventListener('keydown',e=>{if(!enabled||e.isComposing||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;const bound=Object.values(adapter.bindings).includes(e.code),legacyW=currentScheme()==='prts'&&e.code==='KeyE'&&!bound;if(bound||legacyW){if(bound)adapter.key(e.code,e.repeat);e.preventDefault();e.stopImmediatePropagation();return}if(adapter.key(e.code,e.repeat)){e.preventDefault();e.stopImmediatePropagation();}},true);";
const newKey=` window.addEventListener('keydown',e=>{if(!enabled||e.isComposing||editableFeedback201(e.target))return;const action=Object.keys(adapter.bindings).find(k=>adapter.bindings[k]===e.code),bound=!!action;if(!worldInputFeedback201(bound&&e.ctrlKey&&!e.altKey&&!e.metaKey)){ adapter.cancel();if(bound){e.preventDefault();e.stopImmediatePropagation();}return;}if(bound&&(e.ctrlKey||e.altKey||e.metaKey)){adapter.cancel();if(e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat){if(action==='extra'){message='守护随角色等级自动成长，无需加点';notify21(message);}else skillTryLearn21(action==='q'?0:action==='w'?1:2);}e.preventDefault();e.stopImmediatePropagation();return;}if(bound){adapter.key(e.code,e.repeat);e.preventDefault();e.stopImmediatePropagation();return;}if(adapter.key(e.code,e.repeat)){e.preventDefault();e.stopImmediatePropagation();}},true);`;
function draftEdits(kind){const ref=kind==='server'?"require('./lan-core.cjs')":'CORE23';return[
 ['BAN_POOL',`const pool=${ref}.TheresisTrial.humanPool(options.heroes,options.seats).filter(h=>!previewOnly149x.includes(h));`,`const pickPoolFeedback201=${ref}.TheresisTrial.humanPool(options.heroes,options.seats).filter(h=>!previewOnly149x.includes(h));\n const banTheresisFeedback201=rawPool149x.includes('theresis')&&(Array.isArray(options.heroes)||!!options.heroes?.theresis)&&!options.heroes?.theresis?.disabled&&!options.heroes?.theresis?.previewOnly&&options.heroes?.theresis?.implemented!==false;\n const pool=pickPoolFeedback201.slice();if(banTheresisFeedback201&&!pool.includes('theresis'))pool.push('theresis');`],
 ['MIN_POOL','if(pool.length<seats.length+banCount*2)', 'if(pickPoolFeedback201.length<seats.length+banCount*2)'],
 ['PICK_AVAILABLE','const available=()=>pool.filter(h=>!bans.A.includes(h)&&!bans.E.includes(h)&&!picks.A.includes(h)&&!picks.E.includes(h));',"const available=()=>pool.filter(h=>!bans.A.includes(h)&&!bans.E.includes(h)&&!picks.A.includes(h)&&!picks.E.includes(h)&&(h!=='theresis'||current()?.kind==='ban'||(!seats.find(s=>s.id===current()?.seatId)?.bot&&seats.find(s=>s.id===current()?.seatId)?.theresisTrialUnlocked===true)));"],
 ['AUTO_BAN','const free=available();',"const free=available().filter(h=>turn.kind!=='ban'||pickPoolFeedback201.includes(h));"]
 ];}
const clientEdits=[
 ['SEAT_HELPER',' function renderTeam(team){renderLane163();',seatCode+' function renderTeam(team){renderLane163();'],
 ['SEAT_CALL',"portrait(key,String(index+1).padStart(2,'0'))", "seatPortraitFeedback201(key,String(index+1).padStart(2,'0'))"],
 ['BAN_LABEL',"label=key==='amiya'?'暂时禁用 · 适配维护':preview?'待实装 · 默认禁用':banned?'已禁用':locked?'已选择':'可选择';","label=key==='amiya'?'暂时禁用 · 适配维护':preview?'待实装 · 默认禁用':banned?'已禁用':locked?'已选择':state.phase==='ban'?'可禁用':key==='theresis'&&!available?'试炼未解锁':'可选择';"],
 ['WORLD_CONTEXT',' function pt(e){const r=mapCanvas.getBoundingClientRect(),ndc=new THREE.Vector2',inputCode+' function pt(e){const r=mapCanvas.getBoundingClientRect(),ndc=new THREE.Vector2'],
 ['HOTKEYS',oldKey,newKey]
];
function edits(kind){return [...draftEdits(kind),...(kind==='runtime'?clientEdits:[])];}
function marker(k,end=false){return '/* '+MARK+k+(end?'_END':'_BEGIN')+' */';}
function strip(s,kind){for(const [key,old]of edits(kind)){const a=s.indexOf(marker(key));if(a<0){assert(!s.includes(marker(key,true)),'Orphan '+key);continue;}const b=s.indexOf(marker(key,true),a);assert(b>=0&&s.indexOf(marker(key),a+1)<0,'Broken '+key);s=s.slice(0,a)+old+s.slice(b+marker(key,true).length);}return s;}
function patch(s,kind){const original=strip(s,kind);s=original;for(const [key,old,next]of edits(kind)){const a=s.indexOf(old);assert(a>=0&&s.indexOf(old,a+old.length)<0,'Missing/ambiguous '+key+' '+kind);s=s.slice(0,a)+marker(key)+next+marker(key,true)+s.slice(a+old.length);}new vm.Script(s,{filename:'feedback201-ui-'+kind+'.js'});assert.equal(strip(s,kind),original,'Non-reversible '+kind);return s;}
module.exports={patchRuntime:s=>patch(s,'runtime'),stripRuntime:s=>strip(s,'runtime'),patchServer:s=>patch(s,'server'),stripServer:s=>strip(s,'server'),seatCSS};
