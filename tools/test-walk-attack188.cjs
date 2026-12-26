'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),Module=require('node:module'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'..'),{Match}=require('../game/lan-core.cjs'),cfgRaw=fs.readFileSync(path.join(ROOT,'game/lan-config.json'),'utf8');
const results=[],cadence=[],test=(name,fn)=>{fn();results.push(name);};
function make(hero='chen',bot=false,Core=Match){const c=JSON.parse(cfgRaw);c.training176=true;c.devSandbox=true;c.theresisUnlocked=true;const m=new Core(c,[{id:'p',hero,team:'A'},{id:'q',hero:'chen',team:'E'}],{fillAI:false});m.t=20;m.wave=1e9;const p=m.players[0];p.x=p.z=0;p.level=6;p.skillLv=[0,0,0];p.skillCd=[0,0,0];p.input={x:0,z:0};m.stats(p);assert(m.intent(p.id,{type:'training176',action:'dummyAdd',x:0,z:3,maxHp:1000000,mode:'locked'}));const d=m.units.find(u=>u.trainingDummy176);d.x=0;d.z=Math.min(3,p.range*.8);d.home={x:d.x,z:d.z};m.units=[p,d];m.players=[p];p.bot=bot;m.ai=()=>{};return {m,p,d};}
const attacks=m=>m.events.filter(e=>e.type==='attack'&&e.from==='p'),hits=m=>m.events.filter(e=>e.type==='hit'&&e.from==='p');
function step(m,n,dt=.005){for(let i=0;i<n;i++)m.tick(dt);}
test('前摇提交后移动不取消：弹道、命中和强化消耗都在发射时正常结算',()=>{const {m,p,d}=make('exusiai');p.skillLv=[1,0,0];p.buffs.exusiai0={t:10,charges:6,maxCharges:6,ammo:6};m.beginAmmo149m(p,0,p.buffs.exusiai0,6);assert(m.attack(p,d));const until=p.attack188.launchAt;assert.equal(attacks(m).length,0);assert.equal(hits(m).length,0);assert.equal(p.buffs.exusiai0.charges,6);assert(m.intent(p.id,{type:'move',x:1,z:0}));assert.equal(p.attack188.phase,'windup');assert(!p.dest);step(m,Math.ceil((until-m.t+.3)/.005));assert.equal(attacks(m).length,1);assert(hits(m).length>=1);assert.equal(p.buffs.exusiai0.charges,5);});
test('前摇期间不能重复起手，原攻击完成且只命中一次',()=>{const {m,p,d}=make('exusiai');assert(m.attack(p,d));const old=p.attack188;step(m,10);assert(m.intent(p.id,{type:'move',x:1,z:0}));assert.equal(old.phase,'windup');assert.equal(m.attack(p,d),false);while(p.attack188.phase==='windup')m.tick(.005);step(m,100);assert.equal(attacks(m).length,1);assert.equal(hits(m).length,1);assert.equal(attacks(m)[0].attack188Id,old.id);});
test('已经发射：移动截后摇但保留在途命中、间隔和一次附效',()=>{const {m,p,d}=make('mon3tr');p.skillLv=[1,1,1];d.z=9;assert(m.attack(p,d));while(p.attack188.phase==='windup')m.tick(.005);assert.equal(attacks(m).length,1);assert.equal(hits(m).length,0);const cd=p.cd;assert(m.intent(p.id,{type:'move',x:1,z:0}));assert.equal(p.cd,cd);assert.equal(p.attackMoveUntil153,0);step(m,60);assert.equal(attacks(m).length,1);assert.equal(hits(m).length,1);assert(d.slow>0);});
test('非零移动意图取消，闲置0,0消息不取消',()=>{const {m,p,d}=make();assert(m.attack(p,d));assert(m.intent(p.id,{type:'move',x:0,z:0}));assert.equal(p.attack188.phase,'windup');step(m,80);assert.equal(attacks(m).length,1);assert.equal(hits(m).length,1);});
test('前摇眩晕取消保留原timer；正常眩晕/变身施法锁不能绕过',()=>{const {m,p,d}=make();assert(m.attack(p,d));const cd=p.cd;m.control23(p,'stun',1);assert.equal(p.cd,cd);step(m,80);assert.equal(attacks(m).length,0);assert.equal(hits(m).length,0);assert.equal(p.attack188.phase,'cancelled');const f=make('mon3tr');f.p.skillLv=[1,1,1];assert(f.m.skill(f.p,2,f.p));assert.equal(f.m.attack(f.p,f.d),false);assert.equal(f.m.intent(f.p.id,{type:'moveTo',x:4,z:0}),false);});
test('有效技能取消待发普攻，不取消技能本身',()=>{const {m,p,d}=make('mon3tr');p.skillLv=[1,1,1];assert(m.attack(p,d));assert(m.skill(p,1,{x:2,z:0}));assert(p.mon3tr170.body);assert.equal(p.attack188.phase,'cancelled');step(m,100);assert.equal(attacks(m).length,0);assert.equal(hits(m).length,0);});
test('成功技能在旧skill实现中写入的新普攻CD不会被取消退款清掉',()=>{
 // Exercise the real skill and cancellation chain with an independent skill
 // implementation assigning CD before the188 wrapper regains control.
 const file=path.join(ROOT,'game/lan-core.cjs'),source=fs.readFileSync(file,'utf8'),anchor='/* WALK_ATTACK188_CORE_BEGIN */';
 assert.equal(source.split(anchor).length,2);
 const fixture="\n(function(){const previous=Match.prototype.skill;Match.prototype.skill=function(p,...a){const out=previous.call(this,p,...a);if(out)p.cd=2.75;return out;};})();\n";
 const memory=new Module(file,module);memory.filename=file;memory.paths=Module._nodeModulePaths(path.dirname(file));memory._compile(source.replace(anchor,fixture+anchor),file);
 const {m,p,d}=make('mon3tr',false,memory.exports.Match);p.skillLv=[1,1,1];assert(m.attack(p,d));assert(m.skill(p,1,{x:2,z:0}));assert(p.mon3tr170.body);assert.equal(p.attack188.reason,'skill');assert.equal(p.cd,2.75);step(m,100);assert.equal(attacks(m).length,0);assert.equal(hits(m).length,0);assert.equal(fs.readFileSync(file,'utf8'),source);
});
test('移动不清除另行设置的CD，目标失效取消也维持原timer边界',()=>{const a=make();assert(a.m.attack(a.p,a.d));a.p.cd=2.75;a.m.intent(a.p.id,{type:'move',x:1,z:0});assert.equal(a.p.cd,2.75);assert(!a.p.attack188.cooldownReleased188);const {m,p,d}=make();assert(m.attack(p,d));d.alive=false;step(m,60);assert.equal(p.attack188.phase,'cancelled');assert(p.cd>0);assert(!p.attack188.cooldownReleased188);assert.equal(attacks(m).length,0);});
test('强化普攻的弹药/治疗延至发射且只消费一次，移动不抹已发奖励',()=>{const {m,p,d}=make('exusiai');p.skillLv=[1,0,0];p.hp=p.maxHp*.5;p.buffs.exusiai0={t:10,charges:6,maxCharges:6};m.beginAmmo149m(p,0,p.buffs.exusiai0,6);assert(m.attack(p,d));assert.equal(p.buffs.exusiai0.charges,6);assert.equal(m.events.filter(e=>e.type==='exusiaiAmmoHeal51').length,0);while(p.attack188.phase==='windup')m.tick(.005);assert.equal(p.buffs.exusiai0.charges,5);assert.equal(m.events.filter(e=>e.type==='exusiaiAmmoHeal51').length,1);assert(m.intent(p.id,{type:'move',x:1,z:0}));step(m,70);assert.equal(p.buffs.exusiai0.charges,5);assert.equal(m.events.filter(e=>e.type==='exusiaiAmmoHeal51').length,1);assert.equal(attacks(m).length,1);});
test('双击强化前摇提交后正常命中，眩晕前置拒绝不保留伪动作',()=>{const {m,p,d}=make('mlynar');p.buffs.double23={t:5};assert(m.attack(p,d));assert(p.buffs.double23);assert(m.intent(p.id,{type:'moveTo',x:4,z:0}));step(m,100);assert(hits(m).length>=1);const f=make();f.p.stun=1;assert.equal(f.m.attack(f.p,f.d),false);assert.equal(f.p.attack188,undefined);});
test('训练锁血目标的Dionysus附效仍只结算一次',()=>{const {m,p,d}=make('dionysus');assert(m.attack(p,d));while(p.attack188.phase==='windup')m.tick(.005);m.intent(p.id,{type:'move',x:1,z:0});step(m,70);assert.equal(hits(m).length,1);assert.equal(m.state23(p).neuro[d.id].n,10);});
function doctorBasic201(){
 // The doctor's targeted basic heals an ally through its authoritative .24s
 // contact protocol. It must not be coerced into the damaging attack188 path.
 const c=JSON.parse(cfgRaw);c.solids=[];c.map.walls23=[];c.openingFountain171={enabled:false};
 const m=new Match(c,[{id:'p',hero:'kaltsit',team:'A'},{id:'healing-ally',hero:'chen',team:'A'},{id:'healing-enemy',hero:'chen',team:'E'}],{fillAI:false});
 m.t=20;m.wave=1e9;m.ai=()=>{};m.visible=()=>true;m.units=m.units.filter(u=>u.kind==='hero');
 const p=m.players.find(u=>u.id==='p'),ally=m.players.find(u=>u.id==='healing-ally'),enemy=m.players.find(u=>u.id==='healing-enemy');
 Object.assign(p,{x:0,z:0,level:6,skillLv:[0,0,0],input:{x:0,z:0},cd:0});m.stats(p);p.hp=p.maxHp;
 Object.assign(ally,{x:0,z:3});ally.hp=ally.maxHp*.5;Object.assign(enemy,{x:0,z:-3});const hp=ally.hp,enemyHp=enemy.hp;
 assert.equal(m.attack(p,enemy),false,'doctor must reject damaging enemy basic');assert.equal(m.attack(p,ally),true,'doctor starts targeted healing');
 const start=m.events.find(e=>e.type==='kaltsit201'&&e.action==='healStart'&&e.from===p.id&&e.to===ally.id);assert(start);assert.equal(start.windup,.24);
 for(let i=0;i<60;i++){m.intent(p.id,{type:'move',x:0,z:0});m.tick(.005);}
 const healed=m.events.filter(e=>e.type==='kaltsit201'&&e.action==='healHit'&&e.from===p.id&&e.to===ally.id);assert.equal(healed.length,1);assert(ally.hp>hp);assert.equal(enemy.hp,enemyHp);assert.equal(attacks(m).length,0);assert.equal(hits(m).length,0);
}
test('全部可用干员的伤害普攻或医师治疗普攻完成各自前摇，无跨角色脚本异常',()=>{const heroes=Object.values(JSON.parse(cfgRaw).heroes).filter(h=>h.key&&h.implemented!==false&&!h.disabled&&!h.previewOnly).map(h=>h.key);assert(heroes.length>=20);for(const hero of heroes){if(hero==='kaltsit'){doctorBasic201();continue;}const {m,p,d}=make(hero);const started=m.attack(p,d);assert.equal(started,true,'start '+hero);step(m,160);assert(attacks(m).length>=1,'launch '+hero);assert(hits(m).length>=1,'hit '+hero);}});
for(const [hero,bot]of [['chen',false],['schwarz',false],['chen',true],['schwarz',true]])test(`${hero}/${bot?'AI':'player'} 连续六次真实发射与原atkCd对齐，无额外前摇、无双重命中`,()=>{
 const {m,p,d}=make(hero,bot);p.target=d.id;p.attackUntil=m.t+100;const interval=p.atkCd;let count=0;
 for(let i=0;i<15000&&count<6;i++){m.tick(.005);count=attacks(m).length;}
 assert.equal(count,6);p.attackUntil=0;p.target=null;step(m,140);
 const shot=attacks(m),hit=hits(m);assert.equal(hit.length,6);
 const deltas=shot.slice(1).map((e,i)=>e.time-shot[i].time);
 assert(deltas.every(v=>Math.abs(v-interval)<.011),JSON.stringify({hero,bot,interval,deltas}));
 // Delayed legacy damage is flight/contact, not a second windup: for every
 // launch its first hit follows the event's native flight or is immediate.
 for(let i=0;i<6;i++){assert(hit[i].time>=shot[i].time-1e-8);const flight=Number(shot[i].flight40)||0;assert(hit[i].time-shot[i].time<=Math.max(.02,flight+.011),JSON.stringify({hero,flight,delay:hit[i].time-shot[i].time}));}
 cadence.push({hero,bot,interval,shots:shot.map(e=>e.time),deltas,hits:hit.map(e=>e.time),nativeFlights:shot.map(e=>e.flight40||0)});
});
test('后摇取消持续重复不会提高六次射击DPS',()=>{const {m,p,d}=make('schwarz');const times=[];for(let i=0;i<6;i++){while(p.cd>1e-8)m.tick(.005);p.input={x:0,z:0};p.dest=null;p.walkAttackTick153=-1;assert(m.attack(p,d));while(p.attack188.phase==='windup')m.tick(.005);times.push(attacks(m).at(-1).time);const before=p.cd;assert(m.intent(p.id,{type:'move',x:1,z:0}));assert.equal(p.cd,before);p.input={x:0,z:0};}const expected=p.atkCd;assert(times.slice(1).every((t,i)=>Math.abs(t-times[i]-expected)<.011));});
test('高攻速能天使R保留原0.9秒特殊间隔下限，不加一份前摇',()=>{const {m,p,d}=make('exusiai');m.c.items.push({id:'test-as-188',cost:1,stats:{as:3}});p.items=['test-as-188'];p.skillLv=[0,0,1];p.buffs.exusiai2={t:20,charges:30,maxCharges:30};m.stats(p);assert(p.atkCd<.9);p.target=d.id;p.attackUntil=m.t+100;for(let i=0;i<3000&&attacks(m).length<6;i++)m.tick(.005);p.attackUntil=0;p.target=null;step(m,100);const shot=attacks(m);assert.equal(shot.length,6);assert.equal(hits(m).length,6);const deltas=shot.slice(1).map((e,i)=>e.time-shot[i].time);assert(deltas.every(t=>Math.abs(t-.9)<.011),JSON.stringify(deltas));cadence.push({hero:'exusiai R',baseAtkCd:p.atkCd,legacyMinimum:.9,shots:shot.map(e=>e.time),deltas});});
function cancellationCadence(hero,highAS=false){
 const {m,p,d}=make(hero);
 if(highAS){m.c.items.push({id:'test-cancel-as188',cost:1,stats:{as:3}});p.items=['test-cancel-as188'];p.skillLv=[0,0,1];p.buffs.exusiai2={t:20,charges:30,maxCharges:30};m.stats(p);assert(p.atkCd<.9);}
 const minimum=highAS?.9:p.atkCd,times=[];let protectedMoves=0;
 // Exusiai's independent periodic passive can also hit during this longer
 // stress scenario. Its slot3 events are not an extra R basic projectile.
 const basicHits=()=>hits(m).filter(e=>!highAS||e.slot===2);
 const stationary=()=>{p.input={x:0,z:0};p.dest=null;p.goal=null;p.walkAttackTick153=-1;p.target=null;p.attackUntil=0;};
 for(let i=0;i<6;i++){
  while(p.cd>1e-8)m.tick(.005);stationary();
  const beforeAmmo=highAS?p.buffs.exusiai2.charges:null;assert(m.attack(p,d));if(highAS)assert.equal(p.buffs.exusiai2.charges,beforeAmmo);step(m,10);assert.equal(p.attack188.phase,'windup');
  assert(m.intent(p.id,{type:'move',x:1,z:0}));assert.equal(p.attack188.phase,'windup');assert.equal(p.dest,null);protectedMoves++;
  while(p.attack188.phase==='windup')m.tick(.005);
  times.push(attacks(m).at(-1).time);assert.equal(attacks(m).length,i+1);
  const cd=p.cd;assert(m.intent(p.id,{type:'move',x:1,z:0}));stationary();assert.equal(p.cd,cd);assert.equal(m.attack(p,d),false);
 }
 step(m,140);assert.equal(protectedMoves,6);assert.equal(attacks(m).length,6);assert.equal(basicHits().length,6);
 const deltas=times.slice(1).map((t,i)=>t-times[i]);assert(deltas.every(t=>t>=minimum-.011),JSON.stringify({minimum,deltas}));
 assert.equal(m.events.filter(e=>e.type==='attackCancel188'&&e.from===p.id).length,0);
 cadence.push({hero:highAS?'exusiai R + protected windups':hero+' + protected windups',baseAtkCd:p.atkCd,minimum,protectedMoves,shots:times,deltas,unfiredQueueLeaks:0,basicHits:6,independentPassiveHits:hits(m).length-basicHits().length});
}
for(const hero of ['chen','schwarz'])test(hero+'：抬手期间移动不打断，六次真实射击间隔不会缩短',()=>cancellationCadence(hero));
test('高攻速能天使R：抬手保护仍保留0.9秒下限',()=>cancellationCadence('exusiai',true));
test('patcher只插入有界走A块，重复运行字节幂等且不写game',()=>{const patch=require('./patch-walk-attack188.cjs'),html=fs.readFileSync(path.join(ROOT,'game/moba_single.html'),'utf8'),file='assets/'+require('./jian186-patch-utils.cjs').linkedRuntime(html),source=fs.readFileSync(path.join(ROOT,'game',file),'utf8'),core=fs.readFileSync(path.join(ROOT,'game/lan-core.cjs'),'utf8'),out=patch.buildRuntime(source,core);assert.equal(patch.buildRuntime(out,core),out);assert.equal(fs.readFileSync(path.join(ROOT,'game',file),'utf8'),source);});
const report={passed:true,tests:results.length,results,cadence,cancellationPolicy:'Movement during an unfired windup is accepted but ignored until the attack launches. Control, skill, death and invalid-target cancellation retain their existing behavior.',scope:'normal targeted hero basic attacks, including AI. Independent medical auto-heal casts, skill casts, and Mlynar empty-ground skill-like swings keep their original dedicated protocols.'};
const output=path.join(ROOT,'reports','walk-attack188-cpu.json');fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
