/* 协议版本：客户端与服务端必须一致，见《协议说明.md》 */
const PROTOCOL=1;
'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os');
// Preserve startup failures before loading match code or parsing configuration.
const startupLog=process.env.ARK_LAN_LOG||path.join(__dirname,'联机启动日志.txt');
function lanStartupLog(message){try{fs.appendFileSync(startupLog,'['+new Date().toISOString()+'] '+message+'\r\n','utf8');}catch{}}
process.on('uncaughtExceptionMonitor',e=>lanStartupLog(e.stack||e.message));
lanStartupLog('Server loading; pid '+process.pid+'; runtime '+process.version);
// SELECTION8 SERVER
const {Match,validateRoster,Balance149k,ReplayStaticPerformance173,AI_POOL167,AI_POOL_P0}=require('./lan-core.cjs');const dir=__dirname,port=Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:process.env.PORT||8787),config=JSON.parse(fs.readFileSync(path.join(dir,'lan-config.json'),'utf8'));
// A 5v5 server records the match at 10 Hz while publishing at 20 Hz.
// The core requests its recording from inside tick(), before the outer
// combat extensions finish. Record that request at the end of this same
// synchronous step, after sending the final, team-filtered views. No
// cached state survives the step, a new input, or a reconnect.
class LanMatch extends Match {
 #stepping=false;
 #capture=false;
 #published;

 tick(dt) {
  this.#stepping=true;
  try { return super.tick(dt); }
  finally { this.#stepping=false; }
 }

 captureReplay165(force=false) {
  // Initial, forced and winning frames use the core's normal flush path.
  if (!this.#stepping || force || this.result) {
   this.#capture=false;
   return super.captureReplay165(force);
  }
  this.#capture=true;
 }

 snapshot(team) {
  // Replay also needs the unrestricted spectator view. It must never
  // enter the network cache. An absent team gets its own fresh query.
  const sent=team && this.#published?.get(team);
  return sent ? sent.snap : super.snapshot(...arguments);
 }

 recordRoomFrame(teams) {
  if (!this.#capture) return;
  this.#capture=false;
  this.#published=teams;
  try { super.captureReplay165(); }
  finally { this.#published=undefined; }
 }
}
/* MAPS_RETIRED171: archived templates serve existing user maps only. */
const studioSources171={...config.archivedMaps171,...config.maps17};
const BUILD13="ark-moba-release-197";let lastRequest13=Date.now();const rooms=new Map(),tokens=new Map();const json=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
const shard = process.env.ARK_CLUSTER_SLOT === undefined ? null
 : require('../tools/cluster/shard-contract.cjs').shardContract(process.env);
const shadow = process.env.ARK_BATTLE_SHADOW === '1'
 ? require('../tools/battle-shadow/observer.cjs').createShadowObserver()
 : null;
function localPeer(req) {
 return shard ? shard.local(req) : ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
}
const joinUrls=Object.values(os.networkInterfaces()).flat().filter(v=>v&&v.family==='IPv4'&&!v.internal).map(v=>'http://'+v.address+':'+(shard ? process.env.ARK_CLUSTER_PUBLIC_PORT : port));
const balanceFile149k=path.join(process.env.ARK_BALANCE_SETTINGS_DIR||path.join(process.env.LOCALAPPDATA||os.homedir(),'Arknight MOBA'),'balance149k.json');
try{if(fs.existsSync(balanceFile149k))config.balance149k=Balance149k.normalize(JSON.parse(fs.readFileSync(balanceFile149k,'utf8')),config.heroes);}catch(e){lanStartupLog('Balance profile ignored: '+e.message);}
config.balance149k=Balance149k.normalize(config.balance149k,config.heroes);
const roomConfig149h=(r,mapId=r.mapId)=>({...config,...config.maps17[mapId],balance149k:r.balance149k||config.balance149k});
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
 const draftPool=teamSize===5&&options.balanceP0?AI_POOL_P0:AI_POOL167;
 const laneRules163=teamSize===5,laneHeroes163=draftPool.lanes;
 function chooseLane163(seat,hero){return draftPool.draftRole(seat,seats,hero);}
 function setLane163(id,lane){
  const seat=seats.find(s=>s.id===id);if(!laneRules163||!seat||seat.bot||seat.hero)return false;
  if(lane!=='auto'&&!Object.hasOwn(laneHeroes163,lane))return false;
  seat.lane163=lane==='auto'?null:lane;revision++;return true;
 }
 const summonsPool=['flash','heal','ghost','barrier','ignite','exhaust','smite'];
 const validSummons=v=>Array.isArray(v)&&v.length===2&&v.every(s=>summonsPool.includes(s))&&v[0]!==v[1];
 const clone=v=>JSON.parse(JSON.stringify(v));
 const duration=(value,fallback)=>Number.isFinite(value)?Math.max(100,value):fallback;
 const banMs=duration(options.banMs,20000);
 const pickMs=duration(options.turnMs,20000);
 const confirmMs=duration(options.confirmMs,30000);
 let turnMs=banMs;
 const aiThinkMinMs=Number.isFinite(options.aiThinkMinMs)?Math.max(100,options.aiThinkMinMs):1500;
 const aiThinkMaxMs=Number.isFinite(options.aiThinkMaxMs)?Math.max(aiThinkMinMs,options.aiThinkMaxMs):Math.max(aiThinkMinMs,3000);
 let clock=Number.isFinite(options.now)?options.now:Date.now(),revision=0,phase='ban',turnIndex=0,deadline=0;
 let seed=Number.isFinite(options.seed)?options.seed>>>0:2166136261;
 if(!Number.isFinite(options.seed))for(const char of String(options.id||'')+'-'+clock)seed=Math.imul(seed^char.charCodeAt(0),16777619)>>>0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 // BP149T: keep thinking-time randomness independent of hero-selection randomness.
 let thinkingSeed=(seed^0x85ebca6b)>>>0,turnRevision=0;
 const timers=new Map();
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
   seats.push({id,team,index:i,bot,lane163:draftPool.roles.includes(raw?.lane163)?raw.lane163:null,name:String(raw?.name||(bot?'AI':'博士')),hero:null,preferredHero:pool.includes(raw?.hero)?raw.hero:null,dukeTrialUnlocked:!bot&&(raw?.dukeTrialUnlocked===true||options.heroes?.duke234?.trialUnlocked===true),theresisTrialUnlocked:raw?.theresisTrialUnlocked===true||options.heroes?.theresis?.trialUnlocked===true,summons:validSummons(raw?.summons)?raw.summons.slice():(i===1?['flash','smite']:['flash','heal']),confirmed:bot});
  }
 }
 if((options.seats||[]).some(s=>s.team!=='A'&&s.team!=='E'))throw Error('请选择蓝方或红方阵营');
 const banCount=teamSize===1?1:3;
 /* FEEDBACK201_UI_MIN_POOL_BEGIN */if(pickPoolFeedback201.length<seats.length+banCount*2)/* FEEDBACK201_UI_MIN_POOL_END */throw Error('干员池不足，无法完成禁选');
 const bans={A:[],E:[]},picks={A:[],E:[]},history=[],sequence=[];
 const captain=team=>seats.find(s=>s.team===team&&!s.bot)||seats.find(s=>s.team===team);
 const byId=id=>seats.find(s=>s.id===id);
 function round(kind,team,...positions){
  const side=seats.filter(s=>s.team===team);
  const actors=positions.map(n=>side[n-1]).filter(Boolean);
  if(!actors.length && kind==='ban')actors.push(captain(team));
  if(!actors.length)return;
  sequence.push({kind,team,seatIds:actors.map(s=>s.id),seatId:actors[0].id,
   captainId:captain(team).id,index:actors[0].index});
 }
 function both(kind,...positions){for(const team of ['A','E'])round(kind,team,...positions);}
 both('ban',1);
 if(teamSize===1)both('pick',1);
 else {
  both('ban',2);
  both('pick',1,2);
  both('pick',3);
  both('ban',4);
  round('pick','A',4);
  round('pick','E',4,5);
  round('pick','A',5);
 }
 // Keep the full sequence immutable. Only uncommitted seats remain active.
 const current=()=>sequence[turnIndex]||null;
 const pending=()=>current()?.seatIds.filter(id=>phase==='ban'||!byId(id).hero)||[];
 function activeTurn(){
  const seatIds=pending();
  return seatIds.length?{...current(),seatIds,seatId:seatIds[0],index:byId(seatIds[0]).index}:null;
 }
 /* FEEDBACK201_UI_PICK_AVAILABLE_BEGIN */
 function available(ids=pending()){
  return pool.filter(h=>!bans.A.includes(h)&&!bans.E.includes(h)&&!picks.A.includes(h)&&!picks.E.includes(h)
   &&(phase==='ban'||h!=='duke234'||ids.some(id=>byId(id).dukeTrialUnlocked))
   &&(phase==='ban'||h!=='theresis'||ids.some(id=>!byId(id).bot&&byId(id).theresisTrialUnlocked)));
 }
 /* FEEDBACK201_UI_PICK_AVAILABLE_END */
 function scheduleAutomatic(id,reason,now){
  timers.set(id,{reason,at:Math.min(deadline,now+thinkingDelay())});
 }
 function startTurn(now){
  turnMs=phase==='ban'?banMs:pickMs;
  deadline=now+turnMs;
  turnRevision=revision;
  timers.clear();
  for(const id of pending())if(byId(id).bot)scheduleAutomatic(id,'ai',now);
 }
 function finishTurn(id,hero,automatic,reason,now){
  const seat=byId(id),turn={...current(),seatId:id,index:seat.index};
  /* THERESIS_TRIAL_DRAFT_ACCESS */
  if(phase==='pick'&&hero==='duke234'&&!seat.dukeTrialUnlocked)throw Error('请先完成血魔大君的试炼');
  if(phase==='pick'&&hero==='theresis'&&(seat.bot||!seat.theresisTrialUnlocked))throw Error('请先完成特雷西斯的试炼');
  if(previewOnly149x.includes(hero))throw Error("该干员暂未实装，已默认禁用，仅可预览");
  const emptyBan=turn.kind==='ban'&&reason==='timeout'&&hero==='';
  if(!emptyBan&&!available([id]).includes(hero))throw Error(pool.includes(hero)?'该干员已经被禁用或选择':'请选择有效干员');
  if(turn.kind==='ban')bans[turn.team].push(hero);
  else {picks[turn.team].push(hero);seat.hero=hero;if(laneRules163&&!seat.lane163)seat.lane163=chooseLane163(seat,hero);}
  history.push({...turn,hero,automatic:!!automatic,reason:reason||'choice',at:now});
  revision++;
  timers.delete(id);
  if(phase==='pick'&&pending().length)return;
  turnIndex++;
  if(turnIndex>=sequence.length){phase='confirm';deadline=now+confirmMs;}
  else {phase=current().kind;startTurn(now);}
 }
 function autoHero(turn){
  /* FEEDBACK201_UI_AUTO_BAN_BEGIN */const free=available([turn.seatId]).filter(h=>turn.kind!=='ban'||pickPoolFeedback201.includes(h));/* FEEDBACK201_UI_AUTO_BAN_END */
  if(turn.kind==='ban'){const protectedHeroes=seats.filter(s=>s.team===turn.team&&!s.bot).map(s=>s.preferredHero),candidates=free.filter(h=>!protectedHeroes.includes(h));const choices=candidates.length?candidates:free;return choices[Math.floor(random()*choices.length)];}
  const seat=seats.find(s=>s.id===turn.seatId);if(!seat.bot&&free.includes(seat.preferredHero))return seat.preferredHero;
  const role=laneRules163?(seat.lane163=seat.lane163||chooseLane163(seat,seat.preferredHero)):teamSize===1?'duel':draftPool.roles[seat.index];
  const choices=draftPool.pool(pool,role,free);return choices[Math.floor(random()*choices.length)];
 }
 // A player can participate in one offer. Revisions of unrelated pairs are independent.
 const swaps=[];
 const offerFor=id=>swaps.find(o=>o.from===id||o.to===id);
 function clearOffer(id){
  const offer=offerFor(id);
  if(offer)swaps.splice(swaps.indexOf(offer),1);
 }
 function swap(id,action,other,version,now=Date.now()){
  clock=now;
  if(phase!=='confirm'||teamSize!==5||now>=deadline)throw Error('当前不能交换干员');
  const me=byId(id),mate=byId(other);
  if(!me||me.bot||!mate||me===mate||me.team!==mate.team)throw Error('请选择己方队友');
  if(me.confirmed||mate.confirmed&&!mate.bot)throw Error('已确认阵容，无法交换');
  const offer=offerFor(id);
  if(action==='accept'||action==='decline'||action==='cancel'){
   if(!offer||offer.version!==version||
      (action==='cancel'?offer.from!==id||offer.to!==other:offer.to!==id||offer.from!==other))
    throw Error('交换请求已失效');
   if(action!=='accept'){
    clearOffer(id);revision++;return snapshot(now);
   }
  }else{
   if(action!=='request')throw Error('无效的交换类型');
   if(offer||offerFor(other))throw Error('已有待处理的交换请求');
   if(!Number.isInteger(version)||version<Math.max(me.swapRevision||0,mate.swapRevision||0)||version>revision)
    throw Error('队友配置已更新，请重新选择');
  }
  for(const [seat,hero] of [[me,mate.hero],[mate,me.hero]]){
   if(hero==='duke234'&&!seat.dukeTrialUnlocked||hero==='theresis'&&(seat.bot||!seat.theresisTrialUnlocked))
    throw Error('接收方尚未解锁该试炼干员');
  }
  if(!mate.bot&&action!=='accept'){
   swaps.push({from:id,to:other,version:++revision});
   return snapshot(now);
  }
  clearOffer(id);
  [me.hero,mate.hero]=[mate.hero,me.hero];
  me.swapRevision=mate.swapRevision=++revision;
  return snapshot(now);
 }
 function completeIfReady(){if(phase==='confirm'&&seats.every(s=>s.confirmed)){phase='complete';deadline=0;revision++;}}
 function snapshot(now=clock){
  const turn=activeTurn();
  const autoReadyAt=timers.size?Math.min(...Array.from(timers.values(),t=>t.at)):0;
  return {id:options.id||'draft149s',squads166:clone(squads166),revision,turnRevision,phase,turnIndex,swaps:clone(swaps),turn:phase==='ban'||phase==='pick'?clone(turn):null,deadline,remainingMs:deadline?Math.max(0,deadline-now):0,turnMs,confirmMs,aiThinkMinMs,aiThinkMaxMs,autoReadyAt,teamSize,fillAI,banCount,bans:clone(bans),picks:clone(picks),seats:seats.map(s=>{const out={...s};delete out.preferredHero;return clone(out);}),history:clone(history),systemBans149x:previewOnly149x.slice(),available:available(),sequence:clone(sequence)};
 }
 function choose(id,hero,now=Date.now()){
  clock=now;
  if(phase!=='ban'&&phase!=='pick')throw Error('当前不在禁选阶段');
  if(!pending().includes(id))throw Error('尚未轮到你选择');
  if(now>=deadline)throw Error('该轮禁选已超时');
  finishTurn(id,hero,false,'choice',now);return snapshot(now);
 }
 function confirm(id,summons,now=Date.now(),version=revision){
  clock=now;
  if(phase!=='confirm')throw Error('请等待禁选完成后确认阵容');
  const seat=seats.find(s=>s.id===id);if(!seat)throw Error('找不到当前座位');
  if(!validSummons(summons))throw Error('请选择两个不同的有效携带技能');
  if(now>=deadline)throw Error('阵容确认已超时');
  if(seat.swapRevision&&version<seat.swapRevision)throw Error('干员已交换，请重新确认');
  clearOffer(id);
  seat.summons=summons.slice();seat.confirmed=true;revision++;completeIfReady();return snapshot(now);
 }
 function tick(now=Date.now(),isConnected=()=>true){
  clock=now;const before=revision;
  if(phase==='ban'||phase==='pick'){
   // Capture this round only, even if a late tick resolves both picks.
   for(const id of pending()){
    const seat=byId(id);
    const automatic=seat.bot?'ai':phase==='pick'&&!isConnected(id)?'disconnected':null;
    if(automatic&&timers.get(id)?.reason!==automatic)scheduleAutomatic(id,automatic,now);
    if(!automatic)timers.delete(id);
    const reason=now>=deadline?(automatic||'timeout'):automatic&&now>=timers.get(id).at?automatic:null;
    if(reason){
     // A missed human ban consumes the slot without removing a hero.
     const hero=phase==='ban'&&!seat.bot?'':autoHero({...current(),seatId:id});
     finishTurn(id,hero,true,reason,now);
    }
   }
  }
  if(phase==='confirm'){
   for(const seat of seats)if(!seat.confirmed&&(seat.bot||!isConnected(seat.id)||now>=deadline)){clearOffer(seat.id);seat.confirmed=true;revision++;}
   completeIfReady();
  }
  return before!==revision;
 }
 function roster(){if(phase!=='complete')throw Error('阵容尚未确认');return seats.map(s=>({id:s.id,team:s.team,index:s.index,name:s.name,hero:s.hero,bot:s.bot,connected:!s.bot,dukeTrialUnlocked:s.dukeTrialUnlocked===true,theresisTrialUnlocked:s.theresisTrialUnlocked===true,lane163:s.lane163||null,summons:s.summons.slice()}));}
 startTurn(clock);
 if(options.soloLane110===true && laneRules163)return {snapshot,choose,confirm,swap,tick,roster,setLane163};
 return {snapshot,choose,confirm,swap,tick,roster};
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
  r.match=new LanMatch({...roomConfig149h(r),squads166:r.draft149s?.snapshot()?.squads166,draftRoles163:Object.fromEntries(roster.filter(p=>p.lane163).map(p=>[p.id,p.lane163])),devSandbox:r.dev===true},roster,{fillAI:r.fillAI!==false});
  shadow?.attach(r);
  attachServerReplay165(r);r.phase='loading';r.loading=Object.fromEntries(r.players.map(p=>[p.id,0]));r.loadingSince=Date.now();r.excluded=new Set(r.players.filter(p=>p.draftDisconnected149s===true||Date.now()-p.seen>=15000).map(p=>p.id));r.loadingExpired=false;
  for(const unit of r.match.players)if(r.excluded.has(unit.id)){unit.bot=true;unit.connected=false;}
 }
 function beginDraft149s(r){
  const now=Date.now();
  r.draft149s=createDraft149s({id:r.code+'-'+crypto.randomBytes(8).toString('hex'),heroes:config.heroes,seats:r.players.map(p=>({id:p.id,team:p.team,name:p.name,hero:p.hero,dukeTrialUnlocked:p.dukeTrialUnlocked===true,theresisTrialUnlocked:p.theresisTrialUnlocked===true,summons:p.summons})),teamSize:roomTeamSize149h(r),fillAI:r.fillAI!==false,now,banMs:Number(process.env.ARK_DRAFT_BAN_MS149S)||20000,turnMs:Number(process.env.ARK_DRAFT_TURN_MS149S)||20000,confirmMs:Number(process.env.ARK_DRAFT_CONFIRM_MS149S)||30000});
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
const publicRoom=r=>({orderedMoves:true,squads166:r.match?.squads166||r.draft149s?.snapshot()?.squads166||null,balance149k:r.balance149k||config.balance149k,mapId:r.mapId,mapName:config.maps17[r.mapId].map.name,code:r.code,host:r.host,joinUrls,fillAI:r.fillAI!==false,dev:r.dev===true,started:!!r.match,phase:r.phase||'waiting',bpEnabled:r.bpEnabled!==false,draft149s:r.phase!=='playing'&&r.draft149s?r.draft149s.snapshot(Date.now()):null,loading:r.loading||{},countdown:r.phase==='countdown'?Math.max(1,Math.ceil((r.playAt-Date.now())/1000)):0,loadingExpired:!!r.loadingExpired,players:r.players.map(p=>({id:p.id,name:p.name,hero:p.hero,team:p.team,summons:p.summons.slice(),ready:p.ready,connected:Date.now()-p.seen<15000&&(r.phase!=='draft'||p.draftDisconnected149s!==true)})),capacity:roomTeamSize149h(r)*2,teamSize:roomTeamSize149h(r),mode:config.maps17[r.mapId].map.mode||'standard'});
function broadcast(r) {
 const room = publicRoom(r);
 const teams = new Map();
 const encode = message => 'data: '+JSON.stringify(message)+'\n\n';
 let lobby;
 for (const p of r.players) {
  // Don't put seconds of stale movement behind a congested socket. No write
  // means no advance of the browser's delta baseline. Keep the result prompt.
  if (!p.stream || p.stream.destroyed || p.stream.writableLength > 4e6) continue;
  if (!r.match?.result && (p.stream.writableNeedDrain || p.stream.writableLength >= 128*1024)) continue;
  if (!r.match) {
   lobby ??= encode({room});
   p.stream.write(lobby);
   continue;
  }
  let team = teams.get(p.team);
  if (!team) {
   team = {snap:r.match.snapshot(p.team), packets:new Map()};
   teams.set(p.team, team);
  }
  if (!p.d41 && p.stream.unityView) {
   const hits=r.match.brushHitsFor(p.team,p.id);
   if(hits.length){p.stream.write(unityEvent(room,team.snap,p.team,hits));continue;}
   team.unity ??= unityEvent(room, team.snap, p.team);
   p.stream.write(team.unity);
   continue;
  }
  const plain=team.plain ??= browserTeamView(team.snap,p.team);
  if (!p.d41) {
   team.full ??= encode({room, snapshot:plain});
   p.stream.write(team.full);
   continue;
  }
  // A new stream needs a full baseline; a slow stream keeps the last state
  // it actually received. Only identical baselines can reuse a wire frame.
  const prev = p.deltaStream147 === p.stream ? p.delta147?.delta41[p.team] : undefined;
  let packet = team.packets.get(prev);
  if (!packet) {
   const state = {phase:r.phase, tick41:r.match.result ? undefined : r.tick41, delta41:{[p.team]:prev}};
   const snapshot = buildDelta41(state, p.team, plain);
   const next = state.delta41[p.team];
   // Both histories now refer to this same team snapshot. Only the throttled
   // roster and vision tables can still have different last-sent values.
   if (!team.baseline) team.baseline = next;
   else if (next.rosterJson === team.baseline.rosterJson && next.visionJson === team.baseline.visionJson) {
    state.delta41[p.team] = team.baseline;
   }
   // A reconnecting browser can still hold the previous stream's units.
   // A full snapshot replaces that accumulator, including its fog removals.
   const wire=prev?encode({room, snapshot, delta:true}):(team.full??=encode({room, snapshot:plain}));
   packet = {state, wire};
   team.packets.set(prev, packet);
  }
  p.stream.write(packet.wire);
  p.deltaStream147 = p.stream;
  p.delta147 = packet.state;
 }
 return teams;
}
// Preserve the raw snapshot for the recorder. Only the caster's team needs
// the resolved return point. Apply the same filter to full and delta frames.
function browserTeamView(view,team) {
 let units=view.units;
 for (let i=0;i<(units?.length||0);i++) {
  const u=units[i];
  if (u?.hero!=='ulpian' || u.kind!=='hero' || u.team===team || !Object.hasOwn(u,'anchor')) continue;
  if (units===view.units) units=units.slice();
  const {anchor,...rest}=u;
  units[i]=rest;
 }
 return units===view.units ? view : {...view,units};
}
// Opt-in Unity clients need independent frames (including after reconnect).
// Project *after* team visibility, once per team. Keep the packaging self-contained.
function unityMap({id,allyBase,enemyBase,towersA,towersE,halfX,halfZ,half,laneW,lanes,walls23,surfaces28,brushes,theme,unityJungle,camps,objectives,crabs}) {
 return {id,allyBase,enemyBase,towersA,towersE,halfX,halfZ,half,laneW,lanes,walls23,surfaces28,brushes,theme,unityJungle,camps,objectives,crabs};
}
function unityUnit(u,visible,side) {
    if (!u) return u;
    const row={
        id:u.id, team:u.team, name:u.name, hero:u.hero, kind:u.kind, anim:u.anim, role:u.role, camp:u.camp,
        x:u.x, z:u.z, hp:u.hp, maxHp:u.maxHp, shield:u.shield, spellFlags:u.spellFlags, face:u.face, speed:u.speed, range:u.range, alive:u.alive, inner:u.inner,
        equipment160:u.equipment160 && {magicShield:u.equipment160.magicShield},
        level:u.level, mp:u.mp, maxMp:u.maxMp, gold:u.gold, points:u.points, kills:u.kills,
        chess23:u.chess23, color167:u.color167, trainingDummy176:u.trainingDummy176, nearlSun167:u.nearlSun167,
        wisShadow154:u.wisShadow154, duskSummon1517:u.duskSummon1517, support1512:u.support1512,
        deaths:u.deaths, assists:u.assists, cs:u.cs, respawn:u.respawn, stun:u.stun,
        epic163:u.epic163, element163:u.element163, baron163:u.baron163, neutral163:u.neutral163,
        spawnVersion163:u.spawnVersion163, level163:u.level163, nativeCast170:u.nativeCast170, leash170:u.leash170,
        attackDuration153:u.attackDuration153, attackMoveUntil153:u.attackMoveUntil153, attack188:u.attack188,
        basicAttackCd199:u.basicAttackCd199,
        farmSeat:visible && side===u.team?u.farmSeat:undefined,farmReady:visible && side?u.farmReady:undefined,
        nearlLock2513:u.nearlLock2513,nearlDash2513:u.nearlDash2513,nearlRecast2513:u.nearlRecast2513,
        recall:visible && u.recall?{t:u.recall.t}:undefined,autoShop:visible && u.autoShop,
        skillCd:u.skillCd, sumCd:u.sumCd, skillLv:u.skillLv, items:u.items, autoEquip171:u.autoEquip171, customBuild171:u.customBuild171,
        skillStock:unitySkillStock(u,side,visible),
        chen152:u.chen152, swire158:u.swire158, cqbw1514:u.cqbw1514, duo149y:u.duo149y, logos195:u.logos195,
        saria1511:u.saria1511, zlQCharges:u.zlQCharges, amiya1512:u.amiya1512,
        talulah202:u.talulah202, kaltsit201:u.kaltsit201, trio209:u.trio209,
        skadi210:u.skadi210, duke234:u.duke234, op250:u.op250, smokeAreas250:u.smokeAreas250,
        viviana196:u.viviana196, texas193:u.texas193, statusBuffs:u.statusBuffs, buffs:u.buffs && {eyja0:u.buffs.eyja0,eyja2:u.buffs.eyja2,saria2:u.buffs.saria2,red:u.buffs.red,blue:u.buffs.blue}
    };
    if (u.hero==='ulpian' && u.kind==='hero' && u.alive && (side==='A' || side==='E') && u.team===side) {
        const a=u.anchor;
        if (!a) row.ulpianR=1;
        else if (Number.isFinite(a.x) && Number.isFinite(a.z)) {
            row.ulpianR=2;
            row.anchor={x:a.x,z:a.z};
        }
    }
    if (u.role==='kaltsit-mon3tr' && visible?.some(h=>h.id===u.owner && h.hero==='kaltsit' &&
        h.team===u.team && h.alive)) row.owner=u.owner;
    if (u.eyjaSummon149f) {
        row.eyjaSummon149f=true;
        row.eyjaSlot159F=u.eyjaSlot159F;
        row.expires149f=u.expires149f;
        // A companion can remain visible in fog. Only this team's current
        // units may identify its owner, never the roster or a previous frame.
        if (u.owner && visible?.some(h=>h?.id===u.owner && h.kind==='hero' && h.hero==='eyja' &&
            h.team===u.team && h.alive)) row.owner=u.owner;
    }
    return row;
}

// Owner-side UI only. Do not copy sentry targets, shadow positions,
// charge clocks or the operator's private counters into the other view.
function unitySkillStock(u,side,visible) {
    if(u.kind!=='hero'||!side||u.team!==side)return;
    let s;
    switch(u.hero){
        case 'surtr': {
            // Only project marks from this caster onto units present in this
            // team's visible list. Never copy the target's source list.
            let marks;
            for(const target of visible||[]){
                if(!target?.alive||target.team===side||!target.molten171?.sources)continue;
                for(const mark of target.molten171.sources)
                    if(mark.from===u.id&&mark.remaining>0&&mark.stacks>0)
                        (marks??=[]).push({id:target.id,n:mark.stacks,remaining:mark.remaining});
            }
            s=u.surtrCombo171;
            if(marks||s?.secondRemaining>0)
                return {eWindow:s?.secondRemaining||0,eDelay:s?.secondReadyIn||0,marks};
            break;
        }
        case 'mlynar': {
            // Both dashes use the same key. Only the live buff can reopen it.
            const left=u.buffs?.mlynar1?.t||0,edge=u.buffs?.mlynarEmp38?.t||0;
            if(left>0||edge>0)return {eWindow:left,eDelay:Math.max(0,left-2.5),edgeTime:edge};
            break;
        }
        case 'dionysus':
            if(u.dioQ1511?.next>1)return {nextRound:u.dioQ1511.next};
            break;
        case 'wang':
            if((s=u.wang167))return {q:s.black,e:s.white,qNext:s.blackNext,eNext:s.whiteNext};
            break;
        case 'jian':
            if((s=u.jian193))return {e:s.eCharges,eMax:s.eMax,eGate:s.eGapUntil,
                r:s.rRemaining,rEnd:s.rUntil,lockEnd:s.rLockUntil};
            break;
        case 'wisdel':
            if((s=u.ew195))return {q:s.q?.charges,qMax:s.q?.maxCharges,qNext:s.q?.rechargeRemaining,
                shadowLimit:s.q?.reason==='shadow-limit',reserve:s.reserveQuarters,reserveMax:s.reserveMaxQuarters,
                eActive:s.e?.canCancel,rActive:s.r?.canCancel,ammo:s.Rammo};
            break;
        case 'ines':
            if((s=u.ines149))return {q:s.charges,qMax:3,qNext:s.recharge,r:s.rCharges,rMax:2,
                rNext:s.rRecharge,returnReady:!!s.returnTarget};
            break;
        case 'dusk':
            if((s=u.dusk1517))return {q:s.qCharges,qMax:s.qMax,qNext:s.qRecovery,edgeTime:s.qRemaining};
            break;
        case 'gladiia':
            if((s=u.gladiia171))return {q:s.qCharges,qMax:2,qNext:s.qRechargeRemaining};
            break;
        case 'mon3tr':
            if((s=u.mon3tr170))return {meltdown:s.mode==='meltdown',energy:s.energy,
                e:s.eCharges,eMax:s.mode==='meltdown'?2:0,eNext:s.eRecharge};
            break;
        case 'bagpipe':case 'haruka':
            if((s=u.duo149y))return {e:s.charges,eMax:s.maxCharges,eNext:s.chargeRemaining,
                eDelay:s.recast,ammo:s.ammo,ammoMax:u.hero==='bagpipe'?s.maxAmmo:0};
            break;
        case 'ceobe':
            if((s=u.ceobe149w)&&s.active)return {ammo:s.ammo,ammoMax:s.maxAmmo,eActive:true};
            break;
        case 'schwarz':
            if((s=u.schwarz149m)&&s.aiming)return {ammo:s.ammo,ammoMax:s.max,rActive:true};
            break;
        case 'exusiai':
            if((s=u.buffs)&&(s.exusiai0||s.exusiai2))return {qWindow:s.exusiai0?.t||0,rWindow:s.exusiai2?.t||0,rActive:!!s.exusiai2,
                q:s.exusiai0?.charges||0,qMax:s.exusiai0?.maxCharges||0,r:s.exusiai2?.charges||0,rMax:s.exusiai2?.maxCharges||0};
            break;
    }
}

// Project observed ordnance without a hidden owner, a hidden attached
// target, or a future destination. The core already checks trap detection.
function unityOrdnance(view) {
    const result={};
    if(view.swireTraps158?.length)
        result.swireTraps158=view.swireTraps158.map(({team,x,z,armed,remaining})=>({team,x,z,armed,remaining}));
    if(view.swireShots158?.length)
        result.swireShots158=view.swireShots158.map(({team,x,z,dx,dz,remaining})=>({team,x,z,dx,dz,remaining}));
    if(view.cqbwObjects1514?.length){
        result.cqbwObjects1514=view.cqbwObjects1514
            .filter(o=>o.phase!=='attached'||view.units?.some(u=>u.id===o.to))
            .map(({team,slot,x,z,dx,dz,radius,phase,remaining,duration})=>
                ({team,slot,x,z,dx,dz,radius,phase,remaining,duration}));
    }
    return result;
}

function unityView(view,side) {
    const cost=view.cost, jungle=view.jungle163;
    return {
        time:view.time, winner:view.winner, units:view.units && view.units.map(u=>unityUnit(u,view.units,view.winner?null:side)),
        roster:view.roster && view.roster.map(u=>unityUnit(u)), trioSummons209:view.trioSummons209,
        ...unityOrdnance(view),
        warnings167:!view.winner&&view.warnings167?.length?view.warnings167.map(({owner,target,remaining})=>({owner,target,remaining})):undefined,
        events:(view.events||[]).map(e=>({...e,audioSlot:Number.isInteger(e.slot)?e.slot:-1})),
        vision:view.vision, fields23:view.fields23, wards160:view.wards160,
        flyingProjectiles195:view.flyingProjectiles195, vivianaProjectiles196:view.vivianaProjectiles196,
        campTimers163:view.campTimers163,
        jungle163:jungle && {shots:jungle.shots,zones:jungle.zones,timers:jungle.timers},
        cost:cost && {A:cost.A,E:cost.E,aiEnabled159G:cost.aiEnabled159G,harvester171:cost.harvester171},
        training176:view.training176 && {controls:view.training176.controls}, theresisTrial:view.theresisTrial
    };
}
function unityEvent({code,phase,host,mapId,bpEnabled,draft149s,players}, view,side,brushHits) {
 const room={code,phase,host,mapId,bpEnabled,draft149s,players};
 const snapshot=unityView(view,side);
 if(brushHits)snapshot.brushHits=brushHits;
 const data=Buffer.from(JSON.stringify({room,snapshot}));
 // Reuse the native snapshot header: format 1, uint32 BE length, raw DEFLATE.
 const header=Buffer.allocUnsafe(5);
 header[0]=1;
 header.writeUInt32BE(data.length,1);
 const deflated=require('node:zlib').deflateRawSync(data,{level:1});
 const unityPacked=Buffer.concat([header,deflated]).toString('base64');
 return 'data: '+JSON.stringify({unityPacked,orderedMoves:true})+'\n\n';
}
// Only directional / ground movement may overlap. A late HTTP request
// must never undo a more recent turn or key release on this same seat.
function acceptMovementSequence(player, command, url) {
 const raw=url.searchParams.get('moveSeq');
 if (raw===null) return true;
 const seq=Number(raw);
 if ((command.type!=='move' && command.type!=='moveTo') || !Number.isSafeInteger(seq) || seq<=0)
  throw Error('无效的移动序号');
 if (seq<=(player.lastMoveSeq||0)) return false;
 player.lastMoveSeq=seq;
 return true;
}
/* ==== v41 增量同步 ====
 原状态：每帧全量重发（roster 1.9KB + vision 1.1KB + 29 个单位的约 50 个字段），
 单条约 10KB @10Hz；10 人房服务器上行约 1MB/s —— 这是联机卡顿的主因。
 现改为：首帧全量，之后只发变化字段；roster/vision 仅在内容变化时补发；
 并用节流避免每帧 JSON 序列化带来的 CPU 开销。 */
const FIXED41=['id','kind','team','hero','name','camp','role'];
function num41(a,b){return typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<1e-3;}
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
  // State timers are sparse in full snapshots. Delta clients merge missing keys.
  if(prev.nearlLock2513||prev.nearlRecast2513||prev.nearlDash2513){
    for(const k of ['nearlLock2513','nearlRecast2513','nearlDash2513']){
      if(prev[k]>0 && cur[k]===undefined){out[k]=0;f.push(k);}
    }
  }
  return {d:out,f:f};
}
function buildDelta41(r,team,snap){
  if(!r.delta41)r.delta41={};
  const prev=r.delta41[team];
  const prevMap=prev?new Map(prev.units.map(u=>[u.id,u])):null;
  const units=[],alive=[];
  for(const u of snap.units){
    alive.push(u.id);
    const pd=unitDelta41(prevMap?prevMap.get(u.id):null,u);
    if(pd.full)units.push(u);
    else if(pd.f.length)units.push(pd.d);
  }
  const removed=prev?prev.alive.filter(id=>alive.indexOf(id)<0):[];
  const events=snap.events||[];const tables195JSON=JSON.stringify([snap.flyingProjectiles195||[],snap.logosFields195||[],snap.ewProjectiles195||[],snap.vivianaProjectiles196||[]]),tablesChanged195=!prev||prev.tables195JSON!==tables195JSON;const zonesChanged171=!prev||prev.gladiiaZonesJson171!==JSON.stringify(snap.gladiiaZones171||[]);
  /* roster/vision：只在内容变化时补发。
     两个必须规避的坑：
       · 不能把「存活单位数/阶段」当变化信号 —— 每帧都变；
       · 服务端每 tick 重算 p.connected/p.bot、以及金币/等级/补刀都在变，
         若每帧比较整份 roster 会既费 CPU 又每帧都判定「变了」。
     所以：对局中用精简 roster（去掉逐帧抖动字段）+ 每 4 帧才比较一次（约 5Hz）。 */
  let roster=null,vision=null;
  const stable=(r.phase==='playing');
  const due=!prev||r.tick41===undefined||(r.tick41%4===0);
  const rosterForSend=stable?snap.roster.map(p=>({id:p.id,team:p.team,hero:p.hero,name:p.name,level:p.level,kills:p.kills,deaths:p.deaths,assists:p.assists||0,alive:p.alive,respawn:p.alive?0:Math.ceil(p.respawn||0),bot:p.bot,connected:p.connected,bounty1953:p.bounty1953})):snap.roster;
  if(!prev){
    /* 首帧：整份快照即是增量（客户端累积器此时为空） */
    const rj=JSON.stringify(snap.roster),vj=JSON.stringify(snap.vision);
    r.delta41[team]={units:snap.units,alive:alive,rosterJson:rj,visionJson:vj,fields23:snap.fields23,tables195JSON,gladiiaZonesJson171:JSON.stringify(snap.gladiiaZones171||[])};
    return {d41:1,time:snap.time,winner:snap.winner,units:snap.units.slice(),removed:[],
      events:events,gladiiaZones171:snap.gladiiaZones171||[],balance149k:snap.balance149k,balanceRevision149k:snap.balanceRevision149k,cost:snap.cost,fields23:snap.fields23||[],ceobeAxes149w:snap.ceobeAxes149w||[],harukaFields149y:snap.harukaFields149y||[],harukaWaves149y:snap.harukaWaves149y||[],swireTraps158:snap.swireTraps158||[],cqbwObjects1514:snap.cqbwObjects1514||[],gdglowMarks1516:snap.gdglowMarks1516||[],boards167:snap.boards167||[],warnings167:snap.warnings167||[],jungle163:snap.jungle163||null,wards160:snap.wards160||[],duskSummons1517:snap.duskSummons1517||[],flyingProjectiles195:snap.flyingProjectiles195||[],logosFields195:snap.logosFields195||[],ewProjectiles195:snap.ewProjectiles195||[],vivianaProjectiles196:snap.vivianaProjectiles196||[],swireShots158:snap.swireShots158||[],roster:snap.roster,vision:snap.vision,
      ...(snap.fields23?{fields23:snap.fields23}:{}),changed:true};
  }
  else if(due){
    const rj=JSON.stringify(rosterForSend),vj=JSON.stringify(snap.vision);
    if(prev.rosterJson!==rj)roster=rosterForSend;
    if(prev.visionJson!==vj)vision=snap.vision;
    r.delta41[team]={units:snap.units,alive:alive,rosterJson:rj,visionJson:vj,fields23:snap.fields23,tables195JSON,gladiiaZonesJson171:JSON.stringify(snap.gladiiaZones171||[])};
    const changed=!!(tablesChanged195||zonesChanged171||removed.length||units.length||events.length||roster||vision);
    return {d41:1,time:snap.time,winner:snap.winner,units:units,removed:removed,events:events,gladiiaZones171:snap.gladiiaZones171||[],balance149k:snap.balance149k,balanceRevision149k:snap.balanceRevision149k,cost:snap.cost,fields23:snap.fields23||[],ceobeAxes149w:snap.ceobeAxes149w||[],harukaFields149y:snap.harukaFields149y||[],harukaWaves149y:snap.harukaWaves149y||[],swireTraps158:snap.swireTraps158||[],cqbwObjects1514:snap.cqbwObjects1514||[],gdglowMarks1516:snap.gdglowMarks1516||[],boards167:snap.boards167||[],warnings167:snap.warnings167||[],jungle163:snap.jungle163||null,wards160:snap.wards160||[],duskSummons1517:snap.duskSummons1517||[],flyingProjectiles195:snap.flyingProjectiles195||[],logosFields195:snap.logosFields195||[],ewProjectiles195:snap.ewProjectiles195||[],vivianaProjectiles196:snap.vivianaProjectiles196||[],swireShots158:snap.swireShots158||[],
      ...(roster?{roster:roster}:{}),...(vision?{vision:vision}:{}),changed:changed};
  } else {
    r.delta41[team]={units:snap.units,alive:alive,rosterJson:prev.rosterJson,visionJson:prev.visionJson,fields23:snap.fields23,tables195JSON,gladiiaZonesJson171:JSON.stringify(snap.gladiiaZones171||[])};
    const changed=!!(tablesChanged195||zonesChanged171||removed.length||units.length||events.length);
    return {d41:1,time:snap.time,winner:snap.winner,units:units,removed:removed,events:events,gladiiaZones171:snap.gladiiaZones171||[],balance149k:snap.balance149k,balanceRevision149k:snap.balanceRevision149k,cost:snap.cost,fields23:snap.fields23||[],ceobeAxes149w:snap.ceobeAxes149w||[],harukaFields149y:snap.harukaFields149y||[],harukaWaves149y:snap.harukaWaves149y||[],swireTraps158:snap.swireTraps158||[],cqbwObjects1514:snap.cqbwObjects1514||[],gdglowMarks1516:snap.gdglowMarks1516||[],boards167:snap.boards167||[],warnings167:snap.warnings167||[],jungle163:snap.jungle163||null,wards160:snap.wards160||[],duskSummons1517:snap.duskSummons1517||[],flyingProjectiles195:snap.flyingProjectiles195||[],logosFields195:snap.logosFields195||[],ewProjectiles195:snap.ewProjectiles195||[],vivianaProjectiles196:snap.vivianaProjectiles196||[],swireShots158:snap.swireShots158||[],changed:changed};
  }
}
function credential(req){const tok=req.headers.authorization?.replace(/^Bearer /,'')||new URL(req.url,'http://local').searchParams.get('token');return tokens.get(tok);}
async function body(req){let n=0,chunks=[];for await(const c of req){n+=c.length;if(n>(req.url==='/api/balance149k'?65536:8192))throw Error('请求过大');chunks.push(c);}return JSON.parse(Buffer.concat(chunks).toString()||'{}');}
function validOrigin(req){if(!req.headers.origin)return true;try{return new URL(req.headers.origin).host===req.headers.host;}catch{return false;}}
function makePlayer(r,b){requirePlayable149x(b.hero);/* THERESIS_TRIAL_JOIN_ACCESS */Match.theresisTrialRules.assertTheresisAccess(config,[{hero:b.hero,bot:false,dukeTrialUnlocked:b.dukeTrialUnlocked===true,theresisTrialUnlocked:b.theresisTrialUnlocked===true}]);const teamSize=roomTeamSize149h(r);if(r.players.length>=teamSize*2)throw Error('房间已满（最多 '+teamSize*2+' 人）');let team=b.team==='E'?'E':'A';if(r.players.filter(p=>p.team===team).length>=teamSize)team=team==='A'?'E':'A';if(r.players.filter(p=>p.team===team).length>=teamSize)throw Error('该阵营已满');const id=crypto.randomBytes(8).toString('hex'),token=shard ? shard.token() : crypto.randomBytes(24).toString('hex');const hero=Object.hasOwn(config.heroes,b.hero)?b.hero:'ulpian';validateLobby149s(r,[...r.players,{hero,team,dukeTrialUnlocked:b.dukeTrialUnlocked===true,theresisTrialUnlocked:b.theresisTrialUnlocked===true}]);const p={d41:b.d41===true,dukeTrialUnlocked:b.dukeTrialUnlocked===true,theresisTrialUnlocked:b.theresisTrialUnlocked===true,id,token,name:String(b.name||'博士').replace(/[<>\x00-\x1f]/g,'').slice(0,16)||'博士',team,hero,ready:false,seen:Date.now(),stream:null,commands:0,limitAt:Date.now(),summons:Array.isArray(b.summons)&&b.summons.length===2&&b.summons.every(s=>['flash','heal','ghost','barrier','ignite','exhaust','smite'].includes(s))?[...new Set(b.summons)].length===2?b.summons:['flash','heal']:['flash','heal']};r.players.push(p);tokens.set(token,{r,p});return p;}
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
 const host=req.headers.host||'';
 if(!localPeer(req)||!(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host))||req.headers.origin!=='http://'+host){json(res,403,{error:'请在房主电脑使用 localhost 或 127.0.0.1 的游戏地址保存地图。'});return true;}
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
  m.arena160=true;const source185=(raw.sourceMapId157==='ash-tide-11'||raw.id==='ash-tide-11'||raw.id==='custom-ash-tide-11')?'ash-tide-11':(raw.sourceMapId157==='sanctuary-forest-185'||raw.id==='sanctuary-forest-185'||raw.id==='custom-sanctuary-forest-185')?'sanctuary-forest-185':id;m.id='custom-'+source185;m.sourceMapId157=source185;m.layout='ark-three-lane';m.mode='standard';m.teamSize=5;m.half=m.halfZ=h;m.view9={az:Math.PI*1.5,el:.78,north:'x',east:'z'};
  m.arenaDecor160=copy(base?.arenaDecor160||raw.arenaDecor160||[]);m.theme=copy(base?.theme||m.theme);if(base?.mob)m.mob=copy(base.mob);m.solids23=solids(m);m.solids149j=copy(m.solids23);return m;
 }
 function warnings(m){const messages=[];for(const q of [...m.camps,...m.objectives,...m.crabs])if(m.walls23.some(w=>w.collision!==false&&w.blocking28!==false&&inside(q,w.points)))messages.push((q.name||q.id||'营地')+'中心落在阻挡墙体内，请调整位置');for(const l of m.lanes)for(const q of l.points.slice(1,-1))if(m.walls23.some(w=>w.collision!==false&&w.blocking28!==false&&inside(q,w.points))){messages.push(l.id+'路存在墙内路点，兵线会尝试绕行');break;}return [...new Set(messages)];}
 function solids(m){const out=[],seen=new Set;for(const w of m.walls23||[]){if(w.collision===false||w.blocking28===false)continue;for(let i=0;i<w.points.length;i++){const a=w.points[i],b=w.points[(i+1)%w.points.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.1));for(let j=0;j<n;j++){const x=+(a.x+(b.x-a.x)*j/n).toFixed(4),z=+(a.z+(b.z-a.z)*j/n).toFixed(4),k=x+','+z;if(!seen.has(k)){seen.add(k);out.push({x,z,r:.22,sourceWall28:w.id});}}}}return out;}
 return {id,is,copy,inside,segment,normalize,solids,warnings};
})();

const MAP_STUDIO_IDS157=['sanctuary-forest-185','ash-tide-11','chernobog-crossing','chernobog-industrial','chernobog-painted','prts-duel149h'];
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
 if(req.method==='GET'&&url.pathname==='/api/editor/catalog'){json(res,200,{version:'1.7.1',maps:Object.fromEntries(Object.entries(studioCatalog157()).filter(([id])=>["sanctuary-forest-185","ash-tide-11","prts-duel149h"].includes(id))),saved:studioSaved157()});return true;}
 if(req.method==='GET'&&url.pathname==='/editor-map.js'){res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store'});res.end('window.ARK_EDITOR_MAP25='+JSON.stringify(config.maps17['custom-editor25']?.map||null).replace(/</g,'\\u003c')+';window.ARK_EDITOR_MAPS157='+JSON.stringify(studioSaved157()).replace(/</g,'\\u003c')+';');return true;}
 if(url.pathname!=='/api/editor/map')return false;
 if(req.method==='GET'){const id=url.searchParams.get('base');json(res,200,{map:id?studioSaved157()[id]||null:config.maps17['custom-editor25']?.map||null,maps:studioSaved157()});return true;}
 if(req.method!=='POST'){json(res,405,{error:'不支持的操作'});return true;}
 const host=req.headers.host||'';
 if(!localPeer(req)||!(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host))||req.headers.origin!=='http://'+host){json(res,403,{error:'请在房主电脑使用 localhost 或 127.0.0.1 的游戏地址保存地图。'});return true;}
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
 const host=req.headers.host||'';
 if(!localPeer(req)||!(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host))||req.headers.origin!=='http://'+host){json(res,403,{error:'只能在本机同步启动器主题'});return true;}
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
 const auth=credential(req),local=localPeer(req),token=(req.headers.authorization||'').replace(/^Bearer /,'');
 const allowed=id=>{const own=replayOwners165.get(id);if(own?.r?.match&&!own.r.match.replay165?.done)return false;return local||!!own?.players.includes(token);};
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

const server=http.createServer(async(req,res)=>{
 if(shard && !shard.accepts(req)){json(res,403,{error:'Private shard'});return;}
 try{lastRequest13=Date.now();const url=new URL(req.url,'http://local');if(!validOrigin(req)){json(res,403,{error:'请从同一个联机地址打开游戏'});return;}
  if(await replayRoute165(req,res,url))return;if(await themeRoute26(req,res,url))return;if(await studioRoute157(req,res,url))return;if(await studioRoute25(req,res,url))return;
  if(req.method==='GET'&&url.pathname==='/api/status'){json(res,200,{build:BUILD13,joinUrls,maps:Object.values(config.maps17).map(c=>({id:c.map.id,name:c.map.name,mode:c.map.mode||'standard',teamSize:c.map.teamSize===1||c.map.mode==='duel'?1:5,capacity:c.map.teamSize===1||c.map.mode==='duel'?2:10})),version:config.map.version,rooms:[...rooms.values()].map(publicRoom)});return;}
  if(req.method==='GET'&&url.pathname==='/api/events'){const a=credential(req);if(!a){json(res,401,{error:'房间凭据失效'});return;}const {r,p}=a;p.seen=Date.now();p.draftDisconnected149s=false;if(p.stream)p.stream.end();
   res.unityView=!p.d41 && url.searchParams.get('unity')==='1';
   res.socket?.setNoDelay(true);
   res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive','X-Accel-Buffering':'no'});res.write('retry: 1500\n\n');p.stream=res;req.on('close',()=>{if(p.stream===res){p.stream=null;p.draftDisconnected149s=true;if(r.phase==='draft'){tickDraft149s(r);broadcast(r);}}});broadcast(r);return;}
  if(req.method==='POST'&&url.pathname.startsWith('/api/')){const b=await body(req),action=url.pathname.slice(5);
   if(action==='create'||action==='join'){
    requirePlayable149x(b.hero);
    let r;if(action==='create'){if(b.mapId!==undefined&&!Object.hasOwn(config.maps17,b.mapId))throw Error('无效的地图');if(rooms.size>=16)throw Error('服务器房间数量已满');let code;do{code=shard ? shard.code() : crypto.randomInt(100000,999999).toString();}while(rooms.has(code));r={code,mapId:b.mapId||config.map.id,players:[],host:null,match:null,fillAI:b.fillAI!==false,bpEnabled:b.bpEnabled!==false,dev:b.dev===true,balance149k:JSON.parse(JSON.stringify(config.balance149k)),created:Date.now()};rooms.set(code,r);}else{r=rooms.get(String(b.code));if(!r)throw Error('找不到房间');if(r.match||r.phase==='draft')throw Error('对局或 BP 已经开始，请等待下一局');}
    const p=makePlayer(r,b);if(!r.host)r.host=p.id;json(res,200,{token:p.token,id:p.id,room:publicRoom(r),protocol:PROTOCOL});broadcast(r);return;
   }
   const a=credential(req);if(!a){json(res,401,{error:'请重新加入房间'});return;}const {r,p}=a;p.seen=Date.now();
   if(Date.now()-p.limitAt>1000){p.commands=0;p.limitAt=Date.now();}if(++p.commands>80){json(res,429,{error:'指令过于频繁'});return;}
   if(action==='heartbeat'){json(res,200,{room:publicRoom(r),id:p.id,protocol:PROTOCOL});return;}
   if(action==='ready'){/* THERESIS_TRIAL_READY_ACCESS */if(typeof b.theresisTrialUnlocked==='boolean')p.theresisTrialUnlocked=b.theresisTrialUnlocked;if(r.match||r.phase==='draft')throw Error('对局或 BP 中不能更换配置');if(b.summons!==undefined&&(!Array.isArray(b.summons)||b.summons.length!==2||new Set(b.summons).size!==2||!b.summons.every(s=>['flash','heal','ghost','barrier','ignite','exhaust','smite'].includes(s))))throw Error('请选择两个不同的有效携带技能');const nextTeam=b.team===undefined?p.team:b.team,nextHero=b.hero===undefined?p.hero:b.hero;validateLobby149s(r,r.players.map(q=>q===p?{...q,team:nextTeam,hero:nextHero}:q));const changed=nextTeam!==p.team||nextHero!==p.hero;p.team=nextTeam;p.hero=nextHero;p.ready=changed?false:!!b.ready;if(b.summons!==undefined)p.summons=b.summons.slice();}
   else if(action==='balance149k'){
    if(r.host!==p.id)throw Error('只有房主可以修改干员数值');if(r.dev!==true)throw Error('请先开启沙盒房间');
    const next=Balance149k.normalize(b.balance149k,config.heroes);if(!Object.hasOwn(b,'balance149k'))throw Error('未提供数值配置');
    fs.mkdirSync(path.dirname(balanceFile149k),{recursive:true});fs.writeFileSync(balanceFile149k+'.tmp',JSON.stringify(next));fs.renameSync(balanceFile149k+'.tmp',balanceFile149k);
    if(r.match)r.match.applyBalance149k(next);r.balance149k=next;config.balance149k=next;
   }
   else if(action==='options'){if(r.host!==p.id)throw Error('只有房主可以修改房间设置');if(r.phase==='draft')throw Error('请先取消 BP 再修改房间设置');if(r.match&&(b.mapId!==undefined||b.fillAI!==undefined||b.bpEnabled!==undefined))throw Error('对局中不能修改地图、AI 补位或 BP');if(b.mapId===undefined&&b.fillAI===undefined&&b.dev===undefined&&b.bpEnabled===undefined)throw Error('未提供房间设置');if(b.mapId!==undefined&&!Object.hasOwn(config.maps17,b.mapId))throw Error('无效的地图');for(const key of ['fillAI','dev','bpEnabled'])if(b[key]!==undefined&&typeof b[key]!=='boolean')throw Error('无效的房间设置');if(b.mapId!==undefined)validateLobby149s(r,r.players,b.mapId);if(b.bpEnabled===false)validateRoster(roomConfig149h(r,b.mapId||r.mapId),r.players);const changed=(b.mapId!==undefined&&b.mapId!==r.mapId)||(b.fillAI!==undefined&&b.fillAI!==r.fillAI)||(b.bpEnabled!==undefined&&b.bpEnabled!==(r.bpEnabled!==false));if(b.mapId!==undefined)r.mapId=b.mapId;if(b.fillAI!==undefined)r.fillAI=b.fillAI;if(b.bpEnabled!==undefined)r.bpEnabled=b.bpEnabled;if(b.dev!==undefined){r.dev=b.dev;if(r.match){r.match.c.devSandbox=b.dev;if(!b.dev)for(const q of r.match.players){q.devGod101=false;q.devNoCd101=false;q.devMana101=false;}}}if(changed)for(const q of r.players)q.ready=false;}
   else if(action==='start'){if(r.host!==p.id)throw Error('只有房主可以开始');if(r.match||r.phase==='draft')throw Error('对局或 BP 已经开始');if(r.players.some(p=>!p.ready))throw Error('请等待所有玩家准备');if(r.fillAI===false&&r.dev!==true&&(!r.players.some(q=>q.team==='A')||!r.players.some(q=>q.team==='E')))throw Error('不补齐 AI 时，双方至少各需一名玩家');validateLobby149s(r,r.players);if(r.bpEnabled!==false&&!(r.dev===true&&b.skipBP===true))beginDraft149s(r);else startMatchDraft149s(r,r.players);}
   else if(action==='draft149s'){if(r.phase!=='draft'||!r.draft149s)throw Error('当前没有进行中的 BP');if(b.draftId!==r.draft149s.snapshot(Date.now()).id)throw Error('BP 场次已更新，请刷新禁选面板');if(b.type==='cancel'){if(r.host!==p.id)throw Error('只有房主可以取消 BP');cancelDraft149s(r);}else{tickDraft149s(r);if(r.phase!=='draft')throw Error('BP 已结束，请进入载入');const state=r.draft149s.snapshot(Date.now());if(b.type==='choose'&&b.revision!==undefined&&(!Number.isInteger(b.revision)||b.revision<state.turnRevision||b.revision>state.revision))throw Error('禁选轮次已更新，请重新选择');if(b.type==='choose')r.draft149s.choose(p.id,b.hero,Date.now());else if(b.type==='swap')r.draft149s.swap(p.id,b.swapAction,b.swapTarget,b.revision,Date.now());else if(b.type==='confirm')r.draft149s.confirm(p.id,b.summons,Date.now(),b.revision);else throw Error('无效的 BP 操作');tickDraft149s(r);}}
   else if(action==='loaded'){if(!r.match)throw Error('对局尚未开始');if(![25,70,100].includes(b.progress))throw Error('无效准备阶段');r.loading[p.id]=Math.max(r.loading[p.id]||0,b.progress);if(b.progress===100)r.excluded.delete(p.id);}
   else if(action==='config'){/* 第二个客户端（Unity 等）用它拿地图与数值，不必访问服务器文件系统 */
    const selectedConfig149h=roomConfig149h(r),clientConfig={balance149k:selectedConfig149h.balance149k,balance:selectedConfig149h.balance,heroes:selectedConfig149h.heroes,items:selectedConfig149h.items,shop160:selectedConfig149h.shop160,map:selectedConfig149h.map,solids:selectedConfig149h.solids};
    const body=JSON.stringify(b.unityView===1 ? {map:unityMap(clientConfig.map),heroIds:Object.keys(clientConfig.heroes)} : clientConfig);
    res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store'});
    res.end(body);return;
   }
   else if(action==='command'){if(r.phase!=='playing'){json(res,200,{accepted:false,reason:'对局尚未开始，请等待载入完成'});return;}if(!r.match)throw Error('对局尚未开始');
    if(!acceptMovementSequence(p,b,url)){json(res,200,{accepted:true,superseded:true});return;}
    const unit=r.match.players.find(u=>u.id===p.id);
    if(b.type==='attack'&&b.action==='cursorAttack'){
     const target=r.match.units.find(u=>u.id===b.target);
     if(!unit||unit.cd>1e-8||unit.attack188?.phase==='windup'||!target||Math.hypot(target.x-unit.x,target.z-unit.z)>unit.range+1){
      json(res,200,{accepted:false});return;
     }
    }
    const accepted=r.match.intent(p.id,b),reason=!accepted&&b.type==='summon'&&unit?.summons[b.i]==='smite'?r.match.smiteCheck(unit,b.i,b.p,b.target).error:undefined;if(accepted)shadow?.command(r,p.id,b);json(res,200,{accepted,...(reason?{reason}:{})});return;}
   else if(action==='leave'){if(r.players.length===1)r.match?.finishReplay165?.('玩家退出');if(r.phase==='draft')cancelDraft149s(r);tokens.delete(p.token);r.players=r.players.filter(q=>q!==p);if(p.stream)p.stream.end();if(r.match){const u=r.match.players.find(u=>u.id===p.id);if(u){u.bot=true;u.connected=false;u.input={x:0,z:0};}}if(r.host===p.id)r.host=r.players[0]?.id;if(!r.players.length){shadow?.detach(r);rooms.delete(r.code);}}
   else throw Error('未知操作');json(res,200,{room:publicRoom(r)});broadcast(r);return;
  }
  if(req.method==='GET'&&/^\/assets\/[a-zA-Z0-9._-]+$/.test(url.pathname)){const name=url.pathname.slice(8),p=path.join(dir,'assets',name);if(!fs.existsSync(p)){res.writeHead(404);res.end();return;}const ext=path.extname(p),mime={'.svg':'image/svg+xml','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.txt':'text/plain','.json':'application/json'}[ext]||'application/octet-stream';res.writeHead(200,{'Content-Type':mime,'Cache-Control':'public, max-age=3600'});fs.createReadStream(p).pipe(res);return;}
  if(req.method==='GET'&&['/','/moba_single.html','/启动_灰烬交汇.html'].includes(decodeURIComponent(url.pathname))){const file=path.join(dir,'moba_single.html');res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','Content-Length':fs.statSync(file).size});fs.createReadStream(file).pipe(res);return;}
  json(res,404,{error:'不存在此页面'});
 }catch(e){if(!res.headersSent)json(res,400,{error:e.message});else res.end();}
});
if((process.argv.includes('--managed-host')||process.env.ARK_MANAGED_HOST==='1'))setInterval(()=>{if(Date.now()-lastRequest13>180000&&![...rooms.values()].some(r=>r.players.some(p=>Date.now()-p.seen<20000)))close();},15000).unref();
const battleMetrics = process.env.ARK_BATTLE_METRICS === '1'
 ? require('../tools/battle-metrics.cjs').createBattleMetrics(() => shadow?.stats())
 : null;
// Wake at the next 50 ms rule deadline. The old 25 ms polling interval
// added another half tick of jitter when a wake landed just before a step.
const STEP_MS=50, MAX_BACKLOG_MS=250, CATCH_UP_BUDGET_MS=20;
let last=performance.now(),acc=0;
let timer=setTimeout(stepRooms,STEP_MS);
function stepRooms(){
 const now=performance.now();
 // Include unprocessed time in the cap. Allow I/O between expensive ticks:
 // five back-to-back simulations plus five encodes can starve every command.
 const elapsed=acc+now-last;
 battleMetrics?.clockGap(elapsed);
 acc=Math.min(MAX_BACKLOG_MS,elapsed);
 last=now;
 while(acc>=STEP_MS){
 acc-=STEP_MS;
 const stepStart = battleMetrics ? performance.now() : 0;
 for(const r of rooms.values()){
 tickDraft149s(r);
 for(const p of r.players){const u=r.match?.players.find(u=>u.id===p.id);if(u){u.connected=Date.now()-p.seen<15000&&!(p.draftDisconnected149s===true&&r.excluded?.has(p.id));u.bot=!u.connected||!!r.excluded?.has(p.id);} }
 if(r.match){if(r.phase==='loading'){const pending=r.players.filter(p=>(r.loading[p.id]||0)<100);if(Date.now()-r.loadingSince>35000){r.loadingExpired=true;for(const p of pending)r.excluded.add(p.id);}if(pending.every(p=>Date.now()-p.seen>15000||r.excluded.has(p.id))){r.phase='countdown';r.playAt=Date.now()+3000;}}if(r.phase==='countdown'&&Date.now()>=r.playAt)r.phase='playing';if(r.phase==='playing'){r.match.tick(.05);shadow?.tick(r);}}
 if(r.players.every(p=>Date.now()-p.seen>600000)){r.match?.finishReplay165?.("房间超时结束");for(const p of r.players){tokens.delete(p.token);p.stream?.end();}shadow?.detach(r);rooms.delete(r.code);}
 }
 const broadcastStart = battleMetrics ? performance.now() : 0;
 battleMetrics?.phase('simulation', stepStart);
 // A snapshot includes recent events. Publish only the latest state of a
 // cheap catch-up batch. A costly tick yields after publishing its own view.
 if(acc>=STEP_MS && performance.now()-now<CATCH_UP_BUDGET_MS){
  // A skipped network update is still a real step for the replay.
  for(const r of rooms.values())r.match?.recordRoomFrame?.();
  if(performance.now()-now<CATCH_UP_BUDGET_MS){
   battleMetrics?.finish(stepStart, rooms.size);
   continue;
  }
 }
 // Send every room's update before spending time on spectator recording.
 const recordings=[];
 for(const r of rooms.values()){
  // Per-room cadence prevents roster/vision starvation with 2 or 4 rooms.
  r.tick41=(r.tick41||0)+1;
  // Deliver the winning tick immediately, then keep finished clients in sync
  // below the client's 2.5 s stale threshold. Reconnects still send immediately.
  if(r.match?.result){
   const now=performance.now();
   if(now < (r.nextResultBroadcast ?? 0))continue;
   r.nextResultBroadcast=now+1000;
  }
  const teams=broadcast(r);
  if(r.match?.recordRoomFrame)recordings.push([r.match,teams]);
 }
 battleMetrics?.phase('broadcast', broadcastStart);
 for(const [match,teams] of recordings)match.recordRoomFrame(teams);
 battleMetrics?.finish(stepStart, rooms.size);
 break;
 }
 const remaining=STEP_MS-acc-(performance.now()-now);
 timer=setTimeout(stepRooms,Math.max(1,Math.ceil(remaining)));
}
server.listen(port,shard?'127.0.0.1':'0.0.0.0',()=>{if(shard){process.send({type:'cluster-ready',port:server.address().port});return;}lanStartupLog('Listening on port '+port+'; '+joinUrls.join(', '));console.log('灰烬交汇 · 局域网 5v5 已启动');console.log('本机：http://localhost:'+port);for(const arr of Object.values(os.networkInterfaces()))for(const v of arr||[])if(v.family==='IPv4'&&!v.internal)console.log('好友连接：http://'+v.address+':'+port);console.log('保持此窗口开启。房主与朋友打开同一地址，创建/加入房间后准备。');});
server.on('listening',()=>{if(process.platform==='win32'&&process.env.ARK_OPEN_BROWSER==='1'&&!process.argv.includes('--managed-host'))require('child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler','http://localhost:'+port+'/?lan=1'],()=>{});});
server.on('error',e=>{lanStartupLog(e.stack||e.message);console.error(e.code==='EADDRINUSE'?'端口已被占用。请关闭之前的联机窗口，或修改 PORT 后重试。':e.message);clearTimeout(timer);process.exitCode=1;});
if(shard) {
 process.once('disconnect', close);
 process.on('message', message => { if(message === 'cluster-close' || message?.type === 'cluster-close') close(); });
}
let closing = false;
async function close(){if(closing)return;closing=true;shadow?.close();clearTimeout(timer);battleMetrics?.close();for(const r of rooms.values())r.match?.finishReplay165?.('服务器关闭');await Promise.allSettled([...replayWrites165]);for(const r of rooms.values())for(const p of r.players)p.stream?.end();server.close(()=>process.exit(0));}process.on('SIGINT',close);process.on('SIGTERM',close);
