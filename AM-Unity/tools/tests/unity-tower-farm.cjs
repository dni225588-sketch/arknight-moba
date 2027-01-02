'use strict';
// Run from AM-Unity with node tools/tests/unity-tower-farm.cjs. No saves, editor or server port.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const crypto=require('node:crypto'),zlib=require('node:zlib');
const {game,battle,normal,config,resource,reseed}=require('./windows-match-fixture.cjs');
const lan=require('../../game/lan-core.cjs'),lanCfg=require('../../game/lan-config.json');
const digest=f=>crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../..',f))).digest('hex');
const inputs=['game/lan-core.cjs','game/lan-config.json','unity/Assets/Resources/Match/Core.bytes','unity/Assets/Resources/Match/Config.bytes',
 'unity/Assets/Resources/LocalMatch.js.txt',...['Battle/HUD/BattlefieldHud','Battle/HUD/GoldPayouts','Networking/Protocol/LanProtocol'].map(f=>'unity/Assets/Scripts/'+f+'.cs')];
const report={runtimeSHA256:digest(inputs[2]),hashes:Object.fromEntries(inputs.map(f=>[f,digest(f)])),runs:[]};
assert.deepEqual(config.structures154,lanCfg.structures154);
assert.equal(config.structureDescription154,lanCfg.structureDescription154);
const expected={melee:3,ranged:2,siege:6,costSpsbr:4,costSpsbrR:3,costUrchin:5,costBig:7,costLamb:5,costVagrant:4,costStar:6,costStone:12,costCleaner:15,costHarvester:14};
const other=t=>t==='A'?'E':'A';
const makeSeat=(id,team,hero)=>({id,team,hero,name:id,bot:false,connected:true,summons:['flash','heal']});
const middle=(m,side)=>m.units.find(u=>u.kind==='tower'&&!u.inner&&u.team===side&&u.lane==='mid');
function setup(mode,side='A',hero='chen',map='sanctuary-forest-185'){
 const against=other(side);
 const seats=[makeSeat('local',side,hero),makeSeat('friend',side,'magallan'),makeSeat('guest',against,'wisdel'),makeSeat('foe2',against,'magallan')];
 const opts={...normal,hero,team:side,map,seats};
 reseed(334);
 if(mode==='lan')return new lan.Match({...lanCfg,...structuredClone(lanCfg.maps17[map])},seats,{fillAI:false});
 if(mode==='solo')game.ashBeginSolo87(opts);
 else if(mode==='native')game.ashBegin(opts);
 else if(mode==='standard')game.ashBeginSolo87({...opts,seats:undefined,grandSanctuary:true});
 return battle();
}
function near(q,t,dx=4,dz=0){q.x=t.x+dx;q.z=t.z+dz;return q;}
function aim(m,q,at){near(q,at);m.tickNo++;}
function advanceImpacts(m,until){
 // Isolate in-flight actions from navigation/AI. Preserve travel time, attack
 // cooldown and hit order, including effects scheduled by other callbacks.
 let budget=150;
 while(true){
  let j=-1;
  for(let i=0;i<m.pending13.length;i++){
   const q=m.pending13[i];if(q.at<=until&&(j<0||m.pending13[j].at>q.at))j=i;
  }
  if(j<0)break;
  assert(--budget>0,'unexpected loop');
  const step=m.pending13.splice(j,1)[0];m.t=Math.max(m.t,step.at);step.run();
 }
 m.t=until;
}
function shoot(m,t,v){
 const now=m.t,seq=m.eventSeq;t.cd=0;
 assert.equal(m.attack(t,v),true,t.id+' -> '+v.id);
 assert(t.cd>0);assert.notEqual(m.attack(t,v),true,'cooldown');
 advanceImpacts(m,now+t.atkCd);
 const e=m.events.find(e=>e.id>seq&&e.type==='structureHit154'&&e.from===t.id&&e.to===v.id);
 assert(e,'impact absent: '+v.role+'/'+v.id);return e;
}
function spawn(m,side,all=false){
 const start=m.units.length;
 m.spawnWave();
 if(all){
  for(const n of [50,100,200,500])m.deployCost147(side,n);
  m.departHarvester171(side,{lane:'mid',count:1,grantId:'tower-check',buyer:'guest',queuedAt:m.t});
 }
 const units=m.units.slice(start).filter(u=>u.team===side&&u.kind==='minion'&&u.lane==='mid');
 return Object.fromEntries(units.map(u=>[u.role,u]));
}
function kill(m,t,u){
 let shots=0;
 while(u.alive){assert(++shots<35);const e=shoot(m,t,u);assert.equal(e.stack,0);}
 return shots;
}
for(const mode of ['lan','native','solo','standard'])for(const side of ['A','E']){
 const foe=other(side),m=setup(mode,side),t=middle(m,side),p=m.players.find(v=>v.id==='local');
 assert.equal(m.teamSize149h,5);assert.equal(t.ad,220);assert.equal(t.atkCd,1.2);assert.equal(t.range,21);
 assert.equal(!!m.c.pcOffline256,mode==='solo'||mode==='standard');
 const run={mode,side,tiers:0,shots:0,counts:{},payouts:{}};report.runs.push(run);
 const keep=m.units.slice();
 for(let tier=0;tier<=20;tier++){
  m.units=keep.slice();m.tickNo++;m.t=tier*90+7;
  const units=spawn(m,foe,true),counts={};
  for(const [role,n] of Object.entries(expected)){
   const u=units[role]; assert(u,role);aim(m,u,t);
   counts[role]=kill(m,t,u);run.shots+=counts[role];
   assert.equal(counts[role],n,mode+'/'+side+'/'+role+'/'+tier);
  }
  run.counts=counts;run.tiers++;
 }
 // Check ordinary full rewards and exactly one 25% pool after a tower kill.
 m.units=keep.slice();m.t=610;m.tickNo++;near(p,t,2);const buddy=m.players.find(u=>u.team===side && u!==p);
 const prey=spawn(m,foe,true);
 const cs=p.cs; p.items=['arena_1083'];m.stats(p);
 const cull=p.shop160?.cull??0;
 for(const [role,u] of Object.entries(prey)){
  aim(m,u,t);const g=p.gold,seq=m.eventSeq;
  kill(m,t,u);
  assert.equal(p.cs,cs);assert.equal(p.shop160?.cull??0,cull);
  const n=Math.min(30,Math.round(u.gold*.25));assert.equal(p.gold-g,n,role+' pool');
  const events=m.events.filter(e=>e.id>seq&&e.to===p.id);
  assert.equal(events.filter(e=>e.type==='lastHit').length,0);
  assert.equal(events.filter(e=>e.type==='laneShare256'&&e.n===n).length,1);
  run.payouts[role]=n;
 }
 p.items=[];m.stats(p);
 const next=spawn(m,foe,true);
 for(const u of Object.values(next)){
  aim(m,u,t);const gold=p.gold,was=p.cs;
  m.damage(p,u,1e6,false,true);assert(!u.alive);
  assert.equal(p.cs,was+1,u.role);assert.equal(p.gold-gold,u.gold,u.role+' actual CS');
 }
 // Equal split with a deterministic nearest-seat remainder. No observer income.
 near(buddy,t,8);const mixed=spawn(m,foe,true),r=mixed.ranged;aim(m,r,t);
 const money=[p.gold,buddy.gold],start=m.eventSeq;kill(m,t,r);
 assert.deepEqual([p.gold-money[0],buddy.gold-money[1]],[3,2]);
 assert(!m.snapshot(foe).events.some(e=>e.id>start&&e.type==='laneShare256'));
 const shared=m.snapshot(side).events.filter(e=>e.id>start&&e.type==='laneShare256');
 assert.equal(shared.length,2);assert.equal(shared.reduce((s,q)=>s+q.n,0),5);
 if(mode!=='lan'){
  const frame=JSON.parse(game.ashLocalSnapshot(m.snapshot(side),side));
  assert.equal(frame.events.filter(e=>e.type==='laneShare256'&&e.id>start).length,2);
 }
 // One ally outside the radius, another down, then no one in range.
 near(buddy,t,20.001);const before=buddy.gold,p0=p.gold;aim(m,mixed.melee,t);
 const ally=m.units.find(u=>u.kind==='minion'&&u.team===side);
 m.damage(ally,mixed.melee,1e6,false,true);assert.equal(buddy.gold,before);assert.equal(p.gold-p0,6);
 buddy.alive=false;near(buddy,t,2);near(p,t,22);
 aim(m,mixed.siege,t);m.damage(m.units.find(u=>u.kind==='base'&&u.team===side),mixed.siege,1e6,false,true);
 assert.equal(buddy.gold,before);assert.equal(p.gold-p0,6);
}

// Timed projectiles preserve the launch minute, not the impact minute. Heat
// is earned on landed shots, carries across players and expires after 5s.
for(const mode of ['solo','lan','native']) {
 const m=setup(mode,'A','chen','ash-tide-11'),t=middle(m,'A');
 const [a,b]=m.players.filter(p=>p.team==='E');
 m.t=59.98;const u=near(a,t);m.tickNo++;u.maxHp=u.hp=30000;u.armor=0;
 const values=[];
 const shot=q=>{const e=shoot(m,t,q);values.push([e.stack,e.rawDamage]);return e;};
 assert.equal(shot(u).rawDamage,220);
 const second=b;assert(second&&second.id!==u.id);
 near(second,t);m.tickNo++;second.maxHp=second.hp=30000;second.armor=0;
 assert.equal(shot(second).rawDamage,337.5);
 const min=spawn(m,'E').melee;near(min,t);
 assert.equal(shot(min).stack,0);assert.equal(t.focusHits,1);
 for(const [stack,mul] of [[2,2],[3,2.5],[4,3],[4,3]]) {
  const e=shot(u); assert.equal(e.stack,stack);assert.equal(e.multiplier,mul);
 }
 m.t=t.focusAt41+5;assert.equal(shot(u).stack,0);
 m.t=1200;assert.equal(shot(u).rawDamage,320);m.t=3600;assert.equal(shot(u).rawDamage,320);
 u.armor=100;u.shield=0;m.t+=6;const prior=u.hp;shot(u);assert.equal(prior-u.hp,Math.round(320/1.7));
 m.t+=6;u.shield=5000;shot(u);assert.equal(shot(u).stack,1);u.shield=0;
 m.t+=6;t.cd=0;assert(m.attack(t,u));u.deaths+=1;advanceImpacts(m,m.t+1.2);assert.equal(t.focusHits,0);
 const base=m.units.find(q=>q.kind==='base'&&q.team==='A');
 near(u,base);m.tickNo++;assert.equal(shoot(m,base,u).rawDamage,210);assert.equal(shoot(m,base,u).stack,0);
 assert.equal(base.ad,210);report.heat=values;
}
for(const mode of ['solo','lan','native'])for(const team of ['A','E']){
 const m=setup(mode,team),p=m.players.find(p=>p.id==='local'),friend=m.players.find(p=>p.id==='friend');
 const t=middle(m,team),target=spawn(m,other(team)),u=target.melee;
 m.t=35;near(p,t,1);near(friend,t,2);aim(m,u,t);
 const gold=p.gold;
 assert.equal(shoot(m,t,u).rawDamage,130);assert.equal(u.hp,158);
 assert.equal(shoot(m,t,u).rawDamage,130);assert.equal(u.hp,28);
 function frame(){
  const s=m.snapshot(team);
  const v=mode==='lan'?s:JSON.parse(game.ashLocalSnapshot(s,team));
  const row=v.units.find(q=>q.id===u.id),me=v.units.find(q=>q.id===p.id),mate=v.units.find(q=>q.id===friend.id);
  assert(me.farmSeat>0&&mate.farmSeat>0&&mate.farmSeat!==me.farmSeat);
  return [!!(row.farmReady&me.farmSeat),!!(row.farmReady&mate.farmSeat)];
 }
 assert.deepEqual(frame(),[true,true]);
 if(mode==='native'){
  const localBit=1<<m.players.indexOf(p),allyBit=1<<m.players.indexOf(friend);
  for(const phase of ['online','drop','return']){
   if(phase==='drop')game.ashDisconnect('local');
   if(phase==='return')game.ashReconnect('local');
   for(const text of [game.ashUnityTeamView(team),game.ashUnitySeatView({team,player:'local'})]){
    const rows=JSON.parse(text).units, mask=rows.find(q=>q.id===u.id).farmReady;
    assert.equal(rows.find(q=>q.id==='local').farmSeat,phase==='drop'?0:localBit);
    assert.equal(mask,phase==='drop'?allyBit:(localBit|allyBit));
   }
  }
 }
 const hp=u.hp;
 for(const [health,shield,me,mate] of [[81,0,false,false],[80,0,true,false],[54,0,true,true],[54,27,false,false]]){
  u.hp=health;u.shield=shield;m.tickNo++;
  assert.deepEqual(frame(),[me,mate],mode+' '+team+' '+health);
 }
 u.shield=0;u.hp=hp;m.tickNo++;
 const enemy=m.snapshot(other(team));
 assert(!enemy.units.find(q=>q.id===u.id)?.farmReady);
 assert(!enemy.units.find(q=>q.id===p.id)?.farmSeat);
 assert(!m.snapshot().units.some(q=>q.farmReady||q.farmSeat));
 p.cd=0;assert(m.attack(p,u));advanceImpacts(m,m.t+1);
 assert.equal(u.alive,false);assert.equal(p.cs,1);assert.equal(p.gold-gold,24);

 // When the other lane is outside sight, projection may not create a row.
 const far=target.siege;const home=m.units.find(q=>q.kind==='base'&&q.team!==team);
 near(far,home,0);m.tickNo++;
 assert(!m.snapshot(team).units.some(q=>q.id===far.id),'fog leak');
}
// Run the ranged pattern fresh. Chen's next attack after a kill can gain extra damage.
for(const mode of ['solo','lan','native']) {
 const m=setup(mode),t=middle(m,'A'),p=m.players.find(q=>q.id==='local');
 m.t=35;const v=spawn(m,'E').ranged,gold=p.gold;
 near(p,t,1);aim(m,v,t);assert(m.attack(p,v));advanceImpacts(m,m.t+1.3);
 assert.equal(v.hp,208);shoot(m,t,v);assert.equal(v.hp,6);
 p.cd=0;assert(m.attack(p,v));advanceImpacts(m,m.t+1.3);assert.equal(v.alive,false);
 assert.equal(p.cs,1);assert.equal(p.gold-gold,20);
}
// Verify the legacy 1v1 curve, rewards, and both trial paths.
for(const type of ['duel','duke','theresis']){
 const opt={...normal,hero:'chen',trial:type!=='duel',dukeTrial:type==='duke'};
 if(opt.trial)game.ashBeginContract35({...opt,trialCode35:type==='duke'?'CC35-D-000000000000':'CC35-T-000000000000'});
 else game.ashBeginSolo87(opt);
 const m=battle();assert.equal(m.teamSize149h,1);assert(!m.farm5v5);
 assert.equal(m.c.structures154.tower.maxStacks,6);
 assert.equal(m.c.structures154.tower.resetAfter,3);
 assert.equal(m.c.structures154.tower.heroStep,.4);
 assert(!m.snapshot('A').units.some(q=>q.farmReady||q.farmSeat));
}
// Test two resist layouts so a magic hit cannot accidentally use armor.
// Exclude critical strikes and delayed on-hits from thresholds. Passives may
// make the first real strike stronger than its conservative indicator.
report.basics=[];
for(const id of Object.keys(lanCfg.heroes).filter(x=>x!=='amiya')){
 for(const [armor,mr,ap] of [[10,10,0],[10,120,100]]){
  const seat={...makeSeat('local','A',id),dukeTrialUnlocked:true,theresisTrialUnlocked:true};
  const m=new lan.Match({...lanCfg,theresisUnlocked:true,dukeTrialUnlocked:true},[seat],{fillAI:false});
  const p=m.players[0],point={x:0,z:0};m.t=65;
  const u=spawn(m,'E').melee;near(p,point,1);aim(m,u,point);
  u.mr=mr;u.armor=armor;p.ap=ap;p.critChance=0;
  let lo=0,hi=u.maxHp;
  while(hi-lo>1){
   const mid=(lo+hi)>>1;u.hp=mid;m.tickNo++;
   const row=m.snapshot('A').units.find(x=>x.id===u.id);
   assert(row,id+' hidden in open lane');
   if(row.farmReady&1)lo=mid;else hi=mid;
  }
  if(id==='kaltsit'){assert.equal(lo,0,'healing basic');continue;}
  assert(lo>0,id+' missing indicator');u.hp=u.maxHp;m.tickNo++;
  m.attack(p,u);
  if(id==='wisdel'){
   // This shot travels via the projectile update instead of a timer.
   u.speed=0;u.stun=1;
   for(let i=0;i<16;i++)m.tick(.05);
  }else advanceImpacts(m,m.t+2);
  const hit=m.events.find(e=>e.type==='hit'&&e.from===p.id&&e.to===u.id);
  assert(hit&&hit.n>=lo,id+' indicator '+lo+' over first strike '+hit?.n);
  report.basics.push([id,armor,mr,ap,lo,hit.n]);
 }
}
// Test the threshold on either side of the actual damage boundary. During
// a hunt, the unit cannot basic attack, so it must not be offered a last hit.
for(const [far,lv,mult] of [[false,0,.8],[false,5,.8],[true,1,1.10],[true,3,1.18],[true,5,1.25]]){
 const m=new lan.Match({...lanCfg},[makeSeat('local','A','typhon')],{fillAI:false});
 const p=m.players[0],u=spawn(m,'E').melee;m.t=65;
 near(p,u,1);p.skillLv[0]=lv;p.typhonFar=far;m.stats(p);p.critChance=0;u.armor=10;u.shield=0;
 const expected=Math.round(p.ad*mult*100/110);
 const ready=hp=>{u.hp=hp;m.tickNo++;return !!(m.snapshot('A').units.find(v=>v.id===u.id).farmReady&1);};
 assert(ready(expected)&&!ready(expected+1),'Typhon basic threshold, far='+far+' Q='+lv);
 p.buffs.typhon2={charges:4,t:7};
 assert(!ready(1),'hunting Typhon has no basic attack');
 delete p.buffs.typhon2;assert(ready(expected),'hunting ended');
 u.hp=u.maxHp;m.tickNo++;m.attack(p,u);advanceImpacts(m,m.t+2);
 const hit=m.events.find(e=>e.type==='hit'&&e.from===p.id&&e.to===u.id);
 // The first arrow pierces 7% armor. The indicator deliberately ignores temporary debuffs.
 assert.equal(hit?.n,Math.round(p.ad*mult*100/(100+10*.93)),'Typhon first arrow, far='+far+' Q='+lv);
 assert(hit.n>=expected,'white bar cannot overstate damage');
}
// Other members of a hunter team use Skadi's shared multiplier too.
{
 const seats=[makeSeat('local','A','ulpian'),makeSeat('skadi','A','skadi'),makeSeat('other','E','chen')];
 const m=new lan.Match({...lanCfg},seats,{fillAI:false});m.t=65;
 const u=spawn(m,'E').melee;const p=m.players[0];near(p,u,1);u.hp=1;m.tickNo++;
 assert(m.snapshot('A').units.find(r=>r.id===u.id)?.farmReady&1);
}
report.checks={tiers:report.runs.reduce((a,r)=>a+r.tiers,0),isolatedShots:report.runs.reduce((a,r)=>a+r.shots,0),towerHitsPerWave:3*2+2+6,duelAndTrials:3};
report.passed=true;
console.log(JSON.stringify(report,null,2));
