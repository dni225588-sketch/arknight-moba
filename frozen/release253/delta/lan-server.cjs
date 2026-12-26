const AI_POOL167=(function aiPool167(){
 const roles=['top','jungle','mid','bot','support'],disabled=['weedy','amiya'];
 const lanes={top:['gladiia','ulpian','hsguma','mudrock','surtr','zuole','chen','nearl2','viviana','lee','skadi'],jungle:['texas2','gladiia','ines','mlynar','ascln','bagpipe','zuole','chen','viviana','ray','skadi'],mid:['logos','eyja','dionysus','wang','ceobe','gdglow','dusk','amiya','cqbw'],bot:['schwarz','exusiai','typhon','wisdel','cqbw','ceobe','ray'],support:['saria','haruka','silence2','mon3tr','swire2','wang','amiya','magallan','lee']};
 function eligible(heroes){return (Array.isArray(heroes)?heroes:Object.keys(heroes||{})).filter(h=>!disabled.includes(h)&&h!=='theresis'&&h!=='duke234'&&(Array.isArray(heroes)||heroes[h]&&heroes[h].previewOnly!==true&&heroes[h].implemented!==false&&heroes[h].disabled!==true&&heroes[h].excludeFromAIPool!==true));}
 function laneOf(hero){return roles.find(r=>lanes[r].includes(hero))||'mid';}
 function pool(heroes,role,free=null){const all=eligible(heroes).filter(h=>!free||free.includes(h));if(role==='duel')return all;const known=new Set(Object.values(lanes).flat()),choices=all.filter(h=>lanes[role]?.includes(h)||!known.has(h)&&laneOf(h)===role);return choices.length?choices:all;}
 function plannedRoles(heroes,seats,size=5){const plan=[],used=new Set();for(let i=0;i<seats.length;i++){const seat=seats[i],preferred=roles.includes(seat.lane163)?seat.lane163:laneOf(seat.hero),role=!used.has(preferred)?preferred:roles.find(r=>!used.has(r));plan[i]=role||preferred;used.add(plan[i]);}for(let i=seats.length;i<size;i++){const role=roles.find(r=>!used.has(r))||'support';plan[i]=role;used.add(role);}return plan;}
 function quick(heroes,used,index,seats,size){const role=size===1?'duel':plannedRoles(heroes,seats,size)[index],free=eligible(heroes).filter(h=>!used.has(h)),choices=pool(heroes,role,free);return choices.length?choices[Math.floor(Math.random()*choices.length)]:null;}
 function draftRole(seat,seats,hero){const occupied=new Set(seats.filter(s=>s.team===seat.team&&s!==seat&&s.lane163).map(s=>s.lane163));for(const s of seats.filter(s=>s.team===seat.team&&s!==seat&&!s.bot&&!s.hero&&!s.lane163)){const desired=laneOf(s.preferredHero);if(!occupied.has(desired))occupied.add(desired);}const free=roles.filter(r=>!occupied.has(r));return free.find(r=>lanes[r].includes(hero))||free[0]||roles.find(r=>lanes[r].includes(hero))||'support';}
 return{roles,lanes,disabled,eligible,laneOf,pool,plannedRoles,quick,draftRole};
})();
﻿/* 协议版本：客户端与服务端必须一致，见《协议说明.md》 */
const PROTOCOL=1;
'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os');
// Preserve startup failures before loading match code or parsing configuration.
const startupLog=process.env.ARK_LAN_LOG||path.join(__dirname,'联机启动日志.txt');
function lanStartupLog(message){try{fs.appendFileSync(startupLog,'['+new Date().toISOString()+'] '+message+'\r\n','utf8');}catch{}}
process.on('uncaughtExceptionMonitor',e=>lanStartupLog(e.stack||e.message));
lanStartupLog('Server loading; pid '+process.pid+'; runtime '+process.version);
// SELECTION8 SERVER
const {Match,validateRoster,Balance149k,ReplayStaticPerformance173}=require('./lan-core.cjs');const dir=__dirname,port=Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:process.env.PORT||8787),config=JSON.parse(fs.readFileSync(path.join(dir,'lan-config.json'),'utf8'));
/* MAPS_RETIRED171: archived templates serve existing user maps only. */
const studioSources171={...config.archivedMaps171,...config.maps17};
const BUILD13="ark-moba-release-2530";let lastRequest13=Date.now();const rooms=new Map(),tokens=new Map();let tick41=0;const json=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
const joinUrls=Object.values(os.networkInterfaces()).flat().filter(v=>v&&v.family==='IPv4'&&!v.internal).map(v=>'http://'+v.address+':'+port);
const balanceFile149k=path.join(process.env.ARK_BALANCE_SETTINGS_DIR||path.join(process.env.LOCALAPPDATA||os.homedir(),'Arknight MOBA'),'balance149k.json');
try{if(fs.existsSync(balanceFile149k))config.balance149k=Balance149k.normalize(JSON.parse(fs.readFileSync(balanceFile149k,'utf8')),config.heroes);}catch(e){lanStartupLog('Balance profile ignored: '+e.message);}
config.balance149k=Balance149k.normalize(config.balance149k,config.heroes);
const roomConfig149h=(r,mapId=r.mapId)=>({...config,...config.maps17[mapId],balance149k:r.balance149k||config.balance149k,hex206:{enabled:r.hexMode206===true}});/* HEX206_SERVER */
const roomTeamSize149h=r=>{const map=config.maps17[r.mapId].map;return map.teamSize===1||map.mode==='duel'?1:5;};
/* DRAFT149S server */
const SQUADS166=[{"id":"squad34","name":"代理人分队"},{"id":"squad29","name":"司岁台分队"},{"id":"squad11","name":"心胜于物分队"},{"id":"squad31","name":"花团锦簇分队"},{"id":"squad32","name":"棋行险着分队"},{"id":"squad33","name":"岁影回音分队"},{"id":"squad21","name":"蓝图测绘分队"},{"id":"squad22","name":"点刺成锭分队"},{"id":"squad19","name":"魂灵护送分队"},{"id":"squad20","name":"博闻广记分队"},{"id":"squad14","name":"永恒狩猎分队"},{"id":"squad16","name":"科学主义分队"},{"id":"squad13","name":"以人为本分队"},{"id":"squad12","name":"物尽其用分队"}];
function chooseSquads166(key){
 // Separate stream: team identity must never alter AI hero choices / thinking delays.
 let seed=2166136261;for(const ch of String(key))seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const a=Math.floor(rand()*SQUADS166.length),b0=Math.floor(rand()*(SQUADS166.length-1)),b=b0>=a?b0+1:b0;
 return {A:SQUADS166[a].id,E:SQUADS166[b].id};
}
function validSquads166(value){
 const ids=new Set(SQUADS166.map(q=>q.id));return value&&ids.has(value.A)&&ids.has(value.E)&&value.A!==value.E?{A:value.A,E:value.E}:null;
}

const createDraft149s=function createDraft149s(options={}) {
 const squads166=chooseSquads166(String(options.id||'draft')+'-'+(options.now||Date.now()));
 /* DRAFT_PREVIEW149X shared */
 const previewOnly149x=["weedy","amiya"];
 const rawPool149x=Array.isArray(options.heroes)?options.heroes.slice():Object.keys(options.heroes||{});
 if(rawPool149x.length!==new Set(rawPool149x).size||rawPool149x.some(h=>typeof h!=='string'||!h))throw Error('干员池无效');
 /* FEEDBACK201_UI_BAN_POOL_BEGIN */const pickPoolFeedback201=require('./lan-core.cjs').TheresisTrial.humanPool(options.heroes,options.seats).filter(h=>!previewOnly149x.includes(h));
 const banTheresisFeedback201=rawPool149x.includes('theresis')&&(Array.isArray(options.heroes)||!!options.heroes?.theresis)&&!options.heroes?.theresis?.disabled&&!options.heroes?.theresis?.previewOnly&&options.heroes?.theresis?.implemented!==false;
 const pool=pickPoolFeedback201.slice();if(banTheresisFeedback201&&!pool.includes('theresis'))pool.push('theresis');if(rawPool149x.includes('duke234')&&!options.heroes?.duke234?.disabled&&!options.heroes?.duke234?.previewOnly&&options.heroes?.duke234?.implemented!==false&&!pool.includes('duke234'))pool.push('duke234');/* FEEDBACK201_UI_BAN_POOL_END */
 const teamSize=options.teamSize===1?1:5,fillAI=options.fillAI!==false;
 const laneRules163=teamSize===5,laneHeroes163=AI_POOL167.lanes;
 function chooseLane163(seat,hero){return AI_POOL167.draftRole(seat,seats,hero);}
 const summonsPool=['flash','heal','ghost','barrier','ignite','exhaust','smite'];
 const validSummons=v=>Array.isArray(v)&&v.length===2&&v.every(s=>summonsPool.includes(s))&&v[0]!==v[1];
 const clone=v=>JSON.parse(JSON.stringify(v));
 const turnMs=Number.isFinite(options.turnMs)?Math.max(100,options.turnMs):20000,confirmMs=Number.isFinite(options.confirmMs)?Math.max(100,options.confirmMs):15000;
 const aiThinkMinMs=Number.isFinite(options.aiThinkMinMs)?Math.max(100,options.aiThinkMinMs):1500;
 const aiThinkMaxMs=Number.isFinite(options.aiThinkMaxMs)?Math.max(aiThinkMinMs,options.aiThinkMaxMs):Math.max(aiThinkMinMs,3000);
 let clock=Number.isFinite(options.now)?options.now:Date.now(),revision=0,phase='ban',turnIndex=0,deadline=clock+turnMs;
 let seed=Number.isFinite(options.seed)?options.seed>>>0:2166136261;
 if(!Number.isFinite(options.seed))for(const char of String(options.id||'')+'-'+clock)seed=Math.imul(seed^char.charCodeAt(0),16777619)>>>0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 // BP149T: keep thinking-time randomness independent of hero-selection randomness.
 let thinkingSeed=(seed^0x85ebca6b)>>>0,autoReadyAt=0,autoReason=null;
 const thinkingDelay=()=>{thinkingSeed=(Math.imul(thinkingSeed,1664525)+1013904223)>>>0;return aiThinkMinMs+Math.floor(thinkingSeed/4294967296*(aiThinkMaxMs-aiThinkMinMs+1));};
 const seats=[],ids=new Set();
 for(const team of ['A','E']){
  const humans=(options.seats||[]).filter(s=>s.team===team);
  if(humans.length>teamSize)throw Error('该阵营座位已满');
  if(!fillAI&&!humans.length)throw Error('不补齐 AI 时，双方至少各需一名玩家');
  for(let i=0;i<(fillAI?teamSize:humans.length);i++){
   const raw=humans[i],bot=!raw||raw.bot===true,id=raw?.id||'bot'+team+i;
   if(typeof id!=='string'||!id||ids.has(id))throw Error('座位凭据无效');
   ids.add(id);
   seats.push({id,team,index:i,bot,lane163:AI_POOL167.roles.includes(raw?.lane163)?raw.lane163:null,name:String(raw?.name||(bot?'AI':'博士')),hero:null,preferredHero:pool.includes(raw?.hero)?raw.hero:null,dukeTrialUnlocked:!bot&&(raw?.dukeTrialUnlocked===true||options.heroes?.duke234?.trialUnlocked===true),theresisTrialUnlocked:raw?.theresisTrialUnlocked===true||options.heroes?.theresis?.trialUnlocked===true,summons:validSummons(raw?.summons)?raw.summons.slice():(i===1?['flash','smite']:['flash','heal']),confirmed:bot});
  }
 }
 if((options.seats||[]).some(s=>s.team!=='A'&&s.team!=='E'))throw Error('请选择蓝方或红方阵营');
 const banCount=teamSize===1?1:3;
 /* FEEDBACK201_UI_MIN_POOL_BEGIN */if(pickPoolFeedback201.length<seats.length+banCount*2)/* FEEDBACK201_UI_MIN_POOL_END */throw Error('干员池不足，无法完成禁选');
 const bans={A:[],E:[]},picks={A:[],E:[]},history=[],sequence=[];
 const captain=team=>seats.find(s=>s.team===team&&!s.bot)||seats.find(s=>s.team===team);
 for(let i=0;i<banCount;i++)for(const team of ['A','E'])sequence.push({kind:'ban',team,seatId:captain(team).id,captainId:captain(team).id,index:i});
 const target={A:seats.filter(s=>s.team==='A'),E:seats.filter(s=>s.team==='E')},used={A:0,E:0};
 const order=teamSize===1?['A','E']:['A','E','E','A','A','E','E','A','A','E'];
 for(const team of order)if(used[team]<target[team].length){const seat=target[team][used[team]++];sequence.push({kind:'pick',team,seatId:seat.id,captainId:captain(team).id,index:seat.index});}
 /* FEEDBACK201_UI_PICK_AVAILABLE_BEGIN */const available=()=>pool.filter(h=>!bans.A.includes(h)&&!bans.E.includes(h)&&!picks.A.includes(h)&&!picks.E.includes(h)&&(h!=='duke234'||current()?.kind==='ban'||seats.find(s=>s.id===current()?.seatId)?.dukeTrialUnlocked===true)&&(h!=='theresis'||current()?.kind==='ban'||(!seats.find(s=>s.id===current()?.seatId)?.bot&&seats.find(s=>s.id===current()?.seatId)?.theresisTrialUnlocked===true)));/* FEEDBACK201_UI_PICK_AVAILABLE_END */
 const current=()=>sequence[turnIndex]||null;
 function scheduleAutomatic(reason,now){autoReason=reason;autoReadyAt=Math.min(deadline,now+thinkingDelay());}
 function startTurn(now){
  deadline=now+turnMs;autoReadyAt=0;autoReason=null;
  if(seats.find(s=>s.id===current()?.seatId)?.bot)scheduleAutomatic('ai',now);
 }
 function finishTurn(hero,automatic,reason,now){
 /* THERESIS_TRIAL_DRAFT_ACCESS */const trialSeat=seats.find(s=>s.id===current()?.seatId);if(current()?.kind==='pick'&&hero==='duke234'&&!trialSeat?.dukeTrialUnlocked)throw Error('请先完成血魔大君的试炼');if(current()?.kind==='pick'&&hero==='theresis'&&(trialSeat?.bot||!trialSeat?.theresisTrialUnlocked))throw Error('请先完成特雷西斯的试炼');
  const turn=current();
  if(!turn)throw Error('当前没有禁选轮次');
  if(previewOnly149x.includes(hero))throw Error("该干员暂未实装，已默认禁用，仅可预览");
  if(!available().includes(hero))throw Error(pool.includes(hero)?'该干员已经被禁用或选择':'请选择有效干员');
  if(turn.kind==='ban')bans[turn.team].push(hero);
  else {picks[turn.team].push(hero);const seat=seats.find(s=>s.id===turn.seatId);seat.hero=hero;if(laneRules163&&!seat.lane163)seat.lane163=chooseLane163(seat,hero);}
  history.push({...turn,hero,automatic:!!automatic,reason:reason||'choice',at:now});
  revision++;turnIndex++;
  if(turnIndex>=sequence.length){phase='confirm';deadline=now+confirmMs;autoReadyAt=0;autoReason=null;}
  else {phase=current().kind;startTurn(now);}
 }
 function autoHero(turn){
  /* FEEDBACK201_UI_AUTO_BAN_BEGIN */const free=available().filter(h=>turn.kind!=='ban'||pickPoolFeedback201.includes(h));/* FEEDBACK201_UI_AUTO_BAN_END */
  if(turn.kind==='ban'){const protectedHeroes=seats.filter(s=>s.team===turn.team&&!s.bot).map(s=>s.preferredHero),candidates=free.filter(h=>!protectedHeroes.includes(h));const choices=candidates.length?candidates:free;return choices[Math.floor(random()*choices.length)];}
  const seat=seats.find(s=>s.id===turn.seatId);if(!seat.bot&&free.includes(seat.preferredHero))return seat.preferredHero;
  const role=laneRules163?(seat.lane163=seat.lane163||chooseLane163(seat,seat.preferredHero)):teamSize===1?'duel':AI_POOL167.roles[seat.index];
  const choices=AI_POOL167.pool(pool,role,free);return choices[Math.floor(random()*choices.length)];
 }
 function completeIfReady(){if(phase==='confirm'&&seats.every(s=>s.confirmed)){phase='complete';deadline=0;revision++;}}
 function snapshot(now=clock){
  const turn=current();
  return {id:options.id||'draft149s',squads166:clone(squads166),revision,phase,turnIndex,turn:phase==='ban'||phase==='pick'?clone(turn):null,deadline,remainingMs:deadline?Math.max(0,deadline-now):0,turnMs,confirmMs,aiThinkMinMs,aiThinkMaxMs,autoReadyAt,teamSize,fillAI,banCount,bans:clone(bans),picks:clone(picks),seats:seats.map(s=>{const out={...s};delete out.preferredHero;return clone(out);}),history:clone(history),systemBans149x:previewOnly149x.slice(),available:available(),sequence:clone(sequence)};
 }
 function choose(id,hero,now=Date.now()){
  clock=now;
  if(phase!=='ban'&&phase!=='pick')throw Error('当前不在禁选阶段');
  const turn=current();if(turn.seatId!==id)throw Error('尚未轮到你选择');
  if(now>=deadline)throw Error('该轮禁选已超时');
  finishTurn(hero,false,'choice',now);return snapshot(now);
 }
 function confirm(id,summons,now=Date.now()){
  clock=now;
  if(phase!=='confirm')throw Error('请等待禁选完成后确认阵容');
  const seat=seats.find(s=>s.id===id);if(!seat)throw Error('找不到当前座位');
  if(!validSummons(summons))throw Error('请选择两个不同的有效携带技能');
  if(now>=deadline)throw Error('阵容确认已超时');
  seat.summons=summons.slice();seat.confirmed=true;revision++;completeIfReady();return snapshot(now);
 }
 function tick(now=Date.now(),isConnected=()=>true){
  clock=now;const before=revision;
  if(phase==='ban'||phase==='pick'){
   const turn=current(),seat=seats.find(s=>s.id===turn.seatId);
   const disconnected=!seat.bot&&!isConnected(seat.id),automatic=seat.bot?'ai':disconnected?'disconnected':null;
   if(automatic&&autoReason!==automatic)scheduleAutomatic(automatic,now);
   else if(!automatic){autoReason=null;autoReadyAt=0;}
   const reason=now>=deadline?(automatic||'timeout'):automatic&&now>=autoReadyAt?automatic:null;
   // Advance at most once. A late timer must not flush the remaining AI turns.
   if(reason)finishTurn(autoHero(turn),true,reason,now);
  }
  if(phase==='confirm'){
   for(const seat of seats)if(!seat.confirmed&&(seat.bot||!isConnected(seat.id)||now>=deadline)){seat.confirmed=true;revision++;}
   completeIfReady();
  }
  return before!==revision;
 }
 function roster(){if(phase!=='complete')throw Error('阵容尚未确认');return seats.map(s=>({id:s.id,team:s.team,index:s.index,name:s.name,hero:s.hero,bot:s.bot,connected:!s.bot,dukeTrialUnlocked:s.dukeTrialUnlocked===true,theresisTrialUnlocked:s.theresisTrialUnlocked===true,lane163:s.lane163||null,summons:s.summons.slice()}));}
 startTurn(clock);
 return {snapshot,choose,confirm,tick,roster};
};
/* DRAFT_PREVIEW149X server */
const previewOnlyServer149x=Object.freeze(["weedy","amiya"]);
function requirePlayable149x(hero){if(previewOnlyServer149x.includes(hero))throw Error("该干员暂未实装，已默认禁用，仅可预览");}
function installDraftServer149s(){
 function connectedDraft149s(r,id,now=Date.now()){const p=r.players.find(p=>p.id===id);return !!p&&now-p.seen<15000&&p.draftDisconnected149s!==true;}
 function validateLobby149s(r,seats,mapId=r.mapId){
  for(const q of seats)requirePlayable149x(q.hero);/* THERESIS_TRIAL_LOBBY_ACCESS */Match.theresisTrialRules.assertTheresisAccess(roomConfig149h(r,mapId),seats);
  if(r.bpEnabled===false)return validateRoster(roomConfig149h(r,mapId),seats);
  const m=config.maps17[mapId].map,cap=m.teamSize===1||m.mode==='duel'?1:5,count={A:0,E:0};
  for(const q of seats){if(q.team!=='A'&&q.team!=='E')throw Error('请选择蓝方或红方阵营');if(!Object.hasOwn(config.heroes,q.hero))throw Error('请选择有效干员');if(++count[q.team]>cap)throw Error('该阵营已满（最多 '+cap+' 人）');}
  return true;
 }
 function startMatchDraft149s(r,roster){
  for(const q of roster)requirePlayable149x(q.hero);
  validateRoster(roomConfig149h(r),roster);
  for(const p of r.players){const chosen=roster.find(q=>q.id===p.id);if(chosen){p.hero=chosen.hero;p.summons=chosen.summons.slice();}}
  r.match=new Match({...roomConfig149h(r),squads166:r.draft149s?.snapshot()?.squads166,draftRoles163:Object.fromEntries(roster.filter(p=>p.lane163).map(p=>[p.id,p.lane163])),devSandbox:r.dev===true},roster,{fillAI:r.fillAI!==false});
  attachServerReplay165(r);r.phase='loading';r.loading=Object.fromEntries(r.players.map(p=>[p.id,0]));r.loadingSince=Date.now();r.excluded=new Set(r.players.filter(p=>p.draftDisconnected149s===true||Date.now()-p.seen>=15000).map(p=>p.id));r.loadingExpired=false;
  for(const unit of r.match.players)if(r.excluded.has(unit.id)){unit.bot=true;unit.connected=false;}
 }
 function beginDraft149s(r){
  const now=Date.now();
  r.draft149s=createDraft149s({id:r.code+'-'+crypto.randomBytes(8).toString('hex'),heroes:config.heroes,seats:r.players.map(p=>({id:p.id,team:p.team,name:p.name,hero:p.hero,dukeTrialUnlocked:p.dukeTrialUnlocked===true,theresisTrialUnlocked:p.theresisTrialUnlocked===true,summons:p.summons})),teamSize:roomTeamSize149h(r),fillAI:r.fillAI!==false,now,turnMs:Number(process.env.ARK_DRAFT_TURN_MS149S)||20000,confirmMs:Number(process.env.ARK_DRAFT_CONFIRM_MS149S)||15000});
  r.phase='draft';r.loading={};r.loadingExpired=false;
  tickDraft149s(r,now);
 }
 function cancelDraft149s(r){r.draft149s=null;r.phase='waiting';r.loading={};for(const q of r.players)q.ready=false;}
 function tickDraft149s(r,now=Date.now()){
  if(r.phase!=='draft'||!r.draft149s)return false;
  const changed=r.draft149s.tick(now,id=>connectedDraft149s(r,id,now));
  if(r.draft149s.snapshot(now).phase==='complete')startMatchDraft149s(r,r.draft149s.roster());
  return changed;
 }
 return {connectedDraft149s,validateLobby149s,startMatchDraft149s,beginDraft149s,cancelDraft149s,tickDraft149s};
}
const {connectedDraft149s,validateLobby149s,startMatchDraft149s,beginDraft149s,cancelDraft149s,tickDraft149s}=installDraftServer149s();
const publicRoom=r=>({...lobby199.meta(r),squads166:r.match?.squads166||r.draft149s?.snapshot()?.squads166||null,balance149k:r.balance149k||config.balance149k,hexMode206:r.hexMode206===true,mapId:r.mapId,mapName:config.maps17[r.mapId].map.name/* HEX206_SERVER */,code:r.code,host:r.host,joinUrls,fillAI:r.fillAI!==false,dev:r.dev===true,started:!!r.match,phase:r.phase||'waiting',bpEnabled:r.bpEnabled!==false,draft149s:r.phase!=='playing'&&r.draft149s?r.draft149s.snapshot(Date.now()):null,loading:r.loading||{},countdown:r.phase==='countdown'?Math.max(1,Math.ceil((r.playAt-Date.now())/1000)):0,loadingExpired:!!r.loadingExpired,players:r.players.map(p=>({id:p.id,name:p.name,hero:p.hero,team:p.team,summons:p.summons.slice(),ready:p.ready,connected:Date.now()-p.seen<15000&&(r.phase!=='draft'||p.draftDisconnected149s!==true)})),capacity:roomTeamSize149h(r)*2,teamSize:roomTeamSize149h(r),mode:config.maps17[r.mapId].map.mode||'standard'});
/* LIVE_BACKPRESSURE199_BEGIN */
const liveBackpressure199=(function installLiveBackpressure199(){
 const states=new WeakMap(),stats={writes:0,bytes:0,pauses:0,resets:0,writeErrors:0};
 const LOW=256*1024,HIGH=512*1024,NORMAL_MS=500,FIRST_MS=1500;
 function clear(stream,s){if(s.timer!==null){clearTimeout(s.timer);s.timer=null;}if(s.drain){stream.removeListener('drain',s.drain);s.drain=null;}s.blocked=false;}
 function state(stream){let s=states.get(stream);if(!s){s={closed:false,blocked:false,blockedAt:0,deadline:0,lastBytes:0,writes:0,timer:null,drain:null};states.set(stream,s);stream.once('close',()=>{s.closed=true;clear(stream,s);});}return s;}
 function drop(stream,reason){const s=state(stream);if(s.closed)return;s.closed=true;clear(stream,s);stats.resets++;if(reason==='write-error')stats.writeErrors++;try{const socket=stream.socket;if(socket&&!socket.destroyed&&typeof socket.resetAndDestroy==='function')socket.resetAndDestroy();else stream.destroy();}catch{try{stream.destroy();}catch{}}}
 function canWrite(stream){if(!stream||stream.destroyed||stream.writableEnded)return false;const s=state(stream);if(s.closed)return false;const limit=s.lastBytes>128*1024?HIGH:LOW,queued=Math.max(Number(stream.writableLength)||0,Number(stream.socket?.writableLength)||0);if(queued>limit){drop(stream,'queue-bytes');return false;}if(s.blocked){if(Date.now()-s.blockedAt>=s.deadline)drop(stream,'drain-deadline');return false;}return true;}
 function wrote(stream,bytes,ok){const s=state(stream);s.lastBytes=bytes;s.writes++;stats.writes++;stats.bytes+=bytes;if(ok!==false||s.closed)return;s.blocked=true;s.blockedAt=Date.now();s.deadline=s.writes===1?FIRST_MS:NORMAL_MS;stats.pauses++;s.drain=()=>{if(!s.closed)clear(stream,s);};stream.once('drain',s.drain);s.timer=setTimeout(()=>{if(!s.closed&&s.blocked)drop(stream,'drain-deadline');},s.deadline);s.timer?.unref?.();}
 return Object.freeze({canWrite,wrote,drop,status:()=>({...stats}),inspect(stream){const s=states.get(stream);return s?{closed:s.closed,blocked:s.blocked,blockedAt:s.blockedAt,deadlineMs:s.deadline,lastBytes:s.lastBytes,writes:s.writes,queueLimitBytes:s.lastBytes>128*1024?HIGH:LOW}:null;}});
})();
/* ACK_FRESHNESS199_BEGIN */
const ackFreshness199=(function installAckFreshness199(drop,random,now=()=>performance.now()){
 const states=new WeakMap(),pending=new WeakMap(),stats={resets:0,valid:0,ignored:0};
 const AGE=2500,SUSTAIN=1000,LIMIT=256,STARTUP_GRACE=8000;
 function issue(stream){
  let s=states.get(stream);if(!s){s={id:random(),seq:0,born:now(),sent:new Map(),staleSince:null,highest:0,highestSentAt:null};states.set(stream,s);}
  const seq=++s.seq;s.sent.set(seq,now());if(s.sent.size>LIMIT)s.sent.delete(s.sent.keys().next().value);
  return {stream:s.id,seq};
 }
 function acknowledge(player,ack){
  const stream=player?.stream,s=stream&&states.get(stream);
  const queued=player&&pending.get(player);
  if(queued&&(!stream||queued.socket===stream)&&ack?.stream===queued.stream)return {stream:queued.stream};
  if(queued&&stream&&queued.socket!==stream)pending.delete(player);
  if(!s||!ack||ack.stream!==s.id||!Number.isSafeInteger(ack.seq)||ack.seq<1||ack.seq>s.seq){stats.ignored++;return;}
  if(ack.seq>s.highest){const first=s.sent.keys().next().value;if(!s.sent.has(ack.seq)&&ack.seq>=first){stats.ignored++;return;}s.highest=ack.seq;s.highestSentAt=s.sent.get(ack.seq)??s.sent.get(first);}
  stats.valid++;const at=now(),age=at-s.highestSentAt;
  if(at-s.born<STARTUP_GRACE){s.staleSince=null;return;}
  if(age<=AGE){s.staleSince=null;return;}
  if(s.staleSince===null){s.staleSince=at;return;}
  if(at-s.staleSince>=SUSTAIN){s.staleSince=null;stats.resets++;pending.set(player,{socket:stream,stream:s.id});drop(stream,'ack-stale');return {stream:s.id};}
 }
 return Object.freeze({issue,acknowledge,status:()=>({...stats})});
})((s,reason)=>liveBackpressure199.drop(s,reason),()=>crypto.randomBytes(12).toString("hex"));
/* ACK_FRESHNESS199_END */
/* ROOM_ELISION_EXPERIMENT */const roomElisionEnabled199=new WeakSet(),roomElisionLast199=new WeakMap();function mapArt001SharedDelta(groups, state, team, snapshot) {
  let group=groups.get(team);
  if(!group)groups.set(team,group={byPrevious:new Map(),next:[]});
  const previous=state.delta41?.[team];
  let record=group.byPrevious.get(previous);
  if(!record) {
    const delta=buildDelta41(state,team,snapshot),next=state.delta41[team];
    const equivalent=group.next.find(row=>row.rosterJson===next.rosterJson && row.visionJson===next.visionJson);
    if(!equivalent)group.next.push(next);
    record={delta,baseline:equivalent||next};group.byPrevious.set(previous,record);
  }
  (state.delta41||(state.delta41={}))[team]=record.baseline;
  return record.delta;
}
function broadcast(r){lobby199.capture(r);const room=publicRoom(r),roomJson199=JSON.stringify(room),snaps={};const deltaGroups001=new Map();for(const p of r.players){const stream=p.stream;if(!liveBackpressure199.canWrite(stream))continue;if(p.deltaStream147!==stream){p.delta147={};p.deltaStream147=stream;}const sendRoom199=!roomElisionEnabled199.has(stream)||roomElisionLast199.get(stream)!==roomJson199;let msg=sendRoom199?{room}:{};if(r.match){const snap=snaps[p.team]||(snaps[p.team]=r.match.snapshot(p.team));if(p.d41){p.delta147.phase=r.phase;p.delta147.tick41=r.tick41;const firstDelta=!p.delta147.delta41?.[p.team],delta=mapArt001SharedDelta(deltaGroups001,p.delta147,p.team,snap);msg={...(sendRoom199?{room}:{}),snapshot:(firstDelta||delta.resetOperator234)?snap:delta,delta:!(firstDelta||delta.resetOperator234)};}else msg.snapshot=snap;}try{if(r.match&&r.phase==='playing')msg.ack199=ackFreshness199.issue(stream);const packet='data: '+JSON.stringify(msg)+'\n\n',ok=stream.write(packet);if(sendRoom199)roomElisionLast199.set(stream,roomJson199);liveBackpressure199.wrote(stream,Buffer.byteLength(packet),ok);}catch{liveBackpressure199.drop(stream,'write-error');}}}
/* LIVE_BACKPRESSURE199_END */
/* ==== v41 增量同步 ====
 原状态：每帧全量重发（roster 1.9KB + vision 1.1KB + 29 个单位的约 50 个字段），
 单条约 10KB @10Hz；10 人房服务器上行约 1MB/s —— 这是联机卡顿的主因。
 现改为：首帧全量，之后只发变化字段；roster/vision 仅在内容变化时补发；
 并用节流避免每帧 JSON 序列化带来的 CPU 开销。 */
const FIXED41=['id','kind','team','hero','name','camp','role'];
/* FEEDBACK201_EXACT_TIMER_ZERO */function num41(a,b){return typeof a==='number'&&typeof b==='number'&&a!==0&&b!==0&&Math.sign(a)===Math.sign(b)&&Math.abs(a-b)<1e-3;}
function unitDelta41(prev,cur){
  if(!prev)return {full:1};
  const out={id:cur.id},f=[];
  for(const k in cur){
    if(FIXED41.indexOf(k)>=0)continue;
    const a=prev[k],b=cur[k];
    if(a===b)continue;
    if(num41(a,b))continue;
    if(a&&b&&typeof a==='object'&&typeof b==='object'&&JSON.stringify(a)===JSON.stringify(b))continue;
    out[k]=b;f.push(k);
  }
  if(prev.trioMarks209 && !cur.trioMarks209){out.trioMarks209=[];f.push('trioMarks209');}return {d:out,f:f};
}
function buildDelta41(r,team,snap){
  if(!r.delta41)r.delta41={};
  const prev=r.delta41[team];let heroChanged234=false;
  const prevMap=prev?new Map(prev.units.map(u=>[u.id,u])):null;
  const units=[],alive=[];
  for(const u of snap.units){
    alive.push(u.id);
    const prior234=prevMap?.get(u.id);if(prior234 && prior234.hero!==u.hero)heroChanged234=true;const pd=unitDelta41(prior234,u);
    if(pd.full)units.push(u);
    else if(pd.f.length)units.push(pd.d);
  }
  const removed=prev?prev.alive.filter(id=>alive.indexOf(id)<0):[];
  const events=snap.events||[];const tables195JSON=JSON.stringify([snap.flyingProjectiles195||[],snap.logosFields195||[],snap.ewProjectiles195||[],snap.vivianaProjectiles196||[],snap.trioSummons209||[],snap.hexFields206||[],snap.hex206||null]),tablesChanged195=/* HEX206_TABLES */!prev||prev.tables195JSON!==tables195JSON;const zonesChanged171=!prev||prev.gladiiaZonesJson171!==JSON.stringify(snap.gladiiaZones171||[]);
  /* roster/vision：只在内容变化时补发。
     两个必须规避的坑：
       · 不能把「存活单位数/阶段」当变化信号 —— 每帧都变；
       · 服务端每 tick 重算 p.connected/p.bot、以及金币/等级/补刀都在变，
         若每帧比较整份 roster 会既费 CPU 又每帧都判定「变了」。
     所以：对局中用精简 roster（去掉逐帧抖动字段）+ 每 4 帧才比较一次（约 5Hz）。 */
  let roster=null,vision=null;
  const stable=(r.phase==='playing');
  const due=!prev||r.tick41===undefined||(r.tick41%4===0);
  const rosterForSend=stable?snap.roster.map(p=>({id:p.id,team:p.team,hero:p.hero,name:p.name,level:p.level,kills:p.kills,deaths:p.deaths,assists:p.assists||0,alive:p.alive,respawn:p.alive?0:Math.ceil(p.respawn||0),bot:p.bot,connected:p.connected,gold:p.gold,items:p.items,cs:p.cs||0,summons:p.summons,bounty1953:p.bounty1953})):snap.roster;
  if(!prev||heroChanged234){
    /* 首帧：整份快照即是增量（客户端累积器此时为空） */
    const rj=JSON.stringify(snap.roster),vj=JSON.stringify(snap.vision);
    r.delta41[team]={units:snap.units,alive:alive,rosterJson:rj,visionJson:vj,fields23:snap.fields23,tables195JSON,gladiiaZonesJson171:JSON.stringify(snap.gladiiaZones171||[])};
    return {resetOperator234:heroChanged234,d41:1,time:snap.time,winner:snap.winner,hex206:snap.hex206||{enabled:false},hexFields206:snap.hexFields206||[],/* HEX206_DELTA */units:snap.units.slice(),removed:[],
      events:events,gladiiaZones171:snap.gladiiaZones171||[],balance149k:snap.balance149k,balanceRevision149k:snap.balanceRevision149k,cost:snap.cost,fields23:snap.fields23||[],ceobeAxes149w:snap.ceobeAxes149w||[],harukaFields149y:snap.harukaFields149y||[],harukaWaves149y:snap.harukaWaves149y||[],swireTraps158:snap.swireTraps158||[],cqbwObjects1514:snap.cqbwObjects1514||[],gdglowMarks1516:snap.gdglowMarks1516||[],boards167:snap.boards167||[],warnings167:snap.warnings167||[],jungle163:snap.jungle163||null,wards160:snap.wards160||[],duskSummons1517:snap.duskSummons1517||[],flyingProjectiles195:snap.flyingProjectiles195||[],logosFields195:snap.logosFields195||[],ewProjectiles195:snap.ewProjectiles195||[],vivianaProjectiles196:snap.vivianaProjectiles196||[],trioSummons209:snap.trioSummons209||[],swireShots158:snap.swireShots158||[],roster:snap.roster,vision:snap.vision,
      ...(snap.fields23?{fields23:snap.fields23}:{}),changed:true};
  }
  else if(due){
    const rj=JSON.stringify(rosterForSend),vj=JSON.stringify(snap.vision);
    if(prev.rosterJson!==rj)roster=rosterForSend;
    if(prev.visionJson!==vj)vision=snap.vision;
    r.delta41[team]={units:snap.units,alive:alive,rosterJson:rj,visionJson:vj,fields23:snap.fields23,tables195JSON,gladiiaZonesJson171:JSON.stringify(snap.gladiiaZones171||[])};
    const changed=!!(tablesChanged195||zonesChanged171||removed.length||units.length||events.length||roster||vision);
    return {d41:1,time:snap.time,winner:snap.winner,hex206:snap.hex206||{enabled:false},hexFields206:snap.hexFields206||[],/* HEX206_DELTA */units:units,removed:removed,events:events,gladiiaZones171:snap.gladiiaZones171||[],balance149k:snap.balance149k,balanceRevision149k:snap.balanceRevision149k,cost:snap.cost,fields23:snap.fields23||[],ceobeAxes149w:snap.ceobeAxes149w||[],harukaFields149y:snap.harukaFields149y||[],harukaWaves149y:snap.harukaWaves149y||[],swireTraps158:snap.swireTraps158||[],cqbwObjects1514:snap.cqbwObjects1514||[],gdglowMarks1516:snap.gdglowMarks1516||[],boards167:snap.boards167||[],warnings167:snap.warnings167||[],jungle163:snap.jungle163||null,wards160:snap.wards160||[],duskSummons1517:snap.duskSummons1517||[],flyingProjectiles195:snap.flyingProjectiles195||[],logosFields195:snap.logosFields195||[],ewProjectiles195:snap.ewProjectiles195||[],vivianaProjectiles196:snap.vivianaProjectiles196||[],trioSummons209:snap.trioSummons209||[],swireShots158:snap.swireShots158||[],
      ...(roster?{roster:roster}:{}),...(vision?{vision:vision}:{}),changed:changed};
  } else {
    r.delta41[team]={units:snap.units,alive:alive,rosterJson:prev.rosterJson,visionJson:prev.visionJson,fields23:snap.fields23,tables195JSON,gladiiaZonesJson171:JSON.stringify(snap.gladiiaZones171||[])};
    const changed=!!(tablesChanged195||zonesChanged171||removed.length||units.length||events.length);
    return {d41:1,time:snap.time,winner:snap.winner,hex206:snap.hex206||{enabled:false},hexFields206:snap.hexFields206||[],/* HEX206_DELTA */units:units,removed:removed,events:events,gladiiaZones171:snap.gladiiaZones171||[],balance149k:snap.balance149k,balanceRevision149k:snap.balanceRevision149k,cost:snap.cost,fields23:snap.fields23||[],ceobeAxes149w:snap.ceobeAxes149w||[],harukaFields149y:snap.harukaFields149y||[],harukaWaves149y:snap.harukaWaves149y||[],swireTraps158:snap.swireTraps158||[],cqbwObjects1514:snap.cqbwObjects1514||[],gdglowMarks1516:snap.gdglowMarks1516||[],boards167:snap.boards167||[],warnings167:snap.warnings167||[],jungle163:snap.jungle163||null,wards160:snap.wards160||[],duskSummons1517:snap.duskSummons1517||[],flyingProjectiles195:snap.flyingProjectiles195||[],logosFields195:snap.logosFields195||[],ewProjectiles195:snap.ewProjectiles195||[],vivianaProjectiles196:snap.vivianaProjectiles196||[],trioSummons209:snap.trioSummons209||[],swireShots158:snap.swireShots158||[],changed:changed};
  }
}
/* MOVE_ORDER_SERVER199_BEGIN */
function moveOrderBegin199(player){
 const epoch=crypto.randomBytes(16).toString('hex');
 player.moveOrder199={epoch,last:0};return{moveOrderVersion:1,epoch};
}
function moveOrderCheck199(player,body){
 const move=body.type==='move'||body.type==='moveTo',order=body.moveOrder199,state=player.moveOrder199;
 if(!state)return {allowed:true};
 if(!order||typeof order!=='object'||order.epoch!==state.epoch||!Number.isSafeInteger(order.seq)||order.seq<1){
  return move?{allowed:false,reason:'移动会话已更新'}:{allowed:true};
 }
 if(move&&order.seq<=state.last)return {allowed:false,reason:'已忽略过期移动'};
 state.last=Math.max(state.last,order.seq);
 return {allowed:true};
}
/* MOVE_ORDER_SERVER199_END */
function credential(req){const tok=req.headers.authorization?.replace(/^Bearer /,'')||new URL(req.url,'http://local').searchParams.get('token');return tokens.get(tok);}
async function body(req){let n=0,chunks=[];for await(const c of req){n+=c.length;if(n>(req.url==='/api/balance149k'?65536:8192))throw Error('请求过大');chunks.push(c);}return JSON.parse(Buffer.concat(chunks).toString()||'{}');}
function validOrigin(req){if(!req.headers.origin)return true;try{return new URL(req.headers.origin).host===req.headers.host;}catch{return false;}}
function makePlayer(r,b){requirePlayable149x(b.hero);/* THERESIS_TRIAL_JOIN_ACCESS */Match.theresisTrialRules.assertTheresisAccess(config,[{hero:b.hero,bot:false,dukeTrialUnlocked:b.dukeTrialUnlocked===true,theresisTrialUnlocked:b.theresisTrialUnlocked===true}]);const teamSize=roomTeamSize149h(r);if(r.players.length>=teamSize*2)throw Error('房间已满（最多 '+teamSize*2+' 人）');let team=b.team==='E'?'E':'A';if(r.players.filter(p=>p.team===team).length>=teamSize)team=team==='A'?'E':'A';if(r.players.filter(p=>p.team===team).length>=teamSize)throw Error('该阵营已满');const id=crypto.randomBytes(8).toString('hex'),token=crypto.randomBytes(24).toString('hex');const hero=Object.hasOwn(config.heroes,b.hero)?b.hero:'ulpian';validateLobby149s(r,[...r.players,{hero,team,dukeTrialUnlocked:b.dukeTrialUnlocked===true,theresisTrialUnlocked:b.theresisTrialUnlocked===true}]);const p={d41:b.d41===true,dukeTrialUnlocked:b.dukeTrialUnlocked===true,theresisTrialUnlocked:b.theresisTrialUnlocked===true,id,token,name:String(b.name||'博士').replace(/[<>\x00-\x1f]/g,'').slice(0,16)||'博士',team,hero,ready:false,seen:Date.now(),stream:null,commands:0,limitAt:Date.now(),summons:Array.isArray(b.summons)&&b.summons.length===2&&b.summons.every(s=>['flash','heal','ghost','barrier','ignite','exhaust','smite'].includes(s))?[...new Set(b.summons)].length===2?b.summons:['flash','heal']:['flash','heal']};r.players.push(p);tokens.set(token,{r,p});return p;}
/* Shared editor/game/server map contract. No imported scripts or asset paths are accepted. */
const MapStudio25 = (() => {
 const clone=o=>JSON.parse(JSON.stringify(o));
 function inside(p,ps){let hit=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++)if((ps[i].z>p.z)!==(ps[j].z>p.z)&&p.x<(ps[j].x-ps[i].x)*(p.z-ps[i].z)/(ps[j].z-ps[i].z)+ps[i].x)hit=!hit;return hit;}
 function segment(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);}
 function solids(walls,map){const reference=!!map?.reference28,scale29=reference&&Number.isFinite(map.reference28.compact29?.factor)?Math.max(.5,Math.min(1,map.reference28.compact29.factor)):1,step=(reference?1.2:1.6)*scale29,r=(reference?.7:.9)*scale29,out=[];for(const w of walls){if(w.collision===false||w.blocking28===false)continue;const ps=w.points,minX=Math.min(...ps.map(p=>p.x)),maxX=Math.max(...ps.map(p=>p.x)),minZ=Math.min(...ps.map(p=>p.z)),maxZ=Math.max(...ps.map(p=>p.z));for(let x=minX;x<=maxX;x+=step)for(let z=minZ;z<=maxZ;z+=step)if(inside({x,z},ps)){const p={x:+x.toFixed(reference?8:3),z:+z.toFixed(reference?8:3),r,boss:!!w.boss};if(reference)p.sourceWall28=w.sourceId28||w.id;out.push(p);if(out.length>24000)throw Error('墙体面积过大，请减少墙体后保存（碰撞点上限 24000）');}}return out;}
 function normalize(raw,base){
  if(!raw||typeof raw!=='object'||raw.art17!=='prts23')throw Error('请选择新版 PRTS 地图 JSON；旧版编辑器格式不兼容。');
  const num=(v,a,b,n)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw Error(n+' 必须为 '+a+'～'+b+' 的数字');return +v.toFixed(8);};
  const text=(v,n,max=40)=>{if(typeof v!=='string'||!v.trim()||v.length>max||/[<>\x00-\x1f]/.test(v))throw Error(n+' 需为 1～'+max+' 个普通字符');return v.trim();};
  const arr=(v,min,max,n)=>{if(!Array.isArray(v)||v.length<min||v.length>max)throw Error(n+' 数量应为 '+min+'～'+max);return v;};
  const m=clone(base),h=num(raw.halfX,80,180,'地图半径');m.half=m.halfX=m.halfZ=h;
  const pt=p=>({x:num(p?.x,-h+3,h-3,'X 坐标'),z:num(p?.z,-h+3,h-3,'Z 坐标')});
  const id=(v,fallback)=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(v)?v:fallback;
  const metadata=o=>{const out={};for(const k of ['sourceId28','label28','sourceConfidence28','sourceUncertainty28','collisionStatus28','tier28','adjustment28','note28'])if(o[k]!==undefined)out[k]=o[k]===null?null:text(o[k],k,4096);if(o.sourcePixel28)out.sourcePixel28={x:num(o.sourcePixel28.x,0,30000,'原图 X'),y:num(o.sourcePixel28.y,0,30000,'原图 Y')};if(o.sourceOutline28)out.sourceOutline28=arr(o.sourceOutline28,3,100,'原始墙形').map(pt);if(o.sourceOutlinePixels28)out.sourceOutlinePixels28=arr(o.sourceOutlinePixels28,3,100,'原图墙形').map(p=>Array.isArray(p)?[num(p[0],0,30000,'原图 X'),num(p[1],0,30000,'原图 Y')]:{x:num(p.x,0,30000,'原图 X'),y:num(p.y,0,30000,'原图 Y')});return out;};
  for(const k of ['fountains28','reference28','sourceMapId28','roadWidths28','surfaceStyle28','originalArt17','styleSource28'])delete m[k];
  if(raw.reference28){m.surfaceStyle28=['current','industrial','painted'].includes(raw.surfaceStyle28)?raw.surfaceStyle28:'current';m.originalArt17=m.surfaceStyle28;if(raw.styleSource28){const v=JSON.stringify(raw.styleSource28);if(v.length>64000)throw Error('美术来源信息过长');m.styleSource28=JSON.parse(v);}}
  if(raw.reference28){const encoded=JSON.stringify(raw.reference28);if(encoded.length>64000)throw Error('参考信息过长');m.reference28=JSON.parse(encoded);}
  m.sourceMapId28=id(raw.sourceMapId28,raw.id==='prts-reference28'||raw.reference28?'prts-reference28':'prts-rift23');
  m.id='custom-editor25';m.version='2026-10-03-editor28';m.name=text(raw.name,'地图名称');m.brief17='地图工作室 / 自定义调试';m.rules17='自定义布局 · 原版地图保留';
  m.laneW=num(raw.laneW,6,24,'道路宽度');m.riverW=num(raw.riverW,6,26,'河道宽度');m.allyBase={...pt(raw.allyBase),...metadata(raw.allyBase)};m.enemyBase={...pt(raw.enemyBase),...metadata(raw.enemyBase)};
  m.lanes=arr(raw.lanes,3,3,'兵线').map((l,i)=>({id:['top','mid','bot'][i],points:arr(l.points,2,32,'兵线路点').map(pt)}));
  m.river23=arr(raw.river23,2,40,'河道路点').map(pt);
  m.walls23=arr(raw.walls23,0,100,'墙体').map((w,wi)=>{const points=arr(w.points,3,100,'墙顶点').map(pt);let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a.x*b.z-b.x*a.z;}if(Math.abs(area)<.1)throw Error('墙体面积过小或顶点相交');for(let i=0;i<points.length;i++)for(let j=i+2;j<points.length;j++){if(i===0&&j===points.length-1)continue;const a=points[i],b=points[(i+1)%points.length],c=points[j],d=points[(j+1)%points.length],cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)throw Error('墙体顶点交叉，请调整多边形');}const out={points,height:num(w.height,.2,10,'墙高'),boss:!!w.boss,...metadata(w)};if(w.id)out.id=id(w.id,'wall-edit28-'+wi);if(w.blocking28!==undefined)out.blocking28=w.blocking28!==false;if(w.collision!==undefined)out.collision=w.collision!==false;return out;});
  const kind=v=>{if(!['blue','red','wolf','gromp','golem','raptor'].includes(v))throw Error('无效的野怪类型');return v;};
  m.camps=arr(raw.camps,0,30,'野怪营地').map((u,i)=>({...pt(u),...metadata(u),kind:kind(u.kind),id:id(u.id,'camp-edit25-'+i)}));
  m.objectives=arr(raw.objectives,0,4,'首领').map((u,i)=>({...pt(u),...metadata(u),kind:kind(u.kind),name:text(u.name,'首领名称'),hp:num(u.hp,1000,50000,'首领生命'),id:id(u.id,'boss-edit25-'+i)}));
  if(new Set(m.objectives.map(o=>o.id)).size!==m.objectives.length)throw Error('首领 ID 不能重复');
  m.crabs=arr(raw.crabs,0,6,'河蟹').map(u=>({...pt(u),...metadata(u),hp:num(u.hp,100,10000,'河蟹生命'),gold:num(u.gold,0,1000,'河蟹奖励')}));
  for(const key of ['towersA','towersE'])m[key]=arr(raw[key],1,16,'防御塔').map(u=>({...pt(u),...metadata(u),range:num(u.range,8,30,'防御塔射程'),inner:!!u.inner,lane:['top','mid','bot'].includes(u.lane)?u.lane:'mid'}));
  m.brushes=arr(raw.brushes,0,80,'草丛').map((u,i)=>({...pt(u),...metadata(u),rx:num(u.rx,1,30,'草丛半径 X'),rz:num(u.rz,1,30,'草丛半径 Z'),a:num(u.a,-6.284,6.284,'草丛旋转'),id:id(u.id,'brush-edit25-'+i)}));
  if(raw.fountains28){m.fountains28=arr(raw.fountains28,2,2,'泉水').map((u,i)=>({...pt(u),...metadata(u),team:u.team==='A'||u.team==='blue'?'A':u.team==='E'||u.team==='red'?'E':String(u.sourceId28||'').startsWith('red-')?'E':'A',radius:num(u.radius??7.2,3,20,'泉水半径')}));if(new Set(m.fountains28.map(f=>f.team)).size!==2)throw Error('泉水必须各包含蓝方和红方一个');}
  m.solids23=solids(m.walls23,m);m.props=[];m.jungle=[];m.walls=[];m.jungleWalls=[];m.jungleGates=[];m.junglePaths=[];
  return m;
 }
 function warnings(m){const out=[],d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);for(const [key,label]of [['camps','营地'],['objectives','首领'],['towersA','蓝方塔'],['towersE','红方塔'],['brushes','草丛'],['fountains28','泉水']])(m[key]||[]).forEach((p,i)=>{if(m.solids23.some(s=>d(p,s)<s.r+1.3))out.push({p,text:label+' '+(i+1)+' 中心位于墙体碰撞范围'});});for(const key of ['allyBase','enemyBase'])if(m.solids23.some(s=>d(m[key],s)<s.r+10))out.push({p:m[key],text:'水晶附近 10 单位内有墙体，请检查泉水与出生空间'});for(const [i,p]of [...m.camps,...m.objectives].entries())if([...m.towersA,...m.towersE].some(t=>d(p,t)<t.range+4))out.push({p,text:'野区点位 '+(i+1)+' 与防御塔范围接近或重叠'});for(const l of m.lanes){let hit=false;for(let i=1;i<l.points.length;i++)if(m.solids23.some(s=>segment(s,l.points[i-1],l.points[i])<s.r+m.laneW/2)){hit=true;break;}if(hit)out.push({p:l.points[Math.floor(l.points.length/2)],text:l.id+' 路的道路边缘与墙体接近或重叠'});}return out;}
 return {clone,inside,segment,solids,normalize,warnings};
})();
if(typeof module!=='undefined')module.exports=MapStudio25;

// Editor saves are restricted to a browser on the host PC; players only read published maps.
const studioBase25=studioSources171['prts-reference28']?.map||studioSources171['prts-rift23'].map;
function studioNormalize28(raw){return MapStudio25.normalize(raw,studioSources171[raw?.sourceMapId28||(raw?.reference28?'prts-reference28':'prts-rift23')]?.map||studioBase25);}
const studioDir25=process.env.ARK_MAP_STUDIO_DIR||path.join(process.env.LOCALAPPDATA||os.homedir(),'Arknight MOBA','地图工作室');
const studioFile25=path.join(studioDir25,'自定义地图.json');
function studioRegister25(m){config.maps17[m.id]={map:m,solids:m.solids23};}
try{if(fs.existsSync(studioFile25))studioRegister25(studioNormalize28(JSON.parse(fs.readFileSync(studioFile25,'utf8'))));}catch(e){lanStartupLog('Custom map ignored: '+e.message);}
async function studioRoute25(req,res,url){
 if(req.method==='GET'&&['/map-editor','/PRTS地图编辑器.html'].includes(decodeURI(url.pathname))){const p=path.join(dir,'PRTS地图编辑器.html');res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});fs.createReadStream(p).pipe(res);return true;}
 if(req.method==='GET'&&url.pathname==='/editor-map.js'){res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store'});res.end('window.ARK_EDITOR_MAP25='+JSON.stringify(config.maps17['custom-editor25']?.map||null).replace(/</g,'\\u003c')+';');return true;}
 if(url.pathname!=='/api/editor/map')return false;
 if(req.method==='GET'){json(res,200,{map:config.maps17['custom-editor25']?.map||null});return true;}
 if(req.method!=='POST'){json(res,405,{error:'不支持的操作'});return true;}
 const addr=req.socket.remoteAddress,host=req.headers.host||'';
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(addr)||!(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host))||req.headers.origin!=='http://'+host){json(res,403,{error:'请在房主电脑使用 localhost 或 127.0.0.1 的游戏地址保存地图。'});return true;}
 if([...rooms.values()].some(r=>r.mapId==='custom-editor25')){json(res,409,{error:'自定义地图正在房间中使用，请所有玩家退出该房间后再保存，避免联机地图不一致。'});return true;}
 let length=0,chunks=[];for await(const c of req){length+=c.length;if(length>16000000)throw Error('地图文件超过 16 MB');chunks.push(c);}
 const m=studioNormalize28(JSON.parse(Buffer.concat(chunks).toString()));
 fs.mkdirSync(studioDir25,{recursive:true});const temp=studioFile25+'.tmp';fs.writeFileSync(temp,JSON.stringify(m,null,2));
 if(fs.existsSync(studioFile25))fs.copyFileSync(studioFile25,path.join(studioDir25,'上次保存.json'));
 fs.renameSync(temp,studioFile25);studioRegister25(m);json(res,200,{ok:true,id:m.id,warnings:MapStudio25.warnings(m).length});return true;
}

const round=n=>+n.toFixed(8);
function distanceToSegment(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz,t=den?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/den)):0;return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);}
function geometry1517(v,f){
 if(Array.isArray(v))return v.map(a=>geometry1517(a,f));if(!v||typeof v!=='object')return v;
 const o={};for(const[k,a]of Object.entries(v)){
  if(/pixel|imageSize/i.test(k)||/^expansion\d+/.test(k)||['theme','amb','view9','styleSource28','compact29'].includes(k)){o[k]=structuredClone(a);continue;}
  if((k==='pxPerWorldX'||k==='pxPerWorldZ')&&typeof a==='number'){o[k]=a/f;continue;}
  if(typeof a==='number'&&['x','z','half','halfX','halfZ','laneW','riverW','laneHalf','r','rx','rz','radius','pitRadius','width','depth','nominalWidth','halfLength','halfWidth','laneHalfWidth'].includes(k))o[k]=a*f;
  else o[k]=geometry1517(a,f);
 }return o;
}
function collision157(map){
 if(map.expansion1517&&!map.unscaledCollision1517){const factor=map.expansion1517.factor,raw=geometry1517(map,1/factor);delete raw.expansion1517;raw.unscaledCollision1517=true;return geometry1517(collision157(raw),factor);}

 const scale=map.expansion149j.scale,H=map.halfX,raw=[];
 const lanes=map.lanes.flatMap(l=>l.points.slice(1).map((b,i)=>({a:l.points[i],b})));
 const distance=p=>Math.min(...lanes.map(s=>distanceToSegment(p,s.a,s.b)));
 const add=(x,z,r)=>raw.push({x:round(x),z:round(z),r});
 const building=(x,z,w,d)=>{for(let gx=x-w/2+1;gx<=x+w/2+1e-8;gx+=1.7)for(let gz=z-d/2+1;gz<=z+d/2+1e-8;gz+=1.7)add(gx,gz,1.15);};
 const blocks=[[-54,12,5,9],[-38,26,8,4],[-15,-55,7,4]].map(([x,z,w,d])=>[x*scale,z*scale,w,d]).filter(([x,z,w,d])=>!map.camps.some(c=>Math.hypot(Math.max(0,Math.abs(c.x-x)-w/2),Math.max(0,Math.abs(c.z-z)-d/2))<8.6));
 for(const sign of[-1,1])for(const[x,z,w,d]of blocks)building(x*sign,z*sign,w,d);
 for(const sign of[-1,1])for(const v of[-48,-24,0,24,48]){building(v*scale,75*scale*sign,12,6);building(75*scale*sign,v*scale,6,12);}
 for(const c of map.camps)for(let j=5;j<20;j++){const a=c.open+j*Math.PI/12,x=c.x+Math.cos(a)*(c.pitRadius??7.6)*(6.4/7.6),z=c.z+Math.sin(a)*(c.pitRadius??7.6)*(6.4/7.6);if(distance({x,z})<8.3||Math.abs(x+z)/Math.SQRT2<9.8)continue;add(x,z,1);}
 for(const sign of[-1,1])for(const[x,z]of[[-48,43],[-43,51],[-22,49]]){const p={x:x*scale*sign,z:z*scale*sign};if(distance(p)>=10)add(p.x,p.z,1.8);}
 for(const o of map.objectives||[])for(let i=0;i<12;i++){if([1,2,7,8].includes(i))continue;const a=i*Math.PI/6;add(o.x+Math.cos(a)*10.2,o.z+Math.sin(a)*10.2,1);}
 for(const w of map.jungleWalls){const n=Math.ceil(Math.hypot(w.b.x-w.a.x,w.b.z-w.a.z)/1.2);for(let j=0;j<=n;j++)add(w.a.x+(w.b.x-w.a.x)*j/n,w.a.z+(w.b.z-w.a.z)*j/n,w.width/2);}
 const clear=(map.laneW||16)/2+2,river=(map.riverW||18)/2+1.5;
 const corridors=[...lanes.map(s=>({...s,r:map.laneW/2})),{a:map.allyBase,b:map.enemyBase,r:clear},{a:{x:-H,z:-H},b:{x:H,z:H},r:clear},{a:{x:-H,z:H},b:{x:H,z:-H},r:river}];
 const positive=[];
 for(const p of raw){if(!map.editor157?.geometryChanged&&!(p.x>0||(p.x===0&&p.z>=0)))continue;if(corridors.some(s=>distanceToSegment(p,s.a,s.b)<s.r+p.r))continue;if(positive.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<Math.min(p.r,q.r)*.9))continue;positive.push(p);}
 if(map.editor157?.geometryChanged)return positive;
 return positive.flatMap(p=>p.x===0&&p.z===0?[p]:[p,{x:-p.x,z:-p.z,r:p.r}]);
}
/* Shared editor / offline / server schema. Only trusted catalogs provide art and rules. */
/* v1.6: one geometry contract for arena import, editor, server and client. */
const Arena160=(()=>{
 const id='summoners-rift-14-1',copy=o=>JSON.parse(JSON.stringify(o));
 function inside(p,ps){let yes=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)yes=!yes;}return yes;}
 function segment(p,a,b){const x=b.x-a.x,z=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1)));return Math.hypot(p.x-a.x-t*x,p.z-a.z-t*z);}
 function is(m){return m?.arena160===true||m?.id===id||m?.id==='custom-'+id||m?.sourceMapId157===id;}
 function normalize(raw,base){
  const m=copy(raw),h=m.halfX;if(!Number.isFinite(h)||h<80||h>180)throw Error('竞技场尺寸须为 80～180');
  const point=p=>{if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.abs(p.x)>h+.0001||Math.abs(p.z)>h+.0001)throw Error('地图坐标超出边界');};
  if(typeof m.name!=='string'||!m.name.trim()||m.name.length>40||/[<>\x00-\x1f]/.test(m.name))throw Error('地图名称不正确');
  for(const [key,max]of [['walls23',160],['brushes',160],['surfaces28',512],['camps',60],['objectives',8],['crabs',12],['landmarks28',128],['towersA',32],['towersE',32],['fountains28',2]]){if(!Array.isArray(m[key])||m[key].length>max)throw Error('地图字段无效：'+key);for(const q of m[key]){if(q.points||q.points28){const a=q.points||q.points28;if(a.length<3||a.length>12000)throw Error('多边形顶点数量无效');a.forEach(point);}else point(q);}}
  point(m.allyBase);point(m.enemyBase);if(m.lanes?.length!==3)throw Error('竞技场必须保留三路');for(const l of m.lanes){if(!['top','mid','bot'].includes(l.id)||l.points.length<2||l.points.length>64)throw Error('兵线路点无效');l.points.forEach(point);}
  for(const p of [...m.camps,...m.objectives])if(!['blue','red','wolf','gromp','golem','raptor'].includes(p.kind))throw Error('无效的营地模型');
  for(const t of [...m.towersA,...m.towersE])if(!(t.range>=1&&t.range<=40&&t.hp>0&&t.hp<=100000&&t.ad>=0&&t.ad<=10000))throw Error('防御塔参数无效');
  for(const w of m.walls23)if(!Array.isArray(w.points)||!Number.isFinite(w.height)||w.height<.2||w.height>15)throw Error('墙体高度须为 0.2～15');
  for(const b of m.brushes)if(b.points28&&!Array.isArray(b.points28)||b.a!=null&&!Number.isFinite(b.a))throw Error('草丛参数无效');
  for(const f of m.fountains28)if(!['A','E'].includes(f.team)||!Number.isFinite(f.radius)||f.radius<2||f.radius>30)throw Error('泉水参数无效');
  if(m.fountains28.length!==2||new Set(m.fountains28.map(f=>f.team)).size!==2)throw Error('须保留双方各一处泉水');
  if(m.paving28){const p=m.paving28;if(p.palette?.length>32||p.palette?.some(c=>!/^#[0-9a-f]{6}$/i.test(c)))throw Error('石板配色无效');for(const a of [p.underlay,p.tiles]){if(!Array.isArray(a)||a.length>16000)throw Error('石板数量无效');for(const t of a){if(t.p.length<3||t.p.length>2048||!Number.isInteger(t.c)||t.c<0||t.c>=p.palette.length)throw Error('石板参数无效');t.p.forEach(v=>point({x:v[0],z:v[1]}));}}}
  m.arena160=true;const source185=(raw.sourceMapId157==='sanctuary-forest-185'||raw.id==='sanctuary-forest-185'||raw.id==='custom-sanctuary-forest-185')?'sanctuary-forest-185':id;m.id='custom-'+source185;m.sourceMapId157=source185;m.layout='ark-three-lane';m.mode='standard';m.teamSize=5;m.half=m.halfZ=h;m.view9={az:Math.PI*1.5,el:.78,north:'x',east:'z'};
  m.arenaDecor160=copy(base?.arenaDecor160||raw.arenaDecor160||[]);m.theme=copy(base?.theme||m.theme);if(base?.mob)m.mob=copy(base.mob);m.solids23=solids(m);m.solids149j=copy(m.solids23);return m;
 }
 function warnings(m){const messages=[];for(const q of [...m.camps,...m.objectives,...m.crabs])if(m.walls23.some(w=>w.collision!==false&&w.blocking28!==false&&inside(q,w.points)))messages.push((q.name||q.id||'营地')+'中心落在阻挡墙体内，请调整位置');for(const l of m.lanes)for(const q of l.points.slice(1,-1))if(m.walls23.some(w=>w.collision!==false&&w.blocking28!==false&&inside(q,w.points))){messages.push(l.id+'路存在墙内路点，兵线会尝试绕行');break;}return [...new Set(messages)];}
 function solids(m){const out=[],seen=new Set;for(const w of m.walls23||[]){if(w.collision===false||w.blocking28===false)continue;for(let i=0;i<w.points.length;i++){const a=w.points[i],b=w.points[(i+1)%w.points.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.1));for(let j=0;j<n;j++){const x=+(a.x+(b.x-a.x)*j/n).toFixed(4),z=+(a.z+(b.z-a.z)*j/n).toFixed(4),k=x+','+z;if(!seen.has(k)){seen.add(k);out.push({x,z,r:.22,sourceWall28:w.id});}}}}return out;}
 return {id,is,copy,inside,segment,normalize,solids,warnings};
})();

const MAP_STUDIO_IDS157=['sanctuary-forest-185','summoners-rift-14-1','chernobog-crossing','chernobog-industrial','chernobog-painted','prts-duel149h'];
const MapStudio157=(()=>{
 const clone=o=>JSON.parse(JSON.stringify(o)),round=n=>+n.toFixed(8);
 const customId=id=>'custom-'+id;
 const source=raw=>MAP_STUDIO_IDS157.find(id=>id===(raw?.sourceMapId157||raw?.sourceMapId28||raw?.id))||null;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function polygons(walls,duel,scale1517=1){
  const out=[],step=1.6*scale1517,r=(duel?.78:.9)*scale1517;
  for(const w of walls||[]){if(w.collision===false||w.blocking28===false)continue;const ps=w.points;
   for(let x=Math.min(...ps.map(p=>p.x));x<=Math.max(...ps.map(p=>p.x));x+=step)for(let z=Math.min(...ps.map(p=>p.z));z<=Math.max(...ps.map(p=>p.z));z+=step)if(MapStudio25.inside({x,z},ps)){out.push({x:round(x),z:round(z),r,sourceWall28:w.id,boss:!!w.boss});if(out.length>24000)throw Error('墙体面积过大，请减少墙体后再保存');}
  }return out;
 }
 function normalize(raw,base){
  if(Arena160.is(raw))return Arena160.normalize(raw,base);
  const id=source(raw);if(!id)return MapStudio25.normalize(raw,base);
  if(!base||base.id!==id)throw Error('未找到对应的当前版本底图');
  const m=clone(base),duel=id==='prts-duel149h';if(!raw.expansion1517)delete m.expansion1517;
  const num=(v,min,max,label)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error(label+' 必须为 '+min+'～'+max+' 的数字');return v;};
  const text=(v,label,max=40)=>{if(typeof v!=='string'||!v.trim()||v.length>max||/[<>\x00-\x1f]/.test(v))throw Error(label+'格式不正确');return v.trim();};
  const arr=(v,min,max,label)=>{if(!Array.isArray(v)||v.length<min||v.length>max)throw Error(label+'数量应为 '+min+'～'+max);return v;};
  const h=num(raw.halfX,80,180,'地图半径'),pt=p=>({x:num(p?.x,-h+.1,h-.1,'X 坐标'),z:num(p?.z,-h+.1,h-.1,'Z 坐标')});
  const uid=(s,f)=>typeof s==='string'&&/^[\w-]{1,100}$/.test(s)?s:f;
  const point=(p,keys=[])=>{const out=pt(p);if(p.id)out.id=uid(p.id,'point');for(const k of keys)if(p[k]!==undefined)out[k]=p[k];return out;};
  const kind=v=>{if(!['blue','red','wolf','raptor','golem','gromp'].includes(v))throw Error('无效野怪类型');return v;};
  m.id=customId(id);m.sourceMapId157=id;m.version='editor-1.5.7';m.name=text(raw.name,'地图名称');m.half=m.halfX=m.halfZ=h;
  m.brief17='地图工作室 · '+(duel?'1V1':'5V5');m.rules17='自定义布局 · '+(duel?'单路双人':'三路十人');
  m.mode=duel?'duel':'standard';m.teamSize=duel?1:5;m.art17=base.art17;
  m.laneW=num(raw.laneW,6,24,'道路宽度');m.laneHalf=m.laneW/2;m.riverW=duel?0:num(raw.riverW,6,26,'河道宽度');
  m.allyBase=pt(raw.allyBase);m.enemyBase=pt(raw.enemyBase);
  m.lanes=arr(raw.lanes,duel?1:3,duel?1:3,'兵线').map((l,i)=>({id:duel?'mid':['top','mid','bot'][i],points:arr(l.points,2,32,'兵线路点').map(pt)}));
  // The three native art variants share the authored diagonal river; 1V1 has no river.
  m.river23=duel?[]:(raw.river23?.length?raw.river23.map(pt):[{x:-h+.1,z:h-.1},{x:h-.1,z:-h+.1}]);
  for(const key of ['towersA','towersE'])m[key]=arr(raw[key],1,16,'防御塔').map((p,i)=>{const o=point(p);o.id=uid(p.id,key+'-'+i);o.range=num(p.range,8,30,'防御塔范围');o.inner=!!p.inner;o.lane=duel?'mid':['top','mid','bot'].includes(p.lane)?p.lane:'mid';for(const[k,lo,hi]of [['hp',100,50000],['ad',0,5000],['armor',0,1000],['mr',0,1000]])if(p[k]!==undefined)o[k]=num(p[k],lo,hi,'防御塔 '+k);return o;});
  m.camps=arr(raw.camps,0,duel?0:30,'野怪营地').map((p,i)=>({...pt(p),id:uid(p.id,'camp-'+i),kind:kind(p.kind),team:p.team==='E'?'E':'A',open:num(p.open??0,-Math.PI*4,Math.PI*4,'营地开口方向'),pitRadius:num(p.pitRadius??7.6,4,15,'营地半径')}));
  m.objectives=arr(raw.objectives,0,duel?0:4,'首领').map((p,i)=>({...pt(p),id:uid(p.id,'boss-'+i),kind:kind(p.kind),name:text(p.name,'首领名称'),label:text(p.label||p.name,'首领标签'),hp:num(p.hp,1000,50000,'首领生命')}));
  if(new Set(m.objectives.map(p=>p.id)).size!==m.objectives.length)throw Error('首领 ID 不可重复');
  m.crabs=arr(raw.crabs,0,duel?0:6,'河蟹').map(p=>({...pt(p),hp:num(p.hp??1200,100,10000,'河蟹生命'),gold:num(p.gold??150,0,1000,'河蟹奖励')}));
  m.brushes=arr(raw.brushes,0,100,'草丛').map((p,i)=>({...pt(p),id:uid(p.id,'brush-'+i),kind:typeof p.kind==='string'?p.kind:'custom',rx:num(p.rx,1,30,'草丛 X 半径'),rz:num(p.rz,1,30,'草丛 Z 半径'),a:num(p.a??0,-Math.PI*2,Math.PI*2,'草丛方向')}));
  m.fountains28=arr(raw.fountains28,2,2,'泉水').map((p,i)=>({...pt(p),team:p.team==='E'?'E':'A',radius:num(p.radius??7.2,3,20,'泉水半径')}));if(new Set(m.fountains28.map(p=>p.team)).size!==2)throw Error('泉水应分别属于红蓝两方');
  m.jungleWalls=arr(raw.jungleWalls||[],0,duel?0:150,'野区实体墙').map((w,i)=>({id:uid(w.id,'ridge-edit-'+i),kind:typeof w.kind==='string'?w.kind:'edge',a:pt(w.a),b:pt(w.b),width:num(w.width,1,15,'墙体厚度'),height:num(w.height,.2,10,'墙体高度')}));
  for(const w of m.jungleWalls)if(Math.hypot(w.a.x-w.b.x,w.a.z-w.b.z)<.1)throw Error('墙体两端不可重合');
  m.walls23=arr(raw.walls23||[],0,100,'多边形墙体').map((w,i)=>{const points=arr(w.points,3,100,'墙顶点').map(pt);let area=0;for(let a=0;a<points.length;a++){const p=points[a],q=points[(a+1)%points.length];area+=p.x*q.z-q.x*p.z;for(let b=a+2;b<points.length;b++){if(a===0&&b===points.length-1)continue;const r=points[b],s=points[(b+1)%points.length],cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);if(cross(p,q,r)*cross(p,q,s)<0&&cross(r,s,p)*cross(r,s,q)<0)throw Error('墙体顶点不可交叉');}}if(Math.abs(area)<.1)throw Error('墙体面积过小');return{id:uid(w.id,'wall-'+i),points,height:num(w.height,.2,10,'墙高'),collision:w.collision!==false&&w.blocking28!==false,blocking28:w.collision!==false&&w.blocking28!==false,boss:!!w.boss};});
  const geometry=['halfX','laneW','riverW','allyBase','enemyBase','lanes','camps','objectives','jungleWalls','walls23'];
  const shape=o=>Object.fromEntries(geometry.map(k=>[k,k==='camps'?(o[k]||[]).map(({x,z,open,pitRadius})=>({x,z,open,pitRadius})):k==='walls23'?(o[k]||[]).map(({points,height,collision,blocking28})=>({points,height,collision:collision!==false&&blocking28!==false})):o[k]||[]]));
  m.editor157={version:1,source:id,geometryChanged:!same(shape(m),shape(base)),symmetry:raw.editor157?.symmetry!==false};
  let solids;if(!m.editor157.geometryChanged)solids=clone(base.solids149j||base.solids23||[]);else if(duel)solids=polygons(m.walls23,true,m.expansion1517?.factor||1);else solids=collision157(m).concat(polygons(m.walls23,false,m.expansion1517?.factor||1));
  m.solids23=solids;if(!duel)m.solids149j=clone(solids);
  return m;
 }
 function warnings(m){if(Arena160.is(m))return Arena160.warnings(m);const messages=MapStudio25.warnings(m),all=m.solids23||[];for(const k of ['camps','brushes','towersA','towersE'])for(const p of m[k]||[]){const opposite=k==='towersA'?'towersE':k==='towersE'?'towersA':k;if(!(m[opposite]||[]).some(q=>Math.hypot(p.x+q.x,p.z+q.z)<.3))messages.push({p,text:'中心对称提示：'+k+' 缺少对侧点位'});}return messages;}
 return {clone,customId,source,normalize,warnings,polygons};
})();
if(typeof module!=='undefined')module.exports=MapStudio157;

function studioTemplate157(map,solids){const m=JSON.parse(JSON.stringify(map));m.sourceMapId157=m.id;m.walls23=m.walls23||[];m.jungleWalls=m.jungleWalls||[];m.river23=m.river23||[{x:-m.halfX+.1,z:m.halfX-.1},{x:m.halfX-.1,z:-m.halfX+.1}];m.fountains28=m.fountains28||['A','E'].map(team=>{const b=team==='A'?m.allyBase:m.enemyBase,d=Math.hypot(b.x,b.z)||1;return{x:b.x+b.x/d*15,z:b.z+b.z/d*15,team,radius:7.2}});for(const k of ['camps','crabs','towersA','towersE','fountains28'])m[k].forEach((p,i)=>p.id=p.id||k+'-'+i);m.solids23=JSON.parse(JSON.stringify(solids||m.solids149j||m.solids23||[]));return m;}
// Four independent map workspaces. Existing v25 saves and LAN protections remain valid.
const studioCatalog157=()=>Object.fromEntries(MAP_STUDIO_IDS157.map(id=>[id,studioTemplate157(studioSources171[id].map,studioSources171[id].solids)]));
const studioFile157=id=>path.join(studioDir25,'自定义_'+id+'.json');
function studioNormalize157(raw){const id=MapStudio157.source(raw);if(!id)throw Error('请选择当前五张地图中的一张');return MapStudio157.normalize(raw,studioCatalog157()[id]);}
function studioSaved157(){return Object.fromEntries(MAP_STUDIO_IDS157.map(id=>[id,config.maps17[MapStudio157.customId(id)]?.map]).filter(([,m])=>m));}
for(const id of MAP_STUDIO_IDS157)try{if(fs.existsSync(studioFile157(id)))studioRegister25(studioNormalize157(JSON.parse(fs.readFileSync(studioFile157(id),'utf8'))));}catch(e){lanStartupLog('地图工作稿读取失败 '+id+': '+e.message);}
async function studioRoute157(req,res,url){
 if(req.method==='GET'&&url.pathname==='/api/editor/catalog'){json(res,200,{version:'1.7.1',maps:Object.fromEntries(Object.entries(studioCatalog157()).filter(([id])=>["sanctuary-forest-185","summoners-rift-14-1","prts-duel149h"].includes(id))),saved:studioSaved157()});return true;}
 if(req.method==='GET'&&url.pathname==='/editor-map.js'){res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store'});res.end('window.ARK_EDITOR_MAP25='+JSON.stringify(config.maps17['custom-editor25']?.map||null).replace(/</g,'\\u003c')+';window.ARK_EDITOR_MAPS157='+JSON.stringify(studioSaved157()).replace(/</g,'\\u003c')+';');return true;}
 if(url.pathname!=='/api/editor/map')return false;
 if(req.method==='GET'){const id=url.searchParams.get('base');json(res,200,{map:id?studioSaved157()[id]||null:config.maps17['custom-editor25']?.map||null,maps:studioSaved157()});return true;}
 if(req.method!=='POST'){json(res,405,{error:'不支持的操作'});return true;}
 const addr=req.socket.remoteAddress,host=req.headers.host||'';
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(addr)||!(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host))||req.headers.origin!=='http://'+host){json(res,403,{error:'请在房主电脑使用 localhost 或 127.0.0.1 的游戏地址保存地图。'});return true;}
 let length=0,chunks=[];for await(const c of req){length+=c.length;if(length>16000000)throw Error('地图文件超过 16 MB');chunks.push(c);}
 const raw=JSON.parse(Buffer.concat(chunks).toString()),id=MapStudio157.source(raw),m=id?studioNormalize157(raw):studioNormalize28(raw),file=id?studioFile157(id):studioFile25;
 if([...rooms.values()].some(r=>r.mapId===m.id)){json(res,409,{error:'这张自定义地图正在房间中使用，请退出该房间后再保存。其他地图仍可编辑。'});return true;}
 fs.mkdirSync(studioDir25,{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(m,null,2));if(fs.existsSync(file))fs.copyFileSync(file,file.replace(/\.json$/,'_上次保存.json'));fs.renameSync(file+'.tmp',file);studioRegister25(m);
 json(res,200,{ok:true,id:m.id,source:id,warnings:(id?MapStudio157:MapStudio25).warnings(m).length});return true;
}

const uiThemeFile26=path.join(process.env.ARK_UI_SETTINGS_DIR||path.join(process.env.LOCALAPPDATA||os.homedir(),'Arknight MOBA'),'ui-theme.txt');
async function themeRoute26(req,res,url){
 if(url.pathname!=='/api/ui-theme')return false;
 if(req.method!=='POST'){json(res,405,{error:'不支持的操作'});return true;}
 const addr=req.socket.remoteAddress,host=req.headers.host||'';
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(addr)||!(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host))||req.headers.origin!=='http://'+host){json(res,403,{error:'只能在本机同步启动器主题'});return true;}
 const b=await body(req);if(!['prts','industrial','champion'].includes(b.theme)){json(res,400,{error:'无效主题'});return true;}
 fs.mkdirSync(path.dirname(uiThemeFile26),{recursive:true});fs.writeFileSync(uiThemeFile26+'.tmp',b.theme);fs.renameSync(uiThemeFile26+'.tmp',uiThemeFile26);json(res,200,{ok:true,theme:b.theme});return true;
}

// Record on the authority; opponents' unseen states are never sent during play.
const replayRoot165=path.join(process.env.ARK_REPLAY_DIR||path.join(process.env.LOCALAPPDATA||os.homedir(),'Arknight MOBA'),'replays-v1');
const replayOwners165=new Map();
const replayWrites165=new Set();
/* REPLAY_STATIC173_SERVER_BEGIN */
function replayMetaWriter173(){
 let source=null,mapJSON=null;
 const counts={mapSerializations:0,compactSerializations:0,fallbacks:0};
 function clear(){source=null;mapJSON=null;}
 function encode(meta){
  // Only the registered core sink's frozen private map is reusable. Other
  // callers and disabled core mode retain ordinary JSON.stringify semantics.
  if(!meta||typeof meta!=='object'||typeof meta.toJSON==='function'||!meta.map||typeof meta.map.toJSON==='function'||!Object.isFrozen(meta.map)){
   clear();counts.fallbacks++;return JSON.stringify(meta);
  }
  try{
   if(source!==meta.map){const value=JSON.stringify(meta.map);if(typeof value!=='string')throw Error('Non-JSON replay map');source=meta.map;mapJSON=value;counts.mapSerializations++;}
   // Preserve even the original key order without matching a token inside
   // user strings or nested metadata. All non-map fields use normal JSON.
   const before=Object.create(null),after=Object.create(null);let found=false;
   for(const key of Object.keys(meta)){if(key==='map'){found=true;continue;}(found?after:before)[key]=meta[key];}
   if(!found)throw Error('Replay map must be an enumerable field');
   const left=JSON.stringify(before),right=JSON.stringify(after);
   counts.compactSerializations++;
   return left.slice(0,-1)+(left.length>2?',':'')+'"map":'+mapJSON+(right.length>2?','+right.slice(1):'}');
  }catch{clear();counts.fallbacks++;return JSON.stringify(meta);}
 }
 return {encode,clear,status(){return {...counts,retainedMap:source!==null,cachedBytes:mapJSON?.length||0};}};
}
/* REPLAY_STATIC173_SERVER_END */

function attachServerReplay165(r){
 const id=crypto.randomUUID(),folder=path.join(replayRoot165,id);try{fs.mkdirSync(folder,{recursive:true});}catch(e){lanStartupLog('Replay storage unavailable: '+e.message);return;}r.replayId165=id;
 replayOwners165.set(id,{players:r.players.map(p=>p.token),r});
 let pending=Promise.resolve();const metaWriter173=replayMetaWriter173();
 const sink173=(meta,chunk)=>{pending=pending.then(async()=>{const gzip=require('util').promisify(require('zlib').gzip);const data=await gzip(Buffer.from(JSON.stringify(chunk)),{level:3});await fs.promises.writeFile(path.join(folder,chunk.index+'.json.gz'),data);const tmp=path.join(folder,'meta.tmp');await fs.promises.writeFile(tmp,metaWriter173.encode(meta));for(let attempt=0;;attempt++){try{await fs.promises.rename(tmp,path.join(folder,'meta.json'));break;}catch(e){if(attempt>=8||!['EPERM','EACCES','EBUSY'].includes(e.code))throw e;await new Promise(resolve=>setTimeout(resolve,60));}} }).catch(e=>lanStartupLog('Replay save failed: '+e.message));r.replayPending165=pending;replayWrites165.add(pending);const current=pending;pending.finally(()=>{replayWrites165.delete(current);if(meta.complete){metaWriter173.clear();const own=replayOwners165.get(id);if(own)own.r=null;}});return pending;};ReplayStaticPerformance173.registerLocalSink(sink173);r.match.startReplay165(sink173,{id,mode:'lan'});
}
async function replayRoute165(req,res,url){
 if(!url.pathname.startsWith('/api/replays165'))return false;
 if(req.method!=='GET'){json(res,405,{error:'只读回放接口'});return true;}
 const auth=credential(req),local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress),token=(req.headers.authorization||'').replace(/^Bearer /,'');
 const allowed=id=>{const own=replayOwners165.get(id);if(own?.r?.match&&!own.r.match.replay165?.done)return false;return (!lobby199.publicMode&&local)||!!own?.players.includes(token);};
 if(url.pathname==='/api/replays165'){
  const rows=[];for(const f of await fs.promises.readdir(replayRoot165).catch(()=>[])){if(!/^[a-zA-Z0-9-]+$/.test(f)||!allowed(f))continue;try{rows.push(JSON.parse(await fs.promises.readFile(path.join(replayRoot165,f,'meta.json'),'utf8')));}catch{}}
  json(res,200,{replays:rows.sort((a,b)=>b.created-a.created),recording:auth?.r?.replayId165||null});return true;
 }
 const m=url.pathname.match(/^\/api\/replays165\/([a-zA-Z0-9-]+)\/(meta|\d+)$/);if(!m){json(res,404,{error:'回放不存在'});return true;}
 if(!allowed(m[1])){json(res,403,{error:'完整回放仅对局结束后开放给参战玩家'});return true;}
 const file=path.join(replayRoot165,m[1],m[2]==='meta'?'meta.json':m[2]+'.json.gz');if(!fs.existsSync(file)){json(res,404,{error:'回放文件不存在'});return true;}
 // Close the metadata file before responding so Windows allows atomic replacement.
 if(m[2]==='meta'){json(res,200,JSON.parse(await fs.promises.readFile(file,'utf8')));return true;}
 res.writeHead(200,{'Content-Type':'application/gzip','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);return true;
}

/* PUBLIC_LOBBY199_BEGIN */
const lobby199=(function install(){
 const publicMode=process.env.ARK_PUBLIC_MODE==='1',num=(k,f,min,max)=>{const v=Number(process.env[k]);return Number.isFinite(v)&&v>=min&&v<=max?Math.trunc(v):f;};
 const limits={rooms:num('ARK_MAX_ROOMS',publicMode?4:16,1,16),spectatorsPerRoom:num('ARK_MAX_SPECTATORS',4,1,16),delaySeconds:10,snapshotHz:4,bufferBytesPerRoom:8*1024*1024,emptyRoomSeconds:num('ARK_EMPTY_ROOM_SECONDS',publicMode?120:600,60,3600)};
 const metadata=new WeakMap(),buffers=new WeakMap(),prepared=new WeakMap(),createdRooms=new WeakMap(),reservations=new WeakSet(),spectators=new Map(),buckets=new Map();let pendingCreates=0;
 const createdAt=Date.now(),denied=(message,status=403)=>{const e=new Error(message);e.statusCode=status;throw e;};
 const text=(v,f,max=32)=>{if(v==null||v==='')return f;if(typeof v!=='string'||v.length>max||/[<>\x00-\x1f]/.test(v))denied('房间名称格式不正确',400);return v.trim()||f;};
 const token=req=>req.headers.authorization?.replace(/^Bearer /,'')||new URL(req.url,'http://local').searchParams.get('token');
 const ip=req=>{const remote=req.socket.remoteAddress||'unknown';if(publicMode&&process.env.ARK_TRUST_PROXY==='1'&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote)){const real=req.headers['x-real-ip'];if(typeof real==='string'&&require('node:net').isIP(real))return real;}return remote;};
 function rate(req,kind,max){if(!publicMode)return;const key=ip(req)+'|'+kind,now=Date.now(),v=buckets.get(key);if(!v||now-v.at>=60000){buckets.set(key,{at:now,n:1});return;}if(++v.n>max)denied('操作过于频繁，请稍后重试',429);}
 function pass(value){if(value==null||value==='')return null;if(typeof value!=='string'||value.length>128)denied('房间密码格式不正确',400);return value;}
 const derive=(p,salt)=>new Promise((resolve,reject)=>crypto.scrypt(p,salt,32,(e,key)=>e?reject(e):resolve(key)));
 async function password(value){const p=pass(value);if(p===null)return null;const salt=crypto.randomBytes(16),key=await derive(p,salt);return{salt,key};}
 async function authorize(r,value){const entry=metadata.get(r)?.password;if(!entry)return;const p=pass(value);if(p===null)denied('房间密码不正确');const key=await derive(p,entry.salt);if(!crypto.timingSafeEqual(entry.key,key))denied('房间密码不正确');}
 const viewers=r=>[...spectators.values()].filter(s=>s.r===r&&Date.now()-s.seen<45000).length;
 function meta(r){const v=metadata.get(r);return{name:v?.name||'房间 '+r.code,visibility:v?.visibility||'public',passwordProtected:!!v?.password,spectators:viewers(r),spectatorDelaySeconds:limits.delaySeconds};}
 function listRoom(r){const info=meta(r),players=r.players.map(p=>({id:p.id,name:p.name,hero:p.hero,team:p.team,ready:!!p.ready,connected:Date.now()-p.seen<15000}));return{...info,code:r.code,mapId:r.mapId,mapName:config.maps17[r.mapId]?.map.name||'',phase:r.match?.result?'ended':r.phase||'waiting',started:!!r.match,count:players.length,players,capacity:roomTeamSize149h(r)*2,onlinePlayers:players.filter(p=>p.connected).length,updatedAt:Date.now(),latencyMs:null};}
 function lobby(){const list=[...rooms.values()].filter(r=>meta(r).visibility==='public').map(listRoom);return{rooms:list,publicMode,limits:{...limits},serverTime:Date.now(),stats:{rooms:rooms.size,publicRooms:list.length,onlinePlayers:[...rooms.values()].reduce((n,r)=>n+r.players.filter(p=>Date.now()-p.seen<15000).length,0),spectators:spectators.size,spectatorBufferBytes:[...rooms.values()].reduce((n,r)=>n+(buffers.get(r)?.bytes||0),0),spectatorBufferFrames:[...rooms.values()].reduce((n,r)=>n+(buffers.get(r)?.frames.length||0),0),uptimeSeconds:Math.floor((Date.now()-createdAt)/1000)}};}
 function abort(req){if(reservations.has(req)){reservations.delete(req);pendingCreates--;}const r=createdRooms.get(req);if(r&&!r.players.length&&rooms.get(r.code)===r)rooms.delete(r.code);createdRooms.delete(req);}
 async function guard(req,action,b){
  if(!b||typeof b!=='object'||Array.isArray(b))denied('请求格式不正确',400);
  if(publicMode){
   if(action==='balance149k'||['admin','training','editor','debug','dev'].includes(action))denied('公网房间不提供调试或管理写入');
   if((action==='create'||action==='options')&&b.dev===true)denied('公网房间不能开启沙盒');
   if(action==='command'&&(!['move','moveTo','attack','skill','learn','buy','sell','recall','recallCancel','heal','summon','item160','cost','buyHarvester','beacon1512','autoEquip171','customBuild171','costAi159G','evolveLogos195','talulahExtra','kaltsitCommand201','emote001'/* EMOTE001_PUBLIC_COMMAND */,'hexSelect206','hexActive206'/* HEX206_PUBLIC_COMMAND */].includes(b.type)||b.refreshObjective164!==undefined||b.costWave100!==undefined))denied('公网房间禁止调试指令');
  }
  if(action==='create'){
   rate(req,'create',num('ARK_CREATE_RATE',4,1,60));if(rooms.size+pendingCreates>=limits.rooms)denied('服务器房间数量已满',429);
   const visibility=b.visibility==null?'public':b.visibility;if(!['public','private'].includes(visibility))denied('房间公开状态无效',400);
   const name=text(b.roomName,'房间',32);reservations.add(req);pendingCreates++;
   try{const hashed=await password(b.password);delete b.password;prepared.set(b,{name,visibility,password:hashed});}catch(e){abort(req);throw e;}
  }else if(action==='join'){
   rate(req,'join',num('ARK_JOIN_RATE',30,1,180));const r=rooms.get(String(b.code));if(!r)denied('找不到房间',404);await authorize(r,b.password);delete b.password;if(rooms.get(r.code)!==r)denied('房间已关闭',410);
  }
 }
 function created(r,b,req){abort(req);createdRooms.set(req,r);const v=prepared.get(b)||{name:'房间',visibility:'public',password:null};metadata.set(r,v);prepared.delete(b);if(publicMode)r.dev=false;}
 function roomConfig(r){const c=roomConfig149h(r);return{hex206:{enabled:r.hexMode206===true},balance149k:c.balance149k,balance:c.balance,heroes:c.heroes,items:c.items,shop160:c.shop160,map:c.map,solids:c.solids};/* HEX206_SERVER */}
 function remove(s,reason='left'){if(!spectators.delete(s.token))return;if(s.stream&&!s.stream.destroyed){try{s.stream.write('data: '+JSON.stringify({role:'spectator',spectator:true,delayed:true,state:'ended',reason,delaySeconds:limits.delaySeconds,serverTime:Date.now()})+'\n\n');s.stream.end();}catch{}}s.stream=null;}
 function capture(r){
  if(!r.match||r.phase!=='playing')return;const now=Date.now();let b=buffers.get(r);if(!b){b={frames:[],bytes:0,last:0};buffers.set(r,b);}if(now-b.last<250)return;b.last=now;
  const snapshot=r.match.snapshot(),jsonText=JSON.stringify(snapshot),size=Buffer.byteLength(jsonText);if(size>1024*1024)return;
  const frame={at:now,json:jsonText,size,winner:snapshot.winner||null};b.frames.push(frame);b.bytes+=size;
  while(b.frames.length>64||b.bytes>limits.bufferBytesPerRoom||b.frames.length>1&&now-b.frames[0].at>16000){const old=b.frames.shift();b.bytes-=old.size;}
 }
 function send(s,force=false){
  const stream=s.stream;if(!stream||stream.destroyed)return;
  if(stream.writableLength>512*1024){remove(s,'slow-connection');return;}
  const now=Date.now(),b=buffers.get(s.r),cut=now-limits.delaySeconds*1000,frame=b?.frames.findLast(f=>f.at<=cut);
  if(frame&&frame.at===s.lastFrame&&!force)return;if(!frame&&!force&&now-s.sentAt<1000)return;
  const packet={role:'spectator',spectator:true,delaySeconds:limits.delaySeconds,delayed:true,state:frame?(frame.winner?'ended':'playing'):s.r.match?'buffering':'waiting',room:publicRoom(s.r),serverTime:now,...(frame?{sourceTime:frame.at}:{})};
  try{const prefix=JSON.stringify(packet);stream.write('data: '+(frame?prefix.slice(0,-1)+',"snapshot":'+frame.json+'}':prefix)+'\n\n');s.lastFrame=frame?.at||0;s.sentAt=now;s.seen=now;}catch{remove(s,'disconnected');}
 }
 async function route(req,res,url){
  if(publicMode&&((url.pathname.startsWith('/api/editor')&&req.method!=='GET')||url.pathname==='/api/ui-theme')){json(res,403,{error:'公网服务不提供本地管理写入'});return true;}
  if(req.method==='GET'&&url.pathname==='/api/lobby'){json(res,200,lobby());return true;}
  if(req.method==='GET'&&url.pathname==='/api/status'){json(res,200,{build:BUILD13,joinUrls:publicMode?[]:joinUrls,maps:Object.values(config.maps17).map(c=>({id:c.map.id,name:c.map.name,mode:c.map.mode||'standard',teamSize:c.map.teamSize===1||c.map.mode==='duel'?1:5,capacity:c.map.teamSize===1||c.map.mode==='duel'?2:10})),version:config.map.version,rooms:lobby().rooms,publicMode});return true;}
  if(req.method==='GET'&&url.pathname==='/api/spectator-stream'){
   const s=spectators.get(token(req));if(!s){json(res,401,{error:'观战凭据失效'});return true;}if(!rooms.has(s.r.code)){remove(s,'room-closed');json(res,410,{error:'房间已关闭'});return true;}
   if(s.stream)s.stream.end();s.stream=res;s.seen=Date.now();res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-store','Connection':'keep-alive','X-Accel-Buffering':'no'});res.write('retry: 2000\n\n');req.on('close',()=>{if(s.stream===res)s.stream=null;});send(s,true);return true;
  }
  if(req.method==='GET'&&url.pathname==='/api/events'&&spectators.has(token(req))){json(res,403,{error:'观战请使用只读延迟频道'});return true;}
  return false;
 }
 async function action(req,res,url,b,action){
  if(action==='spectate'){
   rate(req,'spectate',num('ARK_SPECTATE_RATE',20,1,180));const r=rooms.get(String(b.code));if(!r)denied('找不到房间',404);await authorize(r,b.password);delete b.password;if(rooms.get(r.code)!==r)denied('房间已关闭',410);
   if(viewers(r)>=limits.spectatorsPerRoom)denied('观战席已满',429);
   const tok=crypto.randomBytes(32).toString('hex'),s={token:tok,r,name:text(b.name,'观战者',24),seen:Date.now(),stream:null,lastFrame:0,sentAt:0};spectators.set(tok,s);
   json(res,200,{token:tok,code:r.code,role:'spectator',delaySeconds:limits.delaySeconds,room:publicRoom(r),protocol:PROTOCOL});return true;
  }
  const s=spectators.get(token(req));
  if(s){s.seen=Date.now();if(!rooms.has(s.r.code)){remove(s,'room-closed');denied('房间已关闭',410);}
   if(['spectator-heartbeat','heartbeat'].includes(action)){json(res,200,{room:publicRoom(s.r),role:'spectator',delaySeconds:limits.delaySeconds,serverTime:Date.now(),protocol:PROTOCOL});return true;}
   if(['spectator-config','config'].includes(action)){json(res,200,roomConfig(s.r));return true;}
   if(['spectator-leave','leave'].includes(action)){const code=s.r.code;remove(s);json(res,200,{ok:true,code,role:'spectator'});return true;}
   denied('观战者只有只读权限');
  }
  if(action.startsWith('spectator-'))denied('观战凭据失效',401);
  await guard(req,action,b);return false;
 }
 function safeError(e){const message=String(e?.message||'请求失败');return publicMode&&(/[A-Za-z]:[\\/]|(?:^|\s)\/(?:home|usr|var|tmp)\/|node:/.test(message))?'服务暂不可用，请稍后重试':message;}
 function maintain(){const now=Date.now();for(const [key,b]of buckets)if(now-b.at>120000)buckets.delete(key);
  for(const r of rooms.values()){
   const online=r.players.filter(p=>now-p.seen<15000);if(!online.some(p=>p.id===r.host)&&online.length)r.host=online[0].id;
   if(publicMode&&r.players.every(p=>now-p.seen>limits.emptyRoomSeconds*1000)){r.match?.finishReplay165?.('房间空闲结束');for(const p of r.players){tokens.delete(p.token);p.stream?.end();}rooms.delete(r.code);}
  }
  for(const s of spectators.values()){if(!rooms.has(s.r.code)){remove(s,'room-closed');continue;}if(now-s.seen>45000&&!s.stream){remove(s,'expired');continue;}send(s);}
 }
 const maintenance=setInterval(maintain,250);maintenance.unref();
 function cors(req,res,url){if(!publicMode||!url.pathname.startsWith('/api/'))return false;res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type,X-Ark-Client-Capabilities');res.setHeader('Access-Control-Max-Age','600');if(req.method==='OPTIONS'){res.writeHead(204);res.end();return true;}return false;}
 return{publicMode,meta,lobby,guard,created,abort,authorize,route,action,capture,safeError,cors,close(){clearInterval(maintenance);for(const s of spectators.values())remove(s,'server-closed');}};
})();
/* PUBLIC_LOBBY199_END */
/* TALULAH_CAPABILITY202 */
function capabilityGate202(req,res,url,send,capability='op250-v1-5216da8e3c13bfbc-f104ec8ab6ba7c1d'){
 if(req.method==='GET'&&url.pathname==='/api/capabilities'){
  send(res,200,{schemaVersion:202,protocol:1,capability,requiredCapabilities:[capability]});return true;
 }
 const protectedPost=req.method==='POST'&&/^\/api\/(?:create|join|spectate|command|ready|select|options|start|config|heartbeat|move-session|draft149s|loaded|balance149k|spectator-heartbeat|spectator-config)$/.test(url.pathname);
 const stream=req.method==='GET'&&['/api/events','/api/spectator-stream'].includes(url.pathname);
 if(!protectedPost&&!stream)return false;
 const value=stream?url.searchParams.get('cap202'):req.headers['x-ark-client-capabilities'];
 if(value===capability)return false;
 send(res,409,{error:'客户端资源版本不兼容，请更新游戏后重新进入联机大厅',code:'CLIENT_CAPABILITY_REQUIRED',requiredCapabilities:[capability]});return true;
}
const server=http.createServer(async(req,res)=>{
 try{lastRequest13=Date.now();const url=new URL(req.url,'http://local');if(lobby199.cors(req,res,url))return;if(!(lobby199.publicMode&&url.pathname.startsWith('/api/'))&&!validOrigin(req)){json(res,403,{error:'请从同一个联机地址打开游戏'});return;}
  if(capabilityGate202(req,res,url,json))return;if(await lobby199.route(req,res,url))return;if(await replayRoute165(req,res,url))return;if(await themeRoute26(req,res,url))return;if(await studioRoute157(req,res,url))return;if(await studioRoute25(req,res,url))return;
  if(req.method==='GET'&&url.pathname==='/api/status'){json(res,200,{build:BUILD13,joinUrls,maps:Object.values(config.maps17).map(c=>({id:c.map.id,name:c.map.name,mode:c.map.mode||'standard',teamSize:c.map.teamSize===1||c.map.mode==='duel'?1:5,capacity:c.map.teamSize===1||c.map.mode==='duel'?2:10})),version:config.map.version,rooms:[...rooms.values()].map(publicRoom)});return;}
  if(req.method==='GET'&&url.pathname==='/api/events'){const a=credential(req);if(!a){json(res,401,{error:'房间凭据失效'});return;}const {r,p}=a;p.seen=Date.now();p.draftDisconnected149s=false;if(p.stream)p.stream.end();res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive','X-Accel-Buffering':'no'});res.write('retry: 1500\n\n');if(url.searchParams.get('roomElide199')==='1')roomElisionEnabled199.add(res);p.stream=res;req.on('close',()=>{if(p.stream===res){p.stream=null;p.draftDisconnected149s=true;if(r.phase==='draft'){tickDraft149s(r);broadcast(r);}}});broadcast(r);return;}
  if(req.method==='POST'&&url.pathname.startsWith('/api/')){const b=await body(req),action=url.pathname.slice(5);if(await lobby199.action(req,res,url,b,action))return;
   if(action==='create'||action==='join'){
    requirePlayable149x(b.hero);
    let r;if(action==='create'){if(b.hexMode206!==undefined&&typeof b.hexMode206!=='boolean')throw Error('无效的海克斯模式设置');/* HEX206_SERVER */if(b.mapId!==undefined&&!Object.hasOwn(config.maps17,b.mapId))throw Error('无效的地图');if(rooms.size>=16)throw Error('服务器房间数量已满');let code;do{code=crypto.randomInt(100000,999999).toString();}while(rooms.has(code));r={code,mapId:b.mapId||config.map.id,players:[],host:null,match:null,hexMode206:b.hexMode206===true,fillAI:b.fillAI!==false/* HEX206_SERVER */,bpEnabled:b.bpEnabled!==false,dev:b.dev===true,balance149k:JSON.parse(JSON.stringify(config.balance149k)),created:Date.now()};rooms.set(code,r);lobby199.created(r,b,req);}else{r=rooms.get(String(b.code));if(!r)throw Error('找不到房间');if(r.match||r.phase==='draft')throw Error('对局或 BP 已经开始，请等待下一局');}
    const p=makePlayer(r,b);if(!r.host)r.host=p.id;json(res,200,{token:p.token,id:p.id,room:publicRoom(r),protocol:PROTOCOL});broadcast(r);return;
   }
   const a=credential(req);if(!a){json(res,401,{error:'请重新加入房间'});return;}const {r,p}=a;p.seen=Date.now();
   const ackResync199=(action==='heartbeat'||action==='command')?ackFreshness199.acknowledge(p,b.ack199):null;if(Date.now()-p.limitAt>1000){p.commands=0;p.limitAt=Date.now();}if(++p.commands>80){json(res,429,{error:'指令过于频繁'});return;}
   if(action==='move-session'){json(res,200,moveOrderBegin199(p));return;}if(action==='heartbeat'){json(res,200,{room:publicRoom(r),id:p.id,protocol:PROTOCOL,...(ackResync199?{resync199:ackResync199}:{})});return;}
   if(action==='ready'){/* THERESIS_TRIAL_READY_ACCESS */if(typeof b.theresisTrialUnlocked==='boolean')p.theresisTrialUnlocked=b.theresisTrialUnlocked;if(r.match||r.phase==='draft')throw Error('对局或 BP 中不能更换配置');if(b.summons!==undefined&&(!Array.isArray(b.summons)||b.summons.length!==2||new Set(b.summons).size!==2||!b.summons.every(s=>['flash','heal','ghost','barrier','ignite','exhaust','smite'].includes(s))))throw Error('请选择两个不同的有效携带技能');const nextTeam=b.team===undefined?p.team:b.team,nextHero=b.hero===undefined?p.hero:b.hero;const dukeTrialUnlocked=typeof b.dukeTrialUnlocked==='boolean'?b.dukeTrialUnlocked:p.dukeTrialUnlocked;validateLobby149s(r,r.players.map(q=>q===p?{...q,team:nextTeam,hero:nextHero,dukeTrialUnlocked}:q));p.dukeTrialUnlocked=dukeTrialUnlocked;const changed=nextTeam!==p.team||nextHero!==p.hero;p.team=nextTeam;p.hero=nextHero;p.ready=changed?false:!!b.ready;if(b.summons!==undefined)p.summons=b.summons.slice();}
   else if(action==='balance149k'){
    if(r.host!==p.id)throw Error('只有房主可以修改干员数值');if(r.dev!==true)throw Error('请先开启沙盒房间');
    const next=Balance149k.normalize(b.balance149k,config.heroes);if(!Object.hasOwn(b,'balance149k'))throw Error('未提供数值配置');
    fs.mkdirSync(path.dirname(balanceFile149k),{recursive:true});fs.writeFileSync(balanceFile149k+'.tmp',JSON.stringify(next));fs.renameSync(balanceFile149k+'.tmp',balanceFile149k);
    if(r.match)r.match.applyBalance149k(next);r.balance149k=next;config.balance149k=next;
   }
   else if(action==='options'){if(r.host!==p.id)throw Error('只有房主可以修改房间设置');if(r.phase==='draft')throw Error('请先取消 BP 再修改房间设置');if(r.match&&(b.mapId!==undefined||b.fillAI!==undefined||b.bpEnabled!==undefined||b.hexMode206!==undefined))/* HEX206_SERVER */throw Error('对局中不能修改地图、AI 补位或 BP');if(b.mapId===undefined&&b.fillAI===undefined&&b.dev===undefined&&b.bpEnabled===undefined&&b.hexMode206===undefined)/* HEX206_SERVER */throw Error('未提供房间设置');if(b.mapId!==undefined&&!Object.hasOwn(config.maps17,b.mapId))throw Error('无效的地图');for(const key of ['fillAI','dev','bpEnabled','hexMode206'])/* HEX206_SERVER */if(b[key]!==undefined&&typeof b[key]!=='boolean')throw Error('无效的房间设置');if(b.mapId!==undefined)validateLobby149s(r,r.players,b.mapId);if(b.bpEnabled===false)validateRoster(roomConfig149h(r,b.mapId||r.mapId),r.players);const changed=(b.mapId!==undefined&&b.mapId!==r.mapId)||(b.fillAI!==undefined&&b.fillAI!==r.fillAI)||(b.bpEnabled!==undefined&&b.bpEnabled!==(r.bpEnabled!==false))||(b.hexMode206!==undefined&&b.hexMode206!==r.hexMode206);if(b.hexMode206!==undefined)r.hexMode206=b.hexMode206;/* HEX206_SERVER */if(b.mapId!==undefined)r.mapId=b.mapId;if(b.fillAI!==undefined)r.fillAI=b.fillAI;if(b.bpEnabled!==undefined)r.bpEnabled=b.bpEnabled;if(b.dev!==undefined){r.dev=b.dev;if(r.match){r.match.c.devSandbox=b.dev;if(!b.dev)for(const q of r.match.players){q.devGod101=false;q.devNoCd101=false;q.devMana101=false;}}}if(changed)for(const q of r.players)q.ready=false;}
   else if(action==='start'){if(r.host!==p.id)throw Error('只有房主可以开始');if(r.match||r.phase==='draft')throw Error('对局或 BP 已经开始');if(r.players.some(p=>!p.ready))throw Error('请等待所有玩家准备');if(r.fillAI===false&&r.dev!==true&&(!r.players.some(q=>q.team==='A')||!r.players.some(q=>q.team==='E')))throw Error('不补齐 AI 时，双方至少各需一名玩家');validateLobby149s(r,r.players);if(r.bpEnabled!==false&&!(r.dev===true&&b.skipBP===true))beginDraft149s(r);else startMatchDraft149s(r,r.players);}
   else if(action==='draft149s'){if(r.phase!=='draft'||!r.draft149s)throw Error('当前没有进行中的 BP');if(b.draftId!==r.draft149s.snapshot(Date.now()).id)throw Error('BP 场次已更新，请刷新禁选面板');if(b.type==='cancel'){if(r.host!==p.id)throw Error('只有房主可以取消 BP');cancelDraft149s(r);}else{tickDraft149s(r);if(r.phase!=='draft')throw Error('BP 已结束，请进入载入');const state=r.draft149s.snapshot(Date.now());if(b.type==='choose'&&b.revision!==undefined&&b.revision!==state.revision)throw Error('禁选轮次已更新，请重新选择');if(b.type==='choose')r.draft149s.choose(p.id,b.hero,Date.now());else if(b.type==='confirm')r.draft149s.confirm(p.id,b.summons,Date.now());else throw Error('无效的 BP 操作');tickDraft149s(r);}}
   else if(action==='loaded'){if(!r.match)throw Error('对局尚未开始');if(![25,70,100].includes(b.progress))throw Error('无效准备阶段');r.loading[p.id]=Math.max(r.loading[p.id]||0,b.progress);if(b.progress===100)r.excluded.delete(p.id);}
   else if(action==='config'){/* 第二个客户端（Unity 等）用它拿地图与数值，不必访问服务器文件系统 */
    const selectedConfig149h=roomConfig149h(r),clientConfig={balance149k:selectedConfig149h.balance149k,balance:selectedConfig149h.balance,heroes:selectedConfig149h.heroes,items:selectedConfig149h.items,shop160:selectedConfig149h.shop160,map:selectedConfig149h.map,solids:selectedConfig149h.solids};
    const body=JSON.stringify(clientConfig);
    res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store'});
    res.end(body);return;
   }
   else if(action==='command'){if(r.phase!=='playing'){json(res,200,{accepted:false,reason:'对局尚未开始，请等待载入完成'});return;}if(!r.match)throw Error('对局尚未开始');const order199=moveOrderCheck199(p,b);if(!order199.allowed){json(res,200,{accepted:false,reason:order199.reason});return;}const accepted=r.match.intent(p.id,b),unit=r.match.players.find(u=>u.id===p.id),reason=!accepted&&b.type==='summon'&&unit?.summons[b.i]==='smite'?r.match.smiteCheck(unit,b.i,b.p,b.target).error:undefined;json(res,200,{accepted,...(reason?{reason}:{}),...(ackResync199?{resync199:ackResync199}:{})});return;}
   else if(action==='leave'){if(r.players.length===1)r.match?.finishReplay165?.('玩家退出');if(r.phase==='draft')cancelDraft149s(r);tokens.delete(p.token);r.players=r.players.filter(q=>q!==p);if(p.stream)p.stream.end();if(r.match){const u=r.match.players.find(u=>u.id===p.id);if(u){u.bot=true;u.connected=false;u.input={x:0,z:0};}}if(r.host===p.id)r.host=r.players[0]?.id;if(!r.players.length)rooms.delete(r.code);}
   else throw Error('未知操作');json(res,200,{room:publicRoom(r)});broadcast(r);return;
  }
  if(req.method==='GET'&&/^\/assets\/[a-zA-Z0-9._-]+$/.test(url.pathname)){const name=url.pathname.slice(8),p=path.join(dir,'assets',name);if(!fs.existsSync(p)){res.writeHead(404);res.end();return;}const ext=path.extname(p),mime={'.svg':'image/svg+xml','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.txt':'text/plain','.json':'application/json'}[ext]||'application/octet-stream';res.writeHead(200,{'Content-Type':mime,'Cache-Control':'public, max-age=3600'});fs.createReadStream(p).pipe(res);return;}
  if(req.method==='GET'&&['/','/moba_single.html','/启动_灰烬交汇.html','/play252.html'].includes(decodeURIComponent(url.pathname))){
  const dest=req.headers['sec-fetch-dest'];res.setHeader('Vary','Sec-Fetch-Dest, Accept');
  if(url.pathname!=='/play252.html' && (dest==='document'||(!dest && (req.headers.accept||'').includes('text/html')))){
   const shell="<!doctype html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">\n<link rel=\"icon\" href=\"data:,\">\n<title>灰烬交汇 2.5.3 · 战术交锋</title>\n<style>\nhtml,body,#game252{margin:0;padding:0;width:100%;height:100%;border:0;display:block;overflow:hidden;background:#0b1116}\n</style>\n</head>\n<body>\n<iframe id=\"game252\" title=\"灰烬交汇\" allow=\"autoplay; fullscreen; gamepad\" allowfullscreen></iframe>\n<script>\n'use strict';\n// The fullscreen owner must outlive map changes. No game engine, clock or audio\n// context lives here. A navigation still destroys the old playfield completely.\nconst game = document.getElementById('game252');\nfunction syncScreen() {\n  const doc = game.contentDocument;\n  if (doc) doc.dispatchEvent(new Event('ark-screen252'));\n}\ngame.addEventListener('load', () => {\n  const doc = game.contentDocument;\n  if (!doc || doc.location.pathname !== '/play252.html') return;\n  // Keep copied links and refresh on the public URL, including the active map.\n  history.replaceState(null, '', location.pathname + doc.location.search + doc.location.hash);\n  if (document.activeElement !== game) game.focus({preventScroll:true});\n  syncScreen();\n});\ndocument.addEventListener('fullscreenchange', syncScreen);\ngame.src = '/play252.html' + location.search + location.hash;\n</script>\n</body>\n</html>\r\n";
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':Buffer.byteLength(shell)});res.end(shell);return;
  }
  const file=path.join(dir,'moba_single.html');res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','Content-Length':fs.statSync(file).size});fs.createReadStream(file).pipe(res);return;}
  json(res,404,{error:'不存在此页面'});
 }catch(e){lobby199.abort(req);if(!res.headersSent)json(res,e.statusCode||400,{error:lobby199.safeError(e)});else res.end();}
});
if((process.argv.includes('--managed-host')||process.env.ARK_MANAGED_HOST==='1'))setInterval(()=>{if(Date.now()-lastRequest13>180000&&![...rooms.values()].some(r=>r.players.some(p=>Date.now()-p.seen<20000)))close();},15000).unref();
let last=performance.now(),acc=0,ticks=0;
const timer=setInterval(()=>{const now=performance.now();acc+=Math.min(.25,(now-last)/1000);last=now;while(acc>=.05){acc-=.05;for(const r of rooms.values()){
 tickDraft149s(r);
 for(const p of r.players){const u=r.match?.players.find(u=>u.id===p.id);if(u){u.connected=Date.now()-p.seen<15000&&!(p.draftDisconnected149s===true&&r.excluded?.has(p.id));u.bot=!u.connected||!!r.excluded?.has(p.id);} }
 if(r.match){if(r.phase==='loading'){const pending=r.players.filter(p=>(r.loading[p.id]||0)<100);if(Date.now()-r.loadingSince>35000){r.loadingExpired=true;for(const p of pending)r.excluded.add(p.id);}if(pending.every(p=>Date.now()-p.seen>15000||r.excluded.has(p.id))){r.phase='countdown';r.playAt=Date.now()+3000;}}if(r.phase==='countdown'&&Date.now()>=r.playAt)r.phase='playing';if(r.phase==='playing')r.match.tick(.05);}
 if(r.players.every(p=>Date.now()-p.seen>600000)){r.match?.finishReplay165?.("房间超时结束");for(const p of r.players){tokens.delete(p.token);p.stream?.end();}rooms.delete(r.code);}
 }for(const r of rooms.values()){r.tick41=(r.tick41||0)+1;if(r.phase!=='playing'||r.tick41%2===0)broadcast(r);else lobby199.capture(r);}}},25);
server.listen(port,process.env.ARK_BIND_HOST||'0.0.0.0',()=>{lanStartupLog('Listening on port '+port+'; '+joinUrls.join(', '));console.log('灰烬交汇 · 局域网 5v5 已启动');console.log('本机：http://localhost:'+port);for(const arr of Object.values(os.networkInterfaces()))for(const v of arr||[])if(v.family==='IPv4'&&!v.internal)console.log('好友连接：http://'+v.address+':'+port);console.log('保持此窗口开启。房主与朋友打开同一地址，创建/加入房间后准备。');});
server.on('listening',()=>{if(process.platform==='win32'&&process.env.ARK_OPEN_BROWSER==='1'&&!process.argv.includes('--managed-host'))require('child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler','http://localhost:'+port+'/?lan=1'],()=>{});});
server.on('error',e=>{lanStartupLog(e.stack||e.message);console.error(e.code==='EADDRINUSE'?'端口已被占用。请关闭之前的联机窗口，或修改 PORT 后重试。':e.message);clearInterval(timer);process.exitCode=1;});
async function close(){lobby199.close();clearInterval(timer);for(const r of rooms.values())r.match?.finishReplay165?.('服务器关闭');await Promise.allSettled([...replayWrites165]);for(const r of rooms.values())for(const p of r.players)p.stream?.end();server.close(()=>process.exit(0));}process.on('SIGINT',close);process.on('SIGTERM',close);
