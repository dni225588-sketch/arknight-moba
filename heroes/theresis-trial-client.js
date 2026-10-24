/* THERESIS_TRIAL_CLIENT_BEGIN */
(function theresisTrialClient(){
 'use strict';
 const SAVE='ark-theresis-trial-v1',ENTRY='theresisTrialEntry',MAP_ID='prts-duel149h';
 let session=null,pending=false,lastMessage='';
 const DEBUG_UI='#console,#practiceToggle6,#practiceTools6,#practiceTools149,#settings21Debug,[data-tab21="debug"],#settings21DbgReset,#trainingEntry176,#trainingToggle176,#trainingPanel176,#qa147,#qa149k,#bagpipePreview171';
 const DEBUG_ACTIONS=DEBUG_UI+',[data-practice],[data-training-action],[data-dbg],[data-speed21],[data-bpf]';
 const hiddenDebug=new Map(),guardedFunctions=new WeakSet();
 function trialActive(){return local23?.c?.theresisTrial?.enabled===true;}
 function denyDebug(){notice('试炼中禁用游戏控制台和调试功能');return false;}
 function closeTrialConsole(){
  if(typeof consoleOpen!=='undefined')consoleOpen=false;
  if(typeof consoleEl!=='undefined'&&consoleEl)consoleEl.style.display='none';
  if(typeof godMode!=='undefined')godMode=false;
  if(typeof DEV101!=='undefined')for(const k of ['god','nocd','mana','freeze'])DEV101.state[k]=false;
 }
 function debugUi(){
  if(trialActive()){
   closeTrialConsole();
   for(const el of document.querySelectorAll(DEBUG_UI)){if(!hiddenDebug.has(el))hiddenDebug.set(el,{hidden:el.hidden,disabled:el.disabled});el.hidden=true;if('disabled'in el)el.disabled=true;}
  }else{for(const [el,v]of hiddenDebug){el.hidden=v.hidden;if('disabled'in el)el.disabled=v.disabled;}hiddenDebug.clear();}
 }
 function guardApi(api,names){
  if(!api||typeof api!=='object')return;
  for(const name of names||Object.keys(api)){const fn=Object.getOwnPropertyDescriptor(api,name)?.value;if(typeof fn!=='function'||guardedFunctions.has(fn))continue;
   const guard=function(){if(trialActive())return denyDebug();return fn.apply(this,arguments);};guardedFunctions.add(guard);try{api[name]=guard;}catch{}
  }
 }
 // Old test interfaces keep references to functions captured before this installer.
 // Guard those references as well as the current UI functions.
 for(const name of Object.getOwnPropertyNames(window))if(name.startsWith('__')){
  const api=Object.getOwnPropertyDescriptor(window,name)?.value;if(api&&typeof api==='object')guardApi(api.test);
 }
 for(const name of ['__ARKDBG','__FX30','__SKILLFXTEST','__TACTICALUITEST','__BAGPIPE_PREVIEW'])guardApi(window[name]);
 guardApi(window.__V23,['start']);guardApi(window.__ARK21,['setDebug','resetDebug']);guardApi(window.__BALANCE149k,['open']);guardApi(window.__TRAINING176_UI,['start','command','run','open']);
 if(typeof DEV101!=='undefined'){
  guardApi(DEV101,['send','toggleSandbox']);const refresh=DEV101.refresh,close=DEV101.closeAll;
  DEV101.refresh=function(){if(trialActive()){closeTrialConsole();return false;}return refresh.apply(this,arguments);};
  DEV101.closeAll=function(){if(trialActive()){closeTrialConsole();return false;}return close.apply(this,arguments);};
 }
 if(typeof toggleConsole==='function'){const base=toggleConsole;toggleConsole=function(){if(trialActive()){closeTrialConsole();return denyDebug();}return base.apply(this,arguments);};}
 if(typeof buildConsole==='function'){const base=buildConsole;buildConsole=function(){if(trialActive()){closeTrialConsole();return false;}return base.apply(this,arguments);};}
 if(typeof practiceMount6==='function'){const base=practiceMount6;practiceMount6=function(){if(trialActive())return false;return base.apply(this,arguments);};}
 if(typeof practiceRevive6==='function'){const base=practiceRevive6;practiceRevive6=function(){if(trialActive())return denyDebug();return base.apply(this,arguments);};}
 if(typeof dbgSet21==='function'){const base=dbgSet21;dbgSet21=function(){if(trialActive())return denyDebug();return base.apply(this,arguments);};}
 if(typeof dbgReset21==='function'){const base=dbgReset21;dbgReset21=function(){if(trialActive())return denyDebug();return base.apply(this,arguments);};}
 if(typeof dbgSkill21==='function'){const base=dbgSkill21;dbgSkill21=function(i,v){if(trialActive())return 1;return base.apply(this,arguments);};}
 if(typeof dbgGet21==='function'){const base=dbgGet21;dbgGet21=function(){if(trialActive())return 1;return base.apply(this,arguments);};}
 if(typeof dbgMul21==='function'){const base=dbgMul21;dbgMul21=function(){if(trialActive())return 1;return base.apply(this,arguments);};}
 if(typeof settingsOpen21==='function'){const base=settingsOpen21;settingsOpen21=function(tab){if(trialActive()&&(tab==='debug'||!tab&&settingsTab21==='debug')){notice('试炼中禁用数值校准');tab='general';}const out=base.call(this,tab);debugUi();return out;};}
 if(typeof settingsRender21==='function'){const base=settingsRender21;settingsRender21=function(){if(trialActive()&&settingsTab21==='debug')settingsTab21='general';const out=base.apply(this,arguments);debugUi();return out;};}
 window.addEventListener('keydown',e=>{
  if(!trialActive())return;
  const hotkey=e.key==='*'||e.code==='NumpadMultiply'||e.code==='Digit8'&&e.shiftKey||typeof actionKey21==='function'&&e.code===actionKey21('console');
  if(hotkey){e.preventDefault();e.stopImmediatePropagation();closeTrialConsole();denyDebug();}
 },true);
 // Window capture runs before the legacy document capture practice handler,
 // whose XP/gold/revive buttons otherwise mutate Match directly.
 for(const type of ['click','pointerdown','change','input'])window.addEventListener(type,e=>{if(trialActive()&&e.target?.closest?.(DEBUG_ACTIONS)){e.preventDefault();e.stopImmediatePropagation();denyDebug();}},true);
 function unlocked(){try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');return s?.version===1&&s.unlocked===true;}catch{return false;}}
 function notice(s){lastMessage=s;try{tacticalNotice(s);}catch{}}
 function metadata(){if(HEROES.theresis){HEROES.theresis.lockedByDefault=true;HEROES.theresis.excludeFromAIPool=true;HEROES.theresis.trialUnlocked=unlocked();}}
 function status(){const m=session?.match,s=m?.theresisTrialState;return {version:1,active:!!m&&local23===m,consoleDisabled:trialActive(),phase:pending?'deployment':m&&local23===m?(m.result?'ended':'playing'):'menu',unlocked:unlocked(),matchId:s?.matchId||null,time:m?.t||0,winner:m?.result||null,completion:s?.completed?JSON.parse(JSON.stringify(s.completed)):null,nextChestAt:s?.nextAt||120,rewards:JSON.parse(JSON.stringify(s?.rewards||{})),slots:JSON.parse(JSON.stringify(s?.slots||[])),lastMessage};}
 function grantFromMatch(){
  const m=session?.match;if(!m||local23!==m||session.aborted||LAN.token||m.c.training176||m.c.devSandbox)return;
  const s=m.theresisTrialState,c=s?.completed,base=m.units.find(u=>u.id==='baseE'&&u.kind==='base'&&u.team==='E');
  if(!c||s.invalidated||c.source!=='baseDeath'||c.matchId!==session.id||c.playerId!=='local23'||m.result!=='A'||base?.alive!==false||base.hp>0||!m.events.some(e=>e.id===c.endEventId&&e.type==='end'&&e.winner==='A'))return;
  if(unlocked())return;
  try{localStorage.setItem(SAVE,JSON.stringify({version:1,unlocked:true,matchId:c.matchId,completedAt:new Date().toISOString()}));metadata();notice('试炼完成：特雷西斯已永久解锁');mount();window.dispatchEvent(new CustomEvent('theresisUnlocked'));}catch{notice('已通过试炼，但本机存档写入失败，请允许本地存储');}
 }
 function start(){
  if(pending||local23||LAN.active||LAN.token||LAN.room||window.__REPLAY165?.active){notice('请先回到主菜单，再开始试炼');return false;}
  const chosen=selHeroKey,h=HEROES[chosen];if(!h||chosen==='theresis'||h.previewOnly||h.disabled||['weedy','texas2','amiya'].includes(chosen)){notice('请选择已解锁的可用干员参加试炼');return false;}
  if(MAP.id!==MAP_ID){const u=new URL(location.href);u.searchParams.set('map',MAP_ID);u.searchParams.set('hero',chosen);u.searchParams.set('theresisTrial','1');u.searchParams.set('draft149s','skip');for(const k of ['lan','training176','dbg','demo'])u.searchParams.delete(k);try{sessionStorage.setItem('ark-loadout17',JSON.stringify(summons));}catch{}location.assign(u.href);return true;}
  const rules=CORE23.TheresisTrial;if(!rules||!HEROES.theresis){notice('特雷西斯试炼资源尚未载入');return false;}
  const id='theresis-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),c=rules.createTheresisTrialConfig(window.__EXPANSION.config(),{playerId:'local23',matchId:id});
  const seats=[{id:'local23',team:'A',hero:chosen,name:'博士',bot:false,connected:true,summons:summons.slice()},{id:'theresis-trial-ai',team:'E',hero:'theresis',name:'AI · 特雷西斯',bot:true,connected:false,summons:['flash','heal']}];
  rules.validateTheresisTrialRoster(c,seats);const m=new CORE23.Match(c,seats,{fillAI:false});
  session={id,match:m,aborted:false};local23=m;acc23=0;LAN.active=false;LAN.token=null;LAN.room=null;LAN.id='local23';LAN.lastEvent=0;LAN.lastRx=performance.now();
  closeTrialConsole();debugUi();m.tick(.001);const snap=m.snapshot('A');LAN.snapshot=snap;pending=true;
  try{attachOfflineReplay165(m);}catch{}
  offlineDeploy81(snap,()=>{if(local23!==m||session?.aborted){pending=false;return;}initializing23=true;try{lanStartView(m.snapshot('A'));}finally{initializing23=false;}pending=false;gameSpeed=1;syncLocal23();});
  notice('试炼：摧毁敌方水晶即可解锁特雷西斯');return true;
 }
 function mount(){
  if(!document.getElementById('theresisTrialEntryStyle189')){
   const style=document.createElement('style');style.id='theresisTrialEntryStyle189';
   style.textContent='#theresisTrialEntry{flex:0 0 auto;min-height:42px;padding:10px 14px;cursor:pointer;background:#d9deda;color:#263036;border:1px solid #747f7e;border-left:4px solid #b99c55;border-radius:0;font:700 14px/20px "Microsoft YaHei",sans-serif;white-space:nowrap;touch-action:manipulation}html.mobile149o #select .prtsSelectActions #theresisTrialEntry{display:flex!important;align-items:center;justify-content:center;order:4!important;flex:1 1 0!important;width:auto!important;min-width:0!important;height:48px!important;min-height:48px!important;max-height:48px!important;margin:0!important;padding:4px 6px!important;font-size:12px!important;line-height:16px!important;letter-spacing:0!important;background:var(--prep152-panel,#d9deda)!important;color:var(--prep152-ink,#263036)!important;white-space:normal!important}';
   document.head.appendChild(style);
  }
  metadata();const row=document.querySelector('#select .prtsSelectActions');if(row&&!document.getElementById(ENTRY)){const b=document.createElement('button');b.id=ENTRY;b.type='button';b.textContent='特雷西斯的试炼';b.title='已有干员对战AI特雷西斯，摧毁敌方水晶后永久解锁';b.onclick=start;row.insertBefore(b,document.getElementById('trainingEntry176')||document.getElementById('startBtn')||null);}
  for(const card of document.querySelectorAll('#select .heroCard')){const k=card.dataset.theresisKey||Object.keys(HEROES).find(k=>card.querySelector('.hcName')?.textContent===HEROES[k].name);if(k!=='theresis')continue;card.dataset.theresisKey=k;card.setAttribute('aria-disabled',unlocked()?'false':'true');card.classList.toggle('theresisLocked',!unlocked());let badge=card.querySelector('[data-theresis-lock]');if(!badge){badge=document.createElement('small');badge.dataset.theresisLock='1';card.appendChild(badge);}badge.textContent=unlocked()?'已解锁':'通关试炼解锁';}
 }
 const configBase=window.__EXPANSION.config;window.__EXPANSION.config=function(){const c=configBase.apply(this,arguments);c.theresisUnlocked=unlocked();if(c.heroes.theresis){Object.assign(c.heroes.theresis,{lockedByDefault:true,excludeFromAIPool:true,trialUnlocked:unlocked()});}return c;};
 const selectBase=selectHero;selectHero=function(key){if(key==='theresis'&&!unlocked()&&!window.__REPLAY165?.active){selHeroKey=hero?.key!=='theresis'?hero.key:'ulpian';notice('完成特雷西斯的试炼后解锁');return false;}if(session?.match===local23&&!initializing23){session.aborted=true;}const out=selectBase.apply(this,arguments);debugUi();return out;};
 const startBase=startLocal23;startLocal23=function(options={}){if(trialActive()&&options.training176)return denyDebug();if(selHeroKey==='theresis'&&!unlocked()){notice('完成特雷西斯的试炼后解锁');return false;}if(session){session.aborted=true;session=null;}const out=startBase.apply(this,arguments);debugUi();return out;};
 const buildBase=buildSelectPanel;buildSelectPanel=function(){const out=buildBase.apply(this,arguments);mount();return out;};
 const syncBase=lanSync;lanSync=function(snap){const out=syncBase.apply(this,arguments);debugUi();grantFromMatch();return out;};
 const frameBase=lanFrame;lanFrame=function(dt,now){if(trialActive()){gameSpeed=1;debugUi();}else if(hiddenDebug.size)debugUi();return frameBase.apply(this,arguments);};
 const levelBase=practiceLevel6;practiceLevel6=function(){if(trialActive()){notice('试炼使用正常升级规则');return false;}return levelBase.apply(this,arguments);};
 const cooldownBase=practiceCooldown6;practiceCooldown6=function(){if(trialActive()){notice('试炼不能重置冷却');return false;}return cooldownBase.apply(this,arguments);};
 if(typeof lanApi==='function'){const apiBase=lanApi;lanApi=function(action,body={}){if(['create','join','ready'].includes(action))body={...body,theresisTrialUnlocked:unlocked()};return apiBase.call(this,action,body);};}
 window.addEventListener('pagehide',()=>{if(session)session.aborted=true;});window.addEventListener('storage',e=>{if(e.key===SAVE)mount();});
 Object.defineProperty(window,'__THERESIS_TRIAL',{value:Object.freeze({start,state:status,unlocked}),configurable:true});
 if(!unlocked()&&selHeroKey==='theresis'&&!window.__REPLAY165?.active){selHeroKey='ulpian';selectBase('ulpian');buildSelectPanel();}
 // The shared hero-URL bootstrap deliberately leaves trial URLs to this
 // installer. Keep the marker while playing so Refresh starts this exact mode
 // again; the existing exit-to-home navigation removes the entire query.
 // The ordinary bootstrap also assigned selHeroKey. Its trial exclusion must
 // therefore restore the requested (already prepared) friendly hero here.
 mount();if(new URLSearchParams(location.search).get('theresisTrial')==='1'){
  const requested=new URLSearchParams(location.search).get('hero'),entry=HEROES[requested];
  if(entry&&requested!=='theresis'&&!entry.previewOnly&&!entry.disabled&&!['weedy','texas2','amiya','jian'].includes(requested))selHeroKey=requested;
  setTimeout(()=>{if(!local23&&!LAN.active)start();},0);
 }
})();
/* THERESIS_TRIAL_CLIENT_END */
