'use strict';
// BOSS-234-12. Extend the existing Theresis checks, leaving its persistence,
// session and eligibility independent. Only the server's authenticated seat or
// the offline configuration supplies access. No flags on action commands.
function change(input, edits, undo=false) {
  for(const [from,to,n=1] of undo?[...edits].reverse():edits){
    const a=undo?to:from,b=undo?from:to;
    const parts=input.split(a);
    if(parts.length!==n+1)throw Error('duke trial anchor '+parts.length+' '+a.slice(0,90));
    input=parts.join(b);
  }
  return input;
}
const ai=["!disabled.includes(h)&&h!=='theresis'&&(Array.isArray(heroes)","!disabled.includes(h)&&h!=='theresis'&&h!=='duke234'&&(Array.isArray(heroes)"];
const coreEdits=[
  ai,
  ["return Object.freeze({active,createConfig,validate,lane});",
  `function assertAccess(c,seats){
    for(const p of seats||[])if(p.hero===boss){
      if(p.bot===true){
        if(active(c)&&p.team==='E')continue;
        throw Error('普通对局AI不能选择血魔大君');
      }
      if(c?.dukeTrialUnlocked!==true&&p.dukeTrialUnlocked!==true)throw Error('请先完成血魔大君的试炼');
    }
    return true;
  }
  return Object.freeze({active,createConfig,validate,lane,assertAccess});`],
  ["if(!active(c)) throw Error('血魔大君的试炼仅支持普通单路对决');",
   "if(!active(c)) throw Error('血魔大君的试炼仅支持普通单路对决');assertAccess(c,seats);"],
  ["function assertTheresisAccess(c,seats){","function assertTheresisAccess(c,seats){DukeTrial234.assertAccess(c,seats);"],
  ["h.lockedByDefault&&!a[0].theresisTrialUnlocked&&!c.theresisUnlocked","(a[0].hero==='duke234'?c.dukeTrialUnlocked!==true&&a[0].dukeTrialUnlocked!==true:h.lockedByDefault&&!a[0].theresisTrialUnlocked&&!c.theresisUnlocked)"],
  ["&&(k!==HERO||h.trialUnlocked===true","&&(k!=='duke234'||h.trialUnlocked===true||seats.some(p=>!p.bot&&p.dukeTrialUnlocked===true))&&(k!==HERO||h.trialUnlocked===true"],
  ["if(!valid(this))return O.damage.call(this,source,u,...args);",
  `if(u?.id==='baseE'&&u.kind==='base'&&u.team==='E'&&u.alive&&!this.result&&DukeTrial234.active(this.c)){
      const seq=this.eventSeq,result=O.damage.call(this,source,u,...args);
      if(!this.dukeInvalid234&&!u.alive&&u.hp<=0&&this.result==='A'&&this.units.includes(u)){
        const owner=this.heroOwner170?.(source)||source,end=this.events.find(e=>e.id>seq&&e.type==='end'&&e.winner==='A');
        if(owner?.team==='A'&&end)this.dukeCompletion234={winner:'A',source:'baseDeath',matchId:this.c.dukeTrial234.matchId,playerId:this.c.dukeTrial234.playerId,endEventId:end.id};
      }
      return result;
    }
    if(!valid(this))return O.damage.call(this,source,u,...args);`],
  ["if(this.c?.dukeTrial234?.enabled&&['dev','training176'","if(this.c?.dukeTrial234?.enabled&&['leave','surrender','disconnect'].includes(c?.type))this.dukeInvalid234=c.type;if(this.c?.dukeTrial234?.enabled&&['dev','training176'"]
];
function patchUnlockCore(core){return change(core,coreEdits)}
function stripUnlockCore(core){return change(core,coreEdits,true)}
const draftEdits=[
  ai,
  ["if(banTheresisFeedback201&&!pool.includes('theresis'))pool.push('theresis');",
   "if(banTheresisFeedback201&&!pool.includes('theresis'))pool.push('theresis');if(rawPool149x.includes('duke234')&&!options.heroes?.duke234?.disabled&&!options.heroes?.duke234?.previewOnly&&options.heroes?.duke234?.implemented!==false&&!pool.includes('duke234'))pool.push('duke234');"],
  ["theresisTrialUnlocked:raw?.theresisTrialUnlocked===true", "dukeTrialUnlocked:!bot&&(raw?.dukeTrialUnlocked===true||options.heroes?.duke234?.trialUnlocked===true),theresisTrialUnlocked:raw?.theresisTrialUnlocked===true"],
  ["!picks.E.includes(h)&&(h!=='theresis'", "!picks.E.includes(h)&&(h!=='duke234'||current()?.kind==='ban'||seats.find(s=>s.id===current()?.seatId)?.dukeTrialUnlocked===true)&&(h!=='theresis'"],
  ["if(current()?.kind==='pick'&&hero==='theresis'", "if(current()?.kind==='pick'&&hero==='duke234'&&!trialSeat?.dukeTrialUnlocked)throw Error('请先完成血魔大君的试炼');if(current()?.kind==='pick'&&hero==='theresis'"]
];
function patchUnlockServer(server){
  return change(server,[
    ...draftEdits,
    ["theresisTrialUnlocked:s.theresisTrialUnlocked===true,","dukeTrialUnlocked:s.dukeTrialUnlocked===true,theresisTrialUnlocked:s.theresisTrialUnlocked===true,"],
    ["theresisTrialUnlocked:b.theresisTrialUnlocked===true","dukeTrialUnlocked:b.dukeTrialUnlocked===true,theresisTrialUnlocked:b.theresisTrialUnlocked===true",3],
    ["theresisTrialUnlocked:p.theresisTrialUnlocked===true,","dukeTrialUnlocked:p.dukeTrialUnlocked===true,theresisTrialUnlocked:p.theresisTrialUnlocked===true,"],
    ["validateLobby149s(r,r.players.map(q=>q===p?{...q,team:nextTeam,hero:nextHero}:q));",
     "const dukeTrialUnlocked=typeof b.dukeTrialUnlocked==='boolean'?b.dukeTrialUnlocked:p.dukeTrialUnlocked;validateLobby149s(r,r.players.map(q=>q===p?{...q,team:nextTeam,hero:nextHero,dukeTrialUnlocked}:q));p.dukeTrialUnlocked=dukeTrialUnlocked;"]
  ]);
}

function patchUnlock(runtime){
  // This runs after patchUnlockCore on the embedded core, so the draft's
  // stand-alone copy of AI_POOL167 is the only one still needing the filter.
  return change(runtime,[
    ...draftEdits,
    ["function roomHeroOptions(selected,team,room,exclude){return Object.values(HEROES).map(h=>{const taken=",
     `function dukeTrialOpen234(){
       try{const s=JSON.parse(localStorage.getItem('ark-duke234-trial-v1')||'null');return s?.version===1&&s.unlocked===true;}catch{return false;}
     }
     function roomHeroOptions(selected,team,room,exclude){return Object.values(HEROES).map(h=>{if(h.key==='duke234'&&!dukeTrialOpen234())return '<option value="duke234" disabled>血魔大君 · 通关试炼解锁</option>';const taken=`],
    ["c.theresisUnlocked=unlocked;", "c.theresisUnlocked=unlocked;c.dukeTrialUnlocked=dukeTrialOpen234();if(c.heroes?.duke234)Object.assign(c.heroes.duke234,{lockedByDefault:true,excludeFromAIPool:true,trialUnlocked:c.dukeTrialUnlocked});"],
    ['const hsel=qq.get("hero");','const hsel=qq.get("hero")==="duke234"&&!dukeTrialOpen234()?null:qq.get("hero");'],
    ["card.onclick=function(kk){return function(){selHeroKey=kk;", "card.onclick=function(kk){return function(){if(kk==='duke234'&&!dukeTrialOpen234()){tacticalNotice('通关血魔大君的试炼后解锁');return;}selHeroKey=kk;"],
    ["key==='theresis'&&!available?'试炼未解锁'", "['theresis','duke234'].includes(key)&&!available?'试炼未解锁'"],
    ["function grantFromMatch(){",
      `let dukeSession234=null;
      function grantDuke234(){
        const d=dukeSession234,m=d?.match;
        if(!m||local23!==m||!m.result||pending||d.aborted||LAN.token||window.__REPLAY165?.active||!CORE23.DukeTrial234.active(m.c)||m.dukeInvalid234||dukeTrialOpen234())return;
        const c=m.dukeCompletion234,base=m.units.find(u=>u.id==='baseE'&&u.kind==='base'&&u.team==='E');
        if(!c||c.source!=='baseDeath'||c.matchId!==d.id||c.playerId!=='local23'||m.result!=='A'||base?.alive!==false||base.hp>0||!m.events.some(e=>e.id===c.endEventId&&e.type==='end'&&e.winner==='A'))return;
        try{localStorage.setItem('ark-duke234-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:c.matchId,completedAt:new Date().toISOString()}));}
        catch{notice('已通过试炼，但本机存档写入失败，请允许本地存储');return;}
        mount();notice('试炼完成，血魔大君已永久解锁');window.dispatchEvent(new CustomEvent('dukeUnlocked234'));
      }
      function grantFromMatch(){`],
    ["function metadata(){if(HEROES.theresis)", "function metadata(){if(HEROES.duke234)HEROES.duke234.trialUnlocked=dukeTrialOpen234();if(HEROES.theresis)"],
    ["if(k!=='theresis')continue;card.dataset.theresisKey=k;",
     `if(k==='duke234'){
       const open=dukeTrialOpen234();
       card.setAttribute('aria-disabled',open?'false':'true');
       card.title=open?'血魔大君':'摧毁血魔大君的试炼中的敌方水晶后解锁';
       let badge=card.querySelector('[data-duke-lock]');
       if(!badge){badge=document.createElement('small');badge.dataset.dukeLock='1';card.appendChild(badge);}
       badge.textContent=open?'已解锁':'通关试炼解锁';continue;
     }
     if(k!=='theresis')continue;card.dataset.theresisKey=k;`],
    ["selectHero=function(key){if(key==='theresis'",
     `selectHero=function(key){if(key==='duke234'&&!dukeTrialOpen234()&&!window.__REPLAY165?.active&&!initializing23){if(selHeroKey==='duke234')selHeroKey='ulpian';notice('完成血魔大君的试炼后解锁');return false;}
      if(dukeSession234?.match===local23&&!initializing23)dukeSession234.aborted=true;
      if(key==='theresis'`],
    ["if(selHeroKey==='theresis'&&!unlocked()){notice(", "if(selHeroKey==='duke234'&&!dukeTrialOpen234()){notice('完成血魔大君的试炼后解锁');return false;}if(selHeroKey==='theresis'&&!unlocked()){notice("],
    ["debugUi();grantFromMatch();return out;", "debugUi();grantFromMatch();grantDuke234();return out;"],
    ["body={...body,theresisTrialUnlocked:unlocked()}", "body={...body,theresisTrialUnlocked:unlocked(),dukeTrialUnlocked:dukeTrialOpen234()}"],
    ["if(session)session.aborted=true;});window.addEventListener('storage',e=>{if(e.key===SAVE)mount();", "if(session)session.aborted=true;if(dukeSession234)dukeSession234.aborted=true;});window.addEventListener('storage',e=>{if(e.key===SAVE||e.key==='ark-duke234-trial-v1')mount();"],
    ["if(!unlocked()&&selHeroKey==='theresis'", "if(!dukeTrialOpen234()&&selHeroKey==='duke234'&&!window.__REPLAY165?.active){selHeroKey='ulpian';selectBase('ulpian');buildSelectPanel();}if(!unlocked()&&selHeroKey==='theresis'"],
    ["!h||chosen==='theresis'||h.previewOnly", "!h||chosen==='theresis'||chosen==='duke234'&&!dukeTrialOpen234()||h.previewOnly"],
    ["if(entry&&requested!=='theresis'", "if(entry&&(requested!=='duke234'||dukeTrialOpen234())&&requested!=='theresis'"],
    ["['weedy','amiya'].includes(chosen) || chosen==='theresis'&&!unlocked()", "['weedy','amiya'].includes(chosen) || chosen==='duke234'&&!dukeTrialOpen234() || chosen==='theresis'&&!unlocked()"],
    ["session=null;local23=m;acc23=0;", "session=null;dukeSession234={match:m,id:c.dukeTrial234.matchId,aborted:false};local23=m;acc23=0;"],
    ["摧毁敌方水晶。';", "摧毁敌方水晶后永久解锁血魔大君。';"],
    ["猩红长廊 · 突破大君之触与大君之赐，摧毁敌方水晶'", "猩红长廊 · 摧毁敌方水晶即可解锁血魔大君'"],
    ["start:dukeStart234,state(){", "start:dukeStart234,unlocked:dukeTrialOpen234,state(){"],
    ["if(HEROES[requested])selHeroKey=requested;", "if(HEROES[requested]&&(requested!=='duke234'||dukeTrialOpen234()))selHeroKey=requested;"]
  ]);
}
module.exports={patchUnlock,patchUnlockCore,stripUnlockCore,patchUnlockServer};
