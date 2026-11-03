(function installAIRetreat198(Match,SYSTEMS,FOUNTAIN18){
 'use strict';
 const P=Match.prototype;if(P.aiState198)return;
 const O={ai:P.ai,damage:P.damage,tick:P.tick,attack:P.attack},states=new WeakMap(),EPS=1e-8;
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),hp=p=>Math.max(0,Math.min(1,p.hp/Math.max(1,p.maxHp))),mana=p=>p.maxMp>0?Math.max(0,p.mp/p.maxMp):1;
 const point=p=>({x:p.x,z:p.z}),isBot=p=>p?.kind==='hero'&&p.bot&&!p.trainingDummy176;
 function state(m,p){let s=states.get(p);if(!s){let seed=0;for(const c of String(p.id))seed=(seed*31+c.charCodeAt(0))>>>0;s={mode:'fight',reason:'ready',since:m.t,decisionAt:m.t,pendingSince:null,lastDamage:-1e6,losses:[],delay:.45+(seed%251)/1000,lastPlan:-1e6,goal:null,life:p.deaths||0};states.set(p,s);}return s;}
 function strength(p){return (.75+(p.level||1)*.035)*(.35+.65*hp(p))*Math.max(.65,Math.min(1.6,((p.ad||60)+(p.ap||0)*.35)/100));}
 function assess(m,p,s){
  // lastHit is set by the authoritative shield and HP hit paths, including
  // damage that never reaches HP. It reveals time of contact, not enemy data.
  if(Number.isFinite(p.lastHit))s.lastDamage=Math.max(s.lastDamage,p.lastHit);
  const foes=m.players.filter(u=>u!==p&&u.alive&&u.team!==p.team&&u.team!=='N'&&D(p,u)<=Math.max(28,(u.range||8)+8)&&m.visible(p.team,u)&&!m.schwarzUntargetable149m?.(u));
  const allies=m.players.filter(u=>u!==p&&u.alive&&u.team===p.team&&D(p,u)<=22);
  foes.sort((a,b)=>D(p,a)-D(p,b));
  const close=foes.filter(u=>D(p,u)<=Math.max(12,(u.range||8)+4));
  const attackers=m.units.filter(u=>u.alive&&u.team!==p.team&&['minion','camp','crab'].includes(u.kind)&&u.target===p.id&&D(p,u)<=(u.range||5)+8&&m.visible(p.team,u));
  const friendly=allies.filter(u=>D(p,u)<=16);
  const own=strength(p)+friendly.reduce((n,u)=>n+strength(u)*.8,0),enemy=close.reduce((n,u)=>n+strength(u),0);
  const towers=m.units.filter(u=>u.alive&&u.kind==='tower'&&u.team!==p.team&&u.team!=='N'&&D(p,u)<(u.range||15)+3&&m.visible(p.team,u));
  const tower=towers.some(t=>t.target===p.id||!m.units.some(u=>u.alive&&u.team===p.team&&u.kind==='minion'&&D(u,t)<(t.range||15)-2));
  s.losses=s.losses.filter(q=>m.t-q.at<=2.5);
  const burst=s.losses.reduce((n,q)=>n+q.amount,0)/Math.max(1,p.maxHp),h=hp(p);
  const kill=close.length===1&&h>=.14&&!tower&&enemy<=own*1.15&&close.some(u=>D(p,u)<=p.range+2&&hp(u)<=.22&&u.hp<=Math.max(1,(p.ad||0)*1.8+(p.ap||0)*.35));
  const dangerous=!kill&&(tower&&h<.58||attackers.length>0&&h<.3||close.length>0&&(h<.16||h<.34&&enemy>own*.9||h<.55&&close.length>=2&&enemy>own*1.25||h<.5&&burst>.22)||m.t-s.lastDamage<1&&h<.2);
  return{hp:h,mana:mana(p),foes,allies,close,attackers,own,enemy,tower,kill,dangerous,burst,quiet:m.t-s.lastDamage,nearest:foes[0]||null,position:p};
 }
 function transition(m,p,s,mode,reason){if(s.mode===mode){s.reason=reason;return;}s.mode=mode;s.reason=reason;s.since=m.t;s.pendingSince=null;s.goal=null;s.lastPlan=-1e6;p.path=null;p.pathTime=0;p.goal=null;p.dest=null;p.target=null;p.attackUntil=0;p.input={x:0,z:0};p.aiThink=0;}
 function base(m,p){return SYSTEMS.fountain(m.map,p.team);}
 function atBase(m,p){return FOUNTAIN18.contains(m.map,p.team,p);}
 function safeRecall(a){return !a.tower&&!a.attackers.length&&a.quiet>=3&&!a.foes.some(u=>D(u,a.position)<=Math.max(22,(u.range||8)+8));}
 function decide(m,p,s,a){
  if(atBase(m,p)){
   if(s.mode!=='fight'||a.hp<.5||a.mana<.12){
    if(a.hp>=.78&&a.mana>=.3)transition(m,p,s,'fight','recovered');
    else transition(m,p,s,'return','fountain-recovery');
    return;
   }
  }
  if(s.mode==='return')transition(m,p,s,'recover','left-fountain');
  if(s.mode==='fight'){
   if(a.dangerous){if(s.pendingSince===null)s.pendingSince=m.t;const delay=a.hp<.1?Math.min(.3,s.delay*.45):s.delay;
    if(m.t-s.pendingSince+EPS>=delay)transition(m,p,s,'withdraw',a.tower?'tower-danger':a.close.length>1?'outnumbered':'low-health-under-pressure');
   }else{s.pendingSince=null;if(!a.foes.length&&a.quiet>=3&&(a.hp<.4||a.mana<.1))transition(m,p,s,'recover','safe-resupply');}
   return;
  }
  const committed=m.t-s.since>=1.2;
  if(s.mode==='withdraw'){
   if(committed&&!a.dangerous&&(a.kill||a.hp>=.4&&a.mana>=.12&&a.close.length&&a.own>a.enemy*1.15||a.hp>=.55&&a.mana>=.2&&!a.close.length))transition(m,p,s,'fight',a.kill?'counterattack-window':'support-or-health-recovered');
   else if(committed&&safeRecall(a))transition(m,p,s,'recover','disengaged');
  }else if(s.mode==='recover'){
   if(a.dangerous||a.tower||a.attackers.length||a.foes.some(u=>D(p,u)<Math.max(18,(u.range||8)+5))){if(p.recall)m.cancelRecall(p,'附近出现威胁');transition(m,p,s,'withdraw','recall-threat');}
   else if(!p.recall&&a.hp>=.55&&a.mana>=.25)transition(m,p,s,'fight','field-recovered');
  }
 }
 function escapeGoal(m,p,s,a){
  const home=base(m,p);let vx=0,vz=0;
  for(const u of a.foes){const d=Math.max(1,D(p,u)),weight=1/d;vx+=(p.x-u.x)/d*weight;vz+=(p.z-u.z)/d*weight;}
  const bd=Math.max(1,D(p,home));vx+=(home.x-p.x)/bd*.035;vz+=(home.z-p.z)/bd*.035;
  if(Math.hypot(vx,vz)<EPS){vx=home.x-p.x;vz=home.z-p.z;}
  const angle=Math.atan2(vz,vx),candidates=[];
  for(const len of [8,5,3])for(const offset of [0,.5,-.5,1,-1,1.5,-1.5,Math.PI]){
   const q={x:p.x+Math.cos(angle+offset)*len,z:p.z+Math.sin(angle+offset)*len};
   if(!m.nav.walkClear24(q.x,q.z)||!m.nav.walkLine24(p,q))continue;
   let score=0;for(const u of a.foes)score+=Math.min(32,D(q,u))-D(p,u);
   score+=(bd-D(q,home))*.18;
   for(const t of m.units)if(t.alive&&t.kind==='tower'&&t.team!==p.team&&t.team!=='N'&&m.visible(p.team,t)&&D(q,t)<(t.range||15)+2)score-=45;
   candidates.push({q,score});
  }
  candidates.sort((x,y)=>y.score-x.score);return candidates[0]?.q||point(home);
 }
 function clearAttack(p){p.target=null;p.attackUntil=0;p.dest=null;p.autoAttackChase200=null;p.explicitAttack194=null;p.input={x:0,z:0};}
 function execute(m,p,dt,s,a){
  // Keep the existing emergency recovery available while retreating, without
  // calling offensive hero AI and replacing the escape destination.
  if(s.mode==='withdraw'&&a.hp<.35&&a.close.length&&p.healCd<=0&&p.hero!=='silence2')m.restore1515?.(p);
  clearAttack(p);p.retreat=true;
  if(s.mode==='return'){p.aiState='泉水恢复';p.goal=null;p.anim='idle';return;}
  if(s.mode==='recover'&&safeRecall(a)&&!atBase(m,p)&&D(p,base(m,p))>18){
   p.aiState='安全回城';p.goal=null;
   if(!p.recall&&!(p.stun>0||p.root23>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.shop160?.stasis>m.t)){
    p.path=null;p.destStall=0;p.recall={t:5,x:p.x,z:p.z};p.anim='idle';m.emit({type:'recallStart',from:p.id,x:p.x,z:p.z});
   }return;
  }
  if(p.recall)m.cancelRecall(p,'撤离危险区域');
  if(m.t-s.lastPlan>=.35||!s.goal||D(p,s.goal)<1){s.goal=s.mode==='withdraw'?escapeGoal(m,p,s,a):point(base(m,p));s.lastPlan=m.t;}
  p.aiState=s.mode==='withdraw'?'战术后撤':'返回补给';p.goal=s.goal;m.navigate(p,s.goal,dt);
 }
 P.aiState198=function(p){const s=states.get(p);return s?{mode:s.mode,reason:s.reason,since:s.since,decisionAt:s.decisionAt,pendingSince:s.pendingSince,lastDamage:s.lastDamage}:null;};
 P.ai=function(p,dt){
  if(!isBot(p)||!p.alive||this.result||this.trainingState176?.controls.ai===false&&(this.c.training176===true||this.c.devSandbox===true))return O.ai.call(this,p,dt);
  let s=state(this,p);if(s.life!==(p.deaths||0)){states.delete(p);s=state(this,p);p.retreat=false;}
  const a=assess(this,p,s);decide(this,p,s,a);s.decisionAt=this.t;p.retreat=s.mode!=='fight';
  if(s.mode==='fight')return O.ai.call(this,p,dt);
  this.aiMaintenance198(p);return execute(this,p,dt,s,a);
 };
 // Suppress new attacks while disengaging. A committed attack retains its windup.
 P.attack=function(p,...args){if(isBot(p)&&states.has(p)&&states.get(p).mode!=='fight')return false;return O.attack.call(this,p,...args);};
 const damageDepth=new WeakMap();
 P.damage=function(from,u,...args){const track=isBot(u)&&u.alive&&from&&from.team!==u.team,depth=track?(damageDepth.get(u)||0):0,outer=depth===0,before=u?.hp;if(track)damageDepth.set(u,depth+1);let out;
  try{out=O.damage.call(this,from,u,...args);}finally{if(track){if(depth)damageDepth.set(u,depth);else damageDepth.delete(u);}}
  if(track&&outer&&before>u.hp+EPS){const s=state(this,u);s.lastDamage=this.t;s.losses.push({at:this.t,amount:before-u.hp});}
  return out;
 };
 P.tick=function(...args){
  // Original tick skips AI while recalling; visible threats must still cancel it.
  for(const p of this.players){const s=states.get(p);if(!isBot(p)||!p.alive||!p.recall||!s)continue;const a=assess(this,p,s);if(!safeRecall(a)){this.cancelRecall(p,'回城位置不安全');transition(this,p,s,'withdraw','recall-threat');}}
  const out=O.tick.apply(this,args);for(const p of this.players)if(isBot(p)&&!p.alive){states.delete(p);p.retreat=false;}return out;
 };
 module.exports.AIRetreat198=Object.freeze({version:'1.9.8-contextual-retreat-1',reaction:[.45,.7],emergencyReaction:[.2,.3],minimumWithdraw:1.2,recallQuiet:3,recallDuration:5,usesVisibleEnemies:true,changesMovementSpeed:false});
})(Match,SYSTEMS,FOUNTAIN18);
