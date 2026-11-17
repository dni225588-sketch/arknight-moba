'use strict';
const AI_POOL167=(function aiPool167(){
 const roles=['top','jungle','mid','bot','support'],disabled=['weedy','amiya'];
 const lanes={top:['gladiia','ulpian','hsguma','mudrock','surtr','zuole','chen','nearl2','viviana'],jungle:['texas2','gladiia','ines','mlynar','ascln','bagpipe','zuole','chen','viviana'],mid:['logos','eyja','dionysus','wang','ceobe','gdglow','dusk','amiya','cqbw'],bot:['schwarz','exusiai','typhon','wisdel','cqbw','ceobe'],support:['saria','haruka','silence2','mon3tr','swire2','wang','amiya']};
 function eligible(heroes){return (Array.isArray(heroes)?heroes:Object.keys(heroes||{})).filter(h=>!disabled.includes(h)&&h!=='theresis'&&(Array.isArray(heroes)||heroes[h]&&heroes[h].previewOnly!==true&&heroes[h].implemented!==false&&heroes[h].disabled!==true&&heroes[h].excludeFromAIPool!==true));}
 function laneOf(hero){return roles.find(r=>lanes[r].includes(hero))||'mid';}
 function pool(heroes,role,free=null){const all=eligible(heroes).filter(h=>!free||free.includes(h));if(role==='duel')return all;const known=new Set(Object.values(lanes).flat()),choices=all.filter(h=>lanes[role]?.includes(h)||!known.has(h)&&laneOf(h)===role);return choices.length?choices:all;}
 function plannedRoles(heroes,seats,size=5){const plan=[],used=new Set();for(let i=0;i<seats.length;i++){const seat=seats[i],preferred=roles.includes(seat.lane163)?seat.lane163:laneOf(seat.hero),role=!used.has(preferred)?preferred:roles.find(r=>!used.has(r));plan[i]=role||preferred;used.add(plan[i]);}for(let i=seats.length;i<size;i++){const role=roles.find(r=>!used.has(r))||'support';plan[i]=role;used.add(role);}return plan;}
 function quick(heroes,used,index,seats,size){const role=size===1?'duel':plannedRoles(heroes,seats,size)[index],free=eligible(heroes).filter(h=>!used.has(h)),choices=pool(heroes,role,free);return choices.length?choices[Math.floor(Math.random()*choices.length)]:null;}
 function draftRole(seat,seats,hero){const occupied=new Set(seats.filter(s=>s.team===seat.team&&s!==seat&&s.lane163).map(s=>s.lane163));for(const s of seats.filter(s=>s.team===seat.team&&s!==seat&&!s.bot&&!s.hero&&!s.lane163)){const desired=laneOf(s.preferredHero);if(!occupied.has(desired))occupied.add(desired);}const free=roles.filter(r=>!occupied.has(r));return free.find(r=>lanes[r].includes(hero))||free[0]||roles.find(r=>lanes[r].includes(hero))||'support';}
 return{roles,lanes,disabled,eligible,laneOf,pool,plannedRoles,quick,draftRole};
})();

// Shared by practice and the authoritative LAN host. Apply each modifier once.
const RECOVERY15={
 amount(n,hp,maxHp,receiverItems=[],sourceItems=[],kind='ability'){
  if(!Number.isFinite(n)||n<=0||!Number.isFinite(hp)||!Number.isFinite(maxHp)||hp<=0||maxHp<=0)return 0;
  const missing=Math.max(0,maxHp-hp);if(!missing)return 0;
  let mul=1;
  if(kind!=='fountain'){
   if(receiverItems.includes('phoenixeye'))mul*=1.1+.4*Math.max(0,Math.min(1,1-hp/maxHp));
   if(kind==='ability'&&sourceItems.includes('medamplifier'))mul*=1.15;
  }
  return Math.min(missing,n*mul);
 }
};

// Rules shared by local combat and the authoritative room server.
const JUNGLE6={
 speed:15.7,minionSpeed:5.8,towerRange:17,pitEnvelope:7.6,
 smiteRange:10.8,smiteCd:30,stun:1,
 items:[
  {id:'jungleknife',name:'巡林短刃',category:'打野',cost:500,ad:8,hp:100,unique:true,group:'jungle',needsSmite:true,desc:'+8 攻击力，+100 生命。普攻与技能对野怪增伤 30%（不放大真实伤害）；击杀野怪回复 10% 最大生命，获得 25% 额外经验。携带惩戒才能购买；打野装备限一件。'},
  {id:'junglefang',name:'荒原猎牙',category:'打野',cost:1600,ad:20,hp:250,haste:10,unique:true,group:'jungle',needsSmite:true,recipe:['jungleknife','sword'],desc:'+20 攻击力，+250 生命，+10 技能急速。普攻与技能对野怪增伤 40%（不放大真实伤害）；击杀野怪回复 12% 最大生命，获得 35% 额外经验。强化惩戒伤害与回复。携带惩戒才能购买；打野装备限一件。'}
 ],
 tier(ids){return ids.includes('junglefang')?2:ids.includes('jungleknife')?1:0;},
 bonus(ids){return [0,.25,.35][this.tier(ids)];},
 smiteDamage(level,ids){return this.tier(ids)===2?800+35*(level-1):600+30*(level-1);},
 smiteHeal(maxHp,ids){return Math.round(maxHp*(this.tier(ids)===2?.12:.08));},
 dash(a,b,solids,half=84){
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(!Number.isFinite(d)||d<.001)return{x:a.x,z:a.z};
  const len=Math.min(4.5,d),steps=Math.ceil(len/.2);let end={x:a.x,z:a.z};
  for(let j=1;j<=steps;j++){const t=len*j/steps,p={x:a.x+dx/d*t,z:a.z+dz/d*t};if(Math.abs(p.x)>half-3||Math.abs(p.z)>half-3||solids.some(s=>Math.hypot(p.x-s.x,p.z-s.z)<s.r+1.15))break;end=p;}
  return end;
 }
};

const SKILL_SCALE=.9,reach=n=>Math.round(n*SKILL_SCALE*1000)/1000;
// One definition for the visible circle, healing, shop access and all respawn paths.
const FOUNTAIN18={
 radius:7.2,setback:15,
 /*MAP28_FOUNTAINS*/source28(map,team){const list=map.fountains28;if(!list)return null;const side=team==='E'?'red':'blue',p=Array.isArray(list)?list.find(p=>p.team===team||p.team===side||String(p.sourceId28||'').startsWith(side+'-')):list[team]||list[side];return p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?p:null;},radius28(map,team){const p=this.source28(map,team);return p&&Number.isFinite(p.radius)?Math.max(3,Math.min(20,p.radius)):this.radius;},center(map,team){const explicit28=this.source28(map,team);if(explicit28)return{x:explicit28.x,z:explicit28.z};const b=(team==='E'?map.enemyBase:map.allyBase)||{x:0,z:0},d=Math.hypot(b.x,b.z)||1;return{x:b.x+b.x/d*this.setback,z:b.z+b.z/d*this.setback};},
 contains(map,team,p){const f=this.center(map,team);return Math.hypot(p.x-f.x,p.z-f.z)<=this.radius28(map,team)+1e-6;}
};

const SYSTEMS={
 version:'2026-10-01-systems3',vision:{hero:26,minion:18,tower:25,base:32},
 xpNeed(level){return level>=18?0:280+100*(level-1);},
 canLearn(level,ranks,points,i,passive=0){if(points<=0||!Number.isInteger(i)||i<0||i>3)return false;const rank=i===3?passive:ranks[i];return i===2?rank<3&&level>=[6,11,16][rank]:rank<5&&level>=1+rank*2;},
 rankBonus(n){return{hp:n*40,ad:n*2,armor:n*2,mr:n*2};},
 fountain(map,team){return FOUNTAIN18.center(map,team);},
 scaleState(){return{layers:[],last:-1e9,hit:-1e9,decay:Infinity};},
 scaleHit(state,time,melee){state.hit=time;state.decay=time+6.000001;if(time-state.last>=.5-1e-7){if(state.layers.length<10)state.layers.push(melee?1.15:1);state.last=time;}},
 scaleTick(state,time){while(state.layers.length&&time>=state.decay-1e-7){state.layers.shift();state.decay+=1;}},
 scaleValues(state){const n=(state?.layers||[]).reduce((s,n)=>s+n,0);return{stacks:state?.layers?.length||0,dr:n*.022,damage:n*.013};},
 reduction(other,scales){return Math.min(.65,Math.max(0,other)+this.scaleValues(scales).dr);},
 quote(items,owned,id){const item=items.find(x=>x.id===id);if(!item)return null;let rest=owned.slice(),used=[];for(const part of item.recipe||[]){const ix=rest.indexOf(part);if(ix>=0){used.push(part);rest.splice(ix,1);}}const cost=Math.max(0,item.cost-used.reduce((s,id)=>s+(items.find(x=>x.id===id)?.cost||0),0));const conflict=(item.unique&&rest.includes(item.id))||(item.group&&rest.some(id=>items.find(x=>x.id===id)?.group===item.group));return{item,cost,used,rest,full:rest.length>=6,conflict:!!conflict};},
 items:[
 {id:'longblade',name:'裂阵长刃',category:'攻击',cost:1800,ad:38,haste:8,recipe:['sword','sword'],unique:true,desc:'+38 攻击力，+8 技能急速'},
 {id:'rapidcoil',name:'速射线圈',category:'攻击',cost:1900,ad:22,asPct:.22,hp:100,recipe:['sword','ruby'],unique:true,desc:'+22 攻击力，+22% 攻速，+100 生命'},
 {id:'duelist',name:'决斗者护手',category:'攻击',cost:2400,ad:42,hp:250,mr:15,recipe:['sword','ruby','null'],unique:true,desc:'+42 攻击力，+250 生命，+15 源石技艺抗性'},
 {id:'casterlens',name:'源石技艺透镜',category:'源石技艺',cost:2000,ad:28,mp:350,haste:15,recipe:['sword','sapph'],unique:true,desc:'+28 攻击力，+350 法力，+15 技能急速；适合源石技艺攻击干员'},
 {id:'resonance',name:'共鸣法典',category:'源石技艺',cost:2600,ad:40,mp:450,haste:20,recipe:['casterlens'],unique:true,desc:'+40 攻击力，+450 法力，+20 技能急速'},
 {id:'vitalplate',name:'重装壁垒',category:'防御',cost:2100,hp:500,armor:45,recipe:['cloth','ruby'],unique:true,desc:'+500 生命，+45 护甲'},
 {id:'wardcloak',name:'静谧披风',category:'防御',cost:2200,hp:350,mr:55,recipe:['null','ruby'],unique:true,desc:'+350 生命，+55 源石技艺抗性'},
 {id:'fieldheart',name:'战地核心',category:'防御',cost:2000,hp:600,haste:12,recipe:['ruby','ruby'],unique:true,desc:'+600 生命，+12 技能急速'},
 {id:'runeboots',name:'抗扰战靴',category:'移动',cost:1100,ms:2,mr:20,group:'boots',unique:true,recipe:['boots','null'],desc:'+2 移速，+20 源石技艺抗性；鞋类只能装备一件'},
 {id:'swiftboots',name:'迅捷战靴',category:'移动',cost:1200,ms:2,asPct:.20,haste:5,group:'boots',unique:true,recipe:['boots'],desc:'+2 移速，+20% 攻速，+5 技能急速；鞋类只能装备一件'},
 {id:'resilientscale',name:'坚韧鳞甲',category:'防御',cost:2800,armor:90,hp:600,unique:true,recipe:['vitalplate'],desc:'+90 护甲，+600 生命。受到敌方干员伤害叠层：每层 2.2% 免伤、1.3% 增伤，最多 10 层，每 0.5 秒最多 1 层。敌方近战普攻叠层效果 ×1.15。6 秒未受干员伤害后开始消退，每秒 1 层。免伤效果相加上限 65%（护甲、源石技艺抗性独立；真实伤害不减免）。'}
 ]
};

// Shared battlefield owned entirely by the room server. Clients send intentions only.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clone=x=>JSON.parse(JSON.stringify(x));
// SELECTION8: team picks are unique, opposing teams may mirror a hero.
function teamSize149h(config){return config?.map?.teamSize===1||config?.map?.mode==='duel'?1:5;}
function duelPoint149h(p,bounds,inset=0){if(!bounds)return true;const u=(p.x+p.z)/Math.SQRT2,v=(p.z-p.x)/Math.SQRT2;return Math.abs(u)<=bounds.halfLength-inset+1e-7&&Math.abs(v)<=bounds.halfWidth-inset+1e-7;}
function validateRoster(config,seats){
 /* THERESIS_TRIAL_ROSTER */Match.theresisTrialRules?.assertTheresisAccess(config,seats);
 for(const seat167 of seats)if(config.heroes[seat167.hero]?.previewOnly===true||config.heroes[seat167.hero]?.disabled===true)throw Error("该干员暂时禁用，无法进入对局");
 const capacity149h=teamSize149h(config);
 const taken={A:new Set(),E:new Set()};
 for(const p of seats){
  if(!taken[p.team])throw Error('请选择蓝方或红方阵营');
  if(!Object.hasOwn(config.heroes,p.hero))throw Error('请选择有效干员');
  if(taken[p.team].has(p.hero))throw Error((p.team==='A'?'蓝方':'红方')+'已选择'+config.heroes[p.hero].name+'，同一阵营不能重复选择干员');
  taken[p.team].add(p.hero);if(taken[p.team].size>capacity149h)throw Error('该阵营已满（最多 '+capacity149h+' 人）');
 }
 return true;
}
const BOT_PICKS8=[['ulpian','mon3tr','zuole','surtr','hsguma'],['mlynar','ascln','zuole','ulpian','surtr','wang'],['logos','wang','eyja','surtr','dionysus'],['schwarz','exusiai','typhon','wisdel','eyja','mlynar'],['saria','dionysus','hsguma','eyja','mon3tr']];

// MAP9: shared brush boundaries and team vision rules, on both simulation paths.
const BRUSH9={
 contains(b,p){const c=Math.cos(b.a||0),s=Math.sin(b.a||0),dx=p.x-b.x,dz=p.z-b.z,x=dx*c+dz*s,z=-dx*s+dz*c;return (x*x)/(b.rx*b.rx)+(z*z)/(b.rz*b.rz)<=1;},
 at(map,p){return (map.brushes||[]).find(b=>this.contains(b,p))||null;},
 edge(b,t){const c=Math.cos(b.a||0),s=Math.sin(b.a||0),x=Math.cos(t)*b.rx,z=Math.sin(t)*b.rz;return{x:b.x+x*c-z*s,z:b.z+x*s+z*c};},
 visible(map,team,u,sources,time){
  if(!team||u.team===team||u.kind==='tower'||u.kind==='base')return true;
  if((u.revealed?.[team]||0)>time)return true;
  const near=sources.filter(v=>Math.hypot(v.x-u.x,v.z-u.z)<=v.r);if(!near.length)return false;
  const b=this.at(map,u);return !b||near.some(v=>this.contains(b,v)||v.detectR>0&&Math.hypot(v.x-u.x,v.z-u.z)<=v.detectR);
 }
};

// Q coefficients are total attack multipliers; extra segments do not repeat healing.
const ZUOLE_Q11={
 maxCharges:2,
 strike(hp,maxHp){const f=hp/Math.max(1,maxHp);return f<.5?{hits:3,mul:3}:f<.8?{hits:2,mul:2.2}:{hits:1,mul:1.4};},
 recharge(base,rank,haste){return base*(1-.05*(Math.max(1,rank)-1))*100/(100+Math.max(0,haste||0));},
 description:'最多储存 2 次。释放后重置普攻计时，强化下一次攻击：命中前生命 ≥80% / 50%～80% / <50% 时分别斩击 1 / 2 / 3 段，总伤害为 140% / 220% / 300% 攻击力（物理）。命中回复 60% 攻击力的生命，仅结算一次。强化待命期间重复按 Q 不消耗充能或法力。'
};
// MOBA adaptation: triggered after non-lethal HP damage, using pre-hit HP for the threshold.
const ULPIAN_PASSIVE11={
 interval:.5,
 amount(maxHp,preHp){return Math.max(1,Math.round(maxHp*.013*(preHp<maxHp*.5?1.6:1)));},
 description:'基础天赋 · 1 级自动生效。受到实际生命伤害后，恢复 1.3% 最大生命值；受击前生命低于 50% 时回复提高至 1.6 倍。每 0.5 秒最多触发一次，不能抵消致命伤害。'
};

class Match{
 constructor(config,seats,options={}){widenFountains165(config.map);upgradeFountains166(config.map);this.squads166=validSquads166(config.squads166);validateRoster(config,seats);this.fillAI=options.fillAI!==false;this.c={...config,balance149k:Balance149k.normalize(config.balance149k,config.heroes)};this.balance=config.balance||{};this.tickNo=0;this.map=config.map;this.teamSize149h=teamSize149h(config);this.t=0;this.units=[];this.players=[];this.events=[];this.seq=0;this.eventSeq=0;this.pending13=this.pending149k();this.wave=7;this.result=null;this.nav=new Navigator(config.solids||[],this.map.halfX||84,this.map.duel149h);this.nav.setArena160?.(this.map);
  for(const team of ['A','E']){const teamSeats=seats.filter(p=>p.team===team),usedHeroes=new Set(teamSeats.map(p=>p.hero));const base=team==='A'?this.map.allyBase:this.map.enemyBase;
   this.add({id:'base'+team,kind:'base',team,x:base.x,z:base.z,maxHp:this.balance.coreHp||6800,hp:this.balance.coreHp||6800,armor:60,mr:60,range:0,ad:0});
   (team==='A'?this.map.towersA:this.map.towersE).forEach((d,i)=>this.add({id:'tower'+team+i,kind:'tower',team,x:d.x,z:d.z,inner:!!d.inner,maxHp:Math.round((d.hp||(d.inner?3000:2400))*1.25),armor:d.armor||50,mr:d.mr||50,ad:d.ad||(d.inner?234:204),range:d.range||19,cd:0,atkCd:1.05,lane:d.lane}));
   for(let i=0;i<(this.fillAI?this.teamSize149h:teamSeats.length);i++){const seat=teamSeats[i],hero=seat?.hero||(()=>{return AI_POOL167.quick(config.heroes,usedHeroes,i,teamSeats,this.teamSize149h);})();if(!hero)throw Error('可用干员不足，无法补齐 AI');usedHeroes.add(hero);const p=this.add({id:seat?.id||'bot'+team+i,kind:'hero',team,hero,name:seat?.name||'AI · '+config.heroes[hero].name,/* DRAFT149S core */bot:!seat||seat.bot===true,connected:!!seat&&seat.bot!==true,...this.fountainSpawn165(team,i),level:1,xp:0,gold:this.balance.startGold||650,kills:0,deaths:0,cs:0,items:[],skillLv:[0,0,0],passiveLv:0,points:1,skillCd:[0,0,0],zlQCharges:2,sumCd:[0,0],healCd:0,buffs:{},input:{x:0,z:0},aiRole167:this.teamSize149h===1?'mid':AI_POOL167.plannedRoles(config.heroes,teamSeats,this.teamSize149h)[i],lane:this.teamSize149h===1?(this.map.lanes[0]?.id||'mid'):['top','jungle','mid','bot','bot'][i],routeIndex:1,cd:0,atkCd:1,range:config.heroes[hero].range,summons:seat?.summons||(i===1?['flash','smite']:['flash','heal']),aiThink:0});this.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;this.players.push(p);}
  }
  for(const [i,c] of this.map.camps.entries()){const defs={red:[1870,53,32,32,90],blue:[1700,44,28,28,85],wolf:[935,34,20,20,45],raptor:[1148,37,15,20,60],golem:[2040,49,55,25,100],gromp:[1488,44,22,40,70]},d=defs[c.kind];this.add({id:'camp'+i,kind:'camp',camp:c.kind,campGroup149g:c.group??c.campId??c.id??('camp'+i),team:'N',x:c.x,z:c.z,home:{x:c.x,z:c.z},maxHp:d[0],ad:d[1],armor:d[2],mr:d[3],gold:d[4],range:c.kind==='blue'?10:4,atkCd:1.5,cd:0,speed:7,respawn:0});}
  for(const [i,c] of this.map.crabs.entries())this.add({id:'crab'+i,kind:'crab',team:'N',x:c.x,z:c.z,home:{x:c.x,z:c.z},maxHp:c.hp||900,armor:25,mr:25,ad:40,gold:c.gold||150,range:4,respawn:0,speed:8,atkCd:1.3,cd:0});
 this.assignRoles38();
 }
 add(o){Object.assign(o,{hp:o.hp??o.maxHp,alive:true,face:1,anim:'idle'});this.units.push(o);return o;}
 emit(e){try{e.id=++this.eventSeq;e.time=this.t;this.events.push(e);if(this.events.length>240)this.events.shift();}catch(err){}}
 stats(p){const b=this.base149k(p),n=p.level-1;for(const [k,key,per] of [['maxHp','hp','hpPer'],['maxMp','mp','mpPer'],['ad','ad','adPer'],['armor','armor','armorPer'],['mr','mr','mrPer'],['as','as','asPer']])p[k]=(b[key]||0)+(b[per]||0)*n;
  const extra=SYSTEMS.rankBonus(p.passiveLv||0);p.maxHp+=extra.hp;p.ad+=extra.ad;p.armor+=extra.armor;p.mr+=extra.mr;p.speed=(b.speed??JUNGLE6.speed)*(.9405*.85)*(this.c.world1517?.walkSpeedMultiplier??.9162636600470602);/* BASE_SPEED1517 */p.ap=0;p.haste=b.haste??(p.hero==='ulpian'?15:0);let asPct=0;for(const id of p.items){const it=this.c.items.find(v=>v.id===id);if(!it)continue;const v=it.stats||it;for(const [k,t] of [['hp','maxHp'],['mp','maxMp'],['ad','ad'],['ap','ap'],['armor','armor'],['mr','mr'],['ms','speed'],['as','as'],['haste','haste']])p[t]+=v[k]||0;asPct+=v.asPct||0;}
  if(p.items.includes('relic_gincup'))asPct+=Math.min(.18,Math.floor(p.gold/500)*.03);if(p.items.includes('relic_iron'))p.armor+=p.level*2;if(p.items.includes('relic_rapier')&&this.baseRange149k(p)<=9)p.ad+=12;if(p.items.includes('relic_pendant')&&this.baseRange149k(p)>9)p.ad+=14;if(p.items.includes('relic_medkit'))p.maxHp*=1.08;if(p.items.includes('relic_mirror'))p.armor*=1.12;p.as=Math.min(2.5,p.as*(1+asPct));p.speed=Math.min(this.balance.moveCap||28,p.speed);if(p.exuSteal51){p.as=Math.max(.05,p.as*(1-p.exuSteal51.asPct));p.ad=Math.max(1,p.ad*(1-p.exuSteal51.adPct));}p.atkCd=1/Math.max(.25,p.as);p.range=this.baseRange149k(p);
 }
 enemies(p,r=Infinity,pt=p,blind=false){return this.units.filter(u=>u!==p&&u.alive&&u.team!==p.team&&!u.chess23&&dist(u,pt)<=r&&(blind||this.visible(p.team,u)));}
 friends(p,r){return this.players.filter(u=>u.alive&&u.team===p.team&&dist(u,p)<=r);}
 heal(p,n,source=p,kind='ability'){if(!p.alive)return 0;const actual=RECOVERY15.amount(n,p.hp,p.maxHp,p.items||[],source?.items||[],kind);p.hp+=actual;return actual;}
 damage(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false){if(!u?.alive||u.team===p.team||n<=0)return;const shieldBefore170=u.shield||0;this.cancelRecall(u,'受击中断');if(p.kind==='hero'&&u.team!=='N'){p.revealed=p.revealed||{};p.revealed[u.team]=this.t+1.5;p.brushRevealedUntil=this.t+1.5;}
  if(u.kind==='hero'&&p.kind==='hero'&&u.items.includes('resilientscale')){u.scales=u.scales||SYSTEMS.scaleState();SYSTEMS.scaleHit(u.scales,this.t,slot===null&&this.baseRange149k(p)<=9&&dist(p,u)<=10);}
  if(!fixed)n*=1+SYSTEMS.scaleValues(p.scales).damage;if(!trueDmg&&p.kind==='hero'&&(u.kind==='camp'||u.kind==='crab'))n*=1+JUNGLE6.bonus(p.items);let dmg=n*(trueDmg?1:100/(100+Math.max(0,this.equipmentResist160(p,u,magic)*(magic?1:this.schwarzPenFactor149m(p))*(p.kind==='tower'&&!magic?.7:1)*(p.items?.includes(magic?'relic_emperor':'relic_photo')&&!['tower','base'].includes(u.kind)?.85:1))));
  if(!trueDmg)dmg*=1-Math.min(.65,SYSTEMS.reduction(u.buffs?.guard?.t>0?.30:0,u.scales)+(this.silenceAura1512?.(u).reduction||0)+(this.mudrockReduction1512?.(p,u)||0)+(this.amiyaReduction1512?.(u,magic)||0)+(this.nearlReduction167?.(u)||0));/* v169: building skill damage uses the single shared 0.55 modifier. */if(!fixed&&u.buffs?.calciumVuln)dmg*=1.25;if(!fixed&&u.buffs?.mark)dmg*=1.25;
  dmg=this.itemIncoming160(p,u,dmg,trueDmg);dmg=Math.max(0,Math.round(dmg));if(dmg>0)this.applyShieldFang1511?.(p,u);/* HIT_ABSORBED171_VALUE */let absorbed171=0;/* THERESIS_SHIELD_ABSORB */const theresisAbsorbed=this.fountainPulseTarget199===u.id?0:this.theresisAbsorb?.(p,u,dmg)||0;dmg-=theresisAbsorbed;absorbed171+=theresisAbsorbed;const talulahAbsorbed202=this.fountainPulseTarget199===u.id?0:this.talulahAbsorb202?.(p,u,dmg)||0;dmg-=talulahAbsorbed202;absorbed171+=talulahAbsorbed202;const vivianaAbsorbed196=this.fountainPulseTarget199===u.id?0:this.vivianaAbsorb196?.(p,u,dmg)||0;dmg-=vivianaAbsorbed196;absorbed171+=vivianaAbsorbed196;if(u.shield>0&&this.fountainPulseTarget199!==u.id){const absorbed=Math.min(dmg,u.shield);absorbed171+=absorbed;u.shield-=absorbed;dmg-=absorbed;}dmg=Math.max(0,Math.round(dmg));const preHp11=u.hp;u.hp=Math.max(0,u.hp-dmg);this.trainingObserve176?.(p,u,Math.max(0,preHp11-u.hp),absorbed171,magic,trueDmg);u.lastHit=this.t;if(u.hp<=0&&!this.surtrForceDeath170&&this.fountainPulseTarget199!==u.id)this.silenceLethal1512?.(u);if(u.hp<=0&&u.hero==='swire2'&&this.fountainPulseTarget199!==u.id)this.swireLethal158?.(u);/* SURTR170: one authoritative lethal interception before death settlement. */if(u.hp<=0&&this.fountainPulseTarget199!==u.id)this.surtrLethal170(u,p);
  if(u.hp<=0&&!this.surtrForceDeath170&&this.fountainPulseTarget199!==u.id)this.tryTimeEnd159F?.(u);if(u.hp<=0&&!this.surtrForceDeath170&&this.fountainPulseTarget199!==u.id)this.itemLethal160?.(u);
  if(u.kind==='hero'&&u.hero==='ulpian'&&dmg>0&&u.hp>0&&this.t-(u.ulpianLastHeal11??-Infinity)>=ULPIAN_PASSIVE11.interval-1e-8){u.ulpianLastHeal11=this.t;const n=this.heal(u,ULPIAN_PASSIVE11.amount(u.maxHp,preHp11));if(n>0)this.emit({type:'passiveHeal',from:u.id,to:u.id,n:Math.round(n),x:u.x,z:u.z});}
  if(u.team==='N')u.target=p.id;
  
  if(dmg>0||(u.shield||0)<shieldBefore170)this.recordHeroImpact170(p,u,'damage');
  /* HIT_ABSORBED171_EVENT */this.emit({type:'hit',from:p.id,to:u.id,n:Math.round(dmg),...(absorbed171>0?{absorbed171}:{}),hero:p.hero,slot:slot>=3?slot:p.visualSlot13??slot,x:u.x,z:u.z});
  if(u.hp<=0){const killer170=this.heroDeathSource170(p,u);u.alive=false;u.anim='die';if(u.noBounty149f){u.respawn=0;return;}u.respawn=u.kind==='hero'?Math.ceil(12+u.level*1.2):u.kind==='camp'?100:u.kind==='crab'?40:0;if(u.kind==='hero'){u.deaths++;this.emit({type:'heroKill36',from:killer170.id,to:u.id,killerHero:killer170.hero||null,killerKind:killer170.kind,killerName:killer170.name||'',victimHero:u.hero,victimName:u.name||'',team:killer170.team,damageFrom170:p.id,damageKind170:p.kind,execution170:!u.deathCredit170?.killer});u.buffs={};if(u.anchor){u.anchor=null;u.anchorT=0;u.skillCd[2]=ZUOLE_Q11.recharge(this.c.heroes[u.hero].skills[2].cd,u.skillLv[2],u.haste);}u.scales=SYSTEMS.scaleState();u.deathStreak=(u.deathStreak||0)+1;u.shield=0;if(killer170.kind==='hero'){killer170.kills++;killer170.deathStreak=0;/* v79 望被动·铸子：击杀敌方干员直接恢复一枚棋子 */if(killer170.hero==='wang'&&!this.c.heroes.wang.mechanics167){try{const _s=this.state23(killer170),_mx=6;if(_s&&(_s.q||0)<_mx){_s.q=(_s.q||0)+1;_s.qAt=0;this.emit({type:'wangChessBack23',from:killer170.id,n:_s.q});}}catch(e){}}}}
   const heroes=this.players.filter(q=>q.team===killer170.team&&((u.kind==='hero'&&q===killer170)||q.alive&&(q===killer170||dist(q,u)<22)));for(const h of heroes){/* v93: first-wave minion and jungle-camp XP multipliers, driven by this.balance.firstWaveXpMul / campXpMul */const fwMul93=(u.kind==='minion'&&u.firstWave93)?(this.balance.firstWaveXpMul||2):1,campMul93=u.neutral163?1:(u.kind==='camp'||u.kind==='crab')?(this.balance.campXpMul||1.3):1;const xb41=(Number.isFinite(u.xp163)?u.xp163:u.kind==='hero'?160:u.kind==='tower'?100:u.kind==='minion'?((u.xp||(u.role==='siege'?80:45))):u.kind==='crab'?90:['blue','red','golem'].includes(u.camp)?120:95)*fwMul93*campMul93*(killer170.kind==='hero'&&(u.kind==='camp'||u.kind==='crab')?(JUNGLE6.tier(killer170.items)===2?1.35:JUNGLE6.tier(killer170.items)===1?1.25:1):1);h.xp+=this.ewRewardOwner195===h||this.kaltsitRewardOwner201===h?xb41:xb41/Math.max(1,heroes.length);this.bountyBaseDeathCredit1953(h,killer170,u);if(u.kind==='camp'||u.kind==='crab')this.emit({type:'xp',to:h.id,team:h.team,n:Math.round(xb41/Math.max(1,heroes.length)),x:u.x,z:u.z});this.levelUp(h);}
   if(u.kind==='minion'&&killer170.kind==='hero'){killer170.cs=(killer170.cs||0)+1;this.bountyCredit1953(killer170,u.gold||24,u,'farm');this.emit({type:'lastHit',to:killer170.id,team:killer170.team,x:u.x,z:u.z});}
   if(u.kind==='tower'){let lane='mid',bd=Infinity;for(const l of this.map.lanes)for(let j=1;j<l.points.length;j++){const a=l.points[j-1],b=l.points[j],d=lineDistance(u,a,b);if(d<bd){bd=d;lane=l.id;}}this.emit({type:'towerDestroyed',team:u.team,lane,tower:u.id,x:u.x,z:u.z});}

   if(u.kind==='hero'){for(const h of this.players)if(h!==killer170&&h.team===killer170.team&&this.t-(u.damageBy?.[h.id]??-999)<10)h.assists=(h.assists||0)+1;u.damageBy={};if(killer170.kind==='hero'&&killer170.hero==='mlynar'&&killer170.alive&&killer170.buffs.mlynar2&&u.team!==killer170.team){killer170.skillCd[0]=0;killer170.skillCd[1]=0;this.emit({type:'mlynarReset36',from:killer170.id,hero:killer170.hero,x:killer170.x,z:killer170.z});}}
  if(killer170.kind==='hero'&&u.kind==='camp'){const jt=killer170.items.some(id=>/^arena_110[123]$/.test(id))?0:JUNGLE6.tier(killer170.items);if(jt&&killer170.alive&&killer170.hp<killer170.maxHp){const h0=killer170.hp,want=Math.round(killer170.maxHp*(jt===2?.12:.10));killer170.hp=Math.min(killer170.maxHp,h0+want);this.emit({type:'heal',x:killer170.x,z:killer170.z,n:Math.round(killer170.hp-h0),to:killer170.id,team:killer170.team});}}if(killer170.kind==='hero'&&u.kind==='camp'&&['red','blue'].includes(u.camp))killer170.buffs[u.camp]={t:90};
   if(u.kind==='base'){this.result=killer170.team;this.emit({type:'end',winner:killer170.team});}
  }
 }
 credit(p,n,at=p,passive=false){p.goldCarry=(p.goldCarry||0)+Math.max(0,n);const whole=Math.floor(p.goldCarry+1e-8);if(!whole)return;p.goldCarry-=whole;p.gold=Math.round(p.gold)+whole;if(passive){p.incomePending=(p.incomePending||0)+whole;}else this.emit({type:'gold',to:p.id,team:p.team,n:whole,x:at.x,z:at.z});}
 levelUp(p){while(p.level<18&&p.xp>=SYSTEMS.xpNeed(p.level)){p.xp-=SYSTEMS.xpNeed(p.level);p.level++;p.points++;const old=p.maxHp;this.stats(p);p.hp=Math.min(p.maxHp,p.hp+p.maxHp-old);this.emit({type:'level',to:p.id,team:p.team,level:p.level,x:p.x,z:p.z});}if(p.level>=18)p.xp=0;}
 learn(p,i){if(!SYSTEMS.canLearn(p.level,p.skillLv,p.points,i,p.passiveLv||0))return false;p.points--;if(i===3){p.passiveLv=(p.passiveLv||0)+1;const hp=p.maxHp;this.stats(p);p.hp+=p.maxHp-hp;}else p.skillLv[i]++;return true;}
 purchase(p,id){/* DEAD_SHOP149X */const quote=SYSTEMS.quote(this.c.items,p.items,id),base=SYSTEMS.fountain(this.map,p.team);if(!quote||quote.conflict||quote.full||p.gold<quote.cost||(p.alive&&!FOUNTAIN18.contains(this.map,p.team,p))||(quote.item.needsSmite&&!p.summons.includes('smite')))return false;const hp=p.maxHp,mp=p.maxMp;p.gold-=quote.cost;p.items=quote.rest.concat(id);this.stats(p);p.hp=p.alive?Math.max(1,Math.min(p.maxHp,p.hp+p.maxHp-hp)):0;p.mp=Math.max(0,Math.min(p.maxMp,p.mp+p.maxMp-mp));return true;}
 sell(p,id){const base=SYSTEMS.fountain(this.map,p.team),it=this.c.items.find(x=>x.id===id),index=p.items.indexOf(id);if(index<0||!it||(p.alive&&!FOUNTAIN18.contains(this.map,p.team,p)))return false;p.items.splice(index,1);this.credit(p,Math.floor(it.cost*7/10));this.stats(p);p.hp=Math.min(p.maxHp,p.hp);p.mp=Math.min(p.maxMp,p.mp);if(id==='resilientscale')p.scales=SYSTEMS.scaleState();return true;}
 visionSources(team){return this.units.filter(u=>u.alive&&u.team===team&&['hero','minion','tower','base'].includes(u.kind)).map(u=>({x:u.x,z:u.z,r:SYSTEMS.vision[u.kind],kind:u.kind,detectR:u.kind==='tower'?u.range:u.kind==='base'?16:0}));}
 visible(team,u,sources){return BRUSH9.visible(this.map,team,u,sources||this.visionSources(team),this.t);}
 move(p,tx,tz,dt,speed=p.speed||7){const d=Math.hypot(tx-p.x,tz-p.z);if(d<.15)return false;const n=Math.min(d,speed*dt*(p.slow>0?.6:1)),wx=p.x+(tx-p.x)/d*n,wz=p.z+(tz-p.z)/d*n,r=this.nav.resolve(wx,wz);if(Math.abs(tz-p.z)>.03)p.face=tz>=p.z?1:-1;if(dist({x:wx,z:wz},r)>.6){p.stuck41=(p.stuck41||0)+1;if(p.stuck41>3){p.pathTime=0;p.stuck41=0;}p.anim='move';return true;}p.stuck41=0;const moved=dist(p,r)>.005;p.x=r.x;p.z=r.z;if(moved)p.anim='move';return moved;}
 cancelRecall(p,reason){if(!p.recall)return;p.recall=null;this.emit({type:"recallCancel",from:p.id,reason,x:p.x,z:p.z});}
 intent(id,c){const p=this.players.find(p=>p.id===id);if(!p||p.bot||this.result)return false;
  /* v106：moveTo = 点到某处（可隔着墙），由核心寻路走过去；move = 键盘方向 */
  if(c.type==='moveTo'){if(!Number.isFinite(c.x)||!Number.isFinite(c.z))return false;if(!p.alive)return false;this.cancelRecall(p,"移动中断");const _g=this.nav.resolve(c.x,c.z);p.dest={x:_g.x,z:_g.z};p.destAt=this.t;p.destStall=0;p.path=null;p.pathTime=0;p.pathGoal=null;p.input={x:0,z:0};p.inputTime=0;p.target=null;p.attackUntil=0;return true;}
  if(c.type==='move'){if(!Number.isFinite(c.x)||!Number.isFinite(c.z))return false;if(Math.hypot(c.x,c.z)>.05)this.cancelRecall(p,"移动中断");const len=Math.max(1,Math.hypot(c.x,c.z));p.input={x:c.x/len,z:c.z/len};p.inputTime=this.t;/* v106：只有真的按了方向键才放弃寻路目标，否则闲置时每 40ms 发来的 0,0 会把目标冲掉 */if(Math.hypot(c.x,c.z)>.05){p.dest=null;p.path=null;p.destStall=0;}return true;}
  if(c.type==='learn')return this.learn(p,c.i);
  if(c.type==='buy')return this.purchase(p,c.id);
  if(c.type==='sell')return this.sell(p,c.id);
  if(!p.alive)return false;
  if(c.type==='recallCancel'){this.cancelRecall(p,'已取消');return true;}
  if(c.type==='recall'){if(p.stun>0)return false;if(p.recall){this.cancelRecall(p,'已取消');return true;}p.recall={t:5,x:p.x,z:p.z};p.dest=null;p.path=null;p.destStall=0;p.input={x:0,z:0};p.target=null;p.attackUntil=0;p.anim='idle';this.emit({type:'recallStart',from:p.id,x:p.x,z:p.z});return true;}
  if(['attack','skill','heal','summon'].includes(c.type)){this.cancelRecall(p,'行动中断');p.dest=null;p.path=null;p.destStall=0;}
  if(c.type==='attack'){if(!validPoint(c.p))return false;const targets=this.enemies(p,28).sort((a,b)=>dist(a,c.p)-dist(b,c.p));p.target=targets[0]?.id;p.attackUntil=this.t+6;return true;}
  if(c.type==='skill')return this.skill(p,c.i,c.p);
  if(c.type==='heal')return p.hero==='silence2'?this.deployDrone1512(p):this.restore1515(p);
  if(c.type==='summon')return this.summon(p,c.i,c.p,c.target);
  return false;
 }
  smiteCheck(p,i,point,targetId){
  if(!p||!p.alive)return{error:'阵亡期间无法使用惩戒'};
  if(!Number.isInteger(i)||p.summons[i]!=='smite')return{error:'该技能槽未携带惩戒'};
  if(p.stun>0)return{error:'眩晕期间无法使用惩戒'};
  if(p.sumCd[i]>0)return{error:'惩戒冷却中 · '+Math.ceil(p.sumCd[i])+' 秒'};
  let u;if(targetId!==undefined){u=this.units.find(u=>u.id===targetId);if(!u||!u.alive)return{error:'目标野怪已死亡或失效'};if(u.team!=='N'||!['camp','crab'].includes(u.kind))return{error:'惩戒只能对野怪使用'};}
  else{const target=validPoint(point)?point:p;u=this.enemies(p,JUNGLE6.smiteRange+.001).filter(u=>u.team==='N'&&(u.kind==='camp'||u.kind==='crab')).sort((a,b)=>dist(a,target)-dist(b,target))[0];}
  if(!u)return{error:'惩戒范围内没有可见野怪'};
  if(!this.visible(p.team,u))return{error:'目标野怪不在己方视野内'};
  if(dist(p,u)>JUNGLE6.smiteRange+.001)return{error:'距离野怪过远，请靠近后使用惩戒'};
  return{target:u};
 }

 summon(p,i,point,targetId){if(!p.alive||p.stun>0)return false;if(!Number.isInteger(i)||i<0||i>1||p.sumCd[i]>0)return false;const kind=p.summons[i];const cds={flash:90,heal:90,ghost:75,barrier:80,ignite:85,exhaust:80,smite:JUNGLE6.smiteCd};if(!cds[kind])return false;
  if(kind==='smite'){
   const check=this.smiteCheck(p,i,point,targetId);if(check.error)return false;const u=check.target;this.cancelRecall(p,'携带技能');
   this.damage(p,u,this.itemSmiteDamage160(p),false,true,null,true);this.heal(p,this.itemSmiteHeal160(p));p.sumCd[i]=JUNGLE6.smiteCd;this.emit({type:'summon',kind,from:p.id,to:u.id,x:p.x,z:p.z,tx:u.x,tz:u.z});return true;
  }
  if(kind==='flash'){if(!validPoint(point))return false;const d=dist(p,point)||1,l=Math.min(reach(10),d),r=this.nav.resolve(p.x+(point.x-p.x)/d*l,p.z+(point.z-p.z)/d*l);p.x=r.x;p.z=r.z;}
  else if(kind==='heal')for(const q of this.friends(p,reach(14)))this.heal(q,q.maxHp*.2,p);
  else if(kind==='ghost')p.buffs.haste={t:6};else if(kind==='barrier'){p.shield=this.shieldAmountFang1511(p,p.maxHp*.22);p.buffs.shield={t:5};}
  else{const u=this.enemies(p,reach(14)).filter(u=>kind!=='smite'||u.team==='N'||u.kind==='minion').sort((a,b)=>dist(a,point||p)-dist(b,point||p))[0];if(!u)return false;if(kind==='exhaust'){u.slow=4;this.recordHeroDebuff170(p,u,4,1);}else this.damage(p,u,kind==='smite'?650:230,false,true);}
  p.sumCd[i]=cds[kind];this.emit({type:'summon',from:p.id,x:p.x,z:p.z,kind});return true;
 }
 skill(p,i,point){if(!Number.isInteger(i)||i<0||i>2||!p.alive||p.stun>0)return false;const h=this.c.heroes[p.hero],sk=h.skills[i];if(!sk||!p.skillLv[i])return false;
  if(p.hero==='ulpian'&&i===2&&p.anchor){p.x=p.anchor.x;p.z=p.anchor.z;p.anchor=null;this.area(p,p,reach(7),2.6*p.ad,false,i);p.skillCd[i]=ZUOLE_Q11.recharge(sk.cd,p.skillLv[i],p.haste);this.emit({type:'skill',from:p.id,hero:p.hero,slot:i,x:p.x,z:p.z});return true;}
  if(p.hero==='viviana'&&this.vivianaSkill196)return this.vivianaSkill196(p,i,point);if(p.hero==='surtr')return this.surtrCast170(p,i,point);if(p.hero==='wisdel'&&this.ewSkill195)return this.ewSkill195(p,i,point);
  const key=p.hero+i;if(p.hero==='eyja'&&i===0&&p.buffs.eyja2)return false;if(p.hero==='logos'&&i===0&&p.buffs.logos2)return false;if(p.hero==='logos'&&i===0&&p.buffs.logos0){delete p.buffs.logos0;return true;}if(p.buffs[key]&&p.hero==='wisdel'){delete p.buffs[key];return true;}
  const zq=p.hero==='zuole'&&i===0,sq=p.hero==='saria'&&i===0;if(p.hero==='saria'&&i===2&&p.buffs.saria2?.t>0)return false;if(sq&&(!this.friends(p,reach(10)).some(q=>q.hp<q.maxHp-1e-8)||this.sariaCharges1511(p).charges<=0))return false;if(zq?(p.zlQCharges<=0||!!p.buffs.zuole0):!sq&&p.skillCd[i]>0)return false;if(p.mp<sk.mana)return false;if(!validPoint(point))point={x:p.x+p.face*10,z:p.z};
  const len=dist(p,point)||1,r=sk.range||h.range,pt={x:p.x+(point.x-p.x)/len*Math.min(len,r),z:p.z+(point.z-p.z)/len*Math.min(len,r)};
  p.mp-=sk.mana;const recharge=sk.cd*(1-.05*(p.skillLv[i]-1))*100/(100+(p.haste||0));if(zq){p.zlQCharges--;if(p.skillCd[0]<=0)p.skillCd[0]=recharge;}else if(sq){this.sariaCharges1511(p).charges--;if(p.skillCd[0]<=0)p.skillCd[0]=recharge;}else p.skillCd[i]=recharge;p.anim='attack';p.animUntil=this.t+.45;const ad=this.artsPower160(p)*(1+(p.skillLv[i]-1)*(i===2?.22:.12)),heal=(range,n)=>this.friends(p,range).forEach(q=>this.heal(q,n,p));
  const buff=(t,extra={})=>p.buffs[key]={t,duration:t,slot:i,maxCharges:extra.charges,...extra};const area=(at,rad,n,magic)=>this.area(p,at,rad,n,magic,i);
  const visual=p.hero==='ascln'&&i===1?this.ascalonDash199(p,point,false):pt;this.emit({type:'skill',from:p.id,hero:p.hero,slot:i,x:visual.x,z:visual.z,ox:p.x,oz:p.z});
  switch(p.hero){
   case 'ulpian':if(i===0){this.line(p,pt,sk.width||reach(4),90+ad*1.3,false,i);for(const u of this.enemies(p,r))if(lineDistance(u,p,pt)<reach(3)){if(u.buffs)u.buffs.mark={t:5};p.skillCd[2]=Math.max(0,p.skillCd[2]-2);}}else if(i===1)buff(5,{charges:3});else{this.line(p,pt,reach(5),90+ad*1.2,false,i);p.anchor=this.nav.resolve(pt.x,pt.z);p.anchorT=3;p.skillCd[2]=0;}break;
   case 'wisdel':if(i===1)delete p.buffs.wisdel2;if(i===2)delete p.buffs.wisdel1;buff(i===0?8:i===1?10:22,{charges:i===0?1:i===2?6:99});break;
   case 'eyja':if(i===1)area(pt,reach(6),ad*2.5,true);else{if(i===2)delete p.buffs.eyja0;buff(i===0?7:10);}break;
   case 'saria':if(i===0){const q=this.friends(p,reach(10)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(q)this.heal(q,ad*2.1,p);}else if(i===1){heal(reach(13),ad*1.4);area(p,reach(13),ad*3.3,true);for(const u of this.enemies(p,reach(13)))u.slow=3;}else buff(10);break;
   case 'ascln':if(i===0){area(p,reach(8),ad*1.8,false);p.buffs.haste={t:2};}else if(i===1){const to=this.ascalonDash199(p,point,true);for(const u of this.enemies(p,reach(7),p,true)){if(u.kind==='tower'||u.kind==='base')continue;u.stun=Math.max(u.stun||0,JUNGLE6.stun);u.slow=Math.max(u.slow||0,2);this.cancelRecall(u,'眩晕中断');this.damage(p,u,ad*1.6,false,false,i);}buff(8);}else{buff(8);area(p,reach(10),ad*2.5,false);p.buffs.guard={t:8};}break;
   case 'hsguma':if(i===0){buff(6);p.shield=this.shieldAmountFang1511(p,this.amount149k(p,0,'shield',p.maxHp*.18));p.buffs.shield={t:6};}else if(i===1){buff(10);p.buffs.guard={t:10};}else{this.cone(p,point,reach(8),Math.PI/2,ad*1.95,false,i);buff(7);p.fieldTick=.5;}break;
   case 'typhon':if(i===0)buff(8);else if(i===1){this.cone(p,point,reach(21),Math.PI/3,ad*2.4,false,i);for(const u of this.enemies(p,reach(21)))if(lineDistance(u,p,pt)<reach(4))u.stun=Math.max(u.stun||0,.6);}else{const u=this.enemies(p,reach(30),pt).sort((a,b)=>dist(a,pt)-dist(b,pt))[0];buff(16,{charges:10,target:u?.id});p.target=u?.id;p.attackUntil=this.t+16;}break;
   case 'logos':if(i===0){area(pt,reach(6),ad*2.4,true);for(const u of this.enemies(p,reach(6),pt))if(u.kind!=='hero'&&u.hp<u.maxHp*.12)this.damage(p,u,ad*2,true,true,i);p.buffs.logos0={t:Infinity,duration:Infinity,slot:0,permanent:true,mpPerSec:(sk.mpPerSec||15)};}else if(i===1){const u=this.enemies(p,reach(24)).filter(u=>this.logosTarget169(p,u,reach(24))).sort((a,b)=>dist(a,pt)-dist(b,pt))[0];buff(6,{target:u?.id});}else{delete p.buffs.logos0;buff(8);}break;
   case 'surtr':throw Error('Surtr170 dispatch must precede legacy skill switch');
   case 'zuole':if(i===0){buff(999999,{charges:1,permanent:true});p.cd=0;p.anim='idle';}else if(i===1){this.startZuoleE154(p);}else{buff(3,{aim:{x:point.x,z:point.z},elapsed:0,index:0,ad});p.buffs.guard={t:3};}break;
  }return true;
 }
 area(p,pt,r,n,magic,i){for(const u of this.enemies(p,r,pt,true))this.damage(p,u,n,magic,false,i);}
 line(p,pt,w,n,magic,i){for(const u of this.enemies(p,Infinity,p,true))if(lineDistance(u,p,pt)<=w/2+reach(1))this.damage(p,u,n,magic,false,i);}
 cone(p,pt,r,angle,n,magic,i){const a=Math.atan2(pt.z-p.z,pt.x-p.x);for(const u of this.enemies(p,r,p,true)){const da=Math.atan2(Math.sin(Math.atan2(u.z-p.z,u.x-p.x)-a),Math.cos(Math.atan2(u.z-p.z,u.x-p.x)-a));if(Math.abs(da)<=angle/2)this.damage(p,u,n,magic,false,i);}}
 attack(p,u){if(!p.alive||!u?.alive||u.team===p.team||p.cd>0||p.stun>0||p.team!=='N'&&!this.visible(p.team,u)||this.minionAttackDistance193(p,u)>p.range+(p.kind==='tower'?0:1))return;if(p.hero==='viviana'&&this.vivianaEActive196?.(p,u))return this.vivianaEAttack196(p,u);if(p.hero==='wisdel'&&this.ewAttack195)return this.ewAttack195(p,u);let n=this.artsAttack160(p)+(p.hero==='silence2'?(p.ap||0)*.35:0),magic=['eyja','logos','surtr','silence2'].includes(p.hero),cd=p.atkCd||1.2,r=p.range;
  const visualSlot13=Object.values(p.buffs||{}).filter(b=>b.slot!==undefined).sort((a,b)=>b.slot-a.slot)[0]?.slot??null,wr13=!!p.buffs?.wisdel2,tr13=!!p.buffs?.typhon2;const zq=p.hero==='zuole'&&!!p.buffs?.zuole0,qHit=zq?ZUOLE_Q11.strike(p.hp,p.maxHp):null;
  if(p.kind==='hero'){
   const b=p.buffs,h=p.hero;
   if(b.ulpian1){n*=1.4;if(--b.ulpian1.charges<=0)delete b.ulpian1;}
   if(b.wisdel0){n*=1.8;delete b.wisdel0;}if(b.wisdel1){n*=1.35;cd*=.8;}if(b.wisdel2){n*=2.8;cd+=1.5;if(this.consumeAmmo149m(p,2,1,b.wisdel2)<=0)delete b.wisdel2;}
   if(b.eyja0){n*=1.25;cd*=.8;}if(b.eyja2){n*=1.9;cd*=.65;}
   if(b.typhon0){n*=1.3;cd*=.8;}if(b.typhon2){n*=2;if(this.consumeAmmo149m(p,2,1,b.typhon2)<=0)delete b.typhon2;}
   if(b.logos2)n*=2.3;if(b.logos0)n*=1.45;if(p.hero==='surtr'&&this.surtrRActive170(p))n+=(p.ap||0)*this.c.heroes.surtr.mechanics170.r.attackAP;if(b.ascln1)n*=1.2;if(b.ascln2){n*=1.25;cd*=.85;}if(b.hsguma0)n*=1.5;
   if(zq){n*=qHit.mul;delete b.zuole0;}if(b.red){u.slow=1.5;n+=18;}
  }
  if(this.minionAttackDistance193(p,u)>r+(p.kind==='tower'?0:1))return;if(p.kind==='tower'){const cont41=(p.focusTarget===u.id)&&(this.t-(p.focusAt41??-99)<=2.0);p.focusHits=cont41?Math.min(4,(p.focusHits||0)+1):0;p.focusTarget=u.id;p.focusAt41=this.t;if(u.kind==='hero')n*=1+.2*p.focusHits;}p.cd=cd;p.anim='attack';p.animUntil=this.t+.45;if(Math.abs(u.z-p.z)>.03)p.face=u.z>=p.z?1:-1;
  const splash=p.hero==='wisdel'?(wr13?5:3):tr13?reach(4):p.buffs?.eyja2?7:0;
  if(p.hero==='logos'&&p.buffs?.logos2){this.logosVolley169(p,u,n,magic,visualSlot13);return;}
  const impact13=()=>{if(!u.alive)return;const ctx154=p.oldBasic154;p.oldBasic154={primary:u,ulpian:p.hero==='ulpian'&&visualSlot13===1,zuoleQ:zq,skillActive:tr13,rewarded:false};try{const old=p.visualSlot13;p.visualSlot13=visualSlot13;try{if(splash)this.area(p,u,splash*(visualSlot13!==null&&!tr13?SKILL_SCALE:1),n,magic,null);else this.damage(p,u,n,magic);if(tr13&&u.alive){u.stun=Math.max(u.stun||0,.4);this.cancelRecall(u,'眩晕中断');}}finally{p.visualSlot13=old;}}finally{p.oldBasic154=ctx154;}};
  const flight40=tr13?.62:wr13?Math.max(.14,dist(p,u)/55):['wisdel','eyja','typhon','logos'].includes(p.hero)?Math.max(.15,dist(p,u)/65):0;if(flight40)this.pending13.push({at:this.t+flight40,flying195:p.range>9?this.projectileMeta195(p,u,flight40):null,run:()=>{if(u.alive)impact13();}});else impact13();
  
  this.emit({type:'attack',from:p.id,to:u.id,x:u.x,z:u.z,hero:p.hero,slot:zq?0:visualSlot13,hits:qHit?.hits,flight40,empowered:zq||visualSlot13!==null});
 }
 spawnWave(scheduled149p=false){/* v93: first wave of the match is flagged so its minions grant the boosted XP */const fwv93=(this.waveNo93=(this.waveNo93||0)+1)===1;const growth147=laneGrowth147(this.t),pending149p=scheduled149p?(this.costPending149p||{}):{};for(const lane of this.map.lanes)for(const team of ['A','E'])if(!pending149p[team])for(let j=0;j<4;j++){const route=clone(team==='A'?lane.points:lane.points.slice().reverse()),a=route[0],b=route[1],l=dist(a,b)||1,role=j<2?'melee':j===2?'ranged':'siege';this.add({id:'m'+ ++this.seq,kind:'minion',role,team,x:a.x+(b.x-a.x)/l*(9-j*2),z:a.z+(b.z-a.z)/l*(9-j*2),maxHp:growth147.hp*(role==='siege'?2.1:1),ad:growth147.ad*(role==='siege'?1.5:1),armor:growth147.armor+(role==='siege'?18:0),mr:growth147.mr,range:role==='ranged'?11:4,atkCd:1.15,cd:0,speed:JUNGLE6.minionSpeed,route,routeIndex:1,lane:lane.id,gold:role==='siege'?60:role==='ranged'?20:24,firstWave93:fwv93});}if(scheduled149p)this.flushCostPending149p(fwv93);}
 aiMaintenance198(p){for(let tries=0;tries<18&&p.points>0;tries++){let used=false;for(const slot of [2,0,1,3])if(this.learn(p,slot)){used=true;break;}if(!used)break;}const f=SYSTEMS.fountain(this.map,p.team);if(FOUNTAIN18.contains(this.map,p.team,p)){/* v95 分定位 6 件出装：原先只有固定 3 件，买完就再也不买 */const _ab=(this.c.balance&&this.c.balance.aiBuilds)||null;const _role=['hsguma','saria','mudrock'].includes(p.hero)?'tank':['typhon','wisdel','exusiai'].includes(p.hero)?'marksman':['logos','eyja','dionysus','wang'].includes(p.hero)?'mage':'fighter';const _DEF={tank:['boots','ruby','cloth','fieldheart','wardcloak','resilientscale'],fighter:['boots','sword','duelist','longblade','relic_iron','relic_blood'],marksman:['boots','sword','longblade','rapidcoil','relic_rapier','phoenixeye'],mage:['boots','sapph','null','casterlens','resonance','chronocircuit']};const build=this.c.heroes[p.hero].recommendedBuild149m||(_ab&&_ab[_role])||_DEF[_role]||_DEF.fighter;for(const id of build)if(!p.items.includes(id)&&(!['schwarz','ceobe','bagpipe','haruka','silence2'].includes(p.hero)||this.schwarzNeedsItem149m(p,id))&&this.purchase(p,id))break;}}
 ai(p,dt){this.aiMaintenance198(p);const base=SYSTEMS.fountain(this.map,p.team);
  p.aiThink-=dt;if(p.aiThink>0){if(p.goal)this.navigate(p,p.goal,dt);return;}p.aiThink=.3;
  if(p.retreat){p.aiState='撤回补给';p.goal=base;p.target=null;this.navigate(p,base,dt);return;}
  const enemyTower=this.units.find(t=>t.alive&&t.kind==='tower'&&t.team!==p.team&&dist(t,p)<t.range+2&&!this.units.some(m=>m.kind==='minion'&&m.team===p.team&&m.alive&&dist(m,t)<t.range-3));
  if(enemyTower){p.aiState='避开塔火';p.target=null;p.goal={x:p.x+(p.x-enemyTower.x)*2,z:p.z+(p.z-enemyTower.z)*2};this.navigate(p,p.goal,dt);return;}
  let pool=this.enemies(p,23).filter(t=>t.team!=='N'||p.lane==='jungle');pool.sort((a,b)=>(a.kind==='hero'?-5:0)+dist(a,p)-(b.kind==='hero'?-5:0)-dist(b,p));let u=pool[0];
  if(u){p.aiState=u.team==='N'?'清理野区':'交战推进';p.target=u.id;p.attackUntil=this.t+2;p.goal=dist(p,u)>p.range*.85?{x:u.x,z:u.z}:null;
   if(p.mp>60){for(const i of [2,1,0]){const sk=this.c.heroes[p.hero].skills[i];if((p.skillCd[i]<=0||p.hero==='zuole'&&i===0&&p.zlQCharges>0||p.hero==='saria'&&i===0&&this.sariaCharges1511(p).charges>0)&&dist(p,u)<Math.max(sk.range||p.range,10)&&(u.kind==='hero'||i<2||pool.length>2)){if(p.hero==='wisdel'&&i===1&&p.buffs.wisdel2)continue;if(this.skill(p,i,u))break;}}}
   if(p.goal)this.navigate(p,p.goal,dt);
  }else{p.target=null;if(p.lane==='jungle'){const camps=this.units.filter(t=>t.kind==='camp'&&t.alive&&(!t.boss23||p.level>=9)&&((t.x+t.z<0)===(p.team==='A')));camps.sort((a,b)=>dist(a,p)-dist(b,p));if(camps[0]){p.goal=camps[0];p.aiState='巡逻野区';this.navigate(p,p.goal,dt);return;}}
   const lane=this.map.lanes.find(l=>l.id===(p.lane==='jungle'?'mid':p.lane))||this.map.lanes[1]||this.map.lanes[0],route=p.team==='A'?lane.points:lane.points.slice().reverse();p.routeIndex=Math.min(p.routeIndex,route.length-1);if(dist(p,route[p.routeIndex])<4&&p.routeIndex<route.length-1)p.routeIndex++;p.goal=route[p.routeIndex];p.aiState='沿线推进';this.navigate(p,p.goal,dt);
  }
 }
 navigate(p,goal,dt){if(!p.path||this.t>(p.pathTime||0)||dist(goal,p.pathGoal||p)>5){p.path=this.nav.path(p,goal);p.pathTime=this.t+1.2;p.pathGoal={x:goal.x,z:goal.z};}while(p.path.length>1&&dist(p,p.path[0])<2)p.path.shift();const dest=p.path[0]||goal;this.move(p,dest.x,dest.z,dt,p.speed*(p.buffs?.haste?1.4:1));}
 tick(dt=.05){if(this.result)return;this.t+=dt;this.updateFlying195?.();for(let j=this.pending13.length-1;j>=0;j--)if(this.pending13[j]&&this.pending13[j].at<=this.t){const p=this.pending13.splice(j,1)[0];p.run();}this.wave-=dt;if(this.wave<=0){this.wave=26;if(this.units.filter(u=>u.kind==='minion'&&u.alive).length<160)this.spawnScheduled149p();}
  const order=(++this.tickNo%2)?this.units:this.units.slice().reverse();for(const p of order){
   /* COOLDOWN_CLOCK149X */
   if(p.kind==='hero'){p.skillCd=p.skillCd.map(v=>Math.max(0,v-dt*(p.buffs.blue?1.2:1)));if(p.hero==='saria'&&p.skillLv[0]>0)this.sariaCharges1511(p);p.sumCd=p.sumCd.map(v=>Math.max(0,v-dt));p.healCd=Math.max(0,p.healCd-dt);if(p.hero==='zuole'&&p.zlQCharges<2&&p.skillCd[0]<=0){p.zlQCharges++;p.skillCd[0]=p.zlQCharges<2?ZUOLE_Q11.recharge(this.c.heroes.zuole.skills[0].cd,p.skillLv[0],p.haste):0;}}
   if(!p.alive){if(p.kind==='hero'){p.cd=Math.max(0,(p.cd||0)-dt);p.stun=Math.max(0,(p.stun||0)-dt);p.slow=Math.max(0,(p.slow||0)-dt);}if(p.respawn>0){p.respawn-=dt;if(p.respawn<=0){if(p.kind==='hero')this.clearHeroCredit170(p);p.alive=true;p.hp=p.maxHp;p.mp=p.maxMp;p.target=null;const b=p.kind==='hero'?this.fountainSpawn165(p):p.home||(p.team==='A'?this.map.allyBase:this.map.enemyBase);if(p.kind==='hero'){p.dest=null;p.path=null;p.destStall=0;p.input={x:0,z:0};p.attackUntil=0;p.ulpianLastHeal11=-Infinity;}p.x=b.x;p.z=b.z;p.routeIndex=1;p.path=null;}}continue;}
   p.cd=Math.max(0,(p.cd||0)-dt);if(p.stun>0)this.cancelRecall(p,'控制中断');p.stun=Math.max(0,(p.stun||0)-dt);p.slow=Math.max(0,(p.slow||0)-dt);if(this.t>(p.animUntil||0))p.anim='idle';if(p.stun>0){if(p.kind==='hero'){for(const [k,b] of Object.entries(p.buffs)){if(b.permanent)continue;b.t-=dt;if(b.t<=0){delete p.buffs[k];if(k==='shield')p.shield=0;}}if(p.anchor){p.anchorT-=dt;if(p.anchorT<=0){p.anchor=null;p.skillCd[2]=ZUOLE_Q11.recharge(this.c.heroes[p.hero].skills[2].cd,p.skillLv[2],p.haste);}}}continue;}
   if(p.kind==='hero'){
    if(p.items.includes('relic_gincup'))this.stats(p);if(p.items.includes('relic_perfume'))this.heal(p,p.maxHp*.003*dt,p,'regen');
    if(this.t>30){this.credit(p,(this.balance.passiveGold||1.6)*dt,p,true);if(this.t-(p.incomeAt||0)>=5&&p.incomePending){this.emit({type:'gold',to:p.id,team:p.team,n:p.incomePending,x:p.x,z:p.z,passive:true});p.incomePending=0;p.incomeAt=this.t;}/* PASSIVE_XP1517 uses one alive/dead shared clock below */}
    p.mp=Math.min(p.maxMp,p.mp+(this.base149k(p).mpRegen??9)*dt*(p.buffs.blue?2:1));if(p.buffs.logos0){p.mp-=((p.buffs.logos0.mpPerSec)||15)*dt;if(p.mp<=0){p.mp=0;delete p.buffs.logos0;const _lsk=this.c.heroes.logos.skills[0];p.skillCd[0]=_lsk.cd*(1-.05*(Math.max(1,p.skillLv[0])-1))*100/(100+(p.haste||0));}}
    const base=SYSTEMS.fountain(this.map,p.team);if(FOUNTAIN18.contains(this.map,p.team,p)){this.heal(p,p.maxHp*.18*dt,p,'fountain');p.mp=Math.min(p.maxMp,p.mp+p.maxMp*.16*dt);}
    
    for(const [k,b] of Object.entries(p.buffs)){if(b.permanent)continue;b.t-=dt;if(b.t<=0){delete p.buffs[k];if(k==='shield')p.shield=0;}}
    if(p.scales){if(!p.items.includes('resilientscale'))p.scales=SYSTEMS.scaleState();else SYSTEMS.scaleTick(p.scales,this.t);}
    if(p.anchor){p.anchorT-=dt;if(p.anchorT<=0){p.anchor=null;p.skillCd[2]=ZUOLE_Q11.recharge(this.c.heroes[p.hero].skills[2].cd,p.skillLv[2],p.haste);}}
    if(p.buffs.saria2){for(const q of this.friends(p,reach(16)))this.heal(q,p.ad*.35*dt,p,'ability',2);for(const u of this.enemies(p,reach(16))){u.slow=.2;if(u.buffs)u.buffs.calciumVuln={t:.2};this.recordHeroDebuff170(p,u,.2,1);}}
    if(p.buffs.zuole2){const b=p.buffs.zuole2;b.elapsed+=dt;while(b.index<7&&b.elapsed>=.15+b.index*.12){const index=b.index++,weight=index===6?2:1;this.emit({type:'skillPulse',from:p.id,hero:'zuole',slot:2,index,x:b.aim.x,z:b.aim.z});this.cone(p,b.aim,reach(9),Math.PI*2/3,b.ad*3.5/8*weight,false,2);for(const u of this.enemies(p,reach(13)).filter(u=>u.kind==='hero'))this.damage(p,u,b.ad/8*weight,false,false,2);}}
    if(p.buffs.hsguma2){p.fieldTick=(p.fieldTick||0)-dt;if(p.fieldTick<=0){p.fieldTick=.5;this.area(p,p,reach(8),p.ad*.4,false,2);}}
    if(p.buffs.logos1){const beam=p.buffs.logos1;let u=this.units.find(u=>u.id===beam.target);if(!this.logosTarget169(p,u,reach(26))||dist(p,u)>=reach(26)){u=this.enemies(p,reach(24)).filter(v=>this.logosTarget169(p,v,reach(24))).sort((a,b)=>dist(p,a)-dist(p,b)||String(a.id).localeCompare(String(b.id)))[0];beam.target=u?.id;}p.beamTick=(p.beamTick||0)-dt;if(u&&p.beamTick<=0){p.beamTick=.4;this.damage(p,u,this.artsPower160(p)*.45,true,false,1);}}
    /* Surtr170 Twilight has no periodic HP drain. */
    if(p.recall){if(dist(p,p.recall)>.3)this.cancelRecall(p,'位移中断');else {p.recall.t-=dt;p.anim='idle';if(p.recall.t<=0){const to=this.fountainSpawn165(p);p.x=to.x;p.z=to.z;p.recall=null;p.dest=null;p.destStall=0;p.input={x:0,z:0};p.target=null;p.attackUntil=0;p.path=null;this.emit({type:'recallComplete',from:p.id,x:p.x,z:p.z});}continue;}}
    if(p.charm23?.t>0){this.navigate(p,p.charm23,dt);}else if(p.bot){this.ai(p,dt);if(p.lane==='jungle'){const u=this.units.find(u=>u.id===p.target&&(u.kind==='camp'||u.kind==='crab')&&u.alive);if(u&&u.hp<=this.itemSmiteDamage160(p))this.summon(p,p.summons.indexOf('smite'),u);}}/* v106：右键目标优先 —— 沿 A* 路径走，而不是直直撞墙。
       _dd<=1.1 视为到达；0.7 秒毫无位移视为走不到（例如目标在对岸封闭区），直接放弃；
       25 秒兜底超时。 */
else if(p.alive&&p.dest&&!this.attackMovementLocked153?.(p)){const _dd=dist(p,p.dest),_sx=p.x,_sz=p.z;if(_dd<=1.1||this.t-(p.destAt||0)>25){p.dest=null;p.path=null;p.destStall=0;p.input={x:0,z:0};p.anim='idle';}else{this.navigate(p,p.dest,dt);if(Math.hypot(p.x-_sx,p.z-_sz)<.004){p.destStall=(p.destStall||0)+dt;if(p.destStall>.7){p.dest=null;p.path=null;p.destStall=0;p.input={x:0,z:0};p.anim='idle';}}else p.destStall=0;}}
else if(this.t-(p.inputTime||0)<.8&&Math.hypot(p.input.x,p.input.z)>.05)this.move(p,p.x+p.input.x*30,p.z+p.input.z*30,dt,p.speed*(p.buffs.haste?1.4:1));
    const boosted=p.buffs.eyja2?this.range149k(p,20):p.buffs.surtr2?this.range149k(p,13):p.buffs.typhon2?this.range149k(p,27):this.baseRange149k(p);p.range=p.hero==='schwarz'?this.schwarzRange149m(p):p.hero==='ines'?this.baseRange149k(p)+(p.buffs.ines1?3:0):['mlynar','mon3tr','exusiai','dionysus','wang','wisdel'].includes(p.hero)?(p.buffs.mlynar2?this.range149k(p,14):p.hero==='mon3tr'?(p.mon3tr170?.mode==='meltdown'?(this.c.heroes.mon3tr.mechanics170?.meltdownRange??4.5):11.5):p.buffs.exusiai2?this.range149k(p,17):this.baseRange149k(p)):boosted*(Object.keys(p.buffs).some(k=>k.startsWith(p.hero)&&/[012]$/.test(k))?SKILL_SCALE:1);
    if(p.hero==='surtr')p.range=this.surtrRange170(p);if(p.hero==='dusk')p.range=this.duskRange1517(p);p.range=this.silenceRange1512?.(p)??p.range;p.range=this.amiyaRange1512?.(p)??p.range;let u=this.units.find(u=>u.id===p.target&&u.alive&&u.team!==p.team&&this.visible(p.team,u));if(p.bot||(p.hero!=='mlynar'&&this.t<(p.attackUntil||0))){if((!u||dist(p,u)>p.range+1)&&!this.explicitAttack194?.(p,u))u=this.enemies(p,p.range).filter(t=>t.team!=='N'||p.lane==='jungle'||t.target===p.id)[0];if(p.hero==="mon3tr"){try{this.m3Heal41(p);}catch(e){}}if(u)this.attack(p,u);}
   }else if(this.isStructure154(p)){this.structureTick154(p);
   }else if(p.kind==='minion'){
    this.minionTick170(p,dt);
   }else if(p.kind==='camp'||p.kind==='crab'){this.neutralTick170(p,dt);continue;/* Legacy branch retained below for reproducible source history. */
    const u=this.units.find(u=>u.id===p.target&&u.alive);if(u&&dist(u,p.home)<14&&dist(p,p.home)<12){if(dist(p,u)>p.range)this.move(p,u.x,u.z,dt);else this.attack(p,u);}else{p.target=null;this.move(p,p.home.x,p.home.z,dt);this.heal(p,p.maxHp*.12*dt,p,'fountain');}
   }
  }
  this.units=this.units.filter(u=>u.alive||u.kind!=='minion');
 }
 snapshot(team){const sources=team?this.visionSources(team):null,visible=this.units.filter(u=>this.visible(team,u,sources)),ids=new Set(visible.map(u=>u.id));return {time:this.t,winner:this.result,vision:sources||[],roster:this.players.map(p=>({id:p.id,team:p.team,hero:p.hero,name:p.name,level:p.level,gold:p.gold,kills:p.kills,deaths:p.deaths,assists:p.assists||0,alive:p.alive,connected:p.connected,bot:p.bot,cs:p.cs||0,summons:p.summons.slice(),items:p.items.slice()})),units:visible.map(u=>{const o={};for(const k of ['id','kind','inner','team','hero','name','bot','connected','x','z','face','hp','maxHp','mp','maxMp','alive','anim','level','xp','gold','kills','deaths','assists','items','skillLv','points','zlQCharges','skillCd','sumCd','healCd','buffs','shield','range','ad','armor','mr','as','haste','speed','respawn','role','camp','aiState','target','summons','anchor','recall','scales','passiveLv','cs','stun','brushRevealedUntil'])if(u[k]!==undefined)o[k]=u[k]&&typeof u[k]==='object'?clone(u[k]):u[k];return o;}),events:this.events.filter(e=>this.t-e.time<1.2&&(!team||e.type==='heroKill36'||e.type==='towerDestroyed'||(e.type==='gold'||e.type==='level'||e.type==='lastHit'||e.type==='xp'?e.team===team:(!e.from||ids.has(e.from))&&(!e.to||ids.has(e.to)))))};}
}
function validPoint(p,map){return p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<1000&&Math.abs(p.z)<1000&&(!map?.duel149h||duelPoint149h(p,map.duel149h));}
function lineDistance(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);}
class Navigator{
 constructor(solids,half,duel149h){this.s=solids;this.h=half;this.duel149h=duel149h&&Number.isFinite(duel149h.halfLength)&&duel149h.halfLength>3&&Number.isFinite(duel149h.halfWidth)&&duel149h.halfWidth>3?duel149h:null;this.step=2;this.n=Math.ceil(half*2/this.step)+1;this.block=new Uint8Array(this.n*this.n);this.grid=new Map();
  for(const s of solids){for(let x=Math.floor((s.x-s.r-2)/6);x<=Math.floor((s.x+s.r+2)/6);x++)for(let z=Math.floor((s.z-s.r-2)/6);z<=Math.floor((s.z+s.r+2)/6);z++){let k=x+','+z;if(!this.grid.has(k))this.grid.set(k,[]);this.grid.get(k).push(s);}}
  for(let i=0;i<this.block.length;i++){const p=this.point(i);this.block[i]=this.duel149h&&!this.inside149h(p.x,p.z)||this.near(p.x,p.z).some(s=>dist(s,p)<s.r+1.25)?1:0;}
 }
 inside149h(x,z){return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=this.h-3&&Math.abs(z)<=this.h-3&&duelPoint149h({x,z},this.duel149h,1.05);}
 clamp149h(x,z){x=clamp(x,-this.h+3,this.h-3);z=clamp(z,-this.h+3,this.h-3);if(this.duel149h){const b=this.duel149h;for(let i=0;i<8;i++){const u=clamp((x+z)/Math.SQRT2,-b.halfLength+1.05,b.halfLength-1.05),v=clamp((z-x)/Math.SQRT2,-b.halfWidth+1.05,b.halfWidth-1.05);x=clamp((u-v)/Math.SQRT2,-this.h+3,this.h-3);z=clamp((u+v)/Math.SQRT2,-this.h+3,this.h-3);}}return{x,z};}
 near(x,z){return this.grid.get(Math.floor(x/6)+','+Math.floor(z/6))||[];}
 resolve(x,z){const start=this.clamp149h(x,z);x=start.x;z=start.z;for(let j=0;j<3;j++){for(const s of this.near(x,z)){const d=Math.hypot(x-s.x,z-s.z),r=s.r+1.05;if(d<r){x=s.x+(d?(x-s.x)/d:1)*r;z=s.z+(d?(z-s.z)/d:0)*r;}}if(this.duel149h){const q=this.clamp149h(x,z);x=q.x;z=q.z;}}return{x,z};}
 point(i){return{x:(i%this.n)*this.step-this.h,z:Math.floor(i/this.n)*this.step-this.h};}
 cell(p){return clamp(Math.round((p.z+this.h)/this.step),0,this.n-1)*this.n+clamp(Math.round((p.x+this.h)/this.step),0,this.n-1);}
 path(a,b){if(this.duel149h)b=this.clamp149h(b.x,b.z);const start=this.cell(a);let end=this.cell(b);if(this.block[end]){const origin=end;let best=Infinity;for(let z=-4;z<=4;z++)for(let x=-4;x<=4;x++){let id=origin+z*this.n+x;if(id>=0&&id<this.block.length&&!this.block[id]&&dist(this.point(id),b)<best){best=dist(this.point(id),b);end=id;}}}
  const g=new Map([[start,0]]),prev=new Map(),open=[start],seen=new Set();let last=start,tries=0;
  while(open.length&&tries++<15000){let ix=0;for(let i=1;i<open.length;i++)if(g.get(open[i])+dist(this.point(open[i]),b)<g.get(open[ix])+dist(this.point(open[ix]),b))ix=i;let u=open.splice(ix,1)[0];if(u===end){last=u;break;}seen.add(u);
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[-1,1],[1,-1]]){const x=u%this.n+dx,z=Math.floor(u/this.n)+dz,v=z*this.n+x;if(x<1||x>=this.n-1||z<1||z>=this.n-1||this.block[v]||seen.has(v)||dx&&dz&&(this.block[u+dx]||this.block[u+dz*this.n]))continue;/*MAP28_NAV_EDGES*/if(this.walkLine24&&!this.walkLine24(u===start?a:this.point(u),this.point(v)))continue;const score=g.get(u)+Math.hypot(dx,dz)*this.step;if(!g.has(v)||score<g.get(v)){g.set(v,score);prev.set(v,u);if(!open.includes(v))open.push(v);}}
  }
  if(last===start)return[];let route=[];while(last!==start&&prev.has(last)){route.push(this.point(last));last=prev.get(last);}return route.reverse();
 }
}
/* v23 shared rules: used unchanged by the room server and offline practice. */
function install23(Match,Navigator){
 const P=Match.prototype,old={};for(const k of ['stats','skill','attack','tick','damage','heal','move','snapshot','intent','ai'])old[k]=P[k];
 const NEW=new Set(['mlynar','mon3tr','exusiai','dionysus','wang']),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),alive=u=>u&&u.alive,has=(p,k)=>p.items?.includes(k),cl=(x,a,b)=>Math.max(a,Math.min(b,x));
 P.state23=function(p){return p.v23||(p.v23={stacks:0,combat:-9,stackAt:0,q:6,qAt:0,fire:0,fireAt:-9,neuro:{},seq:0});};
 P.cool23=function(p,i){const defs={mlynar:[[9,6],[16.5,13],[40,30.5]],mon3tr:[[9,7],[20,16],[90,70]],exusiai:[[12,9],[18,14],[85,65]],dionysus:[[10,8],[18,14],[95,75]],wang:[[8,5],[1,1],[100,80]]},a=defs[p.hero][i],t=(Math.max(1,p.skillLv[i])-1)/(i===2?2:4);return(a[0]+(a[1]-a[0])*t)*100/(100+p.haste);};
 P.buff23=function(p,i,t,extra={}){return p.buffs[p.hero+i]={t,duration:t,slot:i,...extra};};
 P.end23=function(p,i){const refund=p.hero==='mlynar'&&i===1?(p.buffs.mlynar1?.refund36||0):0;delete p.buffs[p.hero+i];p.skillCd[i]=Math.max(0,this.cool23(p,i)-refund);if(p.hero==='mlynar'&&i===1&&p.alive)this.sound36(p,'m36End');};
 P.sound36=function(p,key){this.emit({type:'mlynarSound36',from:p.id,hero:p.hero,key,x:p.x,z:p.z});};
 P.cut36=function(p,i){if(!p.skillLv[i])return;if(i===1&&p.buffs.mlynar1)p.buffs.mlynar1.refund36=(p.buffs.mlynar1.refund36||0)+2;else p.skillCd[i]=Math.max(0,p.skillCd[i]-2);};
 P.hit36=function(p,u,n,magic,slot){const seq=this.eventSeq,shield=u.shield||0;this.damage(p,u,n,magic,false,slot);return (u.shield||0)<shield||this.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);};
 P.fx23=function(p,i,pt=p,type='skill',extra={}){try{if(!p||!this.emit)return;this.emit({type,from:p.id,hero:p.hero,slot:i,ox:p.x,oz:p.z,x:pt.x,z:pt.z,...extra});}catch(e){try{if(!this.__fxWarned23){this.__fxWarned23=1;console.warn('[ARK] 特效事件发送失败已忽略：',e&&e.message);}}catch(_){}}};
 P.cross38=function(p,from){if(D(p,from)<.1)return;const hit=this.enemies(p,Infinity,p,true).some(u=>['hero','minion','camp','crab'].includes(u.kind)&&lineDistance(u,from,p)<=2);if(hit){p.buffs.mlynarEmp38={t:5,duration:5};this.emit({type:'mlynarEmpower38',from:p.id,hero:p.hero,x:p.x,z:p.z});}};
 P.clearLine23=function(a,b){const n=Math.ceil(D(a,b)/.4);for(let j=1;j<n;j++){const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;if(this.nav.near(x,z).some(s=>Math.hypot(s.x-x,s.z-z)<s.r+.3))return false;}return true;};
 P.dash23=function(p,point,len,thin=false){const ds=this.state23(p);ds.attackSeq=(ds.attackSeq||0)+1;let d=D(p,point)||1,start={x:p.x,z:p.z},end=start,blocked=0;len=Math.min(len,d);for(let t=.15;t<=len+.15;t+=.15){const k=Math.min(t,len),q={x:start.x+(point.x-start.x)/d*k,z:start.z+(point.z-start.z)/d*k};if(!this.nav.inside149h(q.x,q.z))break;const hits=this.nav.near(q.x,q.z).filter(s=>D(s,q)<s.r+1.05);if(hits.length){if(p.hero==='mlynar')continue;blocked+=.15;if(!thin||blocked>2.5||hits.some(s=>s.boss))break;}else{end=q;blocked=0;}}p.x=end.x;p.z=end.z;return start;};
 P.stats=function(p){old.stats.call(this,p);if(p.debug23){const dbg=p.debug23;for(const id of p.items){const it=this.c.items.find(v=>v.id===id);if(!it)continue;const v=it.stats||it;for(const[k,to]of [['hp','maxHp'],['mp','maxMp'],['ad','ad'],['armor','armor'],['mr','mr'],['ms','speed'],['haste','haste']])p[to]+=(v[k]||0)*((dbg.item??1)*(dbg['item.'+k]??1)-1);}}const s=this.state23(p);if(p.hero==='mlynar'){const v41=Math.max(0,s.stacks*(.01+.001*(p.passiveLv||0)));if(v41>0){p.maxHp=Math.round(p.maxHp*(1+v41));p.hp=Math.min(p.hp,p.maxHp);p.armor+=Math.round(p.armor*v41);p.mr+=Math.round(p.mr*v41);}if(p.buffs.mlynar2){p.ad*=1+(1.65+.2*(p.skillLv[2]-1))-(p.buffs.mlynar2.lost||0);}else{const amount=s.stacks*(.02+.002*(p.passiveLv||0));p.ad*=1+Math.max(0,amount);}}if(p.buffs.coop23)p.as*=1+(p.buffs.coop23.rate||.08);if(p.buffs.exusiai0)p.as*=1+(p.buffs.exusiai0.qAs23||0);if(p.buffs.exusiai1){p.as*=1.15+.025*(p.skillLv[1]-1);const sv53=p.buffs.exusiai1.stealSrc;if(sv53){const vv53=this.players.find(t=>t.id===sv53);if(this.exuStealValid169(p,vv53,p.buffs.exusiai1)){const lv53=Math.max(1,p.skillLv[1]);p.ad+=vv53.ad*(.06+.02*(lv53-1));}}}if(p.buffs.reconstruct23)p.ad*=1.05;if(p.buffs.diffusion23)p.haste+=15;if(p.buffs.mlynar2)p.as*=1.10;if(p.buffs.boss23){p.ad*=1.08;p.armor+=12;p.mr+=12;}p.atkCd=1/Math.max(.25,p.as);if(p.buffs.mlynar2)p.range=this.range149k(p,14);else if(p.buffs.mon3tr2)p.range=this.range149k(p,6);else if(p.buffs.exusiai2)p.range=this.range149k(p,17);};
 P.control23=function(u,kind,t){let mult=u.buffs?.tenacity23?.t>0?.8:1;u[kind]=Math.max(u[kind]||0,t*mult);if(kind==='stun')this.state23(u).stunSeen=u.stun;this.cancelRecall(u,'控制中断');};
 P.support23=function(p,u,amount){if(amount<=0||p===u||u.kind!=='hero')return;const s=this.state23(p);if(has(p,'relic_selfmed23')&&this.t-(s.manaAt??-99)>=3){s.manaAt=this.t;p.mp=Math.min(p.maxMp,p.mp+p.maxMp*.02);}if(has(p,'relic_resist23')&&this.t-(u.resistAt23??-99)>=6){u.resistAt23=this.t;u.buffs.tenacity23={t:2};}};
 P.heal=function(p,n,source=p,kind='ability'){const amount=old.heal.call(this,p,n,source,kind);if(kind==='ability'&&source)this.support23(source,p,amount);return amount;};
 P.shield23=function(p,u,n,t){const gain=Math.max(0,n-(u.shield||0));u.shield=Math.max(n,u.shield||0);u.buffs.shield={t};this.support23(p,u,gain);};
 P.neuro23=function(p,u,n,landed154=false){if(!landed154||!p||!u||u.team===p.team||!Number.isFinite(n)||n<=0||['tower','base','construct'].includes(u.kind))return;const s=this.state23(p),v=s.neuro[u.id]||(s.neuro[u.id]={n:0,last:0,immune:0});if(this.t<v.immune)return;v.n+=n;v.last=this.t;if(v.n>=100){v.n=0;v.immune=this.t+8;this.extra23=true;try{this.damage(p,u,40+8*(p.passiveLv||0)+this.artsPower160(p)*.3,true,false,3);}finally{this.extra23=false;}if(u.kind==='hero')this.control23(u,'stun',.5);this.fx23(p,2,u,'v23burst');}};
 /* v49 前置防御塔机制：按"距己方基地的距离"由外向内逐座解锁 */
function gD41(t,b){return Math.hypot(t.x-b.x,t.z-b.z);}
function gBase41(u,map){try{return (u.team==="A")?map.allyBase:map.enemyBase;}catch(e){return {x:0,z:0};}}
function gate41(u,units,map){
 if(!u||!units||!map)return false;
 var i,q,sib,far;
 if(u.kind==="base"){
  if(map.mode==='duel'||map.teamSize===1)return units.some(q=>q&&q.alive&&q.kind==='tower'&&q.team===u.team);
  for(i=0;i<units.length;i++){q=units[i];
   if(!q||!q.alive||q.kind!=="tower"||q.team!==u.team)continue;
   sib=[];for(var j=0;j<units.length;j++){var w=units[j];if(w&&w.kind==="tower"&&w.team===q.team&&w.lane===q.lane)sib.push(w);}
   if(sib.length<2)continue;
   var b=gBase41(q,map);
   far=sib.slice().sort(function(a,c){return gD41(c,b)-gD41(a,b);})[0];
   if(far&&far.id===q.id)return true;}
  return false;}
 if(u.kind!=="tower")return false;
 sib=[];for(i=0;i<units.length;i++){q=units[i];
  if(q&&q.kind==="tower"&&q.team===u.team&&q.lane===u.lane)sib.push(q);}
 if(sib.length<2)return false;
 var base=gBase41(u,map),self=gD41(u,base);
 for(i=0;i<sib.length;i++){q=sib[i];
  if(q.id===u.id)continue;
  if(q.alive&&gD41(q,base)>self+1e-6)return true;}
 return false;}
P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false){if(!alive(u)||(!alive(p)&&!this.itemProcDepth160&&!(this.kaltsitReconstructSource201===p&&p?.kaltsitPet201&&p.kaltsitRemoved201)&&!(p?.hero==='cqbw'&&this.cqbwDirect1514?.posthumous)))return;if((u.kind==="tower"||u.kind==="base")&&gate41(u,this.units,this.map))return;/* v52 技能对建筑减伤：普攻不受影响 */if(slot!==null&&(u.kind==="tower"||u.kind==="base"))n*=.55;const before=u.hp,activeSlots=NEW.has(u.hero)?[0,1,2].filter(i=>u.buffs?.[u.hero+i]):[];if(u.kind==='construct'){if(u.team===p.team)return;if(u.chess23)return;u.hp=Math.max(0,u.hp-n);u.alive=u.hp>0;return;}
  old.damage.call(this,p,u,n,magic,trueDmg,slot,fixed);if(!u.alive)for(const i of activeSlots)u.skillCd[i]=Math.max(u.skillCd[i],this.cool23(u,i));if(before<=u.hp)return;const s=this.state23(p);if(p.kind==='hero'&&u.kind==='hero'){s.combat=this.t;this.state23(u).combat=this.t;}
  if(!u.alive&&u.boss23&&!u.epic163){u.respawn=180;for(const h of this.players.filter(h=>h.team===p.team)){h.buffs.boss23={t:90};this.credit(h,120,u);h.xp+=180;this.levelUp(h);}this.emit({type:'objective23',team:p.team,x:u.x,z:u.z,name:u.name});}
  if(!u.alive&&slot===2&&p.buffs?.mlynar2){const b41=p.buffs.mlynar2;b41.lost=(b41.lost||0)+.1;const nd41=Math.min(17,(b41.duration||12)+1);if(nd41>(b41.duration||12)){b41.duration=nd41;b41.t=Math.min(nd41,b41.t+1);}}
  if(this.extra23)return;this.extra23=true;try{
   if(p.kind==='hero'&&has(p,'relic_scratch23')&&slot!==null&&slot<3&&!['tower','base'].includes(u.kind)){s.scratch=s.scratch||{};if(this.t-(s.scratch[u.id]??-99)>=1.5){s.scratch[u.id]=this.t;this.damage(p,u,Math.min(before*.015,u.kind==='hero'?Infinity:u.kind==='minion'?25:60),true,false,3);}}
   if(u.kind==='hero'&&p.kind==='hero'&&(slot===null||p.basic23)&&has(u,'relic_spike23')){const z=this.state23(u);z.spikes=z.spikes||{};if(this.t-(z.spikes[p.id]??-99)>=1){z.spikes[p.id]=this.t;const b=this.base149k(u),base=b.armor+(u.level-1)*b.armorPer;this.damage(u,p,12+Math.max(0,u.armor-base)*.1,true,false,3);}}
   if(u.kind==='hero'&&slot!==null&&slot<3&&has(p,'relic_diffuse23')){const cast=slot+':'+s.seq;if(s.multiCast!==cast){s.multiCast=cast;s.multi={};}s.multi=s.multi||{};s.multi[u.id]=this.t;for(const id in s.multi)if(this.t-s.multi[id]>1)delete s.multi[id];if(Object.keys(s.multi).length>=2&&this.t-(s.diffuseAt??-99)>=12){s.diffuseAt=this.t;p.buffs.diffusion23={t:4};s.multi={};}}
   if((slot===null||p.basic23)&&u.kind!=='tower'&&u.kind!=='base')for(const m of this.players.filter(v=>v.team===p.team&&v.buffs?.mlynar2&&D(v,u)<=14&&v.hero==='mlynar'&&['mlynar','bibeak','nearl','whislash','blemishine'].includes(p.hero)))this.damage(m,u,m.ad*(.08+.02*(m.skillLv[2]-1)),false,true,3);
  }finally{this.extra23=false;}
 };
 P.construct23=function(p,point,chess){const q=this.nav.resolve(point.x,point.z),o=this.add({id:'v23c'+ ++this.seq,kind:'construct',team:p.team,owner:p.id,sourceSlot149k:this.context149k?.id===p.id?this.context149k.slot:0,x:q.x,z:q.z,maxHp:chess?0:p.maxHp*.25,armor:0,mr:0,ad:0,range:0,chess23:chess,created23:this.t,expires23:this.t+(chess?30:10),armed23:this.t+.7,noBar23:chess?1:0,radius23:chess?4:0});if(chess)o.hp=0;return o;};
 P.pieces23=function(p){return this.units.filter(u=>u.alive&&u.owner===p.id&&u.chess23);};
 P.links23=function(p){const a=this.pieces23(p),out=[];for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){const d=D(a[i],a[j]);if(d>=3&&d<=9&&this.clearLine23(a[i],a[j]))out.push([a[i],a[j]]);}return out;};
 P.skill=function(p,i,point){/* JIAN193_SKILL_DISPATCH */if(p?.hero==='jian'&&this.jianSkill193)return this.jianSkill193(p,i,point);/* THERESIS_SKILL_DISPATCH */if(p?.hero==='theresis'&&this.theresisSkill)return this.theresisSkill(p,i,point);/* TEXAS193_SKILL_DISPATCH */if(p?.hero==='texas2'&&this.texasSkill193)return this.texasSkill193(p,i,point);if(p?.hero==='mon3tr'&&this.mon3trSkill170)return this.mon3trSkill170(p,i,point);if((p?.hero==='nearl2'||p?.hero==='wang')&&this.operatorSkill167)return this.operatorSkill167(p,i,point);if(!NEW.has(p.hero)){this.state23(p).seq++;return old.skill.call(this,p,i,point);}if(!Number.isInteger(i)||i<0||i>2||!p.alive||p.stun>0||!p.skillLv[i])return false;const s=this.state23(p),key=p.hero+i,b=p.buffs[key],sk=this.c.heroes[p.hero].skills[i];point=point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?point:p;const r=sk.range||p.range,d=D(p,point)||1,pt={x:p.x+(point.x-p.x)/d*Math.min(d,r),z:p.z+(point.z-p.z)/d*Math.min(d,r)},rank=p.skillLv[i],ad=this.artsPower160(p);
  if(p.hero==='mlynar'&&i===1&&b){if(this.t-b.at<.5)return false;this.fx23(p,i,pt);const from38=this.dash23(p,pt,4,true);this.cross38(p,from38);this.end23(p,1);return true;}
  if(p.hero==='mon3tr'&&i===2&&b){this.return23(p);return true;}
  if(p.hero==='mon3tr'&&p.buffs.mon3tr2&&i!==2)return false;
  if(p.hero==='mon3tr'&&i===1&&b){if(b.overload)return false;b.overload=true;b.overUntil=this.t+4;const body149i=this.units.find(u=>u.id===b.entity),anchor149i=body149i||b.m3FxAnchor149i||p;this.fx23(p,i,anchor149i,'skill',{m3FxStage149i:'overload',m3Token149i:b.entity});return true;}
  
  if(p.hero==='mon3tr'&&p.buffs.mon3tr2)return false;
  if(p.hero==='wang'&&i===0){if(this.t-(s.placeAt??-99)<.8||(!p.buffs.wang2?.charges&&s.q<=0))return false;}else if(p.hero==='dionysus'&&i===0&&p.dioRecast51>0){}else if(p.hero==='exusiai'&&i===0&&!p.buffs.exusiai0&&p.skillCd[0]<=0){}else if(p.skillCd[i]>0||b)return false;
  if(p.mp<sk.mana)return false;
  let target;if(p.hero==='mon3tr'&&i===0){target=this.players.filter(u=>u.team===p.team&&u.alive&&D(p,u)<=13).sort((a,b)=>D(a,point)-D(b,point))[0];if(!target)return false;}
  if(p.hero==='mon3tr'&&i===2){target=this.units.find(u=>u.alive&&u.owner===p.id&&!u.chess23);if(!target||D(p,target)>18)return false;}
  if(p.hero==='wang'&&i===1){const in51=this.pieces23(p).filter(u=>D(u,pt)<=4);if(!in51.length)return false;target=in51[0];}
  p.mp-=sk.mana;p.skillCd[i]=this.cool23(p,i);s.seq++;if(p.hero==='mon3tr'&&i===2)this.fx23(p,i,p,'skill',{m3FxStage149i:'begin',m3Token149i:target.id,m3Dest149i:{x:target.x,z:target.z}});else this.fx23(p,i,pt);p.anim='attack';p.animUntil=this.t+.35;this.cancelRecall(p,'施法');
  if(p.hero==='mlynar'){
   if(i===0){const from=this.dash23(p,pt,6);let hit=false;for(const u of this.enemies(p,Infinity,p,true))if(lineDistance(u,from,p)<=2){const landed=this.hit36(p,u,55+25*(rank-1)+ad*.95,false,0);if(landed&&!['tower','base','construct'].includes(u.kind)){if(['hero','minion','camp','crab'].includes(u.kind))hit=true;this.control23(u,'stun',.5);}if(landed&&u.kind==='hero')p.buffs.sprint23={t:1};}if(hit)this.cut36(p,1);}
   if(i===1){const from38=this.dash23(p,pt,4,true);this.cross38(p,from38);this.buff23(p,1,3,{at:this.t});p.buffs.double23={t:3};p.skillCd[1]=0;}
   if(i===2){this.buff23(p,2,12,{lost:0,rCap41:17});p.skillCd[2]=0;}
  }else if(p.hero==='mon3tr'){
   if(i===0){const seen=new Set(),body=this.units.find(u=>u.owner===p.id&&u.alive&&!u.chess23),boost=p.buffs.mon3tr1?.overUntil>this.t?1.2:1;let cur=target,n=(75+32*(rank-1)+ad*.75),extra=false;for(let j=0;j<(extra?4:3);j++){if(!cur)break;seen.add(cur.id);this.heal(cur,n,p);cur.buffs.coop23={t:3,rate:.15+.01*(p.passiveLv||0)};p.buffs.coop23={t:3,rate:.15+.01*(p.passiveLv||0)};this.fx23(p,0,cur,'v23heal');const via=body&&!extra&&D(cur,body)<=7;if(via){extra=true;n*=boost;this.heal(body,n,p);}const at=via?body:cur;cur=this.players.filter(u=>u.team===p.team&&u.alive&&!seen.has(u.id)&&D(at,u)<=7).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(!via)n*=.75;}}
   if(i===1){for(const u of this.units.filter(u=>u.owner===p.id&&!u.chess23))u.alive=false;const c=this.construct23(p,pt,false);this.buff23(p,1,10,{entity:c.id,m3FxAnchor149i:{x:c.x,z:c.z}});p.buffs.m3Regen41={t:10,dur:10,acc:0};}
   if(i===2){const back={x:p.x,z:p.z},dest={x:target.x,z:target.z};this.pending13.push({at:this.t+.45,run:()=>{if(!p.alive||p.stun>0||!target.alive)return;const q=this.nav.resolve(dest.x,dest.z);p.x=q.x;p.z=q.z;this.buff23(p,2,15,{back});p.skillCd[2]=0;this.grantM3Shield149w(p);this.fx23(p,2,p,'skill',{m3FxStage149i:'arrive',m3Token149i:target.id});}});}
  }else if(p.hero==='exusiai'){
   if(i===0){if(p.buffs.exusiai0)return false;let _dpt=point;if(!_dpt||D(p,_dpt)<0.6){_dpt={x:p.x+(p.face>=0?1:-1)*5,z:p.z};}this.dash23(p,_dpt,5);if(!p.buffs.exusiai2)this.buff23(p,0,7,{charges:6,maxCharges:6,qAs23:.25});p.skillCd[0]=this.cool23(p,0);}
   if(i===1){const al51=this.players.filter(u=>u!==p&&u.team===p.team&&u.alive&&D(p,u)<=12).sort((a,b)=>D(a,point)-D(b,point))[0];const en51=(!al51)?this.players.filter(u=>u.team!==p.team&&u.alive&&D(p,u)<=12).sort((a,b)=>D(a,point)-D(b,point))[0]:null;target=al51||null;const n=68+26*(rank-1)+ad*.40;this.shield23(p,p,n,5);if(al51){this.shield23(p,al51,n,5);al51.buffs.coop23={t:5,rate:.08};}const link169=this.buff23(p,1,5,{target:target?.id,stealSrc:en51?en51.id:null,stealToken169:s.seq,until169:this.t+5,botSource169:!!p.bot,botTarget169:!!en51?.bot});if(en51)this.applyExuSteal169(p,en51,link169);}
   if(i===2){this.dash23(p,point,5);this.buff23(p,2,20,{charges:15,maxCharges:15});p.skillCd[2]=0;}
  }else if(p.hero==='dionysus'){
   if(i===0){
    const round1511=Math.min(3,Math.max(1,p.dioRecast51>0?p.dioRecast51:1)),life1511=p.dioLife1511||0;
    p.dioRecast51=0;p.dioRound1511=round1511;p.skillCd[0]=this.cool23(p,0);
    const src={x:p.x,z:p.z},aim1511={x:pt.x-src.x,z:pt.z-src.z},aimLen1511=Math.hypot(aim1511.x,aim1511.z),dx1511=aimLen1511>1e-8?aim1511.x/aimLen1511:(p.face>=0?1:-1),dz1511=aimLen1511>1e-8?aim1511.z/aimLen1511:0,end1511={x:src.x+dx1511*r,z:src.z+dz1511*r},hits={},base51=20+10*(rank-1)+ad*.4,cast51=(seg)=>{
     if(!p.alive||(p.dioLife1511||0)!==life1511)return;
     const hit51={n:0,hero:0};this.fx23(p,0,end1511,'v23wave',{ox:src.x,oz:src.z,round1511,pulse1511:seg});
     for(const u of this.enemies(p,Infinity,p,true)){
      const along1511=(u.x-src.x)*dx1511+(u.z-src.z)*dz1511;if(along1511<0||along1511>r||lineDistance(u,src,end1511)>1.9)continue;
      if(!this.hit36(p,u,base51*(round1511===1?1:.5),true,0))continue;
      this.neuro23(p,u,15,true);if(u.kind==='hero'){if(hits[u.id])this.control23(u,'root23',.6);hits[u.id]=1;hit51.n++;hit51.hero++;}
     }
     // Retain the old first-pulse hero-hit condition and mana refund for each unlocked follow-up.
     if(seg===1&&round1511<3&&hit51.hero>0&&p.alive){p.dioRecast51=round1511+1;p.skillCd[0]=0;p.mp=Math.min(p.maxMp,p.mp+sk.mana);}
    };
    cast51(1);this.pending13.push({at:this.t+.2,run:()=>cast51(2)});
   }
   else{this.fields23=this.fields23||[];this.fields23.push({owner:p.id,i,x:pt.x,z:pt.z,r:i===1?11.5:18,start:this.t+.6,end:this.t+(i===1?4.05:6.6),next:this.t+.6,rank,ad});}
  }else if(p.hero==='wang'){
   if(i===0){s.placeAt=this.t;s.q--;if(!s.qAt)s.qAt=this.t+this.cool23(p,0);this.construct23(p,pt,true);const pcs=this.pieces23(p).filter(u=>!u.rChess1511);while(pcs.length>6)pcs.shift().alive=false;p.skillCd[0]=0;}
   if(i===1){
    const nodes=this.pieces23(p).filter(u=>D(u,pt)<=4),chosen=new Set(nodes),edges=this.links23(p).filter(edge=>edge.every(u=>chosen.has(u))),boostR1511=p.buffs.wang2?1+([.22,.33,.55][p.skillLv[2]-1]||0):1;
    nodes.forEach(u=>u.alive=false);
    for(const u of this.enemies(p,Infinity,p,true)){
     let n=edges.filter(([a,b])=>lineDistance(u,a,b)<1.9).length;
     const linked154=n>0||nodes.some(a=>D(a,u)<4&&edges.some(e=>e.includes(a))),boost154=linked154?1.05+.01*(p.passiveLv||0):1;
     if(!n&&nodes.some(a=>D(a,u)<4))n=1;
     if(n){const hit1511=(70+30*(rank-1)+ad)*boost154*Math.min(1.5,1+(n-1)*.25)*boostR1511;
      this.damage(p,u,hit1511,true,false,1);this.damage(p,u,hit1511*.5,true,false,1);u.slow=Math.max(u.slow||0,1);u.slowPct23=.30;}
    }
    for(const node of nodes)this.fx23(p,1,node,'v30detonate');for(const [a,b]of edges)this.fx23(p,1,b,'v23link',{ox:a.x,oz:a.z});
   }
   if(i===2){
    this.buff23(p,2,11,{charges:0,maxCharges:0});p.skillCd[2]=0;
    const rr51=Math.max(4,p.range||12);
    for(let k51=0;k51<22;k51++){const a51=Math.random()*Math.PI*2,r51=Math.sqrt(Math.random())*rr51,u=this.construct23(p,{x:pt.x+Math.cos(a51)*r51,z:pt.z+Math.sin(a51)*r51},true);u.rChess1511=true;}
    const all1511=this.pieces23(p);while(all1511.length>96)all1511.shift().alive=false;
    for(const u51 of this.enemies(p,rr51,pt,true)){u51.slow=Math.max(u51.slow||0,2);u51.slowPct23=.35;this.recordHeroDebuff170(p,u51,2,.35);}this.fx23(p,2,pt);
   }
  }
  return true;
 };
 P.return23=function(p){const b=p.buffs.mon3tr2;if(!b)return;if(p.alive){const q=this.nav.resolve(b.back.x,b.back.z);p.x=q.x;p.z=q.z;this.fx23(p,2,p,'skill',{m3FxStage149i:'return'});}this.end23(p,2);};
 P.fire23=function(p,u){for(const h of this.players.filter(h=>h.alive&&h.hero==='exusiai'&&h.team===p.team&&D(h,p)<=14)){const s=this.state23(h);if(this.t-s.fireAt<1||u.kind!=='hero')continue;s.fireAt=this.t;s.fire++;if(s.fire>=4){s.fire=0;const at={x:u.x,z:u.z};this.fx23(h,2,at,'v23bomb');this.pending13.push({at:this.t+.45,run:()=>{if(!h.alive)return;this.area(h,at,3,h.ad*(.35+.03*(h.passiveLv||0)),false,3);this.heal(h,h.maxHp*.015,h);}});}}};
 /* v51 M3 平A治疗：独立于敌人检测，可治疗血量最低的队友（90% 攻击力） */
function m3Heal41(p){
 if(this.attackMovementBlocked153?.(p))return false;
 try{
 if(!p||p.hero!=="mon3tr"||!p.alive||p.stun>0)return false;
 if(p.cd>0||p.buffs&&p.buffs.mon3tr2)return false;
 var r=(p.range||6)+2,best=null,bestR=2;
 for(var i=0;i<this.players.length;i++){var v=this.players[i];
  if(!v||v===p||v.team!==p.team||!v.alive)continue;
  if(D(p,v)>r)continue;
  var ratio=v.hp/Math.max(1,v.maxHp);
  if(ratio>=.999)continue;
  if(ratio<bestR){bestR=ratio;best=v;}}
 if(!best)return false;
 var hv=Math.round(p.ad*1.3);if(hv<=0)return false;
 p.cd=p.atkCd;p.anim="attack";p.animUntil=this.t+.4;this.startAttackMovement153?.(p,p.cd);
 if(Math.abs(best.z-p.z)>.03)p.face=best.z>=p.z?1:-1;
 var h0=best.hp;best.hp=Math.min(best.maxHp,best.hp+hv);
 try{if(this.emit)this.emit({type:"heal",x:best.x,z:best.z,n:Math.round(best.hp-h0),to:best.id,team:best.team});}catch(e){}
 try{if(this.fx23)this.fx23(p,0,best,"v23heal",{attackBasic153:true,attackDuration153:p.attackDuration153,attackMoveUntil153:p.attackMoveUntil153});}catch(e){}
 return true;
 }catch(e){try{console.warn("[ARK] M3治疗异常已忽略",e&&e.message);}catch(_){}return false;}}
Match.prototype.m3Heal41=function(p){return m3Heal41.call(this,p);};
P.attack=function(p,u){if(p?.hero==='mon3tr'&&this.mon3trAttack170)return this.mon3trAttack170(p,u);if(p?.hero==='nearl2'&&this.nearlAttack167)return this.nearlAttack167(p,u);if(!NEW.has(p.hero)){const ammo=Object.values(p.buffs||{}).some(b=>b.charges>0),before=u?.hp;old.attack.call(this,p,u);if(ammo&&u?.hp<before)this.fire23(p,u);return;}
  if(!p.alive||p.cd>0||p.stun>0)return;if(p.hero==="mon3tr"){let h=false;try{h=!!m3Heal41.call(this,p);}catch(e){h=false;try{console.warn("[ARK] M3治疗调用异常已忽略",e&&e.message);}catch(_){}}if(h)return;}if(!u?.alive||p.team===u.team||u.chess23||!this.visible(p.team,u)||D(p,u)>p.range+1)return;let n=this.artsAttack160(p),magic=['mon3tr','dionysus','wang'].includes(p.hero),slot=null,count=1,empowered36=false,refund169=false;const s=this.state23(p),b=p.buffs;p.cd=p.atkCd;p.anim='attack';p.animUntil=this.t+.4;const attackLife199=p.deaths||0,proc38=p.hero==='mlynar'?p.buffs.mlynarEmp38:null,procAD38=p.ad;if(Math.abs(u.z-p.z)>.03)p.face=u.z>=p.z?1:-1;
  if(b.mlynar2){slot=2;n*=1.28+.19*(p.skillLv[2]-1);p.cd=Math.max(.9,p.cd);this.sound36(p,'m36Wave');}else if(b.double23){n*=1.5+.1*(p.skillLv[1]-1);delete b.double23;count=2;empowered36=true;this.sound36(p,'m36Double');}
  if(p.hero==='mon3tr'){if(b.mon3tr2){magic=false;slot=2;}else n*=.75;}
  if(p.hero==='exusiai'){if(b.exusiai2){slot=2;count=5;n*=.35+.04*(p.skillLv[2]-1);if(this.consumeAmmo149m(p,2,1,b.exusiai2)<=0)this.end23(p,2);p.cd=Math.max(.9,p.cd);}else if(b.exusiai0){slot=0;n=18+8*(p.skillLv[0]-1)+1.15*p.ad;const hq51=this.heal(p,p.maxHp*.06,p);if(hq51>0)this.emit({type:'exusiaiAmmoHeal51',from:p.id,x:p.x,z:p.z,n:Math.round(hq51)});const aoe51=p.ad*(.3+.1*(Math.max(1,p.skillLv[0])-1)),at51={x:u.x,z:u.z};if(this.t!=null)this.pending13.push({at:this.t+.06,run:()=>{if(!p.alive)return;this.area(p,at51,2.5,aoe51,false,0);}});if(this.consumeAmmo149m(p,0,1,b.exusiai0)<=0)this.end23(p,0);}}
  this.fx23(p,slot??-1,u,'attack',{to:u.id,empowered:slot!==null,hits:count,flight40:p.range>9?Math.max(.08,D(p,u)/55):.08});
  const targets=b.mlynar2?[u,...this.enemies(p,14).filter(v=>v!==u)].slice(0,5):(b.logos2?[u,...this.enemies(p,14).filter(v=>v!==u)].slice(0,4):[u]),from={x:p.x,z:p.z};for(const v of targets){if(v!==u)this.fx23(p,slot??-1,v,'attack',{to:v.id,empowered:true,hits:1,silent:true});const travel=p.range>9?Math.max(.08,D(p,v)/55):.08;this.pending13.push({at:this.t+travel,flying195:p.range>9?this.projectileMeta195(p,v,travel):null,run:()=>{if(!v.alive||!p.alive||(p.deaths||0)!==attackLife199)return;const saved=p.visualSlot13,was=v.hp,shield154=v.shield||0,hitSeq154=this.eventSeq||0;p.visualSlot13=slot;p.basic23=true;try{const landed36=this.hit36(p,v,n*(p.hero==='exusiai'?count:1),magic,slot);if(landed36&&p.hero==='mlynar'){if(empowered36&&!refund169&&v===u&&['hero','minion','camp','crab'].includes(v.kind)){refund169=true;this.cut36(p,0);}if(p.alive&&v===u&&proc38&&p.buffs.mlynarEmp38===proc38&&!['tower','base','construct'].includes(v.kind)){delete p.buffs.mlynarEmp38;const extra38=this.extra23;this.extra23=true;try{this.damage(p,v,procAD38*.15,false,true,3,false,1);}finally{this.extra23=extra38;}const healed38=this.heal(p,procAD38*1.2,p,'ability',1);this.emit({type:'mlynarEmpowerHit38',from:p.id,hero:p.hero,to:v.id,x:v.x,z:v.z,heal:Math.round(healed38||0)});}if(slot===null&&!empowered36)this.sound36(p,'m36Basic');}}finally{p.basic23=false;p.visualSlot13=saved;}if(v.hp<was&&p.items.includes('relic_blood')&&this.t-(p.relicAt13??-99)>=.8&&!['tower','base'].includes(v.kind)){p.relicAt13=this.t;p.skillCd[0]=Math.max(0,p.skillCd[0]-.35);p.skillCd[1]=Math.max(0,p.skillCd[1]-.35);}const realHit154=v.hp<was||(v.shield||0)<shield154||this.events.some(e=>e.id>hitSeq154&&e.type==='hit'&&e.from===p.id&&e.to===v.id&&e.n>0);if(p.hero==='dionysus'&&realHit154)this.neuro23(p,v,10,true);if(p.hero==='mon3tr'&&b.mon3tr2&&realHit154){try{const sl41=Math.max(1,(p.skillLv&&p.skillLv[2])||1);this.damage(p,v,p.ad*(1.3+.2*(sl41-1)),false,true,3,false,2);const hr41=sl41>=3?.35:sl41===2?.30:.35;if(this.t-(s.healAt??-99)>=1){s.healAt=this.t;if(p.hp<p.maxHp)this.heal(p,p.ad*hr41,p,'ability',2);}}catch(e){}}if(p.hero==='exusiai'&&slot!==null)this.fire23(p,v);}});}
 };
 P.move=function(p,x,z,dt,speed){if(p.root23>0)return false;if(p.charm23?.t>0){const g=p.charm23;return old.move.call(this,p,g.x,g.z,dt,speed);}const factor=p.slow>0&&p.slowPct23!=null?(1-p.slowPct23)/.6:1;return old.move.call(this,p,x,z,dt,(speed||p.speed||7)*(p.buffs?.sprint23?1.15:1)*factor);};
 P.tick=function(dt=.05){if(this.result)return;if(!this.init23){this.init23=true;for(const o of this.map.objectives||[]){const u=this.add({id:o.id,kind:'camp',camp:o.kind||'golem',boss23:true,name:o.name,team:'N',x:o.x,z:o.z,home:{x:o.x,z:o.z},maxHp:o.hp||7000,ad:120,armor:65,mr:45,gold:180,range:7,atkCd:1.6,cd:0,speed:5,respawn:0});}}
  for(const p of this.players){const s=this.state23(p);if(!(p.slow>0))delete p.slowPct23;p.root23=Math.max(0,(p.root23||0)-dt);if(p.charm23){p.charm23.t-=dt;if(p.charm23.t<=0)p.charm23=null;}
   if(!p.alive){s.stacks=0;if(p.hero==='wang'){s.q=6;s.qAt=0;}for(const u of this.units.filter(u=>u.owner===p.id&&u.kind!=='sentry'&&!u.wangPiece167))u.alive=false;continue;}
   if(p.hero==='mlynar'&&!p.buffs.mlynar2&&this.t-s.combat>=4&&this.t-s.stackAt>=1){s.stackAt=this.t;s.stacks=Math.min(12,s.stacks+1);}
   if(p.hero==='wang'&&!this.c.heroes.wang.mechanics167&&s.q<6&&s.qAt&&this.t>=s.qAt){s.q++;s.qAt=s.q<6?this.t+this.cool23(p,0):0;}
   if(p.hero==='mon3tr'&&p.buffs.m3Regen41){const rg=p.buffs.m3Regen41;rg.acc=(rg.acc||0)+dt;if(rg.acc>=1){rg.acc-=1;for(const hh of this.players.filter(v=>v.alive&&v.team===p.team&&(v===p||D(p,v)<=8))){const hv=Math.round(this.amount149k(p,1,'heal',hh.maxHp*.02));if(hv>0&&hh.hp<hh.maxHp){const h0=hh.hp;hh.hp=Math.min(hh.maxHp,hh.hp+hv);this.emit({type:'heal',x:hh.x,z:hh.z,n:Math.round(hh.hp-h0),to:hh.id,team:hh.team});}}}if(p.buffs.m3Regen41.t<=0)delete p.buffs.m3Regen41;}
   for(const i of [0,1,2]){const b=p.buffs[p.hero+i];if(!b||b.t>dt)continue;if(p.hero==='mon3tr'&&i===2)this.return23(p);else if(p.hero==='mlynar'&&i>=1||p.hero==='exusiai'&&(i===0||i===2)||p.hero==='wang'&&i===2){this.end23(p,i);if(p.hero==='mlynar'&&i===2)s.stacks=0;}}
   /* Mon3tr170 blood loss is authoritative in its own protocol tick. */
   if(p.buffs.exusiai1){const link169=p.buffs.exusiai1,ss51=link169.stealSrc;if(ss51){const v=this.players.find(t=>t.id===ss51);if(!this.exuStealValid169(p,v,link169))this.clearExuSteal169(p,link169);}if(link169.target){const u=this.players.find(u=>u.id===link169.target);if(!u||D(p,u)>18){s.far=(s.far||0)+dt;if(s.far>=1){if(u)delete u.buffs.coop23;delete p.buffs.exusiai1;}}else s.far=0;}}
   for(const v of Object.values(s.neuro))if(this.t-v.last>3)v.n=Math.max(0,v.n-20*dt);
   this.stats(p);
  }
  for(const u of this.units.filter(u=>u.kind==='construct'&&u.alive)){if(this.t>=u.expires23){u.alive=false;continue;}const p=this.players.find(p=>p.id===u.owner);if(!p?.alive){u.alive=false;continue;}if(!u.chess23){if(!u.mon3trBody170)for(const h of this.friends(p,Infinity).filter(h=>D(h,u)<=7))h.buffs.reconstruct23={t:.15};}else this.wangAura1511(p,u);}
  for(const p of this.players.filter(p=>p.hero==='wang')){const a=this.pieces23(p).filter(u=>!u.rChess1511&&!u.wangPiece167);while(a.length>6)a.shift().alive=false;}
  for(const f of this.fields23||[]){if(this.t+1e-8<f.next||f.next>=f.end-1e-8)continue;f.next+=1;const p=this.players.find(p=>p.id===f.owner);if(!p?.alive||f.life1511!==(p.dioLife1511||0)){f.end=0;continue;}this.fx23(p,f.i,f,'v23field',{radius:f.r});for(const u of this.enemies(p,f.r,f,true)){if(f.i===1&&!f.pulsed&&u.kind==='hero')u.charm23={t:u.buffs?.tenacity23?.t>0?.32:.4,x:f.x,z:f.z};if(!this.hit36(p,u,((f.i===1?18+9*(f.rank-1):30+18*(f.rank-1))+f.ad*(f.i===1?.32:.38))*(f.i===1?Math.min(1,Math.max(0,f.end-(f.next-1))):1),true,f.i))continue;this.neuro23(p,u,f.i===1?8:10,true);if(f.i===1){u.slow=Math.max(u.slow||0,1);u.slowPct23=.20;}}f.pulsed=true;}
  this.fields23=(this.fields23||[]).filter(f=>this.t<=f.end);old.tick.call(this,dt);
  for(const p of this.players){const z=this.state23(p);if(p.buffs?.tenacity23?.t>0&&p.stun>(z.stunSeen||0))p.stun*=.8;z.stunSeen=p.stun||0;if(p.buffs?.mlynar2)p.range=this.range149k(p,14);if(p.buffs?.mon3tr2)p.range=this.range149k(p,6);if(p.buffs?.exusiai2)p.range=this.range149k(p,17);}
  this.units=this.units.filter(u=>u.kind!=='construct'||u.alive);
 };
 P.snapshot=function(team){const snap=old.snapshot.call(this,team);const lookup164=SnapshotIndex173.map(this,'units');for(const row of snap.units){const u=lookup164.get(row.id);for(const k of ['v23','owner','chess23','armed23','expires23','created23','boss23','root23','charm23'])if(u[k]!==undefined)row[k]=JSON.parse(JSON.stringify(u[k]));}snap.fields23=(this.fields23||[]).filter(f=>!team||this.players.some(p=>p.id===f.owner&&p.team===team)||this.visible(team,f));return snap;};
 P.ai=function(p,dt){if(p.hero==='mon3tr'&&p.skillLv[0]&&p.skillCd[0]<=0){const u=this.friends(p,13).filter(u=>u.hp<u.maxHp*.75).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(u)this.skill(p,0,u);}old.ai.call(this,p,dt);};
}
install23(Match,Navigator);


// Shared walking collision: no wall ejection or snapping beyond this tick's budget.
// Teleports and deliberate skill dashes keep their separate movement rules.
(()=>{
 Navigator.prototype.walkClear24=function(x,z){return this.inside149h(x,z)&&!this.near(x,z).some(s=>Math.hypot(x-s.x,z-s.z)<s.r+1.05-1e-7);};
 Navigator.prototype.walkLine24=function(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(d/.25));for(let i=1;i<=n;i++)if(!this.walkClear24(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true;};
 Match.prototype.move=function(p,tx,tz,dt,speed=p.speed||7){
  if(!p.alive||p.stun>0||p.root23>0||!Number.isFinite(dt)||dt<=0)return false;
  if(p.charm23?.t>0){tx=p.charm23.x;tz=p.charm23.z;}
  const slow=p.slow>0?1-(p.slowPct23??.4):1;
  const rate=Math.max(0,speed)*(p.buffs?.sprint23?1.15:1)*Math.max(0,slow);
  const d=Math.hypot(tx-p.x,tz-p.z);if(!Number.isFinite(d)||d<.02)return false;
  const n=Math.min(d,rate*dt),start={x:p.x,z:p.z};
  if(p.walkTick24!==this.tickNo){p.walkTick24=this.tickNo;p.walkUsed24=0;}
  let budget=Math.max(0,n-(p.walkUsed24||0));if(budget<=0)return false;
  const steps=Math.max(1,Math.ceil(budget/.25)),step=budget/steps,dx=(tx-p.x)/d,dz=(tz-p.z)/d;
  for(let i=0;i<steps;i++){
   const x=p.x+dx*step,z=p.z+dz*step;
   if(this.nav.walkClear24(x,z)){p.x=x;p.z=z;p.walkUsed24+=step;}
   else { // Axis sliding never adds the full step to both axes.
    const choices=[{x,z:p.z},{x:p.x,z}].filter(q=>this.nav.walkClear24(q.x,q.z));
    choices.sort((a,b)=>Math.hypot(a.x-tx,a.z-tz)-Math.hypot(b.x-tx,b.z-tz));
    const q=choices[0];if(!q)break;p.walkUsed24+=Math.hypot(q.x-p.x,q.z-p.z);p.x=q.x;p.z=q.z;
   }
  }
  const moved=Math.hypot(p.x-start.x,p.z-start.z)>.001;if(moved){p.anim='move';if(Math.abs(p.z-start.z)>.003)p.face=p.z>=start.z?1:-1;}return moved;
 };
 Match.prototype.navigate=function(p,goal,dt){
  if(!goal)return;
  if(!p.path||this.t>(p.pathTime||0)||Math.hypot(goal.x-(p.pathGoal?.x??p.x),goal.z-(p.pathGoal?.z??p.z))>3){p.path=this.nav.path(p,goal);p.pathTime=this.t+1.2;p.pathGoal={x:goal.x,z:goal.z};}
  while(p.path.length&&Math.hypot(p.x-p.path[0].x,p.z-p.path[0].z)<.25)p.path.shift();
  // Skip a waypoint only when the complete walk segment clears collision.
  while(p.path.length>1&&this.nav.walkLine24(p,p.path[1]))p.path.shift();
  const dest=p.path[0]||(this.nav.walkLine24(p,goal)?goal:null);if(!dest)return;
  if(!this.move(p,dest.x,dest.z,dt,p.speed*(p.buffs?.haste?1.4:1)))p.pathTime=0;
 };
})();

// v38: explicit bot jobs, common walking speed, and non-queued Mlynar attacks.
(function install38(){
 const P=Match.prototype,oldAI=P.ai,oldIntent=P.intent,oldMove=P.move;
 const assassins=['ascln','mlynar','zuole'],supports=['saria','mon3tr','swire2','silence2'];
 const prefs={top:['ulpian','hsguma','surtr','zuole','mlynar'],mid:['amiya','logos','eyja','dionysus','wang','surtr'],bot:['typhon','wisdel','exusiai']};
 P.assignRoles38=function(){
  if(this.teamSize149h===1){for(const p of this.players){p.lane=this.map.lanes[0]?.id||'mid';p.homeLane38=p.lane;p.support38=false;p.routeIndex=1;p.path=null;if(p.bot)p.summons=['flash','heal'];}return;}
  for(const team of ['A','E']){
  const bots=this.players.filter(p=>p.team===team&&p.bot),free=bots.slice();
  const set=(p,lane)=>{p.lane=lane;p.homeLane38=lane;p.routeIndex=1;p.path=null;free.splice(free.indexOf(p),1);};
  // Reserve one bot per lane before assigning optional jungle/support jobs.
  const jungle=free.length>=4?free.find(p=>assassins.includes(p.hero)):null;
  for(const lane of ['top','mid','bot']){const candidates=free.filter(p=>p!==jungle);if(!candidates.length)continue;candidates.sort((a,b)=>{const score=p=>{const n=prefs[lane].indexOf(p.hero);return n<0?(supports.includes(p.hero)?50:30):n;};return score(a)-score(b);});set(candidates[0],lane);}
  if(jungle&&free.includes(jungle))set(jungle,'jungle');
  for(const p of free.slice())set(p,supports.includes(p.hero)?'bot':assassins.includes(p.hero)?'jungle':'bot');
  for(const p of bots){p.support38=supports.includes(p.hero);if(assassins.includes(p.hero)||p.lane==='jungle'){p.summons=['flash','smite'];this.purchase(p,'jungleknife');}else p.summons=['flash','heal'];}
 }};
 P.move=function(p,x,z,dt,speed){
  // Navigation cannot supply an AI-only speed; all heroes use their authoritative stats.
  if(p.kind==='hero')speed=p.speed*(p.buffs?.haste?.t>0?1.4:1);
  return oldMove.call(this,p,x,z,dt,speed);
 };
 P.ai=function(p,dt){
  if(!p.homeLane38)this.assignRoles38();
  if(p.lane==='jungle'&&FOUNTAIN18.contains(this.map,p.team,p)&&!JUNGLE6.tier(p.items))this.purchase(p,'jungleknife');
  if(p.support38&&this.t>35&&p.hp>p.maxHp*.55&&!p.retreat){
   const home=p.homeLane38,lanes=this.map.lanes;
   const nearLane=(u,l)=>l.points.slice(1).some((b,i)=>lineDistance(u,l.points[i],b)<20);
   const homeMap=lanes.find(l=>l.id===home),covered=this.players.some(q=>q!==p&&q.team===p.team&&q.alive&&homeMap&&nearLane(q,homeMap));
   const danger=this.enemies(p,22).some(u=>u.kind==='hero');
   if(!covered||danger||this.t>=(p.roamUntil38||0)){if(p.lane!==home){p.lane=home;p.routeIndex=1;p.path=null;}p.roamUntil38=0;}
   if(covered&&!danger&&this.t>=(p.roamNext38||0)){
    const allies=this.players.filter(q=>q!==p&&q.team===p.team&&q.alive&&q.lane!==home&&q.lane!=='jungle');
    allies.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp);
    if(allies[0]){p.lane=allies[0].lane;p.routeIndex=1;p.path=null;p.roamUntil38=this.t+12;p.roamNext38=this.t+30;}
   }
  }
  oldAI.call(this,p,dt);
  if(p.support38&&p.lane!==p.homeLane38&&!p.retreat)p.aiState='游走支援 · '+p.lane;
 };
 P.intent=function(id,c){const p=this.players.find(p=>p.id===id);
  if(c.type!=='attack'||p?.hero!=='mlynar')return oldIntent.call(this,id,c);
  if(!p||p.bot||this.result||!p.alive||!validPoint(c.p))return false;
  p.target=null;p.attackUntil=0;
  if(p.cd>0||p.stun>0)return false;
  this.cancelRecall(p,'行动中断');
  const range=p.buffs.mlynar2?14:p.range;
  const target=this.enemies(p,range+1).sort((a,b)=>dist(a,c.p)-dist(b,c.p))[0];
  if(target){this.attack(p,target);return true;}
  const d=dist(p,c.p)||1,reach=Math.min(range,d),x=p.x+(c.p.x-p.x)*reach/d,z=p.z+(c.p.z-p.z)*reach/d;
  p.cd=p.buffs.mlynar2?Math.max(.9,p.atkCd):p.atkCd;p.anim='attack';p.face=z>=p.z?1:-1;
  this.emit({type:'attack',from:p.id,hero:p.hero,slot:p.buffs.mlynar2?2:-1,x,z,whiff:true});
  this.sound36(p,p.buffs.mlynar2?'m36Wave':'m36Basic');return true;
 };
})();

function laneGrowth147(time){const tier=Math.min(20,Math.max(0,Math.floor(time/90)));return {tier,hp:320*(1+.14*tier),ad:32*(1+.09*tier),armor:10+2.5*tier,mr:10+2.5*tier};}

/* v51 新约能天使：基础攻击力 110，Q 6 发（每发回 5% 最大生命），E 可偷取敌方 */
(function(){
 var P=Match.prototype;
 var baseStats=P.stats;
 P.stats=function(p){
  if(p&&p.hero==="exusiai"&&p.base)p.base.ad=110;
  var r=baseStats.call(this,p);
  if(p&&p.hero==="exusiai"){
   var b=p.buffs&&p.buffs.exusiai0;
   if(b&&(b.maxCharges||0)<6){var used=Math.max(0,4-(b.charges||0));b.maxCharges=6;b.charges=Math.max(1,6-used);}
  }
  return r;
 };
 var E_DESC="与距离 12 内的一名友方英雄建立 5 秒协约，双方获得 50→130 + 35% 攻击力护盾；自己增加 15%→25% 攻速，队友增加 8% 攻速。范围内没有友方英雄但存在敌方干员时，改为协约敌方单位：偷取其 20% 攻速与 6%/8%/10% 攻击力，只对一个目标生效，自身获得同样的加成。同时存在敌方与友方干员时优先选择友方。不扣除队友攻速。";
 var Q_DESC="装填 6 发强化弹，每次普攻消耗 1 发，造成 15→45 + 110% 攻击力物理伤害，并恢复自身 5% 最大生命。持续最多 7 秒，可主动结束，但未命中／丢失目标的弹药不转化为回血或轰炸。";
 var baseSkill=P.skill;
 P.skill=function(p,i,point){
  var ex=null;
  try{ex=this.c&&this.c.heroes&&this.c.heroes.exusiai;}catch(e){}
  if(ex&&!ex.__exu51&&!ex.balance164){
   ex.__exu51=1;
   if(ex.base)ex.base.ad=110;
   if(ex.desc){for(var k=0;k<ex.desc.length;k++){
    if(String(ex.desc[k]).indexOf("装填 4 发强化弹")===0)ex.desc[k]=Q_DESC;
    else if(String(ex.desc[k]).indexOf("E 与距离 12 内")===0)ex.desc[k]="E "+E_DESC;}}
   if(ex.skills){for(var j=0;j<ex.skills.length;j++){var sk=ex.skills[j];
    if(sk&&sk.label&&String(sk.label).indexOf("Q ·")===0)sk.desc=Q_DESC+" 冷却 12→9 秒，结束起算；法力 40；沿用普攻距离 16。";
    if(sk&&sk.label&&String(sk.label).indexOf("E ·")===0)sk.desc=E_DESC+" 冷却 16.5→13 秒；法力 65；超出 18 距离 1 秒后协约结束，护盾可保留至原到期时间。";}}
  }
  return baseSkill.call(this,p,i,point);
 };
})();

installCost(Match);installDev(Match);installBoss(Match);installInes149(Match);installEyja149f(Match);
/* v147 Shared team deployment points. Uses the ordinary minion growth curve. */
function installCost(Match){
 const P=Match.prototype,C={};for(const k of ['intent','tick','snapshot','attack','damage'])C[k]=P[k];
 const TIERS=[
  {cost:50,unlockAt:0,name:'海嗣兵线',tag:'神经损伤',mix:[['costSpsbr',2],['costSpsbrR',1],['costUrchin',1]]},
  {cost:100,unlockAt:0,name:'风情街兵线',tag:'混合推进',mix:[['costBig',1],['costLamb',1],['costVagrant',1],['costStar',1]]},
  {cost:200,unlockAt:360,name:'泥岩巨像兵线',tag:'重装攻坚',mix:[['costStone',2]]},
  {cost:500,unlockAt:600,name:'家族暗影灭迹人兵线',tag:'精英突击',mix:[['costCleaner',3]]}
 ];
 const ROLE={
  costSpsbr:{name:'底海滑动者',hp:1.25,ad:1.3,ar:4,mr:8,sp:1.15,cd:1.15,rg:4,gold:30,xp:60,neuro:10},
  costSpsbrR:{name:'浮海飘航者',hp:1.1,ad:1.45,ar:2,mr:12,sp:1.1,cd:1.35,rg:10,ranged:true,magic:true,gold:36,xp:70,neuro:6},
  costUrchin:{name:'囊海爬行者',hp:2.5,ad:1,ar:8,mr:15,sp:.85,cd:1.8,rg:4,gold:40,xp:75,pulse:true},
  costBig:{name:'风情街“大个子”',hp:2.8,ad:1.5,ar:28,mr:10,sp:.88,cd:1.6,rg:4,gold:48,xp:85},
  costLamb:{name:'温泉“淘气包”',hp:1.9,ad:1.15,ar:10,mr:10,sp:1.05,cd:1.3,rg:4,gold:36,xp:70},
  costVagrant:{name:'温泉“流浪汉”',hp:1.7,ad:1.25,ar:6,mr:20,sp:1,cd:1.4,rg:10,ranged:true,gold:40,xp:75},
  costStar:{name:'风情街“星术师”',hp:3.2,ad:1.6,ar:8,mr:40,sp:.95,cd:3.2,rg:13,ranged:true,magic:true,gold:90,xp:130,mult:3},
  costStone:{name:'泥岩巨像',hp:6,ad:1.45,ar:55,mr:25,sp:.72,cd:1.9,rg:4,gold:80,xp:120,slow:{r:6,pct:.3,t:3}},
  costCleaner:{name:'家族暗影灭迹人',hp:4.5,ad:2.8,ar:40,mr:35,sp:.9,cd:2.2,rg:10,ranged:true,gold:110,xp:160}
 };
 const DEF={start:0,max:500,rate:.5,lateAt:600,lateRate:.75,catchupRatio:.8,catchupMul:1.3,killHero:8,tower:15,boss:30,camp:8,minion:1,elite:2,deployCooldown:45,eliteCooldown:90};
 const cfg=m=>m.costCfg100||(m.costCfg100={...DEF,...m.c.cost});
 const pool=m=>m.pool100||(m.pool100={A:cfg(m).start,E:cfg(m).start});
 function worth(m,p){return (p.gold||0)+(p.items||[]).reduce((n,id)=>n+(m.c.items?.find(x=>x.id===id)?.cost||0),0);}
 P.costTiers100=function(){return TIERS.map(t=>({...t,mix:t.mix.map(x=>x.slice())}));};
 P.costStats147=function(role,time=this.t){const R=ROLE[role];if(!R)return null;const b=laneGrowth147(time);return {name:R.name,maxHp:Math.round(b.hp*R.hp),ad:Math.round(Math.round(32*R.ad)*(1+.09*b.tier)),armor:b.armor+R.ar,mr:b.mr+R.mr,speed:JUNGLE6.minionSpeed*R.sp,atkCd:R.cd,range:R.rg,gold:R.gold,xp:R.xp,ranged:!!R.ranged};};
 P.costRate100=function(team){const c=cfg(this),g={A:0,E:0};for(const p of this.players)g[p.team]+=worth(this,p);return (this.t>=c.lateAt?c.lateRate:c.rate)*(g[team]<g[team==='A'?'E':'A']*c.catchupRatio?c.catchupMul:1);};
 P.costPublic100=function(){const p=pool(this),c=cfg(this),pending=this.costPending149p||{},nextWaveIn=this.devFreezeWave101?null:Math.max(0,Math.round(this.wave*1000)/1000);return {pending:{A:pending.A?{...pending.A}:null,E:pending.E?{...pending.E}:null},nextWaveIn,nextWaveAt:nextWaveIn===null?null:Math.round((this.t+nextWaveIn)*1000)/1000,A:Math.floor(p.A+1e-7),E:Math.floor(p.E+1e-7),max:c.max,rate:this.costRate100('A'),rateE:this.costRate100('E'),readyA:this.costReady147?.A||0,readyE:this.costReady147?.E||0,unlocks:Object.fromEntries(TIERS.map(t=>[t.cost,t.unlockAt])),deployCooldown:c.deployCooldown,eliteCooldown:c.eliteCooldown};};
 // Only operators and explicitly owned combat summons can earn last-hit deployment points.
 P.costOwner149g=function(source){const seen=new Set();let p=source;while(p&&!seen.has(p.id)){seen.add(p.id);if(p.kind==='hero')return this.players.find(h=>h.id===p.id&&h.team===source.team)||null;if(!['summon','construct'].includes(p.kind)||!p.owner)return null;p=this.units.find(h=>h.id===p.owner&&h.team===source.team);}return null;};
 P.costCampKey149g=function(u){const group=u.group149g??u.campGroup149g??u.campGroup??u.campId;if(group!==undefined&&group!==null)return 'group:'+group;return u.home?'home:'+u.home.x+','+u.home.z:'unit:'+u.id;};
 P.costCampReward149g=function(u){const key=this.costCampKey149g(u),group=this.units.filter(v=>['camp','crab'].includes(v.kind)&&!v.boss23&&!v.objective&&this.costCampKey149g(v)===key);if(group.some(v=>v.alive))return 0;const rewards={red:8,blue:8,golem:8,gromp:6,wolf:5,raptor:5};return Math.max(5,...group.map(v=>rewards[v.camp]||5));};
 P.spendTeamCost158=function(team,n){if(!['A','E'].includes(team)||!Number.isInteger(n)||n<=0)return false;const p=pool(this);if(p[team]+1e-7<n)return false;p[team]=Math.max(0,p[team]-n);return true;};
 P.costAward100=function(team,n,at,reason){if(!['A','E'].includes(team)||!(n>0))return 0;const p=pool(this),old=p[team];p[team]=Math.max(old,Math.min(cfg(this).max,old+Math.round(n)));const got=Math.floor(p[team]+1e-7)-Math.floor(old+1e-7);if(at&&got>0)this.emit({type:'costGain',team,n:got,x:at.x,z:at.z,reason});return got;};
 P.costWave100=function(team,tier,free=false,buyer=null){
  const T=TIERS.find(t=>t.cost===tier);if(!T||!['A','E'].includes(team)||this.result)return false;
  // free=true is used only by the existing sandbox debug command, never by a paid intent or AI.
  if(free)return this.deployCost147(team,tier,false);
  const p=pool(this);this.costReady147||={A:0,E:0};this.costPending149p||={A:null,E:null};
  if(this.costPending149p[team]||this.t+1e-7<T.unlockAt||p[team]+1e-7<tier||this.t+1e-7<this.costReady147[team]||this.units.filter(u=>u.kind==='minion'&&u.alive).length+T.mix.reduce((n,x)=>n+x[1],0)*this.map.lanes.length>260)return false;
  p[team]=Math.max(0,p[team]-tier);this.costReady147[team]=this.t+(tier===500?cfg(this).eliteCooldown:cfg(this).deployCooldown);
  this.costPending149p[team]={type:tier,tier,name:T.name,buyer:typeof buyer==='string'?buyer.slice(0,64):null,queuedAt:this.t};
  const f=SYSTEMS.fountain(this.map,team);this.emit({type:'costQueued149p',team,cost:tier,name:T.name,buyer:this.costPending149p[team].buyer,x:f.x,z:f.z});return true;
 };
 P.deployCost147=function(team,tier,firstWave93=false){
  const T=TIERS.find(t=>t.cost===tier);if(!T||!['A','E'].includes(team)||this.result)return false;
  for(const lane of this.map.lanes){const route=clone(team==='A'?lane.points:lane.points.slice().reverse()),a=route[0],b=route[1]||a,L=dist(a,b)||1;let k=0;
   for(const [role,count] of T.mix)for(let i=0;i<count;i++,k++){const off=11+k*2.1;this.add({id:'c'+ ++this.seq,kind:'minion',role,team,costWave:true,costElite:role,costName:ROLE[role].name,...this.costStats147(role),x:a.x+(b.x-a.x)/L*off,z:a.z+(b.z-a.z)/L*off,route,routeIndex:1,lane:lane.id,cd:0,firstWave93:!!firstWave93});}
  }const f=SYSTEMS.fountain(this.map,team);this.emit({type:'costWave',team,cost:tier,name:T.name,x:f.x,z:f.z});return true;
 };
 P.flushCostPending149p=function(firstWave93){
  if(!this.costPending149p)return;
  for(const team of ['A','E']){
   const pending=this.costPending149p[team];if(!pending)continue;
   if(this.deployCost147(team,pending.tier,firstWave93))this.costPending149p[team]=null;
  }
 };
 P.spawnScheduled149p=function(){return this.spawnWave(true);};

 P.intent=function(id,c){if(c?.type==='cost'){const p=this.players.find(u=>u.id===id);const ok=!!p&&!p.bot&&Number.isInteger(c.tier)&&this.costWave100(p.team,c.tier,false,p.id);if(ok){this.costManual149||={};this.costManual149[p.team]=this.t;}return ok;}return C.intent.call(this,id,c);};
 P.tick=function(dt){
  if(!this.result){const p=pool(this);for(const team of ['A','E'])p[team]=Math.max(p[team],Math.min(cfg(this).max,p[team]+this.costRate100(team)*dt));}
  this.neuroAcc100=(this.neuroAcc100||0)+dt;if(this.neuroAcc100>=1){const step=Math.floor(this.neuroAcc100);this.neuroAcc100-=step;for(const u of this.units)if(u.neuro>0&&this.t-(u.neuroAt||0)>6)u.neuro=Math.max(0,u.neuro-12*step);}
  const r=C.tick.call(this,dt);
  for(const u of this.units)if(u.alive&&u.costRewarded147)delete u.costRewarded147;
  if(!this.result&&this.t>=(this.costAiAt147||45)){
   this.costAiAt147=this.t+5;this.costAiTeam149||={A:-99,E:-99};
   for(const team of ['A','E']){
    const members=this.players.filter(p=>p.team===team);
    if(this.costPending149p?.[team]||!members.some(p=>p.bot&&p.alive)||this.t-this.costAiTeam149[team]<45||this.t-(this.costManual149?.[team]??-999)<60)continue;
    const human=members.some(p=>!p.bot),balance=pool(this)[team],reserve=human?(this.t<180?50:100):0;
    const preferred=this.t<180?50:this.t<360?100:this.t<600?200:500;let tier;
    if(balance>=cfg(this).max&&this.t>=600)tier=500;
    else tier=TIERS.filter(t=>this.t>=t.unlockAt&&t.cost<=preferred&&balance>=t.cost+reserve).at(-1)?.cost;
    if(!tier)continue;
    if(this.costWave100(team,tier,false,'AI')){this.costAiTeam149[team]=this.t;this.emit({type:'costAi',team,cost:tier});}
   }
  }

  return r;
 };
 P.costNeuro147=function(p,u,n){if(!u?.alive||u.kind!=='hero')return;u.neuro=(u.neuro||0)+n;u.neuroAt=this.t;if(u.neuro>=100){u.neuro=0;u.stun=Math.max(u.stun||0,1.5);u.animUntil=0;u.anim='idle';this.damage(p,u,60,false,true,null,true);this.emit({type:'neuroBurst',from:p.id,to:u.id,x:u.x,z:u.z});}};
 P.attack=function(p,u){const R=ROLE[p.costElite];if(!R)return C.attack.call(this,p,u);const before=p.cd||0,r=C.attack.call(this,p,u);if((p.cd||0)<=before)return r;if(R.neuro)this.costNeuro147(p,u,R.neuro);if(R.mult)for(const e of this.enemies(p,p.range).filter(e=>e!==u).slice(0,R.mult-1)){this.damage(p,e,p.ad,true,false,null);this.emit({type:'attack',from:p.id,to:e.id,x:e.x,z:e.z,silent:true});}return r;};
 P.damage=function(p,u,n,magic,trueDmg,slot,fixed){
  const was=u?.alive,hp=u?.hp,R=ROLE[u?.costElite];if(ROLE[p?.costElite]?.magic&&!trueDmg)magic=true;
  const r=C.damage.call(this,p,u,n,magic,trueDmg,slot,fixed);if(!was)return r;
  if(R?.pulse&&u.hp<hp){const steps=Math.floor((u.maxHp-Math.max(0,u.hp))/u.maxHp*4),old=u.costPulse147||0;u.costPulse147=steps;if(steps>old){const source=u.alive?u:{...u,alive:true};for(const e of this.enemies(source,6)){this.damage(source,e,u.ad*(steps-old),true,false,null);this.costNeuro147(source,e,12*(steps-old));}this.emit({type:'costPulse',from:u.id,x:u.x,z:u.z,r:6});}}
  if(u.alive||u.noBounty149f)return r;
  const reward170=u.kind==='hero'?this.creditedHero170(p,u):p;if(!u.costRewarded147&&reward170&&['A','E'].includes(reward170.team)&&reward170.team!==u.team){u.costRewarded147=true;const c=cfg(this),operator=this.costOwner149g(reward170);let award=0;if(u.kind==='hero')award=c.killHero;else if(u.kind==='tower')award=c.tower;else if(u.boss23||u.objective)award=u.epic163==='baron'?0:c.boss;else if(u.kind==='camp'||u.kind==='crab'){if(operator)award=this.costCampReward149g(u);}else if(u.kind==='minion'&&operator)award=u.costWave?c.elite:c.minion;this.costAward100(reward170.team,award,u,u.kind);}
  if(R?.bomb){const source={...u,alive:true};for(const e of this.units)if(e.alive&&e.team!==u.team&&!['tower','base'].includes(e.kind)&&dist(e,u)<=R.bomb.r)this.damage(source,e,R.bomb.flat+u.ad,true,false,null);this.emit({type:'costBomb',from:u.id,x:u.x,z:u.z,r:4,team:u.team});}
  if(R?.slow)for(const e of this.units)if(e.alive&&e.kind==='hero'&&e.team!==u.team&&dist(e,u)<=R.slow.r){e.slow=Math.max(e.slow||0,R.slow.t);e.slowPct23=R.slow.pct;}return r;
 };
 P.snapshot=function(team){const s=C.snapshot.call(this,team),byId=SnapshotIndex173.map(this,'units');s.cost=this.costPublic100();for(const row of s.units){const u=byId.get(row.id);if(!u)continue;if(u.kind==='hero')row.neuro=u.neuro||0;for(const k of ['costWave','costElite','costName','ccBroke100'])if(u[k]!==undefined)row[k]=u[k];}return s;};
}


/* ══════════════════════════════════════════════════════════════════════════
   v103 三大 Boss · 岁兽 / 萨米的意志 / 伊莎玛拉
   骨架代号已逐条核实（closure.wiki 的 enemy_handbook_table.json）：
     enemy_1526_sfsui   Code SUI  「岁相」
     enemy_2054_smdeer  Code SAM  「萨米维尔伦，极北的决意」
     enemy_2039_syskad  Code SKA  「伊莎玛拉，腐化之心」

   做法上直接复用强化兵那条链路：kind:'minion' + role 负责外观 + boss23 负责
   体型放大与击杀播报，因此塔的索敌、寻路、击杀结算、增量同步全都自动成立。
   三个 Boss 分别给「先手推进 / 抗压防守 / 以战养战」三种不同的团队 buff。
   ══════════════════════════════════════════════════════════════════════════ */
function installBoss(Match){
 const P=Match.prototype,D={};
 for(const k of ['tick','intent','damage','attack','stats'])D[k]=P[k];

 const DEF={
  bossSui:{
   name:'岁相', code:'SUI', skeleton:'enemy_1526_sfsui',
   hp:9000, ad:260, ar:150, mr:60, rg:12, cd:2.0, sp:5.4, gold:300, xp:600,
   role:'先手推进',
   buffKey:'sui', buffName:'天有四时',
   buffDesc:'全队生命上限 +15%、攻击速度 +25%',
   skill:'雷击（每 8 秒对射程内至多 3 个目标造成 120% 攻击力的源石技艺伤害），普攻附带溅射'
  },
  bossSami:{
   name:'萨米的意志', code:'SAM', skeleton:'enemy_2054_smdeer',
   hp:14000, ad:190, ar:260, mr:80, rg:9, cd:2.6, sp:4.4, gold:300, xp:600,
   role:'抗压防守',
   buffKey:'sami', buffName:'安玛的爱',
   buffDesc:'全队每秒回复 1.5% 最大生命，并免疫减速与眩晕',
   skill:'自然涌动（每 10 秒眩晕射程内 1 名敌方干员 1.5 秒），普攻附带溅射'
  },
  bossIshar:{
   name:'伊莎玛拉，腐化之心', code:'SKA', skeleton:'enemy_2039_syskad',
   hp:11000, ad:320, ar:170, mr:100, rg:10, cd:2.4, sp:4.8, gold:300, xp:600,
   role:'以战养战',
   buffKey:'ishar', buffName:'深海猎人的祝福',
   buffDesc:'全队普攻附带 20 点真实伤害，击杀单位回复 3% 最大生命',
   skill:'普攻同时攻击 3 个目标；生命低于一半时进入腐化形态，攻击力 ×1.5'
  }
 };

 /* ── 生成：落点取最近的兵线路线，保证 kind:'minion' 的推进逻辑有路可走 ── */
 P.spawnBoss101=function(team,role,x,z){
  const B=DEF[role];if(!B)return null;
  let best=null,bd=Infinity;
  for(const lane of this.map.lanes){
   const route=clone(team==='A'?lane.points:lane.points.slice().reverse());
   for(let i=0;i<route.length;i++){const d=dist(route[i],{x,z});if(d<bd){bd=d;best={route,i,lane:lane.id};}}
  }
  const route=best?best.route:clone(this.map.lanes[1].points);
  const u={id:'B'+ ++this.seq,kind:'minion',role,team,boss23:true,bossKind101:role,name:B.name,
   x,z,route,routeIndex:best?Math.max(1,Math.min(route.length-1,best.i)):1,lane:best?best.lane:'mid',
   cd:0,maxHp:B.hp,ad:B.ad,armor:B.ar,mr:B.mr,range:B.rg,atkCd:B.cd,speed:B.sp,
   gold:B.gold,xp:B.xp,respawn:Infinity,firstWave93:false};
  this.add(u);
  this.emit({type:'bossSpawn101',team,key:role,name:B.name,code:B.code,x,z});
  return u;
 };

 /* ── 每帧：Boss 自己免控、放技能；团队 buff 计时与到期 ── */
 P.tick=function(dt){
  const CD=this.bossCd101||(this.bossCd101={});
  for(const u of this.units){
   if(!u.bossKind101||!u.alive)continue;
   u.stun=0;u.slow=0;
   CD[u.id]=(CD[u.id]||0)+dt;
   if(u.bossKind101==='bossSui'&&CD[u.id]>=8){
    CD[u.id]=0;
    const foes=this.enemies(u,u.range+2).filter(e=>e.kind!=='tower'&&e.kind!=='base').slice(0,3);
    for(const f of foes)this.damage(u,f,u.ad*1.2,true,false,null);
    this.emit({type:'bossSkill101',from:u.id,x:u.x,z:u.z,skill:'thunder',r:u.range+2,team:u.team});
   }
   if(u.bossKind101==='bossSami'&&CD[u.id]>=10){
    CD[u.id]=0;
    const f=this.enemies(u,u.range+2).filter(e=>e.kind==='hero')[0];
    if(f){
     f.stun=Math.max(f.stun||0,1.5);f.animUntil=0;
     this.damage(u,f,u.ad*.8,true,false,null);
     this.emit({type:'bossSkill101',from:u.id,x:f.x,z:f.z,skill:'gaze',r:3,team:u.team});
    }
   }
   if(u.bossKind101==='bossIshar'&&!u.corrupt101&&u.hp<u.maxHp*.5){
    u.corrupt101=true;u.ad=Math.round(u.ad*1.5);
    this.emit({type:'bossSkill101',from:u.id,x:u.x,z:u.z,skill:'corrupt',r:7,team:u.team});
   }
  }
  for(const p of this.players){
   const b=p.buffs&&p.buffs.teamBoss101;
   if(!b)continue;
   b.t-=dt;
   if(b.key==='sami'){
    p.slow=0;
    if(p.alive&&p.hp<p.maxHp)p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.015*dt);
   }
   if(b.t<=0){delete p.buffs.teamBoss101;try{this.stats(p);}catch(e){}}
  }
  return D.tick.call(this,dt);
 };

 /* ── 指令：{type:'dev', boss:'bossSui'|'bossSami'|'bossIshar'} ── */
 P.intent=function(id,c){
  if(c&&c.type==='dev'&&c.boss){
   const p=this.players.find(q=>q.id===id);
   if(!p||this.result)return false;
   /* 沙盒门禁必须在这里也判一次：installDev 的 dev 分支不会兜到这里 */
   if(typeof this.devAllowed101==='function'&&!this.devAllowed101())return false;
   if(!DEF[c.boss])return false;
   let x=c.x,z=c.z;
   if(!Number.isFinite(x)||!Number.isFinite(z)){
    const eb=p.team==='A'?this.map.enemyBase:this.map.allyBase;
    const d=Math.hypot(eb.x-p.x,eb.z-p.z)||1;
    x=p.x+(eb.x-p.x)/d*8;
    z=p.z+(eb.z-p.z)/d*8;
   }
   return !!this.spawnBoss101(p.team,c.boss,x,z);
  }
  return D.intent.call(this,id,c);
 };

 /* ── 普攻：溅射 / 三目标 / 深海祝福附伤 ── */
 P.attack=function(p,u){
  const B=p&&p.bossKind101?DEF[p.bossKind101]:null;
  const before=p&&p.cd||0;
  const r=D.attack.apply(this,arguments);
  const fired=p&&((p.cd||0)>before);
  if(fired&&B&&u&&u.alive){
   const n=p.bossKind101==='bossIshar'?2:3;
   const ratio=p.bossKind101==='bossIshar'?1:.5;
   const extra=this.enemies(p,p.range+1).filter(e=>e.id!==u.id&&e.kind!=='tower'&&e.kind!=='base').slice(0,n);
   for(const e of extra)this.damage(p,e,p.ad*ratio,true,false,null);
  }
  if(fired&&p&&p.kind==='hero'&&p.buffs&&p.buffs.teamBoss101&&p.buffs.teamBoss101.key==='ishar'&&u&&u.alive)
   this.damage(p,u,20,false,true,null,true);
  return r;
 };

 /* ── 击杀：团队 buff + 深海祝福的击杀回复 ── */
 P.damage=function(p,u,n,magic,trueDmg,slot,fixed){
  const was=u&&u.alive;
  const r=D.damage.apply(this,arguments);
  if(!u||!was||u.alive)return r;
  if(u.bossKind101){
   const B=DEF[u.bossKind101],team=p&&p.team?p.team:null;
   if(team){
    for(const h of this.players){
     if(h.kind!=='hero'||h.team!==team)continue;
     h.buffs=h.buffs||{};
     h.buffs.teamBoss101={t:90,duration:90,key:B.buffKey,name:B.buffName,desc:B.buffDesc};
     try{this.stats(h);}catch(e){}
     h.hp=Math.min(h.maxHp,h.hp+h.maxHp*.15);
    }
   }
   this.emit({type:'bossDown101',team,key:u.bossKind101,name:B.name,buff:B.buffName,
    buffDesc:B.buffDesc,code:B.code,x:u.x,z:u.z});
   u.respawn=Infinity;                     /* 盖掉通用 boss 的 180 秒重生 */
  }
  if(p&&p.kind==='hero'&&p.alive&&p.buffs&&p.buffs.teamBoss101&&p.buffs.teamBoss101.key==='ishar'&&
     (u.kind==='minion'||u.kind==='camp'||u.kind==='crab'))
   this.heal(p,p.maxHp*.03,p,'ability',3);
  return r;
 };

 /* ── 天有四时：生命上限与攻速挂在 stats 上，临时 buff 才能稳定生效 ── */
 P.stats=function(p){
  D.stats.call(this,p);
  const b=p.buffs&&p.buffs.teamBoss101;
  if(b&&b.t>0&&b.key==='sui'){
   p.maxHp=Math.round(p.maxHp*1.15);
   p.as=Math.min(2.5,p.as*1.25);
   p.atkCd=1/Math.max(.25,p.as);
  }
 };
}

/* ══════════════════════════════════════════════════════════════════════════
   v101 / v102 调试开关与指令
   写在 Match 里而不是客户端里 —— 因为 v99 之后离线练习也走本地权威 Match，
   客户端上的 champHp 每帧都会被快照覆盖，只在客户端改数值必然「看着没用」。
   放在核心层后，离线练习与联机（沙盒房间）共用同一套实现。
   ══════════════════════════════════════════════════════════════════════════ */
function installDev(Match){
 const P=Match.prototype,D={};
 for(const k of ['damage','tick','intent','snapshot'])D[k]=P[k];

 /* 默认放开；联机房间只有在房主开启「沙盒房间」后才会把 devSandbox 传成 true */
 P.devAllowed101=function(){return this.c.devSandbox!==false;};

 /* 无敌：直接拦在伤害入口，血量根本不会掉，也就不存在「快照又把血写回去」的问题 */
 P.damage=function(p,u,n,magic,trueDmg,slot,fixed){
  if(u&&u.kind==='hero'&&u.devGod101)return;
  return D.damage.apply(this,arguments);
 };

 /* 只给一个阵营刷兵线：直接借用原版 spawnWave 的数值与投放位置，
    再把另一阵营刚生成的那一批摘掉 —— 不复制公式，避免两份数值漂移。 */
 P.spawnWaveFor101=function(teams){
  if(!teams||!teams.length)return this.spawnWave();
  const before=this.units.length,only=teams[0];
  this.spawnWave();
  const drop=new Set();
  for(let i=before;i<this.units.length;i++){
   const u=this.units[i];
   if(u&&u.kind==='minion'&&u.team!==only)drop.add(u.id);
  }
  if(drop.size)this.units=this.units.filter(u=>!drop.has(u.id));
  return true;
 };

 P.tick=function(dt){
  for(const p of this.players){
   if(p.kind!=='hero')continue;
   if(p.devGod101){
    if(!p.alive){p.alive=true;p.respawn=0;p.target=null;p.input={x:0,z:0};p.attackUntil=0;}
    p.hp=p.maxHp;p.stun=0;p.slow=0;
    if(p.devMana101)p.mp=p.maxMp;
   }
   if(p.devMana101&&p.mp<p.maxMp)p.mp=p.maxMp;
   if(p.devNoCd101){
    if(!Array.isArray(p.skillCd))p.skillCd=[0,0,0];
    p.skillCd[0]=0;p.skillCd[1]=0;p.skillCd[2]=0;
    if(!Array.isArray(p.sumCd))p.sumCd=[0,0];
    p.sumCd[0]=0;p.sumCd[1]=0;
    p.healCd=0;
   }
  }
  /* 冻结自动刷兵：把倒计时顶到一个极大的值，解冻时拉回正常节奏 */
  if(this.devFreezeWave101)this.wave=1e9;
  return D.tick.call(this,dt);
 };

 P.intent=function(id,c){
  if(c&&c.type==='dev'){
   const p=this.players.find(q=>q.id===id);
   if(!p||this.result)return false;
   if(!this.devAllowed101())return false;

   /* ── 自身开关 ── */
   if(c.god!==undefined)p.devGod101=!!c.god;
   if(c.nocd!==undefined)p.devNoCd101=!!c.nocd;
   if(c.mana!==undefined)p.devMana101=!!c.mana;
   if(c.full){p.hp=p.maxHp;p.mp=p.maxMp;if(!p.alive){p.alive=true;p.respawn=0;}}
   if(c.cleanse){p.stun=0;p.slow=0;p.neuro=0;p.costStreak100=0;}
   if(Number.isFinite(c.gold))this.credit(p,c.gold,p,false);
   if(Number.isFinite(c.level)){
    const lv=Math.max(1,Math.min(18,Math.trunc(c.level)));
    p.level=lv;p.xp=0;p.skillLv=[0,0,0];p.passiveLv=0;p.points=lv;
    this.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
    this.emit({type:'level',to:p.id,team:p.team,level:lv,x:p.x,z:p.z});
   }

   /* Team resources use the authoritative shared pool and the existing sandbox gate. */
   if(c.costAdd!==undefined||c.costSet!==undefined){
    if((c.costAdd!==undefined&&!Number.isFinite(c.costAdd))||(c.costSet!==undefined&&!Number.isFinite(c.costSet)))return false;
    const current=this.costPublic100();
    if(c.costSet!==undefined)this.pool100[p.team]=Math.max(0,Math.min(current.max,Math.trunc(c.costSet)));
    if(c.costAdd!==undefined)this.costAward100(p.team,Math.max(0,Math.min(current.max,Math.trunc(c.costAdd))),p,'dev');
   }

   /* ── 兵线指令 ── */
   if(c.wave)this.spawnWaveFor101(c.wave==='both'||c.wave===true?null:[c.wave]);
   if(c.clearMinions)for(const u of this.units)if(u.kind==='minion'){u.hp=0;u.alive=false;}
   if(c.freezeWave!==undefined){
    this.devFreezeWave101=!!c.freezeWave;
    if(this.devFreezeWave101)this.wave=1e9;else if(this.wave>26)this.wave=26;
   }
   if(c.respawnCamps)for(const u of this.units)if(u.kind==='camp'||u.kind==='crab'){
    u.alive=true;u.hp=u.maxHp;u.respawn=0;
    const h=u.home||{x:u.x,z:u.z};u.x=h.x;u.z=h.z;
   }
   /* 精英兵线：费用池已撤下，这里直接投放，供控制台验证兵种手感 */
   if(Number.isFinite(c.freeWave)){
    if(typeof this.costWave100!=='function')return false;
    if(!this.costWave100(p.team,c.freeWave,true))return false;
   }
   return true;
  }
  return D.intent.call(this,id,c);
 };

 /* 让客户端面板能读回真实开关状态（而不是只信本地按钮）。
    必须显式写 0/1 而不是「只在为真时附带」—— 增量协议只遍历当前快照里的字段，
    如果关闭时字段直接消失，客户端会一直保留旧的 1。 */
 P.snapshot=function(team){
  const s=D.snapshot.call(this,team);
  const map=new Map();
  for(const p of this.players)if(p.kind==='hero')map.set(p.id,p);
  for(const row of s.units){
   const p=map.get(row.id);if(!p)continue;
   row.devGod101=p.devGod101?1:0;
   row.devNoCd101=p.devNoCd101?1:0;
   row.devMana101=p.devMana101?1:0;
  }
  return s;
 };
}

/* Shared simulation: Ines and destructible sentries; runs identically offline and on the LAN host. */
function installInes149(Match){
 const P=Match.prototype,O={};for(const k of ['stats','skill','attack','damage','tick','snapshot','visionSources','visible','move','ai','intent'])O[k]=P[k];
 const isInes=p=>p?.hero==='ines',unit=u=>u&&['hero','minion','camp','crab','summon'].includes(u.kind);
 const state=p=>{const s=p.ines149||(p.ines149={charges:3,recharge:0,last:{},steals:[],wasAlive:true,feeAt:-99});s.rCharges??=2;s.rRecharge??=0;return s;};
 const cooldown=(p,i)=>[(14-(Math.max(1,p.skillLv[0])-1)),(13-(Math.max(1,p.skillLv[1])-1)),(30-6*(Math.max(1,p.skillLv[2])-1))][i]*100/(100+Math.max(0,p.haste||0));
 P.sentries149=function(p){return this.units.filter(u=>u.kind==='sentry'&&u.alive&&u.owner===p.id).sort((a,b)=>a.order149-b.order149);};
 P.sentryTarget149=function(p){const r=45+10*(Math.max(1,p.skillLv[2])-1);return this.sentries149(p).find(u=>dist(p,u)<=r+.001);};
 P.placeSentry149=function(p,point){const q=this.nav.resolve(point.x,point.z),u=this.add({id:'sentry'+ ++this.seq,kind:'sentry',role:'inesSentry',name:'影哨',team:p.team,owner:p.id,x:q.x,z:q.z,maxHp:Math.round(250+p.maxHp*.30),armor:0,mr:0,ad:0,range:0,radius149:10.5,order149:this.seq,pickAt149:this.t+.4,expires149:this.t+60});const all=this.sentries149(p);while(all.length>3)all.shift().alive=false;this.emit({type:'inesPlace149',from:p.id,to:u.id,hero:'ines',team:p.team,x:u.x,z:u.z});return u;};
 P.pickSentry149=function(p,u,teleport=false){if(!p.alive||!u?.alive||u.owner!==p.id||u.kind!=='sentry')return false;u.alive=false;const s=state(p),cd=cooldown(p,0);if(s.charges<3){s.recharge-=cd*.2;while(s.recharge<=0&&s.charges<3){s.charges++;if(s.charges<3)s.recharge+=cd;}if(s.charges===3)s.recharge=0;}p.buffs.ines2={t:6,duration:6,slot:2};const healed=this.heal(p,p.maxHp*.05,p,'ability',2);if(healed>0)this.emit({type:'passiveHeal',from:p.id,to:p.id,n:Math.round(healed),x:p.x,z:p.z});this.stats(p);this.emit({type:'inesPickup149',from:p.id,hero:'ines',x:u.x,z:u.z,teleport,charges:s.charges,recharge:s.recharge});return true;};
 P.stats=function(p){O.stats.call(this,p);if(isInes(p)){const s=state(p);p.ad+=s.steals.filter(x=>x.until>this.t&&this.players.some(t=>t.id===x.target&&t.alive)&&p.alive).reduce((n,x)=>n+x.amount,0);if(p.buffs.ines1){p.as=Math.min(2.5,p.as*(1.4+.05*(p.skillLv[1]-1)));p.range+=3;}if(p.buffs.ines2)p.ad*=1.15+.05*(Math.max(1,p.skillLv[2])-1);p.atkCd=1/Math.max(.25,p.as);}let lost=0;for(const h of this.players||[])if(isInes(h)&&h.alive)lost+=state(h).steals.filter(x=>x.target===p.id&&x.until>this.t&&p.alive).reduce((n,x)=>n+x.amount,0);p.ad=Math.max(1,p.ad-lost);};
 P.visionSources=function(team){return O.visionSources.call(this,team).concat(this.units.filter(u=>u.alive&&u.kind==='sentry'&&u.team===team).map(u=>({x:u.x,z:u.z,r:u.radius149,detectR:u.radius149,kind:'sentry'})));};
 P.visible=function(team,u,sources){const v=O.visible.call(this,team,u,sources);if(!v||!team||u.team===team)return v;if(u.costElite==='costCleaner'&&(u.cleanerReveal149||0)<=this.t){const src=sources||this.visionSources(team);return src.some(s=>s.detectR>0&&dist(s,u)<=s.detectR)||this.units.some(s=>s.alive&&s.team===team&&unit(s)&&dist(s,u)<=4);}return v;};
 P.move=function(p,...a){if(p.root23>0)return false;return O.move.call(this,p,...a);};
 P.skill=function(p,i,point){
  if(!isInes(p))return O.skill.call(this,p,i,point);
  if(!p.alive||p.stun>0||!Number.isInteger(i)||i<0||i>2||!p.skillLv[i]||((i===1||i===2)&&p.root23>0))return false;
  const s=state(p),sk=this.c.heroes.ines.skills[i],rank=p.skillLv[i];if(i===0?s.charges<=0:i===2?s.rCharges<=0:p.skillCd[i]>0)return false;if(p.mp<sk.mana)return false;
  let target=i===2?this.sentryTarget149(p):null;if(i===2&&!target)return false;
  if(i!==2&&!validPoint(point))return false;
  const from={x:p.x,z:p.z},distance=i===2?0:dist(p,point);if(i!==2&&distance<.15)return false;
  const len=i===0?Math.min(18,distance):Math.min(7,distance),pt=i===2?target:{x:p.x+(point.x-p.x)*len/distance,z:p.z+(point.z-p.z)*len/distance};
  let end=pt;if(i===1){end=from;for(let t=.1;t<=len+.1;t+=.1){const k=Math.min(len,t),q={x:from.x+(pt.x-from.x)*k/len,z:from.z+(pt.z-from.z)*k/len};if(Math.max(Math.abs(q.x),Math.abs(q.z))>this.map.halfX-2||this.map.duel149h&&!this.nav.inside149h(q.x,q.z))break;if(!this.nav.near(q.x,q.z).some(w=>dist(w,q)<w.r+1.05))end=q;}if(dist(from,end)<.1)return false;}
  this.cancelRecall(p,'施法中断');p.mp-=sk.mana;p.anim='attack';p.animUntil=this.t+.35;this.state23(p).attackSeq=(this.state23(p).attackSeq||0)+1;
  if(i===0){s.charges--;if(s.recharge<=0)s.recharge=cooldown(p,0);p.skillCd[0]=s.charges?0:s.recharge;}else if(i===2){s.rCharges--;if(s.rRecharge<=0)s.rRecharge=cooldown(p,2);p.skillCd[2]=s.rCharges?0:s.rRecharge;}else p.skillCd[i]=cooldown(p,i);
  if(i===0||i===1){let fee=0;const ad=p.ad;for(const u of this.enemies(p,Infinity,p,true)){if(!unit(u)||lineDistance(u,from,end)>1.8)continue;const hp=u.hp,shield=u.shield||0;this.damage(p,u,(i===0?60+25*(rank-1)+ad*.8:35+20*(rank-1)+ad*.65),false,false,i);if(u.hp<hp||(u.shield||0)<shield){if(i===1&&u.alive)this.control23(u,'stun',.5);if(!u.noBounty149f)fee=Math.min(3,fee+1);}}this.costAward100(p.team,fee,end,'inesSkill');}
  if(i===0)this.placeSentry149(p,pt);
  if(i===1){p.x=end.x;p.z=end.z;p.dest=null;p.path=null;p.input={x:0,z:0};s.steals=[];s.stealCap=p.ad*.3;s.targetAD={};p.buffs.ines1={t:7,duration:7,slot:1};}
  if(i===2){
   // Resolve the arrival once, using attack power before this pickup's buff.
   const radius=target.radius149||10.5,damage=(sk.arrivalBase||[80,130,180])[rank-1]+p.ad*(sk.arrivalAd??1),hits=[];
   p.x=target.x;p.z=target.z;p.dest=null;p.path=null;p.input={x:0,z:0};
   for(const u of this.enemies(p,radius,target,true)){
    if(!unit(u)&&!(u.kind==='construct'&&!u.chess23))continue;
    const hp=u.hp,shield=u.shield||0;this.damage(p,u,damage,false,false,2);
    if(u.hp<hp||(u.shield||0)<shield)hits.push(u.id);
   }
   this.emit({type:'inesArrival149h',from:p.id,hero:'ines',slot:2,team:p.team,x:target.x,z:target.z,radius,damage,hits});
   this.pickSentry149(p,target,true);
  }
  this.stats(p);this.emit({type:'inesCast149',from:p.id,hero:'ines',slot:i,ox:from.x,oz:from.z,x:i===0?pt.x:p.x,z:i===0?pt.z:p.z});return true;
 };
 P.attack=function(p,u){if(p.costElite==='costCleaner'&&p.cd<=0&&u?.alive&&dist(p,u)<=p.range+1&&this.visible(p.team,u))p.cleanerReveal149=this.t+3;if(!isInes(p))return O.attack.call(this,p,u);
  if(!p.alive||p.stun>0||p.cd>0||!u?.alive||u.team===p.team||!this.visible(p.team,u)||dist(p,u)>p.range+1)return;
  p.cd=p.atkCd;p.anim='attack';p.animUntil=this.t+.42;if(Math.abs(u.z-p.z)>.03)p.face=u.z>=p.z?1:-1;
  const ad=p.ad,attackLife199=p.deaths||0,empowered=!!p.buffs.ines1,flight=empowered?.12+Math.min(.45,dist(p,u)/36):.16;this.emit({type:'attack',from:p.id,to:u.id,hero:'ines',slot:-1,x:u.x,z:u.z,empowered,flight40:flight});
  this.pending13.push({at:this.t+flight,run:()=>{if(!p.alive||!u.alive||(p.deaths||0)!==attackLife199)return;const hp=u.hp,shield=u.shield||0;p.basic23=true;try{this.damage(p,u,ad,false,false,null);}finally{p.basic23=false;}if(u.hp>=hp&&(u.shield||0)>=shield)return;this.emit({type:'inesAttackHit149',from:p.id,to:u.id,hero:'ines',empowered,x:u.x,z:u.z});
   if(p.buffs.ines1&&u.kind==='hero'){const s=state(p);if(u.alive){s.targetAD[u.id]??=u.ad;const count=s.steals.filter(x=>x.target===u.id&&x.until>this.t).length,total=s.steals.reduce((n,x)=>n+x.amount,0),amount=Math.min(s.targetAD[u.id]*.02,Math.max(0,s.stealCap-total));if(count<5&&amount>0)s.steals.push({target:u.id,amount,until:this.t+p.buffs.ines1.t});}if(this.t-s.feeAt>=2){s.feeAt=this.t;this.costAward100(p.team,1,u,'inesAttack');}this.stats(p);this.stats(u);}
  }});
 };
 P.damage=function(p,u,...args){if(u?.kind==='sentry'){if(!p?.alive||!u.alive||u.team===p.team||!(args[0]>0))return;const n=Math.min(u.hp,Math.max(1,Math.round(args[0])));u.hp-=n;u.alive=u.hp>0;this.emit({type:'hit',from:p.id,to:u.id,hero:p.hero,slot:args[3],n,x:u.x,z:u.z});if(!u.alive&&p.kind==='hero')this.credit(p,10,u);return;}const was=!!u?.alive,hp=u?.hp,shield=u?.shield||0;const r=O.damage.call(this,p,u,...args);if(!was||u.hp>=hp&&(u.shield||0)>=shield)return r;
  if(u.costElite==='costCleaner')u.cleanerReveal149=this.t+3;
  if(isInes(p)&&unit(u)){const s=state(p),last=s.last[u.id]??-Infinity;s.last[u.id]=this.t;if(this.t-last>=8&&u.alive){this.control23(u,'root23',.75+.05*(p.passiveLv||0));this.emit({type:'inesRoot149',from:p.id,to:u.id,hero:'ines',x:u.x,z:u.z});}if(!u.alive&&!u.noBounty149f)this.costAward100(p.team,u.kind==='hero'?4:1,u,'inesKill');}
  if(isInes(u)&&!u.alive){const s=state(u);if(s.wasAlive){s.wasAlive=false;this.placeSentry149(u,u);s.steals=[];}}
  return r;
 };
 P.tick=function(dt){
  for(const u of this.units){if(u.kind!=='hero')u.root23=Math.max(0,(u.root23||0)-dt);if(u.kind==='sentry'&&u.alive){if(this.t>=u.expires149){u.alive=false;continue;}for(const e of this.units)if(e.alive&&e.team!==u.team&&unit(e)&&dist(e,u)<=u.radius149){e.slow=Math.max(e.slow||0,.2);e.slowPct23=Math.max(e.slowPct23||0,.25);this.recordHeroDebuff170(u,e,.2,.25);e.revealed||={};e.revealed[u.team]=this.t+.12;}}}
  for(const p of this.players.filter(isInes)){const s=state(p);if(!p.alive&&s.wasAlive){this.placeSentry149(p,p);s.steals=[];}s.wasAlive=p.alive;if(p.skillLv[0]&&s.charges<3){s.recharge-=dt*(p.buffs.blue?1.2:1);while(s.recharge<=0&&s.charges<3){s.charges++;s.recharge+=s.charges<3?cooldown(p,0):0;}if(s.charges===3)s.recharge=0;}if(p.skillLv[2]&&s.rCharges<2){s.rRecharge-=dt*(p.buffs.blue?1.2:1);while(s.rRecharge<=0&&s.rCharges<2){s.rCharges++;if(s.rCharges<2)s.rRecharge+=cooldown(p,2);}if(s.rCharges===2)s.rRecharge=0;}s.steals=s.steals.filter(x=>p.alive&&p.buffs.ines1&&x.until>this.t&&this.players.some(t=>t.id===x.target&&t.alive));p.skillCd[0]=s.charges?0:Math.max(0,s.recharge);for(const id in s.last)if(this.t-s.last[id]>9)delete s.last[id];}
  const r=O.tick.call(this,dt);for(const p of this.players.filter(isInes)){if(p.devNoCd101){state(p).charges=3;state(p).recharge=0;state(p).rCharges=2;state(p).rRecharge=0;}if(p.alive){const u=this.sentries149(p).find(u=>this.t>=u.pickAt149&&dist(p,u)<=3.2);if(u)this.pickSentry149(p,u);}p.skillCd[0]=state(p).charges?0:Math.max(0,state(p).recharge);p.skillCd[2]=state(p).rCharges?0:Math.max(0,state(p).rRecharge);}this.units=this.units.filter(u=>u.kind!=='sentry'||u.alive);return r;
 };
 P.snapshot=function(team){const s=O.snapshot.call(this,team);for(const row of s.units){const u=SnapshotIndex173.find(this,'units',row.id);if(isInes(u)){const st=state(u);row.ines149={charges:st.charges,recharge:st.recharge,rCharges:st.rCharges,rRecharge:st.rRecharge,sentries:this.sentries149(u).map(x=>({id:x.id,x:x.x,z:x.z,order:x.order149})),returnTarget:this.sentryTarget149(u)?.id||null};}if(u.kind==='sentry')for(const k of ['owner','radius149','expires149','order149'])row[k]=u[k];}return s;};
 P.ai=function(p,dt){if(isInes(p)&&p.alive){const s=state(p);if(p.hp<p.maxHp*.3&&this.sentryTarget149(p)&&this.skill(p,2,p))return;if(s.charges>1&&p.skillLv[0]&&this.t>(s.scoutAt||0)&&!this.enemies(p,20).some(u=>u.kind==='hero')){const brush=(this.map.brushes||[]).find(b=>dist(p,b)<18&&dist(p,b)>3&&!this.sentries149(p).some(u=>dist(u,b)<u.radius149));if(brush&&this.skill(p,0,brush))s.scoutAt=this.t+14;}}return O.ai.call(this,p,dt);};
}

/* One owner-bound companion per Q activation. The shared core owns its entire lifecycle. */
/* Q follows its active buff; E lasts seven seconds independently, at its resolved impact. */
function installEyja149f(Match){
 const P=Match.prototype,old={skill:P.skill,tick:P.tick,snapshot:P.snapshot};
 const valid=(m,s)=>{const p=m.players.find(p=>p.id===s.owner);return p?.alive&&!p.timeEnd159F?.until&&m.t<s.expires149f&&(s.eyjaSlot159F===1||p.buffs.eyja0?.t>0)?p:null;};
 P.clearEyja149f=function(p,slot){for(const s of this.units)if(s.eyjaSummon149f&&s.owner===p.id&&(slot===undefined||(s.eyjaSlot159F||0)===slot)){s.alive=false;s.hp=0;s.respawn=0;}};
 P.skill=function(p,i,point){const before=p.buffs?.eyja0,seq=this.eventSeq,r=old.skill.call(this,p,i,point);
  if(p.hero==='eyja'){
   const activated=i===0?p.buffs.eyja0!==before&&p.buffs.eyja0?.t>0:i===1&&r&&this.events.some(e=>e.id>seq&&e.type==='skill'&&e.from===p.id&&e.slot===1);
   if(activated){const impact=i===1?this.events.find(e=>e.id>seq&&e.type==='skill'&&e.from===p.id&&e.slot===1):{x:p.x+4,z:p.z-4},q=this.nav.resolve(impact.x,impact.z),duration=i===0?p.buffs.eyja0.t:7;
    this.clearEyja149f(p,i);
    this.add({id:'eyjaCompanion'+ ++this.seq,kind:'summon',role:'costStar',name:'艾雅法拉的星术师',team:p.team,owner:p.id,eyjaSummon149f:true,eyjaSlot159F:i,noBounty149f:true,x:q.x,z:q.z,maxHp:Math.round(300+p.maxHp*.2),ad:Math.round(30+this.artsPower160(p)*.35),armor:20,mr:20,range:p.range+6,speed:p.speed*1.1,atkCd:1.4,cd:.3,buffs:{},expires149f:this.t+duration});
   }
   if(!p.buffs.eyja0)this.clearEyja149f(p,0);
  }return r;
 };
 P.tick=function(dt=.05){
  for(const s of this.units)if(s.eyjaSummon149f&&(!valid(this,s)||s.expires149f<=this.t+dt))s.alive=false;
  const r=old.tick.call(this,dt);
  for(const s of this.units.filter(s=>s.eyjaSummon149f&&s.alive)){
   const p=valid(this,s);if(!p){s.alive=false;continue;}s.speed=p.speed*1.1;s.target=null;
   if(dist(s,p)>24){const q=this.nav.resolve(p.x+4,p.z-4);s.x=q.x;s.z=q.z;s.path=null;}
   if(s.stun>0)continue;
   const center=s.eyjaSlot159F===1?s:p,targets=this.enemies(p,p.range,center).filter(u=>['hero','minion','camp','crab'].includes(u.kind));
   targets.sort((a,b)=>(a.id===p.target?-1:b.id===p.target?1:dist(a,center)-dist(b,center)));
   const u=targets[0],follow=this.nav.resolve(p.x+4,p.z-4);
   if((s.eyjaSlot159F!==1||!u)&&dist(s,follow)>1.5)this.navigate(s,follow,dt);
   if(!u||s.cd>0)continue;
   s.target=u.id;s.cd=s.atkCd;s.anim='attack';s.animUntil=this.t+.45;s.face=u.z>=s.z?1:-1;
   const flight=Math.max(.22,Math.min(.48,dist(s,u)/36));this.emit({type:'attack',from:s.id,to:u.id,x:u.x,z:u.z,flight40:flight});
   this.pending13.push({at:this.t+flight,flying195:this.projectileMeta195(s,u,flight),run:()=>{if(s.alive&&valid(this,s)&&u.alive&&u.team!==p.team&&!this.schwarzUntargetable149m?.(u))this.damage(p,u,s.ad,true,false,s.eyjaSlot159F||0);}});
  }
  this.units=this.units.filter(s=>!s.eyjaSummon149f||s.alive);return r;
 };
 P.snapshot=function(team){const snap=old.snapshot.call(this,team),byId=SnapshotIndex173.map(this,'units');for(const row of snap.units){const s=byId.get(row.id);if(s?.eyjaSummon149f)for(const k of ['owner','eyjaSummon149f','eyjaSlot159F','noBounty149f','expires149f'])row[k]=s[k];}return snap;};
}

function createBalance149k(){
 const FIELDS={hp:[1,100000],mp:[0,100000],ad:[1,10000],armor:[0,2000],mr:[0,2000],as:[.25,2.5],speed:[1,28],range:[1,40],mpRegen:[0,1000],haste:[0,500],hpPer:[0,10000],mpPer:[0,10000],adPer:[0,1000],armorPer:[0,1000],mrPer:[0,1000],asPer:[0,.5]};
 const EFFECTS=['damage','heal','shield'];
 const obj=(v,label)=>{if(!v||typeof v!=='object'||Object.prototype.toString.call(v)!=='[object Object]')throw Error(label+'必须为对象');};
 const keys=(v,allowed,label)=>{obj(v,label);for(const k of Object.keys(v))if(!allowed.includes(k))throw Error(label+'包含无效字段：'+k);};
 function defaults(heroes,id){if(!Object.hasOwn(heroes,id))throw Error('无效干员');const b=heroes[id].base;return Object.fromEntries(Object.keys(FIELDS).map(k=>[k,k==='range'?heroes[id].range:k==='speed'?15.7:k==='haste'?(b.haste??(id==='ulpian'?15:0)):b[k]??0]));}
 function normalize(raw,heroes){
  if(raw===undefined||raw===null)return{version:1,heroes:{}};
  keys(raw,['version','heroes'],'数值配置');if(raw.version!==1)throw Error('数值配置版本错误');obj(raw.heroes,'干员配置');
  const out={version:1,heroes:{}};
  for(const id of Object.keys(raw.heroes)){
   if(!Object.hasOwn(heroes,id))throw Error('无效干员：'+id);
   const row=raw.heroes[id];keys(row,['base','skills'],'干员配置');const next={},base={};
   if(row.base!==undefined){keys(row.base,Object.keys(FIELDS),'基础属性');const original=defaults(heroes,id);for(const k of Object.keys(row.base)){const v=row.base[k],[lo,hi]=FIELDS[k];if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error(k+'必须在 '+lo+'～'+hi+' 之间');if(v!==original[k])base[k]=v;}if(Object.keys(base).length)next.base=base;}
   if(row.skills!==undefined){if(!Array.isArray(row.skills)||row.skills.length!==3)throw Error('每名干员必须包含 Q/E/R 三组倍率');next.skills=row.skills.map((r,i)=>{keys(r,EFFECTS,'技能倍率');const n={};for(const k of Object.keys(r)){const v=r[k];if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>20)throw Error('技能倍率必须在 0～20 之间');if(v!==1)n[k]=v;}return n;});if(next.skills.every(r=>!Object.keys(r).length))delete next.skills;}
   if(Object.keys(next).length)out.heroes[id]=next;
  }
  return out;
 }
 return{FIELDS,EFFECTS,defaults,normalize};
}
const Balance149k=createBalance149k();
function installDebugBalance149k(Match){
 const P=Match.prototype,O={};for(const k of ['skill','attack','damage','heal','shield23','snapshot','intent'])O[k]=P[k];
 const cp=o=>JSON.parse(JSON.stringify(o));
 P.balancePublic149k=function(){return cp(this.c.balance149k||{version:1,heroes:{}});};
 P.base149k=function(p){return{...this.c.heroes[p.hero].base,...this.c.balance149k?.heroes?.[p.hero]?.base};};
 P.baseRange149k=function(p){return this.c.balance149k?.heroes?.[p.hero]?.base?.range??this.c.heroes[p.hero].range;};
 P.range149k=function(p,n){return Math.max(1,n+this.baseRange149k(p)-this.c.heroes[p.hero].range);};
 P.amount149k=function(p,slot,kind,n){if(!p||!Number.isInteger(slot)||slot<0||slot>2)return n;return n*(this.c.balance149k?.heroes?.[p.hero]?.skills?.[slot]?.[kind]??1);};
 P.with149k=function(p,slot,fn){const old=this.context149k;this.context149k=Number.isInteger(slot)&&slot>=0&&slot<3?{id:p.id,slot}:null;try{return fn();}finally{this.context149k=old;}};
 P.pending149k=function(){const a=[],m=this;Object.defineProperty(a,'push',{value:function(...rows){const c=m.context149k;return Array.prototype.push.apply(this,rows.map(row=>{if(!c||typeof row?.run!=='function')return row;const run=row.run;return{...row,run(){const prior=m.context149k;m.context149k=c;try{return run();}finally{m.context149k=prior;}}};}));}});return a;};
 P.attackSlot149k=function(p){const b=p?.buffs||{};if(p?.hero==='mlynar')return b.mlynar2?2:b.double23||b.mlynarEmp38?1:null;if(p?.hero==='mon3tr')return b.mon3tr2?2:null;if(p?.hero==='exusiai')return b.exusiai2?2:b.exusiai0?0:null;if(p?.hero==='ines')return b.ines1?1:null;if(p?.hero==='zuole'&&b.zuole0)return 0;return Object.values(b).filter(v=>Number.isInteger(v?.slot)&&v.slot>=0&&v.slot<3).sort((a,b)=>b.slot-a.slot)[0]?.slot??null;};
 P.effectSlot149k=function(p,explicit=null,visual=true){if(Number.isInteger(explicit))return explicit>=0&&explicit<3?explicit:null;if(this.context149k?.id===p?.id)return this.context149k.slot;if(visual&&Number.isInteger(p?.visualSlot13)&&p.visualSlot13>=0&&p.visualSlot13<3)return p.visualSlot13;return null;};
 P.skill=function(p,i,...args){return this.with149k(p,i,()=>O.skill.call(this,p,i,...args));};
 P.attack=function(p,...args){return this.with149k(p,this.attackSlot149k(p),()=>O.attack.call(this,p,...args));};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false,tuneSlot149k){const origin=fixed&&tuneSlot149k===undefined&&slot===null?null:this.effectSlot149k(p,tuneSlot149k??slot);n=this.amount149k(p,origin,'damage',n);return O.damage.call(this,p,u,n,magic,trueDmg,slot,fixed);};
 P.heal=function(p,n,source=p,kind='ability',slot=null){if(kind==='ability')n=this.amount149k(source,this.effectSlot149k(source,slot,false),'heal',n);return O.heal.call(this,p,n,source,kind);};
 P.shield23=function(p,u,n,t,slot=null){return O.shield23.call(this,p,u,this.amount149k(p,this.effectSlot149k(p,slot,false),'shield',n),t);};
 P.applyBalance149k=function(raw){if(this.c.devSandbox===false)throw Error('请先开启沙盒调试');const next=Balance149k.normalize(raw,this.c.heroes),previous=this.c.balance149k;const states=this.players.map(p=>({p,h:p.hp/Math.max(1,p.maxHp),m:p.maxMp>0?p.mp/p.maxMp:0}));this.c.balance149k=next;try{for(const s of states){this.stats(s.p);s.p.hp=s.p.alive?Math.max(1,Math.min(s.p.maxHp,s.p.maxHp*s.h)):0;s.p.mp=Math.max(0,Math.min(s.p.maxMp,s.p.maxMp*s.m));}}catch(e){this.c.balance149k=previous;for(const s of states)this.stats(s.p);throw e;}this.emit({type:'balance149k',revision:(this.balanceRevision149k=(this.balanceRevision149k||0)+1)});return this.balancePublic149k();};
 P.snapshot=function(team){const s=O.snapshot.call(this,team);s.balance149k=this.balancePublic149k();s.balanceRevision149k=this.balanceRevision149k||0;return s;};
 // Network clients may submit this profile only through the host-authorized server route.
 P.intent=function(id,c){if(c?.type==='balance149k'||c?.type==='dev'&&(Object.hasOwn(c,'balance149k')||Object.hasOwn(c,'base149k')))return false;return O.intent.call(this,id,c);};
}
installDebugBalance149k(Match);
function installYanDictionary149m(Match){
 const P=Match.prototype,oldSkill=P.skill,states=new WeakMap();
 const ammoSlots={wisdel:[2],typhon:[2],exusiai:[0,2]};
 // Future ammunition skills call begin at activation and consume before checking the final shot.
 // Returning post-refill remaining ammunition prevents a premature last-shot proc or buff removal.
 P.beginAmmo149m=function(p,slot,buff=p?.buffs?.[p?.hero+slot],maximum=buff?.maxCharges??buff?.charges){
  if(!p||!buff||typeof buff!=='object'||!Number.isInteger(slot)||slot<0||slot>2||!Number.isFinite(maximum)||maximum<1)return null;
  const existing=states.get(buff);if(existing)return existing;
  const max=Math.max(1,Math.floor(maximum)),state={owner:p.id,hero:p.hero,slot,max,threshold:Math.floor(max*.3),refill:Math.ceil(max*.3),reached:false};
  states.set(buff,state);return state;
 };
 P.consumeAmmo149m=function(p,slot,amount=1,buff=p?.buffs?.[p?.hero+slot]){
  if(!p||!buff||p.buffs?.[p.hero+slot]!==buff||!Number.isFinite(buff.charges)||!Number.isFinite(amount)||amount<=0)return Math.max(0,buff?.charges||0);
  const state=this.beginAmmo149m(p,slot,buff);
  buff.charges=Math.max(0,Math.floor(buff.charges)-Math.max(1,Math.floor(amount)));
  if(state&&state.owner===p.id&&state.hero===p.hero&&state.slot===slot&&!state.reached&&buff.charges<=state.threshold){
   // Reaching the threshold while unequipped is still the first crossing of this activation.
   state.reached=true;
   if(p.alive&&p.items?.includes('relic_yandictionary')){
    buff.charges+=state.refill;
    this.emit({type:'ammoRefill149m',from:p.id,hero:p.hero,slot,n:state.refill,remaining:buff.charges,max:state.max,x:p.x,z:p.z,team:p.team});
   }
  }
  return buff.charges;
 };
 P.skill=function(p,i,...args){
  const key=p?.hero+i,before=p?.buffs?.[key],result=oldSkill.call(this,p,i,...args),buff=p?.buffs?.[key];
  if(result&&buff&&buff!==before&&ammoSlots[p.hero]?.includes(i))this.beginAmmo149m(p,i,buff);
  return result;
 };
}
installYanDictionary149m(Match);
function installSchwarz149m(Match){
 const P=Match.prototype,O={};for(const k of ['stats','skill','attack','tick','damage','enemies','snapshot','ai','assignRoles38'])O[k]=P[k];
 const isBlack=p=>p?.hero==='schwarz',distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),structure=u=>u?.kind==='tower'||u?.kind==='base';
 const spec=m=>m.c.heroes.schwarz.mechanics149m,rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1));
 const state=p=>p.schwarzState149m||(p.schwarzState149m={readyAt:0,lastProc:null,reserved:null,seq:0,life:0,wasAlive:p.alive});
 const aura=(m,p)=>!!p?.alive&&spec(m).auraHeroes.includes(p.hero)&&[...m.players,p].some(q=>isBlack(q)&&q.alive&&q.team===p.team&&distance(q,p)<=spec(m).auraRange);
 const liveShot=(p,shot)=>p.alive&&state(p).life===shot.life;
 P.schwarzPenFactor149m=function(p){if(!isBlack(p))return 1;const a=spec(this).armorPen,pen=p.schwarzPenShot149m??(a[0]+(a[1]-a[0])*(Math.max(1,Math.min(18,p.level||1))-1)/17);return 1-pen;};
 P.schwarzUntargetable149m=function(p){return isBlack(p)&&p.alive&&(p.buffs?.schwarz1?.untargetableUntil||0)>this.t;};
 P.schwarzRange149m=function(p){return p.buffs?.schwarz2?this.range149k(p,spec(this).r.range[rank(p,2)]):this.baseRange149k(p);};
 P.schwarzCooldown149m=function(p,i){return [spec(this).q,spec(this).e,spec(this).r][i].cd[rank(p,i)]*100/(100+Math.max(0,p.haste||0));};
 P.schwarzNeedsItem149m=function(p,id){const nested=(item,part,seen=new Set())=>{if(seen.has(item))return false;seen.add(item);const recipe=this.c.items.find(x=>x.id===item)?.recipe||[];return recipe.includes(part)||recipe.some(x=>nested(x,part,seen));};return !p.items.some(owned=>owned===id||nested(owned,id));};
 P.stats=function(p){const r=O.stats.call(this,p);if(!this.c.heroes.schwarz)return r;p.schwarzAuraFactor149m=aura(this,p)?1+spec(this).auraAd:1;p.ad*=p.schwarzAuraFactor149m;if(isBlack(p)){state(p);p.range=this.schwarzRange149m(p);const e=p.buffs?.schwarz1;p.speed*=((e?.moveUntil||0)>this.t?1+e.moveBonus:1)*(p.buffs?.schwarz2?1-spec(this).r.movePenalty:1);p.atkCd=1/Math.max(.25,p.as);}return r;};
 P.refreshSchwarzAura149m=function(p){const factor=aura(this,p)?1+spec(this).auraAd:1;if(factor!==(p.schwarzAuraFactor149m||1)){p.ad=p.ad/(p.schwarzAuraFactor149m||1)*factor;p.schwarzAuraFactor149m=factor;}};
 P.endSchwarz149m=function(p,reason='cancel'){if(!p.buffs.schwarz2)return false;delete p.buffs.schwarz2;p.skillCd[2]=this.schwarzCooldown149m(p,2);const s=state(p);if(s.lastProc!==null)s.readyAt=s.lastProc+spec(this).talentPeriod;this.stats(p);this.emit({type:'schwarzAim149m',from:p.id,hero:'schwarz',active:false,ammo:0,duration:0,reason,x:p.x,z:p.z,team:p.team});return true;};
 P.reserveSchwarz149m=function(p,aiming){const s=state(p);if(this.t+1e-8<s.readyAt||s.reserved)return null;return s.reserved={id:++s.seq,life:s.life,bonus:p.ad*(aiming?spec(this).r.talentBonusAd[rank(p,2)]:spec(this).talentBonusAd)};};
 P.releaseSchwarz149m=function(p,token){const s=state(p);if(token&&s.reserved===token)s.reserved=null;};
 P.shotSchwarz149m=function(p,slot,base){const r=p.buffs.schwarz2,s=state(p),rs=spec(this).r,ri=rank(p,2),aiming=!!r,token=(slot!==0||aiming)?this.reserveSchwarz149m(p,aiming):null;
  const shot={slot,base,ad:p.ad,aiming,token,life:s.life,pen:1-this.schwarzPenFactor149m(p),heavy:aiming?rs.heavyBonus[ri]:0,missing:aiming?rs.lastShotMissingHp[ri]:0,last:false,remaining:r?.charges??0};
  if(aiming){shot.remaining=this.consumeAmmo149m(p,2,1,r);shot.last=shot.remaining===0;if(shot.last)this.endSchwarz149m(p,'ammo');}return shot;
 };
 P.hitSchwarz149m=function(p,u,shot,withTalent=true,withLast=true,basic=false){
  if(!liveShot(p,shot)||!u?.alive||u.team===p.team)return false;
  const token=withTalent&&shot.token&&state(p).reserved===shot.token?shot.token:null,heavy=shot.aiming&&spec(this).r.heavyTargets.includes(u.hero),last=withLast&&shot.last&&!structure(u);
  let n=(shot.base+(token?.bonus||0))*(heavy?1+shot.heavy:1);
  if(last){let extra=Math.max(0,u.maxHp-u.hp)*shot.missing;if(u.kind==='camp'||u.kind==='crab')extra=Math.min(extra,u.boss23?spec(this).r.largeMonsterCap:spec(this).r.regularMonsterCap);n+=extra;}
  const hp=u.hp,shield=u.shield||0,hitSeq154=this.eventSeq||0,prior=p.schwarzPenShot149m,visual=p.visualSlot13,wasBasic=p.basic23;p.schwarzPenShot149m=shot.pen;p.visualSlot13=shot.slot>=0?shot.slot:null;p.basic23=basic;
  try{this.damage(p,u,n,false,false,shot.slot>=0?shot.slot:null,false,shot.slot>=0?shot.slot:-1);}finally{p.schwarzPenShot149m=prior;p.visualSlot13=visual;p.basic23=wasBasic;}
  const landed=u.hp<hp||(u.shield||0)<shield||this.events.some(e=>e.id>hitSeq154&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
  if(landed){
   if(token){const s=state(p);s.lastProc=this.t;s.readyAt=this.t+(p.buffs.schwarz2?spec(this).r.talentPeriod[rank(p,2)]:spec(this).talentPeriod);s.reserved=null;}
   if(basic&&p.buffs.schwarz1?.slowReady){const e=p.buffs.schwarz1;u.slow=Math.max(u.slow||0,e.slowDuration);u.slowPct23=Math.max(u.slowPct23||0,e.slow);e.slowReady=false;}
   if(basic&&u.hp<hp&&p.items.includes('relic_blood')&&!structure(u)&&this.t-(p.relicAt13??-99)>=.8){p.relicAt13=this.t;p.skillCd[0]=Math.max(0,p.skillCd[0]-.35);p.skillCd[1]=Math.max(0,p.skillCd[1]-.35);}
   if(basic&&u.hp<hp)this.fire23?.(p,u);
   this.emit({type:'schwarzHit149m',from:p.id,to:u.id,hero:'schwarz',slot:shot.slot,x:u.x,z:u.z,last,aiming:shot.aiming,empowered:!!token,heavy,n:Math.round(hp-u.hp),team:p.team});
  }
  return landed;
 };
 P.skill=function(p,i,point){
  if(!isBlack(p))return O.skill.call(this,p,i,point);
  if(!p.alive||p.stun>0||!Number.isInteger(i)||i<0||i>2||!p.skillLv[i])return false;
  if(i===2&&p.buffs.schwarz2){if(this.schwarzAI149m===p.id)return false;return this.endSchwarz149m(p,'cancel');}
  if(p.skillCd[i]>0||p.mp<this.c.heroes.schwarz.skills[i].mana)return false;
  const sk=this.c.heroes.schwarz.skills[i],s=spec(this),idx=rank(p,i),from={x:p.x,z:p.z};if(!validPoint(point)||distance(p,point)<.01)point={x:p.x+(p.face>=0?1:-1)*10,z:p.z};
  if(i===1&&this.schwarzAI149m===p.id){if(distance(p,point)>9||p.hp>p.maxHp*.7)return false;point={x:p.x-(point.x-p.x),z:p.z-(point.z-p.z)};}
  const d=distance(p,point)||1,dx=(point.x-p.x)/d,dz=(point.z-p.z)/d;
  p.mp-=sk.mana;this.cancelRecall(p,'技能中断');p.anim='attack';p.animUntil=this.t+.45;if(Math.abs(dz)>.01)p.face=dz>=0?1:-1;
  if(i===0){
   const aiming=!!p.buffs.schwarz2,rr=aiming?this.schwarzRange149m(p):this.range149k(p,s.q.range),base=(s.q.base[idx]+p.ad*s.q.ad)*(aiming?s.r.shotAd[rank(p,2)]:1),shot=this.shotSchwarz149m(p,0,base),id='sq149m-'+(++state(p).seq);
   p.skillCd[0]=this.schwarzCooldown149m(p,0);const to={x:from.x+dx*rr,z:from.z+dz*rr};(this.schwarzProjectiles149m||(this.schwarzProjectiles149m=[])).push({id,p,shot,x:from.x,z:from.z,dx,dz,distance:0,max:rr,width:s.q.width,speed:s.q.speed,updatedAt:this.t,hit:new Set(),talentUsed:false,lastUsed:false});
   this.emit({type:'skill',from:p.id,hero:'schwarz',slot:0,x:to.x,z:to.z,ox:from.x,oz:from.z,team:p.team});this.emit({type:'schwarzShot149m',from:p.id,hero:'schwarz',slot:0,x:from.x,z:from.z,tx:to.x,tz:to.z,range:rr,width:s.q.width,flight:rr/s.q.speed,speed:s.q.speed,aiming:shot.aiming,empowered:!!shot.token,last:shot.last,ammo:shot.remaining,max:s.r.ammo,team:p.team,projectileId:id});
  }else if(i===1){
   let to=from;const reach=Math.min(d,s.e.dash);for(let q=.2;q<=reach+.001;q+=.2){const at={x:from.x+dx*Math.min(q,reach),z:from.z+dz*Math.min(q,reach)},resolved=this.nav.resolve(at.x,at.z);if(distance(at,resolved)>.05)break;to=at;}
   p.x=to.x;p.z=to.z;p.dest=null;p.path=null;p.input={x:0,z:0};p.buffs.schwarz1={t:s.e.empowerDuration,duration:s.e.empowerDuration,slot:1,untargetableUntil:this.t+s.e.untargetable,moveUntil:this.t+s.e.moveDuration,moveBonus:s.e.moveBonus[idx],slow:s.e.slow[idx],slowDuration:s.e.slowDuration,slowReady:true};p.skillCd[1]=this.schwarzCooldown149m(p,1);this.stats(p);
   this.emit({type:'skill',from:p.id,hero:'schwarz',slot:1,x:p.x,z:p.z,ox:from.x,oz:from.z,team:p.team});this.emit({type:'schwarzDash149m',from:p.id,hero:'schwarz',ox:from.x,oz:from.z,x:p.x,z:p.z,duration:s.e.untargetable,team:p.team});
  }else{
   const b=p.buffs.schwarz2={t:s.r.duration,duration:s.r.duration,slot:2,charges:s.r.ammo,maxCharges:s.r.ammo};this.beginAmmo149m(p,2,b,s.r.ammo);p.skillCd[2]=0;const st=state(p);if(st.lastProc!==null)st.readyAt=Math.min(st.readyAt,st.lastProc+s.r.talentPeriod[idx]);this.stats(p);this.emit({type:'skill',from:p.id,hero:'schwarz',slot:2,x:p.x,z:p.z,team:p.team});this.emit({type:'schwarzAim149m',from:p.id,hero:'schwarz',active:true,ammo:s.r.ammo,duration:s.r.duration,x:p.x,z:p.z,team:p.team});
  }
  return true;
 };
 P.attack=function(p,u){
  if(this.schwarzUntargetable149m(u))return false;
  if(!isBlack(p))return O.attack.call(this,p,u);
  if(!p.alive||p.cd>0||p.stun>0||!u?.alive||u.team===p.team||u.chess23||!this.visible(p.team,u)||distance(p,u)>this.schwarzRange149m(p)+1)return false;
  const from={x:p.x,z:p.z},aiming=!!p.buffs.schwarz2,base=p.ad*(aiming?spec(this).r.shotAd[rank(p,2)]:1),shot=this.shotSchwarz149m(p,aiming?2:-1,base),flight=Math.max(.08,distance(from,u)/55);
  p.cd=aiming?Math.max(spec(this).r.minimumAttackInterval,p.atkCd):p.atkCd;p.anim='attack';p.animUntil=this.t+.45;if(Math.abs(u.z-p.z)>.03)p.face=u.z>=p.z?1:-1;
  this.emit({type:'attack',from:p.id,to:u.id,hero:'schwarz',slot:shot.slot,x:u.x,z:u.z,ox:from.x,oz:from.z,team:p.team,flight40:flight});this.emit({type:'schwarzShot149m',from:p.id,to:u.id,hero:'schwarz',slot:shot.slot,x:from.x,z:from.z,tx:u.x,tz:u.z,range:distance(from,u),width:1,flight,speed:55,aiming:shot.aiming,empowered:!!shot.token,last:shot.last,ammo:shot.remaining,max:spec(this).r.ammo,team:p.team});
  this.pending13.push({at:this.t+flight,flying195:this.projectileMeta195(p,u,flight,null,0,shot.token),run:()=>{try{this.hitSchwarz149m(p,u,shot,true,true,true);}finally{this.releaseSchwarz149m(p,shot.token);}}});return true;
 };
 P.enemies=function(p,r,pt,blind=false){const list=O.enemies.call(this,p,r,pt,blind);return blind?list:list.filter(u=>!this.schwarzUntargetable149m(u));};
 P.damage=function(p,u,...args){const alive=!!u?.alive,active=isBlack(u)&&u.buffs?.schwarz2,r=O.damage.call(this,p,u,...args);if(alive&&isBlack(u)&&!u.alive){const st=state(u);st.life++;st.reserved=null;st.wasAlive=false;u.respawn=Math.ceil(u.respawn*spec(this).respawnMultiplier);if(active)u.skillCd[2]=this.schwarzCooldown149m(u,2);}return r;};
 P.tick=function(dt=.05){
  if(this.result)return O.tick.call(this,dt);
  if(this.c.heroes.schwarz)for(const p of this.players)if(isBlack(p)&&p.buffs?.schwarz2&&p.buffs.schwarz2.t<=dt+1e-8)this.endSchwarz149m(p,'expired');
  const result=O.tick.call(this,dt);
  for(const pr of this.schwarzProjectiles149m||[]){
   if(pr.done)continue;const {p,shot}=pr;if(!liveShot(p,shot)){pr.done=true;this.releaseSchwarz149m(p,shot.token);continue;}
   const elapsed=Math.max(0,this.t-pr.updatedAt),step=Math.min(pr.max-pr.distance,this.projectileStep195(pr,elapsed));if(step<=0)continue;const a={x:pr.x,z:pr.z},b={x:pr.x+pr.dx*step,z:pr.z+pr.dz*step};pr.updatedAt=this.t;
   const candidates=this.enemies(p,Infinity,p,true).filter(u=>!structure(u)&&!pr.hit.has(u.id)&&lineDistance(u,a,b)<=pr.width/2+1).sort((u,v)=>((u.x-a.x)*pr.dx+(u.z-a.z)*pr.dz)-((v.x-a.x)*pr.dx+(v.z-a.z)*pr.dz));
   for(const u of candidates){pr.hit.add(u.id);const talent=!!shot.token&&!pr.talentUsed,last=shot.last&&!pr.lastUsed;if(this.hitSchwarz149m(p,u,shot,talent,last,false)){if(talent)pr.talentUsed=true;if(last)pr.lastUsed=true;}}
   pr.x=b.x;pr.z=b.z;pr.distance+=step;if(pr.distance>=pr.max-1e-8){pr.done=true;this.releaseSchwarz149m(p,shot.token);}
  }
  if(this.schwarzProjectiles149m)this.schwarzProjectiles149m=this.schwarzProjectiles149m.filter(p=>!p.done);
  if(this.c.heroes.schwarz)for(const p of this.players){if(isBlack(p)){const st=state(p);if(p.alive&&!st.wasAlive){st.readyAt=this.t;st.lastProc=null;st.reserved=null;}st.wasAlive=p.alive;this.stats(p);}else if(spec(this).auraHeroes.includes(p.hero))this.refreshSchwarzAura149m(p);}
  return result;
 };
 P.snapshot=function(team){const s=O.snapshot.call(this,team);if(!this.c.heroes.schwarz)return s;for(const row of s.units){const p=SnapshotIndex173.find(this,'players',row.id);if(isBlack(p)){const st=state(p);row.schwarz149m={ready:this.t>=st.readyAt&&!st.reserved,readyIn:Math.max(0,st.readyAt-this.t),armorPen:1-this.schwarzPenFactor149m(p),untargetable:this.schwarzUntargetable149m(p),aura:aura(this,p),aiming:!!p.buffs?.schwarz2,ammo:p.buffs?.schwarz2?.charges||0,max:spec(this).r.ammo};}}return s;};
 P.ai=function(p,dt){if(!isBlack(p))return O.ai.call(this,p,dt);const prior=this.schwarzAI149m;this.schwarzAI149m=p.id;try{return O.ai.call(this,p,dt);}finally{this.schwarzAI149m=prior;}};
 P.assignRoles38=function(){const r=O.assignRoles38.call(this);if(!this.c.heroes.schwarz)return r;if(this.teamSize149h!==1)for(const p of this.players.filter(p=>p.bot&&isBlack(p))){if(p.lane!=='bot'){const swap=this.players.find(q=>q!==p&&q.bot&&q.team===p.team&&q.lane==='bot');if(swap){swap.lane=p.lane;swap.homeLane38=p.lane;swap.path=null;swap.routeIndex=1;}p.lane='bot';p.homeLane38='bot';p.path=null;p.routeIndex=1;}p.support38=false;p.summons=['flash','heal'];}for(const p of this.players)if(spec(this).auraHeroes.includes(p.hero))this.stats(p);return r;};
}
installSchwarz149m(Match);
function installRelicSmallCore149q(Match){
 const P=Match.prototype,oldTick=P.tick,oldPurchase=P.purchase;
 // Extra recovery uses the shared healing rules and actual elapsed match time.
 P.tick=function(dt=.05){const before=this.t,result=oldTick.apply(this,arguments),elapsed=this.t-before;if(!(elapsed>0)||!Number.isFinite(elapsed)||this.result)return result;for(const p of this.players){if(!p.alive)continue;let regen=0;for(const id of p.items||[]){const it=this.c.items.find(i=>i.id===id);regen+=Math.max(0,Number(it?.regenHp149q)||0);}if(regen>0)this.heal(p,regen*elapsed,p,'regen');}return result;};
 // Bots save for their recommended equipment through the same real purchase path.
 P.purchase=function(p,id){const result=oldPurchase.apply(this,arguments);if(result||!p?.bot)return result;const q=SYSTEMS.quote(this.c.items,p.items,id);if(!q?.item||q.conflict||p.gold>=q.cost)return result;const available=p.items.slice(),missing=[];for(const part of q.item.recipe||[]){const ix=available.indexOf(part);if(ix>=0)available.splice(ix,1);else{const it=this.c.items.find(i=>i.id===part);if(it?.small149q&&it.cost<=p.gold)missing.push(it);}}missing.sort((a,b)=>a.cost-b.cost);for(const it of missing)if(oldPurchase.call(this,p,it.id))return true;return result;};
}
installRelicSmallCore149q(Match);
/* INES149Q core: E / walking pickup / allied fountain HP */
/* BALANCE149R core */
function installCeobe149w(Match){
 const P=Match.prototype,O={};for(const k of ['stats','skill','attack','damage','tick','snapshot','assignRoles38'])O[k]=P[k];
 const isCeobe=p=>p?.hero==='ceobe',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),building=u=>['tower','base'].includes(u?.kind),spec=m=>m.c.heroes.ceobe.mechanics149w;
/* CEOBE_E194_CORE_BEGIN */
 // The existing hot-knife cadence uses exactly this live AS / level-1 base AS basis.
 P.ceobeAmmo194=function(p){const base=Number(this.base149k(p).as)||.76,ratio=Math.max(0,Number(p.as)||0)/Math.max(.05,base);return Math.max(10,Math.min(20,Math.floor(10*ratio+1e-9)));};
/* CEOBE_E194_CORE_END */
 const rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1));
 const state=p=>p.ceobeState149w||(p.ceobeState149w={target:null,stacks:0,last:-Infinity,life:0,seq:0,wasAlive:p.alive});
 const live=(p,life)=>p.alive&&state(p).life===life;
 P.ceobeCooldown149w=function(p,i){return [spec(this).q,spec(this).e,spec(this).r][i].cd[rank(p,i)]*100/(100+Math.max(0,p.haste||0));};
 P.stats=function(p){const r=O.stats.call(this,p);if(isCeobe(p)&&this.c.heroes.ceobe){state(p);if(p.buffs.ceobe1)p.speed*=1+spec(this).e.moveBonus;p.range=this.baseRange149k(p);p.atkCd=p.buffs.ceobe1?Math.max(spec(this).e.minimumInterval,spec(this).e.interval*(this.base149k(p).as||.76)/Math.max(.05,p.as)):1/Math.max(.25,p.as);}return r;};
 P.endCeobe149w=function(p,reason='cancel'){if(!p.buffs.ceobe1)return false;const castMax=p.buffs.ceobe1.maxCharges;delete p.buffs.ceobe1;p.skillCd[1]=this.ceobeCooldown149w(p,1);this.stats(p);this.emit({type:'ceobeVolley149w',from:p.id,hero:'ceobe',active:false,ammo:0,max:castMax,duration:0,reason,x:p.x,z:p.z,team:p.team});return true;};
 P.clearCeobe149w=function(p,reason='death'){
  const s=state(p);s.life++;s.target=null;s.stacks=0;s.last=-Infinity;s.wasAlive=p.alive;if(s.windup)s.windup.cancelled=true;
  for(const a of this.ceobeAxes149w||[])if(a.owner===p.id&&!a.done){a.done=true;this.emit({type:'ceobeAxe149w',action:'expire',active:false,from:p.id,hero:'ceobe',axeId:a.id,x:a.x,z:a.z,reason,team:p.team});}
  for(const pr of this.ceobeProjectiles149w||[])if(pr.p===p)pr.done=true;
  for(const [id,flight]of this.ceobeFlights149w||[])if(flight.p===p)this.ceobeEnd149w(p,id);
 };
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false,...rest){
  /* PASSIVE154 real-hit audit */
  const wasAlive=!!u?.alive,hp=u?.hp,shield=u?.shield||0,hitSeq154=this.eventSeq||0,own=isCeobe(p)&&p.alive&&this.c.heroes.ceobe,depth=this.ceobeDamageDepth149w||0;
  const root=own&&depth===0&&!fixed&&slot!==3&&!p.ceobeNoPassive149w,boost=own&&depth===0?(p.ceobeDamageFactor149w??(p.buffs?.ceobe1?1+spec(this).e.damageBonus:1)):1;
  this.ceobeDamageDepth149w=depth+1;let result;
  try{result=O.damage.call(this,p,u,n*boost,magic,trueDmg,slot,fixed,...rest);}finally{this.ceobeDamageDepth149w=depth;}
  const landed=wasAlive&&(u.hp<hp||(u.shield||0)<shield||this.events.some(e=>e.id>hitSeq154&&e.type==='hit'&&e.from===p?.id&&e.to===u?.id&&e.n>0));
  if(root&&landed&&!building(u)){
   const s=state(p),ps=spec(this).passive;s.stacks=s.target===u.id&&this.t-s.last<=ps.reset+1e-8?Math.min(Math.round(ps.max/ps.step),s.stacks+1):1;s.target=u.id;s.last=this.t;
   const coefficient=Math.min(ps.max,s.stacks*ps.step),bonus=Math.max(0,u.armor||0)*coefficient;
   if(u.alive&&bonus>0){const prior=this.extra23;this.extra23=true;this.ceobeDamageDepth149w=depth+1;try{O.damage.call(this,p,u,bonus*boost,true,false,3,false,-1);}finally{this.ceobeDamageDepth149w=depth;this.extra23=prior;}}
   this.emit({type:'ceobeShell149w',from:p.id,to:u.id,hero:'ceobe',stacks:s.stacks,coefficient,x:u.x,z:u.z,team:p.team});
  }
  if(wasAlive&&isCeobe(u)&&!u.alive){this.clearCeobe149w(u);u.skillCd[1]=Math.max(u.skillCd[1],this.ceobeCooldown149w(u,1));}
  return result;
 };
 P.hitCeobe149w=function(p,u,n,magic,slot,boost=1,passive=true){
  if(!p.alive||!u?.alive||u.team===p.team)return false;
  const hp=u.hp,shield=u.shield||0,hitSeq154=this.eventSeq||0,f=p.ceobeDamageFactor149w,no=p.ceobeNoPassive149w,visual=p.visualSlot13;
  p.ceobeDamageFactor149w=boost;p.ceobeNoPassive149w=!passive;p.visualSlot13=slot>=0?slot:null;
  try{this.damage(p,u,n,magic,false,slot>=0?slot:null,false,slot>=0?slot:-1);}finally{p.ceobeDamageFactor149w=f;p.ceobeNoPassive149w=no;p.visualSlot13=visual;}
  return u.hp<hp||(u.shield||0)<shield||this.events.some(e=>e.id>hitSeq154&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
 };
 P.ceobeShot149w=function(p,weapon,slot,from,to,extra={}){
  const st=state(p),s=spec(this),speed=weapon==='axe'?s.q.speed:weapon==='spear'?s.r.speed:s.basic.speed,range=D(from,to),id='ceobe149w-'+p.id+'-'+(++st.seq),projectile=weapon==='normal'?'bolt':weapon;
  (this.ceobeFlights149w||(this.ceobeFlights149w=new Map())).set(id,{p});
  const ev={type:'ceobeShot149w',from:p.id,hero:'ceobe',slot,weapon,projectile,projectileId:id,x:from.x,z:from.z,tx:to.x,tz:to.z,range,speed,flight:range/speed,team:p.team,...extra};this.emit(ev);return ev;
 };
 P.ceobeEnd149w=function(p,projectileId){if(!this.ceobeFlights149w?.has(projectileId))return false;this.ceobeFlights149w.delete(projectileId);this.emit({type:'ceobeEnd149w',from:p.id,hero:'ceobe',projectileId,x:p.x,z:p.z,team:p.team});return true;};
 P.skill=function(p,i,point){
  if(!isCeobe(p))return O.skill.call(this,p,i,point);
  if(!p.alive||p.stun>0||!Number.isInteger(i)||i<0||i>2||!p.skillLv?.[i])return false;
  if(i===1&&p.buffs.ceobe1){if(this.ceobeAI149w===p.id)return false;return this.endCeobe149w(p,'cancel');}
  const sk=this.c.heroes.ceobe.skills[i],s=spec(this),ix=rank(p,i);if(p.skillCd[i]>0||p.mp<sk.mana)return false;
  if(!validPoint(point)||D(p,point)<.01)point={x:p.x+(p.face>=0?1:-1)*10,z:p.z};
  const from={x:p.x,z:p.z},len=D(p,point)||1,dx=(point.x-p.x)/len,dz=(point.z-p.z)/len,life=state(p).life,boost=p.buffs.ceobe1?1+s.e.damageBonus:1;
  p.mp-=sk.mana;this.cancelRecall(p,'技能中断');p.anim='attack';p.animUntil=this.t+.45;if(Math.abs(dz)>.01)p.face=dz>=0?1:-1;
  if(i===1){const castMax=this.ceobeAmmo194(p);p.ceobeLastMax194=castMax;const b=p.buffs.ceobe1={t:s.e.duration,duration:s.e.duration,slot:1,charges:castMax,maxCharges:castMax,castMax194:castMax};this.beginAmmo149m(p,1,b,castMax);p.skillCd[1]=0;this.stats(p);this.emit({type:'skill',from:p.id,hero:'ceobe',slot:1,x:p.x,z:p.z,ox:from.x,oz:from.z,team:p.team});this.emit({type:'ceobeVolley149w',from:p.id,hero:'ceobe',active:true,ammo:castMax,max:castMax,duration:s.e.duration,x:p.x,z:p.z,team:p.team});return true;}
  p.skillCd[i]=this.ceobeCooldown149w(p,i);
  const range=i===0?this.range149k(p,s.q.range):Math.max(s.r.range,Math.hypot((this.map.halfX||84)*2,(this.map.halfZ||this.map.halfX||84)*2)+4),to={x:from.x+dx*range,z:from.z+dz*range},weapon=i===0?'axe':'spear';
  this.emit({type:'skill',from:p.id,hero:'ceobe',slot:i,x:to.x,z:to.z,ox:from.x,oz:from.z,team:p.team});
  const windup=i===2?{life,cancelled:false}:null;if(windup)state(p).windup=windup;
  const launch=()=>{
   if(windup&&state(p).windup===windup)state(p).windup=null;
   if(!live(p,life)||i===2&&(p.stun>0||windup.cancelled)){this.emit({type:'ceobeWindup149w',from:p.id,hero:'ceobe',slot:i,active:false,cancelled:true,x:from.x,z:from.z,team:p.team});return;}
   const v=i===0?s.q:s.r,ev=this.ceobeShot149w(p,weapon,i,from,to,{width:v.width});
   (this.ceobeProjectiles149w||(this.ceobeProjectiles149w=[])).push({id:ev.projectileId,p,life,weapon,slot:i,x:from.x,z:from.z,dx,dz,distance:0,max:range,width:v.width,speed:v.speed,at:this.t,ad:p.ad,ap:p.ap||0,base:v.base[ix],boost});
  };
  if(i===2){this.emit({type:'ceobeWindup149w',from:p.id,hero:'ceobe',slot:2,active:true,duration:s.r.windup,x:from.x,z:from.z,tx:to.x,tz:to.z,team:p.team});this.pending13.push({at:this.t+s.r.windup-1e-8,run:launch});}else launch();return true;
 };
 const oldAI=P.ai;P.ai=function(p,dt){if(!isCeobe(p))return oldAI.call(this,p,dt);const old=this.ceobeAI149w;this.ceobeAI149w=p.id;try{return oldAI.call(this,p,dt);}finally{this.ceobeAI149w=old;}};
 P.attack=function(p,u){
  if(!isCeobe(p))return O.attack.call(this,p,u);
  if(!p.alive||p.cd>0||p.stun>0||!u?.alive||u.team===p.team||u.chess23||this.schwarzUntargetable149m?.(u)||!this.visible(p.team,u)||D(p,u)>this.baseRange149k(p)+1)return false;
  const s=spec(this),b=p.buffs.ceobe1,empowered=!!b,weapon=empowered?'knife':'normal',slot=empowered?1:-1,from={x:p.x,z:p.z},target={x:u.x,z:u.z},life=state(p).life,n=p.ad+(p.ap||0)*s.basic.ap,boost=empowered?1+s.e.damageBonus:1,flight=Math.max(.08,D(from,u)/s.basic.speed);
  p.cd=empowered?Math.max(s.e.minimumInterval,s.e.interval*(this.base149k(p).as||.76)/Math.max(.05,p.as)):p.atkCd;p.anim='attack';p.animUntil=this.t+Math.min(.45,p.cd);if(Math.abs(u.z-p.z)>.03)p.face=u.z>=p.z?1:-1;
  let ammo=b?.charges||0;if(b){ammo=this.consumeAmmo149m(p,1,1,b);if(ammo<=0)this.endCeobe149w(p,'ammo');}
  this.emit({type:'attack',from:p.id,to:u.id,hero:'ceobe',slot,x:u.x,z:u.z,ox:from.x,oz:from.z,team:p.team,flight40:flight});const shot=this.ceobeShot149w(p,weapon,slot,from,target,{to:u.id,target:u.id,flight,ammo,max:b?.maxCharges??p.ceobeLastMax194??this.ceobeAmmo194(p),width:1});
  this.pending13.push({at:this.t+flight,flying195:this.projectileMeta195(p,u,flight,shot.projectileId),run:()=>{if(!live(p,life)||!u.alive||u.team===p.team){this.ceobeEnd149w(p,shot.projectileId);return;}const hp=u.hp,basic=p.basic23;p.basic23=true;let landed;try{landed=this.hitCeobe149w(p,u,n,true,slot,boost);}finally{p.basic23=basic;}if(landed){if(u.hp<hp&&p.items.includes('relic_blood')&&!building(u)&&this.t-(p.relicAt13??-99)>=.8){p.relicAt13=this.t;p.skillCd[0]=Math.max(0,p.skillCd[0]-.35);p.skillCd[1]=Math.max(0,p.skillCd[1]-.35);}this.fire23?.(p,u);this.emit({type:'ceobeHit149w',from:p.id,to:u.id,hero:'ceobe',slot,weapon,projectile:weapon==='normal'?'bolt':weapon,projectileId:shot.projectileId,x:u.x,z:u.z,n:Math.round(hp-u.hp),team:p.team});}this.ceobeEnd149w(p,shot.projectileId);}});return true;
 };
 P.tick=function(dt=.05){
  if(this.result)return O.tick.call(this,dt);
  if(this.c.heroes.ceobe)for(const p of this.players)if(isCeobe(p)){if(state(p).windup&&p.stun>0)state(p).windup.cancelled=true;if(p.buffs.ceobe1&&p.buffs.ceobe1.t<=dt+1e-8)this.endCeobe149w(p,'expired');}
  const result=O.tick.call(this,dt);if(!this.c.heroes.ceobe)return result;
  for(const p of this.players)if(isCeobe(p)){const st=state(p);if(!p.alive&&st.wasAlive)this.clearCeobe149w(p);else if(p.alive&&!st.wasAlive){st.target=null;st.stacks=0;st.last=-Infinity;}st.wasAlive=p.alive;if(st.target&&this.t-st.last>spec(this).passive.reset){st.target=null;st.stacks=0;}this.stats(p);}
  for(const pr of this.ceobeProjectiles149w||[]){
   if(pr.done)continue;const p=pr.p;if(!live(p,pr.life)){pr.done=true;this.ceobeEnd149w(p,pr.id);continue;}const step=Math.min(pr.max-pr.distance,this.projectileStep195(pr,Math.max(0,this.t-pr.at)));if(step<=0)continue;
   const a={x:pr.x,z:pr.z},b={x:pr.x+pr.dx*step,z:pr.z+pr.dz*step},units=this.enemies(p,Infinity,p,true).filter(u=>!building(u)&&(pr.slot!==2||u.kind==='hero')&&lineDistance(u,a,b)<=pr.width/2+1).sort((u,v)=>((u.x-a.x)*pr.dx+(u.z-a.z)*pr.dz)-((v.x-a.x)*pr.dx+(v.z-a.z)*pr.dz));
   const u=units[0];if(u){const hp=u.hp,s=spec(this),v=pr.slot===0?s.q:s.r,missing=Math.max(0,u.maxHp-u.hp),landed=this.hitCeobe149w(p,u,pr.base+pr.ad*v.ad+pr.ap*v.ap,pr.slot===0,pr.slot,pr.boost);
    if(landed){if(pr.slot===0){u.slow=Math.max(u.slow||0,s.q.slowDuration);u.slowPct23=Math.max(u.slowPct23||0,s.q.slow);if(u.kind==='hero'){
      const id='ceobeAxe149w-'+p.id+'-'+(++state(p).seq),axe={id,owner:p.id,team:p.team,x:u.x,z:u.z,expires:this.t+s.q.axeDuration,armed:this.t+s.q.pickupDelay,pickupRadius:s.q.pickupRadius,life:pr.life};(this.ceobeAxes149w||(this.ceobeAxes149w=[])).push(axe);this.emit({type:'ceobeAxe149w',action:'drop',active:true,axeId:id,from:p.id,hero:'ceobe',x:axe.x,z:axe.z,duration:s.q.axeDuration,pickupRadius:axe.pickupRadius,team:p.team});
     }}else if(u.alive&&missing>0){const f=p.ceobeDamageFactor149w,no=p.ceobeNoPassive149w;p.ceobeDamageFactor149w=pr.boost;p.ceobeNoPassive149w=true;try{this.damage(p,u,missing*s.r.missingHp,false,true,2,false,2);}finally{p.ceobeDamageFactor149w=f;p.ceobeNoPassive149w=no;}}
     this.emit({type:'ceobeHit149w',from:p.id,to:u.id,hero:'ceobe',slot:pr.slot,weapon:pr.weapon,projectile:pr.weapon,projectileId:pr.id,x:u.x,z:u.z,n:Math.round(hp-u.hp),team:p.team});
    }pr.done=true;this.ceobeEnd149w(p,pr.id);
   }
   pr.x=b.x;pr.z=b.z;pr.distance+=step;pr.at=this.t;if(pr.distance>=pr.max-1e-8){pr.done=true;this.ceobeEnd149w(p,pr.id);}
  }
  this.ceobeProjectiles149w=(this.ceobeProjectiles149w||[]).filter(p=>!p.done);
  for(const a of this.ceobeAxes149w||[]){if(a.done)continue;const p=this.players.find(p=>p.id===a.owner),dead=!p||!live(p,a.life),expired=this.t>=a.expires;if(dead||expired){a.done=true;this.emit({type:'ceobeAxe149w',action:'expire',active:false,axeId:a.id,from:a.owner,hero:'ceobe',x:a.x,z:a.z,team:a.team});}else if(this.t>=a.armed&&D(p,a)<=a.pickupRadius){a.done=true;p.skillCd[0]=0;this.emit({type:'ceobeAxe149w',action:'pickup',active:false,axeId:a.id,from:p.id,hero:'ceobe',x:a.x,z:a.z,team:p.team});}}
  this.ceobeAxes149w=(this.ceobeAxes149w||[]).filter(a=>!a.done);return result;
 };
 P.snapshot=function(team){const out=O.snapshot.call(this,team);if(!this.c.heroes.ceobe)return out;for(const row of out.units){const p=SnapshotIndex173.find(this,'players',row.id);if(isCeobe(p)){const s=state(p),active=p.buffs?.ceobe1;row.ceobe149w={target:s.target,stacks:s.stacks,coefficient:Math.min(spec(this).passive.max,s.stacks*spec(this).passive.step),resetIn:Math.max(0,spec(this).passive.reset-(this.t-s.last)),ammo:active?.charges||0,maxAmmo:active?.maxCharges??p.ceobeLastMax194??this.ceobeAmmo194(p),active:!!active};}}
  out.ceobeAxes149w=(this.ceobeAxes149w||[]).filter(a=>!a.done&&(!team||a.team===team||this.visible(team,a))).map(a=>({id:a.id,owner:a.owner,team:a.team,x:a.x,z:a.z,remaining:Math.max(0,a.expires-this.t),pickupRadius:a.pickupRadius}));return out;
 };
 P.assignRoles38=function(){const r=O.assignRoles38.call(this);if(!this.c.heroes.ceobe||this.teamSize149h===1)return r;for(const p of this.players.filter(p=>p.bot&&isCeobe(p))){if(p.lane!=='mid'){const other=this.players.find(q=>q!==p&&q.bot&&q.team===p.team&&q.lane==='mid');if(other){other.lane=p.lane;other.homeLane38=p.lane;other.path=null;other.routeIndex=1;}p.lane='mid';p.homeLane38='mid';p.path=null;p.routeIndex=1;}p.support38=false;p.summons=['flash','heal'];}return r;};
}
installCeobe149w(Match);
function installM3Shield149w(Match){
 const P=Match.prototype,O={};for(const k of ['damage','shield23','end23','tick'])O[k]=P[k];const states=new WeakMap(),isM3=p=>p?.hero==='mon3tr';
 function sync(p,s){if(s.buff)s.buff.m3Shield149w={remaining:Math.max(0,Math.round(s.remaining)),max:s.maximum};}
 function state(p){let s=states.get(p);if(s)return s;s={base:Math.max(0,Number(p.shield)||0),remaining:0,maximum:0,buff:null,awarded:null,spending:0,hide:0};states.set(p,s);
  Object.defineProperty(p,'shield',{enumerable:true,configurable:true,get(){return s.base+(s.hide?0:s.remaining);},set(value){const n=Number.isFinite(value)?Math.max(0,value):0;if(s.spending&&!s.hide&&n<=s.base+s.remaining){const spend=Math.max(0,s.base+s.remaining-n),r=Math.min(s.remaining,spend);s.remaining-=r;s.base=Math.max(0,s.base-(spend-r));}else if(s.spending&&!s.hide)s.base+=n-s.base-s.remaining;else s.base=n;sync(p,s);}});return s;
 }
 P.grantM3Shield149w=function(p){if(!isM3(p)||!p.alive||!p.buffs.mon3tr2)return 0;const s=state(p),b=p.buffs.mon3tr2;if(s.awarded===b)return 0;s.remaining=0;s.buff=b;s.awarded=b;const ratio=this.c.heroes.mon3tr.skills[2].shieldRatio149w??.30;s.maximum=Math.max(0,Math.round(this.amount149k(p,2,'shield',p.maxHp*ratio)));s.remaining=s.maximum;sync(p,s);this.support23?.(p,p,s.remaining);this.emit({type:'m3Shield149w',from:p.id,hero:'mon3tr',active:true,remaining:s.remaining,max:s.maximum,x:p.x,z:p.z,team:p.team});return s.remaining;};
 P.clearM3Shield149w=function(p,reason='end'){const s=states.get(p);if(!s?.buff)return;const b=s.buff;s.remaining=0;sync(p,s);s.buff=null;this.emit({type:'m3Shield149w',from:p.id,hero:'mon3tr',active:false,remaining:0,max:s.maximum,reason,x:p.x,z:p.z,team:p.team});};
 P.damage=function(p,u,...args){const s=isM3(u)?state(u):null;if(s)s.spending++;let result;try{result=O.damage.call(this,p,u,...args);}finally{if(s)s.spending--;}if(s&&!u.alive){s.base=0;this.clearM3Shield149w(u,'death');}return result;};
 P.shield23=function(p,u,...args){const s=isM3(u)?state(u):null;if(s)s.hide++;try{return O.shield23.call(this,p,u,...args);}finally{if(s){s.hide--;sync(u,s);}}};
 P.end23=function(p,i,...args){const result=O.end23.call(this,p,i,...args);if(isM3(p)&&i===2)this.clearM3Shield149w(p,'return');return result;};
 P.tick=function(dt=.05){const result=O.tick.call(this,dt);for(const p of this.players)if(isM3(p)){const s=states.get(p);if(s?.buff&&(!p.alive||p.buffs.mon3tr2!==s.buff))this.clearM3Shield149w(p,p.alive?'expired':'death');}return result;};
}
installM3Shield149w(Match);
function installDuo149y(Match){
 const P=Match.prototype,O={};for(const k of ['stats','skill','attack','damage','tick','snapshot','move','summon','intent','ai','assignRoles38'])O[k]=P[k];
 const duo=p=>['bagpipe','haruka'].includes(p?.hero),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),building=u=>['tower','base','construct'].includes(u?.kind),rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1)),spec=(m,p)=>m.c.heroes[p.hero].mechanics149y;
 const state=p=>p.duo149y||(p.duo149y={ammo:3,ammoProgress:0,charges:3,chargeProgress:0,nextE:0,life:0,seq:0,passiveAt:0,wasAlive:p.alive,cast:null});
 const locked=p=>duo(p)&&!!state(p).cast;
 const eligible=u=>u?.team==='N'&&u.kind==='camp'&&(u.boss23||u.objective||['red','blue','golem'].includes(u.camp))&&!u.noBounty149f;
 const immune=u=>building(u)||u.boss23||u.objective;
 const slow=(u,amount,duration)=>{u.slow=Math.max(u.slow||0,duration);u.slowPct23=Math.max(u.slowPct23||0,amount)};
 P.duoCd149y=function(p,i){return spec(this,p)[['q','e','r'][i]].cd[rank(p,i)]*100/(100+Math.max(0,p.haste||0));};
 P.duoEvent149y=function(p,action,extra={}){this.emit({type:'duo149y',hero:p.hero,from:p.id,team:p.team,x:p.x,z:p.z,action,...extra});};
 P.stats=function(p){const out=O.stats.call(this,p);if(duo(p)){const s=state(p);p.range=this.baseRange149k(p);if(p.hero==='bagpipe'){if(s.cast?.type==='reload')p.speed*=1+spec(this,p).q.move;if(p.buffs?.bagpipeArmor149y)p.armor+=p.buffs.bagpipeArmor149y.armor;}p.atkCd=1/Math.max(.25,p.as);}if(p.buffs?.harukaSpeed149y)p.speed*=1+p.buffs.harukaSpeed149y.amount;return out;};
 P.addAmmo149y=function(p,n,reason){const s=state(p),before=s.ammo;s.ammo=Math.min(6,s.ammo+n);if(s.ammo===6)s.ammoProgress=0;if(s.ammo>before)this.duoEvent149y(p,'ammo',{n:s.ammo-before,ammo:s.ammo,reason});};
 P.bubble149y=function(p,u,slot=-1){if(!u?.alive||u.kind!=='hero'||u.team!==p.team)return false;const b=spec(this,p).bubble,q=spec(this,p).q,heal=slot===0?q.heal[rank(p,0)]+(p.ap||0)*q.ap:b.heal+Math.max(0,p.level-1)*b.healPer+(p.ap||0)*b.ap;
  const refreshed=!!u.harukaBubble149y;u.harukaBubble149y={owner:p.id,expires:this.t+b.duration,heal:Math.round(this.amount149k(p,slot,'heal',heal)),reduction:b.reduction,slot};this.duoEvent149y(p,'bubble',{to:u.id,x:u.x,z:u.z,duration:b.duration,refreshed,slot});this.support23?.(p,u,heal);return true;};
 P.air149y=function(p,u,duration){if(!u.alive||immune(u))return;this.control23(u,'stun',duration);u.air149y={start:this.t,until:this.t+duration,duration};this.duoEvent149y(p,'air',{to:u.id,x:u.x,z:u.z,duration});};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false,...rest){
  const alive=!!u?.alive,hp=u?.hp,shield=u?.shield||0,bubble=u?.harukaBubble149y,validBubble=alive&&n>0&&p?.team!==u.team&&bubble&&bubble.expires>this.t,assist=alive&&u.kind==='hero'?{...u.damageBy}:null;
  if(alive&&u.duoDeath149y)u.duoDeath149y=false;
  if(validBubble)delete u.harukaBubble149y;
  const sequence=this.events.at(-1)?.id||0,result=O.damage.call(this,p,u,n*(validBubble?1-bubble.reduction:1),magic,trueDmg,slot,fixed,...rest);let recorded=false;for(let i=this.events.length-1;i>=0&&this.events[i].id>sequence;i--){const e=this.events[i];if(e.type==='hit'&&e.to===u?.id&&e.n>0){recorded=true;break;}}const landed=alive&&(u.hp<hp||(u.shield||0)<shield||recorded);if(landed)u.duoHitSeq149y=(u.duoHitSeq149y||0)+1;
  if(validBubble){if(landed){const source=this.players.find(a=>a.id===bubble.owner),healed=u.alive?this.heal(u,bubble.heal,source||u,'ability'):0;this.emit({type:'duo149y',hero:'haruka',action:'break',from:bubble.owner,to:u.id,team:u.team,x:u.x,z:u.z,n:healed,slot:bubble.slot});}else if(!u.harukaBubble149y)u.harukaBubble149y=bubble;}
  if(alive&&!u.alive&&!u.duoDeath149y){u.duoDeath149y=true;const killer170=this.creditedHero170(p,u)||p;
   if(u.kind==='hero')for(const a of this.players)if(a.hero==='bagpipe'&&a.team!==u.team&&(a.id===killer170?.id||assist?.[a.id]!==undefined&&this.t-assist[a.id]<10))this.addAmmo149y(a,1,a===killer170?'kill':'assist');
   if(killer170?.hero==='bagpipe'&&!u.noBounty149f){if(eligible(u))this.addAmmo149y(killer170,1,'elite');if(killer170.skillLv?.[2]>0&&(u.kind==='hero'||eligible(u))){const r=spec(this,killer170).r,n=(u.kind==='hero'?r.heroCost:r.eliteCost)[rank(killer170,2)];this.costAward100(killer170.team,n,u,'军事传统');}}
   if(duo(u)){const s=state(u);s.life++;s.cast=null;s.wasAlive=false;this.duoEvent149y(u,'cancel');}
   delete u.harukaBubble149y;delete u.air149y;
  }return result;
 };
 P.move=function(p,...args){if(locked(p)&&state(p).cast.type!=='reload'||p.air149y?.until>this.t)return false;return O.move.call(this,p,...args);};
 P.summon=function(p,...args){if(locked(p)||p.air149y?.until>this.t)return false;return O.summon.call(this,p,...args);};
 P.intent=function(id,c,...args){const p=this.players.find(p=>p.id===id);if(p&&locked(p)&&['recall','heal','summon','attack'].includes(c?.type))return false;return O.intent.call(this,id,c,...args);};
 P.attack=function(p,u){
  if(locked(p)||p.air149y?.until>this.t)return false;
  if(p.hero!=='haruka')return O.attack.call(this,p,u);
  if(!p.alive||p.stun>0||p.cd>0||!u?.alive||u.team===p.team||u.chess23||this.schwarzUntargetable149m?.(u)||!this.visible(p.team,u)||D(p,u)>p.range+1)return false;
  const s=state(p),life=s.life,b=spec(this,p).basic,n=p.ad+(p.ap||0)*b.ap,flight=Math.max(.08,D(p,u)/b.speed);p.cd=p.atkCd;p.anim='attack';p.animUntil=this.t+.45;this.state23(p).attackSeq++;if(Math.abs(u.z-p.z)>.01)p.face=u.z>=p.z?1:-1;
  this.emit({type:'attack',hero:p.hero,from:p.id,to:u.id,slot:-1,x:u.x,z:u.z,ox:p.x,oz:p.z,team:p.team,flight40:flight});this.duoEvent149y(p,'shot',{to:u.id,tx:u.x,tz:u.z,flight,slot:-1});
  this.pending13.push({at:this.t+flight,flying195:p.range>9?this.projectileMeta195(p,u,flight):null,run:()=>{if(!p.alive||state(p).life!==life||!u.alive)return;const basic=p.basic23;p.basic23=true;try{this.damage(p,u,n,true,false,null,false,-1);}finally{p.basic23=basic;}this.fire23?.(p,u);this.duoEvent149y(p,'hit',{to:u.id,x:u.x,z:u.z,slot:-1});}});return true;
 };
 P.skill=function(p,i,point){
  if(!duo(p)){if(p.air149y?.until>this.t&&!(p.hero==='nearl2'&&i===1))return false;return O.skill.call(this,p,i,point);}
  if(!p.alive||p.stun>0||p.air149y?.until>this.t||locked(p)||!Number.isInteger(i)||i<0||i>2||!p.skillLv?.[i])return false;
  const s=state(p),h=this.c.heroes[p.hero],v=spec(this,p)[['q','e','r'][i]],ix=rank(p,i),skill=h.skills[i];if(p.mp<skill.mana||p.skillCd[i]>1e-8||i===1&&(s.charges<=0||this.t<s.nextE)||p.hero==='bagpipe'&&i>0&&p.root23>0)return false;
  const target=validPoint(point)?point:null;let ally;
  if(p.hero==='haruka'&&i===0){ally=target&&this.friends(p,this.range149k(p,v.range)).filter(a=>D(a,target)<=3).sort((a,b)=>D(a,target)-D(b,target))[0]||p;}
  const d=target?D(p,target):0,dx=d>.01?(target.x-p.x)/d:(p.face>=0?1:-1),dz=d>.01?(target.z-p.z)/d:0,range=this.range149k(p,v.range||0),to=i===1&&p.hero==='haruka'?{x:p.x+dx*Math.min(d,range),z:p.z+dz*Math.min(d,range)}:{x:p.x+dx*range,z:p.z+dz*range};
  if(p.hero==='haruka'&&i===1&&!this.nav.walkClear24(to.x,to.z))return false;
  p.mp-=skill.mana;this.cancelRecall(p,'技能中断');p.target=null;p.attackUntil=0;this.state23(p).attackSeq=(this.state23(p).attackSeq||0)+1;p.anim='attack';p.animUntil=this.t+.45;
  if(i===1){s.charges--;s.nextE=this.t+v.recast;p.skillCd[1]=s.charges>0?0:Math.max(0,this.duoCd149y(p,1)-s.chargeProgress);}else p.skillCd[i]=this.duoCd149y(p,i);
  this.emit({type:'skill',hero:p.hero,from:p.id,slot:i,x:to.x,z:to.z,ox:p.x,oz:p.z,team:p.team});
  if(p.hero==='bagpipe'){
   if(i===0){s.cast={type:'reload',slot:i,start:this.t,end:this.t+v.duration,life:s.life};this.stats(p);this.duoEvent149y(p,'reload',{slot:i,duration:v.duration});return true;}
   const empowered=s.ammo>=v.cost;if(empowered)s.ammo-=v.cost;
   s.cast={type:'dash',slot:i,start:this.t+(i===2?v.windup:0),end:this.t+(i===2?v.windup:0)+v.duration,life:s.life,origin:{x:p.x,z:p.z},last:{x:p.x,z:p.z},dx,dz,range,distance:0,empowered,targets:new Map(),ticks:0,ad:p.ad,ix};
   this.duoEvent149y(p,'dashStart',{slot:i,empowered,tx:to.x,tz:to.z,duration:v.duration,windup:i===2?v.windup:0});return true;
  }
  if(i===0){this.bubble149y(p,ally,0);ally.buffs.harukaSpeed149y={t:v.duration,amount:v.move};this.stats(ally);this.duoEvent149y(p,'q',{slot:i,to:ally.id,x:ally.x,z:ally.z});return true;}
  if(i===1){const fields=this.harukaFields149y||(this.harukaFields149y=[]),own=fields.filter(f=>f.owner===p.id&&!f.done);if(own.length>=3)own[0].done=true;const id='haruka149y-'+p.id+'-'+(++s.seq);fields.push({id,owner:p.id,team:p.team,x:to.x,z:to.z,radius:v.radius,armed:this.t+v.arm,expires:this.t+v.duration,life:s.life,damage:v.base[ix]+p.ad*v.ad+(p.ap||0)*v.ap});this.duoEvent149y(p,'trap',{slot:i,field:id,x:to.x,z:to.z,duration:v.duration});return true;}
  s.cast={type:'wave',slot:i,start:this.t,end:this.t+v.windup,life:s.life,dx,dz,range,damage:v.base[ix]+p.ad*v.ad+(p.ap||0)*v.ap};this.duoEvent149y(p,'waveCast',{slot:i,duration:v.windup,tx:to.x,tz:to.z});return true;
 };
 P.finishDash149y=function(p,c){const v=spec(this,p)[c.slot===1?'e':'r'],ix=c.ix;let hit=false;
  for(const[u,track]of c.targets){if(!track.landed)continue;hit=true;if(!u.alive||u.team===p.team)continue;if(c.slot===1&&c.empowered&&!immune(u))this.control23(u,'stun',v.stun);if(c.slot===2){this.damage(p,u,v.end[ix]+c.ad*v.endAd,false,false,2);if(u.alive)slow(u,.5,1);}}
  if(c.slot===1&&c.empowered&&hit)this.heal(p,this.amount149k(p,1,'heal',v.heal[ix]+c.ad*v.healAd),p);
  if(c.slot===2&&c.empowered){for(const u of this.enemies(p,v.radius,p,true).filter(u=>!building(u))){this.damage(p,u,v.burst[ix]+c.ad*v.burstAd,false,false,2);if(u.alive&&!immune(u))this.control23(u,'stun',v.stun);}p.buffs.bagpipeArmor149y={t:v.buff,armor:v.armor[ix]};this.stats(p);}
  state(p).cast=null;this.duoEvent149y(p,'dashEnd',{slot:c.slot,empowered:c.empowered,hit});
 };
 P.updateCast149y=function(p,dt){const s=state(p),c=s.cast;if(!c)return;if(!p.alive||p.stun>0||p.air149y?.until>this.t||c.life!==s.life){s.cast=null;this.stats(p);this.duoEvent149y(p,'cancel',{slot:c.slot});return;}
  if(c.type==='reload'){if(this.t>=c.end-1e-8){s.cast=null;this.addAmmo149y(p,spec(this,p).q.ammo,'reload');this.stats(p);this.duoEvent149y(p,'reloadEnd',{slot:0});}return;}
  if(c.type==='wave'){if(this.t<c.end-1e-8)return;s.cast=null;const v=spec(this,p).r,w={id:'wave149y-'+p.id+'-'+(++s.seq),owner:p.id,team:p.team,x:p.x,z:p.z,dx:c.dx,dz:c.dz,distance:0,range:c.range,width:v.width,speed:v.speed,damage:c.damage,seen:new Set()};(this.harukaWaves149y||(this.harukaWaves149y=[])).push(w);this.bubble149y(p,p,2);w.seen.add(p.id);this.duoEvent149y(p,'wave',{slot:2,wave:w.id,tx:p.x+c.dx*c.range,tz:p.z+c.dz*c.range,duration:c.range/v.speed,width:v.width});return;}
  if(this.t<c.start-1e-8)return;const v=spec(this,p)[c.slot===1?'e':'r'],progress=Math.min(1,Math.max(0,(this.t-c.start)/v.duration)),want=c.range*progress,step=Math.max(0,want-c.distance),a={x:p.x,z:p.z};let moved=0,blocked=false;
  for(let n=0;n<step-1e-8;n+=.2){const delta=Math.min(.2,step-n),x=p.x+c.dx*delta,z=p.z+c.dz*delta;if(!this.nav.walkClear24(x,z)){blocked=true;break;}p.x=x;p.z=z;moved+=delta;}c.distance+=moved;p.anim='attack';p.animUntil=this.t+.15;
  const b={x:p.x,z:p.z},targets=this.enemies(p,Infinity,p,true).filter(u=>!building(u)&&lineDistance(u,a,b)<=v.width/2+1);for(const u of targets)if(!c.targets.has(u))c.targets.set(u,{ticks:0,landed:false});
  const ticks=Math.min(v.hits,Math.max(1,Math.ceil(progress*v.hits)));for(const[u,track]of c.targets){if(!u.alive||u.team===p.team)continue;let landed=false;for(let k=track.ticks;k<ticks;k++){const hit=u.duoHitSeq149y||0;this.damage(p,u,(v.base[c.ix]+c.ad*v.ad)/v.hits,false,false,c.slot);landed=landed||(u.duoHitSeq149y||0)>hit;if(!u.alive)break;}track.ticks=ticks;track.landed=track.landed||landed;if(landed){if(c.slot===1)slow(u,.35,.5);this.duoEvent149y(p,'hit',{to:u.id,x:u.x,z:u.z,slot:c.slot,empowered:c.empowered});}
   if(c.slot===2&&track.landed&&!immune(u)&&u.alive){this.control23(u,'stun',Math.max(.1,c.end-this.t));const tx=u.x+c.dx*moved,tz=u.z+c.dz*moved;if(this.nav.walkLine24(u,{x:tx,z:tz})){u.x=tx;u.z=tz;u.forcedMoveUntil153=Math.max(u.forcedMoveUntil153||0,c.end);u.walkAttackTick153=this.tickNo;u.attackMoveUntil153=0;}}
  }
  c.last=b;if(blocked||progress>=1-1e-8)this.finishDash149y(p,c);
 };
 P.tick=function(dt=.05){
  if(this.result)return O.tick.call(this,dt);
  // Observe short stuns before the old tick decreases them.
  for(const p of this.players)if(duo(p)&&state(p).cast&&(p.stun>0||!p.alive)){state(p).cast=null;this.duoEvent149y(p,'cancel');this.stats(p);}
  const out=O.tick.call(this,dt);
  for(const u of this.units){if(u.harukaBubble149y&&(!u.alive||u.harukaBubble149y.expires<=this.t)){delete u.harukaBubble149y;}if(u.air149y?.until<=this.t)delete u.air149y;}
  for(const p of this.players)if(duo(p)){const s=state(p),v=spec(this,p);if(!p.alive&&s.wasAlive){s.life++;s.cast=null;}s.wasAlive=p.alive;
   if(s.charges<3){s.chargeProgress+=dt;let cd=this.duoCd149y(p,1);while(s.charges<3&&s.chargeProgress>=cd-1e-8){s.charges++;s.chargeProgress=Math.max(0,s.chargeProgress-cd);}if(s.charges===3)s.chargeProgress=0;}p.skillCd[1]=s.charges>0?0:Math.max(0,this.duoCd149y(p,1)-s.chargeProgress);
   if(p.hero==='bagpipe'){const interval=v.ammo.interval-v.ammo.perPassive*(p.passiveLv||0);if(s.ammo<6){s.ammoProgress+=dt*(p.buffs.bagpipeArmor149y?2:1);while(s.ammoProgress>=interval-1e-8&&s.ammo<6){s.ammoProgress-=interval;this.addAmmo149y(p,1,'auto');}}else s.ammoProgress=0;}
   if(p.hero==='haruka'&&p.alive&&this.t>=s.passiveAt){s.passiveAt=this.t+v.bubble.interval-v.bubble.perPassive*(p.passiveLv||0);this.bubble149y(p,p);const friend=this.friends(p,this.range149k(p,v.bubble.radius)).filter(q=>q!==p&&!q.harukaBubble149y).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||D(a,p)-D(b,p))[0];if(friend)this.bubble149y(p,friend);}
   this.updateCast149y(p,dt);this.stats(p);
  }
  for(const f of this.harukaFields149y||[]){if(f.done)continue;const p=this.players.find(p=>p.id===f.owner);if(!p?.alive||state(p).life!==f.life||this.t>=f.expires){f.done=true;continue;}if(this.t<f.armed)continue;const u=this.enemies(p,f.radius+1,f,true).filter(u=>!building(u)).sort((a,b)=>D(a,f)-D(b,f))[0];if(u){f.done=true;const before=u.duoHitSeq149y||0;this.damage(p,u,f.damage,true,false,1);if((u.duoHitSeq149y||0)>before)this.air149y(p,u,spec(this,p).e.air);this.duoEvent149y(p,'trapBreak',{slot:1,field:f.id,to:u.id,x:f.x,z:f.z});}}
  this.harukaFields149y=(this.harukaFields149y||[]).filter(f=>!f.done);
  for(const w of this.harukaWaves149y||[]){if(w.done)continue;const p=this.players.find(p=>p.id===w.owner);if(!p){w.done=true;continue;}const step=Math.min(w.range-w.distance,this.projectileStep195(w,dt)),a={x:w.x,z:w.z},b={x:w.x+w.dx*step,z:w.z+w.dz*step};for(const u of this.units.filter(u=>u.alive&&!building(u)&&!u.chess23&&!w.seen.has(u.id)&&lineDistance(u,a,b)<=w.width/2+1)){w.seen.add(u.id);if(u.team===p.team){if(u.kind==='hero')this.bubble149y(p,u,2);}else{const before=u.duoHitSeq149y||0;this.damage(p,u,w.damage,true,false,2);if((u.duoHitSeq149y||0)>before)this.air149y(p,u,spec(this,p).r.air);this.duoEvent149y(p,'hit',{slot:2,to:u.id,x:u.x,z:u.z});}}w.x=b.x;w.z=b.z;w.distance+=step;if(w.distance>=w.range-1e-8)w.done=true;}
  this.harukaWaves149y=(this.harukaWaves149y||[]).filter(w=>!w.done);return out;
 };
 P.snapshot=function(team){const out=O.snapshot.call(this,team);for(const row of out.units){const u=SnapshotIndex173.find(this,'units',row.id);if(!u)continue;if(duo(u)){const s=state(u);row.duo149y={ammo:s.ammo,maxAmmo:6,ammoProgress:s.ammoProgress,ammoInterval:u.hero==='bagpipe'?spec(this,u).ammo.interval-spec(this,u).ammo.perPassive*(u.passiveLv||0):0,charges:s.charges,maxCharges:3,chargeRemaining:s.charges<3?Math.max(0,this.duoCd149y(u,1)-s.chargeProgress):0,chargeDuration:this.duoCd149y(u,1),recast:Math.max(0,s.nextE-this.t),cast:s.cast?{type:s.cast.type,slot:s.cast.slot,remaining:Math.max(0,s.cast.end-this.t),duration:s.cast.end-s.cast.start,empowered:!!s.cast.empowered}:null,passiveIn:Math.max(0,s.passiveAt-this.t)};}if(u.harukaBubble149y)row.harukaBubble149y={...u.harukaBubble149y,remaining:Math.max(0,u.harukaBubble149y.expires-this.t)};if(u.air149y)row.air149y={...u.air149y,remaining:Math.max(0,u.air149y.until-this.t)};}
  out.harukaFields149y=(this.harukaFields149y||[]).filter(f=>!team||f.team===team||this.visible(team,f)).map(f=>({id:f.id,owner:f.owner,team:f.team,x:f.x,z:f.z,radius:f.radius,remaining:Math.max(0,f.expires-this.t),armed:this.t>=f.armed}));
  out.harukaWaves149y=(this.harukaWaves149y||[]).filter(w=>!team||w.team===team||this.visible(team,w)).map(w=>({id:w.id,owner:w.owner,team:w.team,x:w.x,z:w.z,dx:w.dx,dz:w.dz,width:w.width,remaining:(w.range-w.distance)/w.speed}));return out;};
 P.ai=function(p,dt){if(!duo(p))return O.ai.call(this,p,dt);const s=state(p);if(!p.alive)return O.ai.call(this,p,dt);if(!s.cast){const enemy=this.enemies(p,28).filter(u=>!building(u)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||D(a,p)-D(b,p))[0];if(p.hero==='bagpipe'){if(s.ammo<=2&&(!enemy||D(p,enemy)>9))this.skill(p,0,p);else if(enemy){if(D(p,enemy)<=18&&p.skillLv[2])this.skill(p,2,enemy);if(!s.cast&&D(p,enemy)<=10)this.skill(p,1,enemy);}}else{const hurt=this.friends(p,16).filter(u=>u.hp/u.maxHp<.8&&!u.harukaBubble149y).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(hurt)this.skill(p,0,hurt);if(enemy){if(enemy.kind==='hero')this.skill(p,2,enemy);if(!s.cast)this.skill(p,1,enemy);}}}
  // Keep base navigation, shopping and team roles, but prevent generic AI from wasting new abilities.
  const old=this.duoAIBlock149y;this.duoAIBlock149y=p.id;try{return O.ai.call(this,p,dt);}finally{this.duoAIBlock149y=old;}};
 const explicitSkill=P.skill;P.skill=function(p,...args){if(duo(p)&&this.duoAIBlock149y===p.id)return false;return explicitSkill.call(this,p,...args);};
 P.assignRoles38=function(){const out=O.assignRoles38.call(this);if(this.teamSize149h===1)return out;for(const p of this.players.filter(p=>p.bot&&duo(p))){const wanted=p.hero==='bagpipe'?'jungle':'bot',other=this.players.find(q=>q!==p&&q.bot&&q.team===p.team&&q.lane===wanted&&(p.hero==='bagpipe'||q.support38));if(other&&p.lane!==wanted){other.lane=p.lane;other.homeLane38=p.lane;other.support38=false;other.path=null;other.routeIndex=1;}p.lane=wanted;p.homeLane38=wanted;p.support38=p.hero==='haruka';p.path=null;p.routeIndex=1;p.summons=p.hero==='bagpipe'?['flash','smite']:['flash','heal'];}return out;};
}
installDuo149y(Match);
function installChen152(Match){
 const P=Match.prototype,O={};for(const k of ['stats','damage','skill','attack','tick','snapshot','move','intent','summon','control23','ai'])O[k]=P[k];
 const is=p=>p?.hero==='chen',building=u=>['tower','base','construct'].includes(u?.kind),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),cfg=(m,p)=>m.c.heroes.chen.mechanics152,rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1)),state=p=>p.chen152||(p.chen152={stacks:0,progress:0,life:0,cast:null,wasAlive:p.alive});
 const locked=p=>is(p)&&!!state(p).cast,immune=(m,p)=>is(p)&&p.alive&&state(p).cast?.slot===2&&m.t<state(p).cast.end-1e-8;
 const facing=(p,point)=>{const d=point?D(p,point):0;return d>.01?{dx:(point.x-p.x)/d,dz:(point.z-p.z)/d}:{dx:p.face>=0?1:-1,dz:0};};
 P.chenEvent152=function(p,action,extra={}){this.emit({type:'chen152',hero:'chen',from:p.id,team:p.team,x:p.x,z:p.z,action,...extra});};
 P.chenStacks152=function(p,n,reason){const s=state(p),v=cfg(this,p).passive,before=s.stacks;s.stacks=Math.min(v.max,Math.max(0,s.stacks+n));if(s.stacks===v.max)s.progress=0;if(s.stacks!==before)this.chenEvent152(p,'sword',{stacks:s.stacks,gain:s.stacks-before,reason});};
 P.chenCd152=function(p,i){return cfg(this,p)[['q','e','r'][i]].cd[rank(p,i)]*100/(100+Math.max(0,p.haste||0));};
 P.stats=function(p){const r=O.stats.call(this,p);if(is(p)){state(p);p.range=this.baseRange149k(p);p.atkCd=1/Math.max(.25,p.as);}return r;};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false,...args){
  if(immune(this,u))return;
  const before=u?.hp,shield=u?.shield||0,seq=this.eventSeq||0,wasAlive=!!u?.alive,mayGain=is(p)&&p.alive&&!this.extra23&&(slot===null&&p.chenBasic152||slot===0||slot===1),stack=is(p)?state(p).stacks:0;
  if(is(p)&&!magic&&!trueDmg)n*=1+stack*cfg(this,p).passive.physicalPerStack;
  const r=O.damage.call(this,p,u,n,magic,trueDmg,slot,fixed,...args),hit=wasAlive&&((u?.hp??before)<before||(u?.shield||0)<shield||this.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p?.id&&e.to===u?.id&&e.n>0));
  if(mayGain&&hit)this.chenStacks152(p,1,slot===null?'attack':slot===0?'q':'e');
  if(is(u)&&wasAlive&&!u.alive){const s=state(u);s.cast=null;s.life++;s.wasAlive=false;this.chenEvent152(u,'cancel');}
  return r;
 };
 P.control23=function(u,...args){if(immune(this,u))return;return O.control23.call(this,u,...args);};
 P.move=function(p,...args){if(locked(p))return false;return O.move.call(this,p,...args);};
 P.attack=function(p,...args){if(locked(p))return false;if(!is(p))return O.attack.call(this,p,...args);const previous=p.chenBasic152;p.chenBasic152=true;try{return O.attack.call(this,p,...args);}finally{p.chenBasic152=previous;}};
 P.summon=function(p,...args){if(locked(p))return false;return O.summon.call(this,p,...args);};
 P.intent=function(id,c,...args){const p=this.players.find(p=>p.id===id);if(locked(p)&&['recall','heal','summon','attack'].includes(c?.type))return false;return O.intent.call(this,id,c,...args);};
 P.chenTargets152=function(p,c){const v=cfg(this,p)[['q','e','r'][c.slot]],range=c.range;return this.enemies(p,range+(v.width||0),p,true).filter(u=>{if(building(u)||this.schwarzUntargetable149m?.(u))return false;const x=u.x-c.x,z=u.z-c.z,along=x*c.dx+z*c.dz,across=Math.abs(x*c.dz-z*c.dx);if(c.slot===0){const d=Math.hypot(x,z);return d<=range+1e-8&&(d<.001||along/d>=Math.cos(v.angle/2)-1e-8);}return along>=0&&along<=range+1e-8&&across<=v.width/2+1e-8;});};
 P.skill=function(p,i,point){
  if(!is(p))return O.skill.call(this,p,i,point);
  if(this.chenAIBlock152===p.id||!p.alive||p.stun>0||p.air149y?.until>this.t||locked(p)||!Number.isInteger(i)||i<0||i>2||!p.skillLv?.[i])return false;
  const s=state(p),h=this.c.heroes.chen,v=cfg(this,p)[['q','e','r'][i]],sk=h.skills[i];if(p.mp<sk.mana||p.skillCd[i]>1e-8||i===2&&s.stacks<cfg(this,p).passive.max)return false;
  const dir=facing(p,validPoint(point)?point:null),full=s.stacks===cfg(this,p).passive.max,ix=rank(p,i),range=this.range149k(p,v.range),start=this.t+v.windup,end=i===2?this.t+v.duration:start;
  p.mp-=sk.mana;p.skillCd[i]=this.chenCd152(p,i);this.cancelRecall(p,'技能中断');p.target=null;p.attackUntil=0;if(Math.abs(dir.dz)>.03)p.face=dir.dz>0?1:-1;this.state23(p).seq++;this.state23(p).attackSeq=(this.state23(p).attackSeq||0)+1;p.anim='attack';p.animUntil=end;
  s.cast={slot:i,start,end,life:s.life,x:p.x,z:p.z,dx:dir.dx,dz:dir.dz,range,full,ix,ad:p.ad,ap:p.ap||0,ticks:0};if(i===2){this.chenStacks152(p,-cfg(this,p).passive.max,'r');s.progress=0;}
  this.emit({type:'skill',hero:'chen',from:p.id,slot:i,team:p.team,ox:p.x,oz:p.z,x:p.x+dir.dx*range,z:p.z+dir.dz*range});
  this.chenEvent152(p,'cast',{slot:i,dx:dir.dx,dz:dir.dz,tx:p.x+dir.dx*range,tz:p.z+dir.dz*range,range,width:v.width||0,full,duration:Math.max(v.windup,i===2?v.duration:0),windup:v.windup});return true;
 };
 P.chenStrike152=function(p,c,tick=0){const v=cfg(this,p)[['q','e','r'][c.slot]];let total=0;for(const u of this.chenTargets152(p,c)){const hp=u.hp,shield=u.shield||0,seq=this.eventSeq;
   if(c.slot===0)this.damage(p,u,v.base[c.ix]+c.ad*v.ad,false,false,0);
   else if(c.slot===1){this.damage(p,u,v.physical[c.ix]+c.ad*v.physicalAd,false,false,1);if(u.alive)this.damage(p,u,v.magic[c.ix]+c.ad*v.magicAd+c.ap*v.ap,true,false,1);}
   else if(tick<9)this.damage(p,u,v.physical[c.ix]+c.ad*v.physicalAd,false,false,2);else this.damage(p,u,v.magic[c.ix]+c.ad*v.magicAd+c.ap*v.ap,true,false,2);
   const landed=u.hp<hp||(u.shield||0)<shield||this.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);if(landed){total++;if(u.alive&&!u.boss23&&!u.objective){if(c.slot===0)this.control23(u,'stun',v.stun);if(c.slot===1&&c.full){u.slow=Math.max(u.slow||0,v.slowTime);u.slowPct23=Math.max(u.slowPct23||0,v.slow);}}this.chenEvent152(p,'hit',{slot:c.slot,to:u.id,x:u.x,z:u.z,tick,final:c.slot===2&&tick===9});}
  }this.chenEvent152(p,'slash',{slot:c.slot,tick,final:c.slot===2&&tick===9,dx:c.dx,dz:c.dz,range:c.range,width:v.width||0,hits:total});};
 P.chenUpdate152=function(p,dt){const s=state(p),c=s.cast;if(!c)return;if(!p.alive||c.life!==s.life||c.slot!==2&&(p.stun>0||p.air149y?.until>this.t)){s.cast=null;this.chenEvent152(p,'cancel',{slot:c.slot});return;}
  if(c.slot===2){p.stun=0;p.root23=0;delete p.air149y;p.anim='attack';p.animUntil=c.end;while(c.ticks<10&&this.t>=c.start+c.ticks*cfg(this,p).r.interval-1e-8){this.chenStrike152(p,c,c.ticks);c.ticks++;}if(this.t>=c.end-1e-8){s.cast=null;p.anim='idle';this.chenEvent152(p,'end',{slot:2});}}
  else if(this.t>=c.start-1e-8){this.chenStrike152(p,c);s.cast=null;this.chenEvent152(p,'end',{slot:c.slot});}
 };
 P.tick=function(dt=.05){if(this.result)return O.tick.call(this,dt);for(const p of this.players)if(is(p)){const s=state(p);if(s.cast?.slot===2){p.stun=0;p.root23=0;delete p.air149y;}else if(s.cast&&(p.stun>0||!p.alive)){s.cast=null;this.chenEvent152(p,'cancel');}}
  const r=O.tick.call(this,dt);for(const p of this.players)if(is(p)){const s=state(p);if(!p.alive&&s.wasAlive){s.life++;s.cast=null;this.chenEvent152(p,'cancel');}s.wasAlive=p.alive;this.chenUpdate152(p,dt);if(p.alive&&s.cast?.slot!==2&&s.stacks<cfg(this,p).passive.max){s.progress+=dt;while(s.progress>=cfg(this,p).passive.interval-1e-8&&s.stacks<cfg(this,p).passive.max){s.progress=Math.max(0,s.progress-cfg(this,p).passive.interval);this.chenStacks152(p,1,'auto');}}}return r;};
 P.snapshot=function(team){const r=O.snapshot.call(this,team);for(const row of r.units){const p=SnapshotIndex173.find(this,'units',row.id);if(is(p)){const s=state(p),c=s.cast;row.chen152={stacks:s.stacks,max:cfg(this,p).passive.max,progress:s.progress,interval:cfg(this,p).passive.interval,physicalBonus:s.stacks*cfg(this,p).passive.physicalPerStack,cast:c?{slot:c.slot,remaining:Math.max(0,c.end-this.t),duration:c.slot===2?cfg(this,p).r.duration:cfg(this,p)[c.slot?'e':'q'].windup,dx:c.dx,dz:c.dz,range:c.range,ticks:c.ticks}:null,invincible:immune(this,p)};}}return r;};
 P.ai=function(p,dt){if(!is(p))return O.ai.call(this,p,dt);if(p.alive&&!locked(p)){const u=this.enemies(p,14).filter(u=>!building(u)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||D(a,p)-D(b,p))[0];if(u){if(state(p).stacks===15&&p.skillLv[2]&&D(p,u)<=14)this.skill(p,2,u);if(!locked(p)&&D(p,u)<=9)this.skill(p,0,u);if(!locked(p)&&D(p,u)<=12)this.skill(p,1,u);}}
  const prev=this.chenAIBlock152;this.chenAIBlock152=p.id;try{return O.ai.call(this,p,dt);}finally{this.chenAIBlock152=prev;}};
}
installChen152(Match);
function installAttackMovement153(Match){
 const P=Match.prototype,O={attack:P.attack,move:P.move,navigate:P.navigate,intent:P.intent,skill:P.skill,snapshot:P.snapshot,tick:P.tick};
 const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),hero=p=>p?.kind==='hero';
 P.attackMovementLocked153=function(p){return !!p?.alive&&this.t<(p.attackMoveUntil153||0)-1e-8;};
 P.movingForAttack153=function(p){
  if(!p)return false;
  // These skills move coordinates directly rather than using ordinary walking.
  if(p.duo149y?.cast?.type==='dash'||p.air149y?.until>this.t||p.forcedMoveUntil153>this.t)return true;
  // A movement made earlier in this simulation step cannot be followed by a shot.
  if(p.walkAttackTick153===this.tickNo)return true;
  if(!hero(p))return false;
  if(this.t-(p.inputTime||0)<.8&&Math.hypot(p.input?.x||0,p.input?.z||0)>.05)return true;
  if(p.dest&&length(p,p.dest)>1.1)return true;
  if(p.bot&&p.goal&&length(p,p.goal)>.25)return true;
  return !!(p.charm23?.t>0&&length(p,p.charm23)>.25);
 };
 P.attackMovementBlocked153=function(p){return this.attackMovementLocked153(p)||this.movingForAttack153(p);};
 P.startAttackMovement153=function(p,interval=p?.cd){
  if(!p?.alive)return;
  const cd=Number(interval),fallback=Number(p.atkCd)||1;
  // Use the actual fired interval, including ammo/stance/attack-speed modifiers.
  // v1.5.9: shorten operator recovery lock by 10%; firing cadence and damage are untouched.
  const baseDuration159=Math.max(.08,Math.min(1.4,(Number.isFinite(cd)&&cd>0?cd:fallback)*.9));
  const duration=hero(p)?Math.max(.08,baseDuration159*.9):baseDuration159;
  p.attackDuration153=duration;p.attackMoveUntil153=this.t+duration;p.anim='attack';p.animUntil=p.attackMoveUntil153;
  return duration;
 };
 const mark=(m,p,seq)=>{for(let i=m.events.length-1;i>=0&&m.events[i].id>seq;i--){const e=m.events[i];if(e.from===p.id&&(e.type==='attack'||e.type==='ceobeShot149w'&&['normal','knife'].includes(e.weapon))){e.attackDuration153=p.attackDuration153;e.attackMoveUntil153=p.attackMoveUntil153;}}};
 P.attack=function(p,...args){
  if(this.attackMovementBlocked153(p))return false;
  const before=p?.cd||0,seq=this.eventSeq||0,r=O.attack.call(this,p,...args);
  if(p?.alive&&(p.cd||0)>before){this.startAttackMovement153(p,p.cd);mark(this,p,seq);}
  return r;
 };
 P.move=function(p,...args){
  if(this.attackMovementLocked153(p))return false;
  const x=p?.x,z=p?.z,r=O.move.call(this,p,...args);
  if(p&&Math.hypot(p.x-x,p.z-z)>.001)p.walkAttackTick153=this.tickNo;
  return r;
 };
 P.navigate=function(p,...args){if(this.attackMovementLocked153(p))return false;return O.navigate.call(this,p,...args);};
 P.intent=function(id,c,...args){
  const p=this.players.find(u=>u.id===id);
  // Check before the old attack handler clears click-to-move and path state.
  if(c?.type==='attack'&&p&&this.attackMovementBlocked153(p))return false;
  const before=p?.cd||0,seq=this.eventSeq||0,r=O.intent.call(this,id,c,...args);
  if(r&&p){
   if(c.type==='moveTo'||c.type==='move'&&Math.hypot(c.x,c.z)>.05){p.target=null;p.attackUntil=0;}
   // Mlynar's empty-ground swing bypasses Match.attack but is still a basic attack.
   if(c.type==='attack'&&(p.cd||0)>before){this.startAttackMovement153(p,p.cd);mark(this,p,seq);}
  }return r;
 };
 P.skill=function(p,...args){const r=O.skill.call(this,p,...args);if(r&&p)p.attackMoveUntil153=0;return r;};
 P.tick=function(...args){
  // Death/stun interrupts the visual action; neither may leave a respawn lock.
  for(const p of this.units)if(!p.alive||p.stun>0)p.attackMoveUntil153=0;
  return O.tick.apply(this,args);
 };
 P.snapshot=function(...args){const r=O.snapshot.apply(this,args);for(const row of r.units){const p=SnapshotIndex173.find(this,'units',row.id);if(p){row.attackDuration153=p.attackDuration153||0;row.attackMoveUntil153=this.attackMovementLocked153(p)?p.attackMoveUntil153:0;}}return r;};
}
installAttackMovement153(Match);
function installZuoleE154(Match){
 const P=Match.prototype,O={};for(const k of ['stats','attack','tick','damage'])O[k]=P[k];
 const is=p=>p?.hero==='zuole',active=p=>is(p)&&p.alive&&p.buffs?.zuole1?.t>0,D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 P.stats=function(p){const r=O.stats.call(this,p);if(is(p)){p.zuoleEActive154=active(p);if(p.zuoleEActive154)p.ad*=2.4;}return r;};
 P.startZuoleE154=function(p){
  p.hp*=.5;p.buffs.zuole1={t:8,duration:8,slot:1};
  // shield23 owns the ordinary shield and applies the E shield setting exactly once.
  this.shield23(p,p,p.maxHp*[0.3,0.3375,0.375,0.4125,0.45][Math.max(0,Math.min(4,(p.skillLv?.[1]||1)-1))],8,1);this.stats(p);
 };
 P.attack=function(p,u,...args){
  if(!active(p))return O.attack.call(this,p,u,...args);
  if(this.attackMovementBlocked153?.(p)||p.cd>0||p.stun>0||!u?.alive||u.team===p.team||u.chess23||!this.visible(p.team,u)||this.schwarzUntargetable149m?.(u)||D(p,u)>p.range+1)return false;
  const q=p.buffs.zuole0,qHit=q?ZUOLE_Q11.strike(p.hp,p.maxHp):null,slot=q?0:1,ad=p.ad,n=ad*(qHit?.mul||1)+(p.buffs.red?18:0),at={x:u.x,z:u.z};
  p.cd=p.atkCd;p.anim='attack';p.animUntil=this.t+.45;if(Math.abs(u.z-p.z)>.03)p.face=u.z>=p.z?1:-1;
  this.startAttackMovement153?.(p,p.cd);
  let hits=0;
  const land=v=>{if(!p.alive||!v?.alive||v.team===p.team||v.chess23||!this.visible(p.team,v)||this.schwarzUntargetable149m?.(v))return false;const hp=v.hp,shield=v.shield||0,seq=this.eventSeq||0,visual=p.visualSlot13,basic=p.basic23;p.visualSlot13=slot;p.basic23=true;try{this.damage(p,v,n,false,false,null,false,slot);}finally{p.visualSlot13=visual;p.basic23=basic;}const hit=v.hp<hp||(v.shield||0)<shield||this.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===v.id&&e.n>0);if(hit){hits++;if(p.buffs.red&&v.alive)v.slow=Math.max(v.slow||0,1.5);}return hit;};
  this.with149k(p,slot,()=>{
   if(!land(u))return;
   // Failed/immune candidates do not consume the three effective target slots.
   for(const v of this.enemies(p,4.5,at).filter(v=>v!==u).sort((a,b)=>D(a,at)-D(b,at))){if(hits>=3||!p.alive)break;land(v);}
   if(q&&p.buffs.zuole0===q)delete p.buffs.zuole0;
   if(p.alive)this.heal(p,ad*(q?.6:.12),p,'ability',slot);
   if(p.alive&&p.items?.includes('relic_blood')&&!['tower','base'].includes(u.kind)&&this.t-(p.relicAt13??-99)>=.8){p.relicAt13=this.t;p.skillCd[0]=Math.max(0,p.skillCd[0]-.35);p.skillCd[1]=Math.max(0,p.skillCd[1]-.35);}
   if(q)this.fire23?.(p,u);
  });
  this.emit({type:'attack',from:p.id,to:u.id,x:at.x,z:at.z,hero:p.hero,slot,hits:qHit?.hits||1,targets154:hits,flight40:0,empowered:true,attackDuration153:p.attackDuration153,attackMoveUntil153:p.attackMoveUntil153});return true;
 };
 P.tick=function(...args){const r=O.tick.apply(this,args);for(const p of this.players)if(is(p)&&p.zuoleEActive154!==active(p))this.stats(p);return r;};
 P.damage=function(p,u,...args){const r=O.damage.call(this,p,u,...args);if(is(u)&&!u.alive&&u.zuoleEActive154)this.stats(u);return r;};
}
installZuoleE154(Match);
function installSilence1512(Match){
 const P=Match.prototype,O={};for(const k of['stats','attack','skill','intent','tick','snapshot','ai'])O[k]=P[k];
 const is=p=>p?.hero==='silence2',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1)),cfg=(m,p)=>m.c.heroes.silence2.mechanics1512,state=p=>p.silence1512||(p.silence1512={qEnd:0,rEnd:0,rId:0,rUsed:[],drone:null,healPulse:0,life:0,wasAlive:p.alive});
 const friends=(m,p,r,point=p)=>m.players.filter(u=>u.alive&&u.team===p.team&&D(u,point)<=r+1e-8);
 P.silenceEvent1512=function(p,action,extra={}){this.emit({type:'silence1512',hero:'silence2',from:p.id,team:p.team,x:p.x,z:p.z,action,...extra});};
 P.silenceRange1512=function(p){if(!is(p))return undefined;return this.baseRange149k(p)+(state(p).qEnd>this.t?cfg(this,p).q.rangeAdd:0);};
 P.silenceCd1512=function(p,i){return cfg(this,p)[['q','e','r'][i]].cd[rank(p,i)]*100/(100+Math.max(0,p.haste||0));};
 P.stats=function(p){const out=O.stats.call(this,p);if(is(p)){const s=state(p);if(s.qEnd>this.t)p.ad+=cfg(this,p).q.ad;p.range=this.silenceRange1512(p);p.atkCd=1/Math.max(.25,p.as);}return out;};
 P.silenceAura1512=function(u){
  const result={reduction:0,healRate:0,healOwner:null,droneHeal:0,droneOwner:null};if(!u?.alive||u.kind!=='hero')return result;
  for(const p of this.players){if(!is(p)||!p.alive||p.team!==u.team)continue;const s=state(p),v=cfg(this,p),inAura=D(p,u)<=this.silenceRange1512(p)+1e-8,inDrone=s.drone&&s.drone.end>=this.t-1e-8&&D(u,s.drone)<=s.drone.radius+1e-8;
   if(inAura||inDrone){const hp=Math.max(0,Math.min(1,u.hp/u.maxHp)),progress=Math.max(0,Math.min(1,(1-hp)/(1-v.aura.low))),reduction=(v.aura.min+(v.aura.max-v.aura.min)*progress)*(inDrone?v.e.multiplier:1);result.reduction=Math.max(result.reduction,reduction);}
   if(inAura&&u.hp/u.maxHp<v.aura.healThreshold){const rate=v.aura.healLow+(v.aura.healHigh-v.aura.healLow)*Math.max(0,Math.min(17,p.level-1))/17;if(rate>result.healRate){result.healRate=rate;result.healOwner=p;}}
   if(inDrone){const n=this.amount149k(p,1,'heal',v.e.base[rank(p,1)]+p.ad*v.e.ad+(p.ap||0)*v.e.ap);if(n>result.droneHeal){result.droneHeal=n;result.droneOwner=p;}}
  }return result;
 };
 P.silenceLethal1512=function(u){
  if(!u?.alive||u.kind!=='hero'||u.hp>0)return false;
  if((u.silenceFloorUntil1512||0)>this.t){u.hp=1;return true;}
  for(const p of this.players){if(!is(p)||!p.alive||p.team!==u.team)continue;const s=state(p),v=cfg(this,p).r;if(s.rEnd<=this.t||s.rUsed.includes(u.id)||D(p,u)>this.range149k(p,v.radius)+1e-8)continue;
   s.rUsed.push(u.id);u.hp=1;u.silenceFloorUntil1512=this.t+v.floorDuration;u.silenceFloorOwner1512=p.id;this.silenceEvent1512(p,'protect',{slot:2,to:u.id,x:u.x,z:u.z,duration:v.floorDuration,cast:s.rId});return true;
  }return false;
 };
 P.attack=function(p,u,...args){
  if(!is(p)||state(p).qEnd<=this.t)return O.attack.call(this,p,u,...args);
  if(!p.alive||p.stun>0||p.cd>0||this.attackMovementBlocked153?.(p)||p.recall)return false;
  const range=this.silenceRange1512(p),s=state(p),list=friends(this,p,range).filter(a=>a.hp<a.maxHp-1e-6),target=list.find(a=>a.id===p.silenceHealTarget1512)||list.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||D(p,a)-D(p,b))[0];if(!target)return false;
  const life=s.life,flight=Math.max(.08,D(p,target)/42),n=(p.ad+(p.ap||0)*cfg(this,p).basic.ap)*cfg(this,p).q.heal;p.cd=p.atkCd;this.startAttackMovement153?.(p,p.cd);this.fountainSpeedCancel159g?.(p);this.state23(p).attackSeq++;if(Math.abs(target.z-p.z)>.01)p.face=target.z>=p.z?1:-1;
  this.emit({type:'attack',hero:'silence2',from:p.id,to:target.id,slot:0,x:target.x,z:target.z,ox:p.x,oz:p.z,team:p.team,healing1512:true,flight40:flight,attackDuration153:p.attackDuration153,attackMoveUntil153:p.attackMoveUntil153});
  this.pending13.push({at:this.t+flight,flying195:this.projectileMeta195(p,target,flight),run:()=>{if(!p.alive||s.life!==life||!target.alive||target.team!==p.team)return;const healed=this.heal(target,n,p,'ability',0);if(healed>0){this.support23?.(p,target,healed);this.silenceEvent1512(p,'healHit',{slot:0,to:target.id,x:target.x,z:target.z,n:Math.round(healed)});}}});return true;
 };
 P.intent=function(id,c,...args){const p=this.players.find(a=>a.id===id);if(is(p)&&c?.type==='attack'&&state(p).qEnd>this.t){if(!p.alive||p.stun>0||this.attackMovementBlocked153?.(p)||!validPoint(c.p))return false;const ally=friends(this,p,this.silenceRange1512(p)).filter(a=>D(a,c.p)<=3).sort((a,b)=>D(a,c.p)-D(b,c.p))[0];p.silenceHealTarget1512=ally?.id||null;p.attackUntil=this.t+6;p.dest=null;p.path=null;p.input={x:0,z:0};this.cancelRecall(p,'治疗中断');return true;}return O.intent.call(this,id,c,...args);};
 P.skill=function(p,i,point){
  if(!is(p))return O.skill.call(this,p,i,point);
  if(this.silenceAIBlock1512===p.id||!p.alive||p.stun>0||p.air149y?.until>this.t||!Number.isInteger(i)||i<0||i>2||!p.skillLv?.[i])return false;
  const s=state(p),v=cfg(this,p)[['q','e','r'][i]],sk=this.c.heroes.silence2.skills[i];if(p.skillCd[i]>1e-8||p.mp<sk.mana||i===0&&s.qEnd>this.t||i===2&&s.rEnd>this.t)return false;
  let pt={x:p.x,z:p.z};if(i===1){if(!validPoint(point))return false;const d=D(p,point),range=this.range149k(p,v.range);pt=d>range?{x:p.x+(point.x-p.x)*range/d,z:p.z+(point.z-p.z)*range/d}:{x:point.x,z:point.z};if(!this.nav.inside149h(pt.x,pt.z)||!this.nav.walkClear24(pt.x,pt.z))return false;}
  p.mp-=sk.mana;p.skillCd[i]=this.silenceCd1512(p,i);p.attackMoveUntil153=0;p.target=null;p.dest=null;p.path=null;p.attackUntil=0;p.anim='attack';p.animUntil=this.t+.45;this.cancelRecall(p,'技能中断');this.state23(p).attackSeq++;
  if(i===0){s.qEnd=this.t+v.duration;delete p.silenceHealTarget1512;this.stats(p);}
  if(i===1)s.drone={id:'silenceDrone1512-'+p.id+'-'+(s.droneSeq=(s.droneSeq||0)+1),x:pt.x,z:pt.z,start:this.t,end:this.t+v.duration,radius:this.range149k(p,v.radius)};
  if(i===2){s.rEnd=this.t+v.duration;s.rId++;s.rUsed=[];}
  this.fountainSpeedCancel159g?.(p);this.emit({type:'skill',hero:'silence2',from:p.id,slot:i,x:pt.x,z:pt.z,ox:p.x,oz:p.z,team:p.team});this.silenceEvent1512(p,'cast',{slot:i,x:pt.x,z:pt.z,duration:v.duration,radius:i===1?s.drone.radius:i===2?this.range149k(p,v.radius):this.silenceRange1512(p)});return true;
 };
 P.tick=function(dt=.05){
  if(this.result)return O.tick.call(this,dt);
  for(const p of this.players)if(is(p)){const s=state(p);if(!p.alive&&s.wasAlive){s.life++;s.qEnd=0;s.rEnd=0;s.drone=null;s.wasAlive=false;}if(p.alive&&!s.wasAlive){s.wasAlive=true;s.healPulse=0;}if(s.qEnd&&s.qEnd<=this.t+dt){s.qEnd=0;this.stats(p);}}
  const out=O.tick.call(this,dt);
  this.silencePulse1512=(this.silencePulse1512||0)+dt;while(this.silencePulse1512>=.25-1e-8){this.silencePulse1512=Math.max(0,this.silencePulse1512-.25);for(const u of this.players.filter(p=>p.alive)){const a=this.silenceAura1512(u);if(a.healRate>0)this.heal(u,u.maxHp*a.healRate*.25,a.healOwner,'regen');if(a.droneHeal>0)this.heal(u,a.droneHeal*.25,a.droneOwner,'regen');}}
  for(const p of this.players)if(is(p)){const s=state(p);if(!p.alive){s.qEnd=0;s.rEnd=0;s.drone=null;continue;}if(s.drone?.end<=this.t+1e-8)s.drone=null;p.range=this.silenceRange1512(p);if(s.qEnd>this.t&&(p.bot||this.t<(p.attackUntil||0)))this.attack(p,null);}
  for(const p of this.players)if(!p.alive||p.silenceFloorUntil1512<=this.t){delete p.silenceFloorUntil1512;delete p.silenceFloorOwner1512;}return out;
 };
 P.snapshot=function(team){const out=O.snapshot.call(this,team);for(const row of out.units){const p=SnapshotIndex173.find(this,'units',row.id);if(!p)continue;if(is(p)){const s=state(p);row.silence1512={qRemaining:Math.max(0,s.qEnd-this.t),rRemaining:Math.max(0,s.rEnd-this.t),rUsed:s.rUsed.slice(),drone:s.drone?{...s.drone,remaining:Math.max(0,s.drone.end-this.t)}:null};}if(p.kind==='hero'){const a=this.silenceAura1512(p);row.silenceAura1512={reduction:a.reduction,healRate:a.healRate,droneHeal:a.droneHeal};row.silenceFloor1512=Math.max(0,(p.silenceFloorUntil1512||0)-this.t);}}return out;};
 P.ai=function(p,dt){if(!is(p))return O.ai.call(this,p,dt);if(p.alive){const hurt=friends(this,p,18).filter(a=>a.hp/a.maxHp<.75).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp),critical=hurt.find(a=>a.hp/a.maxHp<.28),s=state(p);if(critical&&this.enemies(p,24).some(u=>u.kind==='hero'))this.skill(p,2,p);if(hurt.length){if(!s.drone)this.skill(p,1,hurt[0]);if(s.qEnd<=this.t)this.skill(p,0,p);if(s.qEnd>this.t){p.silenceHealTarget1512=hurt[0].id;p.attackUntil=this.t+2;}}
  }const prev=this.silenceAIBlock1512;this.silenceAIBlock1512=p.id;let result;try{result=O.ai.call(this,p,dt);}finally{this.silenceAIBlock1512=prev;}if(p.alive&&state(p).qEnd>this.t){const target=friends(this,p,this.silenceRange1512(p)).find(a=>a.hp/a.maxHp<.9);if(target){p.goal=null;p.dest=null;p.input={x:0,z:0};p.attackUntil=this.t+2;}}return result;};
}

installSilence1512(Match);
function installAmiya1512(Match){
 const P=Match.prototype,O={};for(const key of['stats','attack','skill','intent','tick','snapshot','ai','damage','learn','move','navigate'])O[key]=P[key];
 const is=p=>p?.hero==='amiya',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),ix=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1)),v=m=>m.c.heroes.amiya.mechanics1512;
 const state=p=>p.amiya1512||(p.amiya1512={form:'caster',unlocked:false,shiftCd:0,cast:null,qEnd:0,eEnd:0,rEnd:0,rInvulnerable:0,life:0,wasAlive:p.alive,relay:null,lastMana:-99,seq:0,rKills:0,medicRAd:0});
 const friends=(m,p,r,at=p)=>m.players.filter(a=>a.alive&&a.team===p.team&&D(a,at)<=r+1e-8),can=p=>p?.alive&&p.stun<=0&&!p.recall;
 P.amiyaEvent1512=function(p,action,extra={}){this.emit({type:'amiya1512',hero:'amiya',form:state(p).form,from:p.id,team:p.team,x:p.x,z:p.z,action,...extra});};
 P.amiyaRange1512=function(p){if(!is(p))return undefined;const s=state(p),f=this.c.heroes.amiya.forms1512[s.form];return this.range149k(p,f.range)+(s.form==='caster'&&s.rEnd>this.t?v(this).r.caster.rangeAdd:0);};
 P.amiyaReduction1512=function(p,magic){return is(p)&&magic&&state(p).form==='guard'&&state(p).qEnd>this.t?v(this).q.guard.reduction[ix(p,0)]:0;};
 P.stats=function(p){const out=O.stats.call(this,p);if(is(p)){const s=state(p),c=v(this);s.unlocked=!!p.skillLv?.[2]&&p.level>=6;if(s.form==='guard'){p.armor+=20;p.mr+=10;if(s.qEnd>this.t)p.as*=1.05;if(s.rEnd>this.t){p.ad*=1+Math.min(3,s.rKills)*.1;p.mr+=Math.min(3,s.rKills)*8;}}
  if(s.qEnd>this.t&&s.form!=='guard')p.as*=1+c.q[s.form].as[ix(p,0)];if(s.form==='caster'&&s.eEnd>this.t)p.as*=c.e.caster.as;if(s.form==='caster'&&s.rEnd>this.t)p.ad*=1+c.r.caster.ad[ix(p,2)];if(s.form==='medic'&&s.rEnd>this.t)p.ad*=1+s.medicRAd;p.range=this.amiyaRange1512(p);}
  let power=0,health=0;for(const a of this.players||[]){if(!is(a)||!a.alive||a.team!==p.team)continue;const s=state(a);if(s.form==='guard'&&D(a,p)<=12)power=Math.max(power,s.qEnd>this.t||s.rEnd>this.t?.06:.03);if(s.form==='medic'&&D(a,p)<=13)health=.03;}if(power){p.ad*=1+power;p.armor*=1+power;}if(health)p.maxHp*=1+health;if(p.amiyaSlowAttack1512?.end>this.t)p.as*=1-p.amiyaSlowAttack1512.value;p.as=Math.min(2.5,p.as);p.atkCd=1/Math.max(.25,p.as);return out;};
 P.learn=function(p,i,...args){const ok=O.learn.call(this,p,i,...args);if(ok&&is(p)&&i===2&&p.level>=6){state(p).unlocked=true;this.amiyaEvent1512(p,'unlock');}return ok;};
 P.cancelAmiya1512=function(p,reason='cancel'){if(!is(p))return false;const s=state(p),was=!!s.cast||s.rInvulnerable>this.t;s.life++;s.cast=null;s.rInvulnerable=0;s.rTarget=null;p.attackUntil=0;p.target=null;this.state23(p).attackSeq++;this.amiyaEvent1512(p,'channelCancel',{reason});return was;};
 P.amiyaShift1512=function(p,targetForm){if(!is(p)||!can(p)||this.result||p.air149y?.until>this.t)return false;const s=state(p),c=v(this).shift;if(!s.unlocked||s.shiftCd>1e-8||s.cast||s.rEnd>this.t||s.fatigueUntil>this.t)return false;const forms=['caster','guard','medic'],next=targetForm??forms[(forms.indexOf(s.form)+1)%3];if(!forms.includes(next)||next===s.form||p.mp<c.mana)return false;
  p.mp-=c.mana;s.qEnd=0;s.eEnd=0;this.stats(p);s.shiftCd=c.cd*100/(100+Math.max(0,p.haste||0));s.cast={to:next,from:s.form,start:this.t,end:this.t+c.cast,life:s.life};p.dest=null;p.goal=null;p.path=null;p.input={x:0,z:0};p.attackUntil=0;p.target=null;p.anim='attack';p.animUntil=this.t+c.cast;p.attackMoveUntil153=0;this.state23(p).attackSeq++;this.cancelRecall(p,'升变中断');this.fountainSpeedCancel159g?.(p);this.amiyaEvent1512(p,'shiftBegin',{toForm:next,duration:c.cast});return true;};
 P.amiyaRelay1512=function(p,target,kind){const s=state(p),r=s.relay;if(!r||r.end<=this.t||r.used)return;if(r.from!=='guard'&&kind!=='damage')return;r.used=true;const ap=p.ap||0;if(r.from==='caster'){if(target?.alive&&target.team!==p.team){this.damage(p,target,30+ap*.2,true,false,1);target.slow=Math.max(target.slow||0,1);target.slowPct23=Math.max(target.slowPct23||0,.25);}}
  else if(r.from==='guard')this.shield23(p,kind==='heal'&&target?.team===p.team?target:p,50+ap*.35,2,1);else if(r.from==='medic'){p.mp=Math.min(p.maxMp,p.mp+15);p.skillCd[0]=Math.max(0,p.skillCd[0]-1);}this.amiyaEvent1512(p,'relay',{relay:r.from,to:target?.id,x:target?.x??p.x,z:target?.z??p.z});};
 P.amiyaHit1512=function(p,u,n,trueDmg,slot,life){if(!p.alive||state(p).life!==life||!u?.alive||u.team===p.team)return 0;const before=u.hp,shield=u.shield||0;this.damage(p,u,n,true,trueDmg,slot,false,slot===null?-1:slot);return Math.max(0,before-u.hp)+Math.max(0,shield-(u.shield||0));};
 P.attack=function(p,u,...args){if(!is(p))return O.attack.call(this,p,u,...args);const s=state(p);p.range=this.amiyaRange1512(p);if(!can(p)||p.cd>0||s.cast||s.fatigueUntil>this.t||s.rInvulnerable>this.t||this.attackMovementBlocked153?.(p)||!u?.alive||u.team===p.team||u.chess23||this.schwarzUntargetable149m?.(u)||!this.visible(p.team,u)||D(p,u)>p.range+1)return false;
  const c=v(this),f=s.form,b=c.basic[f],n=p.ad*b.ad+(p.ap||0)*b.ap,life=s.life,from={x:p.x,z:p.z},flight=f==='guard'?.12:Math.max(.08,D(p,u)/48),q=s.qEnd>this.t,e=s.eEnd>this.t,r=s.rEnd>this.t,slot=r?2:e?1:q?0:-1,targets=f==='medic'&&r?[u,...this.enemies(p,p.range).filter(a=>a!==u&&!['tower','base'].includes(a.kind)).slice(0,1)]:[u];p.cd=p.atkCd;this.startAttackMovement153?.(p,p.cd);this.fountainSpeedCancel159g?.(p);this.state23(p).attackSeq++;if(Math.abs(u.z-p.z)>.01)p.face=u.z>=p.z?1:-1;
  let count=f==='caster'&&e?c.e.caster.hits:f==='guard'&&q?2:1,mul=f==='caster'&&e?c.e.caster.hit[ix(p,1)]:f==='guard'&&q?c.q.guard.hit[ix(p,0)]:f==='medic'&&r?c.r.medic.shot:1;
  this.emit({type:'attack',hero:'amiya',form:f,from:p.id,to:u.id,slot,x:u.x,z:u.z,ox:from.x,oz:from.z,team:p.team,flight40:flight,hits:count,attackDuration153:p.attackDuration153,attackMoveUntil153:p.attackMoveUntil153});
  for(let j=0;j<count;j++){let target=u;if(f==='caster'&&e&&j>0){const list=this.enemies(p,p.range).filter(a=>!['tower','base'].includes(a.kind));if(list.length)target=list[(s.seq+j)%list.length];}const list=count===1?targets:[target];for(const target of list){this.amiyaEvent1512(p,'projectile',{form:f,slot,variant:r?'r':e?'e':'normal',to:target.id,x:target.x,z:target.z,ox:from.x,oz:from.z,flight,delay:j*.06,hit:j});this.pending13.push({at:this.t+flight+j*.06,flying195:p.range>9?this.projectileMeta195(p,target,flight,null,j*.06):null,run:()=>{if(!p.alive||state(p).life!==life||!target.alive)return;const basic=p.basic23;p.basic23=true;let dealt=0;try{dealt=this.amiyaHit1512(p,target,n*mul,r&&(f==='caster'||f==='medic'),null,life);}finally{p.basic23=basic;}if(dealt<=0)return;this.fire23?.(p,target);this.amiyaEvent1512(p,'attackHit',{form:f,slot,to:target.id,x:target.x,z:target.z,hit:j,n:Math.round(dealt)});
    if(f==='medic'&&!['tower','base'].includes(target.kind)){const hurt=friends(this,p,this.amiyaRange1512(p)).filter(a=>a.hp<a.maxHp).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp),ally=hurt[0];if(ally){const healed=this.heal(ally,dealt*(target.kind==='hero'?.5:.25),p,'ability',slot<0?null:slot);if(healed>0){this.support23?.(p,ally,healed);this.amiyaEvent1512(p,'heal',{to:ally.id,x:ally.x,z:ally.z,n:Math.round(healed)});this.amiyaRelay1512(p,ally,'heal');}}if(q)for(const a of friends(this,p,10)){const healed=this.heal(a,n*c.q.medic.heal[ix(p,0)],p,'ability',0);if(healed>0){this.support23?.(p,a,healed);this.amiyaEvent1512(p,'heal',{slot:0,to:a.id,x:a.x,z:a.z,n:Math.round(healed)});this.amiyaRelay1512(p,a,'heal');}}}
   }});}}s.seq++;return true;};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){if(is(u)&&state(u).rInvulnerable>this.t)return 0;const hp=u?.hp,was=u?.alive,r=O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);if(!is(p)||!was||u.hp>=hp)return r;const s=state(p);if(this.t-s.lastMana>=.5-1e-8){p.mp=Math.min(p.maxMp,p.mp+2+.15*p.level);s.lastMana=this.t;}if(!u.alive&&!u.noBounty149f)p.mp=Math.min(p.maxMp,p.mp+(u.kind==='hero'?20:5));if(slot===0||slot===1||p.basic23&&(s.qEnd>this.t||s.eEnd>this.t))this.amiyaRelay1512(p,u,'damage');if(!u.alive&&u.kind==='hero'&&s.form==='guard'&&s.rInvulnerable>this.t){s.rKills=Math.min(3,s.rKills+1);this.stats(p);}return r;};
 P.skill=function(p,i,point){if(!is(p))return O.skill.call(this,p,i,point);const s=state(p);if(!can(p)||s.cast||s.fatigueUntil>this.t||s.rInvulnerable>this.t||p.air149y?.until>this.t||!Number.isInteger(i)||i<0||i>2||!p.skillLv?.[i]||p.skillCd[i]>1e-8||s.rEnd>this.t)return false;const c=v(this),f=s.form,sk=this.c.heroes.amiya.forms1512[f].skills[i],rank=ix(p,i);if(p.mp<sk.mana||i===2&&(s.qEnd>this.t||s.eEnd>this.t))return false;let pt=validPoint(point)?{x:point.x,z:point.z}:{x:p.x+p.face*5,z:p.z},target=null;
  if(f==='guard'&&i===2){const dx=pt.x-p.x,dz=pt.z-p.z,len=Math.hypot(dx,dz)||1,list=this.enemies(p,this.range149k(p,c.r.guard.range)).filter(a=>!['tower','base','minion','construct','sentry'].includes(a.kind)&&(a.kind==='hero'||a.kind==='camp'||a.boss23)&&((a.x-p.x)*dx+(a.z-p.z)*dz)/Math.max(.001,D(a,p)*len)>=-.15);target=list.sort((a,b)=>(a.kind==='hero'?0:1)-(b.kind==='hero'?0:1)||a.hp/a.maxHp-b.hp/b.maxHp)[0];if(!target)return false;pt={x:target.x,z:target.z};}
  if(i===1&&f==='medic'){const len=D(p,pt),range=this.range149k(p,c.e.medic.range);if(len>range)pt={x:p.x+(pt.x-p.x)*range/len,z:p.z+(pt.z-p.z)*range/len};if(!this.nav.inside149h(pt.x,pt.z))return false;}
  p.mp-=sk.mana;p.skillCd[i]=c[['qCd','eCd','rCd'][i]][rank]*100/(100+Math.max(0,p.haste||0));this.cancelRecall(p,'技能中断');this.fountainSpeedCancel159g?.(p);p.target=null;p.dest=null;p.path=null;p.attackUntil=0;p.attackMoveUntil153=0;p.anim='attack';p.animUntil=this.t+.45;this.state23(p).attackSeq++;const life=s.life;
  if(i===0){s.qEnd=this.t+c.q[f].duration;this.stats(p);}
  if(i===1&&f==='caster'){s.eEnd=this.t+c.e.caster.duration;this.stats(p);}
  if(i===1&&f==='guard'){const spec=c.e.guard,old={x:p.x,z:p.z},len=D(old,pt)||1,range=this.range149k(p,spec.range),raw={x:old.x+(pt.x-old.x)/len*Math.min(len,range),z:old.z+(pt.z-old.z)/len*Math.min(len,range)},end=this.nav.resolve(raw.x,raw.z);p.x=end.x;p.z=end.z;pt=end;for(const u of this.enemies(p,range+spec.width,old,true)){if(['tower','base'].includes(u.kind)||lineDistance(u,old,end)>this.range149k(p,spec.width))continue;this.damage(p,u,spec.base[rank]+p.ad*spec.ad+(p.ap||0)*spec.ap,true,false,1);if(u.alive){u.slow=Math.max(u.slow||0,1.2);u.slowPct23=Math.max(u.slowPct23||0,.3);}if(u.kind==='hero')s.hasteEnd=this.t+2;}}
  if(i===1&&f==='medic'){const spec=c.e.medic,amount=spec.base[rank]+p.ad*spec.ad+(p.ap||0)*spec.ap;for(let j=0;j<spec.pulses;j++)this.pending13.push({at:this.t+j,run:()=>{if(!p.alive||state(p).life!==life)return;for(const a of friends(this,p,this.range149k(p,spec.radius),pt)){const heal=this.heal(a,amount,p,'ability',1);if(heal>0){this.support23?.(p,a,heal);this.amiyaEvent1512(p,'heal',{slot:1,to:a.id,x:a.x,z:a.z,n:Math.round(heal)});this.amiyaRelay1512(p,a,'heal');}}this.amiyaEvent1512(p,'pulse',{slot:1,x:pt.x,z:pt.z,radius:spec.radius});}});for(const u of this.enemies(p,spec.radius,pt)){u.slow=Math.max(u.slow||0,1.2);u.slowPct23=Math.max(u.slowPct23||0,.25);this.recordHeroDebuff170(p,u,1.2,.25);}}
  if(i===2){s.rEnd=this.t+(f==='guard'?c.r.guard.duration:c.r.duration[rank]);s.rKills=0;s.medicRAd=0;if(f==='caster'){this.stats(p);this.shield23(p,p,p.maxHp*c.r.caster.shield,c.r.duration[rank],2);}if(f==='medic'){const spec=c.r.medic,targets=this.enemies(p,this.range149k(p,spec.range)).filter(a=>!['tower','base'].includes(a.kind));s.medicRAd=Math.min(5,targets.filter(a=>a.kind==='hero').length)*.05;this.stats(p);for(const u of targets){this.damage(p,u,spec.base[rank]+p.ad*spec.ad+(p.ap||0)*spec.ap,true,false,2);if(u.alive){u.slow=Math.max(u.slow||0,2.5);u.slowPct23=Math.max(u.slowPct23||0,.35);u.amiyaSlowAttack1512={end:this.t+2.5,value:.25};}}}
   if(f==='guard'){const spec=c.r.guard;s.rInvulnerable=this.t+spec.cast+spec.interval*10;s.rTarget=target.id;const rStart=this.t;for(let j=0;j<10;j++)this.pending13.push({at:rStart+spec.cast+j*spec.interval,run:()=>{if(!p.alive||state(p).life!==life||s.rEnd<=this.t)return;let u=this.units.find(a=>a.id===s.rTarget&&a.alive&&a.team!==p.team);if(!u){u=this.enemies(p,7).filter(a=>!['tower','base','minion','construct','sentry'].includes(a.kind)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(u)s.rTarget=u.id;}if(!u)return;const end=this.nav.resolve(u.x+(p.x>=u.x?1:-1)*2,u.z);p.x=end.x;p.z=end.z;const last=j===9,amount=last?spec.final[rank]+p.ad*spec.finalAd+(p.ap||0)*spec.finalAp:spec.small[rank]+p.ad*spec.smallAd+(p.ap||0)*spec.smallAp;this.amiyaHit1512(p,u,amount,last||s.rKills>0,2,life);this.amiyaEvent1512(p,'slash',{slot:2,to:u.id,x:u.x,z:u.z,hit:j,last});}});}}
  this.emit({type:'skill',hero:'amiya',form:f,from:p.id,slot:i,x:pt.x,z:pt.z,ox:p.x,oz:p.z,team:p.team});this.amiyaEvent1512(p,'cast',{slot:i,x:pt.x,z:pt.z,duration:i===0?c.q[f].duration:i===1&&f==='caster'?c.e.caster.duration:i===2?s.rEnd-this.t:0});return true;};
 P.intent=function(id,cmd,...args){const p=this.players.find(a=>a.id===id);if(is(p)){if(cmd?.type==='amiyaShift1512')return this.amiyaShift1512(p,cmd.form);if((state(p).cast||state(p).rInvulnerable>this.t||state(p).fatigueUntil>this.t)&&['attack','summon','heal','recall'].includes(cmd?.type))return false;}return O.intent.call(this,id,cmd,...args);};
 for(const k of['move','navigate'])P[k]=function(p,...args){if(is(p)&&(state(p).cast||state(p).rInvulnerable>this.t||state(p).fatigueUntil>this.t))return false;return O[k].call(this,p,...args);};
 P.tick=function(dt=.05){if(this.result)return O.tick.call(this,dt);for(const p of this.players)if(is(p)){const s=state(p);s.shiftCd=Math.max(0,s.shiftCd-dt);s.unlocked=!!p.skillLv[2]&&p.level>=6;if(!p.alive&&s.wasAlive){s.wasAlive=false;s.life++;s.cast=null;s.qEnd=0;s.eEnd=0;s.rEnd=0;s.rInvulnerable=0;s.relay=null;s.fatigueUntil=0;}if(p.alive&&!s.wasAlive){s.wasAlive=true;s.form='caster';s.cast=null;this.stats(p);}if(s.cast&&(p.stun>0||p.air149y?.until>this.t||!p.alive)){const old=s.cast;s.cast=null;if(p.alive)p.mp=Math.min(p.maxMp,p.mp+v(this).shift.mana*.5);s.shiftCd=Math.min(s.shiftCd,6);this.amiyaEvent1512(p,'shiftCancel',{toForm:old.to});}if(s.cast&&s.cast.end<=this.t+dt){const old=s.cast;s.cast=null;s.form=old.to;s.qEnd=0;s.eEnd=0;s.relay={from:old.from,end:this.t+dt+v(this).shift.relayDuration,used:false};this.stats(p);p.hp=Math.min(p.maxHp,p.hp);this.amiyaEvent1512(p,'shiftEnd',{fromForm:old.from,toForm:old.to,relay:old.from});}if(s.cast||s.rInvulnerable>this.t){p.input={x:0,z:0};p.dest=null;p.path=null;p.goal=null;p.attackUntil=0;if(s.rInvulnerable>this.t){p.stun=0;p.root23=0;}}
   if(s.qEnd&&s.qEnd<=this.t+dt){s.qEnd=0;this.stats(p);}if(s.eEnd&&s.eEnd<=this.t+dt){s.eEnd=0;s.fatigueUntil=this.t+dt+v(this).e.caster.fatigue;this.stats(p);}if(s.rEnd&&s.rEnd<=this.t+dt){s.rEnd=0;s.rInvulnerable=0;if(s.form==='caster'){s.fatigueUntil=this.t+dt+v(this).r.caster.fatigue;s.postFatigueSlow=this.t+dt+v(this).r.caster.fatigue+2;}this.stats(p);}if(s.hasteEnd>this.t)p.amiyaHaste1512=true;else delete p.amiyaHaste1512;}
  const out=O.tick.call(this,dt);this.amiyaPulse1512=(this.amiyaPulse1512||0)+dt;while(this.amiyaPulse1512>=.25-1e-8){this.amiyaPulse1512=Math.max(0,this.amiyaPulse1512-.25);for(const a of this.players.filter(p=>p.alive)){let rate=0,owner=null;for(const p of this.players){if(!is(p)||!p.alive||p.team!==a.team)continue;const s=state(p);if(s.form==='medic'&&s.rEnd>=this.t-1e-8&&D(p,a)<=13){const n=v(this).r.medic.regen[ix(p,2)];if(n>rate){rate=n;owner=p;}}}if(rate)this.heal(a,a.maxHp*rate*.25,owner,'regen');}}
  for(const p of this.players)if(is(p)&&p.alive){const s=state(p);p.range=this.amiyaRange1512(p);if(s.postFatigueSlow>this.t&&s.fatigueUntil<=this.t){p.slow=Math.max(p.slow||0,.1);p.slowPct23=Math.max(p.slowPct23||0,.35);}if(s.relay?.end<=this.t)s.relay=null;}return out;};
 const amiyaStats1512=P.stats;P.stats=function(p){const out=amiyaStats1512.call(this,p);if(is(p)&&state(p).hasteEnd>this.t)p.speed=Math.min(this.balance.moveCap||28,p.speed*1.15);return out;};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);for(const row of out.units){const p=SnapshotIndex173.find(this,'units',row.id);if(!is(p))continue;const s=state(p);row.amiya1512={form:s.form,unlocked:s.unlocked,shiftCd:s.shiftCd,shifting:!!s.cast,channelRemaining:s.cast?Math.max(0,s.cast.end-this.t):0,cast:s.cast?{...s.cast,remaining:Math.max(0,s.cast.end-this.t)}:null,qRemaining:Math.max(0,s.qEnd-this.t),eRemaining:Math.max(0,s.eEnd-this.t),rRemaining:Math.max(0,s.rEnd-this.t),invulnerable:Math.max(0,s.rInvulnerable-this.t),fatigue:Math.max(0,(s.fatigueUntil||0)-this.t),relay:s.relay&&!s.relay.used?{from:s.relay.from,remaining:Math.max(0,s.relay.end-this.t)}:null};}return out;};
 P.ai=function(p,dt){if(!is(p))return O.ai.call(this,p,dt);const s=state(p);if(p.alive){const allies=friends(this,p,18).filter(a=>a!==p&&a.hp/a.maxHp<.6),near=this.enemies(p,16).filter(a=>a.kind==='hero');if(s.unlocked&&!s.cast&&s.shiftCd<=0&&!s.rEnd&&!s.qEnd&&!s.eEnd){if(allies.length&&s.form!=='medic')this.amiyaShift1512(p,'medic');else if(!allies.length&&near.some(a=>D(a,p)<7)&&p.hp/p.maxHp>.55&&s.form!=='guard')this.amiyaShift1512(p,'guard');else if(!allies.length&&!near.some(a=>D(a,p)<8)&&s.form!=='caster')this.amiyaShift1512(p,'caster');}
   if(s.form==='medic'&&allies.length){this.skill(p,1,allies[0]);if(near.length)this.skill(p,2,p);}else if(near.length){if(near.length>=2||near.some(a=>a.hp/a.maxHp<.3))this.skill(p,2,near[0]);if(s.form==='guard'&&D(p,near[0])>p.range)this.skill(p,1,near[0]);this.skill(p,0,p);if(s.form==='caster')this.skill(p,1,p);}}
  return O.ai.call(this,p,dt);};
}

installAmiya1512(Match);
function installMudrock1512(Match){
 const P=Match.prototype,O={};for(const k of['stats','attack','damage','skill','tick','snapshot','move','intent','summon','control23','air149y','ai'])O[k]=P[k];
 const is=p=>p?.hero==='mudrock',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1)),cfg=m=>m.c.heroes.mudrock.mechanics1512;
 const state=p=>p.mudrock1512||(p.mudrock1512={shields:p.alive?1:0,progress:0,pressure:0,hitAt:-1e9,qEnd:0,channelEnd:0,rEnd:0,cast:null,life:0,wasAlive:!!p.alive});
 const channel=(m,p)=>is(p)&&p.alive&&state(p).channelEnd>m.t+1e-8,locked=(m,p)=>channel(m,p)||is(p)&&state(p).cast?.end>m.t+1e-8;
 const legal=u=>u?.alive&&!['base','tower','support1512'].includes(u.kind)&&!u.chess23;
 const hit=(m,p,u,hp,shield,seq)=>u.hp<hp||(u.shield||0)<shield||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
 const slow=(u,n,t)=>{u.slow=Math.max(u.slow||0,t);u.slowPct23=Math.max(u.slowPct23||0,n);};
 P.mudrockEvent1512=function(p,action,extra={}){this.emit({type:'mudrock1512',hero:'mudrock',from:p.id,team:p.team,x:p.x,z:p.z,action,...extra});};
 P.mudrockReduction1512=function(p,u){const source=p?.hero?p:this.players.find(a=>a.id===p?.owner);return is(u)&&u.alive?(cfg(this).kin.sarkazHeroes.includes(source?.hero)?cfg(this).kin.sarkaz:cfg(this).kin.normal):0;};
 P.mudrockCd1512=function(p,i){return cfg(this)[['q','e','r'][i]].cd[rank(p,i)]*100/(100+Math.max(0,p.haste||0));};
 P.mudrockPressure1512=function(p,n){state(p).pressure=Math.min(cfg(this).kin.pressureMax,state(p).pressure+n);};
 P.cancelMudrock1512=function(p,reason='cancel'){if(!is(p))return;const s=state(p),active=!!s.cast||s.channelEnd>this.t;s.cast=null;s.channelEnd=0;s.life++;if(active)this.mudrockEvent1512(p,'cancel',{reason});};
 P.stats=function(p){const out=O.stats.call(this,p);if(is(p)){const s=state(p),v=cfg(this);if(s.qEnd>this.t)p.armor*=1+v.q.armor[rank(p,0)];if(s.rEnd>this.t){p.ad*=1+v.r.attack[rank(p,2)];p.armor*=1+v.r.armor[rank(p,2)];p.as=Math.min(2.5,p.as*(1+v.r.as));}p.range=this.baseRange149k(p);p.atkCd=1/Math.max(.25,p.as);}return out;};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){
  if(p?.timeEnd159F?.until||u?.timeEnd159F?.until)return O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);
  if(is(u)&&u.alive&&p&&p.team!==u.team&&Number.isFinite(n)&&n>0){
   if(channel(this,u))return 0;
   const s=state(u),v=cfg(this);
   if(s.shields>0){s.shields--;this.recordHeroImpact170(p,u,'shield');this.cancelRecall(u,'石盾受击');u.lastHit=this.t;if(p.kind==='hero'){u.damageBy=u.damageBy||{};u.damageBy[p.id]=this.t;p.revealed=p.revealed||{};p.revealed[u.team]=this.t+1.5;p.brushRevealedUntil=this.t+1.5;for(const t of this.units)if(t.alive&&['tower','base'].includes(t.kind)&&t.team===u.team&&D(t,p)<=t.range){t.aggro=p.id;t.aggroUntil=this.t+3;}}
    const rate=v.guard.healLow+(v.guard.healHigh-v.guard.healLow)*Math.max(0,Math.min(17,u.level-1))/17,healed=this.heal(u,u.maxHp*rate,u,'ability');u.skillCd[1]=Math.max(0,u.skillCd[1]-v.guard.cdRefund);this.mudrockPressure1512(u,v.guard.pressure);this.mudrockEvent1512(u,'guardBreak',{attacker:p.id,n:Math.round(healed||0),shields:s.shields,pressure:s.pressure});return 0;
   }
  }
  const alive=!!u?.alive,hp=u?.hp,shield=u?.shield||0,seq=this.eventSeq||0,basic=is(p)&&p.oldBasic154?.primary===u&&!p.mudrockSplash1512&&slot===null,out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...args),landed=alive&&p&&u&&p.team!==u.team&&hit(this,p,u,hp,shield,seq);
  if(landed&&is(u)&&u.alive&&(p.kind==='hero'||p.kind==='camp'&&(p.boss23||['blue','red','golem'].includes(p.camp)))){const s=state(u),v=cfg(this).kin;if(this.t-s.hitAt>=v.hitGate-1e-8){s.hitAt=this.t;this.mudrockPressure1512(u,1);u.skillCd[1]=Math.max(0,u.skillCd[1]-v.hitCdRefund);}}
  if(landed&&basic&&state(p).rEnd>this.t){const v=cfg(this).r,others=this.enemies(p,this.range149k(p,v.splashRadius),u,true).filter(a=>a!==u&&legal(a)).sort((a,b)=>D(a,u)-D(b,u)||a.id.localeCompare(b.id)).slice(0,v.splashExtraTargets);p.mudrockSplash1512=true;try{for(const a of others)this.damage(p,a,this.amount149k(p,2,'damage',p.ad*v.splashAd),false,false,2);}finally{p.mudrockSplash1512=false;}if(others.length)this.mudrockEvent1512(p,'splash',{slot:2,to:u.id,x:u.x,z:u.z,targets:others.map(a=>a.id)});}
  if(alive&&is(u)&&!u.alive){const s=state(u);s.shields=0;s.progress=0;s.pressure=0;s.qEnd=0;s.channelEnd=0;s.rEnd=0;s.cast=null;s.life++;s.wasAlive=false;this.stats(u);this.mudrockEvent1512(u,'cancel',{reason:'death'});}return out;
 };
 P.attack=function(p,...args){if(locked(this,p))return false;return O.attack.call(this,p,...args);};
 P.move=function(p,...args){if(locked(this,p))return false;return O.move.call(this,p,...args);};
 P.summon=function(p,...args){if(locked(this,p))return false;return O.summon.call(this,p,...args);};
 P.intent=function(id,c,...args){const p=this.players.find(a=>a.id===id);if(locked(this,p)&&['move','moveTo','attack','recall','heal','summon','skill'].includes(c?.type))return false;return O.intent.call(this,id,c,...args);};
 P.control23=function(u,...args){if(channel(this,u))return false;return O.control23.call(this,u,...args);};
 P.air149y=function(p,u,...args){if(channel(this,u))return false;return O.air149y.call(this,p,u,...args);};
 P.mudrockHammer1512=function(p,empowered){const v=cfg(this).e,ix=rank(p,1),radius=this.range149k(p,v.radius),targets=this.enemies(p,radius,p,true).filter(legal);let hits=0,full=false;
  for(const u of targets){const hp=u.hp,shield=u.shield||0,seq=this.eventSeq||0,n=this.amount149k(p,1,'damage',(v.base[ix]+p.ad*v.ad+p.armor*v.armor)*(empowered?v.empowerDamage:1));this.damage(p,u,n,false,false,1);if(!hit(this,p,u,hp,shield,seq))continue;hits++;if(u.kind==='hero'||['camp','crab'].includes(u.kind))full=true;if(u.alive){if(empowered)this.control23(u,'stun',v.stun);else slow(u,v.slow,v.slowDuration);}}
  const healed=hits?this.heal(p,this.amount149k(p,1,'heal',p.maxHp*v.heal[ix]*(full?1:.5)),p,'ability',1):0;this.mudrockEvent1512(p,'hammer',{slot:1,empowered,radius,hits,n:Math.round(healed||0)});
 };
 P.skill=function(p,i,point){
  if(!is(p))return O.skill.call(this,p,i,point);
  if(this.mudrockAIBlock1512===p.id||!p.alive||p.timeEnd159F?.until||p.stun>0||p.air149y?.until>this.t||locked(this,p)||!Number.isInteger(i)||i<0||i>2||!p.skillLv?.[i]||p.skillCd[i]>1e-8)return false;
  const s=state(p),v=cfg(this)[['q','e','r'][i]],sk=this.c.heroes.mudrock.skills[i];if(p.mp<sk.mana||i===0&&s.qEnd>this.t||i===2&&s.rEnd>this.t)return false;
  p.mp-=sk.mana;p.skillCd[i]=this.mudrockCd1512(p,i);this.cancelRecall(p,'技能中断');p.target=null;p.attackUntil=0;p.dest=null;p.path=null;p.goal=null;p.input={x:0,z:0};p.attackMoveUntil153=0;this.state23(p).attackSeq++;p.anim='attack';p.animUntil=this.t+(i===1?v.windup:i===2?v.windup:.35);
  this.fountainSpeedCancel159g?.(p);this.emit({type:'skill',hero:'mudrock',from:p.id,team:p.team,slot:i,x:p.x,z:p.z,ox:p.x,oz:p.z});
  if(i===0){s.qEnd=this.t+v.duration;s.shields=Math.min(cfg(this).guard.max,s.shields+1);this.stats(p);this.mudrockEvent1512(p,'cast',{slot:i,duration:v.duration,shields:s.shields});}
  if(i===1){const empowered=s.pressure>=cfg(this).kin.pressureMax;if(empowered)s.pressure=0;const life=s.life;s.cast={slot:1,end:this.t+v.windup,empowered};this.mudrockEvent1512(p,'cast',{slot:i,duration:v.windup,empowered});this.pending13.push({at:s.cast.end,run:()=>{if(!p.alive||s.life!==life||s.cast?.slot!==1)return;s.cast=null;if(p.stun>0||p.air149y?.until>this.t){this.mudrockEvent1512(p,'cancel',{reason:'control'});return;}this.mudrockHammer1512(p,empowered);}});}
  if(i===2){s.channelEnd=this.t+v.windup;s.rRank=rank(p,2);this.mudrockEvent1512(p,'cast',{slot:i,duration:v.windup,radius:this.range149k(p,v.radius)});}
  return true;
 };
 const lifeSync=(m,p)=>{const s=state(p);if(!p.alive&&s.wasAlive){s.shields=0;s.progress=0;s.pressure=0;s.qEnd=0;s.channelEnd=0;s.rEnd=0;s.cast=null;s.life++;s.wasAlive=false;}else if(p.alive&&!s.wasAlive){s.wasAlive=true;s.shields=1;s.progress=0;s.pressure=0;s.hitAt=-1e9;m.mudrockEvent1512(p,'guardGain',{shields:1,respawn:true});}};
 P.tick=function(dt=.05){
  for(const p of this.players)if(is(p)){lifeSync(this,p);const s=state(p);if(channel(this,p)){p.stun=0;p.root23=0;p.air149y=null;p.input={x:0,z:0};p.dest=null;p.path=null;p.goal=null;p.target=null;p.attackUntil=0;}}
  const out=O.tick.call(this,dt);if(this.result)return out;
  for(const p of this.players)if(is(p)){lifeSync(this,p);if(!p.alive||p.timeEnd159F?.until)continue;const s=state(p),v=cfg(this);
   if(s.shields<v.guard.max){s.progress+=dt;while(s.progress>=v.guard.interval-1e-8&&s.shields<v.guard.max){s.progress=Math.max(0,s.progress-v.guard.interval);s.shields++;this.mudrockEvent1512(p,'guardGain',{shields:s.shields});}}else s.progress=0;
   if(s.channelEnd>0){const radius=this.range149k(p,v.r.radius);for(const u of this.enemies(p,radius,p,true).filter(legal)){slow(u,v.r.slow,.15);this.recordHeroDebuff170(p,u,.15,v.r.slow);}
    if(this.t>=s.channelEnd-1e-8){s.channelEnd=0;s.rEnd=this.t+v.r.duration[s.rRank];this.stats(p);p.skillCd[1]=0;let hits=0;for(const u of this.enemies(p,radius,p,true).filter(legal)){const hp=u.hp,shield=u.shield||0,seq=this.eventSeq||0;this.damage(p,u,this.amount149k(p,2,'damage',v.r.base[s.rRank]+p.ad*v.r.ad),false,false,2);if(hit(this,p,u,hp,shield,seq)){hits++;if(u.alive)this.control23(u,'stun',v.r.stun[s.rRank]);}}this.mudrockEvent1512(p,'rise',{slot:2,radius,hits,duration:v.r.duration[s.rRank],stun:v.r.stun[s.rRank]});p.anim='idle';p.animUntil=this.t;}
   }
   let recalc=false;if(s.qEnd&&s.qEnd<=this.t){s.qEnd=0;recalc=true;}if(s.rEnd&&s.rEnd<=this.t){s.rEnd=0;recalc=true;this.mudrockEvent1512(p,'end',{slot:2});}if(recalc)this.stats(p);
  }return out;
 };
 P.snapshot=function(team){const out=O.snapshot.call(this,team);for(const row of out.units){const p=SnapshotIndex173.find(this,'units',row.id);if(!is(p))continue;const s=state(p),v=cfg(this);row.mudrock1512={shields:s.shields,maxShields:v.guard.max,shieldProgress:s.progress,shieldInterval:v.guard.interval,pressure:s.pressure,maxPressure:v.kin.pressureMax,qRemaining:Math.max(0,s.qEnd-this.t),channelRemaining:Math.max(0,s.channelEnd-this.t),rRemaining:Math.max(0,s.rEnd-this.t),rDuration:v.r.duration[s.rRank??rank(p,2)],cast:s.cast?{slot:s.cast.slot,remaining:Math.max(0,s.cast.end-this.t),empowered:s.cast.empowered}:null};}return out;};
 P.ai=function(p,dt){if(!is(p))return O.ai.call(this,p,dt);if(p.alive&&!locked(this,p)){const near=this.enemies(p,this.range149k(p,cfg(this).e.radius),p,true).filter(legal),heroes=near.filter(u=>u.kind==='hero'),s=state(p);if(heroes.length&&(heroes.length>=2||p.hp/p.maxHp<.45))this.skill(p,2,p);else if(near.length&&(p.hp/p.maxHp<.8||s.pressure>=4||near.length>=2))this.skill(p,1,p);else if(near.length&&s.shields<2)this.skill(p,0,p);}
  const prev=this.mudrockAIBlock1512;this.mudrockAIBlock1512=p.id;let out;try{out=O.ai.call(this,p,dt);}finally{this.mudrockAIBlock1512=prev;}return out;};
}

installMudrock1512(Match);
module.exports={Match,Navigator,validPoint,validateRoster,BRUSH9};
Object.assign(module.exports,{Balance149k});
// LEGACY_TALENTS154: original ten innate talents, authoritative offline/LAN rules.
(function installLegacyTalents154(){
 const P=Match.prototype,O={};for(const k of ['stats','attack','damage','heal','tick','skill','snapshot','assignRoles38'])O[k]=P[k];
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),hero=p=>p?.kind==='hero',building=u=>['tower','base'].includes(u?.kind),rank=p=>Math.max(0,Math.min(5,p.passiveLv||0));
 const S=p=>p.legacy154||(p.legacy154={born:0,wasAlive:!!p.alive,typ:null,first:{},emberUsed:false,emberEnd:0,emberStart:0,life:0});
 const real=(m,p,u,hp,shield,seq)=>u.hp<hp||(u.shield||0)<shield||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
 P.legacyReal154=function(p,u,fn){const hp=u.hp,shield=u.shield||0,seq=this.eventSeq||0;fn();return real(this,p,u,hp,shield,seq);};
 P.shadows154=function(p){return this.units.filter(u=>u.alive&&u.wisShadow154&&u.owner===p.id);};
 P.spawnShadow154=function(p){if(!p.alive||this.shadows154(p).length>=2)return null;const q=this.nav.resolve(p.x+3,p.z);return this.add({id:'wisShadow154-'+(++this.seq),kind:'summon',wisShadow154:true,owner:p.id,team:p.team,name:'魂灵之影',x:q.x,z:q.z,maxHp:p.maxHp*1.5,armor:0,mr:0,range:p.range,ad:p.ad*.08,items:[],buffs:{},speed:6,cd:0,respawn:0,noBounty149f:true});};
 P.assignRoles38=function(){const out=O.assignRoles38.call(this);for(const p of this.players){S(p);this.stats(p);if(p.hero==='wisdel'){S(p).spawned=true;this.spawnShadow154(p);}}return out;};
 P.stats=function(p){const out=O.stats.call(this,p);if(!hero(p))return out;const ps=this.players||[];
  if(ps.some(q=>q.alive&&q.team===p.team&&q.hero==='eyja'))p.ad*=1.1;
  if(p.hero==='saria'&&p.alive&&this.t-S(p).born>=60-1e-8){p.ad*=1.2;p.armor*=1.2;}
  if(ps.some(q=>q.alive&&q.team===p.team&&q.hero==='hsguma')&&['ulpian','saria','hsguma','surtr','zuole','mlynar','bagpipe','chen','mudrock'].includes(p.hero))p.armor*=1.06;
  if(p.hero==='ascln')p.as*=1.15;
  if(p.hero==='zuole'&&p.hp<p.maxHp*.5){const low=Math.max(0,Math.min(1,(.5-p.hp/p.maxHp)/.5));p.as*=1+.7*low;}
  if(p.logosShredUntil154>this.t)p.mr=Math.max(0,p.mr-10);
  if(p.hero==='ascln'||p.hero==='zuole')p.atkCd=1/Math.max(.25,p.as);return out;
 };
 P.heal=function(p,n,source=p,kind='ability',...rest){if(hero(p)&&p.hero==='zuole'&&source!==p&&kind!=='fountain')n*=.5;const amount=O.heal.call(this,p,n,source,kind,...rest);if(amount>0&&source?.alive&&source.hero==='saria'&&source!==p&&p.team===source.team)this.sariaReduce1511(source);return amount;};
 // v154 E owns its one heal and Q consumption; this context adds only the innate CD roll.
 P.attack=function(p,u,...args){if(p?.hero!=='zuole'||!p.alive||!p.zuoleEActive154)return O.attack.call(this,p,u,...args);const before=p.oldBasic154;p.oldBasic154={primary:u,rewarded:false,alreadyHealed:true,zuoleQ:!!p.buffs?.zuole0};try{return O.attack.call(this,p,u,...args);}finally{p.oldBasic154=before;}};
 P.skill=function(p,i,point){const own=hero(p),s=own?S(p):null,previous=s?.first,seq=this.eventSeq||0;
  if(own&&p.hero==='typhon')s.first={};
  const out=O.skill.call(this,p,i,point);
  if(!out&&own&&p.hero==='typhon')s.first=previous;
  if(out&&own&&p.hero==='eyja'&&this.events.some(e=>e.id>seq&&e.type==='skill'&&e.from===p.id)){const pct=.05+Math.random()*.1;for(let j=0;j<3;j++)p.skillCd[j]*=1-pct;}
  if(out&&own&&p.hero==='wisdel'&&i===2&&p.buffs.wisdel2)this.spawnShadow154(p);
  return out;
 };
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false,...rest){
  if(!p?.alive)return O.damage.call(this,p,u,n,magic,trueDmg,slot,fixed,...rest);
  if(!u?.alive||u.team===p.team||!(n>0))return;
  const own=hero(p),victim=hero(u),s=own?S(p):null,ctx=p.oldBasic154,basic=!!ctx&&!p.legacyExtra154,ordinary=!p.legacyExtra154&&!fixed&&(slot===null||slot<3),hp=u.hp,shield=u.shield||0,seq=this.eventSeq||0;
  if(victim&&!trueDmg&&!this.legacyForceDeath154){
   if(p.kind!=='tower'&&u.hero==='ascln'&&Math.random()<(.2+(u.buffs?.ascln2?.t>0?.15:0))){if(u.buffs?.ascln2)this.heal(u,u.maxHp*.08,u,'ability',2);this.emit({type:'legacyDodge154',from:u.id,to:u.id,x:u.x,z:u.z});return;}
   if(u.hero==='hsguma')n*=.72;
   if(u.hero==='zuole'&&hp<u.maxHp*.5)n*=.75;
   if(u.hero==='wisdel'&&this.shadows154(u).some(v=>D(v,u)<=7))n*=.7;
  }
  let typNext=null,typFirst=false;
  if(own&&ordinary&&!building(u)){
   if(p.hero==='wisdel'&&basic&&u===ctx.primary)n*=1.15;
   if(p.hero==='typhon'){
    if(basic&&u===ctx.primary){const prior=s.typ;typNext={id:u.id,n:prior?.id===u.id&&this.t-prior.at<8?Math.min(5,prior.n+1):1,at:this.t};if(!magic&&!trueDmg){const a=Math.max(0,u.armor)*(p.items?.includes('relic_photo')?.85:1);n*=(100+a)/(100+a*(1-.11*typNext.n));}n*=1.15;}
    const active=slot!==null&&slot<3||Object.keys(p.buffs||{}).some(k=>/^typhon[012]$/.test(k))||ctx?.skillActive;
    if(active&&!s.first[u.id]){n*=1.6;typFirst=true;}
   }
   /* Surtr170 penetration uses equipmentResist160 after item penetration. */
   if(p.hero==='logos'&&!this.logosInstalled195&&magic&&!trueDmg)n*=1.08;
  }
  const out=O.damage.call(this,p,u,n,magic,trueDmg,slot,fixed,...rest),landed=real(this,p,u,hp,shield,seq);
  if(victim&&hp>0&&!u.alive){const us=S(u);us.born=this.t;us.wasAlive=false;us.typ=null;us.first={};us.emberEnd=0;for(const sh of this.shadows154(u))sh.alive=false;}
  if(!landed)return out;
  /* Surtr170 kills refresh Q during Twilight and never extend Embers. */
  if(!own||!ordinary||building(u))return out;
  if(typNext)s.typ=typNext;if(typFirst){s.first[u.id]=true;if(u.alive)this.control23(u,'stun',1);}
  if(basic&&u===ctx.primary&&!ctx.rewarded){ctx.rewarded=true;
   if(p.hero==='ulpian'&&ctx.ulpian)this.heal(p,p.maxHp*.1*(ctx.ulpianLow171?1.2:1),p,'ability',1);
   if(p.hero==='zuole'){const low=p.hp<p.maxHp*.5;if(!ctx.alreadyHealed)this.heal(p,p.ad*(ctx.zuoleQ?.6:.12),p,'ability',ctx.zuoleQ?0:null);if(Math.random()<(low?.75:.23))for(let i=0;i<3;i++)p.skillCd[i]=Math.max(0,p.skillCd[i]-1);}
   if(p.items?.includes('relic_blood')&&this.t-(p.relicAt13??-99)>=.8){p.relicAt13=this.t;p.skillCd[0]=Math.max(0,p.skillCd[0]-.35);p.skillCd[1]=Math.max(0,p.skillCd[1]-.35);}
  }
  if(p.hero==='ascln'&&basic&&u.kind==='hero'&&u.alive){u.ascDot154=u.ascDot154||{};const v=u.ascDot154[p.id]||(u.ascDot154[p.id]={n:0,next:this.t+1});v.n=Math.min(3,v.n+1);v.until=this.t+15;u.slow=Math.max(u.slow||0,15);u.slowPct23=Math.max(u.slowPct23||0,.18);p.brushRevealedUntil=this.t+1.5;}
  if(p.hero==='wisdel'&&basic&&u===ctx.primary&&!ctx.ewSkipAftershock195){
   const at={x:u.x,z:u.z},token=S(p).life;this.pending13.push({at:this.t+.2,run:()=>{if(!p.alive||S(p).life!==token)return;const ewReservePrior195=this.ewNoReserve195;if(ctx.ewVolley195?.mode==='R')this.ewNoReserve195=p.id;const prev=p.legacyExtra154;p.legacyExtra154=true;try{let landed=false;for(const q of this.enemies(p,2.4,at,true)){const did=this.legacyReal154(p,q,()=>this.damage(p,q,p.ad*.5,false,false,3));if(did&&ctx.ewVolley195)this.ewEmit195(p,'goodgiftHit',{mode:ctx.ewVolley195.mode,volleyId:ctx.ewVolley195.id,shotId:ctx.ewVolley195.shotId,target:q.id,x:q.x,z:q.z,impactX:at.x,impactZ:at.z});landed=did||landed;}if(landed&&Math.random()<.15){for(const q of this.enemies(p,2.4,at,true)){if(this.legacyReal154(p,q,()=>this.damage(p,q,p.ad*1.5,false,false,3))&&q.alive)this.control23(q,'stun',1);}this.emit({type:'legacyAftershock154',from:p.id,hero:p.hero,x:at.x,z:at.z});}}finally{p.legacyExtra154=prev;this.ewNoReserve195=ewReservePrior195;}}});
   for(const shadow of this.shadows154(p)){shadow.anim='attack';shadow.animUntil=this.t+Math.max(.5,p.atkCd);if(u.alive)this.extraLegacy154(p,()=>this.damage(p,u,p.ad*.08,true,false,3));}
  }
  if(p.hero==='logos'&&!this.logosInstalled195){
   if(u.kind==='hero'&&u.alive){u.logosShredUntil154=this.t+5;this.stats(u);}
   if(Math.random()<.6){const pool=this.enemies(p,p.range,p,true).filter(q=>!building(q));if(pool.length){const q=pool[Math.floor(Math.random()*pool.length)],debuff=q.slow>0||q.stun>0||q.root23>0||q.charm23||q.buffs?.mark||q.ascDot154;this.extraLegacy154(p,()=>{this.damage(p,q,this.artsPower160(p)*.6,true,false,3);if(debuff&&q.alive)this.damage(p,q,this.artsPower160(p)*.6,false,true,3);});if(q.alive)q.slow=Math.max(q.slow||0,.8);}}
  }
  return out;
 };
 P.extraLegacy154=function(p,fn){const prior=p.legacyExtra154;p.legacyExtra154=true;try{return fn();}finally{p.legacyExtra154=prior;}};
 P.tick=function(dt=.05){
  for(const p of this.players){const s=S(p);if(p.alive&&!s.wasAlive){s.born=this.t;s.life++;s.emberUsed=false;s.emberEnd=0;s.first={};s.typ=null;if(p.hero==='wisdel')this.spawnShadow154(p);}if(p.hero==='wisdel'&&p.alive&&!s.spawned){s.spawned=true;this.spawnShadow154(p);}s.wasAlive=p.alive;}
  const before=this.t,result=O.tick.call(this,dt),elapsed=this.t-before;if(!(elapsed>0))return result;
  for(const p of this.players){const s=S(p);if(!p.alive){s.wasAlive=false;continue;}
   /* Surtr170 owns its fixed five-second death clock. */
   if(p.hero==='typhon'&&s.typ&&this.t-s.typ.at>=8)s.typ=null;
   if(p.hero==='zuole'&&p.hp<p.maxHp*.5){const low=Math.max(0,Math.min(1,(.5-p.hp/p.maxHp)/.5));for(let i=0;i<3;i++)p.skillCd[i]=Math.max(0,p.skillCd[i]-elapsed*(1/(1-.7*low)-1));}
   this.stats(p);
  }
  for(const u of this.units){if(!u.alive)continue;if(u.wisShadow154&&!u.ewShadow195){const p=this.players.find(p=>p.id===u.owner);if(!p?.alive){u.alive=false;continue;}const d=D(p,u);if(d>4)this.move(u,p.x,p.z,elapsed,6);if(this.t>(u.animUntil||0))u.anim='idle';}
   for(const [id,v]of Object.entries(u.ascDot154||{})){const p=this.players.find(p=>p.id===id);if(!p?.alive||v.until<=this.t){delete u.ascDot154[id];continue;}if(this.t>=v.next){v.next+=1;this.extraLegacy154(p,()=>this.damage(p,u,p.ad*.10*v.n,true,false,3));}}
  }
  this.units=this.units.filter(u=>!u.wisShadow154||u.alive);return result;
 };
 P.snapshot=function(team){const s=O.snapshot.call(this,team);for(const row of s.units){const u=SnapshotIndex173.find(this,'units',row.id);if(u?.wisShadow154){row.wisShadow154=true;row.owner=u.owner;}if(hero(u)){const z=S(u);row.legacy154={survive:Math.max(0,this.t-z.born),calcium:u.hero==='saria'&&this.t-z.born>=60,typ:z.typ,ember:Math.max(0,z.emberEnd-this.t)};}}return s;};
})();

function installFivePassives154(Match){
 const P=Match.prototype,old={attack:P.attack,damage:P.damage,fire:P.fire23,shot:P.shotSchwarz149m,blackHit:P.hitSchwarz149m};
 // Retain the ammunition state at launch, including the last round removed before impact.
 P.attack=function(p,u,...args){const ammo=['ulpian1','wisdel0','wisdel2','typhon2','zuole0','exusiai0','exusiai2','ceobe1','schwarz2'].some(k=>(p?.buffs?.[k]?.charges||0)>0);const before=new Set(this.pending13||[]),saved=this.ammoImpact154;this.ammoImpact154=ammo?p?.id:null;let r;try{r=old.attack.call(this,p,u,...args);}finally{this.ammoImpact154=saved;}for(const task of this.pending13||[])if(!before.has(task)&&typeof task.run==='function'){const run=task.run;task.run=(...a)=>{const prior=this.ammoImpact154;this.ammoImpact154=ammo?p?.id:null;try{return run(...a);}finally{this.ammoImpact154=prior;}};}return r;};
 // Schwarz Q has its own projectile list. Stamp the consumed R round onto that shot.
 P.shotSchwarz149m=function(p,...a){const paid=(p.buffs?.schwarz2?.charges||0)>0,r=old.shot.call(this,p,...a);r.ammoSpent154=paid&&r.aiming;return r;};
 P.hitSchwarz149m=function(p,u,shot,...a){const prior=this.ammoImpact154;this.ammoImpact154=shot.ammoSpent154?p.id:null;try{return old.blackHit.call(this,p,u,shot,...a);}finally{this.ammoImpact154=prior;}};
 P.fire23=function(p,u){if(this.fireConfirmed154?.p!==p||this.fireConfirmed154?.u!==u)return;return old.fire.call(this,p,u);};
 P.damage=function(p,u,...a){const wasAlive=!!u?.alive,hp=u?.hp,shield=u?.shield||0,seq=this.eventSeq||0,slot=a[3]??null,cast=p?.duo149y?.cast,ammo=this.ammoImpact154===p?.id||p?.hero==='bagpipe'&&cast?.type==='dash'&&cast.empowered&&cast.slot===slot,r=old.damage.call(this,p,u,...a);
  const landed=wasAlive&&p&&u&&p.team!==u.team&&(u.hp<hp||(u.shield||0)<shield||this.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0));
  if(landed&&p.kind==='hero'&&u.kind==='hero'&&(p.hero==='mlynar'||u.hero==='mlynar')){this.state23(p).combat=this.t;this.state23(u).combat=this.t;}
  if(landed&&ammo&&u.kind==='hero'&&!a[4]&&(slot===null||slot<3)){const prior=this.fireConfirmed154;this.fireConfirmed154={p,u};try{this.fire23(p,u);}finally{this.fireConfirmed154=prior;}}
  return r;
 };
}
installFivePassives154(Match);

function installStructures170(Match){/* COMBAT194_STRUCTURE_ABSORPTION */
 const P=Match.prototype,old={};for(const k of ['add','attack','damage','move','navigate','tick','snapshot'])old[k]=P[k];
 const structure=p=>p?.kind==='tower'||p?.kind==='base',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),rules=m=>m.c.structures154||{tower:{heroStep:.4,maxStacks:3,resetAfter:3,armorPen:.3,attackInterval:1.2},base:{range:17,ad:210,attackInterval:1.2},aggroDuration:3,projectileSpeed:55,minimumFlight:.08};
 P.isStructure154=structure;
 P.resetStructureCombo154=function(p){p.focusTarget=null;p.focusHits=0;p.focusAt41=-99;};
 P.expireStructureCombo170=function(p){if(p.focusTarget&&this.t-(p.focusAt41??-99)>=rules(this).tower.resetAfter-1e-8)this.resetStructureCombo154(p);};
 P.add=function(o){if(o.kind==='base'){const b=rules(this).base;o={...o,range:b.range,ad:b.ad,atkCd:b.attackInterval,cd:0,speed:0};}else if(o.kind==='tower')o={...o,atkCd:rules(this).tower.attackInterval||1.2};const u=old.add.call(this,o);if(structure(u)){u.structureLife154=0;u.structureTarget154=null;u.structureGeneration154=0;this.resetStructureCombo154(u);}return u;};
 P.structureTargetValid154=function(p,u){return p?.alive&&u?.alive&&u.team!==p.team&&u.team!=='N'&&/* THERESIS_CLONE_NPC_STRUCTURE */['hero','minion','summon','theresisClone'].includes(u.kind)&&!u.chess23&&!this.schwarzUntargetable149m?.(u)&&this.visible(p.team,u)&&D(p,u)<=p.range+1e-8;};
 P.structureTick154=function(p){
  if(!p.alive)return;this.expireStructureCombo170(p);
  const candidates=this.enemies(p,p.range).filter(u=>this.structureTargetValid154(p,u));let u=this.t<(p.aggroUntil||0)?candidates.find(u=>u.id===p.aggro):null;
  if(!u)u=candidates.sort((a,b)=>(a.kind==='minion'?-100:0)+D(a,p)-(b.kind==='minion'?-100:0)-D(b,p))[0];if(u)this.attack(p,u);
 };
 P.attack=function(p,u,...a){
  if(!structure(p))return old.attack.call(this,p,u,...a);
  this.expireStructureCombo170(p);
  if(this.result||!p.alive||p.cd>1e-8||p.stun>0||!this.structureTargetValid154(p,u))return false;
  // Retargeting still invalidates the previous projectile; tower heat belongs to the tower.
  if(p.structureTarget154!==u.id){p.structureTarget154=u.id;p.structureGeneration154=(p.structureGeneration154||0)+1;}
  const r=rules(this),life=p.structureLife154||0,targetLife199=u.deaths||0,flight=Math.max(r.minimumFlight,D(p,u)/r.projectileSpeed),base=p.ad;
  p.cd=p.atkCd;p.anim='attack';p.animUntil=this.t+.45;if(Math.abs(u.z-p.z)>.03)p.face=u.z>=p.z?1:-1;
  this.emit({type:'attack',from:p.id,to:u.id,kind:p.kind,structureKind154:p.kind,structure154:true,ox:p.x,oz:p.z,x:u.x,z:u.z,slot:null,hits:1,flight40:flight,empowered:false,baseDamage154:base,projectileSpeed154:r.projectileSpeed});
  this.pending13.push({at:this.t+flight,flying195:this.projectileMeta195(p,u,flight),run:()=>{
   if(life!==(p.structureLife154||0)||!this.structureImpactValid199(p,u,targetLife199))return;
   this.expireStructureCombo170(p);
   const cont=!!p.focusTarget,stack=p.kind==='tower'&&u.kind==='hero'&&cont?Math.min(r.tower.maxStacks,(p.focusHits||0)+1):0,n=base*(1+r.tower.heroStep*stack),hp=u.hp,shield=(u.shield||0)+(u.theresis?.shield?.value||0),seq=this.eventSeq||0;
   this.damage(p,u,n,false,false,null);
   const landed=u.hp<hp||((u.shield||0)+(u.theresis?.shield?.value||0))<shield||this.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&(e.n>0||e.absorbed171>0));
   if(!landed)return;
   // Lethal champion hits also warm the tower. Minion hits leave its existing heat untouched.
   if(p.kind==='tower'&&u.kind==='hero'&&p.alive){p.focusTarget=u.id;p.focusHits=stack;p.focusAt41=this.t;}
   this.emit({type:'structureHit154',from:p.id,to:u.id,kind:p.kind,x:u.x,z:u.z,stack,multiplier:1+r.tower.heroStep*stack,rawDamage:n});
  }});return true;
 };
 P.damage=function(p,u,...a){const alive=!!u?.alive,hp=u?.hp,shield=(u?.shield||0)+(u?.theresis?.shield?.value||0),seq=this.eventSeq||0,r=old.damage.call(this,p,u,...a),landed=alive&&p&&u&&p.team!==u.team&&(u.hp<hp||((u.shield||0)+(u.theresis?.shield?.value||0))<shield||this.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&(e.n>0||e.absorbed171>0)));
  if(landed&&p.kind==='hero'&&u.kind==='hero')for(const t of this.units)if(structure(t)&&t.team===u.team&&t.alive&&D(t,p)<=t.range){t.aggro=p.id;t.aggroUntil=this.t+rules(this).aggroDuration;}
  if(alive&&structure(u)&&!u.alive){u.structureLife154=(u.structureLife154||0)+1;u.structureGeneration154=(u.structureGeneration154||0)+1;u.structureTarget154=null;this.resetStructureCombo154(u);}
  if(alive&&!u?.alive)for(const t of this.units)if(structure(t)&&t.structureTarget154===u.id){t.structureGeneration154=(t.structureGeneration154||0)+1;t.structureTarget154=null;}
  return r;
 };
 P.move=function(p,...a){return structure(p)?false:old.move.call(this,p,...a);};
 P.navigate=function(p,...a){return structure(p)?false:old.navigate.call(this,p,...a);};
 P.snapshot=function(...a){for(const u of this.units)if(structure(u))this.expireStructureCombo170(u);const s=old.snapshot.apply(this,a);for(const v of s.units)if(structure(v)){const u=SnapshotIndex173.find(this,'units',v.id);v.attackInterval154=u.atkCd;v.focusHits=u.focusHits||0;v.focusTarget=u.focusTarget||null;}return s;};
}
installStructures170(Match);

function installSwire158(Match){
 const P=Match.prototype,O={};for(const k of ['stats','damage','skill','attack','tick','snapshot','move','intent','summon','control23','air149y','ai','costWave100'])O[k]=P[k];
 const is=p=>p?.hero==='swire2',dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1)),spec=m=>m.c.heroes.swire2.mechanics158;
 const state=p=>p.swire158||(p.swire158={coins:3,progress:0,reviveUsed:false,life:0,wasAlive:!!p.alive,cast:null,seq:0}),locked=(m,p)=>is(p)&&!!state(p).cast&&m.t<state(p).cast.end-1e-8,immune=(m,p)=>p?.alive&&locked(m,p)&&state(p).cast.slot===2;
 const targetable=u=>u?.alive&&!['tower','base'].includes(u.kind),legal=u=>targetable(u)&&!u.noBounty149f&&!u.chess23;
 const slow=(u,n,t)=>{u.slow=Math.max(u.slow||0,t);u.slowPct23=Math.max(u.slowPct23||0,n);};
 const hit=(m,p,u,before,shield,seq)=>u.hp<before||(u.shield||0)<shield||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
 P.swireEvent158=function(p,action,extra={}){this.emit({type:'swire158',hero:'swire2',from:p.id,team:p.team,x:p.x,z:p.z,action,...extra});};
 P.swireFee158=function(){const v=spec(this).revive;return Math.min(v.maxTeamCost,v.baseTeamCost+v.costIncrease*Math.floor(this.t/v.increaseEverySeconds));};
 P.swireCd158=function(p,i){return spec(this)[['q','e','r'][i]].cd[rank(p,i)]*100/(100+Math.max(0,p.haste||0));};
 P.swireCoins158=function(p,n,reason){const s=state(p),v=spec(this).coins,b=s.coins;s.coins=Math.max(0,Math.min(v.max,s.coins+n));if(s.coins===v.max)s.progress=0;if(s.coins!==b)this.swireEvent158(p,'coin',{gain:s.coins-b,coins:s.coins,reason});};
 P.swireLethal158=function(p){if(!is(p)||!p.alive||p.hp>0||state(p).reviveUsed)return false;const fee=this.swireFee158();if(!this.spendTeamCost158(p.team,fee))return false;state(p).reviveUsed=true;p.hp=p.maxHp;this.swireEvent158(p,'revive',{fee,n:Math.round(p.maxHp)});return true;};
 P.stats=function(p){const result=O.stats.call(this,p);if(is(p)){state(p);p.range=this.baseRange149k(p);p.atkCd=1/Math.max(.25,p.as);}return result;};
 P.damage=function(p,u,...args){if(immune(this,u))return;const alive=!!u?.alive,assist=alive&&u.kind==='hero'?{...u.damageBy}:null,owner=this.costOwner149g?.(p)||p;if(alive&&u.swireDeath158)delete u.swireDeath158;const result=O.damage.call(this,p,u,...args);
  if(alive&&u&&!u.alive&&!u.swireDeath158){u.swireDeath158=true;const credited170=this.creditedHero170(p,u)||owner;if(!u.noBounty149f){if(u.kind==='hero'){for(const a of this.players)if(is(a)&&a.team!==u.team&&(a.id===credited170?.id||assist?.[a.id]!==undefined&&this.t-assist[a.id]<10))this.swireCoins158(a,1,a.id===credited170?.id?'kill':'assist');}else if(is(owner)&&['minion','camp','crab'].includes(u.kind))this.swireCoins158(owner,1,'lastHit');}
   if(is(u)){const s=state(u);s.cast=null;s.wasAlive=false;s.life++;this.swireTraps158=(this.swireTraps158||[]).filter(t=>t.owner!==u.id);this.swireShots158=(this.swireShots158||[]).filter(t=>t.owner!==u.id);this.swireEvent158(u,'cancel');}}
  return result;};
 P.control23=function(u,...a){if(immune(this,u))return false;return O.control23.call(this,u,...a);};
 P.air149y=function(p,u,...a){if(immune(this,u))return false;return O.air149y.call(this,p,u,...a);};
 P.move=function(p,...a){if(locked(this,p))return false;return O.move.call(this,p,...a);};
 P.attack=function(p,...a){if(locked(this,p))return false;return O.attack.call(this,p,...a);};
 P.summon=function(p,...a){if(locked(this,p))return false;return O.summon.call(this,p,...a);};
 P.intent=function(id,c,...a){const p=this.players.find(p=>p.id===id);if(p&&locked(this,p)&&['recall','heal','summon','attack'].includes(c?.type))return false;return O.intent.call(this,id,c,...a);};
 P.swireLayout158=function(p,point){const v=spec(this).e,r=this.range149k(p,v.range),target=validPoint(point)?point:p,d=dist(p,target),f=d>r?r/d:1,at={x:p.x+(target.x-p.x)*f,z:p.z+(target.z-p.z)*f},inside=q=>Math.abs(q.x)<=this.map.halfX-.7&&Math.abs(q.z)<=this.map.halfZ-.7&&this.nav.walkClear24(q.x,q.z);
  if(!inside(at))return null;const points=[at];let coins=0;for(let i=1;i<=Math.min(v.maxCoinCost,state(p).coins);i++){const off=i*v.axisSpacing,group=[{x:at.x+off,z:at.z},{x:at.x-off,z:at.z},{x:at.x,z:at.z+off},{x:at.x,z:at.z-off}];if(!group.every(inside))break;points.push(...group);coins++;}return{at,points,coins};};
 P.swireTarget158=function(p,point){const range=this.range149k(p,spec(this).q.range),pool=this.friends(p,range).filter(u=>u.kind==='hero'&&u.alive),explicit=validPoint(point)?this.players.filter(u=>u.team===p.team&&u.alive&&dist(u,point)<=2.5).sort((a,b)=>dist(a,point)-dist(b,point)||a.id.localeCompare(b.id))[0]:null;if(explicit&&dist(explicit,p)>range)return null;
  if(explicit&&explicit!==p)return explicit.hp<explicit.maxHp?explicit:null;
  if(p.hp<p.maxHp)return p;return pool.filter(u=>u.hp<u.maxHp).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||dist(a,p)-dist(b,p)||a.id.localeCompare(b.id))[0]||null;};
 P.skill=function(p,i,point){if(!is(p))return O.skill.call(this,p,i,point);if(this.swireAIBlock158===p.id||!p.alive||p.stun>0||p.air149y?.until>this.t||locked(this,p)||!Number.isInteger(i)||i<0||i>2||!p.skillLv?.[i]||p.skillCd[i]>1e-8)return false;
  const s=state(p),v=spec(this)[['q','e','r'][i]],ix=rank(p,i);let target=null,layout=null;if(i===0){if(s.coins<1||!(target=this.swireTarget158(p,point)))return false;}if(i===1&&!(layout=this.swireLayout158(p,point)))return false;if(i===2&&s.coins<1)return false;
  const d=validPoint(point)?dist(p,point):0,dx=d>.001?(point.x-p.x)/d:(p.face>=0?1:-1),dz=d>.001?(point.z-p.z)/d:0,range=this.range149k(p,v.range),spent=i===0?1:i===1?layout.coins:s.coins;
  this.swireCoins158(p,-spent,'skill');p.skillCd[i]=this.swireCd158(p,i);this.cancelRecall(p,'技能中断');p.target=null;p.attackUntil=0;this.state23(p).seq++;this.state23(p).attackSeq=(this.state23(p).attackSeq||0)+1;p.anim='attack';p.animUntil=this.t+(i===2?v.windup+(spent-1)*v.coinInterval+v.recovery:.45);
  if(Math.abs(dz)>.01)p.face=dz>0?1:-1;this.emit({type:'skill',hero:'swire2',from:p.id,slot:i,team:p.team,ox:p.x,oz:p.z,x:i===1?layout.at.x:i===0?target.x:p.x+dx*range,z:i===1?layout.at.z:i===0?target.z:p.z+dz*range});
  this.swireEvent158(p,'cast',{slot:i,spent,to:target?.id,tx:layout?.at.x??target?.x??p.x+dx*range,tz:layout?.at.z??target?.z??p.z+dz*range,dx,dz,duration:p.animUntil-this.t});
  if(i===0){const life=s.life,amount=this.amount149k(p,0,'heal',v.healBase[ix]+(p.ap||0)*v.healAp+target.maxHp*v.healTargetMaxHp);s.cast={slot:0,end:this.t+v.castTime};this.pending13.push({at:this.t+v.castTime-1e-8,run:()=>{if(!p.alive||state(p).life!==life||!target.alive)return;const n=this.heal(target,amount,p,'ability');this.support23?.(p,target,n);this.swireEvent158(p,'heal',{slot:0,to:target.id,x:target.x,z:target.z,n:Math.round(n||0)});}});}
  if(i===1){const group=p.id+':'+ ++s.seq;this.swireTraps158||=[];const groups=[...new Set(this.swireTraps158.filter(t=>t.owner===p.id).map(t=>t.group))];while(groups.length>=v.maxActiveGroups){const first=groups.shift();this.swireTraps158=this.swireTraps158.filter(t=>t.group!==first);}for(const [j,at]of layout.points.entries())this.swireTraps158.push({id:group+':'+j,group,owner:p.id,team:p.team,...at,arm:this.t+v.armTime,end:this.t+v.duration,damage:v.damageBase[ix]+(p.ap||0)*v.damageAp});this.swireEvent158(p,'place',{slot:1,count:layout.points.length,group,x:layout.at.x,z:layout.at.z});}
  if(i===2){s.cast={slot:2,start:this.t+v.windup,end:p.animUntil,count:spent,sent:0,dx,dz,range,damage:v.perCoinBase[ix]+p.ad*v.perCoinAd+(p.ap||0)*v.perCoinAp};p.path=null;p.goal=null;}
  return true;};
 P.swireKnock158=function(p,u,dx,dz){if(!u.alive||u.boss23||u.objective||immune(this,u))return;const v=spec(this).r;this.control23(u,'stun',v.stun);const x=u.x,z=u.z;for(let a=1;a<=8;a++){const nx=x+dx*v.knockback*a/8,nz=z+dz*v.knockback*a/8;if(Math.abs(nx)>this.map.halfX-.5||Math.abs(nz)>this.map.halfZ-.5||!this.nav.walkClear24(nx,nz))break;u.x=nx;u.z=nz;}u.path=null;};
 P.swireUpdate158=function(dt){this.swireTraps158||=[];this.swireShots158||=[];const v=spec(this),now=this.t;for(const p of this.players)if(is(p)){const s=state(p);if(!p.alive){if(s.wasAlive){s.life++;s.cast=null;}s.wasAlive=false;continue;}if(!s.wasAlive){s.wasAlive=true;s.reviveUsed=false;delete p.swireDeath158;}const interval=Math.max(1,v.coins.interval-(p.passiveLv||0)*v.coins.intervalReductionPerPassiveRank);if(s.coins<v.coins.max){s.progress+=dt;while(s.progress>=interval-1e-8&&s.coins<v.coins.max){s.progress=Math.max(0,s.progress-interval);this.swireCoins158(p,1,'auto');}}else s.progress=0;
   const c=s.cast;if(c?.slot===2){while(c.sent<c.count&&now>=c.start+c.sent*v.r.coinInterval-1e-8){const id=p.id+':coin:'+ ++s.seq;this.swireShots158.push({id,owner:p.id,team:p.team,x:p.x,z:p.z,ox:p.x,oz:p.z,dx:c.dx,dz:c.dz,range:c.range,travel:0,speed:v.r.projectileSpeed,damage:c.damage,lastAt:now});c.sent++;this.swireEvent158(p,'shot',{slot:2,shotId:id,x:p.x,z:p.z,dx:c.dx,dz:c.dz,range:c.range,index:c.sent,count:c.count});}p.anim='attack';p.animUntil=c.end;}if(c&&now>=c.end-1e-8){s.cast=null;p.anim='idle';this.swireEvent158(p,'end',{slot:c.slot});}}
  this.swireOverlap158||=new Map();const remove=new Set();for(const t of this.swireTraps158){const p=this.players.find(p=>p.id===t.owner);if(!p?.alive||now>=t.end-1e-8){remove.add(t.id);continue;}if(now<t.arm)continue;const enemies=this.units.filter(u=>legal(u)&&u.team!==p.team&&dist(u,t)<=v.e.blastRadius);if(!enemies.some(u=>dist(u,t)<=v.e.triggerRadius))continue;remove.add(t.id);for(const u of enemies){const key=t.group+'|'+u.id,last=this.swireOverlap158.get(key),overlap=last!==undefined&&now-last<v.e.overlapWindow-1e-8;if(!overlap)this.swireOverlap158.set(key,now);const hp=u.hp,shield=u.shield||0,seq=this.eventSeq||0;this.damage(p,u,t.damage*(overlap?v.e.overlapDamageMultiplier:1),true,false,1);if(hit(this,p,u,hp,shield,seq)&&u.alive&&!immune(this,u))slow(u,v.e.slow,v.e.slowDuration);}this.swireEvent158(p,'explode',{slot:1,trapId:t.id,x:t.x,z:t.z,radius:v.e.blastRadius});}
  this.swireTraps158=this.swireTraps158.filter(t=>!remove.has(t.id));for(const[key,at]of this.swireOverlap158)if(now-at>v.e.duration+1)this.swireOverlap158.delete(key);
  this.swireShots158=this.swireShots158.filter(b=>{if(b.logosCleared195)return false;const p=this.players.find(p=>p.id===b.owner);if(!p?.alive)return false;const step=Math.min(b.range-b.travel,this.projectileStep195(b,Math.max(0,now-b.lastAt)));b.lastAt=now;const targets=this.units.filter(u=>targetable(u)&&u.team!==p.team&&dist(u,b)<=step+v.r.projectileWidth+2&&!this.schwarzUntargetable149m?.(u)).map(u=>{const x=u.x-b.x,z=u.z-b.z;return{u,along:x*b.dx+z*b.dz,across:Math.abs(x*b.dz-z*b.dx)}}).filter(t=>t.along>=-v.r.projectileWidth/2&&t.along<=step+v.r.projectileWidth/2&&t.across<=v.r.projectileWidth/2).sort((a,b)=>a.along-b.along||a.u.id.localeCompare(b.u.id));if(targets.length){const u=targets[0].u,hp=u.hp,shield=u.shield||0,seq=this.eventSeq||0;this.damage(p,u,b.damage,true,false,2);if(hit(this,p,u,hp,shield,seq))this.swireKnock158(p,u,b.dx,b.dz);this.swireEvent158(p,'coinHit',{slot:2,shotId:b.id,to:u.id,x:u.x,z:u.z});return false;}b.x+=b.dx*step;b.z+=b.dz*step;b.travel+=step;return b.travel<b.range-1e-8;});
 };
 P.tick=function(dt=.05){if(!this.c.heroes.swire2||this.result)return O.tick.call(this,dt);for(const p of this.players)if(immune(this,p)){p.stun=0;p.root23=0;delete p.air149y;}const old=this.swireAutoTick158;this.swireAutoTick158=true;let result;const before=this.t;try{result=O.tick.call(this,dt);}finally{this.swireAutoTick158=old;}const elapsed=this.t-before;if(elapsed>0&&!this.result)this.swireUpdate158(elapsed);return result;};
 P.costWave100=function(team,tier,free=false,...a){if(this.swireAutoTick158&&!free&&this.players.some(p=>is(p)&&p.team===team&&p.alive&&!state(p).reviveUsed)&&this.costPublic100()[team]-tier<this.swireFee158())return false;return O.costWave100.call(this,team,tier,free,...a);};
 P.snapshot=function(team){const r=O.snapshot.call(this,team);if(!this.c.heroes.swire2)return r;const cfg=spec(this);for(const row of r.units){const p=SnapshotIndex173.find(this,'units',row.id);if(is(p)){const s=state(p),c=s.cast;row.swire158={coins:s.coins,max:cfg.coins.max,progress:s.progress,interval:Math.max(1,cfg.coins.interval-(p.passiveLv||0)*cfg.coins.intervalReductionPerPassiveRank),reviveUsed:s.reviveUsed,fee:this.swireFee158(),canRevive:!s.reviveUsed&&this.costPublic100()[p.team]>=this.swireFee158(),cast:c?{slot:c.slot,remaining:Math.max(0,c.end-this.t),duration:c.slot===2?cfg.r.windup+(c.count-1)*cfg.r.coinInterval+cfg.r.recovery:cfg.q.castTime,count:c.count,sent:c.sent,dx:c.dx,dz:c.dz}:null,invincible:immune(this,p)};}}
  const visible=o=>o.team===team||this.visible(team,{...o,kind:'minion',alive:true});r.swireTraps158=(this.swireTraps158||[]).filter(visible).map(t=>({id:t.id,group:t.group,owner:t.owner,team:t.team,x:t.x,z:t.z,armed:this.t>=t.arm,remaining:Math.max(0,t.end-this.t)}));r.swireShots158=(this.swireShots158||[]).filter(visible).map(b=>({id:b.id,owner:b.owner,team:b.team,x:b.x,z:b.z,dx:b.dx,dz:b.dz,speed:b.speed,remaining:(b.range-b.travel)/b.speed}));return r;};
 P.ai=function(p,dt){if(!is(p))return O.ai.call(this,p,dt);if(p.alive&&!locked(this,p)){const q=this.swireTarget158(p,null);if(q&&q.hp/q.maxHp<.8)this.skill(p,0,q);const u=this.enemies(p,24).filter(legal).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||dist(p,a)-dist(p,b))[0];if(u){if(u.kind==='hero'&&state(p).coins>=(p.hp/p.maxHp<.35?1:3))this.skill(p,2,u);if(!locked(this,p)&&dist(p,u)<=18)this.skill(p,1,u);}}const old=this.swireAIBlock158;this.swireAIBlock158=p.id;try{return O.ai.call(this,p,dt);}finally{this.swireAIBlock158=old;}};
}
installSwire158(Match);

/* Shared authority for support income, persistent relic rewards and resurrection. */
(function installRelics159F(){
 const P=Match.prototype,O={};for(const k of ['stats','damage','credit','purchase','sell','support23','tick','snapshot','enemies','friends','heal','move','attack','skill','summon','intent','ai','control23'])O[k]=P[k];
 const COIN='relic_singingcoin',TIME='relic_timeend',distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const coin=p=>p.singingCoin159F||(p.singingCoin159F={earned:0,unlocked:false,next:0});
 const time=p=>p.timeEnd159F||(p.timeEnd159F={readyAt:0,until:0});
 const active=p=>!!p?.timeEnd159F?.until;
 const has=(p,id)=>p?.kind==='hero'&&p.items?.includes(id);
 P.stats=function(p){const r=O.stats.call(this,p),s=p.singingCoin159F;if(s?.unlocked){const value=Math.min(60,Math.floor(Math.max(0,p.gold||0)/1000)*10);s.adaptive=value;s.stat=['eyja','logos','surtr','dionysus','haruka','ceobe','swire2','mon3tr'].includes(p.hero)?'ap':'ad';p[s.stat]+=value;p.haste+=10;}return r;};
 P.credit=function(p,...a){const before=p.gold,r=O.credit.call(this,p,...a);if(p.singingCoin159F?.unlocked&&Math.floor(before/1000)!==Math.floor(p.gold/1000))this.stats(p);return r;};
 P.coinReward159F=function(p,n,at){if(!p.alive||active(p)||!has(p,COIN))return 0;const s=coin(p);if(s.unlocked||s.earned>=500)return 0;n=Math.min(Math.round(n),500-s.earned);if(n<=0)return 0;s.earned+=n;this.credit(p,n,at);this.emit({type:'relic159F',kind:'coin',from:p.id,to:p.id,team:p.team,x:at.x,z:at.z,n,earned:s.earned,goal:500});return n;};
 P.support23=function(p,u,n){const r=O.support23.call(this,p,u,n);if(n>0&&p!==u&&has(p,COIN)&&u.kind==='hero'&&u.team===p.team){u.coinSupport159F||={};u.coinSupport159F[p.id]=this.t;}return r;};
 P.purchase=function(p,id){if(active(p)||id===COIN&&coin(p).unlocked)return false;const r=O.purchase.call(this,p,id);if(r&&id===COIN)coin(p);if(r&&id===TIME)time(p);return r;};
 P.sell=function(p,id){if(active(p))return false;const eligible=id===COIN&&coin(p).earned>=500&&!coin(p).unlocked,r=O.sell.call(this,p,id);if(r&&eligible){coin(p).unlocked=true;this.stats(p);this.emit({type:'relic159F',kind:'treasure',from:p.id,to:p.id,team:p.team,x:p.x,z:p.z});}return r;};
 P.damage=function(p,u,...a){if(active(p)||active(u))return 0;const alive=!!u?.alive,damagers={...(u?.damageBy||{})},assistBefore=new Map(this.players.map(q=>[q.id,q.assists||0]));if(alive)u.coinDeath159F=false;const r=O.damage.call(this,p,u,...a);
  if(!alive||u.alive||u.coinDeath159F||u.noBounty149f||!['hero','minion','camp','crab'].includes(u.kind))return r;u.coinDeath159F=true;
  const killer=u.kind==='hero'?this.creditedHero170(p,u):(p.kind==='hero'?p:this.players.find(q=>q.id===p.owner)),team=killer?.team||p.team;
  if(u.kind==='hero'){
   for(const q of this.players){if(q.team!==team||q.team===u.team||!q.alive||!has(q,COIN))continue;
    const supported=this.players.some(a=>a.team===team&&(a===killer||this.t-(damagers[a.id]??-999)<10)&&this.t-(a.coinSupport159F?.[q.id]??-999)<10);
    if(q===killer)this.coinReward159F(q,20,u);else if((q.assists||0)>(assistBefore.get(q.id)||0)||this.t-(damagers[q.id]??-999)<10||supported)this.coinReward159F(q,10,u);
   }
  }else if(killer&&killer.team!==u.team){
   const owners=this.players.filter(q=>q!==killer&&q.team===team&&q.alive&&!active(q)&&has(q,COIN)&&!coin(q).unlocked&&coin(q).earned<500&&distance(q,u)<=18&&this.t+1e-8>=coin(q).next).sort((a,b)=>distance(a,u)-distance(b,u)||String(a.id).localeCompare(String(b.id)));
   if(owners[0]){coin(owners[0]).next=this.t+2;this.coinReward159F(owners[0],10,u);}
  }return r;
 };
 P.tryTimeEnd159F=function(p){
  if(p.kind!=='hero'||!has(p,TIME)||p.hp>0||active(p)||this.result)return false;const s=time(p);if(this.t+1e-8<s.readyAt)return false;
  s.readyAt=this.t+180;s.until=this.t+2.5;s.x=p.x;s.z=p.z;s.restoreHp=.4;s.restoreMp=.3;
  for(let i=0;i<3;i++)if(p.buffs?.[p.hero+i]&&p.skillCd[i]<=0){const sk=this.c.heroes[p.hero].skills[i];p.skillCd[i]=(sk.cd||20)*(1-.05*(Math.max(1,p.skillLv[i])-1))*100/(100+Math.max(0,p.haste||0));}
  p.hp=1;p.shield=0;p.buffs={};p.stun=Math.max(p.stun||0,2.5);p.root23=0;p.slow=0;p.charm23=null;p.recall=null;p.dest=p.target=p.path=p.goal=null;p.input={x:0,z:0};p.attackUntil=p.attackMoveUntil153=p.forcedMoveUntil153=0;p.anim='idle';p.animUntil=0;
  if(p.legacy154){p.legacy154.emberEnd=0;p.legacy154.emberStart=0;}
  this.state23(p).attackSeq=(this.state23(p).attackSeq||0)+1;
  this.emit({type:'relic159F',kind:'reviveStart',from:p.id,to:p.id,hero:p.hero,team:p.team,x:p.x,z:p.z,duration:2.5,cooldown:180});return true;
 };
 P.enemies=function(...a){return O.enemies.apply(this,a).filter(u=>!active(u));};
 P.friends=function(...a){return O.friends.apply(this,a).filter(u=>!active(u));};
 P.heal=function(p,n,source=p,...a){if(active(p)||active(source))return 0;return O.heal.call(this,p,n,source,...a);};
 for(const k of ['move','attack','skill','summon','ai','control23'])P[k]=function(p,...a){if(active(p))return false;if(k==='attack'&&active(a[0]))return false;return O[k].call(this,p,...a);};
 P.intent=function(id,c){const p=this.players.find(p=>p.id===id);if(active(p))return false;return O.intent.call(this,id,c);};
 P.tick=function(dt){const r=O.tick.call(this,dt);for(const p of this.players){const s=p.timeEnd159F;if(!s?.until)continue;p.x=s.x;p.z=s.z;p.input={x:0,z:0};p.dest=p.path=p.goal=p.target=null;p.attackUntil=0;p.hp=1;
   if(this.t+1e-8>=s.until){s.until=0;p.stun=p.slow=p.root23=0;p.anim='idle';p.hp=Math.max(1,Math.round(p.maxHp*s.restoreHp));p.mp=Math.max(p.mp,Math.round(p.maxMp*s.restoreMp));this.emit({type:'relic159F',kind:'reviveEnd',from:p.id,to:p.id,hero:p.hero,team:p.team,x:p.x,z:p.z,n:p.hp});}
   else p.stun=Math.max(p.stun||0,s.until-this.t);
  }return r;};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);for(const row of [...out.units,...out.roster]){const p=SnapshotIndex173.find(this,'players',row.id);if(!p)continue;if(p.team===team||!team)row.ap=p.ap||0;if(p.singingCoin159F&&(p.team===team||!team)){const s=coin(p);row.singingCoin159F={earned:s.earned,goal:500,unlocked:s.unlocked,adaptive:s.adaptive||0,stat:s.stat||null};}if(p.timeEnd159F){const s=time(p);row.timeEnd159F={remaining:Math.max(0,s.until-this.t),cooldown:Math.max(0,s.readyAt-this.t)};if(s.until){row.alive=false;row.anim='die';row.hp=0;row.respawn=Math.max(0,s.until-this.t);row.reviving159F=true;}}}return out;};
})();

/* Defensive collectible components, shared purchase rules. */
SYSTEMS.quote=function quote159g(items,owned,id){
 const byId=new Map(items.map(i=>[i.id,i])),item=byId.get(id);if(!item)return null;
 const rest=owned.slice(),used=[];
 function take(part,ancestors){const ix=rest.indexOf(part);if(ix>=0){rest.splice(ix,1);used.push(part);return;}if(ancestors.has(part))return;const next=new Set(ancestors);next.add(part);for(const child of byId.get(part)?.recipe||[])take(child,next);}
 for(const part of item.recipe||[])take(part,new Set([id]));
 const cost=Math.max(0,item.cost-used.reduce((n,id)=>n+(byId.get(id)?.cost||0),0)),conflict=(item.unique&&rest.includes(item.id))||(item.group&&rest.some(id=>byId.get(id)?.group===item.group));
 return{item,cost,used,rest,full:rest.length>=6,conflict:!!conflict};
};

/* AI_COST_TOGGLE159G */
(function installAiCostPolicy159G(){
 const P=Match.prototype,O={intent:P.intent,costWave100:P.costWave100,costPublic100:P.costPublic100,swireLethal158:P.swireLethal158};
 const teamValid=team=>team==='A'||team==='E';
 P.costAiAllowed159G=function(team){return teamValid(team)&&this.costAiEnabled159G?.[team]!==false;};
 P.setCostAi159G=function(id,enabled){
  const player=this.players.find(p=>p.id===id);
  if(this.result||typeof enabled!=='boolean'||!player||player.bot||!teamValid(player.team))return false;
  const previous=this.costAiAllowed159G(player.team);
  this.costAiEnabled159G||={A:true,E:true};this.costAiEnabled159G[player.team]=enabled;
  if(previous!==enabled)this.emit({type:'costAiPolicy159G',from:player.id,team:player.team,enabled});
  return true;
 };
 P.intent=function(id,command){
  if(command?.type==='costAi159G')return this.setCostAi159G(id,command.enabled);
  return O.intent.call(this,id,command);
 };
 P.costWave100=function(team,tier,free=false,buyer=null){
  const ai=buyer==='AI'||this.players.some(p=>p.id===buyer&&p.team===team&&p.bot);
  if(!free&&ai&&!this.costAiAllowed159G(team))return false;
  return O.costWave100.call(this,team,tier,free,buyer);
 };
 P.swireLethal158=function(player){
  if(player?.bot&&!this.costAiAllowed159G(player.team))return false;
  return O.swireLethal158.call(this,player);
 };
 P.costPublic100=function(){
  const snapshot=O.costPublic100.call(this);
  snapshot.aiEnabled159G={A:this.costAiAllowed159G('A'),E:this.costAiAllowed159G('E')};
  return snapshot;
 };
})();

const FOUNTAIN_SPEED_RULE159G={"version":1,"baseMultiplier":0.9405,"bonus":0.25,"linger":3,"combatLock":5,"name":"泉水疾行"};

/* FOUNTAIN_SPEED159G: shared authority for human and AI walking. */
(function installFountainSpeed159g(){
 const P=Match.prototype;if(P.fountainSpeedTick159g)return;
 const R=FOUNTAIN_SPEED_RULE159G,O={};for(const k of ['stats','tick','attack','skill','summon','damage','snapshot'])O[k]=P[k];
 const state=p=>p.fountainSpeed159g||(p.fountainSpeed159g={until:0,blockedUntil:0});
 const living=(m,p)=>p?.kind==='hero'&&p.alive&&!(p.timeEnd159F?.until>m.t);
 const boosted=(m,p)=>living(m,p)&&(p.fountainSpeed159g?.until||0)>m.t+1e-8;
 P.fountainSpeedCancel159g=function(p){if(p?.kind!=='hero')return;const s=state(p);s.until=0;s.blockedUntil=Math.max(s.blockedUntil,this.t+R.combatLock);if(p.buffs)delete p.buffs.fountainSpeed159g;this.stats(p);};
 P.fountainSpeedTick159g=function(p){
  if(p?.kind!=='hero')return;const s=state(p),before=!!p.buffs?.fountainSpeed159g;
  if(!living(this,p))s.until=0;
  else if(this.t+1e-8>=s.blockedUntil&&FOUNTAIN18.contains(this.map,p.team,p))s.until=this.t+R.linger;
  const on=boosted(this,p);p.buffs=p.buffs||{};
  if(on)p.buffs.fountainSpeed159g={t:Math.max(0,s.until-this.t),duration:R.linger,name:R.name,bonus:R.bonus};
  else delete p.buffs.fountainSpeed159g;
  if(on!==before)this.stats(p);
 };
 P.stats=function(p){const r=O.stats.call(this,p);if(boosted(this,p))p.speed*=1+R.bonus;return r;};
 P.tick=function(...a){if(!this.result)for(const p of this.players)this.fountainSpeedTick159g(p);const r=O.tick.apply(this,a);for(const p of this.players)this.fountainSpeedTick159g(p);return r;};
 const action=(m,p,seq,kind)=>m.events.some(e=>e.id>seq&&e.from===p.id&&(e.type===kind||kind==='skill'&&['inesCast149','swireCast158','ceobeVolley149w','schwarzShot149m','duo149y','summon'].includes(e.type)));
 for(const k of ['attack','skill','summon'])P[k]=function(p,...a){const seq=this.eventSeq||0,r=O[k].call(this,p,...a);if(p?.kind==='hero'&&(r===true||action(this,p,seq,k==='attack'?'attack':'skill')))this.fountainSpeedCancel159g(p);return r;};
 P.damage=function(p,u,...a){
  const hp=u?.hp,shield=u?.shield||0,seq=this.eventSeq||0,r=O.damage.call(this,p,u,...a);
  const attacker=p?.kind==='hero'?p:this.players.find(q=>q.id===p?.owner);
  if(u?.kind==='hero'&&attacker&&attacker.team!==u.team&&(u.hp<hp||(u.shield||0)<shield||this.events.some(e=>e.id>seq&&e.type==='hit'&&e.to===u.id&&e.n>0)))this.fountainSpeedCancel159g(u);
  return r;
 };
 P.snapshot=function(...a){const out=O.snapshot.apply(this,a);for(const row of [...out.units,...out.roster]){const p=SnapshotIndex173.find(this,'players',row.id);if(!p)continue;const s=p.fountainSpeed159g;row.fountainSpeed159g={name:R.name,bonus:boosted(this,p)?R.bonus:0,remaining:boosted(this,p)?Math.max(0,s.until-this.t):0,blocked:Math.max(0,(s?.blockedUntil||0)-this.t)};}return out;};
})();

/* SARIA_SWIRE1511: authoritative sequential charges and once-per-second healing CDR. */
(function installSariaSwire1511(){
 const P=Match.prototype,O={snapshot:P.snapshot};
 P.sariaRecharge1511=function(p){return this.c.heroes.saria.skills[0].cd*(1-.05*(Math.max(1,p.skillLv[0])-1))*100/(100+Math.max(0,p.haste||0));};
 P.sariaCharges1511=function(p){const s=p.saria1511||(p.saria1511={charges:2,nextHeal:-Infinity});if(p.skillLv[0]>0&&s.charges<2&&p.skillCd[0]<=1e-8){s.charges++;p.skillCd[0]=s.charges<2?this.sariaRecharge1511(p):0;}return s;};
 P.sariaReduce1511=function(p){const s=p.saria1511||(p.saria1511={charges:2,nextHeal:-Infinity});if(this.t+1e-8<s.nextHeal)return false;s.nextHeal=this.t+1;for(let i=0;i<3;i++)p.skillCd[i]=Math.max(0,p.skillCd[i]-.4);return true;};
 P.snapshot=function(team){const s=O.snapshot.call(this,team);for(const row of s.units){const p=SnapshotIndex173.find(this,'units',row.id);if(p?.hero==='saria'){const q=p.saria1511||{charges:2};row.saria1511={charges:p.skillLv[0]>0?q.charges:0,max:2,recharge:p.skillLv[0]>0&&q.charges<2?Math.max(0,p.skillCd[0]):0,total:this.sariaRecharge1511(p),rRemaining:Math.max(0,p.buffs.saria2?.t||0)};}}return s;};
})();

// WANG_DION1511: persistent board aura and bounded authoritative theater lifetime.
(()=>{
 const P=Match.prototype,O={vision:P.visionSources,tick:P.tick,skill:P.skill,damage:P.damage,snapshot:P.snapshot,construct:P.construct23};
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 P.construct23=function(p,point,chess){const u=O.construct.call(this,p,point,chess);if(chess){u.expires23=this.t+30;u.radius23=4;u.nextAura1511=this.t+.7;u.nextDamage1511=this.t+1.7;}return u;};
 P.visionSources=function(team){const out=O.vision.call(this,team);for(const u of this.units)if(u.alive&&u.chess23&&!u.wangPiece167&&u.team===team&&u.expires23>this.t){const p=this.players.find(p=>p.id===u.owner);if(p?.alive)out.push({x:u.x,z:u.z,r:6,kind:'construct',detectR:0,owner:u.owner});}return out;};
 P.wangAura1511=function(p,u){
  if(this.t+1e-8<(u.nextAura1511??u.armed23))return;
  u.nextAura1511=this.t+.2;
  const due=this.t+1e-8>=(u.nextDamage1511??u.armed23+1);if(due)u.nextDamage1511=this.t+1;
  for(const v of this.enemies(p,4,u,true)){
   if(['tower','base'].includes(v.kind))continue;
   v.slow=Math.max(v.slow||0,.35);v.slowPct23=Math.max(v.slowPct23||0,.2);
   if(due)this.damage(p,v,this.artsPower160(p)*.2,true,false,u.sourceSlot149k??0);
  }
 };
 P.clearDion1511=function(p){p.dioLife1511=(p.dioLife1511||0)+1;p.dioRecast51=0;p.dioRound1511=0;this.fields23=(this.fields23||[]).filter(f=>f.owner!==p.id);};
 P.skill=function(p,i,point,...a){
  const before=new Set(this.fields23||[]),r=O.skill.call(this,p,i,point,...a);
  if(r&&p.hero==='dionysus'&&i>0){const fresh=(this.fields23||[]).filter(f=>!before.has(f));if(i===1)this.fields23=this.fields23.filter(f=>f.owner!==p.id||f.i!==1||fresh.includes(f));for(const f of fresh){f.life1511=p.dioLife1511||0;f.id='dionField1511:'+p.id+':'+ ++this.seq;}}
  return r;
 };
 P.damage=function(p,u,...a){const was=u?.alive,r=O.damage.call(this,p,u,...a);if(was&&!u?.alive&&u?.hero==='dionysus'){this.clearDion1511(u);u.dioDeadSeen1511=true;}return r;};
 P.tick=function(dt=.05){
  for(const p of this.players)if(p.hero==='dionysus'){if(!p.alive&&!p.dioDeadSeen1511){this.clearDion1511(p);p.dioDeadSeen1511=true;}if(p.alive)p.dioDeadSeen1511=false;}
  this.fields23=(this.fields23||[]).filter(f=>{const p=this.players.find(p=>p.id===f.owner);return p?.alive&&f.end>this.t&&f.life1511===(p.dioLife1511||0);});
  return O.tick.call(this,dt);
 };
 P.snapshot=function(...a){const out=O.snapshot.apply(this,a);out.fields23=(out.fields23||[]).filter(f=>f.end>this.t);for(const row of [...out.units,...out.roster]){const p=SnapshotIndex173.find(this,'players',row.id);if(p?.hero==='dionysus'){row.dioLife1511=p.dioLife1511||0;row.dioQ1511={next:p.dioRecast51||0,round:p.dioRound1511||0};}if(row.kind==='construct'){const u=SnapshotIndex173.find(this,'units',row.id);if(u?.chess23){row.radius23=4;row.rChess1511=!!u.rChess1511;}}}return out;};
})();

/* Touch attack is an explicit transition from walking to attacking. */
(function installTouchStop1511(){
 const P=Match.prototype,old=P.intent;
 P.intent=function(id,c,...args){
  if(c?.type==='attack'&&c.touchStop1511===true){
   const p=this.players.find(u=>u.id===id&&!u.bot);
   if(p?.alive){p.input={x:0,z:0};p.inputTime=this.t;p.dest=null;p.path=null;p.destStall=0;p.walkAttackTick153=-1;}
  }
  return old.call(this,id,c,...args);
 };
})();

/* SHIELD_FANG1511 */
(function installShieldFang1511(){
 const P=Match.prototype,O={shield:P.shield23,tick:P.tick,damage:P.damage,snapshot:P.snapshot};
 const active=(m,u)=>u?.alive&&u.shieldFang1511?.until>m.t+1e-8?u.shieldFang1511:null;
 P.shieldAmountFang1511=function(u,n){const mark=active(this,u);return Math.max(0,n)*(1-(mark?.rate||0));};
 P.applyShieldFang1511=function(source,u){
  const p=source?.kind==='hero'?source:this.players.find(v=>v.id===source?.owner);
  if(!p||!u?.alive||u.kind!=='hero'||u.team===p.team||!p.items?.includes('shieldfang1511'))return;
  const current=active(this,u),prior=current?.rate||0,rate=this.baseRange149k(p)<=9?.5:.35,strongest=Math.max(rate,prior);
  const before=Math.max(0,u.shield||0);
  if(strongest>prior&&before>0)u.shield=before*(1-strongest)/(1-prior);
  u.shieldFang1511={until:this.t+3,rate:strongest,source:p.id};u.buffs=u.buffs||{};
  u.buffs.shieldFang1511={t:3,duration:3,name:'蚀盾',rate:strongest};
  if(strongest>prior)this.emit({type:'shieldFang1511',from:p.id,to:u.id,hero:p.hero,x:u.x,z:u.z,rate:strongest,removed:Math.round(before-(u.shield||0))});
 };
 P.shield23=function(p,u,n,...rest){return O.shield.call(this,p,u,this.shieldAmountFang1511(u,n),...rest);};
 P.damage=function(p,u,...rest){const r=O.damage.call(this,p,u,...rest);if(u&&!u.alive){delete u.shieldFang1511;if(u.buffs)delete u.buffs.shieldFang1511;}return r;};
 P.tick=function(...a){const r=O.tick.apply(this,a);for(const p of this.players){if(p.shieldFang1511&&!active(this,p)){delete p.shieldFang1511;if(p.buffs)delete p.buffs.shieldFang1511;}}return r;};
 P.snapshot=function(...a){const out=O.snapshot.apply(this,a);for(const row of [...out.units,...out.roster]){const p=SnapshotIndex173.find(this,'players',row.id),mark=active(this,p);if(mark)row.shieldFang1511={rate:mark.rate,remaining:Math.max(0,mark.until-this.t)};}return out;};
})();

/* BEACON_DRONE1512: shared authority for the auxiliary beacon and medical probe. */
(function installBeaconDrone1512(){
 const P=Match.prototype,O={};for(const k of ['learn','intent','tick','snapshot','enemies','damage','ai'])O[k]=P[k];
 const clean=p=>{p.dest=p.target=p.path=p.goal=p.pathGoal=null;p.destStall=0;p.input={x:0,z:0};p.attackUntil=p.attackMoveUntil153=p.forcedMoveUntil153=0;p.anim='idle';p.animUntil=0;p.cd=0;};
 P.beaconState1512=function(p){return p.beacon1512||(p.beacon1512={earned:0,charges:0,cooldownUntil:0,pending:null});};
 P.learn=function(p,i,...a){const r=O.learn.call(this,p,i,...a);if(r&&i===2&&p.hero==='exusiai'){const s=this.beaconState1512(p),rank=Math.min(3,p.skillLv[2]||0);if(rank>s.earned){s.charges+=rank-s.earned;s.earned=rank;this.emit({type:'beaconEarn1512',from:p.id,team:p.team,n:s.charges,x:p.x,z:p.z});}}return r;};
 P.refreshSkills1512=function(p){
  p.skillCd=[0,0,0];
  if(p.hero==='zuole')p.zlQCharges=2;
  if(p.hero==='saria'){const s=p.saria1511||(p.saria1511={charges:2,nextHeal:-Infinity});s.charges=2;}
  if(p.hero==='ines'){const s=p.ines149||(p.ines149={last:{},steals:[],wasAlive:true,feeAt:-99});s.charges=3;s.recharge=0;s.rCharges=2;s.rRecharge=0;}
  if(p.hero==='bagpipe'||p.hero==='haruka'){const s=p.duo149y||(p.duo149y={ammo:3,ammoProgress:0,charges:3,chargeProgress:0,nextE:0,life:0,seq:0,passiveAt:0,wasAlive:true,cast:null});s.charges=3;s.chargeProgress=0;s.nextE=0;if(s.cast)this.duoEvent149y?.(p,'cancel',{slot:s.cast.slot});s.cast=null;s.seq++;}
  if(p.hero==='dionysus'){p.dioRecast51=0;p.dioRound1511=0;p.dioLife1511=(p.dioLife1511||0)+1;for(const f of this.fields23||[])if(f.owner===p.id)f.life1511=p.dioLife1511;}
  if(p.chen152?.cast){this.chenEvent152?.(p,'cancel',{slot:p.chen152.cast.slot});p.chen152.cast=null;p.chen152.seq=(p.chen152.seq||0)+1;}
  if(p.swire158?.cast){this.swireEvent158?.(p,'cancel',{slot:p.swire158.cast.slot});p.swire158.cast=null;p.swire158.seq=(p.swire158.seq||0)+1;}
  if(p.silence1512?.cast)p.silence1512.cast=null;
  this.cancelAmiya1512?.(p,'beacon');
  this.cancelMudrock1512?.(p,'beacon');
  const v=this.state23?.(p);if(v){v.seq=(v.seq||0)+1;v.attackSeq=(v.attackSeq||0)+1;}
  this.cancelRecall(p,'信标传送');clean(p);p.inputTime=this.t;
 };
 P.deployBeacon1512=function(p,targetId){
  if(!p?.alive||p.hero!=='exusiai'||p.stun>0||p.connected===false&&!p.bot||this.result)return false;
  const s=this.beaconState1512(p),u=this.players.find(u=>u.id===targetId);
  if(s.charges<=0||s.cooldownUntil>this.t+1e-8||s.pending||!u||u===p||!u.alive||u.team!==p.team||u.connected===false&&!u.bot||u.beaconIncoming1512)return false;
  const pt=this.nav.resolve(p.x,p.z),id='beacon1512-'+ ++this.seq,token=id+'-'+this.t;
  s.charges--;s.cooldownUntil=this.t+90;s.pending={id,target:u.id,x:pt.x,z:pt.z,start:this.t,end:this.t+3,token};u.beaconIncoming1512={owner:p.id,token,end:this.t+3};
  this.add({id,kind:'support1512',support1512:'beacon',name:'新约信标',owner:p.id,team:p.team,x:pt.x,z:pt.z,maxHp:1,range:0,noBar23:true,noBounty149f:true,expires1512:this.t+3.4});
  this.cancelRecall(p,'部署信标');this.emit({type:'beaconStart1512',from:p.id,to:u.id,team:p.team,x:pt.x,z:pt.z,ox:u.x,oz:u.z,duration:3});return true;
 };
 P.deployDrone1512=function(p){
  if(p?.hero!=='silence2')return false;
  if(!p?.alive||p.stun>0||p.air149y?.until>this.t||p.healCd>1e-8||p.duo149y?.cast||p.chen152?.cast||p.swire158?.cast||this.result)return false;
  if(this.units.some(u=>u.alive&&u.support1512==='drone'&&u.owner===p.id))return false;
  const id='drone1512-'+ ++this.seq;p.healCd=42;this.cancelRecall(p,'医疗探机');
  this.add({id,kind:'support1512',support1512:'drone',name:'医疗探机',owner:p.id,team:p.team,x:p.x,z:p.z,maxHp:1,range:12,radius1512:12,noBar23:true,noBounty149f:true,started1512:this.t,healedUntil1512:this.t,expires1512:this.t+4});
  this.emit({type:'droneStart1512',from:p.id,to:id,team:p.team,x:p.x,z:p.z,duration:4,radius:12,droneX:p.x,droneZ:p.z});return true;
 };
 P.intent=function(id,c,...a){
  if(c?.type==='beacon1512'){const p=this.players.find(p=>p.id===id&&!p.bot);return this.deployBeacon1512(p,c.target);}
  return O.intent.call(this,id,c,...a);
 };
 P.enemies=function(...a){return O.enemies.apply(this,a).filter(u=>u.kind!=='support1512');};
 P.damage=function(p,u,...a){if(u?.kind==='support1512')return;return O.damage.call(this,p,u,...a);};
 P.tick=function(dt=.05){
  const before=this.t,r=O.tick.call(this,dt);if(this.t<=before||this.result)return r;
  for(const p of this.players){const s=p.beacon1512,b=s?.pending;if(!b)continue;const u=this.players.find(u=>u.id===b.target),valid=p.alive&&u?.alive&&u.team===p.team&&(p.bot||p.connected!==false)&&(u.bot||u.connected!==false)&&u.beaconIncoming1512?.token===b.token;
   if(!valid||this.t+1e-8>=b.end){
    if(valid){const q=this.nav.resolve(b.x,b.z);this.refreshSkills1512(u);u.x=q.x;u.z=q.z;u.hp=u.maxHp;u.mp=u.maxMp;this.emit({type:'beaconComplete1512',from:p.id,to:u.id,team:p.team,x:u.x,z:u.z});}
    else this.emit({type:'beaconCancel1512',from:p.id,to:b.target,team:p.team,x:b.x,z:b.z,reason:'施放者或目标已阵亡 / 离线'});
    if(u?.beaconIncoming1512?.token===b.token)delete u.beaconIncoming1512;s.pending=null;const entity=this.units.find(v=>v.id===b.id);if(entity)entity.alive=false;
   }
  }
  for(const u of this.units.filter(u=>u.alive&&u.support1512==='drone')){
   const owner=this.players.find(p=>p.id===u.owner),to=Math.min(this.t,u.expires1512),elapsed=Math.max(0,to-u.healedUntil1512);u.healedUntil1512=to;
   const show=this.t>=(u.nextFx1512||0);if(show)u.nextFx1512=this.t+.5;
   if(elapsed>0&&owner)for(const p of this.players)if(p.alive&&p.team===u.team&&dist(p,u)<=(u.radius1512||12)+1e-8){const healed=this.heal(p,p.maxHp*.05*elapsed,owner,'ability');if(show&&healed>0)this.emit({type:'droneHeal1512',from:owner.id,to:p.id,team:p.team,x:p.x,z:p.z,droneX:u.x,droneZ:u.z,radius:u.radius1512||12});}
   if(this.t+1e-8>=u.expires1512){u.alive=false;this.emit({type:'droneEnd1512',from:u.owner,team:u.team,x:u.x,z:u.z,droneX:u.x,droneZ:u.z,radius:u.radius1512||12});}
  }
  this.units=this.units.filter(u=>u.kind!=='support1512'||u.alive&&this.t<u.expires1512+1e-8);return r;
 };
 P.snapshot=function(...a){const s=O.snapshot.apply(this,a);for(const row of [...s.units,...s.roster]){const p=SnapshotIndex173.find(this,'players',row.id);if(p?.hero==='exusiai'){const b=this.beaconState1512(p);row.beacon1512={earned:b.earned,charges:b.charges,max:3,cooldown:Math.max(0,b.cooldownUntil-this.t),pending:b.pending?{target:b.pending.target,remaining:Math.max(0,b.pending.end-this.t),duration:3,x:b.pending.x,z:b.pending.z}:null};}if(p?.beaconIncoming1512)row.beaconIncoming1512={owner:p.beaconIncoming1512.owner,remaining:Math.max(0,p.beaconIncoming1512.end-this.t)};if(row.kind==='support1512'){const u=SnapshotIndex173.find(this,'units',row.id);for(const k of ['support1512','owner','radius1512','expires1512','noBar23'])row[k]=u[k];}}return s;};
 P.ai=function(p,dt){
  if(p.alive&&p.healCd<=0&&this.enemies(p,24).some(u=>u.kind==='hero')){if(p.hero==='silence2'){if(this.friends(p,12).some(q=>q.hp<q.maxHp*.55))this.deployDrone1512(p);}else if(p.hp<p.maxHp*.55)this.restore1515(p);}
  if(p.alive&&p.hero==='exusiai'&&this.enemies(p,24).some(u=>u.kind==='hero')&&p.hp>p.maxHp*.35){const q=this.players.filter(q=>q!==p&&q.alive&&q.team===p.team&&dist(p,q)>30&&(q.bot||q.connected!==false)&&!q.beaconIncoming1512).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(q&&q.hp<q.maxHp*.55)this.deployBeacon1512(p,q.id);}
  return O.ai.call(this,p,dt);
 };
})();

function installCqbw1514(Match){
 const P=Match.prototype,O={};for(const k of ['stats','skill','attack','damage','tick','snapshot','ai','refreshSkills1512'])O[k]=P[k];
 const is=p=>p?.hero==='cqbw',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1)),cfg=m=>m.c.heroes.cqbw.mechanics1514;
 const state=p=>p.cqbw1514||(p.cqbw1514={qCharges:2,nextQ:0,moveStacks:0,moveEnd:0,seq:0,wasAlive:!!p.alive});
 const building=u=>u?.kind==='tower'||u?.kind==='base',legal=u=>u?.alive&&!building(u)&&!u.chess23&&!u.timeEnd159F?.until&&u.kind!=='support1512';
 const targetable=(m,p,u)=>legal(u)&&u.team!==p.team&&!m.schwarzUntargetable149m?.(u);
 const hit=(m,p,u,hp,shield,seq)=>u.hp<hp||(u.shield||0)<shield||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
 P.cqbwEvent1514=function(p,action,extra={}){this.emit({type:'cqbw1514',hero:'cqbw',from:p.id,team:p.team,x:p.x,z:p.z,action,...extra});};
 P.cqbwCooldown1514=function(p,i){const v=cfg(this)[['q','e','r'][i]],n=(i===0?v.recharge:v.cd)[rank(p,i)];return n*100/(100+Math.max(0,p.haste||0));};
 P.stats=function(p){const out=O.stats.call(this,p);if(is(p)){const s=state(p),v=cfg(this).passive;p.speed=Math.min(this.balance.moveCap||v.moveCap,p.speed*(s.moveEnd>this.t?1+v.movePerStack*s.moveStacks:1));p.range=this.baseRange149k(p);p.atkCd=1/Math.max(.25,p.as);}return out;};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){const c=this.cqbwDirect1514;if(is(p)&&c&&!c.used&&c.from===p.id&&c.to===u?.id&&(slot===null||slot>=0&&slot<=2)){c.used=true;if(c.stunned&&!building(u))n*=1+cfg(this).passive.stunnedDamageBonus;}return O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);};
 P.cqbwHit1514=function(p,u,n,slot,stunned){if(!u?.alive||u.team===p.team)return false;const hp=u.hp,shield=u.shield||0,seq=this.eventSeq||0,old=this.cqbwDirect1514;this.cqbwDirect1514={from:p.id,to:u.id,stunned:stunned??u.stun>0,used:false,posthumous:!p.alive};try{this.damage(p,u,n,false,false,slot);}finally{this.cqbwDirect1514=old;}return hit(this,p,u,hp,shield,seq);};
 P.attack=function(p,u,...args){if(!is(p))return O.attack.call(this,p,u,...args);if(!p.alive||p.timeEnd159F?.until||!u?.alive||u.team===p.team||p.cd>0||p.stun>0||p.air149y?.until>this.t||this.schwarzUntargetable149m?.(u)||!this.visible(p.team,u)||D(p,u)>p.range+1||this.attackMovementBlocked153?.(p))return false;
  const n=p.ad,flight=Math.max(.08,D(p,u)/cfg(this).basic.speed);p.cd=p.atkCd;this.startAttackMovement153?.(p,p.cd);this.fountainSpeedCancel159g?.(p);this.state23(p).attackSeq++;if(Math.abs(u.z-p.z)>.01)p.face=u.z>=p.z?1:-1;
  this.emit({type:'attack',hero:'cqbw',from:p.id,to:u.id,team:p.team,x:u.x,z:u.z,ox:p.x,oz:p.z,slot:null,flight40:flight,attackDuration153:p.attackDuration153,attackMoveUntil153:p.attackMoveUntil153});
  this.pending13.push({at:this.t+flight,flying195:this.projectileMeta195(p,u,flight),run:()=>{if(!u.alive)return;const old=p.oldBasic154;p.oldBasic154={primary:u,rewarded:false};try{this.cqbwHit1514(p,u,n,null);}finally{p.oldBasic154=old;}}});return true;
 };
 P.cqbwRecoil1514=function(p,dx,dz){const old={x:p.x,z:p.z},v=cfg(this).q;for(let d=.1;d<v.recoil+.1;d+=.1){const n=Math.min(d,v.recoil),x=old.x-dx*n,z=old.z-dz*n;if(!this.nav.walkClear24(x,z))break;p.x=x;p.z=z;}this.cqbwEvent1514(p,'recoil',{slot:0,ox:old.x,oz:old.z});};
 P.skill=function(p,i,point){if(!is(p))return O.skill.call(this,p,i,point);if(this.cqbwAIBlock1514===p.id||!p.alive||p.timeEnd159F?.until||p.stun>0||p.air149y?.until>this.t||!Number.isInteger(i)||i<0||i>2||!p.skillLv?.[i])return false;
  const s=state(p),v=cfg(this)[['q','e','r'][i]],ix=rank(p,i);if(p.mp<v.mana)return false;if(i===0?(s.qCharges<=0||this.t<s.nextQ-1e-8):p.skillCd[i]>1e-8)return false;
  if(!validPoint(point))return false;const ox=p.x,oz=p.z,d=D(p,point),dx=d>.001?(point.x-p.x)/d:(p.face>=0?1:-1),dz=d>.001?(point.z-p.z)/d:0,range=this.range149k(p,v.range),length=i===2?range:Math.min(range,d),pt={x:ox+dx*length,z:oz+dz*length};if(i===1&&!this.nav.walkClear24(pt.x,pt.z))return false;
  p.mp-=v.mana;if(i===0){s.qCharges--;s.nextQ=this.t+v.castInterval;if(p.skillCd[0]<=1e-8)p.skillCd[0]=this.cqbwCooldown1514(p,0);}else p.skillCd[i]=this.cqbwCooldown1514(p,i);
  p.target=p.dest=p.path=p.goal=null;p.attackUntil=p.attackMoveUntil153=0;p.input={x:0,z:0};p.anim='attack';p.animUntil=this.t+.45;this.state23(p).attackSeq++;this.cancelRecall(p,'技能中断');this.fountainSpeedCancel159g?.(p);
  const pv=cfg(this).passive;s.moveStacks=Math.min(pv.maxStacks,s.moveStacks+1);s.moveEnd=this.t+pv.duration;this.stats(p);this.cqbwEvent1514(p,'passive',{stacks:s.moveStacks,duration:pv.duration});
  this.emit({type:'skill',hero:'cqbw',from:p.id,team:p.team,slot:i,x:pt.x,z:pt.z,ox,oz});this.cqbwEvent1514(p,'cast',{slot:i,x:pt.x,z:pt.z,ox,oz,tx:pt.x,tz:pt.z,dx,dz,range:length});
  this.cqbwObjects1514||=[];const group=p.id+':w:'+ ++s.seq,damage=v.base[ix]+p.ad*v.ad;
  if(i===1){const id=group+':0',o={id,group,owner:p.id,team:p.team,slot:i,x:ox,z:oz,ox,oz,tx:pt.x,tz:pt.z,dx,dz,speed:length/v.landingDelay,radius:this.range149k(p,v.radius),phase:'flight',start:this.t,land:this.t+v.landingDelay,end:this.t+v.landingDelay+v.duration,damage,lastAt:this.t};this.cqbwObjects1514.push(o);this.cqbwEvent1514(p,'launch',{slot:i,objectId:id,x:ox,z:oz,ox,oz,tx:pt.x,tz:pt.z,dx,dz,speed:o.speed,duration:v.landingDelay,range:length});}
  else for(const [index,deg]of(i===2?v.angles:[0]).entries()){const a=deg*Math.PI/180,bx=dx*Math.cos(a)-dz*Math.sin(a),bz=dx*Math.sin(a)+dz*Math.cos(a),id=group+':'+index,o={id,group,owner:p.id,team:p.team,slot:i,index,x:ox,z:oz,ox,oz,dx:bx,dz:bz,tx:ox+bx*length,tz:oz+bz*length,speed:v.speed,radius:this.range149k(p,v.radius),range:length,travel:0,phase:'flight',damage,lastAt:this.t};this.cqbwObjects1514.push(o);this.cqbwEvent1514(p,'launch',{slot:i,index,objectId:id,x:ox,z:oz,ox,oz,tx:o.tx,tz:o.tz,dx:bx,dz:bz,speed:v.speed,range:length,duration:length/v.speed});}
  if(i===0)this.cqbwRecoil1514(p,dx,dz);return true;
 };
 P.cqbwUpdate1514=function(){const objects=this.cqbwObjects1514||[],due=[];for(const o of objects){if(o.done)continue;const p=this.players.find(p=>p.id===o.owner);if(!p){o.done=true;continue;}const v=cfg(this)[['q','e','r'][o.slot]];
   if(o.slot===1){if(o.phase==='flight'){const elapsed195=Math.max(0,this.t-o.lastAt),factor195=this.projectileFields195(o).speedFactor;o.lastAt=this.t;o.start+=elapsed195*(1-factor195);o.land+=elapsed195*(1-factor195);o.end+=elapsed195*(1-factor195);const f=Math.min(1,Math.max(0,(this.t-o.start)/v.landingDelay));o.x=o.ox+(o.tx-o.ox)*f;o.z=o.oz+(o.tz-o.oz)*f;if(this.t>=o.land-1e-8){o.x=o.tx;o.z=o.tz;o.phase='trap';this.cqbwEvent1514(p,'trapLand',{slot:1,objectId:o.id,x:o.x,z:o.z,radius:o.radius,duration:v.duration});}}
    if(o.phase==='trap'&&(this.t>=o.end-1e-8||this.units.some(u=>targetable(this,p,u)&&D(u,o)<=v.triggerRadius))){o.done=true;due.push({...o,stun:0});}continue;}
   if(o.phase==='attached'){const u=this.units.find(u=>u.id===o.to);if(u?.alive){o.x=u.x;o.z=u.z;}if(this.t>=o.end-1e-8){o.done=true;due.push({...o,stun:v.stun,attached:true});}continue;}
   const step=Math.min(o.range-o.travel,this.projectileStep195(o,Math.max(0,this.t-o.lastAt)));o.lastAt=this.t;
   const collisions=this.units.filter(u=>targetable(this,p,u)).map(u=>{const x=u.x-o.x,z=u.z-o.z,along=x*o.dx+z*o.dz,across=Math.abs(x*o.dz-z*o.dx),r=v.collisionRadius;return{u,along:Math.max(0,along-Math.sqrt(Math.max(0,r*r-across*across))),across,center:along};}).filter(c=>c.across<=v.collisionRadius&&c.center>=-v.collisionRadius&&c.along<=step+1e-8).sort((a,b)=>a.along-b.along||String(a.u.id).localeCompare(String(b.u.id)));
   if(collisions.length){const {u,along}=collisions[0];o.x+=o.dx*along;o.z+=o.dz*along;o.travel+=along;if(o.slot===2){o.phase='attached';o.to=u.id;o.x=u.x;o.z=u.z;o.end=this.t+v.attachDelay;this.cqbwEvent1514(p,'attach',{slot:2,index:o.index,objectId:o.id,to:u.id,x:o.x,z:o.z,duration:v.attachDelay});}else{o.done=true;due.push({...o,stun:v.stun});}continue;}
   o.x+=o.dx*step;o.z+=o.dz*step;o.travel+=step;if(o.travel>=o.range-1e-8){o.done=true;due.push({...o,stun:o.slot===0?v.stun:0});}
  }
  // Every explosion in this simulation batch samples stun before any of these explosions apply it.
  const stunned=new Map(this.units.map(u=>[u.id,(u.stun||0)>0])),controls=[];
  for(const o of due){const p=this.players.find(p=>p.id===o.owner),v=cfg(this)[['q','e','r'][o.slot]],targets=this.units.filter(u=>u.alive&&u.team!==p.team&&!u.chess23&&!u.timeEnd159F?.until&&u.kind!=='support1512'&&(o.slot===1||!building(u))&&D(u,o)<=o.radius);let hits=0;for(const u of targets){if(!this.cqbwHit1514(p,u,o.damage*(building(u)?v.buildingMultiplier:1),o.slot,stunned.get(u.id)))continue;hits++;if(u.alive&&!building(u)){if(o.stun>0)controls.push({u,stun:o.stun});if(o.slot===1){u.slow=Math.max(u.slow||0,v.slowDuration);u.slowPct23=Math.max(u.slowPct23||0,v.slow);}}}this.cqbwEvent1514(p,'explode',{slot:o.slot,index:o.index,objectId:o.id,x:o.x,z:o.z,radius:o.radius,attached:!!o.attached,stun:o.stun,hits});}
  for(const c of controls)if(c.u.alive)this.control23(c.u,'stun',c.stun);
  this.cqbwObjects1514=objects.filter(o=>!o.done);
 };
 P.tick=function(dt=.05){if(!this.c.heroes.cqbw||this.result)return O.tick.call(this,dt);const before=this.t,cds=new Map();for(const p of this.players)if(is(p)){const s=state(p);cds.set(p.id,p.skillCd[0]);if(!p.alive){s.wasAlive=false;s.moveStacks=0;s.moveEnd=0;}else if(!s.wasAlive){s.wasAlive=true;this.stats(p);}if(s.moveEnd>0&&s.moveEnd<=this.t+dt+1e-8){s.moveStacks=0;s.moveEnd=0;this.stats(p);}}
  const out=O.tick.call(this,dt),elapsed=this.t-before;if(elapsed<=0||this.result)return out;
  for(const p of this.players)if(is(p)){const s=state(p);if(p.skillLv[0]>0&&s.qCharges<2&&p.skillCd[0]<=1e-8){let overflow=Math.max(0,elapsed*(p.buffs.blue?1.2:1)-(cds.get(p.id)||0));do{s.qCharges++;p.skillCd[0]=s.qCharges<2?this.cqbwCooldown1514(p,0)-overflow:0;overflow=Math.max(0,-p.skillCd[0]);}while(s.qCharges<2&&p.skillCd[0]<=1e-8);p.skillCd[0]=Math.max(0,p.skillCd[0]);}}
  this.cqbwUpdate1514();return out;
 };
 P.refreshSkills1512=function(p,...a){const out=O.refreshSkills1512.call(this,p,...a);if(is(p)){const s=state(p);s.qCharges=2;s.nextQ=0;}return out;};
 P.cqbwObjectVisible1514=function(team,o){if(!team||team===o.team)return true;const pseudo={...o,kind:'minion',alive:true};if(!this.visible(team,pseudo))return false;if(o.phase!=='trap')return true;return this.visionSources(team).some(s=>s.detectR>0&&D(s,o)<=s.detectR);};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);if(!this.c.heroes.cqbw)return out;for(const row of [...out.units,...out.roster]){const p=SnapshotIndex173.find(this,'players',row.id);if(!is(p))continue;const s=state(p);row.cqbw1514={qCharges:p.skillLv[0]>0?s.qCharges:0,qMax:2,qRecharge:s.qCharges<2?p.skillCd[0]:0,qRechargeTotal:this.cqbwCooldown1514(p,0),qReadyGap:Math.max(0,s.nextQ-this.t),moveStacks:s.moveEnd>this.t?s.moveStacks:0,moveRemaining:Math.max(0,s.moveEnd-this.t),moveBonus:s.moveEnd>this.t?s.moveStacks*cfg(this).passive.movePerStack:0};}
  out.cqbwObjects1514=(this.cqbwObjects1514||[]).filter(o=>this.cqbwObjectVisible1514(team,o)).map(o=>{const phase=o.phase,duration=phase==='attached'?1:phase==='trap'?3:o.slot===1?.35:o.range/o.speed,remaining=phase==='attached'||phase==='trap'?Math.max(0,o.end-this.t):o.slot===1?Math.max(0,o.land-this.t):Math.max(0,(o.range-o.travel)/o.speed);return{id:o.id,owner:o.owner,team:o.team,slot:o.slot,index:o.index,x:o.x,z:o.z,ox:o.ox,oz:o.oz,dx:o.dx,dz:o.dz,tx:o.tx,tz:o.tz,speed:o.speed,radius:o.radius,phase,remaining,duration,to:o.to};});
  // Hidden traps must not leak their position through landing/explosion events.
  const show=e=>!team||e.team===team||this.visible(team,{x:e.x,z:e.z,kind:'minion',alive:true,team:e.team})&&(e.action!=='trapLand'||this.visionSources(team).some(s=>s.detectR>0&&D(s,e)<=s.detectR));
  out.events=out.events.filter(e=>e.type!=='cqbw1514');for(const e of this.events)if(e.type==='cqbw1514'&&this.t-e.time<1.2&&show(e))out.events.push({...e});out.events.sort((a,b)=>a.id-b.id);return out;
 };
 P.ai=function(p,dt){if(!is(p))return O.ai.call(this,p,dt);const prev=this.cqbwAIBlock1514;this.cqbwAIBlock1514=p.id;let out;try{out=O.ai.call(this,p,dt);}finally{this.cqbwAIBlock1514=prev;}if(!p.alive||p.retreat||p.stun>0)return out;const list=this.enemies(p,25).filter(u=>targetable(this,p,u)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||D(p,a)-D(p,b));const u=list[0];if(u){if(u.kind==='hero'&&(u.stun>0||list.filter(u=>u.kind==='hero').length>=2||u.hp/u.maxHp<.5)&&this.skill(p,2,u))return out;if(D(p,u)<=18){if(this.skill(p,0,u))return out;this.skill(p,1,u);}}return out;};
}

installCqbw1514(Match);

/* HEAL_SCOPE1515_CORE: normal H restoration, with Silence the Paradigmatic's exclusive drone. */
(function installHealScope1515(){
 const P=Match.prototype;
 P.restore1515=function(p){
  if(!p?.alive||p.hero==='silence2'||!this.players.includes(p)||this.result||p.stun>0||p.air149y?.until>this.t||p.healCd>1e-8||p.hp>=p.maxHp)return false;
  const a=p.amiya1512,m=p.mudrock1512;
  if(p.duo149y?.cast||p.chen152?.cast||p.swire158?.cast||a?.cast||a?.rInvulnerable>this.t||a?.fatigueUntil>this.t||m?.cast?.end>this.t||m?.channelEnd>this.t||p.timeEnd159F?.until>this.t)return false;
  p.healCd=42;this.cancelRecall(p,'恢复');const n=this.heal(p,p.maxHp*.16,p,'ability');
  this.emit({type:'heal',to:p.id,from:p.id,hero:p.hero,team:p.team,x:p.x,z:p.z,n:Math.round(n||0),restore1515:true});return true;
 };
})();

function installGdglow1516(Match){
 Balance149k.FIELDS.ap=[0,10000];
 const P=Match.prototype,O={};for(const k of ['stats','skill','attack','damage','tick','snapshot','ai','refreshSkills1512'])O[k]=P[k];
 const is=p=>p?.hero==='gdglow',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),building=u=>['tower','base'].includes(u?.kind),cfg=m=>m.c.heroes.gdglow.mechanics1516;
 const state=p=>p.gdglow1516||(p.gdglow1516={life:0,wasAlive:!!p.alive,qEnd:0,eEnd:0,eNext:0,eShield:0,targets:{},r:null,seq:0,killed:new WeakSet()});
 const rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1)),legal=u=>u?.alive&&!building(u)&&!u.chess23&&u.kind!=='support1512'&&!u.timeEnd159F?.until;
 const targetable=(m,p,u)=>legal(u)&&u.team!==p.team&&!m.schwarzUntargetable149m?.(u);
 const landed=(m,p,u,hp,shield,seq)=>u.hp<hp||(u.shield||0)<shield||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
 P.gdglowEvent1516=function(p,action,extra={}){this.emit({type:'gdglow1516',hero:'gdglow',from:p.id,team:p.team,x:p.x,z:p.z,action,...extra});};
 P.gdglowCd1516=function(p,i){return cfg(this)[['q','e','r'][i]].cd[rank(p,i)]*100/(100+Math.max(0,p.haste||0));};
 P.stats=function(p){const out=O.stats.call(this,p);if(is(p)){const s=state(p),v=cfg(this).e;let converted=0;for(const id of p.items||[]){const item=this.c.items.find(x=>x.id===id);if(item?.legacyArtsConversion160)converted+=Number(item.ad)||0;}p.ad-=converted;p.ap+=converted+(Number(this.base149k(p).ap)||0);if(s.eEnd>0&&s.eEnd>=this.t-1e-8){p.ap*=1+v.apBonus;p.speed=Math.min(this.balance.moveCap||28,p.speed*(1+v.move));}p.range=this.baseRange149k(p);p.atkCd=1/Math.max(.25,p.as);}return out;};
 P.gdglowEndE1516=function(p,reason='expire'){const s=state(p);if(!s.eEnd)return false;s.eEnd=0;s.eNext=0;p.shield=Math.max(0,(p.shield||0)-s.eShield);s.eShield=0;delete p.buffs.gdglow1;p.skillCd[1]=Math.max(p.skillCd[1]||0,this.gdglowCd1516(p,1));this.stats(p);this.gdglowEvent1516(p,'eEnd',{slot:1,reason});return true;};
 P.gdglowKill1516=function(p,u){if(!p.alive||!legal({...u,alive:true})||building(u))return;const s=state(p);if(!s.eEnd||s.killed.has(u))return;s.killed.add(u);s.eEnd=this.t+cfg(this).e.duration;p.skillCd[0]=0;p.buffs.gdglow1={t:cfg(this).e.duration,duration:cfg(this).e.duration};if(p.buffs.shield&&s.eShield>0)p.buffs.shield.t=Math.max(p.buffs.shield.t||0,cfg(this).e.duration);this.gdglowEvent1516(p,'eRefresh',{slot:1,duration:cfg(this).e.duration,to:u.id});};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){const was=!!u?.alive,hp=u?.hp,shield=u?.shield||0,ownedShield=is(u)?state(u).eShield:0,seq=this.eventSeq||0,ctx=this.gdglowDirect1516;const direct=is(p)&&ctx&&!ctx.used&&ctx.from===p.id&&ctx.to===u?.id; if(direct)ctx.used=true;
  if(is(p)&&magic&&!trueDmg&&n>0&&!building(u)){const v=cfg(this).passive,a=Math.max(0,u.mr||0)*(p.items?.includes('relic_emperor')?.85:1),pen=v.pen+v.penPerLevel*(Math.max(1,p.level)-1);n*=(100+a)/(100+a*(1-Math.min(.95,pen)));}
  if(is(p)&&was)state(p).killed.delete(u);const out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);
  if(is(u)&&shield>(u.shield||0)){const s=state(u);s.eShield=Math.max(0,Math.min(s.eShield,ownedShield-(shield-(u.shield||0))));}
  if(was&&!u.alive){const killer170=this.creditedHero170(p,u)||p;if(is(killer170))this.gdglowKill1516(killer170,u);}
  if(direct&&ctx.count&&was&&legal({...u,alive:true})&&landed(this,p,u,hp,shield,seq)){const s=state(p),v=cfg(this).passive,a=s.targets[u.id]||(s.targets[u.id]={n:0,last:-Infinity});if(this.t-a.last>=v.timeout-1e-8)a.n=0;a.last=this.t;a.n++;if(a.n>=v.hits){a.n=0;if(p.alive&&u.alive){const prior=this.gdglowDirect1516;this.gdglowDirect1516=null;try{this.damage(p,u,v.base+v.perLevel*(p.level-1)+(p.ap||0)*v.ap,true,false,3,false,-1);}finally{this.gdglowDirect1516=prior;}this.gdglowEvent1516(p,'passive',{to:u.id,x:u.x,z:u.z});}}}return out;
 };
 P.gdglowHit1516=function(p,u,n,slot,count=true,basic=false){if(!p.alive||!u?.alive||u.team===p.team||this.schwarzUntargetable149m?.(u))return false;const hp=u.hp,shield=u.shield||0,seq=this.eventSeq||0,old=this.gdglowDirect1516,ctx=p.oldBasic154,wasBasic=p.basic23;this.gdglowDirect1516={from:p.id,to:u.id,count,used:false};if(basic){p.oldBasic154={primary:u,rewarded:false};p.basic23=true;}try{this.damage(p,u,n,true,false,slot,false,slot===null?-1:slot);}finally{this.gdglowDirect1516=old;p.oldBasic154=ctx;p.basic23=wasBasic;}return landed(this,p,u,hp,shield,seq);};
 P.attack=function(p,u,...args){if(!is(p))return O.attack.call(this,p,u,...args);if(!p.alive||p.timeEnd159F?.until||!u?.alive||u.team===p.team||u.chess23||p.cd>0||p.stun>0||p.air149y?.until>this.t||this.schwarzUntargetable149m?.(u)||!this.visible(p.team,u)||D(p,u)>p.range+1||this.attackMovementBlocked153?.(p))return false;
  const s=state(p),life=s.life,enhanced=s.qEnd>this.t,v=cfg(this),flight=Math.max(.08,D(p,u)/v.basic.speed),amount=enhanced?v.q.base[rank(p,0)]+p.ad*v.q.ad+(p.ap||0)*v.q.ap:p.ad*v.basic.ad+(p.ap||0)*v.basic.ap;if(enhanced){s.qEnd=0;delete p.buffs.gdglow0;}p.cd=p.atkCd;this.startAttackMovement153?.(p,p.cd);this.fountainSpeedCancel159g?.(p);this.state23(p).attackSeq++;p.anim='attack';p.animUntil=this.t+(p.attackDuration153||.45);if(Math.abs(u.z-p.z)>.01)p.face=u.z>=p.z?1:-1;
  this.emit({type:'attack',hero:'gdglow',from:p.id,to:u.id,team:p.team,slot:enhanced?0:null,isQ1516:enhanced,x:u.x,z:u.z,ox:p.x,oz:p.z,flight40:flight,attackDuration153:p.attackDuration153,attackMoveUntil153:p.attackMoveUntil153});
  this.pending13.push({at:this.t+flight,flying195:this.projectileMeta195(p,u,flight),run:()=>{if(!p.alive||state(p).life!==life||!u.alive)return;let slowApplied=false;const strike=j=>{if(!p.alive||state(p).life!==life||!u.alive)return;const ok=this.gdglowHit1516(p,u,amount,enhanced?0:null,true,j===0);if(ok){if(enhanced&&!slowApplied&&u.alive){slowApplied=true;u.slow=Math.max(u.slow||0,v.q.slowDuration);u.slowPct23=Math.max(u.slowPct23||0,v.q.slow);}this.gdglowEvent1516(p,enhanced?'qHit':'basicHit',{slot:enhanced?0:null,to:u.id,x:u.x,z:u.z,segment:j});}};strike(0);if(enhanced&&u.alive)for(let j=1;j<3;j++)this.pending13.push({at:this.t+v.q.offsets[j],run:()=>strike(j)});}});return true;
 };
 P.skill=function(p,i,point){if(!is(p))return O.skill.call(this,p,i,point);if(this.gdglowAIBlock1516===p.id||!p.alive||p.timeEnd159F?.until||p.stun>0||p.air149y?.until>this.t||!Number.isInteger(i)||i<0||i>2||!p.skillLv?.[i])return false;const s=state(p),v=cfg(this)[['q','e','r'][i]];if(p.mp<v.mana||p.skillCd[i]>1e-8||i===1&&s.eEnd>this.t||i===2&&s.r)return false;
  p.mp-=v.mana;this.cancelRecall(p,'技能中断');this.fountainSpeedCancel159g?.(p);p.anim='attack';p.animUntil=Math.max(p.animUntil||0,this.t+.25);if(i!==1)p.skillCd[i]=this.gdglowCd1516(p,i);
  if(i===0){s.qEnd=this.t+v.duration;p.buffs.gdglow0={t:v.duration,duration:v.duration};}
  if(i===1){s.eEnd=this.t+v.duration;s.eNext=this.t+v.tick;const before=p.shield||0;this.shield23(p,p,p.maxHp*v.shield,v.duration,1);s.eShield=Math.max(0,(p.shield||0)-before);p.buffs.gdglow1={t:v.duration,duration:v.duration};this.stats(p);}
  if(i===2){const castId=p.id+':gdglow:'+ ++s.seq;s.r={id:castId,life:s.life,start:this.t,next:this.t+v.delay,pulse:0,rank:rank(p,2),radius:this.range149k(p,v.radius),targets:this.players.filter(u=>u.alive&&u.team!==p.team).map(u=>u.id),stunned:new Set()};for(const id of s.r.targets){const u=this.players.find(u=>u.id===id);this.gdglowEvent1516(p,'rMark',{slot:2,castId,to:id,targetTeam:u.team,x:u.x,z:u.z,radius:s.r.radius,duration:v.delay,pulse:0});}}
  this.emit({type:'skill',hero:'gdglow',from:p.id,team:p.team,slot:i,x:p.x,z:p.z,ox:p.x,oz:p.z});this.gdglowEvent1516(p,'cast',{slot:i,duration:i===2?v.delay+v.interval*(v.pulses-1):v.duration,radius:i===0?0:this.range149k(p,v.radius),castId:s.r?.id});return true;
 };
 P.gdglowUpdate1516=function(){for(const p of this.players)if(is(p)){const s=state(p),v=cfg(this);if(!p.alive){if(s.wasAlive){s.life++;s.wasAlive=false;s.qEnd=0;s.targets={};delete p.buffs.gdglow0;this.gdglowEndE1516(p,'death');if(s.r)this.gdglowEvent1516(p,'rEnd',{slot:2,castId:s.r.id,reason:'death'});s.r=null;}continue;}if(!s.wasAlive){s.wasAlive=true;this.stats(p);}for(const [id,a]of Object.entries(s.targets))if(this.t-a.last>=v.passive.timeout-1e-8)delete s.targets[id];if(s.qEnd&&s.qEnd<=this.t+1e-8){s.qEnd=0;delete p.buffs.gdglow0;}
   while(s.eEnd>0&&s.eNext<=Math.min(this.t,s.eEnd)+1e-8){const at=s.eNext;s.eNext+=v.e.tick;for(const u of this.units.filter(u=>targetable(this,p,u)&&D(p,u)<=this.range149k(p,v.e.radius)))this.gdglowHit1516(p,u,v.e.base[rank(p,1)]+(p.ap||0)*v.e.ap,1);this.gdglowEvent1516(p,'ePulse',{slot:1,radius:this.range149k(p,v.e.radius),at});if(!p.alive)break;}
   if(s.eEnd>0&&s.eEnd<=this.t+1e-8)this.gdglowEndE1516(p);
   const r=s.r;if(!r)continue;r.targets=r.targets.filter(id=>this.players.some(u=>u.id===id&&u.alive));while(r.pulse<v.r.pulses&&r.next<=this.t+1e-8){const centers=r.targets.map(id=>this.players.find(u=>u.id===id)),targets=this.units.filter(u=>targetable(this,p,u)&&centers.some(a=>D(u,a)<=r.radius));r.pulse++;for(const u of targets){const ok=this.gdglowHit1516(p,u,v.r.base[r.rank]+(p.ap||0)*v.r.ap,2);if(ok&&u.alive&&!r.stunned.has(u.id)){r.stunned.add(u.id);this.control23(u,'stun',v.r.stun);}}for(const u of centers)this.gdglowEvent1516(p,'rPulse',{slot:2,castId:r.id,to:u.id,targetTeam:u.team,x:u.x,z:u.z,radius:r.radius,pulse:r.pulse});r.next+=v.r.interval;r.targets=r.targets.filter(id=>this.players.some(u=>u.id===id&&u.alive));}if(r.pulse>=v.r.pulses){this.gdglowEvent1516(p,'rEnd',{slot:2,castId:r.id});s.r=null;}
  }};
 P.tick=function(dt=.05){if(!this.c.heroes.gdglow||this.result)return O.tick.call(this,dt);const before=this.t;for(const p of this.players)if(is(p)&&!p.alive&&state(p).wasAlive)this.gdglowUpdate1516();const out=O.tick.call(this,dt);if(this.t>before&&!this.result)this.gdglowUpdate1516();return out;};
 P.refreshSkills1512=function(p,...a){const out=O.refreshSkills1512.call(this,p,...a);if(is(p)&&state(p).eEnd>this.t)p.skillCd[1]=0;return out;};
 P.gdglowPositionVisible1516=function(team,pt,targetTeam){return !team||team===targetTeam||this.visible(team,{x:pt.x,z:pt.z,kind:'minion',team:targetTeam||'N',alive:true});};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);if(!this.c.heroes.gdglow)return out;for(const row of [...out.units,...out.roster]){const p=SnapshotIndex173.find(this,'players',row.id);if(!is(p))continue;const s=state(p),v=cfg(this);row.gdglow1516={qReady:s.qEnd>this.t,qRemaining:Math.max(0,s.qEnd-this.t),eRemaining:Math.max(0,s.eEnd-this.t),eRadius:this.range149k(p,v.e.radius),eDuration:v.e.duration,rRemaining:s.r?Math.max(0,s.r.next+(v.r.pulses-1-s.r.pulse)*v.r.interval-this.t):0,rPulse:s.r?.pulse||0,penetration:v.passive.pen+v.passive.penPerLevel*(p.level-1)};}
  out.gdglowMarks1516=[];for(const p of this.players)if(is(p)&&state(p).r){const r=state(p).r;for(const id of r.targets){const u=this.players.find(u=>u.id===id);if(!u?.alive||!this.gdglowPositionVisible1516(team,u,u.team))continue;out.gdglowMarks1516.push({id:r.id+':'+id,castId:r.id,owner:p.id,team:p.team,to:id,x:u.x,z:u.z,radius:r.radius,remaining:Math.max(0,r.next+(cfg(this).r.pulses-1-r.pulse)*cfg(this).r.interval-this.t),pulse:r.pulse,delayRemaining:Math.max(0,r.next-this.t)});}}
  out.events=out.events.filter(e=>e.type!=='gdglow1516'&&!(e.hero==='gdglow'&&e.type==='hit'&&!this.gdglowPositionVisible1516(team,e,this.units.find(u=>u.id===e.to)?.team)));for(const e of this.events)if(e.type==='gdglow1516'&&this.t-e.time<1.2){const positional=['rMark','rPulse','qHit','basicHit','passive'].includes(e.action),target=this.units.find(u=>u.id===e.to),show=positional?this.gdglowPositionVisible1516(team,e,e.targetTeam||target?.team):!team||e.team===team||this.gdglowPositionVisible1516(team,e,e.team);if(show)out.events.push({...e});}out.events.sort((a,b)=>a.id-b.id);return out;
 };
 P.ai=function(p,dt){if(!is(p))return O.ai.call(this,p,dt);const old=this.gdglowAIBlock1516;this.gdglowAIBlock1516=p.id;let out;try{out=O.ai.call(this,p,dt);}finally{this.gdglowAIBlock1516=old;}if(!p.alive||p.retreat||p.stun>0||p.air149y?.until>this.t)return out;const enemies=this.enemies(p,24).filter(u=>targetable(this,p,u)),near=enemies.filter(u=>D(p,u)<=this.range149k(p,cfg(this).e.radius)),heroes=this.players.filter(u=>u.alive&&u.team!==p.team);if(heroes.some(u=>u.hp/u.maxHp<.35)||enemies.filter(u=>u.kind==='hero').length>=2)this.skill(p,2,p);if(near.length&&(p.hp/p.maxHp<.8||near.some(u=>u.kind==='hero')))this.skill(p,1,p);if(enemies.some(u=>D(p,u)<=p.range+1)&&state(p).qEnd<=this.t)this.skill(p,0,p);return out;};
}

installGdglow1516(Match);

function installDusk1517(Match){
 Balance149k.FIELDS.ap=[0,10000];
 const P=Match.prototype,O={};for(const k of ['stats','skill','attack','damage','tick','snapshot','ai','refreshSkills1512'])O[k]=P[k];
 const is=p=>p?.hero==='dusk',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),building=u=>['tower','base'].includes(u?.kind),cfg=m=>m.c.heroes.dusk.mechanics1517;
 const state=p=>p.dusk1517||(p.dusk1517={life:0,wasAlive:!!p.alive,stacks:0,qCharges:2,qNext:0,qFull:0,qEnd:0,rEnd:0,rDuration:0,rRank:0,seq:0});
 const rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1)),legal=u=>u?.alive&&!building(u)&&!u.chess23&&u.kind!=='support1512'&&!u.timeEnd159F?.until;
 const targetable=(m,p,u)=>legal(u)&&u.team!==p.team&&!m.schwarzUntargetable149m?.(u);
 const landed=(m,p,u,hp,shield,seq)=>u.hp<hp||(u.shield||0)<shield||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
 P.duskEvent1517=function(p,action,extra={}){this.emit({type:'dusk1517',hero:'dusk',from:p.id,team:p.team,x:p.x,z:p.z,action,...extra});};
 P.duskCd1517=function(p,i){const a=cfg(this)[['q','e','r'][i]],list=i===0?a.recharge:a.cd;return list[rank(p,i)]*100/(100+Math.max(0,p.haste||0));};
 P.duskRange1517=function(p){return this.baseRange149k(p)+(state(p).rEnd>this.t?cfg(this).r.rangeBonus[state(p).rRank]:0);};
 P.stats=function(p){const out=O.stats.call(this,p);if(is(p)){const s=state(p);let converted=0;for(const id of p.items||[]){const item=this.c.items.find(x=>x.id===id);if(item?.legacyArtsConversion160)converted+=Number(item.ad)||0;}p.ad-=converted;p.ap+=converted+(Number(this.base149k(p).ap)||0);p.ap*=1+s.stacks*cfg(this).passive.apPerStack;p.range=this.duskRange1517(p);p.atkCd=1/Math.max(.25,p.as);}return out;};
 P.duskCharges1517=function(p,n=0){const s=state(p),v=cfg(this).q;if(n>0)s.qCharges=Math.min(v.maxCharges,s.qCharges+n);if(s.qCharges>=v.maxCharges){s.qNext=0;s.qFull=0;}else if(!s.qNext){s.qFull=this.duskCd1517(p,0);s.qNext=this.t+s.qFull;}p.skillCd[0]=s.qCharges>0?0:Math.max(0,s.qNext-this.t);};
 P.duskStack1517=function(p,n,to,reason){const s=state(p),old=s.stacks;s.stacks=Math.min(cfg(this).passive.maxStacks,s.stacks+n);if(s.stacks===old)return;this.stats(p);this.duskEvent1517(p,'stack',{n:s.stacks-old,stacks:s.stacks,to,reason});};
 P.duskRemoveToken1517=function(u,reason){if(u.duskEnded1517)return;u.duskEnded1517=true;u.alive=false;u.anim='die';const p=this.players.find(p=>p.id===u.owner);if(p)this.duskEvent1517(p,'tokenEnd',{summonId:u.id,x:u.x,z:u.z,reason});};
 P.duskSpawn1517=function(p,at){const s=state(p),v=cfg(this).token;if(!p.alive||s.rEnd<=this.t)return null;const pt=this.nav.resolve(at.x,at.z),id='dusk1517-'+p.id+'-'+ ++s.seq,u=this.add({id,kind:'summon',name:'小自在',owner:p.id,team:p.team,duskSummon1517:true,noBounty149f:true,x:pt.x,z:pt.z,maxHp:v.hpBase+v.hpPerOwnerLevel*p.level,ad:0,armor:v.armor,mr:v.mr,speed:v.speed,range:v.contactRange,atkCd:999,cd:999,items:[],buffs:{},respawn:0,started1517:this.t,expires1517:Math.min(this.t+v.lifetime,s.rEnd),target:null,search1517:0,rank1517:s.rRank,ownerLife1517:s.life});this.duskEvent1517(p,'tokenBorn',{slot:2,summonId:id,x:u.x,z:u.z,duration:u.expires1517-this.t,radius:v.explosionRadius});return u;};
 P.duskDeath1517=function(p,u,assist){if(!u||u.noBounty149f||u.chess23||u.training||u.dummy||!['hero','minion','camp','crab'].includes(u.kind))return;const owner=(u.kind==='hero'?this.creditedHero170(p,u):this.costOwner149g?.(p))||p;for(const a of this.players)if(is(a)&&a.team!==u.team){const kill=owner?.id===a.id,help=u.kind==='hero'&&!kill&&assist[a.id]!==undefined&&this.t-assist[a.id]<10;if(kill||help){this.duskStack1517(a,u.kind==='hero'&&kill?3:1,u.id,kill?'kill':'assist');if(u.kind==='hero'&&state(a).rEnd>this.t&&a.alive)this.duskSpawn1517(a,u);}}};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){const was=!!u?.alive,assist=was&&u.kind==='hero'?{...(u.damageBy||{})}:{};this.duskDeaths1517||(this.duskDeaths1517=new WeakSet());if(was)this.duskDeaths1517.delete(u);const out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);if(was&&!u.alive&&!this.duskDeaths1517.has(u)){this.duskDeaths1517.add(u);this.duskDeath1517(p,u,assist);if(u.duskSummon1517)this.duskRemoveToken1517(u,'defeated');}return out;};
 P.duskHit1517=function(p,u,n,slot,basic=false){if(!p.alive||!u?.alive||u.team===p.team||this.schwarzUntargetable149m?.(u))return false;const hp=u.hp,shield=u.shield||0,seq=this.eventSeq||0,ctx=p.oldBasic154,wasBasic=p.basic23;if(basic){p.oldBasic154={primary:u,rewarded:false};p.basic23=true;}try{this.damage(p,u,n,true,false,slot,false,slot===null?-1:slot);}finally{p.oldBasic154=ctx;p.basic23=wasBasic;}return landed(this,p,u,hp,shield,seq);};
 P.attack=function(p,u,...args){if(!is(p))return O.attack.call(this,p,u,...args);p.range=this.duskRange1517(p);if(!p.alive||p.timeEnd159F?.until||!u?.alive||u.team===p.team||u.chess23||p.cd>0||p.stun>0||p.air149y?.until>this.t||this.schwarzUntargetable149m?.(u)||!this.visible(p.team,u)||D(p,u)>p.range+1||this.attackMovementBlocked153?.(p))return false;
  const s=state(p),life=s.life,v=cfg(this),q=s.qEnd>this.t,r=s.rEnd>this.t,flight=Math.max(.08,D(p,u)/v.basic.speed),extra=r?v.r.attackBonusBase[s.rRank]+(p.ap||0)*v.r.attackBonusAP:0,amount=q?v.q.segmentBase[rank(p,0)]+p.ad*v.q.segmentAD+(p.ap||0)*v.q.segmentAP+extra/2:p.ad*v.basic.ad+(p.ap||0)*v.basic.ap+extra;
  if(q){s.qEnd=0;delete p.buffs.dusk0;}p.cd=p.atkCd;this.startAttackMovement153?.(p,p.cd);this.fountainSpeedCancel159g?.(p);this.state23(p).attackSeq++;p.anim='attack';p.animUntil=this.t+(p.attackDuration153||.5);if(Math.abs(u.z-p.z)>.01)p.face=u.z>=p.z?1:-1;
  this.emit({type:'attack',hero:'dusk',from:p.id,to:u.id,team:p.team,slot:q?0:null,isQ1517:q,isR1517:r,x:u.x,z:u.z,ox:p.x,oz:p.z,flight40:flight,attackDuration153:p.attackDuration153,attackMoveUntil153:p.attackMoveUntil153});
  this.pending13.push({at:this.t+flight,flying195:this.projectileMeta195(p,u,flight),run:()=>{if(!p.alive||state(p).life!==life||!u.alive)return;const pt={x:u.x,z:u.z},radius=q?v.q.splashRadius:v.basic.splashRadius,isBuilding=building(u);const strike=j=>{if(!p.alive||state(p).life!==life)return;const targets=isBuilding?(u.alive?[u]:[]):this.units.filter(a=>targetable(this,p,a)&&D(a,pt)<=radius);for(const a of targets){const ok=this.duskHit1517(p,a,amount,q?0:null,j===0&&a===u);if(ok&&q&&a.alive){a.slow=Math.max(a.slow||0,v.q.slowDuration);a.slowPct23=Math.max(a.slowPct23||0,v.q.slow);}}this.duskEvent1517(p,q?'qHit':'basicHit',{slot:q?0:null,to:u.id,x:pt.x,z:pt.z,radius,segment:j,isR1517:r});};strike(0);if(q)this.pending13.push({at:this.t+v.q.segmentOffsets[1],run:()=>strike(1)});}});return true;
 };
 P.skill=function(p,i,point){if(!is(p))return O.skill.call(this,p,i,point);if(this.duskAIBlock1517===p.id||!p.alive||p.timeEnd159F?.until||p.stun>0||p.air149y?.until>this.t||!Number.isInteger(i)||i<0||i>2||!p.skillLv?.[i])return false;const s=state(p),v=cfg(this)[['q','e','r'][i]];this.duskCharges1517(p);if(p.mp<v.mana||i===0&&(s.qCharges<=0||s.qEnd>this.t)||i>0&&p.skillCd[i]>1e-8||i===2&&s.rEnd>this.t)return false;
  let pt={x:p.x,z:p.z};if(i===1){if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return false;const d=D(p,point),range=this.range149k(p,v.castRange);pt={x:p.x+(point.x-p.x)*Math.min(1,range/(d||1)),z:p.z+(point.z-p.z)*Math.min(1,range/(d||1))};if(!this.nav.inside149h(pt.x,pt.z))return false;}
  p.mp-=v.mana;this.cancelRecall(p,'技能中断');this.fountainSpeedCancel159g?.(p);p.anim='attack';p.animUntil=Math.max(p.animUntil||0,this.t+.25);if(i>0)p.skillCd[i]=this.duskCd1517(p,i);
  if(i===0){s.qCharges--;this.duskCharges1517(p);s.qEnd=this.t+v.empowerDuration;p.buffs.dusk0={t:v.empowerDuration,duration:v.empowerDuration};}
  if(i===1){const life=s.life,ir=rank(p,1),radius=v.radius;this.duskEvent1517(p,'eWarning',{slot:1,x:pt.x,z:pt.z,radius,duration:v.delay});this.pending13.push({at:this.t+v.delay,run:()=>{if(!p.alive||state(p).life!==life)return;const targets=this.units.filter(a=>targetable(this,p,a)&&D(a,pt)<=radius).map(a=>({a,slowed:(a.slow||0)>0}));for(const{a,slowed}of targets){const ok=this.duskHit1517(p,a,v.base[ir]+(p.ap||0)*v.ap,1);if(ok&&a.alive){if(slowed)this.control23(a,'stun',v.stunDuration);else{a.slow=Math.max(a.slow||0,v.slowDuration);a.slowPct23=Math.max(a.slowPct23||0,v.slow);}}}this.duskEvent1517(p,'eHit',{slot:1,x:pt.x,z:pt.z,radius});}});}
  if(i===2){s.rRank=rank(p,2);s.rDuration=v.duration[s.rRank];s.rEnd=this.t+s.rDuration;this.duskCharges1517(p,v.restoreQCharge);p.buffs.dusk2={t:s.rDuration,duration:s.rDuration};this.stats(p);}
  this.emit({type:'skill',hero:'dusk',from:p.id,team:p.team,slot:i,x:pt.x,z:pt.z,ox:p.x,oz:p.z});this.duskEvent1517(p,'cast',{slot:i,x:pt.x,z:pt.z,duration:i===0?v.empowerDuration:i===1?v.delay:s.rDuration,radius:i===0?v.splashRadius:i===1?v.radius:0});return true;
 };
 P.duskUpdate1517=function(dt){for(const p of this.players)if(is(p)){const s=state(p),v=cfg(this);if(!p.alive){if(s.wasAlive){s.life++;s.wasAlive=false;s.qEnd=0;delete p.buffs.dusk0;if(s.rEnd)this.duskEvent1517(p,'rEnd',{slot:2,reason:'death'});s.rEnd=0;delete p.buffs.dusk2;} }else if(!s.wasAlive){s.wasAlive=true;this.stats(p);}if(p.skillLv?.[0]){while(s.qNext&&s.qNext<=this.t+1e-8){s.qCharges=Math.min(v.q.maxCharges,s.qCharges+1);if(s.qCharges>=v.q.maxCharges){s.qNext=0;s.qFull=0;}else{s.qFull=this.duskCd1517(p,0);s.qNext+=s.qFull;}}this.duskCharges1517(p);}if(s.qEnd&&s.qEnd<=this.t+1e-8){s.qEnd=0;delete p.buffs.dusk0;}if(s.rEnd&&s.rEnd<=this.t+1e-8){s.rEnd=0;delete p.buffs.dusk2;this.stats(p);this.duskEvent1517(p,'rEnd',{slot:2,reason:'expire'});}if(p.alive)p.range=this.duskRange1517(p);}
  for(const u of this.units.filter(a=>a.duskSummon1517)){const p=this.players.find(p=>p.id===u.owner),s=p&&state(p),v=cfg(this).token;if(!u.alive||!p?.alive||s.life!==u.ownerLife1517||s.rEnd<=this.t||u.expires1517<=this.t){this.duskRemoveToken1517(u,!u.alive?'defeated':!p?.alive?'ownerDeath':s.rEnd<=this.t?'rEnd':'expire');continue;}if(u.stun>0||u.root23>0||u.air149y?.until>this.t)continue;if(this.t>=(u.search1517||0)){u.search1517=this.t+.2;const choices=this.players.filter(a=>a.alive&&a.team!==u.team&&D(a,u)<=v.targetSearchRadius&&this.visible(u.team,a)&&!this.schwarzUntargetable149m?.(a)).sort((a,b)=>D(a,u)-D(b,u)||String(a.id).localeCompare(String(b.id)));u.target=choices[0]?.id||null;}const target=this.players.find(a=>a.id===u.target&&a.alive&&a.team!==u.team&&this.visible(u.team,a)&&!this.schwarzUntargetable149m?.(a));if(!target){u.anim='idle';continue;}if(D(u,target)>v.contactRange)this.navigate(u,target,dt);if(D(u,target)<=v.contactRange){const pt={x:u.x,z:u.z};for(const a of this.units.filter(a=>targetable(this,p,a)&&D(a,pt)<=v.explosionRadius))this.duskHit1517(p,a,v.explosionBase[u.rank1517]+(p.ap||0)*v.explosionAP,2);this.duskEvent1517(p,'tokenHit',{slot:2,summonId:u.id,x:pt.x,z:pt.z,radius:v.explosionRadius});this.duskRemoveToken1517(u,'contact');}}
  this.units=this.units.filter(u=>!u.duskSummon1517||u.alive);
 };
 P.tick=function(dt=.05){if(!this.c.heroes.dusk||this.result)return O.tick.call(this,dt);const before=this.t;for(const p of this.players)if(is(p)&&!p.alive&&state(p).wasAlive)this.duskUpdate1517(0);const out=O.tick.call(this,dt);if(this.t>before&&!this.result)this.duskUpdate1517(this.t-before);return out;};
 P.refreshSkills1512=function(p,...a){const out=O.refreshSkills1512.call(this,p,...a);if(is(p)){const s=state(p);s.qCharges=cfg(this).q.maxCharges;s.qNext=0;s.qFull=0;p.skillCd[0]=0;}return out;};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);if(!this.c.heroes.dusk)return out;for(const row of[...out.units,...out.roster]){const p=SnapshotIndex173.find(this,'players',row.id);if(!is(p))continue;const s=state(p),v=cfg(this);row.dusk1517={stacks:s.stacks,maxStacks:v.passive.maxStacks,apBonus:s.stacks*v.passive.apPerStack,qCharges:s.qCharges,qMax:v.q.maxCharges,qRecovery:s.qNext?Math.max(0,s.qNext-this.t):0,qRecoveryFull:s.qFull,qReady:s.qEnd>this.t,qRemaining:Math.max(0,s.qEnd-this.t),rRemaining:Math.max(0,s.rEnd-this.t),rDuration:s.rDuration};}
  const visible=new Set(out.units.map(u=>u.id));out.duskSummons1517=this.units.filter(u=>u.duskSummon1517&&u.alive&&(!team||u.team===team||visible.has(u.id))).map(u=>({id:u.id,owner:u.owner,team:u.team,x:u.x,z:u.z,face:u.face,hp:u.hp,maxHp:u.maxHp,remaining:Math.max(0,u.expires1517-this.t),target:visible.has(u.target)?u.target:null,start:u.started1517,anim:u.anim}));for(const row of out.units){const u=SnapshotIndex173.find(this,'units',row.id);if(u?.duskSummon1517)Object.assign(row,{duskSummon1517:true,owner:u.owner,noBounty149f:true,expires1517:u.expires1517,started1517:u.started1517});}return out;
 };
 P.ai=function(p,dt){if(!is(p))return O.ai.call(this,p,dt);const prior=this.duskAIBlock1517;this.duskAIBlock1517=p.id;let out;try{out=O.ai.call(this,p,dt);}finally{this.duskAIBlock1517=prior;}if(!p.alive||p.retreat||p.stun>0||p.air149y?.until>this.t)return out;const s=state(p),enemies=this.enemies(p,24).filter(u=>targetable(this,p,u)),heroes=enemies.filter(u=>u.kind==='hero');if(heroes.length>=2||heroes.some(u=>u.hp/u.maxHp<.45))this.skill(p,2,p);if(enemies.some(u=>D(p,u)<=this.duskRange1517(p)+1)&&s.qEnd<=this.t)this.skill(p,0,p);const slowed=enemies.filter(u=>(u.slow||0)>0);if(slowed.length)this.skill(p,1,slowed[0]);else if(enemies.length>=3)this.skill(p,1,enemies[0]);return out;};
}

installDusk1517(Match);

function installCombat1517(Match){
 const P=Match.prototype,O={};for(const k of['stats','attack','damage','tick','emit','snapshot','hitSchwarz149m'])O[k]=P[k];
 const building=u=>['tower','base'].includes(u?.kind),physical=p=>p?.kind==='hero'&&!['eyja','logos','surtr','silence2','gdglow','dusk','haruka','ceobe','dionysus','wang','amiya'].includes(p.hero)&&(p.hero!=='mon3tr'||!!p.buffs?.mon3tr2),rules=m=>m.c.combat1517||{passiveXP:{start:90,perSecond:2,maxLevel:18},mon3tr:{hpToAD:.02},crit:{baseDamage:1.75,maxChance:1}};
 const wrapPending=(m,before,ctx)=>{for(const task of m.pending13||[])if(!before.has(task)&&typeof task.run==='function'&&!task.critWrapped1517){const run=task.run;task.critWrapped1517=true;task.run=function(...a){const previous=m.critContext1517,nextBefore=new Set(m.pending13||[]);m.critContext1517=ctx;try{return run.apply(this,a);}finally{wrapPending(m,nextBefore,ctx);m.critContext1517=previous;}};}};
 const roll=(m,c)=>{if(c.rolled)return;c.rolled=true;c.critical=Math.random()<c.chance;c.seq=(m.critSeq1517=(m.critSeq1517||0)+1);};
 P.stats=function(p){const out=O.stats.call(this,p);if(p?.kind==='hero'){let chance=0,damage=rules(this).crit.baseDamage;for(const id of p.items||[]){const item=this.c.items.find(x=>x.id===id),v=item?.stats||item||{};chance+=Number(v.crit)||0;damage+=Number(v.critDamage)||0;}p.critChance=Math.max(0,Math.min(rules(this).crit.maxChance,chance));p.critDamage=Math.max(1,damage);/* Mon3tr170 removes the legacy maximum-life to attack conversion. */}return out;};
 P.emit=function(e){const c=this.critContext1517;if(c&&e?.from===c.from){if(e.type==='attack'&&!e.whiff){roll(this,c);e.critical1517=c.critical;e.critMultiplier1517=c.critical?c.multiplier:1;e.critAttackId1517=c.seq;}if(e.type==='hit'&&c.currentHit){e.critical1517=!!c.critical;e.critMultiplier1517=c.critical?c.multiplier:1;e.critAttackId1517=c.seq;}}return O.emit.call(this,e);};
 P.attack=function(p,u,...a){if(!physical(p)||!(p.critChance>0)||building(u))return O.attack.call(this,p,u,...a);const previous=this.critContext1517,before=new Set(this.pending13||[]),ctx={from:p.id,chance:p.critChance,multiplier:p.critDamage,rolled:false,critical:false,depth:0,currentHit:false,exclude:p.buffs?.red&&!['mlynar','mon3tr','exusiai','schwarz'].includes(p.hero)?18:0};this.critContext1517=ctx;try{return O.attack.call(this,p,u,...a);}finally{wrapPending(this,before,ctx);this.critContext1517=previous;}};
 P.hitSchwarz149m=function(p,u,shot,withTalent=true,withLast=true,basic=false){const c=this.critContext1517,old=c?.exclude;if(c&&c.from===p?.id&&basic&&withLast&&shot?.last&&!building(u)){let extra=Math.max(0,u.maxHp-u.hp)*shot.missing;if(u.kind==='camp'||u.kind==='crab')extra=Math.min(extra,u.boss23?this.c.heroes.schwarz.mechanics149m.r.largeMonsterCap:this.c.heroes.schwarz.mechanics149m.r.regularMonsterCap);c.exclude=extra;}try{return O.hitSchwarz149m.call(this,p,u,shot,withTalent,withLast,basic);}finally{if(c)c.exclude=old;}};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){const alive=!!u?.alive,c=this.critContext1517,eligible=!!c&&c.from===p?.id&&c.depth===0&&alive&&u.team!==p.team&&!building(u)&&!magic&&!trueDmg&&slot!==3&&n>0;let priorHit;if(c){priorHit=c.currentHit;c.currentHit=eligible;c.depth++;}if(eligible){roll(this,c);if(c.critical)n=Math.max(0,n-(c.exclude||0))*c.multiplier+(c.exclude||0);}
  this.combatDeaths1517||(this.combatDeaths1517=new WeakSet());if(alive)this.combatDeaths1517.delete(u);let out;try{out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);}finally{if(c){c.depth--;c.currentHit=priorHit;}}
  if(alive&&!u.alive&&!this.combatDeaths1517.has(u)){this.combatDeaths1517.add(u);const owner=this.costOwner149g?.(p)||p;if(owner?.kind==='hero'&&owner.team!==u.team&&['minion','camp','crab'].includes(u.kind)&&!u.noBounty149f&&!u.chess23&&!u.training&&!u.dummy)this.emit({type:'combatReward1517',to:owner.id,killedId:u.id,kind:u.kind,team:owner.team,x:u.x,z:u.z});}return out;
 };
 P.tick=function(dt=.05){if(this.result)return O.tick.call(this,dt);const before=this.t,out=O.tick.call(this,dt),r=rules(this).passiveXP,elapsed=Math.max(0,this.t-Math.max(before,r.start));if(elapsed>0&&!this.result)for(const p of this.players)if(p.level<r.maxLevel){p.xp+=elapsed*r.perSecond;const dead=!p.alive;this.levelUp(p);if(dead)p.hp=0;}return out;};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);for(const row of[...out.units,...out.roster]){const p=SnapshotIndex173.find(this,'players',row.id);if(!p)continue;row.critChance=p.critChance||0;row.critDamage=p.critDamage||rules(this).crit.baseDamage;if(p.hero==='mon3tr')row.m3HpAd1517=p.m3HpAd1517||0;}out.passiveXP1517={start:rules(this).passiveXP.start,perSecond:rules(this).passiveXP.perSecond,maxLevel:rules(this).passiveXP.maxLevel};out.events=out.events.filter(e=>e.type!=='combatReward1517'||!team||e.team===team);return out;};
}

installCombat1517(Match);

// Cosmetic contact provenance. The host and offline Match use the same events.
// Damage, cooldowns, hit rolls and the number of attacks are unchanged.
function installMeleeContact1519(Match){
 const P=Match.prototype,O={attack:P.attack,damage:P.damage,emit:P.emit,amiyaHit:P.amiyaHit1512};
 const keys=new Set(['gladiia','nearl2','ulpian','saria','ascln','hsguma','surtr','zuole','mlynar','ines','bagpipe','chen','swire2','mudrock']);
 const melee=p=>p?.kind==='hero'&&(keys.has(p.hero)||p.hero==='mon3tr'&&!!p.buffs?.mon3tr2||p.hero==='amiya'&&p.amiya1512?.form==='guard')&&!(p.hero==='ines'&&p.buffs?.ines1)&&!(p.hero==='mlynar'&&p.buffs?.mlynar2);
 const pending=(m,before,c)=>{for(const job of m.pending13||[])if(!before.has(job)&&typeof job.run==='function'&&!job.meleeContact1519){const run=job.run;job.meleeContact1519=true;job.run=function(...args){const old=m.meleeContact1519,seen=new Set(m.pending13||[]);m.meleeContact1519=c;try{return run.apply(this,args);}finally{pending(m,seen,c);m.meleeContact1519=old;}};}};
 P.attack=function(p,u,...args){if(!melee(p))return O.attack.call(this,p,u,...args);const old=this.meleeContact1519,before=new Set(this.pending13||[]),c={from:p.id,seq:(this.meleeSeq1519=(this.meleeSeq1519||0)+1),primary:u?.id,depth:0,hit:false};this.meleeContact1519=c;try{return O.attack.call(this,p,u,...args);}finally{pending(this,before,c);this.meleeContact1519=old;}};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){const c=this.meleeContact1519,previous=c?.hit;if(c){c.hit=c.from===p?.id&&c.depth===0&&slot!==3&&!!u?.alive&&u.team!==p.team&&n>0?{u,shield:u.shield||0}:null;c.depth++;}try{return O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);}finally{if(c){c.depth--;c.hit=previous;}}};
 P.emit=function(e){const c=this.meleeContact1519;if(c&&e?.from===c.from&&(e.type==='attack'&&!e.whiff||e.type==='hit'&&c.hit&&(e.n>0||c.hit.shield>(c.hit.u.shield||0))))e.melee1519={seq:c.seq,primary:c.primary,absorbed:e.type==='hit'?Math.max(0,(c.hit?.shield||0)-(c.hit?.u.shield||0)):0};return O.emit.call(this,e);};
 // Amiya's native adapter deliberately calls its captured damage function.
 // Keep that path; provide provenance around that helper rather than changing damage.
 P.amiyaHit1512=function(p,u,...args){const c=this.meleeContact1519,old=c?.hit;if(c&&c.from===p.id)c.hit={u,shield:u.shield||0};try{return O.amiyaHit.call(this,p,u,...args);}finally{if(c)c.hit=old;}};
}
installMeleeContact1519(Match);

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

(()=>{
 const N=Navigator.prototype,oldClear=N.walkClear24,oldResolve=N.resolve;
 N.setArena160=function(map){if(!Arena160.is(map))return;this.arenaWalls160=(map.walls23||[]).filter(w=>w.collision!==false&&w.blocking28!==false).map(w=>({...w,minX:Math.min(...w.points.map(p=>p.x)),maxX:Math.max(...w.points.map(p=>p.x)),minZ:Math.min(...w.points.map(p=>p.z)),maxZ:Math.max(...w.points.map(p=>p.z))}));this.arenaBins160=new Map();for(const w of this.arenaWalls160)for(let x=Math.floor((w.minX-1)/6);x<=Math.floor((w.maxX+1)/6);x++)for(let z=Math.floor((w.minZ-1)/6);z<=Math.floor((w.maxZ+1)/6);z++){const k=x+','+z;if(!this.arenaBins160.has(k))this.arenaBins160.set(k,[]);this.arenaBins160.get(k).push(w);}for(let i=0;i<this.block.length;i++){const p=this.point(i);this.block[i]=this.walkClear24(p.x,p.z)?0:1;}return this;};
 N.walkClear24=function(x,z){if(!this.arenaWalls160)return oldClear.call(this,x,z);if(!this.inside149h(x,z))return false;const p={x,z},r=.65;for(const w of this.arenaBins160.get(Math.floor(x/6)+','+Math.floor(z/6))||[]){if(x<w.minX-r||x>w.maxX+r||z<w.minZ-r||z>w.maxZ+r)continue;if(Arena160.inside(p,w.points)||w.points.some((a,i)=>Arena160.segment(p,a,w.points[(i+1)%w.points.length])<r))return false;}return true;};
 N.resolve=function(x,z){if(!this.arenaWalls160)return oldResolve.call(this,x,z);const p=this.clamp149h(x,z);if(this.walkClear24(p.x,p.z))return p;
  // AI aim points can lie inside a large wall. Project onto its perimeter first
  // instead of testing thousands of expanding circles through the same polygon.
  const candidates=[];for(const w of this.arenaBins160.get(Math.floor(p.x/6)+','+Math.floor(p.z/6))||[])for(let i=0;i<w.points.length;i++){const a=w.points[i],b=w.points[(i+1)%w.points.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<1e-6)continue;const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(len*len))),sx=a.x+dx*t,sz=a.z+dz*t;for(const sign of [-1,1]){const q={x:sx-dz/len*.76*sign,z:sz+dx/len*.76*sign};q.d=(q.x-p.x)**2+(q.z-p.z)**2;candidates.push(q);}}
  candidates.sort((a,b)=>a.d-b.d);for(const q of candidates)if(this.walkClear24(q.x,q.z))return{x:q.x,z:q.z};let best=null,d=Infinity;for(let i=0;i<this.block.length;i++)if(!this.block[i]){const q=this.point(i),n=(q.x-p.x)**2+(q.z-p.z)**2;if(n<d){best=q;d=n;}}return best||p;
 };
 const contains=BRUSH9.contains;BRUSH9.contains=function(b,p){return b.points28?.length?Arena160.inside(p,b.points28):contains(b,p);};
 const path=N.path;
 N.path=function(a,b){if(!this.arenaWalls160)return path.call(this,a,b);b=this.resolve(b.x,b.z);if(this.walkLine24(a,b))return [b];const nearCell=p=>{const c=this.cell(p),x=c%this.n,z=Math.floor(c/this.n);let best=-1,d=Infinity;for(let r=0;r<=5;r++){for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const xx=x+dx,zz=z+dz,id=zz*this.n+xx;if(xx<1||zz<1||xx>=this.n-1||zz>=this.n-1||this.block[id])continue;const q=this.point(id),len=dist(p,q);if(len<d&&this.walkLine24(p,q)){best=id;d=len;}}if(best>=0)return best;}return -1;};
  const start=nearCell(a),end=nearCell(b);if(start<0||end<0)return[];if(start===end)return[b];const total=this.block.length;if(!this.arenaSearch160)this.arenaSearch160={g:new Float64Array(total),seen:new Uint32Array(total),closed:new Uint32Array(total),prev:new Int32Array(total),edge:new Int16Array(total).fill(-1),stamp:0};const q=this.arenaSearch160,stamp=++q.stamp,n=this.n,goal=this.point(end),heap=[];
  const push=(id,f)=>{let i=heap.length;heap.push({id,f});while(i){const parent=(i-1)>>1;if(heap[parent].f<=f)break;heap[i]=heap[parent];i=parent;}heap[i]={id,f};},pop=()=>{const out=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&heap[child+1].f<heap[child].f)child++;if(heap[child].f>=last.f)break;heap[i]=heap[child];i=child;}heap[i]=last;}return out.id;};
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[-1,1],[1,-1]];q.g[start]=0;q.seen[start]=stamp;push(start,dist(a,goal));let found=false;
  while(heap.length){const u=pop();if(q.closed[u]===stamp)continue;if(u===end){found=true;break;}q.closed[u]=stamp;const x=u%n,z=Math.floor(u/n),pos=this.point(u);if(q.edge[u]<0){let mask=0;for(let j=0;j<8;j++){const [dx,dz]=dirs[j],xx=x+dx,zz=z+dz,v=zz*n+xx;if(xx<1||zz<1||xx>=n-1||zz>=n-1||this.block[v]||dx&&dz&&(this.block[u+dx]||this.block[u+dz*n]))continue;if(this.walkLine24(pos,this.point(v)))mask|=1<<j;}q.edge[u]=mask;}
   for(let j=0;j<8;j++){if(!(q.edge[u]&(1<<j)))continue;const [dx,dz]=dirs[j],v=u+dx+dz*n;if(q.closed[v]===stamp)continue;const score=q.g[u]+this.step*(dx&&dz?Math.SQRT2:1);if(q.seen[v]!==stamp||score<q.g[v]){q.seen[v]=stamp;q.g[v]=score;q.prev[v]=u;push(v,score+dist(this.point(v),goal));}}
  }
  if(!found)return[];const route=[b];for(let u=end;u!==start;u=q.prev[u])route.push(this.point(u));route.push(this.point(start));route.reverse();return route;
 };
})();

// Skills of the original caster roster now use a level baseline plus Arts, never item AD.
Match.prototype.artsBase160=function(p){const b=this.base149k(p);return ((b.ad||0)+(b.adPer||0)*Math.max(0,p.level-1)+2*(p.passiveLv||0))*(this.players.some(q=>q.alive&&q.team===p.team&&q.hero==='eyja')?1.1:1);};
Match.prototype.artsPower160=function(p){return ['eyja','logos','dionysus','wang'].includes(p.hero)?this.artsBase160(p)+.55*(p.ap||0):p.ad;};
Match.prototype.artsAttack160=function(p){return ['eyja','logos','dionysus','wang'].includes(p.hero)?this.artsBase160(p)+.35*(p.ap||0):p.ad;};

/* v1.6.0: authoritative, patch-locked arena equipment. Effects never run in the renderer. */
(function installShop160(Match){
 const P=Match.prototype,O={};for(const k of ['stats','damage','heal','shield23','shieldAmountFang1511','attack','skill','intent','tick','snapshot','ai','purchase','sell','visionSources','emit','move','control23','summon','levelUp'])O[k]=P[k];
 const num=id=>Number(String(id).replace('arena_','')),hero=p=>p?.kind==='hero',building=u=>['tower','base'].includes(u?.kind),near=(a,b,r)=>dist(a,b)<=r,alive=u=>u?.alive,cl=(n,a,b)=>Math.max(a,Math.min(b,n));
 const state=p=>p.shop160||(p.shop160={cd:{},buff:{},targets:{},mana:0,glory:0,jungle:0,tributes:3,tributeAt:0,quest:0,energy:0,shots:0,refill:2,roaAt:0,roa:0,heart:0,slain:0,cull:0,ward:0});
 const has=(p,id)=>p?.items?.includes('arena_'+id),active=(m,p,k)=>!!p&&state(p).buff[k]?.end>m.t;
 const ready=(m,p,k,cd)=>{const s=state(p);if((s.cd[k]||0)>m.t)return false;s.cd[k]=m.t+cd;return true;};
 const stat=(p,k)=>p?.itemStats160?.[k]||0,baseAD=(m,p)=>{const b=m.base149k(p);return (b.ad||0)+(b.adPer||0)*(p.level-1);},bonusAD=(m,p)=>Math.max(0,p.ad-baseAD(m,p)),bonusHP=(m,p)=>Math.max(0,p.maxHp-(m.base149k(p).hp||0)-(m.base149k(p).hpPer||0)*(p.level-1)),bonusMP=(m,p)=>Math.max(0,p.maxMp-(m.base149k(p).mp||0)-(m.base149k(p).mpPer||0)*(p.level-1));
 const buff=(m,p,k,d,data={})=>{state(p).buff[k]={end:m.t+d,...data};};
 const wrapPending=(m,old,c)=>{for(const task of m.pending13||[])if(!old.has(task)&&typeof task.run==='function'&&!task.itemWrapped160){const run=task.run;task.itemWrapped160=true;task.run=function(...a){const save=m.basicItem160,seen=new Set(m.pending13||[]);m.basicItem160=c;try{return run.apply(this,a);}finally{wrapPending(m,seen,c);m.basicItem160=save;}};}};
 P.items160=function(p){if(!hero(p))return {list:[],fx:{}};const sig=p.items.join('|');if(p.itemCache160?.sig===sig)return p.itemCache160;const list=p.items.map(id=>this.c.items.find(i=>i.id===id)).filter(Boolean),fx={};for(const i of list)for(const[k,v]of Object.entries(i.effects160||{}))if(k!=='text')fx[k]=typeof v==='number'?Math.max(fx[k]||0,v):v;return p.itemCache160={sig,list,fx};};
 P.stats=function(p){const oldMax=p.maxHp,out=O.stats.call(this,p);if(!hero(p)||!this.c.shop160)return out;const s=state(p),{list,fx}=this.items160(p),v={};for(const i of list)for(const k of ['msPct','lifesteal','omni','tenacity','hpRegen','mpRegen','healPower','lethality','armorPen','magicPen','magicPenPct'])v[k]=(v[k]||0)+(i[k]||0);v.omni=(v.omni||0)+(fx.omni||0);v.armorPen=cl(v.armorPen||0,0,.65);v.magicPenPct=cl(v.magicPenPct||0,0,.65);p.itemStats160=v;
  const t=this.t,ba=baseAD(this,p),originalHp=p.maxHp,level=cl((p.level-1)/17,0,1);p.maxHp+=s.heart||0;
  if(fx.manaflow)p.maxMp+=s.mana;if(fx.roa){p.maxHp+=s.roa*10;p.maxMp+=s.roa*30;p.ap+=s.roa*3;}
  if(fx.winter)p.maxHp+=bonusMP(this,p)*.08;if(fx.warmog)p.maxHp+=list.reduce((n,i)=>n+(i.hp||0),0)*.12;
  if(active(this,p,'protoplasm'))p.maxHp+=200;if(active(this,p,'ironElixir'))p.maxHp+=300;
  if(fx.overlord)p.ad+=bonusHP(this,p)*.02;if(fx.sterak)p.ad+=ba*.45;if(fx.manamune)p.ad+=p.maxMp*.02;
  if(fx.seal)p.ap+=s.glory*(fx.seal===2?5:4);if(fx.rift)p.ap+=bonusHP(this,p)*.02;if(fx.archangel)p.ap+=bonusMP(this,p)*(fx.archangel===2?.02:.01);if(fx.dawncore){p.ap+=(v.mpRegen||0)*10;v.healPower=(v.healPower||0)+(v.mpRegen||0)*.02;}
  if(active(this,p,'water')){p.ap+=40;p.haste+=15;}if(active(this,p,'artsElixir'))p.ap+=50;if(active(this,p,'wrathElixir')){p.ad+=30;v.lifesteal=(v.lifesteal||0)+.12;}if(active(this,p,'hubris'))p.ad+=15+2*s.slain;
  if(fx.blackfire)p.ap*=1+.04*(s.burning||0);if(fx.deathcap)p.ap*=1+fx.deathcap;if(fx.overlord)p.ad*=1+.12*(1-cl((p.hp||p.maxHp)/p.maxHp,0,1));
  if(fx.hunger)p.haste+=5+.1*bonusAD(this,p);if(fx.verdant)p.mr+=Math.min(5,s.verdant||0);if(fx.force&&active(this,p,'force')&&(s.buff.force.n||0)>=8){p.mr+=70;v.msPct=(v.msPct||0)+.08;}
  if(fx.jaksho&&s.combatStart&&t-s.combatStart>=5&&t-(p.lastHit||-99)<8){const b=this.base149k(p);p.armor+=Math.max(0,p.armor-(b.armor||0)-(b.armorPer||0)*(p.level-1))*.3;p.mr+=Math.max(0,p.mr-(b.mr||0)-(b.mrPer||0)*(p.level-1))*.3;}
  let asp=0;if(active(this,p,'guinsoo'))asp+=.08*s.buff.guinsoo.n;if(active(this,p,'ardent'))asp+=.25;if(active(this,p,'pipesAura'))asp+=s.buff.pipesAura.rate;if(active(this,p,'hexplate')){asp+=.3;v.msPct=(v.msPct||0)+.15;}if(active(this,p,'yuntal'))asp+=.3;if(active(this,p,'fiend'))asp+=.5;
  if(fx.glutton)v.omni+=Math.min(10,s.slain)*.006;if(active(this,p,'hunger'))v.omni+=.15;if(active(this,p,'maw'))v.omni+=.1;if(fx.rift&&s.combatStart&&t-s.combatStart>=4&&t-(p.lastHit||-99)<8)v.omni+=this.baseRange149k(p)>9?.06:.08;
  if(fx.terminus&&active(this,p,'terminus')){const n=s.buff.terminus.n,def=Math.ceil(n/2);p.armor+=def*(5+level*10/3);p.mr+=def*(5+level*10/3);v.armorPen=cl(v.armorPen+Math.floor(n/2)*.1,0,.65);v.magicPenPct=cl(v.magicPenPct+Math.floor(n/2)*.1,0,.65);}
  if(active(this,p,'move'))v.msPct=(v.msPct||0)+s.buff.move.rate;if(active(this,p,'flatMove'))p.speed+=s.buff.flatMove.n;if(fx.deadman)p.speed+=2.2*(s.energy||0)/100;if(fx.ghostblade&&t-(p.lastHit||-99)>=8)p.speed+=1.1;if(fx.seal===2&&s.glory>=10)v.msPct=(v.msPct||0)+.1;
  if(active(this,p,'protoplasm')){v.msPct=(v.msPct||0)+.1;v.tenacity=(v.tenacity||0)+.25;}if(active(this,p,'ironElixir'))v.tenacity=(v.tenacity||0)+.25;
  if(this.players?.some(q=>q!==p&&q.alive&&q.team!==p.team&&has(q,3110)&&near(p,q,14)))asp-=.2;
  p.as=cl(p.as*(1+asp),.25,3);p.atkCd=1/p.as;p.speed=cl(p.speed*(1+(v.msPct||0)),0,this.balance.moveCap||28);if(active(this,p,'optics'))p.range+=3.4;if(fx.energized==='rfc'&&s.energy>=100)p.range+=3.4;p.critDamage=2+(fx.critBonus||0);
  /* Mon3tr170 removes the legacy maximum-life to attack conversion. */
  if(Number.isFinite(oldMax)&&p.hp>p.maxHp)p.hp=p.maxHp;return out;
 };
 P.itemIncoming160=function(p,u,n,trueDmg){if(trueDmg)return n;const fx=this.items160(u).fx,c=this.basicItem160,basic=c?.from===p?.id&&c.primary===u.id&&!this.itemProcDepth160;if(basic){n*=1-(fx.basicReduction||0);if(fx.warden)n=Math.max(n*.8,n-(5+u.maxHp*.0035));}if(this.critContext1517?.critical&&this.critContext1517.currentHit)n*=1-(fx.critReduction||0);return n;};
 P.equipmentResist160=function(p,u,magic){let r=(magic?u.mr:u.armor)||0;if(building(u))return r;const v=p.itemStats160||{},s=state(u);if(magic){if(s.bloodEnd>this.t)r*=1-.05*(s.bloodStacks||0);if(active(this,u,'malignance'))r-=10;r*=1-(v.magicPenPct||0);r-=v.magicPen||0;}else{if(s.cleaveEnd>this.t)r*=1-.06*(s.cleaveStacks||0);r*=1-(v.armorPen||0);r-=v.lethality||0;}return Math.max(0,r);};
 P.itemProc160=function(p,u,n,magic=false,trueDmg=false){if(!u?.alive||n<=0)return;const prev=this.itemProcDepth160||0,crit=this.critContext1517,extra=this.extra23;this.itemProcDepth160=prev+1;this.critContext1517=null;this.extra23=true;try{return this.damage(p,u,n,magic,trueDmg,3,true);}finally{this.itemProcDepth160=prev;this.critContext1517=crit;this.extra23=extra;}};
 P.itemShield160=function(p,u,n,t=3,magic=false){if(!u.alive||n<=0)return;const receiver=this.items160(u).fx,source=this.items160(p).fx,rate=1+this.itemHealPower160(p);n=this.shieldAmountFang1511(u,n*rate*(1+(receiver.spirit||0)));if(magic){state(u).magicShield={n:Math.max(n,state(u).magicShield?.n||0),end:this.t+t};}else {u.shield=Math.max(u.shield||0,n);u.buffs.shield={t};}this.itemSupport160(p,u,n,true);this.emit({type:'equipment160',kind:'shield',from:p.id,to:u.id,x:u.x,z:u.z,n:Math.round(n),duration:t});};
 P.itemHealPower160=function(p){if(!hero(p))return 0;let n=stat(p,'healPower');if(this.items160(p).fx.circlet)n+=.08+.00005*bonusMP(this,p);if(active(this,p,'actualize'))n+=.15+.00005*bonusMP(this,p);return n;};
 P.heal=function(u,n,source=u,kind='ability',...a){if(!u?.alive||n<=0)return 0;const fx=this.items160(u).fx,s=state(u),ability=!['fountain','itemRegen','itemChain'].includes(kind);if(kind!=='fountain')n*=1+(fx.spirit||0);if(ability)n*=1+this.itemHealPower160(source);if((s.grievous||0)>this.t)n*=.6;const wanted=n,out=O.heal.call(this,u,n,source,kind,...a)||0;if(out>0&&ability)this.itemSupport160(source,u,out,false);if(kind==='lifesteal'&&fx.bloodshield){const excess=wanted-out;if(excess>0)this.itemShield160(u,u,Math.min(165+150*(u.level-1)/17,(u.shield||0)+excess),8);}return out;};
 P.shield23=function(p,u,n,t){const fx=this.items160(u).fx,out=O.shield23.call(this,p,u,n*(1+this.itemHealPower160(p))*(1+(fx.spirit||0)),t);this.itemSupport160(p,u,n,true);return out;};
 P.itemSupport160=function(p,u,n,shield){if(!hero(p)||!hero(u)||p===u||n<=0||this.supportProc160)return;const fx=this.items160(p).fx;this.supportProc160=true;try{if(fx.ardent){buff(this,p,'ardent',6);buff(this,u,'ardent',6);}if(fx.water){buff(this,p,'water',6);buff(this,u,'water',6);}if(fx.dream&&ready(this,p,'dream',8))buff(this,u,'dream',8,{n:80,attack:50});if(fx.helia&&!shield&&state(p).helia>0){const h=state(p).helia;state(p).helia=0;this.heal(u,h,p,'itemChain');}if(fx.moonstone){const q=this.friends(p,14).filter(q=>q!==u).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(q){if(shield)this.itemShield160(p,q,n*.35,3);else this.heal(q,n*.3,p,'itemChain');}}if(fx.manaflow)this.itemMana160(p,true);}finally{this.supportProc160=false;}};
 P.itemMana160=function(p,isHero){const s=state(p);if(!ready(this,p,'manaflow',3)||s.mana>=360)return;s.mana=Math.min(360,s.mana+(isHero?8:4));if(s.mana===360){const pairs={3003:3040,3004:3042,3119:3121};for(const[k,v]of Object.entries(pairs))if(has(p,k)){p.items[p.items.indexOf('arena_'+k)]='arena_'+v;s.mana=0;this.emit({type:'equipment160',kind:'evolve',from:p.id,x:p.x,z:p.z,item:'arena_'+v});break;}}this.stats(p);};
 P.itemBurn160=function(p,u,key,duration,dps){this.burns160||(this.burns160=new Map);const id=p.id+'|'+u.id+'|'+key;let b=this.burns160.get(id);if(!b){b={p:p.id,u:u.id,key,next:this.t+1};this.burns160.set(id,b);}if(key==='debt'){const left=b.remaining||0;b.remaining=left+dps*duration;b.n=b.remaining/3;b.ticks=3;b.next=this.t+1;}else b.n=dps;b.end=this.t+duration;};
 P.itemSlow160=function(u,pct,t){u.slow=Math.max(u.slow||0,t);u.slowPct23=Math.max(u.slowPct23||0,pct);};
 P.itemControl160=function(p,u){if(!hero(p)||!hero(u)||p.team===u.team)return;const fx=this.items160(p).fx;if(fx.pipes){buff(this,p,'flatMove',8,{n:1.1});for(const q of this.friends(p,14))buff(this,q,'pipesAura',4,{rate:this.baseRange149k(p)>9?.2:.3});}if(fx.winter===2&&ready(this,p,'winter',8))this.itemShield160(p,p,(100+.045*p.mp)*(this.enemies(p,10).filter(hero).length>1?1.8:1),3);if(fx.sleigh&&ready(this,p,'sleigh',20))for(const q of [p,...this.friends(p,14).filter(q=>q!==p).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,1)]){this.heal(q,100,p);buff(this,q,'move',3,{rate:.2});}if(fx.imperial&&ready(this,p,'imperial-'+u.id,9))state(u).imperial={from:p.id,end:this.t+4};};
 P.control23=function(u,k,t){const last=state(u),source=this.damageSource160||(this.t-(last.lastDamageAt||-99)<.5?this.players.find(p=>p.id===last.lastDamageOwner):null);if(source&&hero(u))this.itemControl160(source,u);const tenacity=cl(stat(u,'tenacity'),0,.6);return O.control23.call(this,u,k,t*(1-tenacity));};
 P.itemLethal160=function(u){if(!hero(u)||!has(u,3026)||u.hp>0||!ready(this,u,'revive',300))return false;u.hp=1;state(u).stasis=this.t+4;state(u).reviving=true;u.input={x:0,z:0};u.dest=null;u.target=null;u.attackUntil=0;u.stun=4;u.anim='die';this.emit({type:'equipment160',kind:'revive',from:u.id,x:u.x,z:u.z,duration:4});return true;};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false){if(!u?.alive||!p||n<=0)return;const us=state(u),ps=state(p),fx=this.items160(p).fx,ufx=this.items160(u).fx,proc=!!this.itemProcDepth160,basic=this.basicItem160?.from===p.id&&this.basicItem160.primary===u.id&&slot!==3&&!proc,both=hero(p)&&hero(u),spell=slot!==null&&slot!==3&&!proc;
  if(us.stasis>this.t)return;if(u.alive)us.rewardedDeath=false;
  if(ufx.spellshield&&spell&&both&&ready(this,u,'spellshield',40)){this.emit({type:'equipment160',kind:'spellblock',from:u.id,x:u.x,z:u.z});return;}
  if(!proc&&hero(p)&&!building(u)){
   if(fx.overlord){}if(fx.haunting||fx.liandry)n*=1+Math.min(.06,Math.max(0,this.t-(ps.combatStart||this.t))*.02);if(fx.rift&&ps.combatStart&&this.t-ps.combatStart>=4)n*=1.08;
   if(fx.optics&&basic)n*=1+Math.min(.1,dist(p,u)/17*.1);if(active(this,p,'actualize')&&spell)n*=1.15+.00005*bonusMP(this,p);if(fx.shojin&&spell&&active(this,p,'shojin'))n*=1+.03*ps.buff.shojin.n;
   if(fx.horizon&&us.horizon?.from===p.id&&us.horizon.end>this.t)n*=1.1;if(active(this,u,'bloodsong'))n*=1.05;
   if(fx.shadowflame&&(magic||trueDmg)&&u.hp/u.maxHp<.4){n*=1.2;this.magicCrit160=true;}
   if(magic&&this.players.some(q=>q.alive&&q.team===p.team&&has(q,8020)&&near(q,u,14)))n*=1.12;
  }

  if(both&&!proc){us.lastDamageOwner=p.id;us.lastDamageAt=this.t;if(ufx.spellshield&&us.cd.spellshield>this.t)us.cd.spellshield=this.t+40;}
  if(both){ps.combatStart=ps.combatStart||this.t;us.combatStart=us.combatStart||this.t;ps.lastCombat=us.lastCombat=this.t;}
  if(ufx.celestial&&both&&!proc&&ready(this,u,'celestial',20))buff(this,u,'celestial',3);if(!trueDmg&&active(this,u,'celestial'))n*=.75;if(active(this,u,'dream')){n=Math.max(0,n-(us.buff.dream.n||0));us.buff.dream.n=0;}
  if(hero(u)&&u.hp-n*(trueDmg?1:100/(100+this.equipmentResist160(p,u,magic)))<u.maxHp*.3){
   if(ufx.protoplasm&&ready(this,u,'protoplasm',90)){buff(this,u,'protoplasm',5,{heal:(200+200*(u.level-1)/17+2.5*u.armor+2.5*u.mr)/5});this.stats(u);}
   if(ufx.sterak&&ready(this,u,'lifeline',90))this.itemShield160(u,u,bonusHP(this,u)*.45,4.5);if(ufx.shieldbow&&ready(this,u,'lifeline',90))this.itemShield160(u,u,400+300*(u.level-1)/17,3);
   if(ufx.archangel===2&&ready(this,u,'lifeline',90))this.itemShield160(u,u,200+.2*u.mp,3);if(ufx.maw&&magic&&ready(this,u,'lifeline',90)){this.itemShield160(u,u,ufx.maw===2?200+1.5*bonusAD(this,u):150+.6*bonusAD(this,u),3,true);if(ufx.maw===2)buff(this,u,'maw',8);}
  }
  if(!trueDmg&&magic&&us.magicShield?.end>this.t){const factor=100/(100+this.equipmentResist160(p,u,true)),absorb=Math.min(n*factor,us.magicShield.n);us.magicShield.n-=absorb;this.trainingShield176?.(p,u,absorb);n=Math.max(0,n-absorb/factor);}
  if(ufx.deathsdance&&!proc&&both&&!trueDmg){const share=this.baseRange149k(u)>9?.1:.3;this.itemBurn160(p,u,'debt',3,n*share/3*100/(100+this.equipmentResist160(p,u,magic)));n*=1-share;}
  const prevSource=this.damageSource160,prevKind=this.damageKind160,critFlag=this.magicCrit160;this.damageSource160=p;this.damageKind160=trueDmg?'true':magic?'arts':'physical';this.magicCrit160=false;if(!proc&&hero(u)){const guard=this.players.find(q=>q.alive&&q!==u&&q.team===u.team&&has(q,3109)&&state(q).partner===u.id&&near(q,u,20));if(guard){const share=n*.14;n-=share;this.itemProc160(p,guard,share,magic,trueDmg);}}
  const seq=this.eventSeq,beforeHP=u.hp,beforeShield=u.shield||0;let out;try{out=O.damage.call(this,p,u,n,magic,trueDmg,slot,fixed);}finally{this.damageSource160=prevSource;this.damageKind160=prevKind;}
  const hits=this.events.filter(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id);for(const e of hits){e.damageType160=trueDmg?'true':magic?'arts':'physical';if(critFlag)e.critical160=true;e.n=Math.min(e.n,Math.ceil(beforeHP));}const actual=hits.reduce((a,e)=>a+Math.max(0,e.n||0),0),landed=actual>0||(u.shield||0)<beforeShield;
  if(!landed)return out;
  if(!proc&&hero(p)){
   if(fx.grievous&&(fx.grievous==='magic'?magic:!magic&&!trueDmg))us.grievous=this.t+3;
   if(fx.cleaver&&!magic&&!trueDmg){us.cleaveStacks=us.cleaveEnd>this.t?Math.min(5,(us.cleaveStacks||0)+1):1;us.cleaveEnd=this.t+6;buff(this,p,'flatMove',2,{n:1.1});}
   if(fx.bloodletter&&magic){us.bloodStacks=us.bloodEnd>this.t?Math.min(6,(us.bloodStacks||0)+1):1;us.bloodEnd=this.t+6;}
   if(fx.serpent&&u.shield>0){const rate=this.baseRange149k(p)>9?.35:.5;if(!(us.serpentEnd>this.t))u.shield*=1-rate;us.serpentEnd=this.t+3;us.serpentRate=rate;}
   if(fx.manaflow)this.itemMana160(p,hero(u));if(fx.helia&&both)ps.helia=Math.min(200,(ps.helia||0)+actual*.3);
   if(stat(p,'omni')>0)this.heal(p,actual*stat(p,'omni'),p,'lifesteal');if(basic&&stat(p,'lifesteal')>0)this.heal(p,actual*stat(p,'lifesteal'),p,'lifesteal');
   if(fx.support===1&&both)this.supportQuest160(p);if(fx.alternator&&both&&ready(this,p,'alternator',40))this.itemProc160(p,u,50,true);
   if(fx.eclipse&&both){if(ps.eclipse?.target===u.id&&ps.eclipse.end>this.t&&ready(this,p,'eclipse',6)){this.itemProc160(p,u,u.maxHp*(this.baseRange149k(p)>9?.04:.06));this.itemShield160(p,p,160+.4*bonusAD(this,p),2);ps.eclipse=null;}else ps.eclipse={target:u.id,end:this.t+2};}
   if(fx.horizon&&spell&&both&&dist(p,u)>=10){us.horizon={from:p.id,end:this.t+6};u.revealed=u.revealed||{};u.revealed[p.team]=this.t+6;}
   if(fx.cosmic&&magic&&both)buff(this,p,'flatMove',4,{n:1.1});
   if(fx.stormsurge&&both){const key='surge'+u.id;if(!ps[key]||ps[key].end<this.t)ps[key]={n:0,end:this.t+2};ps[key].n+=actual;if(ps[key].n>=u.maxHp*.25&&ready(this,p,'stormsurge',30)){const pt={x:u.x,z:u.z},actor201=this.kaltsitUnwrap201?.(p)||p,victim201=this.kaltsitUnwrap201?.(u)||u;this.pending13.push({at:this.t+2,run:()=>{if(victim201.alive)this.itemProc160(actor201,victim201,125+.1*actor201.ap,true);else {if(!victim201.trainingDummy176)actor201.gold+=30;for(const v of this.enemies(actor201,6,pt,true))this.itemProc160(actor201,v,125+.1*actor201.ap,true);}}});}}
   if(spell&&!building(u))this.itemSpellHit160(p,u,slot,magic);
   if(basic){if(active(this,p,'fiend')&&this.basicItem160.naturalCrit)this.itemProc160(p,u,p.ad*.15,false,true);const c=this.basicItem160;if(!c.done.has(u.id)){c.done.add(u.id);this.itemOnhit160(p,u);}}
   for(const q of this.players)if(q.alive&&q!==p&&q.team===p.team&&has(q,3109)&&state(q).partner===p.id&&near(q,p,20)&&hero(u))this.heal(q,actual*.12,p);
   if(fx.collector&&u.alive&&!building(u)&&u.hp/u.maxHp<.05)this.itemProc160(p,u,u.hp+1,false,true);
  }
  if(hero(u)){if(ufx.thorns&&basic){ps.grievous=this.t+3;this.itemProc160(u,p,(20+.1*u.armor)*ufx.thorns,true);}if(ufx.force&&magic){const n=active(this,u,'force')?us.buff.force.n:0;buff(this,u,'force',7,{n:Math.min(8,n+1)});}if((ufx.starterTank||ufx.regenCombat)&&hero(p))buff(this,u,'hurtRegen',ufx.regenCombat?10:8,{n:ufx.regenCombat?5:3});if(ufx.eternity)u.mp=Math.min(u.maxMp,u.mp+actual*.1);if(ufx.vow&&us.partner&&this.players.some(q=>q.id===us.partner&&q.alive)&&!proc){} }
  if(us.imperial?.end>this.t&&us.imperial.from!==p.id&&p.team===this.players.find(q=>q.id===us.imperial.from)?.team){const owner=this.players.find(q=>q.id===us.imperial.from);us.imperial=null;this.itemProc160(owner,u,u.hp*.08,true);buff(this,p,'move',2,{rate:.25});buff(this,owner,'move',2,{rate:.25});}
  if(!u.alive&&beforeHP>0&&!us.rewardedDeath){us.rewardedDeath=true;this.itemKill160(p,u);}
  return out;
 };

 /* KALTSIT201_EQUIPMENT_BRIDGE */
 P.kaltsitBasicGear201=function(p){const s=state(p),fiend=active(this,p,'fiend'),chance=p.critChance||0,result={chance:fiend?1:chance,multiplier:(p.critDamage||2)*(fiend?.8:1),naturalCrit:Math.random()<chance};if(fiend&&--s.buff.fiend.n<=0)s.buff.fiend.end=0;return result;};
 P.kaltsitSkillCan201=function(p,mana){return !active(this,p,'actualize')||p.mp>=mana*2;};
 P.kaltsitSkillEffects201=function(p,i,mp,cd){const s=state(p),fx=this.items160(p).fx;if(fx.spellblade)s.spellbladeEnd=this.t+10;if(fx.eternity)this.heal(p,Math.min(40,Math.max(0,mp-p.mp)*.2),p);if(active(this,p,'actualize'))p.mp=Math.max(0,p.mp-Math.max(0,mp-p.mp));if(fx.shojin&&i<2&&p.skillCd[i]>cd)p.skillCd[i]*=(100+p.haste)/(115+p.haste);if(i===2){if(fx.ultHaste&&p.skillCd[2]>cd)p.skillCd[2]*=(100+p.haste)/(100+p.haste+fx.ultHaste);if(fx.hexplate&&ready(this,p,'hexplate',30))buff(this,p,'hexplate',8);if(fx.fiend&&ready(this,p,'fiend',45))buff(this,p,'fiend',8,{n:3});if(fx.zeke&&ready(this,p,'zeke',45))buff(this,p,'zeke',5);}this.stats(p);};
 const kaltsitLowerDamage201=O.damage;O.damage=function(p,u,...a){return kaltsitLowerDamage201.call(this,this.kaltsitUnwrap201?.(p)||p,this.kaltsitUnwrap201?.(u)||u,...a);};
 const kaltsitItemDamage201=P.damage;P.damage=function(...a){return this.kaltsitEquipmentDispatch201?this.kaltsitEquipmentDispatch201(kaltsitItemDamage201,a):kaltsitItemDamage201.apply(this,a);};
 P.itemSpellHit160=function(p,u,slot,magic){const fx=this.items160(p).fx,s=state(p);if(fx.liandry)this.itemBurn160(p,u,'liandry',3,Math.min(u.kind==='camp'||u.kind==='crab'?50:Infinity,u.maxHp*.02));if(fx.blackfire)this.itemBurn160(p,u,'blackfire',3,10+.04*p.ap);else if(fx.ashes)this.itemBurn160(p,u,'ashes',3,10+(u.team==='N'?20:0));if(fx.rylai){this.itemSlow160(u,.3,1);this.itemControl160(p,u);}if(fx.grudge&&!magic&&u.hp<u.maxHp*.5){this.itemSlow160(u,.3,1);this.itemControl160(p,u);}if((u.stun>0||u.root23>0||u.slow>0)&&hero(u))this.itemControl160(p,u);if(fx.shojin){const n=active(this,p,'shojin')?s.buff.shojin.n:0;buff(this,p,'shojin',6,{n:Math.min(4,n+1)});}if(fx.breaker&&(hero(u)||u.boss23)&&ready(this,p,'breaker',3))this.itemProc160(p,u,30+1.5*stat(p,'lethality'),false,true);if(fx.manamune===2&&hero(u)&&ready(this,p,'manamune-'+u.id,.5))this.itemProc160(p,u,p.maxMp*.03);if(fx.luden&&ready(this,p,'luden',10)){const pool=[u,...this.enemies(p,8,u,true).filter(v=>v!==u&&!building(v))].slice(0,6);for(let i=0;i<6;i++)this.itemProc160(p,pool[i%pool.length],(60+.04*p.ap)*(i>=pool.length?.2:1),true);this.emit({type:'equipment160',kind:'chain',from:p.id,to:u.id,x:u.x,z:u.z});}if(fx.zazzak&&hero(u)&&ready(this,p,'zazzak',10))for(const v of this.enemies(p,4,u,true))this.itemProc160(p,v,10+.2*p.ap+u.maxHp*.03,true);if(fx.malignance&&slot===2&&hero(u)&&ready(this,p,'malignance-'+u.id,3)){this.fields160||(this.fields160=[]);this.fields160.push({kind:'malignance',from:p.id,x:u.x,z:u.z,r:4,end:this.t+3,next:this.t});}};
 P.itemOnhit160=function(p,u,repeat=false){if(!u?.alive)return;const {fx}=this.items160(p),s=state(p),ranged=this.baseRange149k(p)>9,monster=u.team==='N',ba=baseAD(this,p),bonus=bonusAD(this,p),lev=(p.level-1)/17;
  if(fx.onhitFlat)this.itemProc160(p,u,fx.onhitFlat);if(fx.nashor)this.itemProc160(p,u,15+.15*p.ap,true);if(fx.wits)this.itemProc160(p,u,40+40*lev,true);if(fx.guinsoo)this.itemProc160(p,u,30,true);if(fx.terminus)this.itemProc160(p,u,30,true);if(active(this,p,'ardent'))this.itemProc160(p,u,20,true);if(fx.quiver&&(monster||u.kind==='minion'))this.itemProc160(p,u,20);if((fx.starterTank||fx.doranRing)&&u.kind==='minion')this.itemProc160(p,u,5);if(fx.bork&&!building(u))this.itemProc160(p,u,Math.min(monster?100:Infinity,u.hp*(ranged?.05:.08)));if(fx.manamune===2&&hero(u))this.itemProc160(p,u,p.maxMp*.012);
  if(repeat)return;s.shots++;s.energy=Math.min(100,(s.energy||0)+10);if(fx.cull)this.heal(p,3,p,'itemRegen');if(fx.essence)p.mp=Math.min(p.maxMp,p.mp+15+.1*p.ad);if(fx.phantom)buff(this,p,'move',3,{rate:.08});if(fx.yuntal){if(hero(u)&&ready(this,p,'yuntal',30))buff(this,p,'yuntal',6);s.cd.yuntal=Math.max(this.t,(s.cd.yuntal||0)-(this.critContext1517?.critical?2:1));}if(fx.guinsoo){const n=active(this,p,'guinsoo')?s.buff.guinsoo.n:0;buff(this,p,'guinsoo',3,{n:Math.min(4,n+1)});if(n>=4&&s.shots%3===0)this.itemOnhit160(p,u,true);}if(fx.terminus){const n=active(this,p,'terminus')?s.buff.terminus.n:0;buff(this,p,'terminus',5,{n:Math.min(6,n+1)});}if(fx.navori){p.skillCd[0]*=.85;p.skillCd[1]*=.85;}
  if(fx.kraken&&s.shots%3===0)this.itemProc160(p,u,(150+100*lev)*(1+.5*(1-u.hp/u.maxHp)));if(fx.bork&&hero(u)&&s.shots%3===0&&ready(this,p,'bork',15)){this.itemSlow160(u,.3,1);this.itemControl160(p,u);}if(fx.slingshot&&ready(this,p,'slingshot',40))this.itemProc160(p,u,40,true);
  if(fx.spellblade&&s.spellbladeEnd>this.t&&ready(this,p,'spellblade',1.5)){s.spellbladeEnd=0;const k=fx.spellblade,n=k==='trinity'?ba*2:k==='lich'?ba*.75+p.ap*.4:k==='iceborn'?ba*1.5:k==='dusk'?ba+.1*p.ap:ba;this.itemProc160(p,u,n,['lich','dusk'].includes(k));if(k==='trinity')buff(this,p,'flatMove',2,{n:1.1});if(k==='dusk')this.itemOnhit160(p,u,true);if(k==='bloodsong')buff(this,u,'bloodsong',6);if(k==='iceborn'){this.fields160||(this.fields160=[]);this.fields160.push({kind:'iceborn',from:p.id,x:u.x,z:u.z,r:4,end:this.t+2,next:this.t});}}
  if(fx.sundered&&hero(u)&&ready(this,p,'sundered-'+u.id,8)){this.itemProc160(p,u,p.ad*.5);this.heal(p,ba*1.2+(p.maxHp-p.hp)*.06,p);}
  if(fx.heartsteel&&hero(u)&&this.t-(s.targets['heartNear'+u.id]??this.t)>=3&&ready(this,p,'heart-'+u.id,30)){const n=70+p.maxHp*.06;this.itemProc160(p,u,n);s.heart+=n*.1;this.stats(p);}
  if(fx.hull&&s.shots%5===0)this.itemProc160(p,u,(ba*1.2+p.maxHp*.05)*(building(u)?2:1));
  if(fx.cleave){if(fx.cleave==='titanic')this.itemProc160(p,u,p.maxHp*.01);for(const v of this.enemies(p,4,u,true).filter(v=>v!==u&&!building(v)))this.itemProc160(p,v,fx.cleave==='titanic'?p.maxHp*.03:p.ad*(fx.cleave==='ravenous'?.4:.2));}
  if(active(this,p,'titanic')){s.buff.titanic.end=0;this.itemProc160(p,u,p.maxHp*.06);}
  if(fx.hurricane&&ranged&&!building(u))for(const v of this.enemies(p,p.range+1).filter(v=>v!==u&&!building(v)).slice(0,2)){this.itemProc160(p,v,p.ad*.4);this.itemOnhit160(p,v,true);this.emit({type:'equipment160',kind:'bolt',from:p.id,to:v.id,x:v.x,z:v.z,ox:p.x,oz:p.z});}
  if(fx.statikk&&s.shots%3===0){for(const v of [u,...this.enemies(p,8,u,true).filter(v=>v!==u&&!building(v))].slice(0,5))this.itemProc160(p,v,60,true);this.emit({type:'equipment160',kind:'chain',from:p.id,to:u.id,x:u.x,z:u.z});}
  if((fx.energized||fx.deadman)&&s.energy>=100){s.energy=0;this.itemProc160(p,u,fx.energized==='rfc'?40:100,['rfc','stormrazor'].includes(fx.energized));if(fx.energized==='voltaic')this.itemSlow160(u,.99,.5);if(fx.deadman)this.itemSlow160(u,.5,1);if(fx.energized==='stormrazor')buff(this,p,'move',1.5,{rate:.45});}
  if(active(this,p,'dream')&&s.buff.dream.attack){this.itemProc160(p,u,s.buff.dream.attack,true);s.buff.dream.attack=0;}
  if(fx.breaker&&s.breakerEnd>this.t&&(building(u)||u.boss23)){s.breakerEnd=0;this.itemBurn160(p,u,'breaker',3,(300+25*stat(p,'lethality'))/3);}
  if(fx.jungle===1&&s.jungle>=20&&hero(u)&&ready(this,p,'jungleFire',10)){this.itemBurn160(p,u,'jungleFire',3,u.maxHp*.01);this.itemSlow160(u,.3,1);}
 };
 P.supportQuest160=function(p){const s=state(p);if(s.quest>=1000||s.tributes<=0)return;const ally=this.friends(p,16).filter(q=>q!==p).sort((a,b)=>dist(a,p)-dist(b,p))[0];if(!ally)return;s.tributes--;s.quest+=20;p.gold+=20;ally.gold+=20;for(const n of [500,1000])if(s.quest>=n){const id=n===500?3865:3866,to=n===500?3866:3867;if(has(p,id))p.items[p.items.indexOf('arena_'+id)]='arena_'+to;}this.stats(p);};
 P.itemKill160=function(p,u){const owner=(u.kind==='hero'?this.creditedHero170(p,u):this.costOwner149g?.(p))||p;if(!hero(owner)||u.noBounty149f||u.chess23)return;const s=state(owner),fx=this.items160(owner).fx;if(u.kind==='minion'){if(fx.cull&&s.cull<100){s.cull++;owner.gold++;if(s.cull===100)owner.gold+=350;}if(fx.support===1)this.supportQuest160(owner);}if(['minion','camp','crab'].includes(u.kind)&&fx.verdant)s.verdant=(s.verdant||0)+1;if(u.team==='N'&&fx.jungle){s.jungle++;this.heal(owner,owner.maxHp*.08,owner);if(fx.jungle===2&&s.jungle>=20)buff(this,owner,'move',3,{rate:.2});s.cd.jungleFire=0;}
  if(fx.radiance&&!this.itemProcDepth160)for(const q of this.enemies(owner,4,u,true))this.itemProc160(owner,q,20+owner.maxHp*.035,true);
  if(hero(u)){const participants=this.players.filter(q=>q.team===owner.team&&(q===owner||this.t-(u.deathCredit170?.damageBy?.[q.id]??u.damageBy?.[q.id]??-99)<10));for(const q of participants){const qs=state(q),qfx=this.items160(q).fx;qs.slain++;if(qfx.seal)qs.glory=Math.min(qfx.seal===2?25:10,qs.glory+(q===owner?(qfx.seal===2?4:2):(qfx.seal===2?2:1)));if(qfx.hunger)buff(this,q,'hunger',8);if(qfx.hubris)buff(this,q,'hubris',90);if(qfx.optics)buff(this,q,'optics',8);if(qfx.breaker)qs.breakerEnd=this.t+90;if(qfx.statikk)qs.shots=Math.ceil(qs.shots/3)*3+2;if(qfx.deathsdance){for(const[k,b]of this.burns160||[])if(b.u===q.id&&b.key==='debt')this.burns160.delete(k);this.heal(q,bonusAD(this,q)*.5,q);}if(qfx.cryptbloom&&ready(this,q,'cryptbloom',60))for(const ally of this.friends(q,14))this.heal(ally,50+q.ap*.5,q);if(qfx.axiom){const max=this.c.heroes[q.hero].skills[2]?.cd||60;q.skillCd[2]=Math.max(0,q.skillCd[2]-max*(.1+stat(q,'lethality')*.0015));}this.stats(q);}if(fx.collector)owner.gold+=25;const us=state(u),ufx=this.items160(u).fx;if(ufx.seal)us.glory=Math.max(0,us.glory-(ufx.seal===2?10:5));}
 };
 P.attack=function(p,u,...args){if(state(p).stasis>this.t)return false;const old=this.basicItem160,seen=new Set(this.pending13||[]),c={from:p.id,primary:u?.id,done:new Set,naturalCrit:Math.random()<(p.critChance||0)},s=state(p);this.basicItem160=c;const crit=p.critChance,damage=p.critDamage,fiend=active(this,p,'fiend');if(fiend){p.critChance=1;p.critDamage=(p.critDamage||2)*.8;}const before=p.cd;try{return O.attack.call(this,p,u,...args);}finally{wrapPending(this,seen,c);this.basicItem160=old;p.critChance=crit;p.critDamage=damage;if(fiend&&p.cd>before){if(--s.buff.fiend.n<=0)s.buff.fiend.end=0;}}};
 P.skill=function(p,i,point,...a){if(state(p).stasis>this.t)return false;const s=state(p),fx=this.items160(p).fx,mp=p.mp,cd=p.skillCd?.[i]||0;if(active(this,p,'actualize')&&mp<(this.c.heroes[p.hero].skills[i]?.mana||0)*2)return false;const out=O.skill.call(this,p,i,point,...a);if(out){if(fx.spellblade)s.spellbladeEnd=this.t+10;if(fx.eternity)this.heal(p,Math.min(40,Math.max(0,mp-p.mp)*.2),p);if(active(this,p,'actualize'))p.mp=Math.max(0,p.mp-Math.max(0,mp-p.mp));if(fx.shojin&&i<2&&p.skillCd[i]>cd)p.skillCd[i]*=(100+p.haste)/(115+p.haste);if(i===2){if(fx.ultHaste&&p.skillCd[2]>cd)p.skillCd[2]*=(100+p.haste)/(100+p.haste+fx.ultHaste);if(fx.hexplate&&ready(this,p,'hexplate',30))buff(this,p,'hexplate',8);if(fx.fiend&&ready(this,p,'fiend',45))buff(this,p,'fiend',8,{n:3});if(fx.zeke&&ready(this,p,'zeke',45))buff(this,p,'zeke',5);}this.stats(p);}return out;};
 P.summon=function(p,i,...args){const out=O.summon.call(this,p,i,...args);if(out&&this.items160(p).fx.summonHaste)p.sumCd[i]*=100/(100+this.items160(p).fx.summonHaste);return out;};
 P.itemActive160=function(p,slot,point=p,targetId){if(slot===6)return false;const s=state(p),id=slot===6?s.trinket||null:p.items?.[slot],it=this.c.items.find(i=>i.id===id),fx=it?.effects160,k=fx?.active;if(!k||(!p.alive&&k!=='redemption')||s.stasis>this.t||((p.stun||0)>0&&!['cleanse','mikael'].includes(k))||(s.cd[id]||0)>this.t)return false;const pt=validPoint(point)?point:p,allies=this.friends(p,20),target=this.players.find(q=>q.id===targetId&&q.team===p.team&&q.alive&&near(q,p,20))||allies.sort((a,b)=>dist(a,pt)-dist(b,pt))[0]||p,enemy=this.enemies(p,20,pt).filter(hero).sort((a,b)=>dist(a,pt)-dist(b,pt))[0];if(k==='refill'&&s.refill<=0)return false;if(k==='vow'&&target===p)return false;if(k==='gunblade'&&!enemy)return false;if(k.endsWith('Elixir')&&p.level<9)return false;if(k==='farWard'&&p.level<9)return false;
  s.cd[id]=this.t+(fx.cd||1);if(['ward','controlWard','supportWard','farWard'].includes(k)){const range=k==='farWard'?500:16,l=Math.min(range,dist(p,pt)),d=dist(p,pt)||1,q=this.nav.resolve(p.x+(pt.x-p.x)/d*l,p.z+(pt.z-p.z)/d*l);this.wards160||(this.wards160=[]);const own=this.wards160.filter(w=>w.owner===p.id&&w.kind===k&&!w.dead);if(own.length>=(k==='controlWard'?1:3))own[0].dead=true;this.wards160.push({id:'ward160-'+ ++this.seq,owner:p.id,team:p.team,x:q.x,z:q.z,hp:3,kind:k,end:this.t+(k==='controlWard'?120:k==='farWard'?60:90),r:k==='farWard'?9:12});}
  else if(k==='sweep')buff(this,p,'sweep',10);else if(k==='potion'||k==='refill'){if(k==='refill')s.refill--;buff(this,p,'potion',k==='potion'?15:12,{heal:k==='potion'?8:100/12});}else if(k.endsWith('Elixir')){for(const x of ['ironElixir','artsElixir','wrathElixir'])delete s.buff[x];buff(this,p,k,180);}
  else if(k==='stasis'){s.stasis=this.t+2.5;p.input={x:0,z:0};p.dest=null;p.target=null;p.attackUntil=0;this.cancelRecall(p,'凝滞');if(fx.breaks)p.items[slot]='arena_2421';}
  else if(k==='rally')for(const q of this.friends(p,16))buff(this,q,'move',4,{rate:.3});else if(k==='actualize')buff(this,p,'actualize',8);
  else if(k==='vow')s.partner=target.id;else if(k==='cleanse'||k==='mikael'){const q=k==='cleanse'?p:target;q.stun=0;q.root23=0;q.slow=0;delete q.slowPct23;delete q.air149y;delete q.charm23;if(k==='mikael')this.heal(q,100+150*(p.level-1)/17,p);if(num(id)===3139)buff(this,p,'move',3,{rate:.5});}
  else if(k==='ghostblade')buff(this,p,'move',6,{rate:.2});else if(k==='randuin')for(const u of this.enemies(p,12))this.itemSlow160(u,.7,2);else if(k==='locket')for(const q of this.friends(p,14))this.itemShield160(p,q,290+70*(p.level-1)/17,2.5);
  else if(k==='redemption'){const at={x:pt.x,z:pt.z};this.pending13.push({at:this.t+2.5,run:()=>{for(const q of this.players.filter(q=>q.alive&&near(q,at,8))){if(q.team===p.team)this.heal(q,150+200*(p.level-1)/17,p);else this.itemProc160(p,q,q.maxHp*.1,false,true);}this.emit({type:'equipment160',kind:'healArea',from:p.id,x:at.x,z:at.z,radius:8});}});}
  else if(k==='gunblade'){this.itemProc160(p,enemy,175+.3*p.ap,true);this.itemSlow160(enemy,.4,2);}else if(k==='rocket'){const from={x:p.x,z:p.z},to=JUNGLE6.dash(p,pt,this.nav.s,this.map.halfX);p.x=to.x;p.z=to.z;for(const u of this.enemies(p,12))if(lineDistance(u,from,to)<3)this.itemProc160(p,u,100+.1*p.ap,true);}
  else if(k==='titanic'){buff(this,p,'titanic',8);p.cd=0;}else {let count=0;for(const u of this.enemies(p,7).filter(u=>!building(u))){const old=u.hp;this.itemProc160(p,u,p.ad*(k==='tiamat'?.6:k==='profane'&&u.hp/u.maxHp<.5?1.2:.8));if(k==='ravenous')this.heal(p,Math.max(0,old-u.hp)*.2,p);if(k==='stride'){this.itemSlow160(u,.35,3);if(hero(u))count++;}}if(k==='stride')buff(this,p,'move',3,{rate:count*.1});}
  if(fx.consume)p.items.splice(slot,1);this.stats(p);this.emit({type:'equipment160',kind:k,from:p.id,to:target?.id,x:pt.x,z:pt.z,item:id});return true;
 };
 P.purchase=function(p,id){const it=this.c.items.find(i=>i.id===id);if(!it||it.hidden160)return false;const s=state(p),fx=it.effects160||{};if(fx.trinket){if(!FOUNTAIN18.contains(this.map,p.team,p)&&p.alive||fx.active==='farWard'&&p.level<9)return false;s.trinket=id;return true;}if(it.quest160&&!has(p,3867))return false;if(fx.support&&s.quest>=1000&&!it.quest160)return false;const beforeItems=p.items.slice(),out=O.purchase.call(this,p,id);if(out){if(fx.roa&&!s.roaAt)s.roaAt=this.t;this.stats(p);this.emit({type:'equipment160',kind:'purchase',from:p.id,item:id,x:p.x,z:p.z});}return out;};
 P.itemWardVisible160=function(team,w){if(w.team===team)return true;const normal=w.kind==='controlWard'||w.kind==='farWard';return this.visionSources(team).some(v=>dist(v,w)<=(normal?v.r:v.detectR||0));};
 P.intent=function(id,c){const actor=this.players.find(p=>p.id===id&&!p.bot);if(actor&&c.type==='attack'&&validPoint(c.p)){const ward=(this.wards160||[]).filter(w=>!w.dead&&w.end>this.t&&w.team!==actor.team&&this.itemWardVisible160(actor.team,w)&&dist(w,c.p)<3&&near(actor,w,actor.range)).sort((a,b)=>dist(a,c.p)-dist(b,c.p))[0];if(ward){state(actor).wardTarget=ward.id;state(actor).wardUntil=this.t+6;actor.target=null;actor.attackUntil=0;actor.dest=null;actor.input={x:0,z:0};this.cancelRecall(actor,'攻击侦察探针');return true;}}if(actor&&['attack','move','moveTo','skill','recall'].includes(c.type))state(actor).wardTarget=null;if(c.type==='item160'){const p=this.players.find(q=>q.id===id&&!q.bot);return p&&!this.result&&Number.isInteger(c.slot)&&c.slot>=0&&c.slot<=6?this.itemActive160(p,c.slot,c.p,c.target):false;}const p=this.players.find(q=>q.id===id);if(p&&state(p).stasis>this.t&&['move','moveTo','attack','skill','recall','summon','heal'].includes(c.type))return false;return O.intent.call(this,id,c);};
 P.move=function(p,...a){if(state(p).stasis>this.t)return false;const old=p.slowPct23,fx=this.items160(p).fx;if(p.slow>0&&fx.slowResist)p.slowPct23=(old??.4)*(1-fx.slowResist);try{return O.move.call(this,p,...a);}finally{if(old==null)delete p.slowPct23;else p.slowPct23=old;}};
 P.levelUp=function(p,...a){const before=p.level,out=O.levelUp.call(this,p,...a);if(p.level>before&&this.items160(p).fx.chapter)p.mp=Math.min(p.maxMp,p.mp+p.maxMp*.2*(p.level-before));return out;};
 P.itemSmiteDamage160=function(p){return state(p).jungle>=20?800+35*(p.level-1):JUNGLE6.smiteDamage(p.level,p.items);};
 P.itemSmiteHeal160=function(p){return Math.round(p.maxHp*(state(p).jungle>=20?.12:.08));};
 P.itemUpdate160=function(dt){
  this.itemClock160=(this.itemClock160||0)+dt;if(this.itemClock160<.25)return;const step=this.itemClock160;this.itemClock160=0;
  for(const p of this.kaltsitEquipmentActors201?this.kaltsitEquipmentActors201():this.players){const s=state(p),fx=this.items160(p).fx,life=p.alive,atBase=life&&FOUNTAIN18.contains(this.map,p.team,p);if(s.stasis&&s.stasis<=this.t+1e-7){s.stasis=0;if(s.reviving){s.reviving=false;p.hp=p.maxHp*.5;p.mp=p.maxMp;p.stun=0;p.anim='idle';this.emit({type:'equipment160',kind:'reborn',from:p.id,x:p.x,z:p.z});}}if(!life)continue;
   if(s.buff.celestial?.end<=this.t&&!s.buff.celestial.expired){s.buff.celestial.expired=true;for(const u of this.enemies(p,8))this.itemSlow160(u,.5,1);}
   if(this.t-(s.lastCombat||-99)>8)s.combatStart=0;const dx=p.x-(s.x??p.x),dz=p.z-(s.z??p.z);s.energy=Math.min(100,(s.energy||0)+Math.hypot(dx,dz)*2);s.x=p.x;s.z=p.z;
   if(atBase){s.refill=2;for(const[id,t]of Object.entries(s.cd))if(this.c.items.find(i=>i.id===id)?.effects160?.active==='supportWard')s.cd[id]=0;}
   if(this.t>=s.tributeAt){s.tributes=Math.min(3,s.tributes+1);s.tributeAt=this.t+18;}
   if(fx.support)p.gold+=step*(fx.support===1&&s.quest<500?.3:.5);
   if(fx.roa&&s.roa<10&&this.t-s.roaAt>=(s.roa+1)*60){s.roa++;if(s.roa===10&&p.level<18){p.xp+=SYSTEMS.xpNeed(p.level);this.levelUp(p);}}
   if(fx.heartsteel)for(const u of this.players.filter(u=>u.alive&&u.team!==p.team)){const key='heartNear'+u.id;if(near(p,u,12)){if(s.targets[key]==null)s.targets[key]=this.t;}else delete s.targets[key];}
   if(s.stasis<=this.t||!s.stasis){let healing=(stat(p,'hpRegen')*p.maxHp*.001)+(active(this,p,'potion')?s.buff.potion.heal:0)+(active(this,p,'hurtRegen')?s.buff.hurtRegen.n:0)+(active(this,p,'protoplasm')?s.buff.protoplasm.heal:0);if(fx.warmog&&bonusHP(this,p)>=2000&&this.t-(p.lastHit??-99)>=8)healing+=p.maxHp*.05;if(healing>0)this.heal(p,healing*step,p,'itemRegen');p.mp=Math.min(p.maxMp,p.mp+step*(stat(p,'mpRegen')*2+(fx.doranRing?1:0)+(active(this,p,'artsElixir')?3:0)));}
   if(fx.circlet&&s.mana>=360){const q=this.friends(p,14).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(q)this.heal(q,bonusMP(this,p)*.008*step,p);}
   if(active(this,p,'actualize')){p.skillCd[0]=Math.max(0,p.skillCd[0]-step*.3);p.skillCd[1]=Math.max(0,p.skillCd[1]-step*.3);}
   if((fx.kaenic||fx.jungle===3&&s.jungle>=20)&&this.t-(p.lastHit??-99)>=8&&ready(this,p,'passiveShield',8)){if(fx.kaenic)this.itemShield160(p,p,p.maxHp*.15,999,true);else this.itemShield160(p,p,180+180*(p.level-1)/17,999);}
   if(fx.blackfire)s.burning=new Set([...(this.burns160?.values()||[])].filter(b=>b.p===p.id&&b.key==='blackfire'&&b.end>=this.t).map(b=>b.u)).size;
   if(ready(this,p,'itemPulse',1)){
    if(fx.immolate||active(this,p,'zeke'))for(const u of this.enemies(p,5,p,true).filter(u=>!building(u))){if(fx.immolate)this.itemProc160(p,u,(15+bonusHP(this,p)*.0175)*fx.immolate*(u.team==='N'?2:1)*(has(p,3068)?1+Math.min(.6,Math.max(0,this.t-(s.combatStart||this.t))*.1):1),true);if(active(this,p,'zeke')){this.itemProc160(p,u,30,true);this.itemSlow160(u,.3,1.1);}}
    if(fx.despair&&s.combatStart&&ready(this,p,'despair',4)){let total=0;for(const u of this.enemies(p,6,p,true).filter(u=>!building(u))){const hp=u.hp;this.itemProc160(p,u,30+.03*bonusHP(this,p),true);total+=Math.max(0,hp-u.hp);}this.heal(p,total*1.5,p);}
   }
   this.stats(p);
  }
  for(const u of this.units)if(u.kind==='minion'&&u.role==='siege'&&u.alive){const next=this.players.some(p=>p.alive&&p.team===u.team&&this.items160(p).fx.hull&&near(p,u,14))?20:0,prev=u.hullArmor160||0;if(next!==prev){u.armor+=next-prev;u.mr+=next-prev;u.hullArmor160=next;}}
  for(const[k,b]of this.burns160||[]){const p=this.units.find(u=>u.id===b.p),u=this.units.find(u=>u.id===b.u);if(!p||!u?.alive||b.next>b.end+1e-6){this.burns160.delete(k);continue;}if(this.t>=b.next){b.next+=1;if(b.key==='debt'){b.remaining=Math.max(0,b.remaining-b.n);b.ticks--;if(b.ticks<=0)b.end=this.t;}this.itemProc160(p,u,b.n,!['debt','breaker'].includes(b.key),['debt','breaker'].includes(b.key));}}
  for(const f of this.fields160||[]){if(f.end<this.t||f.next>this.t)continue;f.next=this.t+.5;const p=this.units.find(q=>q.id===f.from);if(!p)continue;for(const u of this.enemies(p,f.r,f,true)){if(f.kind==='malignance'){buff(this,u,'malignance',1);this.itemProc160(p,u,(15+.05*p.ap)*.5,true);}else this.itemSlow160(u,.3,.6);}}this.fields160=(this.fields160||[]).filter(f=>f.end>=this.t);
  for(const w of this.wards160||[]){if(w.dead||w.end<this.t)continue;const enemies=this.players.filter(p=>p.alive&&p.team!==w.team&&near(p,w,p.range)&&this.itemWardVisible160(p.team,w));for(const p of enemies)if(p.cd<=0&&(p.bot||state(p).wardTarget===w.id&&state(p).wardUntil>this.t)){w.hp-=this.items160(p).fx.umbral?3:1;p.cd=p.atkCd;this.emit({type:'equipment160',kind:'wardHit',from:p.id,x:w.x,z:w.z});}if(w.hp<=0){w.dead=true;enemies[0]&&(enemies[0].gold+=10);}}
  this.wards160=(this.wards160||[]).filter(w=>!w.dead&&w.end>=this.t);
 };
 P.tick=function(dt=.05){const out=O.tick.call(this,dt);if(!this.result&&this.c.shop160)this.itemUpdate160(dt);return out;};
 P.visionSources=function(team){const out=O.visionSources.call(this,team);for(const w of this.wards160||[])if(w.team===team&&!w.dead&&w.end>this.t)out.push({x:w.x,z:w.z,r:w.r,detectR:w.kind==='controlWard'?w.r:0});for(const p of this.players)if(p.team===team&&p.alive){const fx=this.items160(p).fx;if(active(this,p,'sweep')||fx.umbral)out.push({x:p.x,z:p.z,r:15,detectR:active(this,p,'sweep')?15:8});}return out;};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);for(const row of out.units){const p=SnapshotIndex173.find(this,'players',row.id);if(!p)continue;const s=state(p);row.ap=p.ap||0;row.equipment160={cooldowns:Object.fromEntries([...p.items,s.trinket||null].map(id=>[id,Math.max(0,(s.cd[id]||0)-this.t)])),trinket:s.trinket||null,mana:s.mana,quest:s.quest,glory:s.glory,refill:s.refill,jungle:s.jungle,magicShield:s.magicShield?.end>this.t?s.magicShield.n:0,stasis:Math.max(0,(s.stasis||0)-this.t)};}out.wards160=(this.wards160||[]).filter(w=>this.itemWardVisible160(team,w)).map(w=>({...w}));return out;};
 P.ai=function(p,dt){if(state(p).stasis>this.t)return;const out=O.ai.call(this,p,dt);if(!p.alive)return out;const s=state(p);if(FOUNTAIN18.contains(this.map,p.team,p)){
   const plan=this.c.heroes[p.hero].recommendedBuild149m||[];if((p.summons||[]).includes('smite')&&!this.items160(p).fx.jungle&&p.items.length<6&&s.jungle<20)this.purchase(p,'arena_1103');for(const id of plan){if(!this.schwarzNeedsItem149m(p,id))continue;const quote=SYSTEMS.quote(this.c.items,p.items,id);if(quote&&!quote.conflict&&!quote.full&&p.gold>=quote.cost){this.purchase(p,id);break;}const item=this.c.items.find(i=>i.id===id),parts=(item?.recipe||[]).filter(x=>this.schwarzNeedsItem149m(p,x));for(const part of parts){if(this.purchase(p,part))break;}break;}
   if(p.items.length>=6){const component=p.items.find(id=>[1054,1055,1056,1086,1120,2003].includes(num(id)));if(component)this.sell(p,component);if(s.jungle>=20){const jungle=p.items.find(id=>this.c.items.find(i=>i.id===id)?.effects160?.jungle);if(jungle)this.sell(p,jungle);}}
   if(has(p,3867))this.purchase(p,'arena_3870');
  }
  const enemy=this.enemies(p,18).filter(hero).sort((a,b)=>dist(a,p)-dist(b,p))[0];if(enemy||p.hp/p.maxHp<.45)for(let i=0;i<p.items.length;i++){const k=this.c.items.find(it=>it.id===p.items[i])?.effects160?.active;if(!k)continue;if(['ward','supportWard','vow'].includes(k))continue;if(['stasis','refill','potion','mikael','redemption','locket'].includes(k)&&p.hp/p.maxHp>.5)continue;this.itemActive160(p,i,enemy||p);}return out;};
 const oldTier=JUNGLE6.tier;JUNGLE6.tier=function(ids){return ids.some(id=>/^arena_110[123]$/.test(id))?1:oldTier.call(this,ids);};
 const oldBonus=JUNGLE6.bonus;JUNGLE6.bonus=function(ids){return ids.some(id=>/^arena_110[123]$/.test(id))?.3:oldBonus.call(this,ids);};
 const priorShield=O.shieldAmountFang1511;P.shieldAmountFang1511=function(u,n){return priorShield.call(this,u,n)*(state(u).serpentEnd>this.t?1-state(u).serpentRate:1);};
})(Match);

(function(Match){
 const P=Match.prototype,heal=P.heal,tick=P.tick,emit=P.emit;
 P.emit=function(e){if(e.type==='heal'&&e.to&&e.n>0){const u=this.units?.find(u=>u.id===e.to),list=u?.greenLedger160;if(list){const i=list.findIndex(q=>q.t===this.t&&Math.abs(Math.round(q.n)-e.n)<=1);if(i>=0){list.splice(i,1);e.greenCovered160=true;}}}return emit.call(this,e);};
 // Emit bursts immediately, but merge regeneration on the server before it enters
 // the shared event ring. Ten champions in a fountain must not evict hit events.
 P.heal=function(u,n,source=u,kind='ability',...a){
  const actual=heal.call(this,u,n,source,kind,...a)||0;if(actual<=.01)return actual;
  u.greenLedger160=(u.greenLedger160||[]).filter(q=>q.t===this.t);u.greenLedger160.push({t:this.t,n:actual});
  const buckets=this.healFloats160||(this.healFloats160=new Map),key=u.id+'|'+(source?.id||u.id)+'|'+kind,b=buckets.get(key);
  const e={type:'combatHeal160',from:source?.id||u.id,to:u.id,team:u.team,n:actual,x:u.x,z:u.z,kind};
  if(!b||this.t>=b.next&&b.n===0){this.emit(e);buckets.set(key,{...e,n:0,next:this.t+.3});}
  else {b.n+=actual;b.x=u.x;b.z=u.z;}
  return actual;
 };
 P.tick=function(dt=.05){const out=tick.call(this,dt);for(const[k,b]of this.healFloats160||[]){if(this.t>=b.next&&b.n>0){this.emit({...b,n:Math.round(b.n*100)/100});b.n=0;b.next=this.t+.3;}else if(b.n===0&&this.t>b.next+1)this.healFloats160.delete(k);}return out;};
})(Match);

/* Death state is public roster information; never send hidden enemy coordinates. */
(function(){
 const base=Match.prototype.snapshot;
 Match.prototype.snapshot=function(team){
  const s=base.apply(this,arguments),players=SnapshotIndex173.map(this,'players');
  for(const row of s.roster||[]){const p=players.get(row.id);row.respawn=row.alive?0:Math.max(0,Number(p?.respawn)||0);}
  return s;
 };
})();

/* Offline draft positions remain authoritative across legacy per-hero role wrappers. */
(function(){
 const P=Match.prototype,roles=P.assignRoles38,emit=P.emit,ai=P.ai;
 P.ai=function(p,dt){
  if(p.bot&&p.alive&&p.lane==='jungle'&&this.t<55&&p.hp>p.maxHp*.5&&!this.enemies(p,18).some(u=>u.kind==='hero')){
   for(const i of [0,1,2,3])this.learn(p,i);
   const base=p.team==='A'?this.map.allyBase:this.map.enemyBase,enemy=p.team==='A'?this.map.enemyBase:this.map.allyBase,camp=this.units.filter(u=>u.kind==='camp'&&!u.boss23&&u.neutral163&&Math.hypot(u.home.x-base.x,u.home.z-base.z)<Math.hypot(u.home.x-enemy.x,u.home.z-enemy.z)).sort((a,b)=>Math.hypot(a.home.x-p.x,a.home.z-p.z)-Math.hypot(b.home.x-p.x,b.home.z-p.z))[0];
   if(camp){p.target=null;p.attackUntil=0;p.aiState='等待野怪刷新';p.goal=camp.home;if(Math.hypot(p.x-camp.home.x,p.z-camp.home.z)>p.range+1)this.navigate(p,camp.home,dt);else p.anim='idle';return;}
  }return ai.apply(this,arguments);
 };
 P.assignRoles38=function(){
  const jobs=this.c.draftRoles163;if(this.teamSize149h===1||!jobs||!this.players.every(p=>jobs[p.id]))return roles.apply(this,arguments);
  for(const p of this.players){const role=jobs[p.id],lane=role==='support'?'bot':role;if(p.draftRole163!==role){p.routeIndex=1;p.path=null;p.target=null;}p.draftRole163=role;p.lane=lane;p.homeLane38=lane;p.support38=role==='support';
   if(p.bot){p.summons=role==='jungle'?['flash','smite']:['flash','heal'];if(role==='jungle'&&!p.items.some(id=>this.c.items.find(i=>i.id===id)?.effects160?.jungle))this.purchase(p,'arena_1103');}
  }
 };
 P.emit=function(e){
  if(e.type==='heroKill36'){
   const state=this.killAnn163||(this.killAnn163={first:false,streaks:{},multi:{}}),victimRun=state.streaks[e.to]||0;
   state.streaks[e.to]=0;delete state.multi[e.to];
   if(e.killerKind==='hero'&&e.from!==e.to){const old=state.multi[e.from],window=old?.count===4?30:10,count=old&&this.t-old.time<=window?Math.min(5,old.count+1):1;
    state.multi[e.from]={time:this.t,count};const streak=(state.streaks[e.from]||0)+1;state.streaks[e.from]=streak;
    e.kill163={first:!state.first,multi:count,streak,shutdown:e.bounty1953?e.bounty1953.bonus>=150:victimRun>=3,ace:this.players.filter(p=>p.team!==e.team).every(p=>!p.alive)};state.first=true;
   }else e.kill163={multi:1,streak:0,shutdown:e.bounty1953?e.bounty1953.bonus>=150:victimRun>=3,first:false,ace:false};
  }return emit.call(this,e);
 };
})();

/* Neutral objectives share the same authoritative simulation offline and online. */
(function(){
 const P=Match.prototype,base={};for(const k of ['add','tick','damage','stats','snapshot','visible','visionSources','control23','skill','attack'])base[k]=P[k];
 const E=['electric','fire','water','ice','earth'],names={electric:'电龙',fire:'火龙',water:'水龙',ice:'冰龙',earth:'土龙'},B=['bossIshar','bossSui','bossSami'],bn={bossIshar:'伊莎玛拉',bossSui:'岁兽',bossSami:'萨米'},bl={bossIshar:'深海猎人的祝福',bossSui:'天有四时',bossSami:'安玛的爱'};
 const camp={blue:[2300,78,110,90],red:[2300,78,110,90],gromp:[2050,70,135,90],wolf:[1600,42,95,85],raptor:[1250,28,95,75],golem:[2000,60,125,100]};
 const active=m=>m.teamSize149h!==1&&m.map.mode!=='duel',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),hostile=u=>u.alive&&['A','E'].includes(u.team)&&/* THERESIS_CLONE_NPC_NEUTRAL_PROJECTILE */['hero','minion','construct','sentry','theresisClone'].includes(u.kind)&&!u.chess23;
 function state(m){return m.jungle163||(m.jungle163={teams:{A:{},E:{}},shots:[],zones:[],warnings:{},sequence:0});}
 function level(m,min=1){return Math.min(18,Math.max(min,Math.round(m.players.reduce((n,p)=>n+p.level,0)/Math.max(1,m.players.length)),Math.floor(m.t/180)+1));}
 function growth(l){return (.7025+.0175*l)*(l-1);}
 function controlSource(m){return m.controlSource163||m.players?.find(p=>p.id===m.context149k?.id)||m.damageSource160;}
 function controlFactor(m,u){const source=controlSource(m);if(source===u||u.shop160?.stasis>m.t)return 1;let f=1;if(source?.buffs?.epicBless163?.key==='bossSami'&&source.buffs.epicBless163.t>0)f*=1.15;if(u?.buffs?.epicBless163?.key==='bossSami'&&u.buffs.epicBless163.t>0)f*=.8;return f;}
 function hookControl(m,u){
  if(u.kind!=='hero')return;
  // Legacy skills sometimes assign these timers directly. Only new applications are
  // scaled; normal countdowns, cleansing, self-casts and revival stasis are unchanged.
  for(const k of ['stun','root23','slow','silence23']){let value=u[k]||0;Object.defineProperty(u,k,{enumerable:true,configurable:true,get(){return value;},set(n){if(!m.controlApplying163&&n>value&&n>0)value=Math.max(value,n*controlFactor(m,u));else value=n;}});}
 }
 P.neutralStats163=function(u){
  const l=level(this,u.epic163==='dragon'?6:u.epic163==='baron'?11:1);u.level163=l;u.shield=0;
  if(u.epic163==='dragon'){
   const e=E[Math.floor(Math.random()*E.length)];u.element163=e;u.role='dragon'+e;u.name='万火归一 · '+names[e];u.maxHp=Math.round((3625+375*growth(l))*(e==='earth'?1.15:1));u.ad=80+5*l+Math.floor(this.t/60)*2;u.armor=34+8*growth(l);u.mr=32+4*growth(l);u.atkCd=1.85;u.range=13;u.speed=7;u.gold=75;u.xp163=Math.round(160+(l-6)*20);u.leash163=27;
  }else if(u.epic163==='baron'){
   const b=B[Math.floor(Math.random()*B.length)];u.baron163=b;u.role=b;u.name=bn[b];u.maxHp=Math.round(16300+170*growth(l));u.ad=Math.round(175+20*growth(l));u.armor=34+8*growth(l);u.mr=32+4*growth(l);u.atkCd=2.3;u.range=15;u.speed=4.4;u.gold=0;u.xp163=0;u.leash163=25;u.specialAt163=this.t+10;
  }else if(u.kind==='crab'){
   u.role='duck163';u.name='鸭爵';u.maxHp=Math.round(1100*(1+.14*(l-1)));u.ad=0;u.armor=20;u.mr=20;u.speed=8.5;u.gold=Math.round(55+(l-1)*2.8);u.xp163=Math.round(100+(l-1)*7);u.leash163=16;
  }else{
   const v=camp[u.camp]||camp.wolf;u.maxHp=Math.round(v[0]*(1+.12*(l-1)));u.ad=Math.round(v[1]*(1+.08*(l-1)));u.armor=20+l;u.mr=20+l;u.gold=v[3];u.xp163=Math.round(v[2]*(1+.03*(l-1)));u.leash163=19;
  }
  u.hp=u.maxHp;u.cd=0;u.anim='idle';u.animUntil=0;u.target=null;u.shotSeq163=0;u.returning163=false;u.spawnVersion163=(u.spawnVersion163||0)+1;
 };
 P.add=function(o){
  const u=base.add.call(this,o);if(active(this))hookControl(this,u);if(!active(this)||u.team!=='N'||!['camp','crab'].includes(u.kind))return u;
  const st=state(this);u.neutral163=true;
  if(u.boss23){const defs=this.map.objectives||[],def=defs.find(d=>d.id===u.id),i=defs.indexOf(def);u.epic163=def?.epic163||(/baron|大龙|男爵/i.test(u.id+' '+u.name)||i===0?'baron':'dragon');u.camp='epic';}
  u.first163=u.epic163==='baron'?1200:u.epic163==='dragon'?300:u.kind==='crab'?175:['gromp','golem'].includes(u.camp)?67:55;
  u.repop163=u.epic163==='baron'?360:u.epic163==='dragon'?300:u.kind==='crab'?150:['red','blue'].includes(u.camp)?300:135;
  this.neutralStats163(u);u.alive=false;u.respawn=Math.max(.05,u.first163-this.t);u.waiting163=true;u.neutralKnown163=false;return u;
 };
 P.neutralTick163=function(u,dt){
  const st=state(this);
  if(u.waiting163){u.waiting163=false;this.neutralStats163(u);if(u.epic163)this.emit({type:'objective163',action:'spawn',objective:u.epic163,role:u.role,name:u.name,element:u.element163,x:u.home.x,z:u.home.z});}
  if(u.kind==='crab'){
   const t=this.units.find(q=>q.id===u.target&&hostile(q));let goal;
   if(t&&D(t,u)<12&&this.t-(u.lastHit163||-99)<4){const d=D(t,u)||1;goal={x:u.x+(u.x-t.x)/d*4,z:u.z+(u.z-t.z)/d*4};u.speed=11;}else{const a=this.t*.25+(u.home.x>0?0:Math.PI);goal={x:u.home.x+Math.cos(a)*5,z:u.home.z+Math.sin(a)*5};u.speed=8.5;}
   if(D(goal,u.home)>12)goal=u.home;this.neutralMove163(u,goal,dt);return;
  }
  if(u.returning163){this.neutralMove163(u,u.home,dt);this.heal(u,u.maxHp*.18*dt,u,'fountain');if(D(u,u.home)<1){u.returning163=false;u.hp=u.maxHp;}return;}
  let target=this.neutralTarget170(u);
  if(target&&(D(target,u.home)>u.leash163||D(u,u.home)>u.leash163)){u.target=null;u.returning163=true;u.shotSeq163++;return;}
  /* v170: neutral targets are activated only by effective incoming damage. */
  if(!target){if(D(u,u.home)>.2)this.neutralMove163(u,u.home,dt);this.heal(u,u.maxHp*.12*dt,u,'fountain');return;}
  if(this.t<(u.castUntil163||0))return;
  if(u.epic163==='baron'&&this.t>=u.specialAt163){this.baronSkill163(u,target);u.specialAt163=this.t+12;return;}
  if(D(u,target)>u.range){this.neutralMove163(u,target,dt);return;}
  if(u.cd>0)return;
  if(!u.epic163){this.attack(u,target);return;}
  if(u.epic163==='baron'){this.neutralAttack170(u,target,'attack');return;}
  u.cd=u.atkCd;u.anim='attack';u.animUntil=this.t+(u.epic163==='dragon'?1.66:2.2);u.face=target.z>=u.z?1:-1;u.castUntil163=this.t+.72;
  const seq=++u.shotSeq163,version=u.spawnVersion163,point={x:target.x,z:target.z};
  this.emit({type:'neutralCast163',from:u.id,action:'attack',role:u.role,x:u.x,z:u.z,tx:point.x,tz:point.z});
  this.pending13.push({at:this.t+.72,run:()=>{if(!u.alive||u.returning163||u.spawnVersion163!==version||u.shotSeq163!==seq)return;const d=D(u,point)||1;
   st.shots.push({id:'orb163-'+(++st.sequence),owner:u.id,x:u.x,z:u.z,dx:(point.x-u.x)/d,dz:(point.z-u.z)/d,speed:u.epic163==='dragon'?22:25,range:38,traveled:0,radius:1.15,element:u.element163||'void',ad:u.ad,born:this.t});
   this.emit({type:'neutralShot163',from:u.id,x:u.x,z:u.z,tx:point.x,tz:point.z,element:u.element163||'void'});
  }});
 };
 P.neutralMove163=function(u,p,dt){
  const factor=(u.iceSpeedUntil163||0)>this.t?1.35:1;
  if(!u.path163||this.t>(u.pathAt163||0)||D(u.goal163||p,p)>3){u.path163=this.nav.path(u,p)||[];u.goal163={x:p.x,z:p.z};u.pathAt163=this.t+.6;}
  while(u.path163.length&&D(u,u.path163[0])<1.2)u.path163.shift();const q=u.path163[0]||p;this.move(u,q.x,q.z,dt,u.speed*factor);
 };
 P.baronSkill163=function(u,target){
  const st=state(this),role=u.baron163,delay=role==='bossSui'?1.2:1.5,r=role==='bossSami'?10:8,at={x:target.x,z:target.z};u.anim='skill';u.animUntil=this.t+2.7;u.castUntil163=this.t+2.7;u.cd=2.7;
  const zone={id:'zone163-'+(++st.sequence),owner:u.id,role,x:at.x,z:at.z,r,at:this.t+delay,end:this.t+delay+.7,hit:false};st.zones.push(zone);
  this.emit({type:'neutralCast163',from:u.id,action:'skill',role,x:u.x,z:u.z,tx:at.x,tz:at.z,radius:r,delay});
 };
 P.neutralHit163=function(u,v,shot){
  this.damage(u,v,shot.ad,true,false,3);if(!v.alive)return;
  switch(shot.element){
   case 'fire':v.dragonBurn163={owner:u.id,until:this.t+3,next:this.t+1,damage:Math.round(u.ad*.12)};break;
   case 'earth':v.slow=Math.max(v.slow||0,2);v.slowPct23=Math.max(v.slowPct23||0,.3);break;
   case 'water':this.heal(u,u.maxHp*.015,u,'ability');break;
   case 'ice':u.iceSpeedUntil163=this.t+3;break;
   case 'electric':{
    const group=this.units.filter(q=>hostile(q)&&q.id!==v.id&&D(q,v)<=7).sort((a,b)=>D(a,v)-D(b,v)).slice(0,2),ids=[v.id];
    for(const q of group){this.damage(u,q,u.ad*.4,true,false,3);q.slow=Math.max(q.slow||0,1.2);q.slowPct23=Math.max(q.slowPct23||0,.25);ids.push(q.id);}v.slow=Math.max(v.slow||0,1.2);v.slowPct23=Math.max(v.slowPct23||0,.25);this.emit({type:'neutralChain163',ids,x:v.x,z:v.z});break;
   }
  }
 };
 P.tick=function(dt=.05){
  if(!active(this))return base.tick.apply(this,arguments);const st=state(this),before=this.t;const r=base.tick.apply(this,arguments);if(this.t===before)return r;
  for(const u of this.units){
   if(u.neutral163&&!u.alive&&u.respawn>0){u.waiting163=true;if(u.epic163&&u.respawn<=30&&!st.warnings[u.id]){st.warnings[u.id]=true;this.emit({type:'objective163',action:'soon',objective:u.epic163,name:u.epic163==='dragon'?'万火归一':'大型首领',x:u.home.x,z:u.home.z});}}else if(u.neutral163)delete st.warnings[u.id];
   const b=u.dragonBurn163;if(b){if(!u.alive||b.until<this.t){delete u.dragonBurn163;}else if(this.t>=b.next){b.next+=1;const source=this.units.find(q=>q.id===b.owner);if(source?.alive)this.damage(source,u,b.damage,false,true,3);}}
  }
  for(let i=st.shots.length-1;i>=0;i--){const s=st.shots[i];if(!s)continue;const u=this.units.find(q=>q.id===s.owner);if(!u?.alive||u.returning163){st.shots.splice(i,1);continue;}const flightStep195=this.projectileStep195(s,dt),end={x:s.x+s.dx*flightStep195,z:s.z+s.dz*flightStep195};
   const hits=this.units.filter(hostile).map(v=>({v,t:Math.max(0,Math.min(1,((v.x-s.x)*(end.x-s.x)+(v.z-s.z)*(end.z-s.z))/((end.x-s.x)**2+(end.z-s.z)**2||1)))})).filter(({v,t})=>Math.hypot(v.x-s.x-(end.x-s.x)*t,v.z-s.z-(end.z-s.z)*t)<s.radius+(v.kind==='hero'?.65:.45)).sort((a,b)=>a.t-b.t);
   if(hits.length){this.neutralHit163(u,hits[0].v,s);this.emit({type:'neutralImpact163',id163:s.id,x:hits[0].v.x,z:hits[0].v.z,element:s.element});st.shots.splice(i,1);}else{s.x=end.x;s.z=end.z;s.traveled+=flightStep195;if(s.traveled>=s.range)st.shots.splice(i,1);}
  }
  for(let i=st.zones.length-1;i>=0;i--){const z=st.zones[i],u=this.units.find(q=>q.id===z.owner);if(!u?.alive||u.returning163||this.t>z.end){st.zones.splice(i,1);continue;}if(!z.hit&&this.t>=z.at){z.hit=true;for(const v of this.units.filter(q=>hostile(q)&&D(q,z)<=z.r)){this.damage(u,v,u.ad*(z.role==='bossSui'?1.6:1.25),true,false,3);if(z.role==='bossSami'){v.slow=Math.max(v.slow||0,2);v.slowPct23=Math.max(v.slowPct23||0,.4);}if(z.role==='bossIshar')this.control23(v,'stun',.65);}this.emit({type:'neutralBurst163',x:z.x,z:z.z,r:z.r,role:z.role});}}
  st.vision=(st.vision||[]).filter(v=>v.until>this.t);
  for(const p of this.players){
   const b=p.buffs?.epicBless163;if(b&&(!p.alive||b.t<=0)){delete p.buffs.epicBless163;this.stats(p);}
   if(!p.alive)continue;const n=st.teams[p.team]?.water||0;if(n&&this.t>=(p.dragonRegenAt163||0)){p.dragonRegenAt163=this.t+5;this.heal(p,p.maxHp*.02*n,p,'ability');}
   if(b?.key==='bossSui'&&b.t>0)this.heal(p,p.maxHp*.005*dt,p,'ability');
  }
  return r;
 };
 P.damage=function(p,u,n,magic,trueDmg,slot,fixed){
  if(u?.neutral163&&u.returning163)return;const was=u?.alive;if(u?.neutral163&&p?.team!==u.team){u.target=u.target||p.id;u.lastHit163=this.t;}
  const r=base.damage.apply(this,arguments);if(!was||u?.alive||!u?.neutral163)return r;
  u.respawn=u.repop163;u.waiting163=true;u.shotSeq163++;const owner=p.kind==='hero'?p:this.players.find(h=>h.id===(p.owner||p.sourceId))||p,team=owner.team,st=state(this);if(!['A','E'].includes(team))return r;
  if(u.epic163==='dragon'){
   st.teams[team][u.element163]=(st.teams[team][u.element163]||0)+1;
   for(const h of this.players.filter(q=>q.team===team)){if(u.element163==='water')h.dragonRegenAt163=this.t+5;this.stats(h);}
  }else if(u.epic163==='baron'){
   for(const h of this.players.filter(q=>q.team===team)){this.credit(h,150,u);h.xp+=650;this.levelUp(h);if(h.alive){h.buffs.epicBless163={t:180,duration:180,key:u.baron163,name:bl[u.baron163]};this.stats(h);}}if(owner.kind==='hero')this.bountyCredit1953(owner,100,u,'farm');
  }else if(u.kind==='crab'){
   (st.vision||(st.vision=[])).push({team,x:u.home.x,z:u.home.z,r:15,until:this.t+90});
  }
  if(u.epic163)this.emit({type:'objective163',action:'kill',objective:u.epic163,name:u.name,role:u.role,element:u.element163,buff:bl[u.baron163],team,from:owner.id,x:u.x,z:u.z});return r;
 };
 P.stats=function(p){const r=base.stats.apply(this,arguments);if(p.kind!=='hero')return r;const s=this.jungle163?.teams[p.team]||{},b=p.buffs?.epicBless163;let cdr=Math.min(.75,(s.electric||0)*.05);
  p.ad*=1+(s.fire||0)*.05;p.ap*=1+(s.fire||0)*.05;p.armor*=1+(s.earth||0)*.05;p.mr*=1+(s.earth||0)*.05;p.as*=1+(s.electric||0)*.05;p.speed*=1+(s.ice||0)*.10;
  if(b?.t>0){if(b.key==='bossIshar'){p.ad*=1.10;p.ap*=1.10;p.maxHp*=1.10;p.armor*=1.10;p.mr*=1.10;}if(b.key==='bossSui')cdr=1-(1-cdr)*.85;}
  p.haste=(100+(p.haste||0))/(1-cdr)-100;p.atkCd=1/Math.max(.25,p.as);p.hp=Math.min(p.hp,p.maxHp);return r;
 };
 P.control23=function(u,kind,t){const old=this.controlApplying163;this.controlApplying163=true;try{return base.control23.call(this,u,kind,t*controlFactor(this,u));}finally{this.controlApplying163=old;}};
 for(const k of ['skill','attack'])P[k]=function(p){const old=this.controlSource163;this.controlSource163=p;try{return base[k].apply(this,arguments);}finally{this.controlSource163=old;}};
 P.visionSources=function(team){return [...base.visionSources.apply(this,arguments),...(this.jungle163?.vision||[]).filter(v=>v.team===team&&v.until>this.t).map(v=>({x:v.x,z:v.z,r:v.r,kind:'river163',detectR:0}))];};
 P.visible=function(team,u){return base.visible.apply(this,arguments);};
 P.snapshot=function(team){const s=base.snapshot.apply(this,arguments),st=this.jungle163;if(!st)return s;
  const eventIds=new Set(s.events.map(e=>e.id));for(const e of this.events)if(e.type==='objective163'&&this.t-e.time<1.2&&!eventIds.has(e.id))s.events.push({...e});s.events.sort((a,b)=>a.id-b.id);
  const byId164=SnapshotIndex173.map(this,'units');for(const v of s.units){const u=byId164.get(v.id);if(u?.neutral163)Object.assign(v,{neutral163:true,epic163:u.epic163,element163:u.element163,baron163:u.baron163,role:u.role,name:u.name,spawnVersion163:u.spawnVersion163,anim:u.anim,range:u.range,level163:u.level163});}
  const ids=new Set(s.units.map(u=>u.id));s.jungle163={teams:JSON.parse(JSON.stringify(st.teams)),timers:this.units.filter(u=>u.epic163).map(u=>({id:u.id,epic:u.epic163,remaining:u.alive?0:Math.max(0,u.respawn),alive:u.alive})),shots:st.shots.filter(q=>ids.has(q.owner)||this.players.some(p=>p.team===team&&p.alive&&D(p,q)<22)).map(q=>({...q})),zones:st.zones.filter(z=>ids.has(z.owner)||this.players.some(p=>p.team===team&&p.alive&&D(p,z)<28)).map(z=>({...z})),vision:(st.vision||[]).filter(v=>v.team===team).map(v=>({...v}))};return s;};
})();

/* Ducks choose persistent reachable patrol destinations. Tiny target motion must
 * not alternate home/flee waypoints or flip the rig every simulation tick. */
(()=>{
 const P=Match.prototype,old=P.neutralTick163;
 P.neutralTick163=function(u,dt){
  if(u.kind!=='crab'||u.waiting163)return old.apply(this,arguments);
  const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),t=this.units.find(q=>q.id===u.target&&q.alive&&q.team!=='N'),flee=!!t&&d(t,u)<12&&this.t-(u.lastHit163??-99)<4;
  u.speed=flee?11:8.5;
  if(!u.patrol164||this.t>=u.patrol164.until||d(u,u.patrol164)<.8||u.patrol164.flee!==flee){
   let goal=null;const start=flee?Math.atan2(u.z-t.z,u.x-t.x):(u.patrolAngle164??(u.home.x>0?0:Math.PI));
   for(let i=0;i<12;i++){const a=start+(flee?(i%2?-1:1)*Math.ceil(i/2)*.4:i*.52),center=flee?u:u.home,r=flee?5.5:5.8,p={x:center.x+Math.cos(a)*r,z:center.z+Math.sin(a)*r};
    if(d(p,u.home)>10||d(p,u)<2||!this.nav.walkClear24(p.x,p.z))continue;
    const path=this.nav.path(u,p);if(!path?.length&&!this.nav.walkLine24(u,p))continue;goal=p;u.path163=path||[];u.goal163={...p};u.pathAt163=this.t+1;u.patrolAngle164=a+1.4;break;
   }
   if(!goal){u.anim='idle';u.patrol164=null;return;}u.patrol164={...goal,until:this.t+(flee?1.1:3),flee};
  }
  const x=u.x,z=u.z,face=u.face;this.neutralMove163(u,u.patrol164,dt);
  const dx=u.x-x,dz=u.z-z;if(Math.hypot(dx,dz)<.003){u.anim='idle';u.patrol164.until=Math.min(u.patrol164.until,this.t+.3);return;}
  // Same projected world axis as the game's walk controller, with a dead band.
  const direction=dz;if(Math.abs(direction)>.06){const next=direction>=0?1:-1;if(next!==face){if(u.faceCandidate164!==next){u.faceCandidate164=next;u.faceSince164=this.t;}u.face=this.t-u.faceSince164>=.18?next:face;}else{u.face=face;u.faceCandidate164=next;u.faceSince164=this.t;}}else u.face=face;
 };
})();

/* Refresh the pit's existing authoritative unit; never create duplicate bosses
 * or run the kill/reward path. The normal sandbox permission still applies. */
(()=>{
 const P=Match.prototype,previous=P.intent;
 P.intent=function(id,c){
  if(c?.type!=='dev'||c.refreshObjective164===undefined)return previous.apply(this,arguments);
  if(!this.players.some(p=>p.id===id)||this.result||!this.devAllowed101()||!['dragon','baron'].includes(c.refreshObjective164))return false;
  const u=this.units.find(u=>u.neutral163&&u.epic163===c.refreshObjective164);if(!u)return false;
  const st=this.jungle163;
  if(st){st.shots=st.shots.filter(s=>s.owner!==u.id);st.zones=st.zones.filter(z=>z.owner!==u.id);delete st.warnings[u.id];}
  this.neutralStats163(u);u.alive=true;u.waiting163=false;u.respawn=0;u.x=u.home.x;u.z=u.home.z;u.target=null;u.castUntil163=0;u.path163=null;u.goal163=null;u.pathAt163=0;u.buffs={};
  for(const k of ['stun','root23','slow','slowPct23','silence23','exhaust','neuro'])u[k]=0;
  delete u.dragonBurn163;delete u.iceSpeedUntil163;
  this.emit({type:'objective163',action:'spawn',objective:u.epic163,role:u.role,name:u.name,element:u.element163,x:u.home.x,z:u.home.z,debug164:true});
  return true;
 };
})();

// Geometry and rules share the same map data, including edited maps and replays.
function widenFountains165(map){
 if(!map||map.fountainLayout165)return map;
 const old=map.fountains28,halfX=map.halfX||84,halfZ=map.halfZ||halfX;
 const list=['A','E'].map(team=>{const side=team==='A'?'blue':'red';let p=Array.isArray(old)?old.find(p=>p.team===team||p.team===side||String(p.sourceId28||'').startsWith(side+'-')):old?.[team]||old?.[side];
  if(!p){const b=team==='A'?map.allyBase:map.enemyBase,d=Math.hypot(b.x,b.z)||1;p={x:b.x+b.x/d*15,z:b.z+b.z/d*15,radius:7.2};}
  const radius=Math.min(20,Math.round((p.radius||7.2)*1.4*10)/10),margin=radius+1.5;
  return {...p,team,x:Math.max(-halfX+margin,Math.min(halfX-margin,p.x)),z:Math.max(-halfZ+margin,Math.min(halfZ-margin,p.z)),radius};
 });map.fountains28=list;map.fountainLayout165={version:1,scale:1.4};return map;
}
function fountainSlots165(map,team,count,nav){
 const f=FOUNTAIN18.center(map,team),r=FOUNTAIN18.radius28(map,team),base=team==='A'?map.allyBase:map.enemyBase,angle=Math.atan2(base.z-f.z,base.x-f.x),slots=[];
 const clear=q=>!nav||nav.walkClear24(q.x,q.z);
 for(let i=0;i<count;i++){
  const a=angle+Math.PI*2*i/Math.max(1,count),rad=count===1?0:Math.min(r-1.9,r*.65);
  const preferred={x:f.x+Math.cos(a)*rad,z:f.z+Math.sin(a)*rad};
  if(clear(preferred)&&slots.every(q=>Math.hypot(q.x-preferred.x,q.z-preferred.z)>=3.5)){slots.push(preferred);continue;}
  let best=null,score=-Infinity;
  for(let rr=0;rr<=r-1;rr+=.55)for(let j=0;j<48;j++){const t=angle+j*Math.PI/24,q={x:f.x+Math.cos(t)*rr,z:f.z+Math.sin(t)*rr};if(!clear(q))continue;const separation=slots.length?Math.min(...slots.map(s=>Math.hypot(s.x-q.x,s.z-q.z))):r;const v=separation*3-Math.hypot(q.x-preferred.x,q.z-preferred.z)*.2;if(v>score){best=q;score=v;}}
  if(!best)throw Error('泉水中没有有效出生位置：'+map.id+' / '+team);slots.push(best);
 }return slots;
}

Match.prototype.fountainSpawn165=function(team,index){if(typeof team==='object'){const p=team;team=p.team;index=this.players.filter(x=>x.team===team).indexOf(p);}const cache=this.fountainSlotsCache165||(this.fountainSlotsCache165={});const slots=cache[team]||(cache[team]=fountainSlots166(this.map,team,this.teamSize149h,this.nav));return {...slots[Math.max(0,index||0)%slots.length]};};

// Portable, versioned state/delta format. No executable scripts are accepted.
const ReplayCodec165=(()=>{
 const copy=x=>JSON.parse(JSON.stringify(x)),safe=k=>!['__proto__','prototype','constructor'].includes(k);
 function diff(a,b){const out={},drop=[];for(const k of Object.keys(b)){if(!safe(k))continue;const v=b[k],p=a?.[k];if(JSON.stringify(v)!==JSON.stringify(p))out[k]=v;}for(const k of Object.keys(a||{}))if(!(k in b))drop.push(k);return {set:out,drop};}
 function patch(a,d){a={...a};for(const k of d.drop||[])if(safe(k))delete a[k];for(const[k,v]of Object.entries(d.set||{}))if(safe(k))a[k]=v;return a;}
 function encode(previous,snapshot){if(!previous)return {full:snapshot};const rows=new Map(previous.units.map(u=>[u.id,u])),d=diff({...previous,units:undefined,events:undefined},{...snapshot,units:undefined,events:undefined});const units=[];for(const u of snapshot.units){const before=rows.get(u.id);if(!before)units.push({full:u});else{const v=diff(before,u);if(Object.keys(v.set).length||v.drop.length)units.push({id:u.id,...v});}rows.delete(u.id);}return {...d,units,removed:[...rows.keys()],events:snapshot.events||[]};}
 function decode(previous,frame){if(frame.full)return copy(frame.full);if(!previous)throw Error('回放缺少关键帧');const out=patch(previous,frame),rows=new Map(previous.units.map(u=>[u.id,u]));for(const id of frame.removed||[])rows.delete(id);for(const d of frame.units||[]){if(d.full)rows.set(d.full.id,copy(d.full));else if(rows.has(d.id))rows.set(d.id,patch(rows.get(d.id),d));}out.units=[...rows.values()];out.events=frame.events||[];return out;}
 function validateMeta(m){if(!m||m.format!=='ark-moba-replay'||m.schema!==1||!['ark-moba-release-165','ark-moba-release-166','ark-moba-release-167','ark-moba-release-168','ark-moba-release-169','ark-moba-release-170'].includes(m.build))throw Error('需要 v1.6.5 的完整回放文件，旧战绩记录不含回放数据');if(!m.map?.id||!Array.isArray(m.roster)||m.roster.length>10||!m.roster.length||!Array.isArray(m.chunks)||m.chunks.length>20000||!Number.isFinite(m.duration)||m.duration<0)throw Error('回放信息不完整');return m;}
 function validateChunk(c){if(!c||!Array.isArray(c.frames)||!c.frames.length||c.frames.length>200||!c.frames[0].full)throw Error('回放分段损坏');let last=-1,state=null;for(const f of c.frames){state=decode(state,f);if(!Number.isFinite(state.time)||state.time<last||!Array.isArray(state.units)||state.units.length>10000)throw Error('回放帧数据无效');for(const u of state.units)if(!u||typeof u.id!=='string'||!Number.isFinite(u.x)||!Number.isFinite(u.z))throw Error('回放单位无效');last=state.time;}return c;}
 return {copy,diff,patch,encode,decode,validateMeta,validateChunk};
})();
module.exports.ReplayCodec165=ReplayCodec165;

// Full-map authority recording is opt-in per live match. It never alters rules/RNG.
(()=>{
 const P=Match.prototype,tick=P.tick,emit=P.emit;
 P.startReplay165=function(sink,options={}){
  if(this.replay165)return this.replay165.meta;
  const meta={format:'ark-moba-replay',schema:1,build:'ark-moba-release-170',version:'1.7.0',id:options.id||('replay-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)),created:Date.now(),mode:options.mode||'offline',squads166:ReplayCodec165.copy(this.squads166),map:ReplayCodec165.copy(this.map),roster:ReplayCodec165.copy(this.snapshot().roster),duration:this.t,winner:null,complete:false,chunks:[],markers:[]};
  this.replay165={meta,sink,frames:[],events:[],previous:null,next:this.t,last:this.t,index:0,done:false,errors:[]};
  this.captureReplay165(true);return meta;
 };
 P.captureReplay165=function(force=false){const r=this.replay165;if(!r||r.done||(!force&&this.t+1e-8<r.next))return;
  const s=SnapshotIndex173.captureViews(this);
  s.events=ReplayCodec165.copy(r.events);r.events.length=0;
  if(r.frames.length&&Math.abs(this.t-r.last)<1e-7){r.frames[r.frames.length-1]=ReplayCodec165.encode(r.beforePrevious,s);}else{r.beforePrevious=r.previous;r.frames.push(ReplayCodec165.encode(r.previous,s));}
  r.previous=s;r.last=this.t;r.next=this.t+.1;r.meta.duration=this.t;r.meta.winner=this.result||null;
  if(r.frames.length>=50)this.flushReplay165();
 };
 P.flushReplay165=function(){const r=this.replay165;if(!r||!r.frames.length)return;const chunk={index:r.index++,frames:r.frames},first=chunk.frames[0].full.time,entry={index:chunk.index,start:first,end:r.last,count:chunk.frames.length};r.meta.chunks.push(entry);r.frames=[];r.previous=null;r.beforePrevious=null;
  try{const work=r.sink(ReplayStatic173.metaFor(r),chunk);if(work?.catch)work.catch(e=>r.errors.push(e.message));}catch(e){r.errors.push(e.message);}
 };
 P.finishReplay165=function(reason='对局结束'){const r=this.replay165;if(!r||r.done)return;r.meta.complete=true;r.meta.reason=reason;r.meta.winner=this.result||null;if(this.t>r.last+1e-8||!r.frames.length)this.captureReplay165(true);else if(r.events.length){const s=this.snapshot();s.events=r.events.splice(0);r.frames.push(ReplayCodec165.encode(r.previous,{...r.previous,...s}));}this.flushReplay165();r.done=true;return r.meta;};
 P.emit=function(e){const out=emit.call(this,e),r=this.replay165;if(r&&!r.done){r.events.push(ReplayCodec165.copy(e));if(['heroKill36','towerDestroyed','end','objectiveKill163','epicKill163'].includes(e.type))r.meta.markers.push({time:this.t,type:e.type,from:e.from,to:e.to,hero:e.victimHero,team:e.team});}return out;};
 P.tick=function(dt){const before167=this.t;const out=tick.call(this,dt);this.update167?.(this.t-before167);this.captureReplay165();if(this.result)this.finishReplay165();return out;};
})();

const FOUNTAIN_TERRAIN166=[{"id":"sr-wall-044","before":[{"x":-128,"z":128},{"x":-128,"z":-128},{"x":0.56467908,"z":-128},{"x":0.56467908,"z":-115.95170731},{"x":-27.44878893,"z":-115.95170731},{"x":-27.44878893,"z":-115.08975445},{"x":-39.516129,"z":-115.08975445},{"x":-39.516129,"z":-115.95170731},{"x":-46.41175189,"z":-115.95170731},{"x":-46.41175189,"z":-116.81366017},{"x":-49.85956334,"z":-116.81366017},{"x":-49.85956334,"z":-117.67561303},{"x":-52.44542193,"z":-117.67561303},{"x":-52.44542193,"z":-118.53756589},{"x":-55.89323338,"z":-118.53756589},{"x":-55.89323338,"z":-119.39951876},{"x":-109.33431082,"z":-119.39951876},{"x":-109.33431082,"z":-120.26147162},{"x":-111.9201694,"z":-120.26147162},{"x":-111.9201694,"z":-121.12342448},{"x":-112.78212226,"z":-121.12342448},{"x":-112.78212226,"z":-121.98537734},{"x":-113.64407513,"z":-121.98537734},{"x":-113.64407513,"z":-123.70928307},{"x":-114.50602799,"z":-123.70928307},{"x":-114.50602799,"z":-125.43318879},{"x":-115.36798085,"z":-125.43318879},{"x":-115.36798085,"z":-126.29514165},{"x":-116.22993371,"z":-126.29514165},{"x":-116.22993371,"z":-127.15709451},{"x":-123.12555661,"z":-127.15709451},{"x":-123.12555661,"z":-126.29514165},{"x":-123.98750947,"z":-126.29514165},{"x":-123.98750947,"z":-124.57123593},{"x":-124.84946233,"z":-124.57123593},{"x":-124.84946233,"z":-123.70928307},{"x":-125.71141519,"z":-123.70928307},{"x":-125.71141519,"z":-115.95170731},{"x":-124.84946233,"z":-115.95170731},{"x":-124.84946233,"z":-115.08975445},{"x":-123.98750947,"z":-115.08975445},{"x":-123.98750947,"z":-113.36584872},{"x":-123.12555661,"z":-113.36584872},{"x":-123.12555661,"z":-112.50389586},{"x":-122.26360375,"z":-112.50389586},{"x":-122.26360375,"z":-110.77999014},{"x":-121.40165088,"z":-110.77999014},{"x":-121.40165088,"z":-109.05608441},{"x":-120.53969802,"z":-109.05608441},{"x":-120.53969802,"z":-107.33217869},{"x":-119.67774516,"z":-107.33217869},{"x":-119.67774516,"z":-105.60827296},{"x":-118.8157923,"z":-105.60827296},{"x":-118.8157923,"z":-47.85743121},{"x":-117.95383944,"z":-47.85743121},{"x":-117.95383944,"z":-46.13352549},{"x":-117.09188657,"z":-46.13352549},{"x":-117.09188657,"z":-45.27157263},{"x":-116.22993371,"z":-45.27157263},{"x":-116.22993371,"z":-43.5476669},{"x":-115.36798085,"z":-43.5476669},{"x":-115.36798085,"z":21.96075061},{"x":-114.50602799,"z":21.96075061},{"x":-114.50602799,"z":52.12910077},{"x":-113.64407513,"z":52.12910077},{"x":-113.64407513,"z":59.02472367},{"x":-112.78212226,"z":59.02472367},{"x":-112.78212226,"z":68.50620515},{"x":-111.9201694,"z":68.50620515},{"x":-111.9201694,"z":71.9540166},{"x":-111.05821654,"z":71.9540166},{"x":-111.05821654,"z":74.53987518},{"x":-110.19626368,"z":74.53987518},{"x":-110.19626368,"z":77.12573377},{"x":-109.33431082,"z":77.12573377},{"x":-109.33431082,"z":80.57354522},{"x":-108.47235795,"z":80.57354522},{"x":-108.47235795,"z":84.02135667},{"x":-107.61040509,"z":84.02135667},{"x":-107.61040509,"z":85.74526239},{"x":-106.74845223,"z":85.74526239},{"x":-106.74845223,"z":94.36479101},{"x":-107.61040509,"z":94.36479101},{"x":-107.61040509,"z":95.22674387},{"x":-108.47235795,"z":95.22674387},{"x":-108.47235795,"z":96.08869673},{"x":-109.33431082,"z":96.08869673},{"x":-109.33431082,"z":96.95064959},{"x":-110.19626368,"z":96.95064959},{"x":-110.19626368,"z":101.2604139},{"x":-109.33431082,"z":101.2604139},{"x":-109.33431082,"z":102.12236677},{"x":-108.47235795,"z":102.12236677},{"x":-108.47235795,"z":103.84627249},{"x":-107.61040509,"z":103.84627249},{"x":-107.61040509,"z":105.57017821},{"x":-106.74845223,"z":105.57017821},{"x":-106.74845223,"z":106.43213108},{"x":-105.88649937,"z":106.43213108},{"x":-105.88649937,"z":107.29408394},{"x":-105.02454651,"z":107.29408394},{"x":-105.02454651,"z":108.1560368},{"x":-104.16259364,"z":108.1560368},{"x":-104.16259364,"z":109.01798966},{"x":-102.43868792,"z":109.01798966},{"x":-102.43868792,"z":109.87994252},{"x":-100.7147822,"z":109.87994252},{"x":-100.7147822,"z":110.74189539},{"x":-99.85282934,"z":110.74189539},{"x":-99.85282934,"z":111.60384825},{"x":-95.54306503,"z":111.60384825},{"x":-95.54306503,"z":110.74189539},{"x":-94.68111216,"z":110.74189539},{"x":-94.68111216,"z":109.87994252},{"x":-93.8191593,"z":109.87994252},{"x":-93.8191593,"z":109.01798966},{"x":-92.95720644,"z":109.01798966},{"x":-92.95720644,"z":108.1560368},{"x":-92.09525358,"z":108.1560368},{"x":-92.09525358,"z":107.29408394},{"x":-81.75181923,"z":107.29408394},{"x":-81.75181923,"z":108.1560368},{"x":-79.16596065,"z":108.1560368},{"x":-79.16596065,"z":109.01798966},{"x":-77.44205492,"z":109.01798966},{"x":-77.44205492,"z":109.87994252},{"x":-74.85619634,"z":109.87994252},{"x":-74.85619634,"z":110.74189539},{"x":-72.27033775,"z":110.74189539},{"x":-72.27033775,"z":111.60384825},{"x":-70.54643203,"z":111.60384825},{"x":-70.54643203,"z":112.46580111},{"x":-65.37471486,"z":112.46580111},{"x":-65.37471486,"z":113.32775397},{"x":-62.78885627,"z":113.32775397},{"x":-62.78885627,"z":114.18970683},{"x":-59.34104482,"z":114.18970683},{"x":-59.34104482,"z":115.0516597},{"x":-52.44542193,"z":115.0516597},{"x":-52.44542193,"z":115.91361256},{"x":0.56467908,"z":115.91361256},{"x":0.56467908,"z":128}],"pieces":[[{"x":0.5646791,"z":128.0},{"x":0.5646791,"z":115.9136126},{"x":-52.4454219,"z":115.9136126},{"x":-52.4454219,"z":115.0516597},{"x":-59.3410448,"z":115.0516597},{"x":-59.3410448,"z":114.1897068},{"x":-62.7888563,"z":114.1897068},{"x":-62.7888563,"z":113.327754},{"x":-65.3747149,"z":113.327754},{"x":-65.3747149,"z":112.4658011},{"x":-70.546432,"z":112.4658011},{"x":-70.546432,"z":111.6038482},{"x":-72.2703377,"z":111.6038482},{"x":-72.2703377,"z":110.7418954},{"x":-74.8561963,"z":110.7418954},{"x":-74.8561963,"z":109.8799425},{"x":-77.4420549,"z":109.8799425},{"x":-77.4420549,"z":109.0179897},{"x":-79.1659607,"z":109.0179897},{"x":-79.1659607,"z":108.1560368},{"x":-81.7518192,"z":108.1560368},{"x":-81.7518192,"z":107.2940839},{"x":-92.0952536,"z":107.2940839},{"x":-92.0952536,"z":108.1560368},{"x":-92.9572064,"z":108.1560368},{"x":-92.9572064,"z":109.0179897},{"x":-93.8191593,"z":109.0179897},{"x":-93.8191593,"z":109.8799425},{"x":-94.6811122,"z":109.8799425},{"x":-94.6811122,"z":110.7418954},{"x":-95.543065,"z":110.7418954},{"x":-95.543065,"z":111.6038482},{"x":-99.8528293,"z":111.6038482},{"x":-99.8528293,"z":110.7418954},{"x":-100.7147822,"z":110.7418954},{"x":-100.7147822,"z":109.8799425},{"x":-102.4386879,"z":109.8799425},{"x":-102.4386879,"z":109.0179897},{"x":-104.1625936,"z":109.0179897},{"x":-104.1625936,"z":108.1560368},{"x":-105.0245465,"z":108.1560368},{"x":-105.0245465,"z":107.2940839},{"x":-105.8864994,"z":107.2940839},{"x":-105.8864994,"z":106.4321311},{"x":-106.7484522,"z":106.4321311},{"x":-106.7484522,"z":105.5701782},{"x":-107.6104051,"z":105.5701782},{"x":-107.6104051,"z":103.8462725},{"x":-108.472358,"z":103.8462725},{"x":-108.472358,"z":102.1223668},{"x":-109.3343108,"z":102.1223668},{"x":-109.3343108,"z":101.2604139},{"x":-110.1962637,"z":101.2604139},{"x":-110.1962637,"z":96.9506496},{"x":-109.3343108,"z":96.9506496},{"x":-109.3343108,"z":96.0886967},{"x":-108.472358,"z":96.0886967},{"x":-108.472358,"z":95.2267439},{"x":-107.6104051,"z":95.2267439},{"x":-107.6104051,"z":94.364791},{"x":-106.7484522,"z":94.364791},{"x":-106.7484522,"z":85.7452624},{"x":-107.6104051,"z":85.7452624},{"x":-107.6104051,"z":84.0213567},{"x":-108.472358,"z":84.0213567},{"x":-108.472358,"z":80.5735452},{"x":-109.3343108,"z":80.5735452},{"x":-109.3343108,"z":77.1257338},{"x":-110.1962637,"z":77.1257338},{"x":-110.1962637,"z":74.5398752},{"x":-111.0582165,"z":74.5398752},{"x":-111.0582165,"z":71.9540166},{"x":-111.9201694,"z":71.9540166},{"x":-111.9201694,"z":68.5062051},{"x":-112.7821223,"z":68.5062051},{"x":-112.7821223,"z":59.0247237},{"x":-113.6440751,"z":59.0247237},{"x":-113.6440751,"z":52.1291008},{"x":-114.506028,"z":52.1291008},{"x":-114.506028,"z":21.9607506},{"x":-115.3679808,"z":21.9607506},{"x":-115.3679808,"z":-43.5476669},{"x":-116.2299337,"z":-43.5476669},{"x":-116.2299337,"z":-45.2715726},{"x":-117.0918866,"z":-45.2715726},{"x":-117.0918866,"z":-46.1335255},{"x":-117.9538394,"z":-46.1335255},{"x":-117.9538394,"z":-47.8574312},{"x":-118.8157923,"z":-47.8574312},{"x":-118.8157923,"z":-102.940611},{"x":-119.0506649,"z":-102.9351277},{"x":-122.8888015,"z":-104.2867529},{"x":-125.5055207,"z":-106.6523403},{"x":-126.9790711,"z":-110.0889543},{"x":-126.5586044,"z":-113.8329147},{"x":-124.8494623,"z":-115.7235001},{"x":-124.8494623,"z":-115.9517073},{"x":-125.7114152,"z":-115.9517073},{"x":-125.7114152,"z":-123.7092831},{"x":-124.8494623,"z":-123.7092831},{"x":-124.8494623,"z":-124.5712359},{"x":-123.9875095,"z":-124.5712359},{"x":-123.9875095,"z":-126.2951417},{"x":-123.1255566,"z":-126.2951417},{"x":-123.1255566,"z":-127.1570945},{"x":-116.2299337,"z":-127.1570945},{"x":-116.2299337,"z":-126.2951417},{"x":-115.3679808,"z":-126.2951417},{"x":-115.3679808,"z":-126.1996564},{"x":-111.6986229,"z":-126.9915816},{"x":-108.1312556,"z":-125.8710649},{"x":-105.5145364,"z":-123.5054775},{"x":-103.7838219,"z":-119.8227054},{"x":-103.7510091,"z":-119.3995188},{"x":-55.8932334,"z":-119.3995188},{"x":-55.8932334,"z":-118.5375659},{"x":-52.4454219,"z":-118.5375659},{"x":-52.4454219,"z":-117.675613},{"x":-49.8595633,"z":-117.675613},{"x":-49.8595633,"z":-116.8136602},{"x":-46.4117519,"z":-116.8136602},{"x":-46.4117519,"z":-115.9517073},{"x":-39.516129,"z":-115.9517073},{"x":-39.516129,"z":-115.0897545},{"x":-27.4487889,"z":-115.0897545},{"x":-27.4487889,"z":-115.9517073},{"x":0.5646791,"z":-115.9517073},{"x":0.5646791,"z":-128.0},{"x":-128.0,"z":-128.0},{"x":-128.0,"z":128.0}]],"removedArea":107.044},{"id":"sr-wall-045","before":[{"x":128,"z":128},{"x":0.56467908,"z":128},{"x":0.56467908,"z":115.91361256},{"x":26.85424137,"z":115.91361256},{"x":26.85424137,"z":115.0516597},{"x":35.47376999,"z":115.0516597},{"x":35.47376999,"z":115.91361256},{"x":48.40306292,"z":115.91361256},{"x":48.40306292,"z":116.77556542},{"x":50.98892151,"z":116.77556542},{"x":50.98892151,"z":117.63751828},{"x":56.16063868,"z":117.63751828},{"x":56.16063868,"z":118.49947114},{"x":83.74313026,"z":118.49947114},{"x":83.74313026,"z":119.36142401},{"x":107.8778104,"z":119.36142401},{"x":107.8778104,"z":120.22337687},{"x":110.46366898,"z":120.22337687},{"x":110.46366898,"z":121.08532973},{"x":112.18757471,"z":121.08532973},{"x":112.18757471,"z":121.94728259},{"x":113.91148043,"z":121.94728259},{"x":113.91148043,"z":122.80923545},{"x":114.77343329,"z":122.80923545},{"x":114.77343329,"z":123.67118832},{"x":115.63538615,"z":123.67118832},{"x":115.63538615,"z":124.53314118},{"x":116.49733902,"z":124.53314118},{"x":116.49733902,"z":125.39509404},{"x":122.53100905,"z":125.39509404},{"x":122.53100905,"z":123.67118832},{"x":123.39296191,"z":123.67118832},{"x":123.39296191,"z":122.80923545},{"x":124.25491477,"z":122.80923545},{"x":124.25491477,"z":121.94728259},{"x":125.11686763,"z":121.94728259},{"x":125.11686763,"z":121.08532973},{"x":125.9788205,"z":121.08532973},{"x":125.9788205,"z":120.22337687},{"x":126.84077336,"z":120.22337687},{"x":126.84077336,"z":115.0516597},{"x":125.9788205,"z":115.0516597},{"x":125.9788205,"z":114.18970683},{"x":122.53100905,"z":114.18970683},{"x":122.53100905,"z":113.32775397},{"x":121.66905619,"z":113.32775397},{"x":121.66905619,"z":112.46580111},{"x":120.80710332,"z":112.46580111},{"x":120.80710332,"z":111.60384825},{"x":119.94515046,"z":111.60384825},{"x":119.94515046,"z":110.74189539},{"x":119.0831976,"z":110.74189539},{"x":119.0831976,"z":102.12236677},{"x":119.94515046,"z":102.12236677},{"x":119.94515046,"z":53.8530065},{"x":119.0831976,"z":53.8530065},{"x":119.0831976,"z":52.12910077},{"x":118.22124474,"z":52.12910077},{"x":118.22124474,"z":51.26714791},{"x":117.35929188,"z":51.26714791},{"x":117.35929188,"z":50.40519505},{"x":116.49733902,"z":50.40519505},{"x":116.49733902,"z":43.50957215},{"x":115.63538615,"z":43.50957215},{"x":115.63538615,"z":34.89004353},{"x":116.49733902,"z":34.89004353},{"x":116.49733902,"z":9.89341054},{"x":115.63538615,"z":9.89341054},{"x":115.63538615,"z":-44.40961977},{"x":114.77343329,"z":-44.40961977},{"x":114.77343329,"z":-60.78672414},{"x":113.91148043,"z":-60.78672414},{"x":113.91148043,"z":-69.40625276},{"x":113.04952757,"z":-69.40625276},{"x":113.04952757,"z":-72.85406421},{"x":112.18757471,"z":-72.85406421},{"x":112.18757471,"z":-76.30187566},{"x":111.32562184,"z":-76.30187566},{"x":111.32562184,"z":-78.88773424},{"x":110.46366898,"z":-78.88773424},{"x":110.46366898,"z":-81.47359283},{"x":109.60171612,"z":-81.47359283},{"x":109.60171612,"z":-84.92140428},{"x":108.73976326,"z":-84.92140428},{"x":108.73976326,"z":-97.85069721},{"x":109.60171612,"z":-97.85069721},{"x":109.60171612,"z":-98.71265007},{"x":110.46366898,"z":-98.71265007},{"x":110.46366898,"z":-99.57460293},{"x":111.32562184,"z":-99.57460293},{"x":111.32562184,"z":-100.43655579},{"x":112.18757471,"z":-100.43655579},{"x":112.18757471,"z":-104.7463201},{"x":111.32562184,"z":-104.7463201},{"x":111.32562184,"z":-105.60827296},{"x":110.46366898,"z":-105.60827296},{"x":110.46366898,"z":-106.47022583},{"x":109.60171612,"z":-106.47022583},{"x":109.60171612,"z":-107.33217869},{"x":108.73976326,"z":-107.33217869},{"x":108.73976326,"z":-108.19413155},{"x":107.8778104,"z":-108.19413155},{"x":107.8778104,"z":-109.05608441},{"x":107.01585753,"z":-109.05608441},{"x":107.01585753,"z":-109.91803727},{"x":106.15390467,"z":-109.91803727},{"x":106.15390467,"z":-110.77999014},{"x":105.29195181,"z":-110.77999014},{"x":105.29195181,"z":-111.641943},{"x":104.42999895,"z":-111.641943},{"x":104.42999895,"z":-112.50389586},{"x":103.56804609,"z":-112.50389586},{"x":103.56804609,"z":-113.36584872},{"x":102.70609322,"z":-113.36584872},{"x":102.70609322,"z":-114.22780158},{"x":101.84414036,"z":-114.22780158},{"x":101.84414036,"z":-115.08975445},{"x":97.53437605,"z":-115.08975445},{"x":97.53437605,"z":-114.22780158},{"x":96.67242319,"z":-114.22780158},{"x":96.67242319,"z":-113.36584872},{"x":95.81047033,"z":-113.36584872},{"x":95.81047033,"z":-112.50389586},{"x":94.94851747,"z":-112.50389586},{"x":94.94851747,"z":-111.641943},{"x":94.0865646,"z":-111.641943},{"x":94.0865646,"z":-110.77999014},{"x":79.43336595,"z":-110.77999014},{"x":79.43336595,"z":-111.641943},{"x":75.9855545,"z":-111.641943},{"x":75.9855545,"z":-112.50389586},{"x":69.95188447,"z":-112.50389586},{"x":69.95188447,"z":-113.36584872},{"x":63.91821444,"z":-113.36584872},{"x":63.91821444,"z":-114.22780158},{"x":58.74649726,"z":-114.22780158},{"x":58.74649726,"z":-115.08975445},{"x":33.74986427,"z":-115.08975445},{"x":33.74986427,"z":-115.95170731},{"x":0.56467908,"z":-115.95170731},{"x":0.56467908,"z":-128},{"x":128,"z":-128}],"pieces":[[{"x":128.0,"z":-128.0},{"x":0.5646791,"z":-128.0},{"x":0.5646791,"z":-115.9517073},{"x":33.7498643,"z":-115.9517073},{"x":33.7498643,"z":-115.0897545},{"x":58.7464973,"z":-115.0897545},{"x":58.7464973,"z":-114.2278016},{"x":63.9182144,"z":-114.2278016},{"x":63.9182144,"z":-113.3658487},{"x":69.9518845,"z":-113.3658487},{"x":69.9518845,"z":-112.5038959},{"x":75.9855545,"z":-112.5038959},{"x":75.9855545,"z":-111.641943},{"x":79.4333659,"z":-111.641943},{"x":79.4333659,"z":-110.7799901},{"x":94.0865646,"z":-110.7799901},{"x":94.0865646,"z":-111.641943},{"x":94.9485175,"z":-111.641943},{"x":94.9485175,"z":-112.5038959},{"x":95.8104703,"z":-112.5038959},{"x":95.8104703,"z":-113.3658487},{"x":96.6724232,"z":-113.3658487},{"x":96.6724232,"z":-114.2278016},{"x":97.5343761,"z":-114.2278016},{"x":97.5343761,"z":-115.0897545},{"x":101.8441404,"z":-115.0897545},{"x":101.8441404,"z":-114.2278016},{"x":102.7060932,"z":-114.2278016},{"x":102.7060932,"z":-113.3658487},{"x":103.5680461,"z":-113.3658487},{"x":103.5680461,"z":-112.5038959},{"x":104.4299989,"z":-112.5038959},{"x":104.4299989,"z":-111.641943},{"x":105.2919518,"z":-111.641943},{"x":105.2919518,"z":-110.7799901},{"x":106.1539047,"z":-110.7799901},{"x":106.1539047,"z":-109.9180373},{"x":107.0158575,"z":-109.9180373},{"x":107.0158575,"z":-109.0560844},{"x":107.8778104,"z":-109.0560844},{"x":107.8778104,"z":-108.1941315},{"x":108.7397633,"z":-108.1941315},{"x":108.7397633,"z":-107.3321787},{"x":109.6017161,"z":-107.3321787},{"x":109.6017161,"z":-106.4702258},{"x":110.463669,"z":-106.4702258},{"x":110.463669,"z":-105.608273},{"x":111.3256218,"z":-105.608273},{"x":111.3256218,"z":-104.7463201},{"x":112.1875747,"z":-104.7463201},{"x":112.1875747,"z":-100.4365558},{"x":111.3256218,"z":-100.4365558},{"x":111.3256218,"z":-99.5746029},{"x":110.463669,"z":-99.5746029},{"x":110.463669,"z":-98.7126501},{"x":109.6017161,"z":-98.7126501},{"x":109.6017161,"z":-97.8506972},{"x":108.7397633,"z":-97.8506972},{"x":108.7397633,"z":-84.9214043},{"x":109.6017161,"z":-84.9214043},{"x":109.6017161,"z":-81.4735928},{"x":110.463669,"z":-81.4735928},{"x":110.463669,"z":-78.8877342},{"x":111.3256218,"z":-78.8877342},{"x":111.3256218,"z":-76.3018757},{"x":112.1875747,"z":-76.3018757},{"x":112.1875747,"z":-72.8540642},{"x":113.0495276,"z":-72.8540642},{"x":113.0495276,"z":-69.4062528},{"x":113.9114804,"z":-69.4062528},{"x":113.9114804,"z":-60.7867241},{"x":114.7734333,"z":-60.7867241},{"x":114.7734333,"z":-44.4096198},{"x":115.6353862,"z":-44.4096198},{"x":115.6353862,"z":9.8934105},{"x":116.497339,"z":9.8934105},{"x":116.497339,"z":34.8900435},{"x":115.6353862,"z":34.8900435},{"x":115.6353862,"z":43.5095721},{"x":116.497339,"z":43.5095721},{"x":116.497339,"z":50.4051951},{"x":117.3592919,"z":50.4051951},{"x":117.3592919,"z":51.2671479},{"x":118.2212447,"z":51.2671479},{"x":118.2212447,"z":52.1291008},{"x":119.0831976,"z":52.1291008},{"x":119.0831976,"z":53.8530065},{"x":119.9451505,"z":53.8530065},{"x":119.9451505,"z":102.1223668},{"x":119.0831976,"z":102.1223668},{"x":119.0831976,"z":103.2925775},{"x":119.4003063,"z":103.2999699},{"x":123.171238,"z":104.8291059},{"x":125.6747978,"z":107.3141435},{"x":126.9864879,"z":110.8157339},{"x":126.391889,"z":114.536014},{"x":125.9788205,"z":114.9521614},{"x":125.9788205,"z":115.0516597},{"x":126.8407734,"z":115.0516597},{"x":126.8407734,"z":120.2233769},{"x":125.9788205,"z":120.2233769},{"x":125.9788205,"z":121.0853297},{"x":125.1168676,"z":121.0853297},{"x":125.1168676,"z":121.9472826},{"x":124.2549148,"z":121.9472826},{"x":124.2549148,"z":122.8092355},{"x":123.3929619,"z":122.8092355},{"x":123.3929619,"z":123.6711883},{"x":122.531009,"z":123.6711883},{"x":122.531009,"z":125.395094},{"x":116.497339,"z":125.395094},{"x":116.497339,"z":124.5331412},{"x":116.4687237,"z":124.5331412},{"x":114.6502165,"z":126.3652025},{"x":110.9344543,"z":126.9874106},{"x":107.4232202,"z":125.7017583},{"x":104.9196605,"z":123.2167207},{"x":103.362565,"z":119.4572478},{"x":103.3596191,"z":119.361424},{"x":83.7431303,"z":119.361424},{"x":83.7431303,"z":118.4994711},{"x":56.1606387,"z":118.4994711},{"x":56.1606387,"z":117.6375183},{"x":50.9889215,"z":117.6375183},{"x":50.9889215,"z":116.7755654},{"x":48.4030629,"z":116.7755654},{"x":48.4030629,"z":115.9136126},{"x":35.47377,"z":115.9136126},{"x":35.47377,"z":115.0516597},{"x":26.8542414,"z":115.0516597},{"x":26.8542414,"z":115.9136126},{"x":0.5646791,"z":115.9136126},{"x":0.5646791,"z":128.0},{"x":128.0,"z":128.0}]],"removedArea":118.536}];
// Local-space platform perimeter is the single source for rendering, healing and the editor.
function fountainOutline166(f){
 const r=f.radius||7.2;
 return [[-1.03,-.72],[1.03,-.72],[1.35,-.49],[1.52,-.12],[1.52,.27],[1.34,.70],[.98,1.08],[.51,1.32],[0,1.40],[-.51,1.32],[-.98,1.08],[-1.34,.70],[-1.52,.27],[-1.52,-.12],[-1.35,-.49]].map(([u,v])=>({u:u*r,v:v*r}));
}
function fountainPoint166(map,f,u,v){
 const b=f.team==='E'?map.enemyBase:map.allyBase,a=Number.isFinite(f.angle166)?f.angle166:Math.atan2(b.z-f.z,b.x-f.x),c=Math.cos(a),s=Math.sin(a);
 return {x:f.x-s*u+c*v,z:f.z+c*u+s*v};
}
function fountainPolygon166(map,f){return fountainOutline166(f).map(p=>fountainPoint166(map,f,p.u,p.v));}
function fountainInside166(map,f,p){
 const poly=fountainPolygon166(map,f);let sign=0;
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],cross=(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x);if(Math.abs(cross)<1e-7)continue;const s=Math.sign(cross);if(sign&&sign!==s)return false;sign=s;}return true;
}
function upgradeFountains166(map){
 if(!map||map.fountainLayout166)return map;
 // Upgrade once; legacy replays retain their recorded circular geometry.
 const hx=map.halfX||map.half||84,hz=map.halfZ||hx;
 for(const f of map.fountains28||[]){
  f.shape166='terrace';const b=f.team==='E'?map.enemyBase:map.allyBase;
  f.angle166=Math.atan2(b.z-f.z,b.x-f.x);
  const ps=fountainPolygon166(map,f),margin=2.3;
  const minX=Math.min(...ps.map(p=>p.x)),maxX=Math.max(...ps.map(p=>p.x)),minZ=Math.min(...ps.map(p=>p.z)),maxZ=Math.max(...ps.map(p=>p.z));
  f.x+=Math.max(0,-hx+margin-minX)-Math.max(0,maxX-hx+margin);
  f.z+=Math.max(0,-hz+margin-minZ)-Math.max(0,maxZ-hz+margin);
 }
 if(map.arena160&&typeof FOUNTAIN_TERRAIN166!=='undefined'){
  let changed=false;map.walls23=(map.walls23||[]).flatMap(w=>{const patch=FOUNTAIN_TERRAIN166.find(p=>p.id===w.id&&JSON.stringify(p.before)===JSON.stringify(w.points));if(!patch)return [w];changed=true;return patch.pieces.map((points,i)=>({...w,id:i?w.id+'-terrace-'+i:w.id,points}));});
  if(changed&&typeof Arena160!=='undefined'){map.solids23=Arena160.solids(map);map.solids149j=map.solids23;}
 }
 map.fountainLayout166={version:1,shape:'terraced-fan'};return map;
}
function installFountainRules166(F){
 const circle=F.contains;
 F.contains=function(map,team,p){const f=this.source28(map,team);return f?.shape166==='terrace'?fountainInside166(map,f,p):circle.call(this,map,team,p);};
}
function fountainSlots166(map,team,count,nav){
 const f=FOUNTAIN18.source28(map,team);if(f?.shape166!=='terrace')return fountainSlots165(map,team,count,nav);
 const r=f.radius,slots=[],preferences=count===1?[[0,.25]]:[[-.95,-.08],[-.49,.49],[0,.70],[.49,.49],[.95,-.08]];
 for(let i=0;i<count;i++){
  const q=preferences[i%preferences.length],preferred=fountainPoint166(map,f,q[0]*r,q[1]*r),clear=p=>fountainInside166(map,f,p)&&(!nav||nav.walkClear24(p.x,p.z));
  if(clear(preferred)&&slots.every(p=>Math.hypot(p.x-preferred.x,p.z-preferred.z)>3.5)){slots.push(preferred);continue;}
  let best=null,score=-Infinity;
  for(let u=-1.25*r;u<1.26*r;u+=.6)for(let v=-.48*r;v<1.15*r;v+=.6){const p=fountainPoint166(map,f,u,v);if(!clear(p))continue;const sep=slots.length?Math.min(...slots.map(q=>Math.hypot(p.x-q.x,p.z-q.z))):r;if(sep<3.5)continue;const s=sep-Math.hypot(p.x-preferred.x,p.z-preferred.z)*1.5;if(s>score){best=p;score=s;}}
  if(!best)throw Error('泉水缺少可通行的独立部署位：'+map.id+' / '+team);slots.push(best);
 }return slots;
}

installFountainRules166(FOUNTAIN18);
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

(()=>{const old=Match.prototype.snapshot;Match.prototype.snapshot=function(...a){const s=old.apply(this,a);s.squads166=this.squads166;return s;};})();

/* Shared authoritative Nearl / Wang rules. All visual events describe resolved state. */
function installOperators167(Match){
 const P=Match.prototype,O={};for(const k of ['stats','skill','attack','attackSlot149k','damage','move','intent','summon','itemActive160','heal','snapshot','visionSources','visible','ai','refreshSkills1512','equipmentResist160','neutralTick163'])O[k]=P[k];
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),isN=p=>p?.hero==='nearl2',isW=p=>p?.hero==='wang',rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1)),building=u=>['tower','base'].includes(u?.kind);
 const ns=p=>p.nearl167||(p.nearl167={charge:0,unlocked:false,r:null,rEnd:0,lockEnd:0,life:0,wasAlive:!!p.alive});
 const ws=p=>p.wang167||(p.wang167={black:7,white:3,nextBlack:0,nextWhite:0,cast:null,life:0,wasAlive:!!p.alive});
 const spec=(m,p)=>m.c.heroes[p.hero].mechanics167,unavailable=(m,p)=>!p?.alive||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t;
 const controlled=(m,p)=>(p.stun||0)>0||(p.air149y?.until||0)>m.t||(p.silence23||0)>0;
 const attackControlled=(m,p)=>(p.stun||0)>0||(p.air149y?.until||0)>m.t||(p.disarm23||0)>0;
 const locked=(m,p)=>isN(p)&&ns(p).lockEnd>m.t||isW(p)&&!!ws(p).cast;
 const legal=(m,p,u)=>u?.alive&&u!==p&&u.team!==p.team&&!building(u)&&!u.chess23&&u.kind!=='support1512'&&!m.schwarzUntargetable149m?.(u)&&!(u.timeEnd159F?.until>m.t);
 const landed=(m,p,u,hp,shield,id)=>u.hp<hp||(u.shield||0)<shield||m.events.some(e=>e.id>id&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
 P.event167=function(p,action,extra={}){this.emit({type:'operator167',hero:p.hero,from:p.id,team:p.team,x:p.x,z:p.z,action,...extra});};
 P.stop167=function(p){p.dest=null;p.goal=null;p.path=null;p.pathTime=0;p.target=null;p.input={x:0,z:0};p.inputTime=0;p.attackUntil=0;};
 P.stats=function(p){const out=O.stats.call(this,p);if(isN(p)&&ns(p).unlocked)p.ad+=10;return out;};
 P.attackSlot149k=function(p){return isN(p)?ns(p).rEnd>this.t?2:null:O.attackSlot149k.call(this,p);};
 P.nearlReduction167=function(u){if(!u?.alive||building(u)||u.nearlSun167||u.chess23||!['hero','minion','summon','sentry','construct'].includes(u.kind))return 0;return this.units.some(v=>v.alive&&v.nearlSun167&&v.team===u.team&&v.expires167>this.t&&D(v,u)<=8)?.1:0;};
 P.equipmentResist160=function(p,u,magic){const n=O.equipmentResist160.call(this,p,u,magic);return magic&&this.wangHit167?.owner===p.id&&this.wangHit167.target===u.id?Math.max(0,n-this.wangHit167.pen):n;};
 P.cancelNearl167=function(p,reason){const s=ns(p);if(!s.r)return;const cast=s.r;s.r=null;p.skillCd[2]=cast.cd;this.event167(p,'rCancel',{slot:2,to:cast.target,reason});};
 P.nearlCharge167=function(p,u){if(!isN(p)||!p.skillLv?.[0]||ns(p).unlocked||u.noBounty149f||u.training||u.dummy||!['hero','minion','camp','crab'].includes(u.kind))return;const s=ns(p),n=u.kind==='hero'||u.epic163||u.boss23?8:u.kind==='minion'?1:['red','blue','golem'].includes(u.camp)?4:2;s.charge=Math.min(40,s.charge+n);if(s.charge===40){s.unlocked=true;this.stats(p);}this.event167(p,'charge',{charge:s.charge,unlocked:s.unlocked});};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){
  if(u?.wangPiece167||u?.nearlSun167&&p?.team===u.team)return;
  const alive=!!u?.alive,hp=u?.hp,shield=u?.shield||0,id=this.eventSeq||0;
  const out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);
  if(alive&&isN(u)&&ns(u).r&&p?.team!==u.team&&landed(this,p,u,hp,shield,id))this.cancelNearl167(u,'受到攻击');
  if(alive&&!u.alive&&!u.deathHandled167){u.deathHandled167=true;const owner=u.kind==='hero'?this.creditedHero170(p,u):(p?.kind==='hero'?p:this.players.find(a=>a.id===p?.owner));if(owner){this.nearlCharge167(owner,u);if(isW(owner)&&u.kind==='hero'&&!u.noBounty149f){const s=ws(owner);s.black=Math.min(7,s.black+2);this.wangCharges167(owner);this.event167(owner,'stock',{black:s.black,white:s.white,reason:'kill'});}}}
  return out;
 };
 P.heal=function(u,...a){if(u?.nearlSun167)return 0;return O.heal.call(this,u,...a);};
 P.nearlCleanse167=function(p){let removed=false;for(const k of ['stun','root23','slow','silence23','disarm23','fear23','taunt23','suppress23'])if((p[k]||0)>0){p[k]=0;removed=true;}for(const k of ['air149y','charm23','knockback149y','push149y','displacement149y'])if(p[k]&&(p[k].until>this.t||p[k].t>0||k==='charm23')){p[k]=null;removed=true;}delete p.slowPct23;return removed;};
 P.nearlSunSpawn167=function(p){const v=spec(this,p).e;for(const u of this.units)if(u.nearlSun167&&u.owner===p.id)u.alive=false;
  const u=this.add({id:'sun167-'+ ++this.seq,kind:'sentry',name:'耀阳',team:p.team,owner:p.id,nearlSun167:true,radius149:0,noBounty149f:true,x:p.x,z:p.z,maxHp:p.maxHp*v.hp,armor:0,mr:0,ad:0,range:0,speed:0,atkCd:999,cd:999,items:[],buffs:{},respawn:0,expires167:this.t+v.life,born167:this.t});
  this.event167(p,'sunBorn',{slot:1,summonId:u.id,duration:v.life,radius:v.radius});return u;
 };
 P.neutralTick163=function(u,dt){if(u.alive&&!u.returning163&&u.kind!=='crab'){const sun=this.units.filter(v=>v.alive&&v.nearlSun167&&v.expires167>this.t&&D(v,u)<=(this.c.heroes.nearl2?.mechanics167?.e?.radius||9.2)&&D(v,u.home)<(u.leash163||19)).sort((a,b)=>D(a,u)-D(b,u)||a.id.localeCompare(b.id))[0];if(sun)u.target=sun.id;}return O.neutralTick163.call(this,u,dt);};
 P.nearlSkill167=function(p,i,point){const s=ns(p),v=spec(this,p),sk=this.c.heroes.nearl2.skills[i];if(unavailable(this,p)||s.lockEnd>this.t||!p.skillLv?.[i]||p.skillCd[i]>1e-7||p.mp<sk.mana||i!==1&&controlled(this,p)||i===2&&s.r)return false;
  let target,pt=point;if(i===2){target=this.players.find(a=>a.id===point?.target&&a.team!==p.team&&a.alive&&!this.schwarzUntargetable149m?.(a));if(!target&&validPoint(point))target=this.players.filter(a=>a.team!==p.team&&a.alive&&!this.schwarzUntargetable149m?.(a)&&D(a,point)<=4).sort((a,b)=>D(a,point)-D(b,point))[0];if(!target)return false;}if(i===0&&!validPoint(point))return false;
  p.mp-=sk.mana;this.cancelRecall(p,'技能中断');this.fountainSpeedCancel159g?.(p);const cd=v[['q','e','r'][i]].cd[rank(p,i)]*100/(100+Math.max(0,p.haste||0));
  if(i===0){p.skillCd[0]=cd;const origin={x:p.x,z:p.z},angle=Math.atan2(pt.z-p.z,pt.x-p.x),n=v.q.base[rank(p,0)]+p.ad*v.q.ad,life=s.life;p.anim='attack';p.animUntil=this.t+.3;this.event167(p,'qCast',{slot:0,tx:pt.x,tz:pt.z,radius:v.q.range});this.pending13.push({at:this.t+v.q.windup,run:()=>{if(!p.alive||ns(p).life!==life)return;for(const u of this.units.filter(u=>legal(this,p,u)&&D(u,origin)<=v.q.range)){const da=Math.atan2(Math.sin(Math.atan2(u.z-origin.z,u.x-origin.x)-angle),Math.cos(Math.atan2(u.z-origin.z,u.x-origin.x)-angle));if(Math.abs(da)>v.q.angle/2)continue;const hp=u.hp,sh=u.shield||0,id=this.eventSeq;this.damage(p,u,n,false,false,0);if(landed(this,p,u,hp,sh,id)&&u.alive)this.control23(u,'stun',v.q.stun);this.event167(p,'qHit',{slot:0,to:u.id,x:u.x,z:u.z});}}});}
  if(i===1){const cleanse=this.nearlCleanse167(p);p.skillCd[1]=cd+(cleanse?v.e.cleansePenalty:0);this.nearlSunSpawn167(p);for(const u of this.units.filter(u=>legal(this,p,u)&&D(p,u)<=v.e.radius))this.damage(p,u,(v.e.base[rank(p,1)]+p.ad*v.e.ad)*(u.kind==='hero'?v.e.heroMultiplier:1),false,false,1);this.event167(p,'eCast',{slot:1,radius:v.e.radius,cleanse});}
  if(i===2){s.r={target:target.id,end:this.t+v.r.delay,cd,life:s.life};p.skillCd[2]=cd;this.event167(p,'rWarning',{slot:2,to:target.id,duration:v.r.delay});}
  this.emit({type:'skill',hero:'nearl2',from:p.id,team:p.team,slot:i,x:i===0?pt.x:p.x,z:i===0?pt.z:p.z,ox:p.x,oz:p.z});return true;
 };
 P.nearlArrival167=function(p){const s=ns(p),r=s.r,u=this.players.find(a=>a.id===r.target);if(!u?.alive)return this.cancelNearl167(p,'目标阵亡');if(unavailable(this,p)||this.schwarzUntargetable149m?.(u))return this.cancelNearl167(p,'目标不可选中');let at=null;const a=Math.atan2(p.z-u.z,p.x-u.x);for(const radius of [2,2.8,3.6]){for(const offset of [0,.5,-.5,1,-1,1.57,-1.57,Math.PI]){const pt={x:u.x+Math.cos(a+offset)*radius,z:u.z+Math.sin(a+offset)*radius},q=this.nav.resolve(pt.x,pt.z);if(D(q,pt)<.25&&this.clearLine23(u,q)){at=q;break;}}if(at)break;}if(!at)return this.cancelNearl167(p,'没有合法落点');s.r=null;p.skillCd[2]=r.cd;p.x=at.x;p.z=at.z;this.stop167(p);s.lockEnd=0;s.rEnd=this.t+10;this.with149k(p,2,()=>this.shield23(p,p,p.maxHp*.25,10));this.event167(p,'rArrival',{slot:2,to:u.id,duration:10,lock:0});};
 P.nearlAttack167=function(p,u,...args){if(unavailable(this,p)||attackControlled(this,p)||p.cd>0||!u?.alive||u.team===p.team||u.chess23||this.schwarzUntargetable149m?.(u)||!this.visible(p.team,u)||D(p,u)>p.range+1||this.attackMovementBlocked153?.(p))return false;
  const s=ns(p),life=s.life,r=s.rEnd>this.t,charged=s.unlocked,red=!!p.buffs?.red,damage=p.ad+(red?18:0);if(red)u.slow=Math.max(u.slow||0,1.5);p.cd=p.atkCd;this.startAttackMovement153?.(p,p.cd);this.fountainSpeedCancel159g?.(p);p.anim='attack';p.animUntil=this.t+(p.attackDuration153||.5);if(Math.abs(u.z-p.z)>.01)p.face=u.z>=p.z?1:-1;
  this.emit({type:'attack',hero:'nearl2',from:p.id,to:u.id,team:p.team,x:u.x,z:u.z,ox:p.x,oz:p.z,slot:r?2:null,nearlR167:r,nearlQ167:charged,attackDuration153:p.attackDuration153,attackMoveUntil153:p.attackMoveUntil153});
  this.pending13.push({at:this.t+Math.min(.22,(p.attackDuration153||.5)*.45),run:()=>{if(!p.alive||ns(p).life!==life||!u.alive)return;const hp=u.hp,sh=u.shield||0,id=this.eventSeq,ctx=p.oldBasic154,basic=p.basic23;p.oldBasic154={primary:u,rewarded:false};p.basic23=true;try{this.damage(p,u,damage,false,false,null);}finally{p.oldBasic154=ctx;p.basic23=basic;}if(landed(this,p,u,hp,sh,id)){if(r&&u.alive&&!building(u)){const ex=this.extra23;this.extra23=true;try{this.damage(p,u,u.maxHp*.03,false,true,3,true,2);}finally{this.extra23=ex;}}this.event167(p,'attackHit',{to:u.id,x:u.x,z:u.z,r,charged});}}});return true;
 };
 P.wangCharges167=function(p){const s=ws(p);if(s.black>=7)s.nextBlack=0;else if(!s.nextBlack)s.nextBlack=this.t+5;if(s.white>=3)s.nextWhite=0;else if(!s.nextWhite)s.nextWhite=this.t+10;p.skillCd[0]=Math.max(0,p.wangPlaceQ167-this.t||0,s.black?0:s.nextBlack-this.t);p.skillCd[1]=Math.max(0,p.wangPlaceE167-this.t||0,s.white?0:s.nextWhite-this.t);};
 P.wangPieces167=function(p,color){return this.units.filter(u=>u.alive&&u.wangPiece167&&u.owner===p.id&&(!color||u.color167===color));};
 P.wangRemove167=function(u,reason){if(!u.alive)return;u.alive=false;for(const child of this.units)if(child.wangParent167===u.id)child.alive=false;const p=this.players.find(p=>p.id===u.owner);if(p)this.event167(p,'pieceEnd',{summonId:u.id,color:u.color167,reason,x:u.x,z:u.z});};
 /* WANG_SEPARATION172_BEGIN */
// Original stone24 chess-body width is 3.3 world units; 6.6 centers leave
// approximately one whole piece between their silhouettes.
P.wangPlacement172=function(p,point,color,castRange=Infinity){
 const gap=6.6,footprint=1.65,epsilon=1e-7,v=spec(this,p)[color],link=spec(this,p).black.link;
 const mains=this.wangPieces167(p,color).filter(u=>!u.wangParent167).sort((a,b)=>a.born167-b.born167||a.id.localeCompare(b.id));
 const replace=mains.slice(0,Math.max(0,mains.length-v.max+1)),removed=new Set(replace.map(u=>u.id));
 const occupied=this.units.filter(u=>u.alive&&u.wangPiece167&&!removed.has(u.id)&&!removed.has(u.wangParent167));
 const boardAt=at=>(this.boards167||[]).find(b=>b.owner===p.id&&b.end>this.t&&Math.abs(at.x-b.x)<=b.half&&Math.abs(at.z-b.z)<=b.half),requestedBoard=boardAt(point);
 const separate=at=>occupied.every(u=>D(u,at)>=gap-epsilon);
 const clear=at=>{
  if(!this.nav.inside149h(at.x,at.z)||!this.nav.walkClear24(at.x,at.z))return false;
  // Check the model footprint too; do not resolve/clamp individual extras
  // onto a shared boundary point. walkClear already includes body clearance.
  const radius=footprint-.65;
  for(let i=0;i<16;i++){const a=i*Math.PI/8,x=at.x+Math.cos(a)*radius,z=at.z+Math.sin(a)*radius;if(!this.nav.inside149h(x,z)||!this.nav.walkClear24(x,z))return false;}
  return true;
 };
 const mainLegal=at=>D(p,at)<=castRange+epsilon&&(!requestedBoard||Math.abs(at.x-requestedBoard.x)<=requestedBoard.half&&Math.abs(at.z-requestedBoard.z)<=requestedBoard.half)&&separate(at)&&clear(at);
 let main=mainLegal(point)?{x:point.x,z:point.z}:null;
 const facing=p.team==='A'?0:Math.PI;
 // Search the nearest ring first. A full site rejects the cast before costs
 // or oldest-piece replacement, rather than silently stacking a main.
 for(let ring=1;!main&&ring<=12;ring++)for(let i=0;i<48;i++){
  const a=facing+i*Math.PI/24,r=3.3*ring/12,at={x:point.x+Math.cos(a)*r,z:point.z+Math.sin(a)*r};
  if(mainLegal(at)){main=at;break;}
 }
 if(!main)return null;
 occupied.push(main);const board=boardAt(main),requested=board?3:color==='black'?1:0,extras=[];
 for(let i=0;i<requested;i++){
  const base=facing+i*2*Math.PI/requested;let found=null;
  // Keep black extras directly linked to the main without enlarging link7.
  // Search alternate directions/radii deterministically when a slot is busy.
  for(const r of [gap,(gap+link)/2,link-epsilon]){
   if(found||r<gap-epsilon)continue;
   for(let j=0;j<36;j++){
    const step=j===0?0:(j%2?1:-1)*Math.ceil(j/2),angle=base+step*Math.PI/18,at={x:main.x+Math.cos(angle)*r,z:main.z+Math.sin(angle)*r};
    if(separate(at)&&clear(at)&&(color!=='black'||D(main,at)<=link+epsilon&&this.clearLine23(main,at))){found=at;break;}
   }
  }
  if(found){extras.push(found);occupied.push(found);}
 }
 return {main,extras,replace,board:!!board,requested};
};
P.wangSpawn167=function(p,pt,color,placement172){
 const v=spec(this,p)[color],plan=placement172||this.wangPlacement172(p,pt,color);if(!plan)return null;
 for(const old of plan.replace)this.wangRemove167(old,'replace');
 const create=(at,parent=null)=>this.add({id:'piece167-'+ ++this.seq,kind:'chess167',name:color==='black'?'黑棋':'白棋',chess23:true,wangPiece167:true,team:p.team,owner:p.id,x:at.x,z:at.z,maxHp:1,hp:1,ad:0,armor:0,mr:0,noBar23:true,noBounty149f:true,items:[],buffs:{},respawn:0,color167:color,wangParent167:parent,born167:this.t,expires167:this.t+v.lifetime,armed167:this.t+v.arm,rank167:rank(p,color==='black'?0:1),active167:false,groupSize167:1});
 const u=create(plan.main);for(const at of plan.extras)create(at,u.id);
 this.event167(p,'pieceBorn',{slot:color==='black'?0:1,color,summonId:u.id,x:u.x,z:u.z,extra:plan.extras.length,requestedExtra172:plan.requested,empowered:plan.board});return u;
};
module.exports.WangSeparation172=Object.freeze({version:'1.7.2-wang-separation-1',centerGap:6.6,bodyWidth:3.3,mainSearchRadius:3.3,extraSearchLimit:7,stackingFallback:false});
/* WANG_SEPARATION172_END */
 P.wangSkill167=function(p,i,point){if(unavailable(this,p)||controlled(this,p)||ws(p).cast||!p.skillLv?.[i]||this.aiBlock167===p.id)return false;const s=ws(p),v=spec(this,p),sk=this.c.heroes.wang.skills[i];this.wangCharges167(p);if(p.mp<sk.mana||p.skillCd[i]>1e-7||!validPoint(point)||i===0&&!s.black||i===1&&!s.white)return false;const d=D(p,point),length=sk.range,raw={x:p.x+(point.x-p.x)*Math.min(1,length/(d||1)),z:p.z+(point.z-p.z)*Math.min(1,length/(d||1))},pt=this.nav.resolve(raw.x,raw.z);if(D(pt,raw)>1||!this.nav.inside149h(pt.x,pt.z))return false;
  let placement172=null;if(i<2){placement172=this.wangPlacement172(p,pt,i===0?'black':'white',length);if(!placement172)return false;pt.x=placement172.main.x;pt.z=placement172.main.z;}
  p.mp-=sk.mana;this.cancelRecall(p,'技能中断');this.fountainSpeedCancel159g?.(p);p.anim='attack';p.animUntil=this.t+.25;
  if(i<2){if(i===0){s.black--;p.wangPlaceQ167=this.t+.35;}else{s.white--;p.wangPlaceE167=this.t+.6;}this.wangSpawn167(p,pt,i===0?'black':'white',placement172);this.wangCharges167(p);}else{s.cast={x:pt.x,z:pt.z,end:this.t+1,life:s.life,rank:rank(p,2)};p.skillCd[2]=v.r.cd[rank(p,2)]*100/(100+Math.max(0,p.haste||0));this.stop167(p);this.event167(p,'boardWarning',{slot:2,x:pt.x,z:pt.z,half:v.r.half,duration:1});}
  this.emit({type:'skill',hero:'wang',from:p.id,team:p.team,slot:i,x:pt.x,z:pt.z,ox:p.x,oz:p.z,rework167:true});return true;
 };
 P.wangGroups167=function(p){const all=this.wangPieces167(p,'black'),left=new Set(all),out=[],v=spec(this,p).black;while(left.size){const root=left.values().next().value,group=[root];left.delete(root);for(let i=0;i<group.length;i++)for(const u of [...left])if(D(u,group[i])<=v.link&&this.clearLine23(u,group[i])){left.delete(u);group.push(u);}out.push(group);}for(const group of out)for(const u of group){u.active167=group.length>=2;u.groupSize167=group.length;}return out;};
 P.wangHitPiece167=function(p,piece,u,n,pen=0){const ctx=this.wangHit167,ex=this.extra23;this.wangHit167={owner:p.id,target:u.id,pen};const source=p.alive?p:{...p,alive:true};try{this.damage(source,u,n,true,false,piece.color167==='black'?0:1);}finally{this.wangHit167=ctx;this.extra23=ex;}};
 P.wangExplode167=function(p,group){const v=spec(this,p).black,pen=Math.min(v.maxPenetration,group.length*v.penetration);for(const u of group)u.alive=false;for(const piece of group){const amount=(v.base[piece.rank167]+(p.ap||0)*v.ap)*(piece.wangParent167?v.extraDamage:1);for(const u of this.units.filter(u=>legal(this,p,u)&&D(u,piece)<=v.radius)){this.wangHitPiece167(p,piece,u,amount,pen);if(u.alive){u.slow=Math.max(u.slow||0,v.slowTime);u.slowPct23=Math.max(u.slowPct23||0,v.slow);}}}this.event167(p,'chain',{slot:0,count:group.length,pen,pieces:group.map(u=>({id:u.id,x:u.x,z:u.z,extra:!!u.wangParent167})),x:group[0].x,z:group[0].z,radius:v.radius});};
 P.boardInside167=function(b,u){return Math.abs(u.x-b.x)<=b.half&&Math.abs(u.z-b.z)<=b.half;};
 P.boardConstraints167=function(u){return (this.boards167||[]).filter(b=>b.end>this.t&&b.team!==u.team&&u.alive&&b.caught[u.id]);};
 P.boardHook167=function(u){if(u.boardHooked167)return;u.boardHooked167=true;const m=this;for(const key of ['x','z']){let value=u[key];Object.defineProperty(u,key,{configurable:true,enumerable:true,get(){return value;},set(n){if(!Number.isFinite(n))return;for(const b of m.boardConstraints167(u))n=Math.max(b[key]-b.half+.25,Math.min(b[key]+b.half-.25,n));value=n;}});}};
 P.wangUpdate167=function(dt){
  for(const p of this.players.filter(isW)){const s=ws(p);if(p.alive)delete p.deathHandled167;if(!p.alive&&s.wasAlive){s.wasAlive=false;s.life++;s.cast=null;}if(p.alive&&!s.wasAlive)s.wasAlive=true;
   while(s.nextBlack&&s.nextBlack<=this.t+1e-8&&s.black<7){s.black++;s.nextBlack=s.black<7?s.nextBlack+5:0;}while(s.nextWhite&&s.nextWhite<=this.t+1e-8&&s.white<3){s.white++;s.nextWhite=s.white<3?s.nextWhite+10:0;}this.wangCharges167(p);
   if(s.cast&&(controlled(this,p)||!p.alive)){s.cast=null;this.event167(p,'boardCancel',{slot:2});}else if(s.cast&&s.cast.end<=this.t){const c=s.cast,v=spec(this,p).r;s.cast=null;this.boards167=(this.boards167||[]).filter(b=>b.owner!==p.id);this.boards167.push({id:'board167-'+ ++this.seq,owner:p.id,team:p.team,x:c.x,z:c.z,half:v.half,start:this.t,end:this.t+v.duration[c.rank],caught:{}});s.black=Math.min(7,s.black+5);s.white=Math.min(3,s.white+2);this.wangCharges167(p);this.event167(p,'boardBorn',{slot:2,x:c.x,z:c.z,half:v.half,duration:v.duration[c.rank]});}
  }
  for(const u of this.units.filter(u=>u.wangPiece167&&u.alive))if(u.expires167<=this.t)this.wangRemove167(u,'expire');
  this.boards167=(this.boards167||[]).filter(b=>b.end>this.t);
  for(const b of this.boards167)for(const u of this.units)if(u.alive&&u.team!==b.team&&u.team!=='N'&&!building(u)&&!u.chess23&&u.kind!=='support1512'&&this.boardInside167(b,u)){b.caught[u.id]=true;this.boardHook167(u);}else if(!u.alive)delete b.caught[u.id];
  if(this.t<(this.wangScan167||0))return;this.wangScan167=this.t+.1;
  for(const p of this.players.filter(isW)){for(const g of this.wangGroups167(p))if(g.length>=2&&g.some(a=>a.armed167<=this.t&&this.units.some(u=>legal(this,p,u)&&D(u,a)<=spec(this,p).black.contact)))this.wangExplode167(p,g);
   const v=spec(this,p).white,whites=this.wangPieces167(p,'white').filter(u=>u.armed167<=this.t);for(const u of this.units.filter(u=>legal(this,p,u))){const near=whites.filter(a=>a.alive&&D(a,u)<=v.aura).length;if(near){u.slow=Math.max(u.slow||0,.25);u.slowPct23=Math.max(u.slowPct23||0,Math.min(3,near)*v.slow);this.recordHeroDebuff170(p,u,.25,Math.min(3,near)*v.slow);}}
   /* WANG_RADIUS171_WHITE_BEGIN */
   for(const piece of whites){
    if(!piece.alive)continue;
    const trigger=this.units.filter(u=>legal(this,p,u)&&D(u,piece)<=v.contact).sort((a,b)=>D(a,piece)-D(b,piece))[0];if(!trigger)continue;
    const radius=v.radius,stun=v.stun*(piece.wangParent167?v.extraControl:1),amount=v.base[piece.rank167]+(p.ap||0)*v.ap;let hits=0;
    for(const target of this.units.filter(u=>legal(this,p,u)&&D(u,piece)<=radius)){
     const hp=target.hp,sh=target.shield||0,id=this.eventSeq;this.wangHitPiece167(p,piece,target,amount);
     if(landed(this,p,target,hp,sh,id)){hits++;if(target.alive)this.control23(target,'stun',stun);}
    }
    piece.alive=false;this.event167(p,'whiteHit',{slot:1,to:trigger.id,summonId:piece.id,x:piece.x,z:piece.z,stun,radius,hits});
   }
   /* WANG_RADIUS171_WHITE_END */
  }
 };
 P.update167=function(dt){
  if(!this.c.heroes.nearl2||dt<=0)return;for(const u of this.units)if(u.alive)delete u.deathHandled167;
  for(const p of this.players.filter(isN)){const s=ns(p);if(!p.alive&&s.wasAlive){this.cancelNearl167(p,'自身阵亡');s.life++;s.wasAlive=false;s.rEnd=0;s.lockEnd=0;}else if(p.alive&&!s.wasAlive)s.wasAlive=true;
   if(s.r){const u=this.players.find(a=>a.id===s.r.target);if(!u?.alive)this.cancelNearl167(p,'目标阵亡');else if(s.r.end<=this.t)this.nearlArrival167(p);}if(s.lockEnd>this.t){this.stop167(p);p.anim='idle';}}
  for(const u of this.units)if(u.nearlSun167&&u.expires167<=this.t)u.alive=false;
  this.wangUpdate167(dt);this.units=this.units.filter(u=>!(u.wangPiece167||u.nearlSun167)||u.alive);
 };
 P.operatorSkill167=function(p,i,point){return isN(p)?this.nearlSkill167(p,i,point):this.wangSkill167(p,i,point);};
 P.attack=function(p,u,...args){if(locked(this,p))return false;return O.attack.call(this,p,u,...args);};
 P.skill=function(p,i,point,...args){if(locked(this,p))return false;if((isN(p)||isW(p))&&(!Number.isInteger(i)||i<0||i>2||this.aiBlock167===p.id))return false;const out=O.skill.call(this,p,i,point,...args);if(out&&isN(p)&&i===2&&ns(p).r){ns(p).r.cd=p.skillCd[2];p.skillCd[2]=0;}return out;};
 P.move=function(p,...a){if(locked(this,p))return false;return O.move.call(this,p,...a);};
 P.summon=function(p,...a){if(locked(this,p))return false;return O.summon.call(this,p,...a);};
 P.itemActive160=function(p,...a){if(locked(this,p))return false;return O.itemActive160.call(this,p,...a);};
 P.intent=function(id,c,...a){const p=this.players.find(p=>p.id===id);if(locked(this,p)&&['move','moveTo','attack','skill','recall','heal','summon','item160'].includes(c?.type))return false;return O.intent.call(this,id,c,...a);};
 P.visionSources=function(team){const out=O.visionSources.call(this,team).filter(v=>!v.wangVision167&&Number.isFinite(v.r)&&v.r>0);for(const u of this.units)if(u.wangPiece167&&u.color167==='white'&&u.alive&&u.team===team)out.push({x:u.x,z:u.z,r:7,kind:'construct',detectR:0,owner:u.owner,wangVision167:true});return out;};
 P.refreshSkills1512=function(p,...a){const out=O.refreshSkills1512.call(this,p,...a);if(isW(p)){const s=ws(p);s.black=7;s.white=3;s.nextBlack=0;s.nextWhite=0;p.wangPlaceQ167=0;p.wangPlaceE167=0;this.wangCharges167(p);}return out;};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);if(!this.c.heroes.nearl2)return out;const lookup=SnapshotIndex173.map(this,'units');for(const row of [...out.units,...out.roster]){const u=lookup.get(row.id);if(isN(u)){const s=ns(u);row.nearl167={charge:s.charge,unlocked:s.unlocked,rWait:s.r?Math.max(0,s.r.end-this.t):0,target:s.r?.target||null,rRemaining:Math.max(0,s.rEnd-this.t),lock:Math.max(0,s.lockEnd-this.t)};}if(isW(u)){const s=ws(u);row.wang167={black:s.black,white:s.white,blackNext:s.nextBlack?Math.max(0,s.nextBlack-this.t):0,whiteNext:s.nextWhite?Math.max(0,s.nextWhite-this.t):0,mainBlack:this.wangPieces167(u,'black').filter(a=>!a.wangParent167).length,mainWhite:this.wangPieces167(u,'white').filter(a=>!a.wangParent167).length,cast:s.cast?Math.max(0,s.cast.end-this.t):0};if(row.v23){row.v23.q=s.black;row.v23.qAt=s.nextBlack;}}if(u?.wangPiece167||u?.nearlSun167)for(const k of ['wangPiece167','nearlSun167','owner','color167','wangParent167','born167','expires167','armed167','active167','groupSize167','noBar23','noBounty149f'])if(u[k]!==undefined)row[k]=u[k];}
  const ids=new Set(out.units.map(u=>u.id));out.boards167=(this.boards167||[]).filter(b=>!team||b.team===team||this.visible(team,b)||Object.keys(b.caught).some(id=>lookup.get(id)?.team===team)).map(({caught,...b})=>({...b}));out.warnings167=this.players.filter(p=>isN(p)&&ns(p).r).filter(p=>!team||p.team===team||lookup.get(ns(p).r.target)?.team===team).map(p=>({owner:p.id,team:p.team,target:ns(p).r.target,remaining:Math.max(0,ns(p).r.end-this.t)}));
  for(const e of this.events)if(e.type==='operator167'&&e.action==='rWarning'&&this.t-e.time<1.2&&(!team||e.team===team||lookup.get(e.to)?.team===team)&&!out.events.some(a=>a.id===e.id))out.events.push({...e});if(team)out.events=out.events.map(e=>{if(e.type!=='operator167'||e.action!=='rWarning'||e.team===team)return e;const safe={...e};for(const k of ['x','z','ox','oz','tx','tz'])delete safe[k];return safe;});out.events.sort((a,b)=>a.id-b.id);return out;
 };
 P.ai=function(p,dt){if(!isN(p)&&!isW(p))return O.ai.call(this,p,dt);const old=this.aiBlock167;this.aiBlock167=p.id;let out;try{out=O.ai.call(this,p,dt);}finally{this.aiBlock167=old;}if(unavailable(this,p)||locked(this,p)||this.t<(p.think167||0))return out;p.think167=this.t+.45;const enemies=this.enemies(p,30).filter(u=>legal(this,p,u)),u=enemies.find(u=>u.kind==='hero')||enemies[0];if(isN(p)){if(u&&D(u,p)<=9)this.skill(p,0,u);if(u&&(D(u,p)<=8||p.hp<p.maxHp*.6))this.skill(p,1,p);if(!ns(p).r&&p.hp>p.maxHp*.65&&!enemies.some(u=>D(u,p)<14)){const target=this.players.filter(u=>u.team!==p.team&&u.alive&&this.visible(p.team,u)&&D(u,p)>24&&this.players.some(a=>a.team===p.team&&a.alive&&D(a,u)<16)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(target)this.skill(p,2,{x:target.x,z:target.z,target:target.id});}}else if(u){if(enemies.filter(a=>a.kind==='hero'&&D(a,u)<10).length>=2&&!this.boards167?.some(b=>b.owner===p.id))this.skill(p,2,u);this.skill(p,1,u);this.skill(p,0,u);}return out;};
}
installOperators167(Match);

/* Cache static Wang groups without changing the original line-of-sight rules.
 * Only the stock, pure Navigator/grid implementation is cached. Custom collision
 * functions retain the uncached algorithm. Exact cell comparisons avoid hashes
 * and detect in-place editor changes, including mutations of a solid's x/z/r.
 */
function installPerformanceCore167(Match){
 const P=Match.prototype;if(P.performanceCore167)return;P.performanceCore167=true;
 const uncached=P.wangGroups167,line=P.clearLine23;
 Object.defineProperty(P,'wangGroupsUncached167',{configurable:true,value:uncached});
 const stockLine="function(a,b){const n=Math.ceil(D(a,b)/.4);for(let j=1;j<n;j++){const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;if(this.nav.near(x,z).some(s=>Math.hypot(s.x-x,s.z-z)<s.r+.3))return false;}return true;}";
 const stockNear="near(x,z){return this.grid.get(Math.floor(x/6)+','+Math.floor(z/6))||[];}";
 const cacheableLine=typeof line==='function'&&Function.prototype.toString.call(line)===stockLine;
 const revision=n=>[n.revision167,n.revision,n.version];
 const sameRevision=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
 const count=m=>m.wangGroupPerformance167||(m.wangGroupPerformance167={calls:0,hits:0,rebuilds:0,fallbacks:0,lineChecks:0,cellChecks:0,solidChecks:0});
 function eligible(m){const n=m.nav;return cacheableLine&&m.clearLine23===line&&n?.grid instanceof Map&&typeof n.near==='function'&&Function.prototype.toString.call(n.near)===stockNear;}
 function dependencies(n,all,link){
  const keys=new Set();for(let i=0;i<all.length;i++)for(let k=i+1;k<all.length;k++){
   const a=all[i],b=all[k],d=Math.hypot(a.x-b.x,a.z-b.z);if(d>link)continue;
   const steps=Math.ceil(d/.4);for(let j=1;j<steps;j++)keys.add(Math.floor((a.x+(b.x-a.x)*j/steps)/6)+','+Math.floor((a.z+(b.z-a.z)*j/steps)/6));
  }
  return [...keys].map(key=>{const a=n.grid.get(key);return{key,array:a,solids:(a||[]).map(s=>[s,s.x,s.z,s.r])};});
 }
 function navigationUnchanged(n,c,stats){
  if(c.nav!==n||c.grid!==n.grid||c.near!==n.near||!sameRevision(c.revision,revision(n)))return false;
  for(const d of c.dependencies){stats.cellChecks++;const a=n.grid.get(d.key);if(a!==d.array||(a?.length||0)!==d.solids.length)return false;
   for(let i=0;i<d.solids.length;i++){stats.solidChecks++;const s=a[i],old=d.solids[i];if(s!==old[0]||!Object.is(s.x,old[1])||!Object.is(s.z,old[2])||!Object.is(s.r,old[3]))return false;}
  }return true;
 }
 function piecesUnchanged(all,c,link){return Object.is(link,c.link)&&all.length===c.pieces.length&&all.every((u,i)=>{const p=c.pieces[i];return u===p[0]&&u.id===p[1]&&Object.is(u.x,p[2])&&Object.is(u.z,p[3]);});}
 function flags(groups){for(const group of groups)for(const u of group){u.active167=group.length>=2;u.groupSize167=group.length;}}
 P.invalidateWangGroups167=function(owner){if(owner===undefined)this.wangGroupsCache167?.clear();else this.wangGroupsCache167?.delete(typeof owner==='object'?owner.id:owner);};
 P.wangGroups167=function(p){
  const stats=count(this);stats.calls++;if(!eligible(this)){stats.fallbacks++;this.invalidateWangGroups167(p);return uncached.call(this,p);}
  const all=this.wangPieces167(p,'black'),link=this.c.heroes[p.hero].mechanics167.black.link;
  const caches=this.wangGroupsCache167||(this.wangGroupsCache167=new Map()),cached=caches.get(p.id);
  if(cached&&piecesUnchanged(all,cached,link)&&navigationUnchanged(this.nav,cached,stats)){stats.hits++;flags(cached.groups);return cached.groups.map(g=>g.slice());}
  stats.rebuilds++;const left=new Set(all),groups=[];while(left.size){const root=left.values().next().value,group=[root];left.delete(root);for(let i=0;i<group.length;i++)for(const u of [...left])if(Math.hypot(u.x-group[i].x,u.z-group[i].z)<=link){stats.lineChecks++;if(this.clearLine23(u,group[i])){left.delete(u);group.push(u);}}groups.push(group);}
  flags(groups);caches.set(p.id,{nav:this.nav,grid:this.nav.grid,near:this.nav.near,revision:revision(this.nav),link,pieces:all.map(u=>[u,u.id,u.x,u.z]),dependencies:dependencies(this.nav,all,link),groups});return groups.map(g=>g.slice());
 };
}
installPerformanceCore167(Match);

(function installAIPool167(Match){const P=Match.prototype,old=P.assignRoles38;P.assignRoles38=function(){if(this.teamSize149h===1||this.c.draftRoles163&&this.players.every(p=>this.c.draftRoles163[p.id]))return old.call(this);for(const p of this.players){const role=p.aiRole167||AI_POOL167.laneOf(p.hero),lane=role==='support'?'bot':role;p.draftRole163=role;p.lane=lane;p.homeLane38=lane;p.routeIndex=1;p.path=null;p.support38=role==='support';if(p.bot){p.summons=role==='jungle'?['flash','smite']:['flash','heal'];if(role==='jungle'&&!p.items.some(id=>this.c.items.find(i=>i.id===id)?.effects160?.jungle))this.purchase(p,'arena_1103');}}};})(Match);

(function installLegacy169(Match){
 const P=Match.prototype,D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 P.logosTarget169=function(p,u,r){return !!(u&&u!==p&&u.alive&&u.team!==p.team&&!u.chess23&&u.kind!=='support1512'&&!u.timeEnd159F?.until&&!(u.shop160?.stasis>this.t)&&!this.schwarzUntargetable149m?.(u)&&this.visible(p.team,u)&&D(p,u)<=r);};
 P.logosVolley169=function(p,u,n,magic,slot){
  const effective=v=>this.logosTarget169(p,v,p.range+1)&&!(v.hero==='chen'&&v.chen152?.cast?.slot===2&&this.t<v.chen152.cast.end-1e-8)&&!(v.amiya1512?.rInvulnerable>this.t)&&!(v.mudrock1512?.channelEnd>this.t);
  const seen=new Set(),targets=[u,...this.enemies(p,p.range).sort((a,b)=>D(p,a)-D(p,b)||String(a.id).localeCompare(String(b.id)))].filter(v=>{if(seen.has(v.id)||!effective(v))return false;seen.add(v.id);return true;}).slice(0,4);
  for(const v of targets){
   const flight40=Math.max(.15,D(p,v)/65);
   this.pending13.push({at:this.t+flight40,flying195:this.projectileMeta195(p,v,flight40),run:()=>{
    if(!p.alive||p.timeEnd159F?.until||!v.alive)return;
    const ctx=p.oldBasic154,visual=p.visualSlot13;
    p.oldBasic154={primary:v,rewarded:false};p.visualSlot13=slot;
    try{this.damage(p,v,n,magic);}finally{p.oldBasic154=ctx;p.visualSlot13=visual;}
   }});
   this.emit({type:'attack',from:p.id,to:v.id,x:v.x,z:v.z,hero:p.hero,slot,hits:1,flight40,empowered:true,silent:v!==u});
  }
 };
})(Match);

(function installMiddle169(Match){
 const P=Match.prototype,old={stats:P.stats,tick:P.tick,damage:P.damage};
 const same=(mark,p,b)=>!!mark&&mark.source169===p.id&&mark.token169===b.stealToken169;
 P.exuStealValid169=function(p,u,b){return !!p&&!!u&&p.hero==='exusiai'&&p.alive&&u.alive&&p.team!==u.team&&this.players.includes(p)&&this.players.includes(u)&&p.buffs?.exusiai1===b&&b?.stealSrc===u.id&&b.t>0&&b.until169>this.t+1e-8&&(p.connected!==false||b.botSource169)&&(u.connected!==false||b.botTarget169)&&Math.hypot(p.x-u.x,p.z-u.z)<=18;};
 P.clearExuSteal169=function(p,b){const u=this.players.find(u=>u.id===b?.stealSrc);if(u&&same(u.exuSteal51,p,b))delete u.exuSteal51;if(b)delete b.stealSrc;};
 P.applyExuSteal169=function(p,u,b){
  // A later cast owns its own marker; old contracts may only remove their own token.
  if(!this.exuStealValid169(p,u,b))return;
  u.exuSteal51={asPct:.2,adPct:.1,source169:p.id,token169:b.stealToken169};this.recordHeroImpact170(p,u,'debuff');this.stats(u);
 };
 P.cleanExuSteals169=function(){
  const dirty=new Set();
  for(const p of this.players){const b=p.buffs?.exusiai1;if(!b?.stealSrc)continue;const u=this.players.find(u=>u.id===b.stealSrc);if(this.exuStealValid169(p,u,b))continue;if(u&&same(u.exuSteal51,p,b)){delete u.exuSteal51;dirty.add(u);}delete b.stealSrc;dirty.add(p);}
  for(const u of this.players){const mark=u.exuSteal51;if(!mark)continue;const p=this.players.find(p=>p.id===mark.source169),b=p?.buffs?.exusiai1;
   if(p&&b&&same(mark,p,b)&&this.exuStealValid169(p,u,b))continue;
   delete u.exuSteal51;dirty.add(u);
   if(p&&b&&same(mark,p,b)){delete b.stealSrc;dirty.add(p);}
  }
  return dirty;
 };
 P.stats=function(p){
  if(p?.exuSteal51){const mark=p.exuSteal51,source=this.players.find(v=>v.id===mark.source169),b=source?.buffs?.exusiai1;if(!source||!b||!same(mark,source,b)||!this.exuStealValid169(source,p,b))delete p.exuSteal51;}
  return old.stats.apply(this,arguments);
 };
 P.tick=function(){
  for(const p of this.cleanExuSteals169())this.stats(p);
  try{return old.tick.apply(this,arguments);}finally{for(const p of this.cleanExuSteals169())this.stats(p);}
 };
 P.damage=function(){try{return old.damage.apply(this,arguments);}finally{for(const p of this.cleanExuSteals169())this.stats(p);}};
})(Match);


(function installHeroCredit170(Match){
 const P=Match.prototype,O={damage:P.damage,skill:P.skill,attack:P.attack,control:P.control23,tick:P.tick,snapshot:P.snapshot,air:P.air149y};
 P.heroOwner170=function(source){
  if(!source||!['A','E'].includes(source.team))return null;
  const seen=new Set();let p=source;
  while(p&&!seen.has(p.id)){seen.add(p.id);if(p.kind==='hero')return this.players.find(q=>q.id===p.id&&q.team===source.team)||null;
   if(!['summon','construct','sentry','chess167'].includes(p.kind)||!p.owner)return null;
   p=this.units.find(q=>q.id===p.owner&&q.team===source.team);
  }return null;
 };
 P.clearHeroCredit170=function(u){
  delete u.heroImpact170;delete u.deathCredit170;u.damageBy={};
  // A respawn can take damage again during the same tick, before legacy per-tick cleanup runs.
  delete u.costRewarded147;delete u.deathHandled167;
  for(const p of this.players)p.gdglow1516?.killed?.delete(u);
 };
 P.recordHeroImpact170=function(source,u,kind){
  const owner=this.heroOwner170(source);if(!owner||!u?.alive||u.kind!=='hero'||owner.team===u.team||!['A','E'].includes(u.team))return false;
  this.heroImpactSeq170=(this.heroImpactSeq170||0)+1;u.heroImpact170={from:owner.id,team:owner.team,at:this.t,kind,seq:this.heroImpactSeq170};
  u.damageBy||(u.damageBy={});u.damageBy[owner.id]=this.t;return true;
 };
 P.recordHeroDebuff170=function(source,u,duration,magnitude){
  if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(magnitude)||magnitude<=0)return false;
  return this.recordHeroImpact170(source,u,'debuff');
 };
 P.heroDeathSource170=function(source,u){
  if(u.kind!=='hero')return source;
  let killer=this.heroOwner170(source);if(killer?.team===u.team)killer=null;
  if(!killer&&['tower','base','minion','camp','crab'].includes(source.kind)){
   const touch=u.heroImpact170,age=touch?this.t-touch.at:Infinity;
   if(touch&&age>=-1e-8&&age<=15+1e-8&&touch.team!==u.team)killer=this.players.find(q=>q.id===touch.from&&q.team===touch.team&&q.team!==u.team)||null;
  }
  u.deathCredit170={killer:killer?.id||null,team:killer?.team||null,at:this.t,source:source.id,sourceKind:source.kind,damageBy:{...(u.damageBy||{})}};
  delete u.heroImpact170;return killer||source;
 };
 P.creditedHero170=function(source,u){
  if(u?.kind==='hero'&&!u.alive&&u.deathCredit170?.at===this.t){const c=u.deathCredit170;return this.players.find(p=>p.id===c.killer&&p.team===c.team&&p.team!==u.team)||null;}
  const owner=this.heroOwner170(source);return owner&&owner.team!==u?.team?owner:null;
 };
 // Source contexts are explicit and are restored in finally; no last-damager heuristic is used for control.
 P.withHeroSource170=function(p,fn){const prior=this.heroSource170;this.heroSource170=p;try{return fn();}finally{this.heroSource170=prior;}};
 P.damage=function(p,u,...a){
  if(u?.kind==='hero'&&u.alive&&u.deathCredit170)this.clearHeroCredit170(u);
  const alive=!!u?.alive,impactSeq=u?.heroImpact170?.seq,magicShield=u?.shop160?.magicShield?.n||0,out=this.withHeroSource170(p,()=>O.damage.call(this,p,u,...a));
  if(alive&&u.alive&&u.heroImpact170?.seq===impactSeq&&(u.shop160?.magicShield?.n||0)<magicShield)this.recordHeroImpact170(p,u,'shield');
  // These two legacy adapters mix hit rewards with kill rewards behind a source-type guard.
  if(alive&&u?.kind==='hero'&&!u.alive&&!u.noBounty149f){const killer=this.creditedHero170(p,u),c=u.deathCredit170;
   if(killer&&killer.id!==p.id&&!c.extraSettled){c.extraSettled=true;
    if(killer.hero==='ines')this.costAward100(killer.team,4,u,'inesKill');
    if(killer.hero==='amiya'){killer.mp=Math.min(killer.maxMp,killer.mp+20);const s=killer.amiya1512;if(s?.form==='guard'&&s.rInvulnerable>this.t){s.rKills=Math.min(3,s.rKills+1);this.stats(killer);}}
   }
  }return out;
 };
 for(const k of ['skill','attack'])P[k]=function(p,...a){return this.withHeroSource170(p,()=>O[k].call(this,p,...a));};
 P.air149y=function(p,...a){return this.withHeroSource170(p,()=>O.air.call(this,p,...a));};
 P.control23=function(u,k,t){
  const p=this.heroSource170||(this.context149k&&this.players.find(p=>p.id===this.context149k.id)),before=u?.[k]||0;
  const out=O.control.call(this,u,k,t);
  if(t>0&&(u?.[k]||0)>before+1e-8)this.recordHeroImpact170(p,u,'control');return out;
 };
 P.tick=function(...a){for(const p of this.players)if(p.alive&&p.deathCredit170)this.clearHeroCredit170(p);return O.tick.apply(this,a);};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);for(const row of out.units||[]){const p=SnapshotIndex173.find(this,'players',row.id);if(p?.deathCredit170)row.deathCredit170=JSON.parse(JSON.stringify(p.deathCredit170));}return out;};
})(Match);

(function installAggro170(Match){
 const P=Match.prototype,O={};for(const k of ['damage','attack','area','cone','pending149k','neutralTick163','neutralStats163','visionSources','neutralHit163'])O[k]=P[k];
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),idSort=(a,b)=>String(a.id).localeCompare(String(b.id)),building=u=>['tower','base'].includes(u?.kind);
 const rules=m=>({minionSense:18,minionChase:8,helpDuration:3,neutralVision:24,...m.c.aggro170});
 const unavailable=(m,u)=>!u?.alive||u.chess23||u.kind==='support1512'||u.shop160?.stasis>m.t||u.timeEnd159F?.until>m.t||m.schwarzUntargetable149m?.(u);
 const hostile=u=>['A','E'].includes(u?.team)&&/* THERESIS_CLONE_NPC_NEUTRAL */['hero','minion','summon','construct','sentry','theresisClone'].includes(u.kind);
 const neutral=u=>u?.team==='N'&&u.kind==='camp';
 P.pending149k=function(){
  const old=O.pending149k.call(this),push=old.push,a=[],m=this;
  Object.defineProperty(a,'push',{value:function(...rows){const context=m.aggroContext170,owner=m.heroSource170;return push.apply(this,rows.map(row=>{
   if(!context&&!owner||typeof row?.run!=='function')return row;const run=row.run;
   return {...row,run(){const prior=m.aggroContext170,source=m.heroSource170;m.aggroContext170=context;m.heroSource170=owner;try{return run();}finally{m.aggroContext170=prior;m.heroSource170=source;}}};
  }));}});return a;
 };
 P.attack=function(p,u,...args){const prior=this.aggroContext170;this.aggroContext170={kind:'basic',from:p?.id,to:u?.id};try{return O.attack.call(this,p,u,...args);}finally{this.aggroContext170=prior;}};
 for(const k of ['area','cone'])if(O[k])P[k]=function(){const before=this.aggroArea170||0;this.aggroArea170=before+1;try{return O[k].apply(this,arguments);}finally{this.aggroArea170=before;}};
 P.minionLegal170=function(p,u,r=rules(this).minionSense){return !unavailable(this,u)&&u!==p&&u.team!==p.team&&u.team!=='N'&&/* THERESIS_CLONE_NPC_MINION */['hero','minion','summon','construct','sentry','tower','base','theresisClone'].includes(u.kind)&&D(p,u)<=r+1e-8&&this.visible(p.team,u);};
 P.minionHelpValid170=function(p,u){const r=rules(this),a=p.helpOrigin170;return !!(a&&this.t<(p.helpUntil170||0)&&u?.kind==='hero'&&this.minionLegal170(p,u,r.minionSense)&&D(a,u)<=r.minionSense&&D(a,p)<=r.minionChase);};
 P.minionHelp170=function(p,u){
  const r=rules(this);for(const m of this.units){if(m.kind!=='minion'||!m.alive||m.team!==u.team||!this.minionLegal170(m,p,r.minionSense)||D(m,u)>r.minionSense)continue;
   const current=this.units.find(v=>v.id===m.laneTarget170);if(current?.kind==='tower'&&this.minionLegal170(m,current,m.range))continue;
   if(m.helpTarget170!==p.id||!m.helpOrigin170)m.helpOrigin170={x:m.x,z:m.z};m.helpTarget170=p.id;m.helpUntil170=this.t+r.helpDuration;
  }
 };
 P.minionTick170=function(p,dt){
  const r=rules(this),ignored=p.ignoreHeroes170||(p.ignoreHeroes170={});let u=this.units.find(v=>v.id===p.helpTarget170);
  for(const id of Object.keys(ignored)){const v=this.units.find(v=>v.id===id);if(!v?.alive||D(p,v)>r.minionSense||D(p,v)<=p.range)delete ignored[id];}
  if(!this.minionHelpValid170(p,u)){if(u?.kind==='hero'&&D(p,u)>p.range)ignored[u.id]=true;p.helpTarget170=null;p.helpUntil170=0;p.helpOrigin170=null;u=null;}
  if(u&&this.minionAttackDistance193(p,u)>(this.minionReach193?.(p,u)??p.range+.08)&&this.minionFriendlyBlocked192?.(p,u)){
   const nearby=this.units.filter(v=>this.minionLegal170(p,v,p.range+1)&&this.minionAttackDistance193(p,v)<=(this.minionReach193?.(p,v)??p.range+.08)).sort((a,b)=>Number(a.kind!=='minion')-Number(b.kind!=='minion')||D(p,a)-D(p,b)||idSort(a,b));
   if(nearby.length)u=nearby.find(v=>v.id===p.laneTarget170)||nearby[0];
  }
  if(!u){
   const list=this.units.filter(v=>this.minionLegal170(p,v,r.minionSense)&&!(v.kind==='hero'&&ignored[v.id])),rank=v=>v.kind==='minion'?0:v.kind==='hero'?3:building(v)?2:1;
   const current=list.find(v=>v.id===p.laneTarget170);
   const best=list.sort((a,b)=>rank(a)-rank(b)||D(a,p)-D(b,p)||idSort(a,b))[0];
   u=this.selectMinionTarget192?.(p,list,current,rank)||best;
  }
  if(u?.kind==='hero'){
   if(p.heroPursuit170?.id!==u.id)p.heroPursuit170={id:u.id,x:p.x,z:p.z};const origin=p.helpOrigin170||p.heroPursuit170;
   if(D(p,origin)>r.minionChase||D(u,origin)>r.minionSense){ignored[u.id]=true;u=null;p.helpTarget170=null;p.helpUntil170=0;p.helpOrigin170=null;}
  }else p.heroPursuit170=null;
  p.laneTarget170=u?.id||null;p.target=u?.id||null;
  if(u){if(this.rangedSpacing190?.(p,u,dt))return;if(this.minionAttackDistance193(p,u)<=(this.minionReach193?.(p,u)??p.range+.08))this.attack(p,u);else this.move(p,u.x,u.z,dt);return;}
  this.laneAdvance176(p,dt);
 };
 P.neutralLegal170=function(u,v){
  if(!hostile(v)||unavailable(this,v)||!u.home)return false;const leash=u.leash163||(u.boss23?25:19);
  return D(v,u.home)<=leash&&D(u,u.home)<=leash&&this.visible('N',v,[{x:u.x,z:u.z,r:rules(this).neutralVision,kind:'camp',detectR:0}]);
 };
 P.neutralTarget170=function(u){
  if(!u.engaged170||u.returning163)return null;const threats=u.threats170||(u.threats170={});
  for(const id of Object.keys(threats))if(!this.neutralLegal170(u,this.units.find(v=>v.id===id)))delete threats[id];
  const sun=this.units.filter(v=>v.nearlSun167&&v.expires167>this.t&&D(u,v)<=(this.c.heroes.nearl2?.mechanics167?.e?.radius||9.2)&&this.neutralLegal170(u,v)).sort((a,b)=>D(a,u)-D(b,u)||idSort(a,b))[0];
  const target=sun||this.units.filter(v=>threats[v.id]&&this.neutralLegal170(u,v)).sort((a,b)=>D(a,u)-D(b,u)||idSort(a,b))[0];
  u.target=target?.id||null;return target;
 };
 P.neutralReset170=function(u){
  u.target=null;u.engaged170=false;u.threats170={};u.returning163=true;u.shotSeq163=(u.shotSeq163||0)+1;u.castUntil163=0;u.path163=null;u.path=null;
  if(this.jungle163){this.jungle163.shots=this.jungle163.shots.filter(s=>s.owner!==u.id);this.jungle163.zones=this.jungle163.zones.filter(s=>s.owner!==u.id);}
 };
 P.neutralStats163=function(u){const result=O.neutralStats163.call(this,u);u.engaged170=false;u.threats170={};return result;};
 P.neutralIdle170=function(u,dt){
  const move=this.neutralMove163?()=>this.neutralMove163(u,u.home,dt):()=>this.move(u,u.home.x,u.home.z,dt);
  if(D(u,u.home)>.2)move();this.heal(u,u.maxHp*(u.returning163?.18:.12)*dt,u,'fountain');
  if(u.returning163&&D(u,u.home)<1){u.returning163=false;u.hp=u.maxHp;u.target=null;u.cd=0;u.anim='idle';}
 };
 P.neutralTick170=function(u,dt){
  if(u.neutral163)return this.neutralTick163(u,dt);
  if(u.kind==='crab'){const t=this.units.find(v=>v.id===u.target&&v.alive&&v.team!=='N');if(t&&D(t,u)<12&&this.t-(u.lastHit163??-99)<4){const d=D(t,u)||1,goal={x:u.x+(u.x-t.x)/d*4,z:u.z+(u.z-t.z)/d*4};if(D(goal,u.home)<=12)this.move(u,goal.x,goal.z,dt);}else this.neutralIdle170(u,dt);return;}
  if(u.engaged170&&!this.neutralTarget170(u))this.neutralReset170(u);if(u.returning163||!u.engaged170){this.neutralIdle170(u,dt);return;}
  const target=this.neutralTarget170(u);if(target){if(D(u,target)>u.range)this.move(u,target.x,target.z,dt);else this.attack(u,target);}
 };
 P.neutralTick163=function(u,dt){
  if(u.kind==='crab')return O.neutralTick163.call(this,u,dt);
  if(u.waiting163)return O.neutralTick163.call(this,u,dt);
  if(u.engaged170&&!this.neutralTarget170(u))this.neutralReset170(u);
  if(u.returning163||!u.engaged170){this.neutralIdle170(u,dt);return;}
  return O.neutralTick163.call(this,u,dt);
 };
 P.visionSources=function(team){const sources=O.visionSources.call(this,team);if(team==='N')sources.push(...this.units.filter(u=>neutral(u)&&u.alive&&u.engaged170&&!u.returning163).map(u=>({x:u.x,z:u.z,r:rules(this).neutralVision,kind:'camp',detectR:0})));return sources;};
 if(O.neutralHit163)P.neutralHit163=function(u,v,shot){if(this.neutralLegal170(u,v))return O.neutralHit163.call(this,u,v,shot);};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){
  const alive=!!u?.alive,hp=u?.hp,shield=u?.shield||0,seq=this.eventSeq||0,oldTarget=u?.target,wasEngaged=u?.engaged170,returning=u?.returning163;
  const out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);
  const landed=alive&&p&&u&&p.team!==u.team&&(u.hp<hp||(u.shield||0)<shield||this.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0));
  if(neutral(u)){
   if(!landed||returning){u.target=oldTarget;return out;}
   const owner=this.players.find(v=>v.id===(p.owner||p.sourceId)),source=this.neutralLegal170(u,p)?p:owner;
   if(u.alive&&this.neutralLegal170(u,source)&&(slot!==3||wasEngaged)){
    const group=this.units.filter(v=>v.alive&&neutral(v)&&(v===u||u.campGroup149g!=null&&v.campGroup149g===u.campGroup149g&&D(v,u)<=12));
    for(const v of group)if(!v.returning163&&this.neutralLegal170(v,source)){v.engaged170=true;(v.threats170||(v.threats170={}))[source.id]=true;this.neutralTarget170(v);}
   }else if(u.alive)u.target=oldTarget;
   if(!u.alive){u.engaged170=false;u.threats170={};u.target=null;}
  }
  if(!landed||p.kind!=='hero'||u.kind!=='hero')return out;
  const context=this.aggroContext170,basic=slot!==3&&!this.itemProcDepth160&&!this.extra23&&(context?.kind==='basic'&&context.from===p.id&&context.to===u.id||!context&&!this.aggroArea170&&slot===null),classification=p.hero==='amiya'?this.c.heroes.amiya.forms1512?.[p.amiya1512?.form||'caster']?.skills?.[slot]?.aggro170:this.c.heroes[p.hero]?.skills?.[slot]?.aggro170;
  let targeted=classification==='targeted';
  if(classification==='targetedCombo'&&p.amiya1512?.rEnd>this.t){const end=p.amiya1512.rEnd;if(p.amiyaHelp170?.end!==end||p.amiyaHelp170.target!==u.id){p.amiyaHelp170={end,target:u.id};targeted=true;}}
  if(p.hero==='logos'&&slot===1&&p.buffs?.logos1){const beam=p.buffs.logos1;if(p.logosHelp170?.beam!==beam||p.logosHelp170.target!==u.id){p.logosHelp170={beam,target:u.id};targeted=true;}}
  if(basic||targeted)this.minionHelp170(p,u);return out;
 };
})(Match);

const NATIVE170={"bossIshar":{"idle":"Idle_02","move":"Move_02","die":"Die_02","attack":{"animation":"Attack_02","hit":0.6666666666666666,"duration":1.3333333333333333,"shape":"cone","range":15,"angle":1.82212373908208,"magic":true,"mul":1},"skill":{"animation":"Attack_02","hit":0.6666666666666666,"duration":1.3333333333333333,"shape":"cone","range":17,"angle":2.5132741228718345,"magic":true,"mul":1.25,"stun":0.65}},"bossSui":{"idle":"Idle","move":"Idle","die":"Die_1","attack":{"animation":"Attack","hit":0.9333333333333333,"duration":3.2666666666666666,"shape":"cone","range":15,"angle":2.261946710584651,"magic":false,"mul":1},"skill":{"animation":"Skill_1","hit":0.5333333333333333,"duration":2,"shape":"disc","range":15,"forward":6,"radius":8,"magic":false,"mul":1.6}},"bossSami":{"idle":"Idle","move":"Idle","die":"Die","attack":{"animation":"Attack","hit":1,"duration":3,"shape":"line","range":15,"width":5,"magic":true,"mul":1},"skill":{"animation":"Skill_02","hit":2,"duration":2.6666666666666665,"shape":"disc","range":15,"forward":0,"radius":10,"magic":true,"mul":1.25,"slow":2,"slowPct":0.4}},"blue":{"idle":"Idle","move":"Move","die":"Die","attack":{"animation":"Attack","hit":0.7666666666666667,"duration":1.5666666666666667,"shape":"melee","range":4,"magic":false,"mul":1}}};
(function installBoss170(Match){
 const P=Match.prototype,O={};for(const k of ['add','attack','damage','neutralStats163','baronSkill163','neutralReset170','snapshot'])O[k]=P[k];
 const rules=m=>m.c.neutral170?.native||NATIVE170,D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),boss=u=>u?.epic163==='baron',blue=u=>u?.kind==='camp'&&u.team==='N'&&u.camp==='blue';
 const legal=(m,u,v)=>!!(v?.alive&&['A','E'].includes(v.team)&&/* THERESIS_CLONE_NPC_NEUTRAL_NATIVE */['hero','minion','summon','construct','sentry','theresisClone'].includes(v.kind)&&m.neutralLegal170(u,v));
 function tune(u){if(blue(u)){u.range=4;u.ranged=false;u.damageType='physical';u.atkCd=Math.max(u.atkCd||1.5,47/30);}}
 P.add=function(o){const u=O.add.call(this,o);tune(u);return u;};
 P.neutralStats163=function(u){const r=O.neutralStats163.call(this,u);tune(u);u.nativeCast170=null;return r;};
 P.neutralReset170=function(u){const r=O.neutralReset170.call(this,u);u.nativeCast170=null;return r;};
 P.neutralShape170=function(c,v){
  const dx=v.x-c.x,dz=v.z-c.z,along=dx*c.dx+dz*c.dz,side=Math.abs(dx*c.dz-dz*c.dx),epsilon=1e-8;
  if(c.shape==='melee')return Math.hypot(dx,dz)<=c.range+epsilon;
  if(c.shape==='line')return along>=-epsilon&&along<=c.range+epsilon&&side<=c.width/2+epsilon;
  if(c.shape==='cone'){const d=Math.hypot(dx,dz);return d<=c.range+epsilon&&(d<epsilon||along/d>=Math.cos(c.angle/2)-epsilon);}
  return Math.hypot(v.x-c.tx,v.z-c.tz)<=c.radius+epsilon;
 };
 P.neutralAttack170=function(u,target,action='attack'){
  const role=boss(u)?u.baron163:'blue',profile=rules(this)[role]?.[action];
  if(!profile||!u.alive||!u.engaged170||u.returning163||!legal(this,u,target)||this.t<(u.castUntil163||0)||action==='attack'&&u.cd>0)return false;
  if(D(u,target)>profile.range+1e-8)return false;
  const d=D(u,target)||1,seq=u.shotSeq163=(u.shotSeq163||0)+1,version=u.spawnVersion163,now=this.t,c={...profile,seq,role,action,x:u.x,z:u.z,dx:(target.x-u.x)/d,dz:(target.z-u.z)/d,started:now,end:now+profile.duration,target:target.id};
  c.tx=c.x+c.dx*(c.forward||0);c.tz=c.z+c.dz*(c.forward||0);
  u.cd=u.atkCd;u.anim=action==='skill'?'skill':'attack';u.animUntil=c.end;u.castUntil163=c.end;u.face=target.z>=u.z?1:-1;u.nativeCast170=c;
  this.emit({type:'neutralCast163',native170:true,from:u.id,action,role,animation:c.animation,duration:c.duration,delay:c.hit,x:c.x,z:c.z,tx:target.x,tz:target.z,seq});
  this.pending13.push({at:now+c.hit,run:()=>{
   if(!u.alive||!u.engaged170||u.returning163||u.spawnVersion163!==version||u.shotSeq163!==seq)return;
   const victims=c.shape==='melee'?this.units.filter(v=>v.id===c.target):this.units;
   for(const v of victims){if(!legal(this,u,v)||!this.neutralShape170(c,v))continue;this.damage(u,v,u.ad*c.mul,c.magic,false,null);if(!v.alive)continue;
    if(c.stun)this.control23(v,'stun',c.stun);if(c.slow){v.slow=Math.max(v.slow||0,c.slow);v.slowPct23=Math.max(v.slowPct23||0,c.slowPct);}
   }
   this.emit({type:'neutralNativeHit170',from:u.id,role,action,seq,x:c.tx,z:c.tz});
  }});
  this.pending13.push({at:c.end,run:()=>{if(u.nativeCast170?.seq===seq)u.nativeCast170=null;}});
  return true;
 };
 P.baronSkill163=function(u,target){if(boss(u))return this.neutralAttack170(u,target,'skill');return O.baronSkill163.call(this,u,target);};
 P.attack=function(u,target,...args){if(blue(u))return this.neutralAttack170(u,target,'attack');return O.attack.call(this,u,target,...args);};
 P.damage=function(p,u,...args){const r=O.damage.call(this,p,u,...args);if((boss(u)||blue(u))&&!u.alive)u.nativeCast170=null;return r;};
 P.snapshot=function(team){const s=O.snapshot.call(this,team);for(const v of s.units){const u=SnapshotIndex173.find(this,'units',v.id);if(!boss(u)&&!blue(u))continue;Object.assign(v,{native170:true,phase170:boss(u)&&u.baron163==='bossIshar'?2:1,nativeCast170:u.nativeCast170?{...u.nativeCast170}:null,ranged:false,damageType:blue(u)?'physical':undefined,range:u.range});}return s;};
})(Match);

(function installSurtrRework170(Match){
 const P=Match.prototype,O={};for(const k of ['stats','heal','damage','tick','snapshot','equipmentResist160','clearHeroCredit170','skill','attack','intent'])O[k]=P[k];
 const is=p=>p?.kind==='hero'&&p.hero==='surtr',S=p=>p.surtr170||(p.surtr170={life:0,wasAlive:!!p.alive,emberUsed:false,emberEnd:0,emberStart:0,attacker:null,rEnd:0,rKills:0}),cfg=m=>m.c.heroes.surtr.mechanics170,D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),building=u=>['tower','base'].includes(u?.kind),rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv[i]||1)-1));
 const legal=(m,p,u)=>!!(u&&u!==p&&u.alive&&u.team!==p.team&&!building(u)&&!u.chess23&&u.kind!=='support1512'&&!(u.timeEnd159F?.until>m.t)&&!(u.shop160?.stasis>m.t)&&!m.schwarzUntargetable149m?.(u));
 function expireRevival(m,p){const s=p?.timeEnd159F;if(!p?.alive||!s?.until||s.until>m.t)return;s.until=0;if(Number.isFinite(s.restoreHp)){p.x=s.x;p.z=s.z;p.input={x:0,z:0};p.dest=p.path=p.goal=p.target=null;p.attackUntil=0;p.stun=p.slow=p.root23=0;p.anim='idle';p.hp=Math.max(1,Math.round(p.maxHp*s.restoreHp));p.mp=Math.max(p.mp,Math.round(p.maxMp*s.restoreMp));m.emit({type:'relic159F',kind:'reviveEnd',from:p.id,to:p.id,hero:p.hero,team:p.team,x:p.x,z:p.z,n:p.hp});}}
 const landed=(m,p,u,hp,shield,seq)=>u.hp<hp||(u.shield||0)<shield||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
 P.surtrPen170=function(p){const [lo,hi]=cfg(this).passive.penetration;return lo+(hi-lo)*Math.max(0,Math.min(17,(p.level||1)-1))/17;};
 P.surtrRActive170=function(p){return is(p)&&S(p).rEnd>this.t;};
 P.surtrRange170=function(p){return this.surtrRActive170(p)?this.range149k(p,cfg(this).r.range):this.baseRange149k(p);};
 P.stats=function(p){const savedHP=is(p)?p.hp:undefined,r=O.stats.call(this,p);if(!is(p))return r;const s=S(p),v=cfg(this);if(s.rEnd>this.t){p.maxHp*=1+v.r.hp;p.ap*=1+v.r.ap;p.speed*=1+v.r.speed;}if(Number.isFinite(savedHP))p.hp=Math.min(savedHP,p.maxHp);if(s.emberEnd>this.t)p.speed*=1+v.passive.speed;p.range=this.surtrRange170(p);return r;};
 P.heal=function(p,n,...a){if(is(p))expireRevival(this,p);if(this.surtrRActive170(p))n*=1+cfg(this).r.healing;return O.heal.call(this,p,n,...a);};
 // The historical revival wrapper treats any nonzero until as active. Complete
 // expired Surtr revivals before entering it, without changing other operators.
 P.skill=function(p,...a){if(is(p))expireRevival(this,p);return O.skill.call(this,p,...a);};
 P.attack=function(p,u,...a){if(is(p)){expireRevival(this,p);expireRevival(this,u);}return O.attack.call(this,p,u,...a);};
 P.intent=function(id,...a){const p=this.players.find(p=>p.id===id);if(is(p))expireRevival(this,p);return O.intent.call(this,id,...a);};
 P.equipmentResist160=function(p,u,magic){const n=O.equipmentResist160.call(this,p,u,magic);return magic&&is(p)&&!building(u)?n*(1-this.surtrPen170(p)):n;};
 P.surtrEvent170=function(p,action,extra={}){this.emit({type:'surtr170',hero:'surtr',from:p.id,action,x:p.x,z:p.z,...extra});};
 P.surtrStartEmber170=function(p,source,reason='lethal'){
  const s=S(p);if(!p.alive||s.emberEnd>0)return false;s.emberUsed=true;s.emberStart=this.t;s.emberEnd=this.t+cfg(this).passive.duration;s.attacker=source?.id||s.attacker;p.hp=1;this.cancelRecall(p,'余烬不熄');this.stats(p);this.surtrEvent170(p,'emberStart',{reason,duration:cfg(this).passive.duration,endsAt:s.emberEnd});return true;
 };
 P.surtrLethal170=function(p,source){if(!is(p)||this.surtrForceDeath170||p.hp>0)return false;const s=S(p);if(s.emberEnd>this.t){p.hp=1;return true;}if(p.level>=cfg(this).passive.unlock&&!s.emberUsed)return this.surtrStartEmber170(p,source);return false;};
 P.surtrExecute170=function(p){
  if(!is(p)||!p.alive)return;const s=S(p);s.rEnd=0;delete p.buffs.surtr2;this.stats(p);
  // The cost is a real death through the shared damage/death/reward path. A neutral
  // execution source preserves the existing 15-second hostile-hero credit rule.
  const source={id:'surtrEmber170:'+p.id,kind:'camp',alive:true,team:p.team==='A'?'E':'A',items:[],buffs:{},ad:0,x:p.x,z:p.z};
  if(p.timeEnd159F)p.timeEnd159F.until=0;if(p.shop160){p.shop160.stasis=0;p.shop160.reviving=false;}p.silenceFloorUntil1512=0;p.shield=0;
  const force=this.surtrForceDeath170,legacy=this.legacyForceDeath154;this.surtrForceDeath170=true;this.legacyForceDeath154=true;
  try{this.damage(source,p,1e12,false,true,3,true);}finally{this.surtrForceDeath170=force;this.legacyForceDeath154=legacy;}
  this.surtrEvent170(p,'emberDeath');
 };
 P.surtrCast170=function(p,i,point){
  const s=S(p),v=cfg(this),sk=this.c.heroes.surtr.skills[i];if(!p.alive||p.stun>0||p.silence23>0||p.air149y?.until>this.t||!sk||!p.skillLv[i]||p.skillCd[i]>1e-8||p.mp<sk.mana||i===2&&s.rEnd>this.t)return false;
  const old={x:p.x,z:p.z},aim=point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?point:{x:p.x+p.face*10,z:p.z},length=D(old,aim),dx=length>1e-8?(aim.x-old.x)/length:p.face||1,dz=length>1e-8?(aim.z-old.z)/length:0;
  p.mp-=sk.mana;p.skillCd[i]=sk.cd*(1-.05*rank(p,i))*100/(100+Math.max(0,p.haste||0));p.anim='attack';p.animUntil=this.t+.45;p.attackMoveUntil153=0;this.cancelRecall(p,'释放技能');
  if(Math.abs(dz)>.003)p.face=dz>=0?1:-1;
  if(i===2){s.rEnd=this.t+v.r.duration;s.rKills=0;delete p.buffs.surtr1;p.buffs.surtr2={t:v.r.duration,duration:v.r.duration,slot:2,rework170:true};this.stats(p);this.emit({type:'skill',from:p.id,hero:'surtr',slot:2,x:p.x,z:p.z,ox:old.x,oz:old.z});this.surtrEvent170(p,'rStart',{duration:v.r.duration});return true;}
  const spec=i===0?v.q:v.e,ir=rank(p,i),range=this.range149k(p,spec.range);let end={x:old.x+dx*Math.min(length||range,range),z:old.z+dz*Math.min(length||range,range)};
  if(i===1){end=this.nav.clamp149h(end.x,end.z);if(!this.nav.walkClear24(end.x,end.z)){
    // Oversized walls may still contain the desired landing point. Search backwards
    // from the endpoint; collision never blocks travel through the wall itself.
    let found=null;const desired=Math.min(length||range,range);for(let step=1;step<=Math.ceil(desired/.2);step++){const d=Math.max(0,desired-step*.2),q=this.nav.clamp149h(old.x+dx*d,old.z+dz*d);if(this.nav.walkClear24(q.x,q.z)){found=q;break;}}end=found||old;
   }p.x=end.x;p.z=end.z;p.dest=p.path=p.pathGoal=null;p.destStall=0;p.input={x:0,z:0};p.inputTime=0;
  }
  this.emit({type:'skill',from:p.id,hero:'surtr',slot:i,x:end.x,z:end.z,ox:old.x,oz:old.z});let hits=0,heroes=0;const damage=spec.base[ir]+(p.ap||0)*spec.ap,heal=spec.heal[ir]+(p.ap||0)*spec.healAP;
  const targets=this.units.filter(u=>legal(this,p,u)).filter(u=>{const x=u.x-old.x,z=u.z-old.z;if(i===0){const d=Math.hypot(x,z);return d<=range+1e-8&&(d<1e-8||(x*dx+z*dz)/d>=Math.cos(spec.angle*Math.PI/360)-1e-8);}const ex=end.x-old.x,ez=end.z-old.z,den=ex*ex+ez*ez;if(den<1e-8)return Math.hypot(x,z)<=spec.width/2;const t=(x*ex+z*ez)/den;return t>=-1e-8&&t<=1+1e-8&&Math.hypot(x-t*ex,z-t*ez)<=spec.width/2+1e-8;});
  for(const u of targets){const hp=u.hp,shield=u.shield||0,seq=this.eventSeq;this.damage(p,u,damage,true,false,i);if(!landed(this,p,u,hp,shield,seq))continue;hits++;if(u.kind==='hero'){heroes++;if(i===1)p.skillCd[0]=0;}if(i===0||u.kind==='hero')this.heal(p,heal,p,'ability',i);if(i===1&&u.alive){u.slow=Math.max(u.slow||0,spec.slowDuration);u.slowPct23=Math.max(u.slowPct23||0,spec.slow);this.recordHeroDebuff170?.(p,u,spec.slowDuration,spec.slow);}}
  this.surtrEvent170(p,i===0?'qHit':'dash',{slot:i,ox:old.x,oz:old.z,x:end.x,z:end.z,hits,heroes,duration:i===1?.22:0});return true;
 };
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...a){
  if(is(p)){expireRevival(this,p);expireRevival(this,u);}else if(is(u))expireRevival(this,u);
  const was=!!u?.alive,hp=u?.hp,shield=u?.shield||0,seq=this.eventSeq,twilight=this.surtrRActive170(p),basic=is(p)&&p.oldBasic154?.primary===u&&!p.legacyExtra154&&!this.itemProcDepth160&&slot===null;
  if(is(p)&&magic&&!trueDmg&&S(p).emberEnd>this.t)n*=1+cfg(this).passive.magicDamage;
  const r=O.damage.call(this,p,u,n,magic,trueDmg,slot,...a);
  if(was&&is(u)&&!u.alive){const s=S(u);s.wasAlive=false;s.emberEnd=0;s.rEnd=0;delete u.buffs.surtr1;delete u.buffs.surtr2;this.stats(u);u.hp=0;}
  if(was&&u?.kind==='hero'&&!u.alive&&!u.noBounty149f){const credit=u.deathCredit170;if(credit&&!credit.surtrSettled170){credit.surtrSettled170=true;const killer=this.creditedHero170(p,u);if(is(killer)&&killer.alive&&this.surtrRActive170(killer)){S(killer).rKills++;killer.skillCd[0]=0;this.surtrEvent170(killer,'killReset',{to:u.id,kills:S(killer).rKills,damageFrom:p.id});}}}
  if(was&&u?.alive&&!building(u)&&twilight&&basic&&landed(this,p,u,hp,shield,seq)){const spec=cfg(this).r;u.slow=Math.max(u.slow||0,spec.slowDuration);u.slowPct23=Math.max(u.slowPct23||0,spec.slow);this.recordHeroDebuff170?.(p,u,spec.slowDuration,spec.slow);}
  return r;
 };
 P.clearHeroCredit170=function(p,...a){const r=O.clearHeroCredit170.call(this,p,...a);if(is(p)){const s=S(p);s.life++;s.wasAlive=true;s.emberUsed=false;s.emberEnd=s.emberStart=0;s.attacker=null;s.rEnd=0;s.rKills=0;delete p.buffs.surtr1;delete p.buffs.surtr2;}return r;};
 P.tick=function(dt=.05){for(const p of this.players)if(is(p))expireRevival(this,p);const r=O.tick.call(this,dt);for(const p of this.players){if(!is(p))continue;const s=S(p);if(!p.alive){s.wasAlive=false;continue;}if(!s.wasAlive){s.life++;s.wasAlive=true;s.emberUsed=false;s.emberEnd=0;s.rEnd=0;s.rKills=0;}
   if(s.rEnd>0&&this.t+1e-8>=s.rEnd){s.rEnd=0;delete p.buffs.surtr2;this.stats(p);p.hp=Math.min(p.hp,p.maxHp);this.surtrEvent170(p,'rEnd',{kills:s.rKills});if(s.rKills===0)this.surtrStartEmber170(p,null,'noKill');}
   if(s.emberEnd>0&&this.t+1e-8>=s.emberEnd)this.surtrExecute170(p);
  }return r;};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);for(const row of out.units){const p=SnapshotIndex173.find(this,'players',row.id);if(!is(p))continue;const s=S(p),v=cfg(this);row.surtr170={life:s.life,penetration:this.surtrPen170(p),unlocked:p.level>=v.passive.unlock,emberReady:p.level>=v.passive.unlock&&!s.emberUsed,emberRemaining:Math.max(0,s.emberEnd-this.t),emberDuration:v.passive.duration,rRemaining:Math.max(0,s.rEnd-this.t),rKills:s.rKills,rDuration:v.r.duration};}return out;};
})(Match);

(function installMon3tr170(Match){
 const P=Match.prototype,O={};for(const k of ['stats','heal','damage','tick','snapshot','visionSources','ai','skill','attack','return23','cool23','grantM3Shield149w','move','navigate','intent','control23','air149y'])O[k]=P[k];
 const is=p=>p?.hero==='mon3tr',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),building=u=>['tower','base'].includes(u?.kind),rank=(p,i)=>cl(p.skillLv?.[i]||1,1,i===2?3:5);
 const state=p=>p.mon3tr170||(p.mon3tr170={mode:'medical',energy:100,marks:0,markUntil:0,medCd:[0,0],meltQ:0,eCharges:2,eRecharge:0,rCd:0,switchAt:-99,penalty:false,bonus:.0,body:null,storedBody:null,back:null,healAt:{},chainAt:-99,asUntil:0,qAsUntil:0,asRate:0,moveUntil:0,moveAmount:0,life:0,dead:false});
 const bonusHP=(m,p)=>{const b=m.base149k(p);return Math.max(0,(state(p).baseMaxHp||p.maxHp)-(b.hp||0)-(b.hpPer||0)*(p.level-1));};
 const bonusAD=(m,p)=>{const b=m.base149k(p);return Math.max(0,p.ad-(b.ad||0)-(b.adPer||0)*(p.level-1));};
 const cd=(p,base)=>base*100/(100+Math.max(0,p.haste||0));
 const meltRange=m=>m.c.heroes.mon3tr.mechanics170?.meltdownRange??4.5;
 const switching=(m,p)=>is(p)&&p.alive&&(state(p).transitionUntil188||0)>m.t+1e-8;
 function beginSwitch(m,p,kind){const s=state(p);s.transition188=kind;s.transitionUntil188=m.t+(kind==='enter'?2/3:5/6);p.dest=null;p.path=null;p.input={x:0,z:0};p.target=null;p.attackUntil=0;p.attackMoveUntil153=0;m.state23(p).attackSeq=(m.state23(p).attackSeq||0)+1;p.anim='skill';p.animUntil=s.transitionUntil188;}
 P.move=function(p,...a){return switching(this,p)?false:O.move.call(this,p,...a);};
 P.navigate=function(p,...a){return switching(this,p)?false:O.navigate.call(this,p,...a);};
 P.intent=function(id,c,...a){const p=this.players.find(u=>u.id===id);if(switching(this,p)&&['move','moveTo','attack','skill','recall','heal','summon','item160'].includes(c?.type))return false;return O.intent.call(this,id,c,...a);};
 P.control23=function(u,...a){return switching(this,u)?false:O.control23.call(this,u,...a);};
 P.air149y=function(p,u,...a){return switching(this,u)?false:O.air149y.call(this,p,u,...a);};
 const body=(m,p)=>m.units.find(u=>u.id===state(p).body&&u.alive&&u.mon3trBody170);
 const ally=(p,u)=>!!u?.alive&&u.team===p.team&&['hero','minion','summon','construct','sentry'].includes(u.kind)&&!u.chess23&&!u.nearlSun167;
 const enemy=(p,u)=>!!u?.alive&&u.team!==p.team&&!u.chess23&&!building(u)&&['hero','minion','camp','crab','summon','construct','sentry'].includes(u.kind);
 const event=(m,p,action,pt=p,extra={})=>m.emit({type:'m3Protocol170',from:p.id,hero:'mon3tr',action,x:pt.x,z:pt.z,ox:p.x,oz:p.z,mode:state(p).mode,...extra});
 function expireArmor(m,p){if(!is(p))return;const s=p.timeEnd159F;if(!s?.until||s.until>m.t+1e-8)return;s.until=0;if(Number.isFinite(s.restoreHp)){if(Number.isFinite(s.x)&&Number.isFinite(s.z)){p.x=s.x;p.z=s.z;}p.stun=p.slow=p.root23=0;p.anim='idle';p.hp=Math.max(1,Math.round(p.maxHp*s.restoreHp));p.mp=Math.max(p.mp||0,Math.round(p.maxMp*(s.restoreMp||0)));m.emit({type:'relic159F',kind:'reviveEnd',from:p.id,to:p.id,hero:p.hero,team:p.team,x:p.x,z:p.z,n:p.hp});}}
 P.skill=function(p,...args){expireArmor(this,p);return O.skill.call(this,p,...args);};
 P.attack=function(p,u,...args){expireArmor(this,p);expireArmor(this,u);return O.attack.call(this,p,u,...args);};
 function energy(m,p,n){const s=state(p);s.energy=cl(s.energy+n,0,100);if(s.mode==='meltdown'&&s.energy<30)s.penalty=true;}
 function sync(m,p){const s=state(p);if(s.body&&!body(m,p))s.body=null;if(s.mode==='meltdown'){p.buffs.mon3tr2={...(p.buffs.mon3tr2||{}),t:1e8,duration:1e8,back:s.back,protocol170:true};delete p.buffs.mon3tr2.slot;p.skillCd=[s.meltQ,s.eCharges>0?0:s.eRecharge,s.rCd];p.range=meltRange(m);}else{delete p.buffs.mon3tr2;p.skillCd=[...s.medCd,s.rCd];p.range=11.5;}p.resource170={name:'重构能量',value:s.energy,max:100};}
 P.mon3trState170=function(p){return state(p);};
 P.mon3trBody170=function(p,point,restoring=false){const s=state(p),old=body(this,p);if(old)old.alive=false;const q=this.nav.resolve(point.x,point.z),n=Math.max(1,p.maxHp*.45),u=this.add({id:'m3body170_'+ ++this.seq,kind:'construct',team:p.team,owner:p.id,sourceSlot149k:1,x:q.x,z:q.z,maxHp:n,hp:n,armor:0,mr:0,ad:0,range:0,atkCd:99,cd:99,speed:0,buffs:{},mon3trBody170:true,chess23:false,created23:this.t,expires23:1e9,bodyInitial170:n,bodyDuration170:n/50,noBounty149f:true,respawn:0});s.body=u.id;s.storedBody=null;event(this,p,'deploy',u,{body:u.id,restoring});return u;};
 P.mon3trChain170=function(p,target,n,q=false){const s=state(p),seen=new Set([target.id]),nondecay=target===p||target.mon3trBody170,limit=q?4:3;let cur=target,amount=n;if(q)s.qNodes=[{x:target.x,z:target.z}];
  this.m3ChainDepth170=(this.m3ChainDepth170||0)+1;try{for(let i=1;i<limit;i++){const next=this.units.filter(u=>ally(p,u)&&!seen.has(u.id)&&D(cur,u)<=7&&(!q||this.t-(s.healAt[u.id]??-99)>=.2-1e-8)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||D(cur,a)-D(cur,b)||String(a.id).localeCompare(String(b.id)))[0];if(!next)break;if(!nondecay)amount=Math.max(0,amount-25);if(amount<=0)break;seen.add(next.id);if(q){s.healAt[next.id]=this.t;s.qNodes.push({x:next.x,z:next.z});}const prev=this.m3Q170;this.m3Q170=q;try{this.heal(next,amount,p,'ability',0);}finally{this.m3Q170=prev;}event(this,p,'healLink',next,{to:next.id,fromUnit:cur.id,q});this.fx23(p,0,next,'v23heal',{ox:cur.x,oz:cur.z,m3Protocol170:true});cur=next;}}finally{this.m3ChainDepth170--;}
 };
 P.heal=function(u,n,source=u,kind='ability',...args){expireArmor(this,u);expireArmor(this,source);const m3=is(source)&&source.alive&&ally(source,u),q=m3&&!!this.m3Q170&&kind==='ability',s=m3?state(source):null;if(q&&!this.m3ChainDepth170){if(this.t-(s.healAt[u.id]??-99)<.2-1e-8)return 0;s.healAt[u.id]=this.t;}const out=O.heal.call(this,u,n,source,kind,...args)||0;if(!m3||!(out>0))return out;
  if(s.mode==='medical'&&!['fountain','itemRegen'].includes(kind))energy(this,source,out/(u===source?15:10));
  if(u===source||u.mon3trBody170){s.asUntil=this.t+10;if(q)s.qAsUntil=this.t+10;s.asRate=s.qAsUntil>this.t?.42:.15;}
  if(!this.m3ChainDepth170&&!['fountain','itemRegen'].includes(kind)){s.chainAt=this.t;if(q)s.healAt[u.id]=this.t;this.mon3trChain170(source,u,n,q);}
  return out;
 };
 P.stats=function(p){const s=is(p)?state(p):null,saved=s?.mode==='meltdown'?p.hp:null,out=O.stats.call(this,p);if(!p?.alive&&p?.kind!=='hero')return out;
  if(s){s.baseMaxHp=p.maxHp;if(s.mode==='meltdown'){p.maxHp=Math.round(p.maxHp*(1+s.bonus));if(Number.isFinite(saved))p.hp=Math.min(saved,p.maxHp);}delete p.m3HpAd1517;const b=body(this,p);if(b){p.armor+=8+4*(rank(p,1)-1);p.mr+=8+4*(rank(p,1)-1);}if(s.asUntil>this.t){s.asRate=s.qAsUntil>this.t?.42:.15;p.as*=1+s.asRate;}if(s.moveUntil>this.t)p.speed+=s.moveAmount||0;p.atkCd=1/Math.max(.25,p.as);p.range=s.mode==='medical'?11.5:meltRange(this);}
  let gain=s&&body(this,p)?(.08+.02*(rank(p,1)-1)):0;for(const u of this.units||[])if(u.mon3trBody170&&u.alive&&u.team===p.team&&D(u,p)<=7){const owner=this.players?.find(x=>x.id===u.owner);if(owner)gain=Math.max(gain,.08+.02*(rank(owner,1)-1));}if(gain>0)p.ad*=1+gain;
  return out;
 };
 P.mon3trExit170=function(p,reason='manual'){const s=state(p);if(s.mode!=='meltdown'||!p.alive)return false;const back=s.back,restore=s.storedBody;s.mode='medical';s.life++;s.bonus=0;if(reason==='energy'||s.energy<=1e-8)s.penalty=false;s.switchAt=this.t;beginSwitch(this,p,'return');s.rCd=Math.max(s.rCd,cd(p,6-(rank(p,2)-1)));delete p.buffs.mon3tr2;this.stats(p);if(back){const q=this.nav.resolve(back.x,back.z);p.x=q.x;p.z=q.z;p.dest=null;p.path=null;p.input={x:0,z:0};}
  if(reason!=='manual'){s.medCd[0]=0;s.meltQ=0;if(restore)this.mon3trBody170(p,restore,true);else {const existing=body(this,p);if(existing){existing.hp=existing.maxHp;existing.created23=this.t;}}if(reason==='blood')s.invulnerableUntil=this.t+1;const value=[80,120,160,200][p.level>=16?3:p.level>=11?2:p.level>=6?1:0]+bonusHP(this,p)*.03+(p.ap||0)*.5;for(const u of this.units.filter(u=>ally(p,u)&&D(p,u)<=7))this.heal(u,value,p,'ability',2);}
  s.storedBody=null;s.back=null;sync(this,p);this.fx23(p,2,p,'skill',{m3FxStage149i:'return',m3Protocol170:true});event(this,p,'return',p,{reason,invulnerable:reason==='blood'});return true;
 };
 P.return23=function(p){return is(p)?this.mon3trExit170(p,'manual'):O.return23.call(this,p);};
 P.grantM3Shield149w=function(p){return is(p)?0:O.grantM3Shield149w.call(this,p);};
 P.m3Heal41=function(){return false;};
 P.cool23=function(p,i){if(!is(p))return O.cool23.call(this,p,i);const s=state(p);return cd(p,i===2?6-(rank(p,2)-1):s.mode==='medical'?(i===0?8-(rank(p,0)-1):18-(rank(p,1)-1)):(i===0?6-.5*(rank(p,0)-1):12-(rank(p,1)-1)));};
 P.mon3trSkill170=function(p,i,point){if(this.m3AIBlock170===p.id||switching(this,p)||!p.alive||p.stun>0||p.silence23>0||p.air149y?.until>this.t||p.timeEnd159F?.until>this.t||p.shop160?.stasis>this.t||!Number.isInteger(i)||i<0||i>2||!p.skillLv[i])return false;const s=state(p),r=rank(p,i);point=point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?point:p;
  if(i===2){if(s.rCd>1e-8||this.t-s.switchAt<1-1e-8)return false;if(s.mode==='meltdown')return this.mon3trExit170(p,'manual');if(s.energy<=0)return false;const b=body(this,p);s.back={x:p.x,z:p.z};s.storedBody=b?{x:b.x,z:b.z}:null;s.mode='meltdown';s.bonus=s.energy>=100?.40:s.energy>=70?.25:s.energy>=40?.15:.08;s.penalty=s.penalty||s.energy<30;s.switchAt=this.t;beginSwitch(this,p,'enter');s.rCd=this.cool23(p,2);s.life++;s.moveUntil=this.t+2;s.moveAmount=.4;this.fx23(p,2,p,'skill',{m3FxStage149i:'begin',m3Token149i:b?.id,m3Dest149i:b?{x:b.x,z:b.z}:null,m3Protocol170:true});if(b){const dest=this.nav.resolve(b.x,b.z);p.x=dest.x;p.z=dest.z;b.alive=false;s.body=null;}this.stats(p);const amount=(s.energy>=100?.30:s.energy>=70?.18:s.energy>=40?.12:.06)*s.baseMaxHp;this.heal(p,amount,p,'ability',2);this.fx23(p,2,p,'skill',{m3FxStage149i:'arrive',m3Protocol170:true});event(this,p,'arrive',p,{back:s.back});}
  else if(s.mode==='medical'){
   const b=body(this,p);if(i===1&&b){b.alive=false;s.body=null;s.medCd[1]=Math.max(0,s.medCd[1]-this.cool23(p,1)*.8);event(this,p,'recall',b,{body:b.id});}
   else{if(s.medCd[i]>1e-8)return false;if(i===0){const target=this.units.filter(u=>ally(p,u)&&D(p,u)<=13+1e-8).sort((a,b)=>D(a,point)-D(b,point)||a.hp/a.maxHp-b.hp/b.maxHp)[0];if(!target||this.t-(s.healAt[target.id]??-99)<.2-1e-8)return false;const n=60+35*(r-1)+bonusHP(this,p)*.015+(p.ap||0)*.4,prior=this.m3Q170;this.m3Q170=true;try{const gained=this.heal(target,n,p,'ability',0);if(!(gained>0)){s.chainAt=this.t;s.healAt[target.id]=this.t;this.mon3trChain170(p,target,n,true);}}finally{this.m3Q170=prior;}const foes=this.units.filter(u=>enemy(p,u)&&(s.qNodes||[target]).some(at=>D(u,at)<=7)).sort((a,b)=>D(a,target)-D(b,target)).slice(0,3);for(const u of foes){this.damage(p,u,50+30*(r-1)+(p.ap||0)*.3,true,false,0);if(u.alive){u.slow=Math.max(u.slow||0,1);u.slowPct23=Math.max(u.slowPct23||0,.15);this.recordHeroDebuff170?.(p,u,1,.15);}this.fx23(p,0,u,'v23heal',{ox:target.x,oz:target.z,m3Protocol170:true});}event(this,p,'q',target,{to:target.id});this.fx23(p,0,target,'skill',{m3Protocol170:true});this.fx23(p,0,target,'v23heal',{m3Protocol170:true});}
    else {const d=D(p,point)||1,at={x:p.x+(point.x-p.x)/d*Math.min(d,11),z:p.z+(point.z-p.z)/d*Math.min(d,11)},u=this.mon3trBody170(p,at);this.fx23(p,1,u,'skill',{m3Token149i:u.id,m3Protocol170:true});}s.medCd[i]=this.cool23(p,i);}
   s.moveUntil=this.t+2;s.moveAmount=.4;
  }else if(i===0){if(s.meltQ>1e-8||s.energy<15)return false;energy(this,p,-15);const depleted=s.energy<=1e-8,overload=s.marks>=3&&s.markUntil>this.t,dx=point.x-p.x,dz=point.z-p.z,d=Math.hypot(dx,dz)||1,base=70+40*(r-1)+bonusAD(this,p)*.6+(p.ap||0)*.4;let hits=0;for(const u of this.units.filter(u=>enemy(p,u))){const ux=u.x-p.x,uz=u.z-p.z,len=Math.hypot(ux,uz),cos=len>1e-8?(ux*(dx/d)+uz*(dz/d))/len:1;if(len>(overload?5.1:5)+1e-8||!overload&&cos<Math.cos(Math.PI/3))continue;const before=u.hp,shield=u.shield||0;this.damage(p,u,base*(overload?1.5:cos>=Math.cos(Math.PI/9)?1.2:1),false,true,0);if(u.hp<before||(u.shield||0)<shield){hits++;if(overload&&u.alive)this.air149y?.(p,u,.75);}}
   if(overload){s.marks=0;s.markUntil=0;}else if(hits){s.marks=Math.min(3,s.marks+hits);s.markUntil=this.t+5;}s.meltQ=this.cool23(p,0);this.fx23(p,2,point,'attack',{m3Protocol170:true,protocolAction170:overload?'overload':'bite'});event(this,p,overload?'overload':'bite',point);if(depleted||s.energy<=1e-8)this.mon3trExit170(p,'energy');
  }else{if(s.eCharges<=0||s.energy<20)return false;energy(this,p,-20);const depleted=s.energy<=1e-8;s.eCharges--;if(s.eRecharge<=0)s.eRecharge=this.cool23(p,1);const start={x:p.x,z:p.z},d=D(p,point)||1,at={x:p.x+(point.x-p.x)/d*7,z:p.z+(point.z-p.z)/d*7};this.dash23(p,at,7,true);const end={x:p.x,z:p.z};for(const u of this.units.filter(u=>enemy(p,u))){const vx=end.x-start.x,vz=end.z-start.z,l=vx*vx+vz*vz,t=l?cl(((u.x-start.x)*vx+(u.z-start.z)*vz)/l,0,1):0;if(Math.hypot(u.x-start.x-vx*t,u.z-start.z-vz*t)>1.5)continue;this.damage(p,u,80+40*(r-1)+(p.ap||0)*.6,false,true,1);if(u.alive){u.slow=Math.max(u.slow||0,1.5);u.slowPct23=Math.max(u.slowPct23||0,.30+.05*(r-1));this.recordHeroDebuff170?.(p,u,1.5,.30+.05*(r-1));}}s.moveUntil=this.t+2;s.moveAmount=.5;this.fx23(p,2,p,'skill',{m3FxStage149i:'arrive',m3Protocol170:true,protocolAction170:'dash',ox:start.x,oz:start.z});event(this,p,'dash',p,{ox:start.x,oz:start.z});if(s.energy<=0)this.mon3trExit170(p,'energy');}
  this.state23(p).seq++;p.anim=i===2?'skill':'attack';p.animUntil=i===2?s.transitionUntil188:this.t+.35;this.cancelRecall(p,'施法');sync(this,p);this.stats(p);return true;
 };
 P.mon3trAttack170=function(p,u){const s=state(p);if(switching(this,p)||!p.alive||p.cd>0||p.stun>0||p.disarm23>0||p.timeEnd159F?.until>this.t||p.shop160?.stasis>this.t||p.air149y?.until>this.t||!u?.alive||u.team===p.team||u.chess23||!this.visible(p.team,u)||D(p,u)>(s.mode==='medical'?11.5:meltRange(this))+1e-8||this.attackMovementBlocked153?.(p)||this.schwarzUntargetable149m?.(u))return false;
  p.cd=p.atkCd;p.anim='attack';p.animUntil=this.t+.4;const version=s.life,mode=s.mode,damage=mode==='medical'?p.ad*.95+(p.ap||0)*.15:p.ad;this.startAttackMovement153?.(p,p.cd);this.fx23(p,mode==='medical'?-1:2,u,'attack',{to:u.id,m3Protocol170:true,flight40:mode==='medical'?Math.max(.08,D(p,u)/55):.08});this.pending13.push({at:this.t+(mode==='medical'?Math.max(.08,D(p,u)/55):.08),run:()=>{if(!p.alive||!u.alive||s.life!==version)return;const before=u.hp,shield=u.shield||0,hitSeq188=this.eventSeq||0;p.basic23=true;try{const oldMode194=this.mon3trAudioFrame194;this.mon3trAudioFrame194={from:p.id,mode};try{this.damage(p,u,damage,mode==='medical',mode==='meltdown',null);}finally{this.mon3trAudioFrame194=oldMode194;}}finally{p.basic23=false;}if(u.hp<before||(u.shield||0)<shield||this.events.some(e=>e.id>hitSeq188&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&((e.n||0)>0||(e.absorbed171||0)>0))){if(mode==='medical'&&u.alive){u.slow=Math.max(u.slow||0,1);u.slowPct23=Math.max(u.slowPct23||0,.05);this.recordHeroDebuff170?.(p,u,1,.05);}if(mode==='meltdown'){s.meltQ=Math.max(0,s.meltQ-.5);s.eRecharge=Math.max(0,s.eRecharge-.5);s.medCd=s.medCd.map(v=>Math.max(0,v-.5));if(s.eCharges<2&&s.eRecharge<=1e-8){s.eCharges++;s.eRecharge=s.eCharges<2?cd(p,12-(rank(p,1)-1)):0;}sync(this,p);event(this,p,'cooldown',p,{amount:.5});}}}});return true;
 };
 P.mon3trKill170=function(v,source,assist){for(const p of this.players){if(!is(p)||!p.alive||p.team===v.team)continue;const credited=this.creditedHero170?.(source,v)||source,participated=credited?.id===p.id||source?.id===p.id||Number.isFinite(assist?.[p.id])&&this.t-assist[p.id]<=10;if(participated){const s=state(p);s.eCharges=Math.min(2,s.eCharges+1);if(s.eCharges===2)s.eRecharge=0;event(this,p,'charge',p,{charges:s.eCharges});}}};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){expireArmor(this,p);expireArmor(this,u);if(is(u)&&state(u).invulnerableUntil>this.t)return;const was=!!u?.alive,assist=was&&u.kind==='hero'?{...(u.damageBy||{})}:null,s=is(p)?state(p):null,proc=!!this.itemProcDepth160||slot===3&&!!this.extra23,meltdown=s?.mode==='meltdown';this.m3DeathHandled170||(this.m3DeathHandled170=new WeakSet());if(was)this.m3DeathHandled170.delete(u);const crit=this.critContext1517;if(meltdown&&!proc&&slot===null&&!magic&&crit?.from===p.id&&crit.depth===0){if(!crit.rolled){crit.rolled=true;crit.critical=Math.random()<crit.chance;crit.seq=this.critSeq1517=(this.critSeq1517||0)+1;}if(crit.critical)n*=crit.multiplier;}if(meltdown&&(!proc||!magic)){trueDmg=true;magic=false;}if(meltdown&&s.penalty&&!proc&&slot!==null&&slot!==3)n*=.5;
  const hp=u?.hp||0,shield=u?.shield||0,seq=this.eventSeq||0,parent=this.m3DamageFrame170,frame={target:u,from:p,childHit:0,childShield:0};this.m3DamageFrame170=frame;let out;try{out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);}finally{this.m3DamageFrame170=parent;}const hits=this.events.filter(e=>e.id>seq&&e.type==='hit'&&e.from===p?.id&&e.to===u?.id),hitTotal=hits.length?hits.reduce((a,e)=>a+Math.max(0,e.n||0),0):u?.kind==='construct'?Math.max(0,hp-(u.hp||0)):0,shieldTotal=Math.max(0,shield-(u?.shield||0)),actual=Math.max(0,hitTotal-frame.childHit)+Math.max(0,shieldTotal-frame.childShield);if(s){this.m3DamageTypes170||(this.m3DamageTypes170=new WeakMap());for(const e of hits){const childType=this.m3DamageTypes170.get(e);if(childType)e.damageType160=childType;else {this.m3DamageTypes170.set(e,e.damageType160);if(meltdown&&!proc&&slot===null&&crit?.critical){e.critical1517=true;e.critMultiplier1517=crit.multiplier;}}}}if(parent?.target===u){if(parent.from===p)parent.childHit+=hitTotal;parent.childShield+=shieldTotal;}if(s&&was&&actual>0){energy(this,p,actual*(meltdown?(u.kind==='hero'?.15:.05):(u.kind==='minion'?.05:.10)));if(meltdown&&p.alive)this.heal(p,actual*(proc?.10:u.kind==='hero'?.25:.15),p,'lifesteal');}
  if(was&&!u.alive&&!this.m3DeathHandled170.has(u)){this.m3DeathHandled170.add(u);if(u.kind==='hero')this.mon3trKill170(u,p,assist);if(is(u)){const us=state(u);us.transitionUntil188=0;us.transition188=null;us.mode='medical';us.bonus=0;us.penalty=false;us.dead=true;us.life++;us.back=null;us.storedBody=null;delete u.buffs.mon3tr2;for(const b of this.units.filter(v=>v.mon3trBody170&&v.owner===u.id))b.alive=false;us.body=null;}}
  return out;
 };
 P.tick=function(dt=.05){if(this.result)return;const before=new Map();for(const p of this.players)if(is(p)){expireArmor(this,p);const s=state(p);if(switching(this,p)){p.anim='skill';p.animUntil=s.transitionUntil188;}else if(s.transition188){s.transition188=null;s.transitionUntil188=0;}before.set(p.id,p.alive);s.medCd=s.medCd.map(v=>Math.max(0,v-dt));s.meltQ=Math.max(0,s.meltQ-dt);s.rCd=Math.max(0,s.rCd-dt);if(s.eCharges<2){s.eRecharge-=dt;while(s.eRecharge<=1e-8&&s.eCharges<2){s.eCharges++;s.eRecharge=s.eCharges<2?s.eRecharge+cd(p,12-(rank(p,1)-1)):0;}}if(this.t>=s.markUntil){s.marks=0;s.markUntil=0;}if(p.alive){const b=body(this,p);if(b){b.hp=Math.max(0,b.hp-50*dt);if(b.hp<=0){b.alive=false;s.body=null;event(this,p,'bodyEnd',b,{reason:'decay'});}else if(s.mode==='medical'){s.regenAcc=(s.regenAcc||0)+dt;while(s.regenAcc>=1-1e-8){s.regenAcc-=1;this.heal(p,bonusHP(this,p)*.004+(p.ap||0)*.05,p,'regen');}}}
    if(s.mode==='meltdown'&&!(p.timeEnd159F?.until>this.t)&&!(p.shop160?.stasis>this.t)){const threshold=p.maxHp*.05,hp=p.hp,loss=p.maxHp*.05*dt;energy(this,p,-8*dt);if(hp>threshold+1e-8&&hp-loss<=threshold+1e-8){p.hp=threshold;this.mon3trExit170(p,'blood');}else {p.hp=Math.max(0,p.hp-loss);if(p.hp<=0){p.hp=1;this.damage({id:'m3blood170',kind:'environment',team:p.team==='A'?'E':'A',alive:true,items:[],x:p.x,z:p.z},p,(p.shield||0)+2,false,true,3,true);}else if(s.energy<=1e-8)this.mon3trExit170(p,'energy');}}
   }delete p.buffs.m3Regen41;sync(this,p);}
  const out=O.tick.call(this,dt);for(const p of this.players)if(is(p)){const s=state(p);if(!before.get(p.id)&&p.alive){Object.assign(s,{mode:'medical',energy:100,marks:0,penalty:false,bonus:0,body:null,storedBody:null,back:null,asUntil:0,qAsUntil:0,moveUntil:0,eCharges:2,eRecharge:0,dead:false,invulnerableUntil:0,transition188:null,transitionUntil188:0});s.life++;this.stats(p);p.hp=p.maxHp;}sync(this,p);}return out;
 };
 P.visionSources=function(team){const out=O.visionSources.call(this,team);for(const u of this.units)if(u.mon3trBody170&&u.alive&&u.team===team)out.push({x:u.x,z:u.z,r:12,kind:'construct',detectR:0});return out;};
 P.ai=function(p,dt){if(!is(p))return O.ai.call(this,p,dt);this.m3AIBlock170=p.id;try{O.ai.call(this,p,dt);}finally{this.m3AIBlock170=null;}if(!p.alive)return;const s=state(p),foes=this.units.filter(u=>enemy(p,u)&&u.kind==='hero'&&D(p,u)<=13).sort((a,b)=>D(p,a)-D(p,b)),friend=this.units.filter(u=>ally(p,u)&&D(p,u)<=13&&u.hp<u.maxHp*.8).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(s.mode==='medical'){if(friend)this.skill(p,0,friend);if(!body(this,p)&&foes.length)this.skill(p,1,p);if(foes[0]&&D(p,foes[0])<8&&s.energy>=70&&p.hp>p.maxHp*.5)this.skill(p,2,p);}else{const target=foes[0];if(p.hp<p.maxHp*.2||!target)this.skill(p,2,p);else{if(D(p,target)<=5.1)this.skill(p,0,target);else this.skill(p,1,target);}}};
 P.snapshot=function(team){const out=O.snapshot.call(this,team);for(const row of [...out.units,...out.roster]){const p=SnapshotIndex173.find(this,'players',row.id);if(is(p)){const s=state(p);row.mon3tr170={mode:s.mode,energy:s.energy,marks:s.marks,markUntil:s.markUntil,eCharges:s.eCharges,eRecharge:s.eRecharge,penalty:s.penalty,invulnerableUntil:s.invulnerableUntil||0,body:s.body,transition188:s.transition188||null,transitionUntil188:s.transitionUntil188||0,medCd:[...s.medCd],meltQ:s.meltQ,rCd:s.rCd};row.resource170={name:'重构能量',value:s.energy,max:100};row.range=s.mode==='medical'?11.5:meltRange(this);}}for(const row of out.units){const u=SnapshotIndex173.find(this,'units',row.id);if(u?.mon3trBody170)Object.assign(row,{mon3trBody170:true,bodyDuration170:u.bodyDuration170,bodyRemaining170:u.hp/50,expires23:this.t+u.hp/50});}return out;};
})(Match);

/* REINFORCEMENT171: shared offline / authoritative LAN battle rules. */
(function installReinforcement171(Match){
 'use strict';
 const P=Match.prototype,O={};for(const k of ['intent','costPublic100','deployCost147','spawnWave','minionTick170','attack','damage','tick','snapshot'])O[k]=P[k];
 const DEFAULT={reward:300,price:350,window:30,maxPerBoss:1,lifetime:90,hp:2600,ad:180,armor:70,mr:35,hpGrowth:.14,adGrowth:.09,armorGrowth:2.5,mrGrowth:2.5,growthInterval:90,maxGrowthTier:20,speed:4.93,range:4,attackInterval:2.2,hitDelay:.6,attackDuration:1.2,firstTowerMultiplier:1.8,gold:150,xp:200};
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),validTeam=t=>t==='A'||t==='E',is=u=>u?.harvester171===true,copy=x=>JSON.parse(JSON.stringify(x));
 function cfg(m){if(m.harvesterCfg171)return m.harvesterCfg171;const v={...DEFAULT,...m.c.harvester171};for(const k of Object.keys(DEFAULT))if(!Number.isFinite(v[k])||v[k]<0)v[k]=DEFAULT[k];v.price=Math.max(1,Math.round(v.price));v.reward=Math.round(v.reward);v.window=Math.max(.1,v.window);v.lifetime=Math.max(.1,v.lifetime);v.maxPerBoss=Math.max(1,Math.min(8,Math.round(v.maxPerBoss)));v.growthInterval=Math.max(1,v.growthInterval);v.maxGrowthTier=Math.max(0,Math.round(v.maxGrowthTier));v.attackInterval=Math.max(.1,v.attackInterval);v.hitDelay=Math.min(v.attackInterval,Math.max(0,v.hitDelay));v.attackDuration=Math.max(v.hitDelay,v.attackDuration);return m.harvesterCfg171=v;}
 function state(m){return m.harvesterState171||(m.harvesterState171={sequence:0,teams:{A:{grantId:null,until:0,limit:0,purchased:0},E:{grantId:null,until:0,limit:0,purchased:0}},pending:{A:[],E:[]}});}
 function funds(m){m.costPublic100();return m.pool100;}
 const tower=(m,p,u)=>u?.alive&&u.kind==='tower'&&validTeam(u.team)&&u.team!==p.team&&!u.chess23&&!m.schwarzUntargetable149m?.(u)&&m.visible(p.team,u);
 function publicTeam(m,team,balance){const s=state(m),w=s.teams[team],remaining=Math.max(0,w.until-m.t),v=cfg(m);return {grantId:w.grantId,until:w.until,remaining:Math.round(remaining*1000)/1000,limit:w.limit,purchased:w.purchased,available:!!w.grantId&&remaining>1e-8&&w.purchased<w.limit,affordable:balance>=v.price,pending:s.pending[team][0]?copy(s.pending[team][0]):null,pendingOrders:copy(s.pending[team]),pendingCount:s.pending[team].reduce((n,q)=>n+q.count,0)};}
 P.costPublic100=function(){const s=O.costPublic100.call(this),v=cfg(this);s.overflow171={A:Math.max(0,s.A-s.max),E:Math.max(0,s.E-s.max)};s.harvester171={A:publicTeam(this,'A',s.A),E:publicTeam(this,'E',s.E),price:v.price,window:v.window,lifetime:v.lifetime};return s;};
 P.unlockHarvester171=function(team,u){
  if(!validTeam(team)||this.result||u.harvesterRewarded171)return false;u.harvesterRewarded171=true;
  const v=cfg(this),s=state(this),p=funds(this),before=p[team],grantId='harvester171-'+(++s.sequence)+'-'+Math.round(this.t*1000);
  // This one objective reward may exceed the normal pool cap. Ordinary income
  // pauses above the cap, and all purchases spend this same pool.
  p[team]+=v.reward;s.teams[team]={grantId,openedAt:this.t,until:this.t+v.window,limit:v.maxPerBoss,purchased:0,expired:false};
  this.emit({type:'costGain',team,n:v.reward,x:u.x,z:u.z,reason:'baron171',overflow:Math.max(0,p[team]-(this.costCfg100?.max||500)),before,balance:p[team]});
  this.emit({type:'harvester171',action:'unlocked',team,grantId,until:this.t+v.window,price:v.price,limit:v.maxPerBoss,reward:v.reward,bossId:u.id,bossRole:u.baron163||u.role,name:'钵海收割者',x:u.x,z:u.z});return true;
 };
 function purchase(m,p,lane,grantId,ai=false){
  if(!p||!m.players.includes(p)||p.bot&&!ai||ai&&(!p.bot||!p.alive||m.costAiAllowed159G?.(p.team)===false)||!validTeam(p.team)||m.result||typeof lane!=='string'||typeof grantId!=='string'||!m.map.lanes.some(l=>l.id===lane))return false;
  const s=state(m),w=s.teams[p.team],v=cfg(m),pool=funds(m);
  if(w.grantId!==grantId||m.t+1e-8>=w.until||w.purchased>=w.limit||pool[p.team]+1e-7<v.price)return false;
  // Synchronous mutation is one server transaction: a retransmission, teammate
  // race, or stale grant can never debit or queue this purchase twice.
  pool[p.team]=Math.max(0,pool[p.team]-v.price);w.purchased++;
  const order={lane,count:1,grantId,buyer:p.id,queuedAt:m.t,...(ai?{ai:true}:{})};s.pending[p.team].push(order);if(!ai){m.costManual149||={};m.costManual149[p.team]=m.t;}
  m.emit({type:'harvester171',action:'queued',team:p.team,grantId,lane,count:1,buyer:p.id,queuedAt:m.t,until:w.until,cost:v.price,name:'钵海收割者',...(ai?{ai:true}:{})});return true;
 }
 P.buyHarvester171=function(id,lane,grantId){return purchase(this,this.players.find(p=>p.id===id),lane,grantId,false);};
 // Only the authoritative AI scheduler calls this method. External intents
 // always use the human-only method above and cannot opt into bot authority.
 P.buyHarvesterAi171=function(p,lane,grantId){return purchase(this,p,lane,grantId,true);};
 P.intent=function(id,c){if(c?.type==='buyHarvester')return this.buyHarvester171(id,c.lane,c.grantId);return O.intent.call(this,id,c);};
 P.harvesterStats171=function(time=this.t){const v=cfg(this),tier=Math.min(v.maxGrowthTier,Math.max(0,Math.floor(time/v.growthInterval)));return {maxHp:Math.round(v.hp*(1+v.hpGrowth*tier)),ad:Math.round(v.ad*(1+v.adGrowth*tier)),armor:v.armor+v.armorGrowth*tier,mr:v.mr+v.mrGrowth*tier,speed:v.speed,range:v.range,atkCd:v.attackInterval,gold:v.gold,xp:v.xp,growthTier171:tier};};
 P.departHarvester171=function(team,order,firstWave93=false){
  const lane=this.map.lanes.find(l=>l.id===order.lane);if(!lane||this.result)return false;
  const v=cfg(this),route=copy(team==='A'?lane.points:lane.points.slice().reverse()),a=route[0],b=route[1]||a,L=D(a,b)||1,ids=[];
  for(let i=0;i<order.count;i++){const off=7-i*2.5,u=this.add({id:'harvester171-'+(++this.seq),kind:'minion',role:'costHarvester',team,costWave:true,costElite:'costHarvester',costName:'钵海收割者',name:'钵海收割者',harvester171:true,...this.harvesterStats171(),x:a.x+(b.x-a.x)/L*off,z:a.z+(b.z-a.z)/L*off,route,routeIndex:1,lane:lane.id,cd:0,firstWave93:!!firstWave93,ranged:false,born171:this.t,expires171:this.t+v.lifetime,firstTowerHits171:{}});ids.push(u.id);}
  this.emit({type:'harvester171',action:'departed',team,grantId:order.grantId,lane:lane.id,count:ids.length,buyer:order.buyer,queuedAt:order.queuedAt,spawnTime:this.t,unitIds:ids,name:'钵海收割者'});
  this.emit({type:'reinforcement171',action:'departed',team,lanes:[lane.id],tier:'harvester',cost:v.price,name:'钵海收割者',composition:[{role:'costHarvester',name:'钵海收割者',count:ids.length,countPerLane:ids.length}],buyer:order.buyer,grantId:order.grantId,queuedAt:order.queuedAt,waveNo:this.waveNo93||0,spawnTime:this.t,unitIds:ids});return true;
 };
 P.spawnWave=function(scheduled149p=false){const r=O.spawnWave.call(this,scheduled149p);if(!scheduled149p||this.result)return r;const s=state(this),fw=this.waveNo93===1;for(const team of ['A','E']){const keep=[];for(const order of s.pending[team])if(!this.departHarvester171(team,order,fw))keep.push(order);s.pending[team]=keep;}return r;};
 P.deployCost147=function(team,tier,firstWave93=false){
  const before=new Set(this.units.map(u=>u.id)),pending=this.costPending149p?.[team]?{...this.costPending149p[team]}:null,r=O.deployCost147.call(this,team,tier,firstWave93);if(!r)return r;
  const rows=this.units.filter(u=>!before.has(u.id)&&u.team===team&&u.costWave),composition=[];
  for(const role of [...new Set(rows.map(u=>u.role))]){const group=rows.filter(u=>u.role===role);composition.push({role,name:group[0].costName||group[0].name||role,count:group.length,countPerLane:group.filter(u=>u.lane===rows[0]?.lane).length});}
  if(rows.length)this.emit({type:'reinforcement171',action:'departed',team,lanes:[...new Set(rows.map(u=>u.lane))],tier,cost:tier,name:this.costTiers100().find(t=>t.cost===tier)?.name||'强化兵线',composition,buyer:pending?.buyer||null,queuedAt:pending?.queuedAt??null,waveNo:this.waveNo93||0,spawnTime:this.t,unitIds:rows.map(u=>u.id)});return r;
 };
 P.minionTick170=function(p,dt){
  if(!is(p))return O.minionTick170.call(this,p,dt);p.helpTarget170=null;p.helpUntil170=0;p.helpOrigin170=null;p.heroPursuit170=null;
  if(this.t+1e-8>=p.expires171){p.alive=false;p.hp=0;p.anim='die';p.target=p.laneTarget170=null;this.emit({type:'harvester171',action:'despawned',team:p.team,unitId:p.id,reason:'lifetime',x:p.x,z:p.z});return;}
  const list=this.units.filter(u=>tower(this,p,u)&&D(p,u)<=18),current=list.find(u=>u.id===p.laneTarget170),u=current&&D(p,current)<=p.range?current:list.sort((a,b)=>D(p,a)-D(p,b)||String(a.id).localeCompare(String(b.id)))[0];
  p.target=p.laneTarget170=u?.id||null;if(this.t<(p.harvesterCast171||0))return;
  if(u){if(D(p,u)<=p.range+1e-8)this.attack(p,u);else this.move(p,u.x,u.z,dt);return;}
  this.laneAdvance176(p,dt);
 };
 P.attack=function(p,u,...a){
  if(!is(p))return O.attack.call(this,p,u,...a);if(!p.alive||this.result||p.stun>0||p.cd>1e-8||this.t+1e-8>=p.expires171||!tower(this,p,u)||D(p,u)>p.range+1e-8)return false;
  const v=cfg(this);p.cd=p.atkCd;p.anim='attack';p.animUntil=this.t+v.attackDuration;p.harvesterCast171=this.t+v.hitDelay;if(Math.abs(u.z-p.z)>.03)p.face=u.z>=p.z?1:-1;
  this.emit({type:'attack',from:p.id,to:u.id,role:p.role,x:u.x,z:u.z,ox:p.x,oz:p.z,slot:null,hits:1,flight40:v.hitDelay,harvester171:true,attackDuration:v.attackDuration});
  this.pending13.push({at:this.t+v.hitDelay,run:()=>{if(p.alive&&(p.stun||0)<=0&&this.t<p.expires171&&tower(this,p,u)&&D(p,u)<=p.range+1)this.damage(p,u,p.ad,false,false,null);}});return true;
 };
 P.damage=function(p,u,n,...a){
  if(is(p)&&(!u?.alive||u.kind!=='tower'||u.team===p.team))return false;
  if(u?.alive&&u.harvesterRewarded171)delete u.harvesterRewarded171;
  const was=!!u?.alive,hp=u?.hp,shield=u?.shield||0,first=is(p)&&!p.firstTowerHits171?.[u?.id],mult=first?cfg(this).firstTowerMultiplier:1,r=O.damage.call(this,p,u,n*mult,...a);
  if(first&&(u.hp<hp||(u.shield||0)<shield)){p.firstTowerHits171||={};p.firstTowerHits171[u.id]=true;this.emit({type:'harvester171',action:'towerFirstHit',team:p.team,from:p.id,to:u.id,multiplier:mult,x:u.x,z:u.z});}
  if(was&&!u.alive&&u.epic163==='baron'&&u.team==='N'&&!u.noBounty149f&&!u.training&&!u.dummy&&!u.harvesterRewarded171){const owner=this.costOwner149g?.(p)||this.players.find(h=>h.id===(p?.owner||p?.sourceId))||p;if(validTeam(owner?.team))this.unlockHarvester171(owner.team,u);}return r;
 };
 P.tick=function(dt=.05){const s=state(this);for(const team of ['A','E']){const w=s.teams[team];if(w.grantId&&!w.expired&&this.t+dt+1e-8>=w.until){w.expired=true;this.emit({type:'harvester171',action:'expired',team,grantId:w.grantId,until:w.until,purchased:w.purchased});}}
  // Lifetime remains absolute even while the shared core skips stunned units.
  for(const u of this.units)if(is(u)&&u.alive&&this.t+dt+1e-8>=u.expires171){u.alive=false;u.hp=0;u.anim='die';u.target=u.laneTarget170=null;this.emit({type:'harvester171',action:'despawned',team:u.team,unitId:u.id,reason:'lifetime',x:u.x,z:u.z});}
  return O.tick.call(this,dt);
 };
 P.snapshot=function(team){const s=O.snapshot.call(this,team),byId=SnapshotIndex173.map(this,'units');for(const row of s.units){const u=byId.get(row.id);if(is(u))Object.assign(row,{harvester171:true,born171:u.born171,expires171:u.expires171,lane:u.lane,growthTier171:u.growthTier171,firstTowerHits171:{...u.firstTowerHits171}});}return s;};
 module.exports.Harvester171Defaults={...DEFAULT};
})(Match);

/* REINFORCEMENT_AI171: use the existing team AI-fee permission and human priority. */
(function installHarvesterAi171(Match){
 'use strict';
 const P=Match.prototype,O={tick:P.tick,costWave100:P.costWave100},D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),valid=t=>t==='A'||t==='E';
 function available(m,team){const w=m.harvesterState171?.teams[team];return !m.result&&valid(team)&&!!w?.grantId&&m.t+1e-8<w.until&&w.purchased<w.limit? w:null;}
 function bot(m,team){return m.costAiAllowed159G?.(team)!==false?m.players.filter(p=>p.team===team&&p.bot&&p.alive).sort((a,b)=>String(a.id).localeCompare(String(b.id)))[0]:null;}
 function chooseLane(m,team){
  const enemy=team==='A'?'E':'A',base=enemy==='A'?m.map.allyBase:m.map.enemyBase,towers=m.units.filter(u=>u.kind==='tower'&&u.team===enemy),living=towers.filter(u=>u.alive);if(!living.length)return null;
  const candidates=m.map.lanes.map(l=>{
   const all=towers.filter(u=>u.lane===l.id),remaining=all.filter(u=>u.alive),front=remaining.sort((a,b)=>D(b,base)-D(a,base)||String(a.id).localeCompare(String(b.id)))[0]||living.filter(u=>u.lane==='core').sort((a,b)=>D(b,base)-D(a,base))[0];if(!front)return {lane:l.id,score:-Infinity};
   const nearby=m.units.filter(u=>u.alive&&u.team!=='N'&&['hero','minion'].includes(u.kind)&&D(u,front)<=26),support=nearby.filter(u=>u.team===team).reduce((n,u)=>n+(u.kind==='hero'?1.4:.6),0),opposition=nearby.filter(u=>u.team===enemy).reduce((n,u)=>n+(u.kind==='hero'?2:.45),0),broken=all.filter(u=>!u.alive).length;
   return {lane:l.id,score:broken*3+(1-front.hp/Math.max(1,front.maxHp))*4+support-opposition};
  }).filter(c=>Number.isFinite(c.score));
  candidates.sort((a,b)=>b.score-a.score||(a.lane==='mid'?-1:b.lane==='mid'?1:a.lane.localeCompare(b.lane)));return candidates[0]?.lane||null;
 }
 function update(m){for(const team of ['A','E']){const w=available(m,team),p=bot(m,team);if(!w||!p)continue;const v=m.harvesterCfg171||m.c.harvester171,readyAt=Math.max(w.openedAt??w.until-(v?.window||30),(m.costManual149?.[team]??-Infinity))+5;
   if(m.t+1e-8<readyAt||(m.pool100?.[team]||0)+1e-7<(v?.price||350))continue;const lane=chooseLane(m,team);if(lane)m.buyHarvesterAi171(p,lane,w.grantId);
  }}
 P.tick=function(dt=.05){update(this);const out=O.tick.call(this,dt);update(this);return out;};
 P.costWave100=function(team,tier,free=false,buyer=null){
  const ai=buyer==='AI'||this.players.some(p=>p.id===buyer&&p.team===team&&p.bot),w=available(this,team),price=this.harvesterCfg171?.price||this.c.harvester171?.price||350;
  // During the grace period, other automatic wave purchases may spend only
  // surplus above the harvester price. Manual purchases always keep priority.
  if(!free&&ai&&w&&bot(this,team)&&(this.pool100?.[team]||0)+1e-7>=price&&(this.pool100?.[team]||0)-tier+1e-7<price)return false;
  return O.costWave100.call(this,team,tier,free,buyer);
 };
})(Match);

/* GLADIIA171_CORE_BEGIN */
(function installGladiia171(Match){
 'use strict';
 const P=Match.prototype,O={};for(const k of ['add','stats','damage','skill','attack','move','tick','snapshot','ai','intent','summon','restore1515','itemActive160','control23','captureReplay165','finishReplay165'])O[k]=P[k];
 const EPS=1e-7,D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),is=p=>p?.hero==='gladiia',building=u=>['tower','base'].includes(u?.kind),boss=u=>!!(u?.boss23||u?.objective||u?.epic163),rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv?.[i]||1)-1));
 const state=p=>p.gladiiaState171||(p.gladiiaState171={qCharges:2,qProgress:0,qLockUntil:0,followupUntil:0,followupTriggers:0,eCastCooldown:0,cast:null,r:null,life:0,wasAlive:!!p.alive});
 const spec=(m,p)=>m.c.heroes[p.hero].mechanics171;
 const cc=(m,p)=>p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t;
 const unavailable=(m,u)=>!u?.alive||u.chess23||u.kind==='support1512'||u.timeEnd159F?.until>m.t||u.shop160?.stasis>m.t||m.schwarzUntargetable149m?.(u);
 const immune=(m,u)=>boss(u)||building(u)||unavailable(m,u)||(u.chen152?.cast?.slot===2&&u.chen152.cast.end>m.t)||(u.swire158?.cast?.slot===2&&u.swire158.cast.end>m.t)||u.mudrock1512?.channelEnd>m.t;
 const enemy=(m,p,u)=>u!==p&&u.team!==p.team&&!unavailable(m,u)&&!building(u)&&['hero','minion','camp','crab','summon','construct','sentry'].includes(u.kind);
 const moving=(m,p)=>!!p.gladiiaMotion171?.queue?.some(q=>q.end>m.t+EPS);
 const locked=(m,p)=>is(p)&&(state(p).cast||state(p).r);
 const channel=(m,p)=>is(p)&&!!state(p).r;
 function event(m,p,stage,slot,extra={}){m.emit({type:'gladiia171',hero:'gladiia',from:p.id,team:p.team,stage,slot,x:p.x,z:p.z,sx:p.x,sz:p.z,...extra});}
 function cd(m,p,i){const s=spec(m,p)[['q','e','r'][i]],n=(i===0?s.recharge:s.cooldown)[rank(p,i)];return n*100/(100+Math.max(0,p.haste||0));}
 function native(m,p,i,fn){return m.with149k(p,i,()=>m.withHeroSource170(p,fn));}
 function direction(p,pt){const dx=(pt?.x??p.x)-p.x,dz=(pt?.z??p.z)-p.z,n=Math.hypot(dx,dz);return n>EPS?{dx:dx/n,dz:dz/n}:{dx:0,dz:p.face>=0?1:-1};}
 function sweep(m,a,b){const distance=D(a,b),n=Math.max(1,Math.ceil(distance/.2));let q={x:a.x,z:a.z};for(let i=1;i<=n;i++){const next={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n};if(Math.abs(next.x)>m.map.halfX-.5||Math.abs(next.z)>(m.map.halfZ||m.map.halfX)-.5||!m.nav.walkClear24(next.x,next.z)||!m.nav.walkLine24(q,next))break;q=next;}return q;}
 function lineHit(u,a,b,width){const dx=b.x-a.x,dz=b.z-a.z,t=((u.x-a.x)*dx+(u.z-a.z)*dz)/(dx*dx+dz*dz||1);return t>=-EPS&&t<=1+EPS&&Math.hypot(u.x-a.x-t*dx,u.z-a.z-t*dz)<=width/2+EPS;}
 function level(m,u){if(u.kind==='hero')return Number.isFinite(u.level)?u.level:null;if(['camp','crab'].includes(u.kind))return Number.isFinite(u.level163)?u.level163:null;return Number.isFinite(u.combatLevel171)?u.combatLevel171:null;}
 P.gladiiaLevel171=function(u){return level(this,u);};
 P.gladiiaCd171=function(p,i){return cd(this,p,i);};
 function doHit(m,p,u,n,magic,slot){const hp=u.hp,shield=u.shield||0,seq=m.eventSeq;native(m,p,slot,()=>m.damage(p,u,n,magic,false,slot));return u.hp<hp||(u.shield||0)<shield||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);}
 function refund(m,p,slot,cast){const s=state(p);if(m.t>s.followupUntil+EPS||s.followupUntil<=0||s.followupTriggers>=3||cast.refunded||p.skillCd[1]<=EPS)return;cast.refunded=true;s.followupTriggers++;const n=Math.min(p.skillCd[1],s.eCastCooldown*.2);p.skillCd[1]=Math.max(0,p.skillCd[1]-n);event(m,p,'eRefund',slot,{n,count:s.followupTriggers});}
 function pull(m,p,u,point,maxDistance,speed,slot,queue=false){
  if(immune(m,u))return null;const old=u.gladiiaMotion171?.queue?.filter(q=>q.end>m.t+EPS)||[],a=queue&&old.length?old.at(-1).to:{x:u.x,z:u.z},distance=D(a,point);if(distance<EPS)return null;
  const n=Math.min(maxDistance,distance),to=sweep(m,a,{x:a.x+(point.x-a.x)/distance*n,z:a.z+(point.z-a.z)/distance*n}),length=D(a,to);if(length<EPS)return null;
  const start=queue&&old.length?old.at(-1).end:m.t,end=start+length/speed;
  native(m,p,slot,()=>m.control23(u,'stun',end-m.t));
  const row={from:a,to,start,end,owner:p.id,slot};u.gladiiaMotion171={queue:queue?[...old,row]:[row]};u.path=null;m.cancelRecall(u,'牵引中断');m.recordHeroImpact170?.(p,u,'control');return row;
 }
 P.gladiiaPull171=function(p,u,point,maxDistance=8,speed=24,slot=0){return pull(this,p,u,point,maxDistance,speed,slot);};
 function updateMotions(m){for(const u of m.units){const motion=u.gladiiaMotion171;if(!motion)continue;if(!u.alive){delete u.gladiiaMotion171;continue;}while(motion.queue.length){const q=motion.queue[0];if(m.t+EPS<q.start)break;const t=Math.max(0,Math.min(1,(m.t-q.start)/(q.end-q.start||1))),desired={x:q.from.x+(q.to.x-q.from.x)*t,z:q.from.z+(q.to.z-q.from.z)*t},at=sweep(m,u,desired);u.x=at.x;u.z=at.z;u.path=null;if(D(at,desired)>.05){motion.queue.length=0;break;}if(m.t+EPS>=q.end)motion.queue.shift();else break;}if(!motion.queue.length)delete u.gladiiaMotion171;}}
 function finishR(m,p,reason=null){const s=state(p),r=s.r;if(!r)return;s.r=null;s.cast=null;p.skillCd[2]=cd(m,p,2);if(reason){event(m,p,'rCancel',2,{x:r.x,z:r.z,reason});return;}
  const dir=direction(p,r),dest={x:p.x+dir.dx*2.5,z:p.z+dir.dz*2.5};if(D(p,r)<EPS){dest.x=p.x+r.dx*2.5;dest.z=p.z+r.dz*2.5;}
  const targets=[];for(const u of m.units.filter(u=>enemy(m,p,u)&&D(u,r)<=6+EPS&&!immune(m,u))){const q=pull(m,p,u,dest,14,28,2,true);if(q)targets.push({to:u.id,x:q.from.x,z:q.from.z,tx:q.to.x,tz:q.to.z,duration:q.end-q.start});}
  event(m,p,'rEnd',2,{x:r.x,z:r.z,tx:dest.x,tz:dest.z,targets,duration:.5});
 }
 function beginR(m,p,r){const s=state(p);r.phase='channel';r.start=r.end;r.end=r.start+4.5;r.nextPulse=r.start+1.5;r.index=0;s.cast=null;
  const u=m.units.find(u=>u.id===r.rootTarget);if(u&&enemy(m,p,u)&&D(u,r)<=6+EPS&&!immune(m,u))native(m,p,2,()=>m.control23(u,'root23',1.2));
  event(m,p,'rStart',2,{x:r.x,z:r.z,duration:4.5,rootTarget:r.rootTarget});
 }
 function updateR(m,p){const s=state(p),r=s.r;if(!r)return;if(!p.alive||cc(m,p)||unavailable(m,p)){finishR(m,p,!p.alive?'death':'control');return;}
  if(r.phase==='windup'){if(m.t+EPS>=r.end)beginR(m,p,r);else return;}
  while(s.r&&r.index<3&&m.t+EPS>=r.nextPulse){r.index++;const v=spec(m,p).r,targets=[];
   for(const u of m.units.filter(u=>enemy(m,p,u)&&D(u,r)<=6+EPS)){const landed=doHit(m,p,u,v.pulseDamageBase[rank(p,2)]+v.pulseDamageAD*p.ad,true,2);if(landed&&u.kind==='hero')refund(m,p,2,r);if(landed&&u.alive){const q=pull(m,p,u,r,4,18,2);if(q)targets.push({to:u.id,x:q.from.x,z:q.from.z,tx:q.to.x,tz:q.to.z,duration:q.end-q.start});}}
   event(m,p,'rPulse',2,{x:r.x,z:r.z,index:r.index,targets,duration:1.5});r.nextPulse=r.start+(r.index+1)*1.5;
  }
  if(s.r&&m.t+EPS>=r.end)finishR(m,p);
 }
 function updateFieldSlow(m){for(const u of m.units){let n=0,owner=null;for(const p of m.players.filter(p=>is(p)&&p.alive)){const r=state(p).r,rate=spec(m,p).r.slow[rank(p,2)];if(r?.phase==='channel'&&enemy(m,p,u)&&!immune(m,u)&&D(u,r)<=6+EPS&&rate>n){n=rate;owner=p;}}
  if(n>0){if(!u.gladiiaSlow171||u.gladiiaSlow171.owner!==owner.id)m.recordHeroDebuff170?.(owner,u,.12,n);u.gladiiaSlow171={rate:n,owner:owner.id};}else delete u.gladiiaSlow171;
 }}
 function endE(m,p,c){const s=state(p);s.cast=null;s.followupUntil=m.t+3;s.followupTriggers=0;event(m,p,'eEnd',1,{duration:3});}
 function updateCast(m,p){const s=state(p),c=s.cast;if(!c||c.slot===2)return;if(!p.alive){s.cast=null;return;}
  if(c.slot===1){if(cc(m,p)){endE(m,p,c);return;}const t=Math.max(0,Math.min(1,(m.t-c.start)/.25)),desired={x:c.x+(c.tx-c.x)*t,z:c.z+(c.tz-c.z)*t},at=sweep(m,p,desired),before={x:p.x,z:p.z};p.x=at.x;p.z=at.z;p.path=null;
   for(const u of m.units.filter(u=>enemy(m,p,u)&&!c.hits[u.id]&&lineHit(u,before,at,3))){c.hits[u.id]=true;const v=spec(m,p).e,hitPoint={x:u.x,z:u.z},visibleTeams171=['A','E'].filter(team=>m.visible(team,u)),landed=doHit(m,p,u,v.damageBase[rank(p,1)]+v.damageAD*p.ad,false,1);if(landed){if(!immune(m,u)){u.slow=Math.max(u.slow||0,1.25);u.slowPct23=Math.max(u.slowPct23||0,.3);m.recordHeroDebuff170?.(p,u,1.25,.3);}event(m,p,'eHit',1,{to:u.id,x:hitPoint.x,z:hitPoint.z,duration:0,visibleTeams171});}}
   if(m.t+EPS>=c.end||D(at,desired)>.05)endE(m,p,c);return;
  }
  if(cc(m,p)){s.cast=null;return;}if(m.t+EPS<c.end)return;s.cast=null;const v=spec(m,p).q,a={x:c.x,z:c.z},b={x:c.tx,z:c.tz};
  for(const u of m.units.filter(u=>enemy(m,p,u)&&lineHit(u,a,b,3))){const hitPoint={x:u.x,z:u.z},visibleTeams171=['A','E'].filter(team=>m.visible(team,u)),landed=doHit(m,p,u,v.damageBase[rank(p,0)]+v.damageAD*p.ad,false,0);if(!landed)continue;if(u.kind==='hero')refund(m,p,0,c);let q=null;if(u.alive&&['hero','minion','camp','crab'].includes(u.kind)&&!immune(m,u)){const dist=D(u,p),dest=dist>2.5?{x:p.x+(u.x-p.x)/dist*2.5,z:p.z+(u.z-p.z)/dist*2.5}:{x:u.x,z:u.z};q=pull(m,p,u,dest,8,24,0);}event(m,p,'qHit',0,{to:u.id,x:hitPoint.x,z:hitPoint.z,tx:q?.to.x??hitPoint.x,tz:q?.to.z??hitPoint.z,duration:q?q.end-q.start:0,visibleTeams171});}
 }
 function charges(m,p,dt){const s=state(p);if(!p.skillLv?.[0]){p.skillCd[0]=0;return;}if(s.qCharges>=2){s.qProgress=0;p.skillCd[0]=Math.max(0,s.qLockUntil-m.t);return;}const duration=cd(m,p,0);s.qProgress+=dt*(p.buffs?.blue?1.2:1)/duration;while(s.qCharges<2&&s.qProgress>=1-EPS){s.qProgress=Math.max(0,s.qProgress-1);s.qCharges++;}if(s.qCharges>=2)s.qProgress=0;p.skillCd[0]=s.qCharges>0?Math.max(0,s.qLockUntil-m.t):Math.max(0,(1-s.qProgress)*cd(m,p,0));}
 P.add=function(o){if(o.kind==='minion')o.combatLevel171=Math.min(18,1+Math.floor((this.t||0)/90));else if(o.owner&&['summon','construct','sentry'].includes(o.kind)){const owner=this.units.find(p=>p.id===o.owner);if(owner?.level)o.combatLevel171=owner.level;}const u=O.add.call(this,o);if(is(u))state(u);return u;};
 P.stats=function(p){const out=O.stats.call(this,p);if(is(p))state(p);return out;};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false,...a){if(is(p)&&!trueDmg&&!fixed&&slot!==3&&!this.itemProcDepth160&&!this.extra23&&!building(u)){const l=level(this,u);if(l!==null)n*=1+Math.min(.25,Math.max(0,(p.level||1)-l)*.05);}return O.damage.call(this,p,u,n,magic,trueDmg,slot,fixed,...a);};
 P.skill=function(p,i,point,...args){if(moving(this,p))return false;if(!is(p))return O.skill.call(this,p,i,point,...args);if(this.gladiiaAiBlock171===p.id||!Number.isInteger(i)||i<0||i>2||unavailable(this,p)||cc(this,p)||locked(this,p)||!p.skillLv?.[i])return false;
  const s=state(p),v=spec(this,p)[['q','e','r'][i]],sk=this.c.heroes.gladiia.skills[i];if(p.mp<sk.mana||(i===0?s.qCharges<=0||this.t<s.qLockUntil-EPS:p.skillCd[i]>EPS))return false;if(i===1&&p.root23>0)return false;
  const d=direction(p,point),from={x:p.x,z:p.z};let target=null;if(i===2){if(typeof point?.target==='string'){target=this.units.find(u=>u.id===point.target);if(!target||!enemy(this,p,target)||!this.visible(p.team,target)||D(p,target)>22+EPS)return false;}else if(validPoint(point))target=this.units.filter(u=>enemy(this,p,u)&&this.visible(p.team,u)&&D(p,u)<=22+EPS&&D(u,point)<=4).sort((a,b)=>D(a,point)-D(b,point)||String(a.id).localeCompare(String(b.id)))[0];if(!target)return false;}
  p.mp-=sk.mana;this.cancelRecall(p,'施法中断');p.target=null;p.attackUntil=0;p.face=Math.abs(d.dz)>.01?(d.dz>=0?1:-1):p.face;p.anim='skill'+i;
  if(i===0){s.qCharges--;s.qLockUntil=this.t+.65;const to=sweep(this,from,{x:p.x+d.dx*20,z:p.z+d.dz*20});s.cast={slot:0,phase:'windup',start:this.t,end:this.t+.25,duration:.25,x:p.x,z:p.z,tx:to.x,tz:to.z,refunded:false};charges(this,p,0);event(this,p,'qCast',0,{tx:to.x,tz:to.z,duration:.25});}
  else if(i===1){p.skillCd[1]=cd(this,p,1);s.eCastCooldown=p.skillCd[1];s.followupUntil=0;s.followupTriggers=0;const to=sweep(this,from,{x:p.x+d.dx*6,z:p.z+d.dz*6});s.cast={slot:1,phase:'dash',start:this.t,end:this.t+.25,duration:.25,x:p.x,z:p.z,tx:to.x,tz:to.z,hits:{}};event(this,p,'eCast',1,{tx:to.x,tz:to.z,duration:.25});}
  else{s.r={slot:2,phase:'windup',x:target.x,z:target.z,start:this.t,end:this.t+.4,duration:.4,dx:d.dx,dz:d.dz,rootTarget:target.id,refunded:false};s.cast={...s.r,tx:target.x,tz:target.z};event(this,p,'rWindup',2,{x:target.x,z:target.z,tx:target.x,tz:target.z,duration:.4,rootTarget:target.id});}
  this.emit({type:'skill',hero:'gladiia',from:p.id,team:p.team,slot:i,x:i===2?target.x:p.x,z:i===2?target.z:p.z});return true;
 };
 P.attack=function(p,...a){if(moving(this,p)||locked(this,p))return false;return O.attack.call(this,p,...a);};
 P.move=function(p,...a){if(moving(this,p)||is(p)&&state(p).cast?.slot===1)return false;const field=p.gladiiaSlow171?.rate||0,existing=p.slow>0?(p.slowPct23??.4):0;if(field<=existing)return O.move.call(this,p,...a);const oldSlow=p.slow,oldPct=p.slowPct23,oldApplying=this.controlApplying163;this.controlApplying163=true;p.slow=Math.max(p.slow||0,.0001);p.slowPct23=field;this.controlApplying163=oldApplying;try{return O.move.call(this,p,...a);}finally{this.controlApplying163=true;p.slow=oldSlow||0;if(oldPct===undefined)delete p.slowPct23;else p.slowPct23=oldPct;this.controlApplying163=oldApplying;}};
 for(const k of ['summon','restore1515','itemActive160'])P[k]=function(p,...a){if(channel(this,p))return false;return O[k].call(this,p,...a);};
 P.intent=function(id,c,...a){const p=this.players.find(p=>p.id===id);if(p&&channel(this,p)&&['attack','skill','heal','summon','item160','recall'].includes(c?.type))return false;return O.intent.call(this,id,c,...a);};
 P.control23=function(u,k,t,...a){const out=O.control23.call(this,u,k,t,...a);if(t>0&&is(u)&&state(u).r&&['stun','silence23','suppress23'].includes(k)&&u[k]>0)finishR(this,u,'control');return out;};
 P.ai=function(p,dt){if(!is(p))return O.ai.call(this,p,dt);const prev=this.gladiiaAiBlock171;this.gladiiaAiBlock171=p.id;let out;try{out=O.ai.call(this,p,dt);}finally{this.gladiiaAiBlock171=prev;}if(unavailable(this,p)||cc(this,p)||locked(this,p)||this.t<(p.gladiiaThink171||0))return out;p.gladiiaThink171=this.t+.25;
  const list=this.enemies(p,22).filter(u=>enemy(this,p,u)),u=list.find(u=>u.kind==='hero')||list.find(u=>['camp','crab','minion'].includes(u.kind));if(!u)return out;
  if(u.kind==='hero'&&(list.filter(q=>q.kind==='hero'&&D(q,u)<6).length>=2||u.hp/u.maxHp<.55)&&this.skill(p,2,{x:u.x,z:u.z,target:u.id}))return out;
  if(D(p,u)>9&&this.skill(p,0,u))return out;if(D(p,u)<13&&(state(p).qCharges>0||p.skillCd[2]<=0)&&this.skill(p,1,u))return out;this.skill(p,0,u);return out;
 };
 P.captureReplay165=function(force=false){if(this.gladiiaReplayGate171){const request=this.gladiiaReplayRequest171||(this.gladiiaReplayRequest171={});request.capture=true;request.force=!!(request.force||force);return;}return O.captureReplay165.call(this,force);};
 P.finishReplay165=function(reason='对局结束'){if(this.gladiiaReplayGate171){const request=this.gladiiaReplayRequest171||(this.gladiiaReplayRequest171={});request.finishReason=reason;return this.replay165?.meta;}return O.finishReplay165.call(this,reason);};
 P.tick=function(dt=.05){if(this.result)return O.tick.call(this,dt);const deferReplay=!!(this.replay165&&!this.replay165.done&&this.players.some(is)),previousGate=this.gladiiaReplayGate171||0;let completed=false;if(deferReplay)this.gladiiaReplayGate171=previousGate+1;try{updateMotions(this);for(const p of this.players.filter(is)){if(state(p).r&&(!p.alive||cc(this,p)))finishR(this,p,!p.alive?'death':'control');}updateFieldSlow(this);const before=this.t,out=O.tick.call(this,dt),elapsed=this.t-before;
  updateMotions(this);for(const p of this.players.filter(is)){const s=state(p);if(!p.alive){if(s.r)finishR(this,p,'death');s.cast=null;s.followupUntil=0;s.wasAlive=false;}else{if(!s.wasAlive){s.life++;s.wasAlive=true;}updateCast(this,p);updateR(this,p);}charges(this,p,elapsed);}
  updateFieldSlow(this);this.gladiiaRegenCarry171=(this.gladiiaRegenCarry171||0)+elapsed;while(this.gladiiaRegenCarry171>=.25-EPS){this.gladiiaRegenCarry171=Math.max(0,this.gladiiaRegenCarry171-.25);const active=new Set(this.players.filter(p=>is(p)&&p.alive).map(p=>p.team));for(const u of this.players.filter(p=>p.alive&&active.has(p.team))){const rate=is(u)?.01:(u.hero==='ulpian'||this.c.heroes[u.hero]?.abyssalHunter171)?.005:0;if(rate)this.heal(u,u.maxHp*rate*.25,u,'itemRegen');}}
  completed=true;return out;
  }finally{if(deferReplay){this.gladiiaReplayGate171=previousGate;if(!previousGate){const request=this.gladiiaReplayRequest171;delete this.gladiiaReplayRequest171;if(completed&&request){if(request.capture)O.captureReplay165.call(this,!!request.force);if(request.finishReason!==undefined)O.finishReplay165.call(this,request.finishReason);}}}}
 };
 P.snapshot=function(team){
  const s=O.snapshot.call(this,team),byId=SnapshotIndex173.map(this,'units'),ids=new Set(s.units.map(u=>u.id));
  const centerVisible=(r,ownerTeam)=>!team||team===ownerTeam||this.visible(team,{x:r.x,z:r.z,team:ownerTeam,kind:'field',alive:true});
  s.gladiiaZones171=this.players.filter(p=>is(p)&&p.alive&&state(p).r&&centerVisible(state(p).r,p.team)).map(p=>{const r=state(p).r;return{owner:p.id,team:p.team,x:r.x,z:r.z,phase:r.phase,start:r.start,end:r.end,nextPulse:r.nextPulse};});
  const eventIds=new Set(s.events.map(e=>e.id));for(const e of this.events){if(e.type==='gladiia171'&&['qHit','eHit'].includes(e.stage)&&!eventIds.has(e.id)&&this.t-e.time<1.2&&(!team||e.visibleTeams171?.includes(team))&&(!team||e.team===team||ids.has(e.from)))s.events.push(e);}
  s.events.sort((a,b)=>a.id-b.id);s.events=s.events.map(e=>{if(e.type!=='gladiia171')return e;const clean={...e};delete clean.visibleTeams171;if(Array.isArray(clean.targets))clean.targets=clean.targets.filter(q=>ids.has(q.to));return clean;});
  for(const row of s.units){const u=byId.get(row.id);row.gladiiaDisplacement171=null;row.gladiiaSlow171=null;if(Number.isFinite(u?.combatLevel171))row.combatLevel171=u.combatLevel171;
   if(u?.gladiiaMotion171)row.gladiiaDisplacement171=!team||team===u.team?JSON.parse(JSON.stringify(u.gladiiaMotion171)):{active:true,end:u.gladiiaMotion171.queue.at(-1)?.end};
   if(u?.gladiiaSlow171){row.gladiiaSlow171={...u.gladiiaSlow171};row.slow=Math.max(row.slow||0,.12);row.slowPct23=Math.max(u.slow>0?(u.slowPct23??.4):0,u.gladiiaSlow171.rate);}
   if(is(u)){const st=state(u),rShown=!st.r||centerVisible(st.r,u.team);row.gladiia171={qCharges:st.qCharges,qRechargeRemaining:st.qCharges>=2?0:(1-st.qProgress)*cd(this,u,0),qRechargeDuration:cd(this,u,0),qLockRemaining:Math.max(0,st.qLockUntil-this.t),followupRemaining:Math.max(0,st.followupUntil-this.t),followupTriggers:st.followupTriggers,eRefundAmount:st.eCastCooldown*.2,cast:st.cast?(st.cast.slot===2&&!rShown?{slot:2,phase:st.cast.phase,start:st.cast.start,end:st.cast.end,duration:st.cast.duration}:JSON.parse(JSON.stringify(st.cast))):null,r:st.r&&rShown?JSON.parse(JSON.stringify(st.r)):null};}
  }return s;
 };
})(Match);
/* GLADIIA171_CORE_END */

/* OPENING_FOUNTAIN171_BEGIN */
(function installOpeningFountain171(){
 const P=Match.prototype,DURATION=5,guards=new WeakMap(),members=new WeakMap();
 const active=m=>m?.c?.openingFountain171?.enabled!==false&&Number.isFinite(m?.t)&&m.t+1e-8<DURATION&&!m.result;
 const contains=(map,team,p)=>FOUNTAIN18.contains(map,team,p);
 function clip(map,team,from,to){
  if(contains(map,team,to))return{x:to.x,z:to.z};
  let lo=0,hi=1;for(let i=0;i<30;i++){const t=(lo+hi)/2,q={x:from.x+(to.x-from.x)*t,z:from.z+(to.z-from.z)*t};if(contains(map,team,q))lo=t;else hi=t;}
  return{x:from.x+(to.x-from.x)*lo,z:from.z+(to.z-from.z)*lo};
 }
 function install(m,p){
  if(!active(m)||p?.kind!=='hero'||!['A','E'].includes(p.team)||guards.has(p))return;
  let position={x:p.x,z:p.z};if(!contains(m.map,p.team,position))position=m.fountainSpawn165(p.team,m.players.filter(q=>q.team===p.team).length);
  const state={x:position.x,z:position.z};guards.set(p,state);
  let list=members.get(m);if(!list)members.set(m,list=new Set());list.add(p);
  for(const axis of ['x','z'])Object.defineProperty(p,axis,{enumerable:true,configurable:true,get(){return state[axis];},set(value){
   if(!active(m)){state[axis]=value;return;}
   if(!Number.isFinite(value))return;
   if(!contains(m.map,p.team,state)){const q=m.fountainSpawn165(p);state.x=q.x;state.z=q.z;}
   const q=clip(m.map,p.team,state,{x:axis==='x'?value:state.x,z:axis==='z'?value:state.z});state.x=q.x;state.z=q.z;
  }});
 }
 function release(m){
  const list=members.get(m);if(!list)return;
  for(const p of list){const s=guards.get(p);if(!s)continue;for(const axis of ['x','z'])Object.defineProperty(p,axis,{value:s[axis],writable:true,enumerable:true,configurable:true});guards.delete(p);}
  list.clear();members.delete(m);
 }
 const add=P.add,tick=P.tick;
 P.add=function(o){const p=add.apply(this,arguments);install(this,p);return p;};
 P.tick=function(){
  // Retain an issued walking destination while the temporary wall blocks it.
  if(active(this))for(const p of this.players)p.destStall=0;
  const result=tick.apply(this,arguments);if(!active(this))release(this);return result;
 };
 module.exports.OpeningFountain171=Object.freeze({duration:DURATION,active,contains,clip});
})();
/* OPENING_FOUNTAIN171_END */

/* SURTR_RECOVERY171_CORE_BEGIN */
(function installSurtrRecovery171(Match){
 const P=Match.prototype,O={start:P.startAttackMovement153,attack:P.attack,snapshot:P.snapshot};
 const active=(m,p)=>p?.kind==='hero'&&p.hero==='surtr'&&m.surtrRActive170(p);
 P.startAttackMovement153=function(p,interval){
  const legacy=O.start.call(this,p,interval);
  if(!active(this,p)||!(legacy>0)){if(p?.hero==='surtr')p.surtrRecovery171=null;return legacy;}
  // Original Skill_3_Loop: 40 frames, OnAttack at frame 12. Preserve its
  // existing release time; compress only the 28-frame recovery, not cadence.
  const windup=legacy*.3,recovery=Math.min(.24,legacy-windup),duration=windup+recovery;
  p.surtrRecovery171={legacyDuration:legacy,windup,recovery,duration};
  p.attackDuration153=duration;p.attackMoveUntil153=this.t+duration;p.animUntil=p.attackMoveUntil153;
  return duration;
 };
 P.attack=function(p,...args){
  const before=p?.cd||0,seq=this.eventSeq||0,out=O.attack.call(this,p,...args);
  if(active(this,p)&&(p.cd||0)>before&&p.surtrRecovery171){
   for(let i=this.events.length-1;i>=0&&this.events[i].id>seq;i--){const e=this.events[i];if(e.type==='attack'&&e.from===p.id)e.surtrRecovery171={...p.surtrRecovery171};}
  }
  return out;
 };
 P.snapshot=function(...args){const out=O.snapshot.apply(this,args);for(const row of out.units){const p=SnapshotIndex173.find(this,'players',row.id);if(p?.hero==='surtr')row.surtrRecovery171=p.surtrRecovery171?{...p.surtrRecovery171}:null;}return out;};
})(Match);
/* SURTR_RECOVERY171_CORE_END */

/* VISION_PERFORMANCE171_BEGIN */
(function installVisionPerformance171(Match){
 'use strict';
 const P=Match.prototype,O={visible:P.visible,visionSources:P.visionSources,enemies:P.enemies,snapshot:P.snapshot};
 const VERSION='1.7.1-query-scope-1',EMPTY=Object.freeze([]),scopes=new WeakMap(),measurements=new WeakMap();
 function note(m,key){const stats=measurements.get(m);if(stats)stats[key]++;}
 // These scopes contain only synchronous read queries in the current authority
 // core. Never keep a source list across tick, intent, damage or skill calls.
 function query(m,method,args){
  const previous=scopes.get(m),scope={sources:new Map()};scopes.set(m,scope);note(m,method==='snapshot'?'snapshots':'enemyQueries');
  try{return BrushQuery173.scope(method,()=>O[method].apply(m,args));}finally{if(previous)scopes.set(m,previous);else scopes.delete(m);}
 }
 P.visionSources=function(team){
  const scope=scopes.get(this);if(scope?.sources.has(team)){note(this,'sourceReuses');return scope.sources.get(team);}
  note(this,'sourceBuilds');const sources=O.visionSources.apply(this,arguments);if(scope)scope.sources.set(team,sources);return sources;
 };
 P.visible=function(team,u,sources){
  note(this,'visibilityQueries');
  if(sources)return O.visible.apply(this,arguments);
  // Keep the complete original visible chain, including the cleaner's second
  // concealment check. Ordinary revealed status does not reveal that unit.
  const cleaner=team&&u.team!==team&&u.costElite==='costCleaner'&&(u.cleanerReveal149||0)<=this.t;
  const noSources=!team||u.team===team||!cleaner&&(u.kind==='tower'||u.kind==='base'||(u.revealed?.[team]||0)>this.t);
  if(noSources){note(this,'sourceFreeQueries');return O.visible.call(this,team,u,EMPTY);}
  return O.visible.call(this,team,u,this.visionSources(team));
 };
 // Preserve every existing enemy filter and snapshot extension rather than
 // replacing them with a duplicate implementation of combat/visibility rules.
 P.enemies=function(){return query(this,'enemies',arguments);};
 P.snapshot=function(){return query(this,'snapshot',arguments);};
 const keys=['enemyQueries','snapshots','visibilityQueries','sourceFreeQueries','sourceBuilds','sourceReuses'];
 module.exports.VisionPerformance171=Object.freeze({
  version:VERSION,scope:'one synchronous enemies or snapshot query',persistentCoordinateAccessors:false,spatialIndex:false,
  measure(match,on=true){if(!on){measurements.delete(match);return null;}const value=Object.fromEntries(keys.map(key=>[key,0]));measurements.set(match,value);return {...value};},
  stats(match){const value=measurements.get(match);return value?{...value,scopeActive:scopes.has(match)}:null;}
 });
})(Match);
/* VISION_PERFORMANCE171_END */

/* WANG_RADIUS171_EXPORT_BEGIN */
module.exports.WangRadius171={"version":"1.7.1-wang-radius-spacing-1","blackRadius":7.6,"blackContact":1.25,"whiteContact":2.5,"whiteRadius":2.5,"whiteAura":3.5,"whiteVision":7,"ordinaryBlackSpacing":6.6,"blackLink":7,"boardExtraSpacing":6.6};
/* WANG_RADIUS171_EXPORT_END */

/* NEARL_AUTOBUY171_CORE_BEGIN */
(function installNearlAutoEquip171(Match){
 'use strict';
 const P=Match.prototype,O={tick:P.tick,intent:P.intent,snapshot:P.snapshot},scan=new WeakMap();
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),numeric=['stun','root23','slow','silence23','disarm23','fear23','taunt23','suppress23'],objects=['air149y','charm23','knockback149y','push149y','displacement149y'];
 function liveObject(m,value){if(!value||typeof value!=='object')return false;if(Number.isFinite(value.until))return value.until>m.t+1e-8;return Number.isFinite(value.t)&&value.t>1e-8;}
 P.nearlCleanse167=function(p){
  let removed=false;
  for(const key of numeric){if(Number.isFinite(p[key])&&p[key]>1e-8)removed=true;if(p[key]!==undefined)p[key]=0;}
  // Expired control records may survive until the following simulation tick.
  // A present record alone, or an old duration beside an expired deadline,
  // is not an active control and must not add the E cooldown penalty.
  for(const key of objects)if(p[key]){if(liveObject(this,p[key]))removed=true;p[key]=null;}
  delete p.slowPct23;return removed;
 };
 P.nearlReduction167=function(u){
  if(!u?.alive||['tower','base'].includes(u.kind)||u.nearlSun167||u.chess23||!['hero','minion','summon','sentry','construct'].includes(u.kind))return 0;
  return this.units.some(v=>v.alive&&v.nearlSun167&&v.team===u.team&&v.expires167>this.t&&D(v,u)<=(this.c.heroes.nearl2?.mechanics167?.e?.radius||9.2))?.1:0;
 };
 function plan(m,p){const custom=p.customBuildHero171===p.hero&&Array.isArray(p.customBuild171)?p.customBuild171:null;const h=m.c.heroes[p.hero],v=custom||h?.recommendedBuild149m||h?.recommendedBuild||m.c.recommendedBuilds171?.[p.hero];return(Array.isArray(v)?v:v?.items||[]).filter(id=>typeof id==='string'&&m.c.items.some(i=>i.id===id));}
 function includesPart(byId,id,part,path=new Set()){
  if(id===part)return true;if(path.has(id))return false;const next=new Set(path);next.add(id);
  return (byId.get(id)?.recipe||[]).some(child=>includesPart(byId,child,part,next));
 }
 function fulfilled(byId,id,owned){
  if(owned.includes(id))return true;
  const evolved={arena_3003:'arena_3040',arena_3004:'arena_3042',arena_3119:'arena_3121'};
  if(evolved[id]&&owned.includes(evolved[id]))return true;
  if(byId.get(id)?.group==='boots'&&owned.some(k=>byId.get(k)?.group==='boots'&&!['boots','arena_1001'].includes(k)))return true;
  return owned.some(k=>includesPart(byId,k,id));
 }
 P.autoEquipNext171=function(p){
  const items=this.c.items,byId=new Map(items.map(i=>[i.id,i])),owned=p.items||[],targets=plan(this,p),target=targets.find((id,index)=>p.customBuildHero171===p.hero&&Array.isArray(p.customBuild171)?module.exports.CustomBuild171.ownedCount(byId,id,owned)<targets.slice(0,index+1).filter(x=>x===id).length:!fulfilled(byId,id,owned));
  if(!target)return{done:true};
  const quote=id=>SYSTEMS.quote(items,owned,id),legal=q=>q&&!q.conflict&&!q.full&&(!q.item.needsSmite||(p.summons||[]).includes('smite'));
  const full=quote(target);
  if(!full||full.conflict||full.item.needsSmite&&!(p.summons||[]).includes('smite'))return{blocked:true,target};
  if(legal(full)&&p.gold+1e-8>=full.cost)return{id:target,target,cost:full.cost};
  // Reserve one owned occurrence for one recipe occurrence. Repeated recipe
  // components and deep components share this pool, so a single sword is never
  // mistaken for two swords and an already owned middle component is skipped.
  const available=owned.slice(),candidates=[];
  function walk(id,path){
   if(path.has(id))return;const next=new Set(path);next.add(id);
   for(const child of byId.get(id)?.recipe||[]){
    const ix=available.indexOf(child);if(ix>=0){available.splice(ix,1);continue;}
    candidates.push(child);walk(child,next);
   }
  }
  walk(target,new Set());
  for(const id of candidates){const q=quote(id);if(legal(q)&&p.gold+1e-8>=q.cost)return{id,target,cost:q.cost};}
  return{blocked:!!full.full,saving:!full.full,target};
 };
 function signature(m,p){return JSON.stringify([Math.floor(p.gold),p.items,p.summons,plan(m,p)]);}
 P.autoEquipUpdate171=function(){
  if(this.result)return;
  for(const p of this.players){
   if(p.bot)continue;
   let s=scan.get(p);if(!s){s={inside:false,next:0,signature:null};scan.set(p,s);}
   const inside=!!p.alive&&FOUNTAIN18.contains(this.map,p.team,p);
   if(!p.autoEquip171||!inside){s.inside=false;s.signature=null;s.next=0;continue;}
   const entered=!s.inside;s.inside=true;
   if(!entered&&this.t+1e-8<s.next)continue;s.next=this.t+.75;
   const current=signature(this,p);if(!entered&&s.signature===current)continue;
   // All purchases run synchronously through the existing authoritative intent.
   // No timers or pending purchase queue can outlive leaving the fountain.
   for(let count=0;count<32;count++){
    if(!p.autoEquip171||!p.alive||!FOUNTAIN18.contains(this.map,p.team,p)||this.result)break;
    const next=this.autoEquipNext171(p);if(!next.id)break;
    const before=p.items.join('|'),gold=p.gold;
    const ok=this.intent(p.id,{type:'buy',id:next.id,autoEquip171:true});
    if(ok===false||p.items.join('|')===before&&p.gold===gold)break;
   }
   s.signature=signature(this,p);
  }
 };
 P.intent=function(id,c,...args){
  if(c?.type==='autoEquip171'){
   const p=this.players.find(u=>u.id===id);if(!p||p.bot||this.result||typeof c.enabled!=='boolean')return false;
   p.autoEquip171=c.enabled;scan.delete(p);return true;
  }
  if(c?.type==='buy'&&c.autoEquip171){const p=this.players.find(u=>u.id===id);if(!p?.alive||!p.autoEquip171||!FOUNTAIN18.contains(this.map,p.team,p))return false;}
  return O.intent.call(this,id,c,...args);
 };
 P.tick=function(dt=.05){const out=O.tick.call(this,dt);if(dt>0)this.autoEquipUpdate171();return out;};
 P.snapshot=function(team){const out=O.snapshot.call(this,team),byId=SnapshotIndex173.map(this,'players');for(const row of [...out.units,...out.roster]){const p=byId.get(row.id);if(p)row.autoEquip171=!!p.autoEquip171;}return out;};
 module.exports.AutoEquip171=Object.freeze({interval:.75,preferenceIntent:'autoEquip171',liveObject,fulfilled,plan});
})(Match);
/* NEARL_AUTOBUY171_CORE_END */

/* CUSTOM_BUILD171_CORE_BEGIN */
(function installCustomBuild171(Match){
 'use strict';
 const P=Match.prototype,O={intent:P.intent,snapshot:P.snapshot};
 const visionIds=new Set(['arena_3340','arena_3363','arena_3364','arena_2055']);
 function purchasable(item){return !!item&&!item.hidden160&&!item.hidden&&!item.disabled&&!item.disabled171&&item.purchasable!==false&&item.canBuy!==false&&!item.effects160?.trinket&&!['ward','controlWard','farWard','sweep'].includes(item.effects160?.active)&&item.category!=='视野'&&!visionIds.has(item.id)&&Number.isFinite(item.cost)&&item.cost>=0;}
 function validate(items,catalog){
  if(items===null)return{ok:true};
  if(!Array.isArray(items)||items.length<1||items.length>6)return{ok:false,reason:'推荐配装需包含1至6件装备'};
  const byId=new Map((catalog||[]).map(i=>[i.id,i])),ids=new Set(),groups=new Set();
  for(const id of items){
   if(typeof id!=='string'||!purchasable(byId.get(id)))return{ok:false,reason:'包含未注册、停用或不可直接购买的装备'};
   const item=byId.get(id);
   if(item.unique&&ids.has(id)||item.group&&groups.has(item.group))return{ok:false,reason:'推荐配装包含重复限定装备或互斥装备'};
   ids.add(id);if(item.group)groups.add(item.group);
  }
  return{ok:true};
 }
 function partCount(byId,owned,target,path){
  if(owned===target)return 1;
  const evolved={arena_3003:'arena_3040',arena_3004:'arena_3042',arena_3119:'arena_3121'};
  if(evolved[target]===owned)return 1;
  if(byId.get(target)?.group==='boots'&&byId.get(owned)?.group==='boots'&&!['boots','arena_1001'].includes(owned))return 1;
  if(path.has(owned))return 0;const next=new Set(path);next.add(owned);
  return (byId.get(owned)?.recipe||[]).reduce((sum,id)=>sum+partCount(byId,id,target,next),0);
 }
 // Count repeated ordinary components independently, including components which
 // have already been consumed by an owned upgrade earlier in the same plan.
 function ownedCount(byId,target,owned){return owned.reduce((sum,id)=>sum+partCount(byId,id,target,new Set()),0);}
 P.intent=function(id,c,...args){
  if(c?.type==='customBuild171'){
   const p=this.players.find(u=>u.id===id);
   if(!p||p.bot||this.result||!Object.hasOwn(c,'items')||!validate(c.items,this.c.items).ok)return false;
   p.customBuild171=c.items===null?null:c.items.slice();
   p.customBuildHero171=c.items===null?null:p.hero;
   return true;
  }
  return O.intent.call(this,id,c,...args);
 };
 P.snapshot=function(team){
  const out=O.snapshot.call(this,team),byId=SnapshotIndex173.map(this,'players');
  for(const row of [...out.units,...out.roster]){
   const p=byId.get(row.id);if(!p)continue;
   const active=p.customBuildHero171===p.hero&&Array.isArray(p.customBuild171);
   row.customBuild171=active?p.customBuild171.slice():null;row.customBuildHero171=active?p.hero:null;
  }
  return out;
 };
 module.exports.CustomBuild171=Object.freeze({validate,purchasable,ownedCount,visionIds:Object.freeze([...visionIds])});
})(Match);
/* CUSTOM_BUILD171_CORE_END */

/* SURTR_MOLTEN171_CORE_BEGIN */
(function installSurtrMolten171(Match){
 const P=Match.prototype,O={};for(const k of ['surtrCast170','damage','tick','snapshot','clearHeroCredit170','ai'])O[k]=P[k];
 const EPS=1e-8,is=p=>p?.kind==='hero'&&p.hero==='surtr',building=u=>['tower','base'].includes(u?.kind),cfg=m=>m.c.heroes.surtr.molten171;
 const state=p=>p.surtrCombo171||(p.surtrCombo171={target:null,hits:0,secondUntil:0,secondReady:0,castSerial:0});
 const legal=(m,p,u)=>!!(u&&u!==p&&u.alive&&u.team!==p.team&&!building(u)&&!u.chess23&&u.kind!=='support1512'&&!(u.timeEnd159F?.until>m.t)&&!(u.shop160?.stasis>m.t)&&!m.schwarzUntargetable149m?.(u));
 const landed=(m,p,u,hp,shield,seq)=>u.hp<hp-EPS||(u.shield||0)<shield-EPS||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);
 const rank=(p,i)=>Math.max(0,Math.min(4,(p.skillLv[i]||1)-1));
 P.surtrStacks171=function(p,u){const row=u?.surtrMoltenMarks171?.[p?.id];if(!row)return 0;if(!p?.alive||!u.alive||row.expires<=this.t+EPS){delete u.surtrMoltenMarks171[p.id];return 0;}return row.stacks;};
 P.surtrAddMark171=function(p,u){if(!is(p)||!legal(this,p,u))return 0;const v=cfg(this),n=Math.min(v.max,this.surtrStacks171(p,u)+1);(u.surtrMoltenMarks171||(u.surtrMoltenMarks171={}))[p.id]={stacks:n,expires:this.t+v.duration};(this.surtrMarkedUnits171||(this.surtrMarkedUnits171=new Set())).add(u);this.emit({type:'surtrMolten171',action:'mark',hero:'surtr',from:p.id,to:u.id,stacks:n,duration:v.duration,x:u.x,z:u.z});return n;};
 P.surtrClear171=function(p){if(p?.surtrCombo171){p.surtrCombo171.target=null;p.surtrCombo171.hits=0;p.surtrCombo171.secondUntil=p.surtrCombo171.secondReady=0;}if(p?.surtrMoltenMarks171)p.surtrMoltenMarks171={};for(const u of this.surtrMarkedUnits171||[])if(u.surtrMoltenMarks171)delete u.surtrMoltenMarks171[p.id];};
 P.surtrCast170=function(p,i,point){
  if(i!==0&&i!==1)return O.surtrCast170.call(this,p,i,point);
  const v=cfg(this),oldSpec=this.c.heroes.surtr.mechanics170,sk=this.c.heroes.surtr.skills[i],s=state(p),second=i===1&&s.secondUntil>this.t+EPS;
  if(!p.alive||p.stun>0||p.silence23>0||p.air149y?.until>this.t||p.timeEnd159F?.until>this.t||p.shop160?.stasis>this.t||!sk||!p.skillLv[i]||(!second&&(p.skillCd[i]>EPS||p.mp<sk.mana))||(second&&this.t+EPS<s.secondReady))return false;
  const origin={x:p.x,z:p.z},aim=point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?point:{x:p.x+(p.face||1)*10,z:p.z},length=Math.hypot(aim.x-p.x,aim.z-p.z),dx=length>EPS?(aim.x-p.x)/length:p.face||1,dz=length>EPS?(aim.z-p.z)/length:0,ir=rank(p,i),spec=i===0?oldSpec.q:v.e,range=this.range149k(p,spec.range),end={x:p.x+dx*range,z:p.z+dz*range};
  if(!second){p.mp-=sk.mana;p.skillCd[i]=sk.cd*(1-.05*ir)*100/(100+Math.max(0,p.haste||0));}if(i===1){s.secondUntil=0;s.secondReady=0;}
  p.anim='attack';p.animUntil=this.t+.45;p.attackMoveUntil153=0;this.cancelRecall(p,'释放技能');if(Math.abs(dz)>.003)p.face=dz>=0?1:-1;
  const stage=second?2:1;this.emit({type:'skill',from:p.id,hero:'surtr',slot:i,x:end.x,z:end.z,ox:origin.x,oz:origin.z,surtrStage171:stage,range171:range,width171:i===1?spec.width:undefined});s.castSerial++;
  const targets=this.units.filter(u=>legal(this,p,u)).filter(u=>{const x=u.x-origin.x,z=u.z-origin.z,along=x*dx+z*dz;if(i===0){const d=Math.hypot(x,z);return d<=range+EPS&&(d<EPS||along/d>=Math.cos(spec.angle*Math.PI/360)-EPS);}return along>=-EPS&&along<=range+EPS&&Math.abs(x*dz-z*dx)<=spec.width/2+EPS;});
  let hits=0,heroes=0;for(const u of targets){
   const stacks=this.surtrStacks171(p,u),full=stacks===v.max,hp=u.hp,shield=u.shield||0,seq=this.eventSeq;
   const damage=i===0?spec.base[ir]+(p.ap||0)*(spec.ap+stacks*v.q.apPerStack+(full?v.q.fullAP:0)):spec.base[ir]+(p.ap||0)*spec.ap;
   this.damage(p,u,damage,true,false,i);if(!landed(this,p,u,hp,shield,seq))continue;hits++;if(u.kind==='hero')heroes++;
   if(i===0){const heal=(spec.heal[ir]+(p.ap||0)*spec.healAP)*(1+stacks*v.q.healPerStack+(full?v.q.fullHeal:0));this.heal(p,heal,p,'ability',0);if(u.surtrMoltenMarks171)delete u.surtrMoltenMarks171[p.id];if(stacks)this.emit({type:'surtrMolten171',action:'consume',hero:'surtr',from:p.id,to:u.id,stacks,x:u.x,z:u.z});}
   else{this.surtrAddMark171(p,u);if(u.alive){u.slow=Math.max(u.slow||0,spec.slowDuration);u.slowPct23=Math.max(u.slowPct23||0,spec.slow);this.recordHeroDebuff170?.(p,u,spec.slowDuration,spec.slow);}}
  }
  if(i===1&&!second&&hits>0){s.secondUntil=this.t+v.e.recast;s.secondReady=this.t+v.e.minRecast;}
  this.surtrEvent170(p,i===0?'qHit':'slash171',{slot:i,stage,ox:origin.x,oz:origin.z,x:end.x,z:end.z,hits,heroes,recastRemaining:Math.max(0,s.secondUntil-this.t)});return true;
 };
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){
  const outer=!(this.surtrDamageDepth171>0),own=is(p),ordinary=!p?.legacyExtra154&&!this.itemProcDepth160,ctx=p?.oldBasic154,basic=outer&&own&&ordinary&&ctx?.primary===u&&slot===null,was=!!u?.alive,hp=u?.hp,shield=u?.shield||0,seq=this.eventSeq;
  if(outer&&p?.hero==='ulpian'&&ordinary&&ctx?.primary===u&&ctx.ulpian&&slot===null)ctx.ulpianLow171=p.hp<p.maxHp*.5;
  if(outer&&own&&ordinary&&magic&&!trueDmg&&!building(u)&&this.surtrRActive170(p)){const stacks=this.surtrStacks171(p,u);if(stacks)n*=1+stacks*cfg(this).r.damagePerStack;}
  this.surtrDamageDepth171=(this.surtrDamageDepth171||0)+1;let out;try{out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);}finally{this.surtrDamageDepth171--;}
  if(basic&&was&&landed(this,p,u,hp,shield,seq)&&!building(u)){const s=state(p);if(s.target!==u.id){s.target=u.id;s.hits=0;}s.hits++;if(s.hits>=cfg(this).basicHits){s.hits=0;this.surtrAddMark171(p,u);}}
  if(was&&!u?.alive)this.surtrClear171(u);return out;
 };
 P.clearHeroCredit170=function(p,...args){const out=O.clearHeroCredit170.call(this,p,...args);this.surtrClear171(p);return out;};
 P.ai=function(p,dt,...args){
  if(is(p)&&p.alive){const s=state(p),v=cfg(this);if(s.secondUntil>this.t+EPS&&this.t+EPS>=s.secondReady){const target=this.enemies(p,this.range149k(p,v.e.range),p,true).filter(u=>legal(this,p,u)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(target&&this.skill(p,1,target))return;}}
  return O.ai.call(this,p,dt,...args);
 };
 P.tick=function(dt=.05){const out=O.tick.call(this,dt);for(const p of this.players){if(is(p)){if(!p.alive)this.surtrClear171(p);else{const s=state(p);if(s.secondUntil&&s.secondUntil<=this.t+EPS)s.secondUntil=s.secondReady=0;if(s.target&&!this.units.find(u=>u.id===s.target&&u.alive)){s.target=null;s.hits=0;}}}}
  for(const u of this.surtrMarkedUnits171||[]){for(const [id,row]of Object.entries(u.surtrMoltenMarks171||{}))if(!u.alive||row.expires<=this.t+EPS||!this.players.some(p=>p.id===id&&p.alive&&is(p)))delete u.surtrMoltenMarks171[id];if(!Object.keys(u.surtrMoltenMarks171||{}).length)this.surtrMarkedUnits171.delete(u);}return out;};
 P.snapshot=function(...args){const out=O.snapshot.apply(this,args),lookup=SnapshotIndex173.map(this,'units');for(const row of out.units){const u=lookup.get(row.id);if(!u)continue;const sources=Object.entries(u.surtrMoltenMarks171||{}).filter(([id,v])=>v.expires>this.t+EPS).map(([from,v])=>({from,stacks:v.stacks,remaining:Math.max(0,v.expires-this.t)}));if(sources.length)row.molten171={sources,max:5};if(is(u)){const s=state(u);row.surtrCombo171={secondRemaining:u.alive?Math.max(0,s.secondUntil-this.t):0,secondReadyIn:Math.max(0,s.secondReady-this.t),basicTarget:s.target,basicHits:s.hits,max:5};}}return out;};
})(Match);
/* SURTR_MOLTEN171_CORE_END */

/* COLLISION_BROADPHASE173_BEGIN */
(()=>{
 'use strict';
 const N=Navigator.prototype,clear=N.walkClear24,line=N.walkLine24,setArena=N.setArena160;
 const CELL=4,RADIUS=.65,PAD=1e-9,MAX_CELLS=200000;
 const cache=new WeakMap(),contexts=new WeakMap();
 let enabled=true;
 // This index only removes impossible edges. The final ray/segment arithmetic is
 // the original arithmetic, including its strict radius comparison.
 function geometry(w){
  const ps=w.points,old=cache.get(w);
  if(old&&old.ps===ps&&old.refs.length===ps.length){
   let same=true;
   for(let i=0;i<ps.length;i++)if(old.refs[i]!==ps[i]||old.xs[i]!==ps[i].x||old.zs[i]!==ps[i].z){same=false;break;}
   if(same)return old;
  }
  const refs=[],xs=[],zs=[],rows=new Map(),cells=new Map();
  const out={ps,refs,xs,zs,rows,cells,safe:true};
  for(let i=0;i<ps.length;i++){
   const p=ps[i];refs.push(p);xs.push(p.x);zs.push(p.z);
   if(!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.abs(p.x)>1e6||Math.abs(p.z)>1e6||
    !Object.getOwnPropertyDescriptor(p,'x')?.hasOwnProperty('value')||
    !Object.getOwnPropertyDescriptor(p,'z')?.hasOwnProperty('value'))out.safe=false;
  }
  let slots=0;
  if(out.safe)for(let i=0;i<ps.length;i++){
   const j=(i+1)%ps.length,minX=Math.min(xs[i],xs[j]),maxX=Math.max(xs[i],xs[j]),minZ=Math.min(zs[i],zs[j]),maxZ=Math.max(zs[i],zs[j]);
   const x0=Math.floor((minX-RADIUS-PAD)/CELL),x1=Math.floor((maxX+RADIUS+PAD)/CELL),z0=Math.floor((minZ-RADIUS-PAD)/CELL),z1=Math.floor((maxZ+RADIUS+PAD)/CELL),r0=Math.floor(minZ/CELL),r1=Math.floor(maxZ/CELL);
   slots+=(x1-x0+1)*(z1-z0+1)+(r1-r0+1);
   if(slots>MAX_CELLS){out.safe=false;break;}
   // Reverse the forward segment for exactly the orientation of Arena160.inside.
   const edge={a:ps[i],b:ps[j]};
   for(let z=r0;z<=r1;z++){let row=rows.get(z);if(!row)rows.set(z,row=[]);row.push(edge);}
   for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
    const key=x+','+z;let bucket=cells.get(key);if(!bucket)cells.set(key,bucket=[]);bucket.push(edge);
   }
  }
  if(!out.safe){rows.clear();cells.clear();}
  cache.set(w,out);return out;
 }
 function indexed(w,context){
  if(context&&context.has(w))return context.get(w);
  const out=geometry(w);if(context&&out.safe)context.set(w,out);return out;
 }
 function fastClear(x,z){
  if(!enabled||!this.arenaWalls160)return clear.call(this,x,z);
  if(!this.inside149h(x,z))return false;
  const p={x,z},context=contexts.get(this);
  for(const w of this.arenaBins160.get(Math.floor(x/6)+','+Math.floor(z/6))||[]){
   if(x<w.minX-RADIUS||x>w.maxX+RADIUS||z<w.minZ-RADIUS||z>w.maxZ+RADIUS)continue;
   const g=indexed(w,context);
   if(!g.safe){
    if(Arena160.inside(p,w.points)||w.points.some((a,i)=>Arena160.segment(p,a,w.points[(i+1)%w.points.length])<RADIUS))return false;
    continue;
   }
   let inside=false;
   for(const edge of g.rows.get(Math.floor(z/CELL))||[]){
    const a=edge.b,b=edge.a;
    if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;
   }
   if(inside)return false;
   for(const edge of g.cells.get(Math.floor(x/CELL)+','+Math.floor(z/CELL))||[])
    if(Arena160.segment(p,edge.a,edge.b)<RADIUS)return false;
  }
  return true;
 }
 N.walkClear24=fastClear;
 function scoped(nav,fn,args){
  // Synchronous sample loops cannot interleave editor writes. Revalidate on the
  // next public query, including point edits and points-array replacement.
  const previous=contexts.get(nav);contexts.set(nav,new Map());
  try{return fn.apply(nav,args);}finally{if(previous)contexts.set(nav,previous);else contexts.delete(nav);}
 }
 N.walkLine24=function(...args){
  if(!enabled||this.walkClear24!==fastClear)return line.apply(this,args);
  return scoped(this,line,args);
 };
 N.setArena160=function(...args){
  if(!enabled||this.walkClear24!==fastClear)return setArena.apply(this,args);
  return scoped(this,setArena,args);
 };
 const version='1.7.3-collision-broadphase-1';
 const status=()=>({version,enabled,cellSize:CELL,radius:RADIUS,mutableGeometry:true});
 module.exports.CollisionPerformance173=Object.freeze({version,cellSize:CELL,radius:RADIUS,mutableGeometry:true,status,setEnabled(value){enabled=!!value;return status();}});
})();
/* COLLISION_BROADPHASE173_END */

/* SNAPSHOT_INDEX173_BEGIN */
const SnapshotIndex173=(()=>{
 'use strict';
 const scopes=new WeakMap();let enabled=true;
 function scope(match,read){
  if(!enabled||scopes.has(match))return read();
  scopes.set(match,{});
  try{return read();}finally{scopes.delete(match);}
 }
 function index(match,kind){
  const active=enabled&&scopes.get(match);if(!active)return null;
  const rows=match[kind],old=active[kind];
  if(old&&old.rows===rows&&old.length===rows.length)return old;
  // Most matches have unique IDs, so one map serves both semantics. If a custom
  // fixture contains duplicates, preserve find's first and Map's last match.
  const first=new Map();let last=first;
  for(const row of rows){
   const id=row.id;
   if(first.has(id)){if(last===first)last=new Map(first);last.set(id,row);}
   else{first.set(id,row);if(last!==first)last.set(id,row);}
  }
  return active[kind]={rows,length:rows.length,first,last};
 }
 function find(match,kind,id){
  const ix=index(match,kind);
  // Map uses SameValueZero, while the original find callback uses ===.
  return ix?(id===id?ix.first.get(id):undefined):match[kind].find(row=>row.id===id);
 }
 function map(match,kind){const ix=index(match,kind);return ix?ix.last:new Map(match[kind].map(row=>[row.id,row]));}
 function captureViews(match){return scope(match,()=>{
  const s=match.snapshot();s.visionTeams165={};s.visibleTeams165={};s.teamVisuals165={};
  for(const team of ['A','E']){
   const view=match.snapshot(team);s.visionTeams165[team]=view.vision;s.visibleTeams165[team]=view.units.map(u=>u.id);
   s.teamVisuals165[team]=Object.fromEntries(Object.entries(view).filter(([k,v])=>Array.isArray(v)&&!['units','roster','events','vision'].includes(k)));
  }
  return s;
 });}
 const version='1.7.3-snapshot-index-1',status=()=>({version,enabled,scope:'one synchronous snapshot or replay three-view read',cloneMemo:false});
 const snapshot=Match.prototype.snapshot;
 Match.prototype.snapshot=function(...args){return scope(this,()=>snapshot.apply(this,args));};
 module.exports.SnapshotPerformance173=Object.freeze({version,status,setEnabled(value){enabled=!!value;return status();}});
 return {find,map,captureViews};
})();
/* SNAPSHOT_INDEX173_END */

/* BRUSH_QUERY173_BEGIN */
const BrushQuery173=(()=>{
 'use strict';
 const original=BRUSH9.contains,FIRST=Symbol('first brush query');
 let enabled=true,active=null,depth=0;
 function bounds(points){
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(let i=0;i<points.length;i++){
   const p=points[i],x=p?.x,z=p?.z;
   if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>1e6||Math.abs(z)>1e6)return null;
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
  }
  // Fail open around boundaries so rounding at a polygon edge keeps original ray arithmetic.
  const pad=1e-9*Math.max(1,Math.abs(minX),Math.abs(maxX),Math.abs(minZ),Math.abs(maxZ));
  return {minX:minX-pad,maxX:maxX+pad,minZ:minZ-pad,maxZ:maxZ+pad};
 }
 function scope(method,read){
  if(!enabled)return read();
  if(method!=='snapshot'){const previous=active;active=null;try{return read();}finally{active=previous;}}
  const previous=active;active=new Map;depth++;
  try{return read();}finally{active=previous;depth--;}
 }
 BRUSH9.contains=function(b,p){
  if(!enabled||!active)return original.apply(this,arguments);
  // This is reached only through the existing synchronous read-only query contract.
  // Map-editor coordinate/array changes are re-read in the next query; no geometry escapes it.
  const points=b.points28;
  if(!Array.isArray(points)||!points.length)return original.apply(this,arguments);
  const x=p.x,z=p.z;
  if(!Number.isFinite(x)||!Number.isFinite(z))return original.apply(this,arguments);
  let box=active.get(points);
  if(box===undefined){active.set(points,FIRST);return original.apply(this,arguments);}
  if(box===FIRST){box=bounds(points);active.set(points,box);}
  if(box&&(x<box.minX||x>box.maxX||z<box.minZ||z>box.maxZ))return false;
  return original.apply(this,arguments);
 };
 const status=()=>({enabled,scope:'one synchronous VisionPerformance171 snapshot query; enemies stay original',mode:'bbox only; original ray test inside bounds',activeScopes:depth,cachedPolygons:active?.size||0,persistentGeometry:false,coordinateCache:false});
 module.exports.BrushPerformance173=Object.freeze({status,setEnabled(value){enabled=!!value;if(active)active.clear();return status();}});
 return {scope};
})();
/* BRUSH_QUERY173_END */

/* REPLAY_STATIC173_CORE_BEGIN */
const ReplayStatic173=(()=>{
 'use strict';
 const localSinks=new WeakSet(),maps=new WeakMap();
 let enabled=true,registered=0,fullCopies=0,sharedCopies=0,mapFreezes=0;
 function freezeMap(map){
  // startReplay165 already made this private JSON copy, independent of Match.map.
  const stack=[map];while(stack.length){const value=stack.pop();if(!value||typeof value!=='object'||Object.isFrozen(value))continue;
   for(const child of Object.values(value))if(child&&typeof child==='object')stack.push(child);Object.freeze(value);
  }return map;
 }
 function metaFor(record){
  if(!enabled||!localSinks.has(record.sink)){fullCopies++;return ReplayCodec165.copy(record.meta);}
  let entry=maps.get(record);if(!entry||entry.source!==record.meta.map){const map=freezeMap(record.meta.map);entry={source:map,map};maps.set(record,entry);mapFreezes++;}
  // Preserve key order and deep isolation for every changing metadata field.
  const out=ReplayCodec165.copy({...record.meta,map:null});out.map=entry.map;sharedCopies++;return out;
 }
 function registerLocalSink(sink){if(typeof sink!=='function')throw new TypeError('Replay sink must be a function');if(!localSinks.has(sink)){localSinks.add(sink);registered++;}return sink;}
 const status=()=>({enabled,registered,fullCopies,sharedCopies,mapFreezes,contract:'registered local sinks receive an immutable private replay map; changing metadata stays deeply isolated'});
 module.exports.ReplayStaticPerformance173=Object.freeze({registerLocalSink,status,setEnabled(value){enabled=!!value;return status();}});
 return {metaFor};
})();
/* REPLAY_STATIC173_CORE_END */


/* MINION_BODIES189_BEGIN */
(function installMinionBodies189(Match){
 'use strict';
 const P=Match.prototype,O={add:P.add,move:P.move,tick:P.tick,snapshot:P.snapshot};
 const CELL=6.4,MAX_RADIUS=2.15,ALLY_GAP=1,PUSH_SPEED=4,PASSES=3,EPS=1e-6,contexts=new WeakMap(),pursuits192=new WeakMap(),detours193=new WeakMap(),planning193=new WeakMap(),tickStarts198=new WeakMap();
 const body=u=>u?.kind==='minion'&&u.alive&&!u.chess23&&!u.trainingDummy176;
 // Wider bodies plus soft allied personal space for the oversized sprites.
 // Ordinary/siege opponents still fit inside their existing 4-unit melee range.
 const radius=u=>u.role==='harvester'||u.role==='harvester171'||u.harvester171?2.15:u.role==='siege'||u.costElite?1.85:1.7;
 const attackReach193=(p,u,margin=.08)=>Math.max(p.range+margin,body(u)?radius(p)+radius(u)+margin:0);
 const order=(a,b)=>String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0;
 const key=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);
 function build(m){
  const c={tick:m.tickNo,rows:m.units.filter(body).sort(order),bins:new Map(),cells:new Map()};
  for(const u of c.rows){u.bodyRadius189=radius(u);insert(c,u);}contexts.set(m,c);return c;
 }
 function insert(c,u){const k=key(u.x,u.z);let bin=c.bins.get(k);if(!bin)c.bins.set(k,bin=new Set());bin.add(u);c.cells.set(u,k);}
 function update(c,u){const k=key(u.x,u.z),old=c.cells.get(u);if(old===k)return;c.bins.get(old)?.delete(u);insert(c,u);}
 function grid(m){const c=contexts.get(m);return c?.tick===m.tickNo?c:build(m);}
 function near(c,p,r){
  const rows=[];for(let x=Math.floor((p.x-r)/CELL);x<=Math.floor((p.x+r)/CELL);x++)for(let z=Math.floor((p.z-r)/CELL);z<=Math.floor((p.z+r)/CELL);z++){
   const bin=c.bins.get(x+','+z);if(bin)for(const u of bin)if(u!==p&&body(u))rows.push(u);
  }return rows;
 }
 const movable=(m,u)=>body(u)&&!(u.stun>0||u.root23>0)&&!((m.c.training176||m.c.devSandbox)&&m.trainingState176?.controls?.minions===false)&&m.nav.walkClear24(u.x,u.z);
 function clearSegment(p,q,neighbors){
  const dx=q.x-p.x,dz=q.z-p.z,dd=dx*dx+dz*dz;
  for(const u of neighbors){
   const sx=p.x-u.x,sz=p.z-u.z,r=radius(p)+radius(u),minimum=Math.min(r*r,sx*sx+sz*sz)-EPS;
   const t=dd>0?Math.max(0,Math.min(1,((u.x-p.x)*dx+(u.z-p.z)*dz)/dd)):0;
   const x=p.x+dx*t-u.x,z=p.z+dz*t-u.z;if(x*x+z*z<minimum)return false;
  }return true;
 }
 P.add=function(...args){const u=O.add.apply(this,args);if(u?.kind==='minion')u.bodyRadius189=radius(u);contexts.delete(this);return u;};
 P.minionReach193=function(p,target){return attackReach193(p,target);};
 P.minionFriendlyBlocked192=function(p,target){
  const d=Math.hypot(p.x-target.x,p.z-target.z),travel=Math.max(0,d-Math.max(0,attackReach193(p,target,-.02)));
  const q={x:p.x+(target.x-p.x)*travel/(d||1),z:p.z+(target.z-p.z)*travel/(d||1)};
  return near(grid(this),p,travel+MAX_RADIUS+radius(p)).some(u=>u.team===p.team&&!clearSegment(p,q,[u]));
 };
 P.selectMinionTarget192=function(p,list,current,rank){
  if(!list.length){pursuits192.delete(p);return null;}
  const distance=u=>Math.hypot(p.x-u.x,p.z-u.z),inRange=u=>this.minionAttackDistance193(p,u)<=attackReach193(p,u);
  const choose=u=>{if(pursuits192.get(p)?.id!==u.id)pursuits192.set(p,{id:u.id,at:this.t,distance:distance(u),stall:0,nextScan:this.t+.2});return u;};
  // Stability applies to opponents we can actually hit, not an unreachable lock.
  const hittable=list.find(inRange);
  if(current&&inRange(current)&&(current.kind==='tower'||!hittable||rank(current)===rank(hittable)))return choose(current);
  if(hittable)return choose(hittable);
  const detour=detours193.get(p);if(current&&detour?.id===current.id&&detour.path&&this.t<detour.expires)return current;
  // Range/death checks stay immediate; crowded route scoring is bounded to 5 Hz.
  const cached=pursuits192.get(p);if(current&&cached?.id===current.id&&this.t<cached.nextScan)return current;
  if(cached)cached.nextScan=this.t+.2;
  const candidates=[...list.filter(u=>rank(u)===rank(list[0])).slice(0,8),...list.filter(u=>rank(u)!==rank(list[0])).slice(0,8)];
  if(current&&!candidates.includes(current))candidates.push(current);
  const sense=Math.max(...candidates.map(distance)),neighbors=near(grid(this),p,sense+MAX_RADIUS+radius(p));
  const scores=new Map();
  for(const target of candidates){
   const d=distance(target),travel=Math.max(0,d-Math.max(0,attackReach193(p,target,-.02))),q={x:p.x+(target.x-p.x)*travel/(d||1),z:p.z+(target.z-p.z)*travel/(d||1)};
   let blocked=this.nav.walkLine24(p,q)?0:100;
   for(const u of neighbors)if(u!==target&&!clearSegment(p,q,[u]))blocked++;
   scores.set(target,blocked);
  }
  const clear=candidates.find(u=>scores.get(u)===0);
  if(clear){
   if(current&&rank(current)===rank(clear)&&scores.get(current)===0&&distance(current)<=distance(clear)+1)return choose(current);
   return choose(clear);
  }
  // A short lateral sidestep is useful progress, but never hold a stalled target
  // forever when a less obstructed enemy is available.
  if(current&&scores.has(current)){
   const state=pursuits192.get(p),d=distance(current);
   if(state?.id===current.id){const elapsed=Math.min(.5,Math.max(0,this.t-state.at));state.stall=d<state.distance-.015?0:state.stall+elapsed;state.at=this.t;state.distance=d;if(state.stall<.6)return current;}
  }
  candidates.sort((a,b)=>scores.get(a)-scores.get(b)||rank(a)-rank(b)||distance(a)-distance(b)||order(a,b));
  return choose(candidates[0]);
 };
 P.rangedSpacing190=function(p,target,dt){
  if(!body(p)||!(p.role==='ranged'||p.ranged===true)||!target?.alive||!Number.isFinite(p.range)||p.range<=4)return false;
  const distance=Math.hypot(p.x-target.x,p.z-target.z),attackDistance=this.minionAttackDistance193(p,target),margin=Math.min(.35,p.range*.04),standOff=p.range-margin+Math.max(0,distance-attackDistance);
  // Never kite backwards: acquire the range edge on approach, then hold and fire.
  if(attackDistance<=p.range+1e-8)return false;
  if(this.attackMovementLocked153?.(p))return false;
  // Travel only to the range edge, never to the target's center or away from it.
  const dx=distance>EPS?(p.x-target.x)/distance:p.team==='A'?-1:1,dz=distance>EPS?(p.z-target.z)/distance:0;
  const x=p.x,z=p.z;this.move(p,target.x+dx*standOff,target.z+dz*standOff,dt);
  // Out-of-range units wait or pursue; there is no retreat state.
  return Math.hypot(p.x-x,p.z-z)>EPS||distance>p.range+1e-8;
 };
 function planDetour193(m,p,target,neighbors,state){
  let budget=planning193.get(m);if(budget?.tick!==m.tickNo)planning193.set(m,budget={tick:m.tickNo,left:2});
  if(budget.left<=0)return false;budget.left--;state.retryAt=m.t+.6;
  const ox=p.x,oz=p.z,d=Math.hypot(target.x-ox,target.z-oz)||1,fx=(target.x-ox)/d,fz=(target.z-oz)/d,sx=-fz,sz=fx;
  const step=1,forward=Math.ceil(Math.min(22,d+4)),lateral=12,reach=(p.role==='ranged'||p.ranged===true)?p.range-.15:attackReach193(p,target,.04);
  const back=Math.min(1,radius(p)*.5),point=(i,j)=>({x:ox+(fx*i+sx*j)*step,z:oz+(fz*i+sz*j)*step});
  const anchor=state.anchor||(state.anchor={x:ox,z:oz,fx,fz});
  const allowed=q=>(q.x-anchor.x)*anchor.fx+(q.z-anchor.z)*anchor.fz>=-back-EPS;
  const legal=(a,b)=>allowed(b)&&m.nav.walkLine24(a,b)&&clearSegment(a,b,neighbors);
  const base=target.kind==='base',contactDistance=q=>m.minionAttackDistance193({...p,x:q.x,z:q.z},target);
  const heuristic=q=>Math.max(0,(base?Math.hypot(q.x-target.x,q.z-target.z)-(m.baseFootprint193(target)?.radius||0):Math.hypot(q.x-target.x,q.z-target.z))-reach);
  const start={i:0,j:0,x:ox,z:oz,g:0,f:heuristic(p),previous:null},open=[start],nodes=new Map([['0,0',start]]),closed=new Set();
  // Bounded, deterministic local A*: find a free attack position around the
  // whole crowd, including a brief sideways/backwards step out of a wedge.
  for(let expanded=0;open.length&&expanded<240;expanded++){
   let best=0;for(let i=1;i<open.length;i++)if(open[i].f<open[best].f-EPS)best=i;
   const at=open.splice(best,1)[0],key=at.i+','+at.j;if(closed.has(key)){expanded--;continue;}closed.add(key);
   const td=Math.hypot(at.x-target.x,at.z-target.z),goal={x:target.x+(at.x-target.x)/td*reach,z:target.z+(at.z-target.z)/td*reach};
   if(base?contactDistance(at)<=reach:td<=reach||td<=reach+2&&legal(at,goal)){
    const path=[];let n=at;while(n.previous){path.push({x:n.x,z:n.z});n=n.previous;}path.reverse();if(!base&&td>reach)path.push(goal);
    if(!path.length)return false;state.path=path;state.index=0;state.goal={x:target.x,z:target.z};state.expires=m.t+Math.min(5,2+at.g/Math.max(1,p.speed||5));return true;
   }
   for(const [di,dj] of [[1,0],[1,1],[1,-1],[0,1],[0,-1],[-1,1],[-1,-1],[-1,0]]){
    const i=at.i+di,j=at.j+dj,k=i+','+j;if(i< -1||i>forward||Math.abs(j)>lateral||closed.has(k))continue;
    const q=point(i,j),g=at.g+Math.hypot(di,dj);let node=nodes.get(k);if(node&&node.g<=g+EPS||!legal(at,q))continue;
    if(!node){node={i,j,...q};nodes.set(k,node);open.push(node);}Object.assign(node,{g,f:g+heuristic(q),previous:at});
   }
  }return false;
 }
 function followDetour193(m,c,p,target,state,step,dt,speed){
  if(!state.path)return null;
  if(m.t>state.expires||Math.hypot(target.x-state.goal.x,target.z-state.goal.z)>1){state.path=null;state.retryAt=m.t;return null;}
  while(state.index<state.path.length&&Math.hypot(p.x-state.path[state.index].x,p.z-state.path[state.index].z)<.06)state.index++;
  const next=state.path[state.index];if(!next){state.path=null;state.retryAt=m.t;return null;}
  const d=Math.hypot(next.x-p.x,next.z-p.z),n=Math.min(step,d),q={x:p.x+(next.x-p.x)/d*n,z:p.z+(next.z-p.z)/d*n};
  if(!m.nav.walkLine24(p,q)||!clearSegment(p,q,near(c,p,n+radius(p)+MAX_RADIUS))){state.path=null;state.retryAt=m.t+.15;return false;}
  const result=O.move.call(m,p,next.x,next.z,dt,speed);update(c,p);return result;
 }
 P.move=function(p,tx,tz,dt,speed=p?.speed||7){
  if(!body(p))return O.move.call(this,p,tx,tz,dt,speed);
  if(!Number.isFinite(dt)||dt<=0||!movable(this,p)||this.attackMovementLocked153?.(p))return false;
  const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(!Number.isFinite(d)||d<.02)return false;
  const rate=Math.max(0,speed)*(p.buffs?.sprint23?1.15:1)*Math.max(0,p.slow>0?1-(p.slowPct23??.4):1);
  const step=Math.max(0,Math.min(d,rate*dt)-(p.walkTick24===this.tickNo?(p.walkUsed24||0):0));if(step<=0)return false;
  const c=grid(this),neighbors=near(c,p,step+radius(p)+MAX_RADIUS);
  const target=p.target&&this.units.find(u=>u.id===p.target&&u.alive),contact=target&&this.minionAttackDistance193(p,target)<=attackReach193(p,target)+.42;
  if(target&&target.team!==p.team&&this.minionAttackDistance193(p,target)>attackReach193(p,target)&&(this.nav.walkLine24(p,target)||target.kind==='base')){
   const distance=Math.hypot(p.x-target.x,p.z-target.z);let state=detours193.get(p);
   if(state?.id!==target.id)detours193.set(p,state={id:target.id,path:null,retryAt:0,stall:0,lastDistance:distance,lastTime:this.t,lastTick:this.tickNo});
   if(state.lastTick!==this.tickNo){state.stall=distance<state.lastDistance-.015?0:state.stall+Math.min(.1,Math.max(0,this.t-state.lastTime));state.lastDistance=distance;state.lastTime=this.t;state.lastTick=this.tickNo;}
   const active=followDetour193(this,c,p,target,state,step,dt,speed);if(active!==null)return active;
   const routeNeighbors=near(c,p,Math.min(24,distance)+radius(p)+MAX_RADIUS),reach=attackReach193(p,target,.04),travel=Math.max(0,distance-reach),approach={x:p.x+(target.x-p.x)/distance*travel,z:p.z+(target.z-p.z)/distance*travel};
   const blockers=routeNeighbors.filter(u=>u.team===p.team&&!clearSegment(p,approach,[u]));
   if(blockers.length>=2||blockers.length&&state.stall>=.2||target.kind==='base'&&state.stall>=.2){
    if(this.t>=state.retryAt&&planDetour193(this,p,target,routeNeighbors,state)){const walked=followDetour193(this,c,p,target,state,step,dt,speed);if(walked!==null)return walked;}
    // Do not enter a multi-body pocket while waiting for a planning slot.
    if(blockers.length>=2)return false;
   }
  }else detours193.delete(p);
  // Stop on the contact ring instead of testing a full step that would overshoot
  // a large body and then rejecting every direction forever.
  const stopRange=(p.role==='ranged'||p.ranged===true)?p.range-.15:target?attackReach193(p,target,.04):0;
  const walkStep=target?Math.min(step,Math.max(0,Math.hypot(p.x-target.x,p.z-target.z)-stopRange)):step;
  if(walkStep<=EPS)return false;
  // Once combat ends, collision avoidance must not choose a backwards diagonal
  // merely because it is perpendicular to a nearby, off-center lane waypoint.
  const march=!target&&this.laneForward194?.(p);
  // Slide around a blocker within the existing walking budget, without adding speed.
  const angles=[0,Math.PI/8,-Math.PI/8,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2];
  // Include exact lane tangents: coarse steering angles can otherwise reject
  // every sideways escape beside a wall on a slightly diagonal lane segment.
  if(march){const relative=Math.atan2(march.z,march.x)-Math.atan2(dz,dx);angles.push(relative+Math.PI/2,relative-Math.PI/2,relative);}
  for(const angle of angles){
   const cs=Math.cos(angle),sn=Math.sin(angle),vx=(dx*cs-dz*sn)/d,vz=(dx*sn+dz*cs)/d,q={x:p.x+vx*walkStep,z:p.z+vz*walkStep};
   if(march&&vx*march.x+vz*march.z<-EPS)continue;
   // At the contact edge, wait rather than orbit sideways around the opponent.
   if(contact&&Math.hypot(q.x-target.x,q.z-target.z)>=Math.hypot(p.x-target.x,p.z-target.z)-EPS)continue;
   if(!this.nav.walkLine24(p,q)||!clearSegment(p,q,neighbors))continue;
   const used=p.walkTick24===this.tickNo?(p.walkUsed24||0):0,result=O.move.call(this,p,p.x+vx*(walkStep+used),p.z+vz*(walkStep+used),dt,speed);update(c,p);return result;
  }return false;
 };
 function push(m,c,u,dx,dz,amount,budgets,soft){
  const n=Math.min(amount,budgets.get(u)||0);if(n<=EPS)return 0;
  // A planned sidestep already respects hard bodies. Comfort separation must
  // not push it away from each waypoint and cancel the same step every tick.
  const detour=soft&&detours193.get(u);if(detour?.path&&m.t<detour.expires)return 0;
  const enemy=u.target&&m.units.find(v=>v.id===u.target&&v.alive),target=soft&&enemy;
  // Personal space must not make engaged minions back off or shuffle mid-attack.
  if(target&&m.minionAttackDistance193(u,target)<=attackReach193(u,target))return 0;
  // Hard overlap correction is not an exception to post-combat forward motion.
  // Move the front unit or separate laterally instead of pushing the rear back.
  const forward=target?{x:target.x-u.x,z:target.z-u.z}:!enemy?m.laneForward194?.(u):null;
  if(forward){const tx=forward.x,tz=forward.z,d=Math.hypot(tx,tz),away=(dx*tx+dz*tz)/(d||1);if(away<0){dx-=away*tx/(d||1);dz-=away*tz/(d||1);}const len=Math.hypot(dx,dz);if(len<=EPS)return 0;dx/=len;dz/=len;}
  const neighbors=soft?near(c,u,n+radius(u)+MAX_RADIUS):null;
  for(const scale of [1,.5,.25]){
   const x=dx*n*scale,z=dz*n*scale;
   for(const q of [{x:u.x+x,z:u.z+z},{x:u.x+x,z:u.z},{x:u.x,z:u.z+z}]){
    const length=Math.hypot(q.x-u.x,q.z-u.z);if(length<=EPS||!m.nav.walkLine24(u,q)||(soft&&!clearSegment(u,q,neighbors)))continue;
    // Keep the complete movement + separation step outside sharp wall corners.
    const origin=tickStarts198.get(m)?.get(u);if(origin&&m.nav.walkClear24(origin.x,origin.z)&&!m.nav.walkLine24(origin,q))continue;
    if(forward&&(q.x-u.x)*forward.x+(q.z-u.z)*forward.z<-EPS)continue;
    u.x=q.x;u.z=q.z;budgets.set(u,Math.max(0,(budgets.get(u)||0)-length));update(c,u);
    if(u.anim!=='attack'&&!m.attackMovementLocked153?.(u)){u.anim='move';u.animUntil=0;}
    return length;
   }
  }return 0;
 }
 P.separateMinions189=function(dt=.05){
  if(!Number.isFinite(dt)||dt<=0)return;
  let c=build(this);const budgets=new Map(c.rows.map(u=>[u,movable(this,u)?PUSH_SPEED*Math.min(.1,dt):0]));
  for(let pass=0;pass<PASSES;pass++){
   let changed=false;
   for(const a of c.rows)for(const b of near(c,a,a.bodyRadius189+MAX_RADIUS+ALLY_GAP)){
    if(order(a,b)>=0)continue;
    const ba=budgets.get(a)||0,bb=budgets.get(b)||0;if(ba+bb<=EPS)continue;
    let dx=a.x-b.x,dz=a.z-b.z;const hard=a.bodyRadius189+b.bodyRadius189,sum=hard+(a.team===b.team?ALLY_GAP:0);if(dx*dx+dz*dz>=(sum-EPS)*(sum-EPS))continue;
    let d=Math.hypot(dx,dz),overlap=sum-d;
    const soft=d>=hard-EPS;
    // Soft spacing yields to walls and opposing bodies rather than breaking combat.
    if(!soft)overlap=hard-d;
    if(d<EPS){let hash=2166136261;for(const ch of String(a.id)+':'+String(b.id))hash=Math.imul(hash^ch.charCodeAt(0),16777619);const angle=(hash>>>0)/4294967296*Math.PI*2;dx=Math.cos(angle);dz=Math.sin(angle);d=1;}
    dx/=d;dz/=d;
    const share=Math.min(ba,bb>EPS?overlap/2:overlap),moved=push(this,c,a,dx,dz,share,budgets,soft);
    const movedB=push(this,c,b,-dx,-dz,Math.min(bb,overlap-moved),budgets,soft);
    if(moved+movedB>EPS)changed=true;
   }
   if(!changed||!c.rows.some(u=>(budgets.get(u)||0)>EPS))break;
  }
 };
 P.tick=function(...args){const before=this.t;tickStarts198.set(this,new Map(this.units.filter(body).map(u=>[u,{x:u.x,z:u.z}])));try{const result=O.tick.apply(this,args);if(this.t>before&&!this.result)this.separateMinions189(this.t-before);return result;}finally{tickStarts198.delete(this);}};
 P.snapshot=function(...args){const out=O.snapshot.apply(this,args);for(const row of out.units)if(row.kind==='minion')row.bodyRadius189=radius(row);return out;};
 module.exports.MinionBodies189=Object.freeze({version:'2.0.1-compact-lane-bodies-1',normalRadius:1.7,siegeRadius:1.85,maxRadius:MAX_RADIUS,allyGap:ALLY_GAP,separationSpeed:PUSH_SPEED,inspectDetour(p){const s=detours193.get(p);return s?{target:s.id,index:s.index,path:s.path?.map(q=>({...q}))||null,retryAt:s.retryAt,expires:s.expires,stall:s.stall,anchor:s.anchor?{...s.anchor}:null}:null;}});
})(Match);
/* MINION_BODIES189_END */

/* LANE_NAVIGATION176_BEGIN */
(function installLaneNavigation176(Match,Navigator){
 'use strict';
 const P=Match.prototype,N=Navigator.prototype,O={add:P.add,move:P.move,minionTick:P.minionTick170,setArena:N.setArena160};
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z),laneUnit=p=>p?.kind==='minion'&&p.route?.length>1;
 const states=new WeakMap(),version='1.9.5-forward-lane-path-1';
 function state(p){let s=states.get(p);if(!s)states.set(p,s={plan:null,safe:null,stall:0,retryAt:0});return s;}
 function signature(map){
  let h=2166136261;const mix=n=>{h=Math.imul(h^(n|0),16777619);};
  mix((map?.halfX||0)*10000);const walls=map?.walls23||[];mix(walls.length);
  for(const w of walls){mix(w.collision===false?1:0);mix(w.blocking28===false?1:0);mix(w.points?.length||0);for(const p of w.points||[]){mix(Math.round(p.x*1e6));mix(Math.round(p.z*1e6));}}
  return h>>>0;
 }
 // Geometry edits invalidate the grid-edge cache as well as per-unit plans.
 // A running match checks its mutable map twice a second, once for all minions.
 N.setArena160=function(map){const r=O.setArena.call(this,map);this.laneRevision176=(this.laneRevision176||0)+1;this.arenaSearch160=null;this.laneMapSignature176=signature(map);this.laneMap176=map;return r;};
 N.syncLaneGeometry176=function(map,time=0){
  if(!this.arenaWalls160)return;
  if(this.laneMap176===map&&time<(this.laneGeometryAt176??-Infinity))return;
  this.laneGeometryAt176=time+.5;const sig=signature(map);
  if(this.laneMap176!==map||this.laneMapSignature176!==sig)this.setArena160(map);
 };
 function candidates(nav,p){
  const out=[],seen=new Set(),put=q=>{if(!finite(q)||!nav.walkClear24(q.x,q.z))return;const key=Math.round(q.x*1000)+','+Math.round(q.z*1000);if(seen.has(key))return;seen.add(key);out.push({x:q.x,z:q.z,d:D(p,q)});};
  put(nav.resolve(p.x,p.z));
  if(nav.arenaWalls160)for(const w of nav.arenaBins160.get(Math.floor(p.x/6)+','+Math.floor(p.z/6))||[])for(let i=0;i<w.points.length;i++){
   const a=w.points[i],b=w.points[(i+1)%w.points.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<1e-8)continue;
   const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(len*len))),x=a.x+dx*t,z=a.z+dz*t;
   for(const sign of [-1,1])put({x:x-dz/len*.8*sign,z:z+dx/len*.8*sign});
  }
  out.sort((a,b)=>a.d-b.d);return out.slice(0,24);
 }
 function reachable(nav,from,to){if(D(from,to)<.02||nav.walkLine24(from,to))return [to];return nav.path(from,to);}
 function makePlan(nav,from,raw){
  const clear=nav.walkClear24(raw.x,raw.z),choices=clear?[raw]:candidates(nav,raw);
  for(const goal of choices){const path=reachable(nav,from,goal);if(path.length)return {goal:{x:goal.x,z:goal.z},path:path.map(p=>({x:p.x,z:p.z})),index:0,projected:!clear};}
  return null;
 }
 function clearPlan194(p,s){s.plan=null;s.raw=null;s.stall=0;s.retryAt=0;s.failed=false;s.skipChecked=false;p.path=null;}
 function advanceProgress194(m,p,s){
  const route=p.route,choices=[];
  // Project onto the remaining lane, not the unit's old pre-combat destination.
  // The index can only increase; no spawn order or formation slot is restored.
  for(let i=p.routeIndex-1;i<route.length-1;i++){
   const a=route[i],b=route[i+1],dx=b.x-a.x,dz=b.z-a.z,dd=dx*dx+dz*dz;if(dd<1e-8)continue;
   const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/dd)),q={x:a.x+dx*t,z:a.z+dz*t};
   choices.push({i,t,q,d2:(p.x-q.x)**2+(p.z-q.z)**2});
  }
  choices.sort((a,b)=>a.d2-b.d2||a.i-b.i);
  const closest=choices.find(v=>m.nav.walkClear24(v.q.x,v.q.z)&&m.nav.walkLine24(p,v.q));
  if(!closest)return;
  const index=Math.min(route.length-1,closest.i+1+(closest.t>=1-1e-6?1:0));
  if(index>p.routeIndex){p.routeIndex=index;clearPlan194(p,s);}
 }
 function onward(nav,p){
  const route=p.route,start=Math.max(1,Math.min(route.length-1,p.routeIndex||1)),out=[];
  for(let i=start;i<route.length&&out.length<3;i++)if(nav.walkClear24(route[i].x,route[i].z))out.push(route[i]);
  if(!out.length)for(let i=start;i<route.length&&out.length<3;i++)out.push(nav.resolve(route[i].x,route[i].z));
  return out;
 }
 function recover(m,p,spawn=false){
  const nav=m.nav,s=state(p);if(nav.walkClear24(p.x,p.z)){s.safe={x:p.x,z:p.z};return true;}
  if(!finite(p)||m.t<s.recoveryAt)return false;s.recoveryAt=m.t+.75;
  const origin={x:p.x,z:p.z},choices=candidates(nav,origin),anchors=onward(nav,p);
  // A recent legal position is the best recovery side after external displacement.
  if(!spawn&&finite(s.safe)&&D(origin,s.safe)<=12&&nav.walkClear24(s.safe.x,s.safe.z))choices.unshift({...s.safe});
  let q=null;for(const at of choices){if(!anchors.length||anchors.some(goal=>reachable(nav,at,goal).length)){q=at;break;}}
  if(!q)return false;
  p.x=q.x;p.z=q.z;s.safe={x:q.x,z:q.z};s.plan=null;s.stall=0;s.retryAt=0;p.path=null;
  if(!spawn)m.emit({type:'laneRecovery176',from:p.id,team:p.team,reason:'insideCollision',ox:origin.x,oz:origin.z,x:q.x,z:q.z});
  return true;
 }
 P.add=function(o){
  if(laneUnit(o)&&this.nav){this.nav.syncLaneGeometry176(this.map,this.t||0);recover(this,o,true);}
  return O.add.call(this,o);
 };
 P.minionTick170=function(p,dt){
  if(laneUnit(p)){if(p.target)state(p).combat194=true;this.nav.syncLaneGeometry176(this.map,this.t);if(!recover(this,p))return;}
  const result=O.minionTick.call(this,p,dt);
  if(laneUnit(p)&&p.target)state(p).combat194=true;return result;
 };
 P.laneForward194=function(p){
  if(!laneUnit(p))return null;const route=p.route,i=Math.max(1,Math.min(route.length-1,p.routeIndex||1)),a=route[i-1],b=route[i],d=D(a,b);
  return d>1e-8?{x:(b.x-a.x)/d,z:(b.z-a.z)/d}:null;
 };
 // Only lane minions use this path adapter. Operator walks, teleports and dashes
 // retain their existing movement rules and collision radius.
 P.move=function(p,tx,tz,dt,speed){
  if(!laneUnit(p))return O.move.call(this,p,tx,tz,dt,speed);
  if(!p.alive||p.stun>0||p.root23>0||!Number.isFinite(dt)||dt<=0)return false;
  this.nav.syncLaneGeometry176(this.map,this.t);if(!recover(this,p))return false;
  const s=state(p),raw={x:tx,z:tz},revision=this.nav.laneRevision176||0;
  if(!finite(raw))return false;
  // Combat goals change every tick. A clear chase must use today's target,
  // not a cached waypoint up to two units behind a moving opponent.
  if(p.target&&this.nav.walkLine24(p,raw)){
   s.plan=null;s.raw=null;s.stall=0;s.retryAt=0;s.failed=false;
   const result=O.move.call(this,p,raw.x,raw.z,dt,speed);
   if(this.nav.walkClear24(p.x,p.z))s.safe={x:p.x,z:p.z};return result;
  }
  const changed=!s.raw||D(s.raw,raw)>2||s.revision!==revision||s.route!==p.route||s.routeIndex!==p.routeIndex;
  if(changed){s.raw=raw;s.revision=revision;s.route=p.route;s.routeIndex=p.routeIndex;s.plan=null;s.stall=0;s.retryAt=0;s.failed=false;}
  if(!s.plan){if(this.t<s.retryAt)return false;s.plan=makePlan(this.nav,p,raw);s.retryAt=this.t+.75;s.failed=!s.plan;s.skipChecked=false;if(!s.plan)return false;}
  const plan=s.plan;
  while(plan.index<plan.path.length-1&&D(p,plan.path[plan.index])<.15)plan.index++;
  // Separation/steering can carry a unit past a cached grid node without ever
  // entering its tiny arrival radius. Continue to the furthest visible node
  // instead of walking back to touch that obsolete node. Visibility is against
  // terrain only; ordinary body avoidance still applies to the actual step.
  for(let i=plan.path.length-1;i>plan.index;i--)if(this.nav.walkLine24(p,plan.path[i])){plan.index=i;break;}
  const dest=plan.path[plan.index]||plan.goal,before={x:p.x,z:p.z},distance=D(p,plan.goal),out=O.move.call(this,p,dest.x,dest.z,dt,speed);
  if(this.nav.walkClear24(p.x,p.z))s.safe={x:p.x,z:p.z};
  const movement=D(before,p);
  // A clear unit never gets projected or snapped. Failure only invalidates its
  // plan; the next attempt still walks through normal collision and tick budget.
  if(movement<.001&&distance>.2)s.stall+=dt;else s.stall=0;
  if(s.stall>=.6){s.plan=null;s.stall=0;s.retryAt=this.t;s.failed=false;}
  return out;
 };
/* LANE_ENDPOINT193_BEGIN */
 const baseFootprints193=new WeakMap(),MAX_BASE_RADIUS193=10;
 function baseFootprint193(m,u){
  const nav=m.nav;if(!nav.arenaWalls160||!u||u.kind!=='base')return null;
  let cache=baseFootprints193.get(nav);if(!cache)baseFootprints193.set(nav,cache=new Map());
  const old=cache.get(u.id),revision=nav.laneRevision176||0;
  if(old&&old.x===u.x&&old.z===u.z&&old.revision===revision)return old.footprint;
  const candidates=[];
  for(const wall of nav.arenaWalls160){
   if(!wall.points?.length)continue;
   let radius=0,area=0;for(let i=0;i<wall.points.length;i++){const a=wall.points[i],b=wall.points[(i+1)%wall.points.length];radius=Math.max(radius,D(a,u));area+=a.x*b.z-b.x*a.z;}
   // A nexus-sized closed collision component is a hit footprint. A whole
   // highground perimeter or outer wall may contain the nexus but is not one.
   if(radius>MAX_BASE_RADIUS193||Math.abs(area)<1||!Arena160.inside(u,wall.points))continue;
   candidates.push({wall,radius,area:Math.abs(area)/2});
  }
  candidates.sort((a,b)=>a.area-b.area||a.radius-b.radius);
  const footprint=candidates[0]||null;cache.set(u.id,{x:u.x,z:u.z,revision,footprint});return footprint;
 }
 P.baseFootprint193=function(u){const f=baseFootprint193(this,u);return f?{id:f.wall.id,radius:f.radius,area:f.area,maxRadius:MAX_BASE_RADIUS193}:null;};
 P.minionAttackDistance193=function(p,u){
  const ordinary=D(p,u);if(p?.kind!=='minion'||u?.kind!=='base'||p.team===u.team)return ordinary;
  const f=baseFootprint193(this,u);if(!f)return ordinary;
  const choices=[];for(let i=0;i<f.wall.points.length;i++){const a=f.wall.points[i],b=f.wall.points[(i+1)%f.wall.points.length],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1))),q={x:a.x+t*dx,z:a.z+t*dz},distance=D(p,q);if(distance<ordinary&&distance>.001)choices.push({q,distance});}
  choices.sort((a,b)=>a.distance-b.distance);
  for(const c of choices){const contact={x:c.q.x+(p.x-c.q.x)/c.distance*.66,z:c.q.z+(p.z-c.q.z)/c.distance*.66};if(this.nav.walkClear24(contact.x,contact.z)&&this.nav.walkLine24(p,contact))return c.distance;}
  return Infinity;
 };
 function laneEndpoint193(m,p,s,raw){
  const last=p.route.length-1,done=s.terminal193;
  if(p.routeIndex!==last){s.terminal193=null;return raw;}
  // Keep the completed checkpoint across ordinary attack/chase interruptions,
  // but invalidate it when an editor replaces or moves that lane endpoint.
  const remembered=done&&done.route===p.route&&done.index===last&&D(done.endpoint,raw)<.001;
  const projected=s.raw&&D(s.raw,raw)<.001&&s.plan?.projected&&D(p,s.plan.goal)<.2;
  const prev=p.route[last-1],passed=prev&&(p.x-raw.x)*(raw.x-prev.x)+(p.z-raw.z)*(raw.z-prev.z)>=0&&m.nav.walkLine24(p,raw);
  if(!remembered&&D(p,raw)>=2&&!projected&&!passed)return raw;
  const base=m.units.find(u=>u.alive&&u.kind==='base'&&u.team!==p.team&&u.team!=='N');
  if(!base)return raw;
  s.terminal193={route:p.route,index:last,endpoint:{x:raw.x,z:raw.z}};
  return {x:base.x,z:base.z};
 }
 module.exports.LaneNavigation193=Object.freeze({version:'1.9.3-lane-endpoint-1',completedLaneObjective:'enemy-base',usesExistingCollision:true,baseContact:'bounded-small-containing-collision',maxBaseRadius:MAX_BASE_RADIUS193});
/* LANE_ENDPOINT193_END */
 P.laneAdvance176=function(p,dt){
  const route=p.route;if(!route?.length)return;
  p.routeIndex=Math.max(1,Math.min(route.length-1,Number.isInteger(p.routeIndex)?p.routeIndex:1));
  const s=state(p);
  if(s.combat194){clearPlan194(p,s);s.combat194=false;}
  advanceProgress194(this,p,s);
  while(p.routeIndex<route.length-1){const raw=route[p.routeIndex],same=s.raw&&D(s.raw,raw)<.001&&s.revision===(this.nav.laneRevision176||0),projected=same&&s.plan?.projected&&D(p,s.plan.goal)<.2;
   if(D(p,raw)>=2&&!projected)break;p.routeIndex++;s.plan=null;s.raw=null;s.retryAt=0;
  }
  const raw=route[p.routeIndex]||route[route.length-1];
  let goal=laneEndpoint193(this,p,s,raw);
  if(!s.terminal193&&p.routeIndex===route.length-1){
   const prev=route[route.length-2],dx=goal.x-prev.x,dz=goal.z-prev.z;
   if((p.x-goal.x)*dx+(p.z-goal.z)*dz>=0){if(p.anim==='move'&&!this.attackMovementLocked153?.(p)){p.anim='idle';p.animUntil=0;}return;}
  }
  this.move(p,goal.x,goal.z,dt);
  // An entirely unreachable edited waypoint can be omitted only after finding
  // a real path to a later waypoint; no position is assigned in this branch.
  if(!s.plan&&s.failed&&!s.skipChecked&&s.raw&&D(s.raw,goal)<.001){s.skipChecked=true;
   for(let i=p.routeIndex+1;i<route.length;i++){const plan=makePlan(this.nav,p,route[i]);if(!plan)continue;p.routeIndex=i;s.routeIndex=i;s.raw={x:route[i].x,z:route[i].z};s.plan=plan;s.retryAt=0;s.stall=0;s.failed=false;break;}
  }
 };
 module.exports.LaneNavigation176=Object.freeze({version,geometryCheckInterval:.5,recoveryOnlyInsideCollision:true});
})(Match,Navigator);
/* LANE_NAVIGATION176_END */


/* TRAINING176_AUTHORITY */
(function installTraining176(Match, SYSTEMS, FOUNTAIN18) {
  const P = Match.prototype;
  if (P.trainingInstalled176) return;
  Object.defineProperty(P, 'trainingInstalled176', { value: true });
  const old = {};
  for (const k of ['intent', 'tick', 'snapshot', 'damage', 'heal', 'stats', 'base149k', 'baseRange149k', 'ai', 'attack', 'skill', 'summon', 'move', 'navigate', 'purchase', 'credit', 'costAward100', 'coinReward159F', 'supportQuest160', 'structureTargetValid154', 'spawnWave', 'deployCost147', 'departHarvester171', 'costWave100', 'buyHarvesterAi171', 'neutralTick170', 'neutralTick163', 'add', 'levelUp']) old[k] = P[k];
  const GOLD_MAX = 1000000, DUMMY_MAX = 12, HISTORY_MAX = 32, IDLE_SECONDS = 2;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const dummy = u => u?.trainingDummy176 === true;
  const neutral = u => u?.team === 'N' && ['camp', 'crab'].includes(u.kind);
  const state = m => m.trainingState176 || (m.trainingState176 = {
    controls: { ai: true, minions: true, jungle: true },
    history: {}, playerStats: {}, dummyStats: {}, overflowXP: {}, sequence: 0,
    disabledJungle: {}, waveRemaining: null
  });
  const allowed = m => m.c.devSandbox === true || (m.c.training176 === true && m.c.devSandbox !== false);
  const pausedAI = (m, p) => allowed(m) && state(m).controls.ai === false && p?.bot && !dummy(p);
  const actorOf = (m, p) => {
    const seen = new Set(); let u = p;
    while (u && !seen.has(u.id)) {
      seen.add(u.id); const hero = m.players.find(q => q.id === u.id); if (hero) return hero;
      const id = u.owner || u.sourceId; if (!id) break;
      u = m.units.find(q => q.id === id && q.team === p.team);
    }
    return null;
  };
  function progress(p) {
    let xp = Math.max(0, p.xp || 0);
    for (let l = 1; l < p.level; l++) xp += SYSTEMS.xpNeed(l);
    return xp;
  }
  function ranks(p, restore) {
    const cap = Math.min(5, Math.floor((p.level + 1) / 2)), skillCap193 = Math.min(5, Math.floor((p.level+1)/2));
    const ult = p.level >= 16 ? 3 : p.level >= 11 ? 2 : p.level >= 6 ? 1 : 0;
    p.skillLv = [0, 1, 2].map(i => clamp(Math.trunc(Math.max(p.skillLv?.[i] || 0, restore?.skills?.[i] || 0)), 0, i === 2 ? ult : skillCap193));
    p.passiveLv = clamp(Math.trunc(Math.max(p.passiveLv || 0, restore?.passive || 0)), 0, cap);
    let spent = p.skillLv.reduce((n, v) => n + v, 0) + p.passiveLv;
    // Stable priority preserves Q and E before R and the extra innate rank.
    while (spent > p.level) {
      if (p.passiveLv) p.passiveLv--;
      else if (p.skillLv[2]) p.skillLv[2]--;
      else if (p.skillLv[1]) p.skillLv[1]--;
      else p.skillLv[0]--;
      spent--;
    }
    p.points = p.level - spent;
    for (let i = 0; i < 3; i++) if (!p.skillLv[i]) p.skillCd[i] = 0;
  }
  function recalc(m, p, hp, mp, oldMaxHp, oldMaxMp) {
    m.stats(p);
    p.hp = p.alive ? clamp(hp + p.maxHp - oldMaxHp, 1, p.maxHp) : 0;
    p.mp = clamp(mp + p.maxMp - oldMaxMp, 0, p.maxMp);
  }
  function setProgress(m, p, total, restore) {
    const before = { hp: p.hp, mp: p.mp, maxHp: p.maxHp, maxMp: p.maxMp };
    p.level = 1;
    total = Math.max(0, total);
    while (p.level < 18 && total >= SYSTEMS.xpNeed(p.level)) { total -= SYSTEMS.xpNeed(p.level); p.level++; }
    p.xp = p.level < 18 ? total : 0;
    const previous = p.skillLv.slice();
    ranks(p, restore);
    for (let i = 0; i < 3; i++) if (previous[i] && !p.skillLv[i]) delete p.buffs[p.hero + i];
    recalc(m, p, before.hp, before.mp, before.maxHp, before.maxMp);
    m.emit({ type: 'level', to: p.id, team: p.team, level: p.level, x: p.x, z: p.z, training176: true });
  }
  function save(m, id, entry) {
    const h = state(m).history[id] || (state(m).history[id] = []);
    h.push(entry); if (h.length > HISTORY_MAX) h.shift();
  }
  function statRow(id) {
    return { id, total: 0, physical: 0, arts: 0, true: 0, shieldAbsorbed: 0, healing: 0, hitCount: 0, effectiveClosed: 0, activeStart: null, lastHitAt: null };
  }
  function addHit(row, time, hp, absorbed, type) {
    row.total += hp; row[type] += hp; row.shieldAbsorbed += absorbed;
    if (!(hp > 0 || absorbed > 0)) return;
    row.hitCount++;
    if (row.activeStart === null) row.activeStart = time;
    else if (time - row.lastHitAt > IDLE_SECONDS) {
      row.effectiveClosed += row.lastHitAt + IDLE_SECONDS - row.activeStart;
      row.activeStart = time;
    }
    row.lastHitAt = time;
  }
  function publicStat(row, now) {
    const seconds = row.effectiveClosed + (row.activeStart === null ? 0 : Math.max(0, Math.min(now, row.lastHitAt + IDLE_SECONDS) - row.activeStart));
    const out = {};
    for (const k of ['id', 'total', 'physical', 'arts', 'true', 'shieldAbsorbed', 'healing', 'hitCount', 'lastHitAt']) out[k] = row[k];
    out.effectiveSeconds = Math.round(seconds * 1000) / 1000;
    out.dps = seconds >= .05 ? Math.round(row.total / seconds * 100) / 100 : 0;
    return out;
  }
  function clearAction(p) {
    p.target = null; p.dest = null; p.path = null; p.pathGoal = null;
    p.attackUntil = 0; p.input = { x: 0, z: 0 }; p.recall = null;
  }
  function clearJungleEffects(m) {
    if (!m.jungle163) return;
    m.jungle163.shots = []; m.jungle163.zones = []; m.jungle163.warnings = {};
  }
  function disableNeutral(m, u) {
    const s = state(m);
    if (!s.disabledJungle[u.id]) s.disabledJungle[u.id] = { alive: u.alive, respawn: Number.isFinite(u.respawn) ? u.respawn : 0 };
    u.alive = false; u.hp = 0; u.respawn = 0; u.target = null; u.shotSeq163 = (u.shotSeq163 || 0) + 1;
    u.nativeCast170 = null; u.castUntil163 = 0;
  }
  function resumeJungle(m) {
    const s = state(m);
    for (const u of m.units.filter(neutral)) {
      const held = s.disabledJungle[u.id]; if (!held) continue;
      u.alive = false; u.hp = 0;
      // Reuse the normal authoritative respawn/neutralStats path on the next tick.
      u.respawn = held.alive ? .001 : Math.max(.001, held.respawn);
      u.waiting163 = !!u.neutral163;
      u.x = u.home?.x ?? u.x; u.z = u.home?.z ?? u.z;
      delete s.disabledJungle[u.id];
    }
  }
  function controls(m, c) {
    const s = state(m), was = { ...s.controls };
    for (const k of ['ai', 'minions', 'jungle']) if (c[k] !== undefined) s.controls[k] = c[k];
    if (was.ai && !s.controls.ai) for (const p of m.players.filter(p => p.bot)) clearAction(p);
    if (was.minions && !s.controls.minions) { s.waveRemaining = Math.max(.001, Math.min(26, m.wave)); m.wave = 1e9; }
    if (!was.minions && s.controls.minions) { m.wave = s.waveRemaining ?? 7; s.waveRemaining = null; }
    if (c.clearMinions) {
      for (const u of m.units) if (u.kind === 'minion' && !dummy(u)) { u.alive = false; u.hp = 0; u.respawn = 0; }
      m.units = m.units.filter(u => u.kind !== 'minion' || dummy(u));
    }
    if (was.jungle && !s.controls.jungle) {
      for (const u of m.units.filter(neutral)) if (!u.alive || c.clearJungle) disableNeutral(m, u);
      clearJungleEffects(m);
    } else if (!s.controls.jungle && c.clearJungle) {
      for (const u of m.units.filter(neutral)) disableNeutral(m, u);
      clearJungleEffects(m);
    }
    if (!was.jungle && s.controls.jungle) resumeJungle(m);
    return was;
  }
  function makeDummy(m, p, c, restored) {
    const s = state(m), pt = m.nav.resolve(c.x ?? p.x + 7, c.z ?? p.z);
    const hp = clamp(Math.trunc(c.maxHp ?? 1000000), 1, 10000000);
    const u = m.add({ id: restored?.id || 'training176-' + (++s.sequence), kind: 'hero', hero: 'trainingDummy176',
      name: '训练假人', trainingDummy176: true, training: true, dummy: true, noBounty149f: true,
      owner: p.id, team: p.team === 'A' ? 'E' : 'A', x: pt.x, z: pt.z, home: { ...pt },
      maxHp: hp, hp, maxMp: 0, mp: 0, ad: 0, ap: 0, armor: clamp(c.armor ?? 0, 0, 1000), mr: clamp(c.mr ?? 0, 0, 1000),
      shield: clamp(c.shield ?? 0, 0, 10000000), speed: 0, as: .25, atkCd: 4, cd: 0, range: 0,
      mode176: c.mode || 'locked', level: 1, xp: 0, gold: 0, kills: 0, deaths: 0, assists: 0,
      bot: false, connected: false, skillLv: [0, 0, 0], passiveLv: 0, points: 0,
      skillCd: [0, 0, 0], sumCd: [0, 0], healCd: 0, summons: [], items: [], buffs: {}, input: { x: 0, z: 0 }, respawn: 0 });
    // The existing hero-add chain assigns an opposing fountain spawn. Restore
    // the navigation-resolved placement after that shared chain has completed.
    u.x = pt.x; u.z = pt.z; u.home = { ...pt };
    if (restored) { u.hp = restored.hp; u.alive = restored.alive; u.shield = restored.shield; }
    return u;
  }
  function removeDummy(m, id) {
    const u = m.units.find(u => u.id === id && dummy(u)); if (!u) return null;
    const config = { id: u.id, x: u.x, z: u.z, mode: u.mode176, maxHp: u.maxHp, armor: u.armor, mr: u.mr, shield: u.shield, hp: u.hp, alive: u.alive, owner: u.owner };
    m.units = m.units.filter(q => q !== u); u.alive = false; u.hp = 0; u.respawn = 0;
    for (const p of m.players) if (p.target === id) p.target = null;
    return config;
  }
  function undo(m, actor) {
    const s = state(m), h = s.history[actor.id], j = h?.pop(); if (!j) return false;
    const p = m.players.find(p => p.id === j.target);
    if (j.action === 'gold' && p) { const hp = p.hp, mp = p.mp, mh = p.maxHp, mm = p.maxMp; p.gold = clamp(p.gold - j.delta, 0, GOLD_MAX); recalc(m, p, hp, mp, mh, mm); }
    else if (j.action === 'teamCost') { m.costPublic100(); m.pool100[j.team] = clamp(m.pool100[j.team] - j.delta, 0, m.costPublic100().max); }
    else if (j.action === 'level' && p) {
      const extra = Math.max(0, (s.overflowXP[p.id] || 0) - j.overflow);
      setProgress(m, p, progress(p) - j.delta + extra, j.restore);
      s.overflowXP[p.id] = Math.min(s.overflowXP[p.id] || 0, j.overflow);
    } else if (j.action === 'controls') controls(m, j.before);
    else if (j.action === 'dummyAdd') removeDummy(m, j.id);
    else if (j.action === 'dummyUpdate') {
      const u = m.units.find(q => q.id === j.id && dummy(q));
      if (u) { const hp = u.hp, shield = u.shield; Object.assign(u, j.before); u.hp = u.alive ? clamp(hp + u.maxHp - j.afterMaxHp, 1, u.maxHp) : 0; u.shield = clamp(shield + j.before.shield - j.afterShield, 0, 10000000); }
    }
    else if (j.action === 'dummyRemove') for (const c of j.dummies) {
      if (m.units.filter(dummy).length >= DUMMY_MAX) break;
      const owner = m.players.find(p => p.id === c.owner) || actor; makeDummy(m, owner, c, c);
    }
    return true;
  }
  P.trainingAllowed176 = function () { return allowed(this); };
  P.trainingObserve176 = function (p, u, hp, absorbed, magic, truth) {
    if (!dummy(u) || !allowed(this)) return;
    hp = Math.max(0, hp); absorbed = Math.max(0, absorbed);
    const frame = this.trainingDamageFrame176;
    if (frame?.u === u) { absorbed += frame.shield; frame.shield = 0; }
    const s = state(this), owner = actorOf(this, p), type = truth ? 'true' : magic ? 'arts' : 'physical';
    if (u.mode176 === 'locked' && u.hp <= 0) u.hp = 1;
    // Measurements describe hero practice, never autonomous lane/jungle or
    // structure damage. Owned summons and DOT proxies resolve to their hero.
    if (!owner) return;
    addHit(s.playerStats[owner.id] || (s.playerStats[owner.id] = statRow(owner.id)), this.t, hp, absorbed, type);
    if (!s.dummyStats[u.id]) {
      const ids = Object.keys(s.dummyStats); if (ids.length >= 64) delete s.dummyStats[ids[0]];
      s.dummyStats[u.id] = statRow(u.id);
    }
    addHit(s.dummyStats[u.id], this.t, hp, absorbed, type);
  };
  P.trainingShield176 = function (p, u, absorbed) {
    if (!dummy(u) || !allowed(this) || !(absorbed > 0)) return;
    const frame = this.trainingDamageFrame176;
    if (frame?.u === u) frame.shield += absorbed;
    else this.trainingObserve176(p, u, 0, absorbed, true, false);
  };
  P.intent = function (id, c) {
    if (c?.type !== 'training176') return old.intent.apply(this, arguments);
    const actor = this.players.find(p => p.id === id);
    if (!actor || actor.bot || this.result || !allowed(this)) return false;
    const s = state(this), p = c.targetId === undefined ? actor : this.players.find(p => p.id === c.targetId);
    const a = c.action;
    if (a === 'undo') return undo(this, actor);
    if (a === 'level') {
      if (!p || !Number.isFinite(c.value)) return false;
      const lv = clamp(Math.trunc(c.value), 1, 18), before = progress(p), restore = { skills: p.skillLv.slice(), passive: p.passiveLv || 0 };
      let total = 0; for (let l = 1; l < lv; l++) total += SYSTEMS.xpNeed(l);
      if (before === total) return true;
      setProgress(this, p, total);
      save(this, id, { action: a, target: p.id, delta: total - before, restore, overflow: s.overflowXP[p.id] || 0 });
    } else if (a === 'gold' || a === 'teamCost') {
      if (!p || !['set', 'add', 'zero'].includes(c.op) || (c.op !== 'zero' && !Number.isFinite(c.value))) return false;
      const team = c.team ?? p.team; if (!['A', 'E'].includes(team)) return false;
      if (a === 'teamCost') this.costPublic100();
      const max = a === 'gold' ? GOLD_MAX : this.costPublic100().max;
      const value = Math.trunc(c.value || 0), before = a === 'gold' ? p.gold : this.pool100[team];
      const next = clamp(c.op === 'zero' ? 0 : c.op === 'set' ? value : before + value, 0, max);
      if (a === 'gold') { const hp = p.hp, mp = p.mp, mh = p.maxHp, mm = p.maxMp; p.gold = next; recalc(this, p, hp, mp, mh, mm); }
      else this.pool100[team] = next;
      if (next !== before) save(this, id, { action: a, target: p.id, team, delta: next - before });
    } else if (a === 'controls') {
      for (const k of ['ai', 'minions', 'jungle', 'clearMinions', 'clearJungle']) if (c[k] !== undefined && typeof c[k] !== 'boolean') return false;
      const before = controls(this, c);
      if (Object.keys(before).some(k => before[k] !== s.controls[k])) save(this, id, { action: a, before });
    } else if (a === 'dummyAdd') {
      if (this.units.filter(dummy).length >= DUMMY_MAX || (c.mode !== undefined && !['locked', 'durable'].includes(c.mode))) return false;
      for (const k of ['x', 'z', 'maxHp', 'armor', 'mr', 'shield']) if (c[k] !== undefined && !Number.isFinite(c[k])) return false;
      const u = makeDummy(this, actor, c); save(this, id, { action: a, id: u.id });
    } else if (a === 'dummyUpdate') {
      const u = this.units.find(u => u.id === c.id && dummy(u));
      if (!u || (c.mode !== undefined && !['locked', 'durable'].includes(c.mode))) return false;
      for (const k of ['maxHp', 'armor', 'mr', 'shield']) if (c[k] !== undefined && !Number.isFinite(c[k])) return false;
      const before = { maxHp: u.maxHp, armor: u.armor, mr: u.mr, shield: u.shield, mode176: u.mode176 };
      if (c.maxHp !== undefined) u.maxHp = clamp(Math.trunc(c.maxHp), 1, 10000000);
      for (const k of ['armor', 'mr']) if (c[k] !== undefined) u[k] = clamp(c[k], 0, 1000);
      if (c.shield !== undefined) u.shield = clamp(c.shield, 0, 10000000);
      if (c.mode !== undefined) u.mode176 = c.mode;
      u.hp = u.alive ? clamp(u.hp + u.maxHp - before.maxHp, 1, u.maxHp) : 0;
      save(this, id, { action: a, id: u.id, before, afterMaxHp: u.maxHp, afterShield: u.shield });
    } else if (a === 'dummyRemove' || a === 'clearDummies') {
      const ids = a === 'clearDummies' ? this.units.filter(dummy).map(u => u.id) : [c.id];
      const rows = ids.map(id => removeDummy(this, id)).filter(Boolean); if (!rows.length) return false;
      save(this, id, { action: 'dummyRemove', dummies: rows });
    } else if (a === 'resetStats') { s.playerStats = {}; s.dummyStats = {}; }
    else if (a === 'restore') {
      if (!p) return false;
      p.hp = p.alive ? p.maxHp : 0; p.mp = p.maxMp;
    } else if (a === 'respawnJungle') {
      if (!s.controls.jungle) return false;
      clearJungleEffects(this);
      for (const u of this.units.filter(neutral)) {
        u.alive = false; u.hp = 0; u.respawn = .001; u.waiting163 = !!u.neutral163;
        u.target = null; u.shotSeq163 = (u.shotSeq163 || 0) + 1; u.nativeCast170 = null; u.castUntil163 = 0;
        u.x = u.home?.x ?? u.x; u.z = u.home?.z ?? u.z;
      }
    } else if (a === 'fountain') {
      if (!p) return false;
      if (!p.alive) for (const value of Object.values(p)) if (value && typeof value === 'object' && Object.hasOwn(value, 'wasAlive')) value.wasAlive = false;
      clearAction(p); const point = this.fountainSpawn165(p); p.x = point.x; p.z = point.z;
      p.alive = true; p.respawn = 0; p.hp = p.maxHp; p.mp = p.maxMp;
      if (p.timeEnd159F) p.timeEnd159F.until = 0;
      if (p.shop160) { p.shop160.stasis = 0; p.shop160.reviving = false; }
      p.air149y = null; p.attackMoveUntil153 = 0; p.forcedMoveUntil153 = 0; p.anim = 'idle';
      for (const k of ['stun', 'slow', 'root23', 'silence23', 'charm23']) if (k !== 'charm23') p[k] = 0; else p[k] = null;
      this.clearHeroCredit170?.(p);
    } else if (a === 'cooldowns') {
      if (!p) return false;
      this.refreshSkills1512(p); p.sumCd = [0, 0]; p.healCd = 0; p.cd = 0;
      if (p.gladiiaState171) { p.gladiiaState171.qCharges = 2; p.gladiiaState171.qProgress = 0; p.gladiiaState171.qLockUntil = 0; p.gladiiaState171.cast = null; }
    } else return false;
    this.emit({ type: 'training176', action: a, from: id });
    return true;
  };
  P.stats = function (p) { if (dummy(p)) return; return old.stats.apply(this, arguments); };
  P.base149k = function (p) { return dummy(p) ? { hp: p.maxHp, mp: 0, ad: 0, armor: p.armor, mr: p.mr, as: .25, speed: 0, range: 0, mpRegen: 0 } : old.base149k.apply(this, arguments); };
  P.baseRange149k = function (p) { return dummy(p) ? 0 : old.baseRange149k.apply(this, arguments); };
  P.structureTargetValid154 = function (p, u) { return dummy(u) ? false : old.structureTargetValid154.apply(this, arguments); };
  P.damage = function (p, u) {
    if (dummy(p) || dummy(u) && ['base', 'tower'].includes(p?.kind)) return;
    if (!allowed(this)) return old.damage.apply(this, arguments);
    const prior = this.trainingDamageFrame176, frame = { p, u, shield: 0 }; this.trainingDamageFrame176 = frame;
    try { return old.damage.apply(this, arguments); }
    finally {
      if (frame.shield) this.trainingObserve176(p, u, 0, 0, true, false);
      if (dummy(u) && u.mode176 === 'locked' && allowed(this)) { u.hp = u.maxHp; u.alive = true; u.respawn = 0; }
      this.trainingDamageFrame176 = prior;
    }
  };
  P.heal = function (p, n, source, kind) {
    if (dummy(p) && ['fountain', 'regen', 'itemRegen'].includes(kind)) return 0;
    const out = old.heal.apply(this, arguments);
    if (dummy(p) && allowed(this)) {
      const s = state(this), row = s.dummyStats[p.id] || (s.dummyStats[p.id] = statRow(p.id));
      row.healing += Math.max(0, Number(out) || 0);
    }
    return out;
  };
  P.credit = function (p, n, at) { if (dummy(p) || dummy(at)) return 0; return old.credit.apply(this, arguments); };
  P.costAward100 = function (team, n, at) { if (dummy(at)) return 0; return old.costAward100.apply(this, arguments); };
  if (old.coinReward159F) P.coinReward159F = function (p, n, at) { if (dummy(at)) return 0; return old.coinReward159F.apply(this, arguments); };
  if (old.supportQuest160) P.supportQuest160 = function () { if (dummy(this.trainingDamageFrame176?.u)) return; return old.supportQuest160.apply(this, arguments); };
  for (const k of ['ai', 'attack', 'skill', 'summon', 'move', 'navigate', 'purchase']) P[k] = function (p) {
    if (dummy(p) || pausedAI(this, p)) return false;
    return old[k].apply(this, arguments);
  };
  for (const k of ['spawnWave', 'deployCost147', 'departHarvester171']) if (old[k]) P[k] = function () {
    if (allowed(this) && !state(this).controls.minions) return false;
    return old[k].apply(this, arguments);
  };
  P.costWave100 = function (team, tier, free, buyer) {
    if (allowed(this) && (!state(this).controls.minions || (!state(this).controls.ai && (buyer === 'AI' || this.players.some(p => p.id === buyer && p.bot))))) return false;
    return old.costWave100.apply(this, arguments);
  };
  if (old.buyHarvesterAi171) P.buyHarvesterAi171 = function (p) { if (pausedAI(this, p)) return false; return old.buyHarvesterAi171.apply(this, arguments); };
  for (const k of ['neutralTick170', 'neutralTick163']) if (old[k]) P[k] = function (u) {
    if (allowed(this) && !state(this).controls.jungle) return;
    return old[k].apply(this, arguments);
  };
  P.add = function (o) {
    // Training targets must not acquire the opening-fountain x/z accessors:
    // those accessors would clip even a post-add assignment into enemy spawn.
    // All real heroes keep the existing add chain unchanged.
    const u = dummy(o) ? old.add.call(this, { ...o, kind: 'trainingTarget176' }) : old.add.apply(this, arguments);
    if (dummy(u)) u.kind = 'hero';
    if (allowed(this) && !state(this).controls.jungle && neutral(u)) disableNeutral(this, u);
    return u;
  };
  P.levelUp = function (p) {
    if (allowed(this) && p.level >= 18 && p.xp > 0) { const s = state(this); s.overflowXP[p.id] = (s.overflowXP[p.id] || 0) + p.xp; }
    return old.levelUp.apply(this, arguments);
  };
  P.tick = function (dt = .05) {
    const s = this.trainingState176;
    if (s && allowed(this)) {
      if (!s.controls.minions) this.wave = 1e9;
      if (!s.controls.jungle) for (const u of this.units.filter(neutral)) if (!u.alive) disableNeutral(this, u);
    } else if (s) {
      // Revoking the sandbox permission also removes its continuing effects.
      controls(this, { ai: true, minions: true, jungle: true });
      for (const u of this.units.filter(dummy)) removeDummy(this, u.id);
      s.history = {};
    }
    const r = old.tick.apply(this, arguments);
    if (s && allowed(this) && !s.controls.jungle) {
      for (const u of this.units.filter(neutral)) if (!u.alive) disableNeutral(this, u);
      clearJungleEffects(this);
    }
    return r;
  };
  P.snapshot = function (team) {
    const out = old.snapshot.apply(this, arguments), active = allowed(this), s = this.trainingState176;
    out.training176 = { enabled: active, controls: s ? { ...s.controls } : { ai: true, minions: true, jungle: true },
      limits: { gold: GOLD_MAX, teamCost: out.cost?.max || 500, dummies: DUMMY_MAX }, undoDepth: {},
      stats: { players: [], dummies: [] }, dummies: [], idleSeconds: IDLE_SECONDS };
    if (!active) return out;
    const info = out.training176;
    if (s?.controls.minions === false && out.cost) { out.cost.nextWaveIn = null; out.cost.nextWaveAt = null; }
    if (s) {
      info.undoDepth = Object.fromEntries(Object.entries(s.history).map(([id, h]) => [id, h.length]));
      info.stats.players = Object.values(s.playerStats).map(row => publicStat(row, this.t));
      info.stats.dummies = Object.values(s.dummyStats).map(row => publicStat(row, this.t));
    }
    info.dummies = this.units.filter(dummy).map(u => ({ id: u.id, owner: u.owner, mode: u.mode176, x: u.x, z: u.z, hp: u.hp, maxHp: u.maxHp, armor: u.armor, mr: u.mr, shield: u.shield || 0, alive: u.alive }));
    for (const row of out.units) {
      const u = this.units.find(u => u.id === row.id);
      if (dummy(u)) Object.assign(row, { trainingDummy176: true, mode176: u.mode176, owner: u.owner });
    }
    return out;
  };
})(Match,SYSTEMS,FOUNTAIN18);

/* ATTACK_INTERVAL176_TRAINING */
(function installAttackInterval176(Match, SYSTEMS, FOUNTAIN18) {
  const P = Match.prototype;
  if (P.attackIntervalInstalled176) return;
  Object.defineProperty(P, 'attackIntervalInstalled176', { value: true });
  const old = { intent: P.intent, stats: P.stats, snapshot: P.snapshot, tick: P.tick };
  const UNIT = 's', MIN = .1, MAX = 5, HISTORY_MAX = 32;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const r6 = n => Math.round(n * 1e6) / 1e6;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const dummy = u => u?.trainingDummy176 === true;
  // Identical authority gate to the training176 module: an explicit trusted
  // offline launch flag, and never a competitive LAN match.
  const allowed = m => m.c.training176 === true && m.c.devSandbox !== false;

  /* The shared training state. The training176 installer normally creates it
   * lazily with the same default shape; if this module created it first the
   * shape must stay identical or the training module would read missing keys.
   * Missing keys are repaired instead of overwritten so an existing state
   * owned by the training module is never reset. */
  function state(m) {
    let s = m.trainingState176;
    if (!s) s = m.trainingState176 = {
      controls: { ai: true, minions: true, jungle: true },
      history: {}, playerStats: {}, dummyStats: {}, overflowXP: {}, sequence: 0,
      disabledJungle: {}, waveRemaining: null
    };
    if (!s.history || typeof s.history !== 'object') s.history = {};
    return s;
  }
  function settings(m) {
    let s = m.attackIntervals176;
    if (!s) s = m.attackIntervals176 = { map: Object.create(null) };
    if (!s.map || typeof s.map !== 'object') s.map = Object.create(null);
    return s;
  }
  function save(m, id, entry) {
    const h = state(m).history[id] || (state(m).history[id] = []);
    h.push(entry);
    if (h.length > HISTORY_MAX) h.shift();
  }
  /* Selectable operators: configured, implemented, not preview-only, not disabled. */
  function selectable(m, hero) {
    if (!has(m.c.heroes || {}, hero)) return false;
    const cfg = m.c.heroes?.[hero];
    if (!cfg || typeof cfg !== 'object') return false;
    return cfg.previewOnly !== true && cfg.disabled !== true && cfg.implemented !== false;
  }
  /* Level-1 base attack speed of the original hero definition. Mirrors the
   * core base149k() source of truth so off-field catalogue rows match the
   * value used while scaling an on-field hero. */
  function baseAs(m, hero) {
    const cfg = m.c.heroes?.[hero];
    if (!cfg) return 0;
    const merged = { ...(cfg.base || {}), ...(m.c.balance149k?.heroes?.[hero]?.base || {}) };
    const as = Number(merged.as);
    return as > 0 ? as : 0;
  }
  function recalc(m, p) {
    const hp = p.hp, mp = p.mp, maxHp = p.maxHp, maxMp = p.maxMp;
    m.stats(p);
    p.hp = p.alive ? clamp(hp + p.maxHp - maxHp, 1, p.maxHp) : 0;
    p.mp = clamp(mp + p.maxMp - maxMp, 0, p.maxMp);
  }
  function refresh(m, hero) {
    for (const p of m.players) if (hero === null || p.hero === hero) recalc(m, p);
  }
  /* Final-link interval derivation. old.stats has already applied base stats,
   * equipment, level and every hero skill multiplier, so k scales the finished
   * interval and p.as is divided by the same factor to stay consistent.
   * k === 1 is the identity: the untouched core value is preserved exactly. */
  function derive(m, p) {
    const sec = settings(m).map[p.hero];
    if (sec === undefined) return;
    const as0 = Number(m.base149k(p)?.as) || 0;
    if (!(as0 > 0)) return;
    const k = sec * as0;
    if (!(k > 0) || Math.abs(k - 1) < 1e-9) return;
    const oldCd = Number(p.atkCd) || 0, oldAs = Number(p.as) || 0;
    if (!(oldCd > 0)) return;
    const next = clamp(oldCd * k, MIN, MAX);
    const scale = next / oldCd;
    if (!(scale > 0)) return;
    p.atkCd = next;
    p.as = oldAs / scale;
  }

  P.stats = function (p) {
    const out = old.stats.apply(this, arguments);
    if (p && p.kind === 'hero' && !dummy(p) && allowed(this) &&
      this.players && this.players.includes(p)) derive(this, p);
    return out;
  };

  P.intent = function (id, c) {
    if (c?.type !== 'training176') return old.intent.apply(this, arguments);
    if (c.action !== 'attackInterval176' && c.action !== 'undo') return old.intent.apply(this, arguments);
    const actor = this.players.find(p => p.id === id);
    const gate = !!actor && !actor.bot && !this.result && allowed(this);

    if (c.action === 'undo') {
      const h = this.trainingState176?.history?.[id];
      const j = h && h.length ? h[h.length - 1] : null;
      // Only this module's own latest entry may be intercepted. Any other
      // top-of-stack entry (gold, level, controls, dummies) is forwarded to
      // the original training undo, preserving one shared LIFO order.
      if (!j || j.action !== 'attackInterval176') return old.intent.apply(this, arguments);
      if (!gate) return false;
      h.pop();
      const s = settings(this);
      if (j.op === 'resetAll') s.map = Object.assign(Object.create(null), j.beforeAll);
      else if (j.before && j.before.had) s.map[j.hero] = j.before.value;
      else delete s.map[j.hero];
      refresh(this, j.op === 'resetAll' ? null : j.hero);
      return true;
    }

    if (!gate) return false;
    const s = settings(this), map = s.map;
    if (c.op === 'set') {
      if (typeof c.hero !== 'string' || !selectable(this, c.hero)) return false;
      if (!Number.isFinite(c.seconds) || c.seconds < MIN || c.seconds > MAX) return false;
      const had = has(map, c.hero), before = had ? map[c.hero] : null;
      if (had && before === c.seconds) return true;
      map[c.hero] = c.seconds;
      save(this, id, { action: 'attackInterval176', target: actor.id, op: 'set', hero: c.hero, before: { had, value: before } });
      refresh(this, c.hero);
    } else if (c.op === 'reset') {
      if (typeof c.hero !== 'string' || !selectable(this, c.hero)) return false;
      if (!has(map, c.hero)) return true;
      const before = map[c.hero];
      delete map[c.hero];
      save(this, id, { action: 'attackInterval176', target: actor.id, op: 'reset', hero: c.hero, before: { had: true, value: before } });
      refresh(this, c.hero);
    } else if (c.op === 'resetAll') {
      const keys = Object.keys(map);
      if (!keys.length) return true;
      const beforeAll = {};
      for (const key of keys) beforeAll[key] = map[key];
      s.map = Object.create(null);
      save(this, id, { action: 'attackInterval176', target: actor.id, op: 'resetAll', hero: null, before: { had: false, value: null }, beforeAll });
      refresh(this, null);
    } else return false;
    this.emit({ type: 'training176', action: 'attackInterval176', from: id, op: c.op, hero: c.hero || null });
    return true;
  };

  P.tick = function () {
    // Revoking the training permission restores derived combat stats before
    // the next authoritative combat tick, not on the next unrelated recalc.
    const s = this.attackIntervals176;
    if (s && s.map && Object.keys(s.map).length && !allowed(this)) {
      s.map = Object.create(null);
      for (const p of this.players) recalc(this, p);
    }
    return old.tick.apply(this, arguments);
  };

  P.snapshot = function () {
    const out = old.snapshot.apply(this, arguments);
    const active = allowed(this);
    const info = out.training176 || (out.training176 = { enabled: active });
    const map = active ? settings(this).map : {};
    const overrides = {};
    for (const hero of Object.keys(map)) overrides[hero] = map[hero];
    const catalog = [];
    if (active) for (const hero of Object.keys(this.c.heroes || {})) {
      if (!selectable(this, hero)) continue;
      const as0 = baseAs(this, hero);
      if (!(as0 > 0)) continue;
      const fallback = r6(1 / as0), overridden = has(overrides, hero);
      const player = this.players.find(p => p.hero === hero);
      catalog.push({
        hero, name: this.c.heroes[hero].name || hero,
        defaultBaseSeconds: fallback,
        configuredBaseSeconds: overridden ? overrides[hero] : fallback,
        overridden,
        derivedSeconds: player && Number(player.atkCd) > 0 ? r6(player.atkCd) : null
      });
    }
    info.attackIntervals176 = { unit: UNIT, min: MIN, max: MAX, overrides, catalog };
    // Real heroes only: the interval, never the remaining cooldown.
    for (const row of out.units || []) {
      if (row.kind !== 'hero') continue;
      const p = this.players.find(u => u.id === row.id);
      if (p) row.atkCd = p.atkCd;
    }
    return out;
  };
})(Match,SYSTEMS,FOUNTAIN18);

/* JIAN186_HERO */
(function installJian186(Match, SYSTEMS, FOUNTAIN18) {
  const P = Match.prototype;
  if (P.jianInstalled186) return;
  Object.defineProperty(P, 'jianInstalled186', { value: true });
  const old = { skill: P.skill, tick: P.tick };

  const HERO = 'jian';
  const SLOT = 1;
  const CODE = 18.75;                 // 码 / 单位：150 码 = 8 u
  const DASH_CAP = 8;                 // 突进封顶（150 码）
  const LOCK = 275 / CODE;            // 锁定距离 14.67 u
  const END_R = 150 / CODE;           // 终点斩半径 8 u
  const BEHIND = 1.5;                 // 落点越过目标 1.5 u（"身后"）
  const GAP = 2.5;                    // 施法间隔
  const SLASH_W = 2.2;                // 路径斩宽度
  const MAX_CHARGES = 2;
  const DMG = [30, 45, 60, 75, 90, 115];
  const RATIO = .4;
  const SHIVER = [.35, .4, .45, .5, .55, .6];

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function st(p) {
    return p.jian186 || (p.jian186 = { charges: 1, gap: 0, casts: 0, lastHit: null });
  }
  function recharge(sk, lv, haste) {
    return (sk.cd || 12) * (1 - .05 * (lv - 1)) * 100 / (100 + (haste || 0));
  }
  function recover(p) {
    const s = p.jian186;
    if (s && s.charges <= 0 && (p.skillCd?.[SLOT] || 0) <= 0) s.charges = 1;
  }
  function shiver(m, p, u, sec) {
    if (!u || !u.alive) return;
    const s = u.shiver186;
    if (s && s.until > m.t) { s.until += sec; s.stacks = (s.stacks || 1) + 1; }
    else u.shiver186 = { until: m.t + sec, stacks: 1, src: p.id };
  }
  function slash(m, p, list, lv, collected) {
    const lvl = clamp(lv, 1, 6);
    const base = DMG[lvl - 1] + RATIO * p.ad;
    const mult = p.critDamage || 1.5;
    for (const u of list) {
      if (!u || !u.alive) continue;
      m.damage(p, u, base * mult, false, false, SLOT);   // 必定暴击：直接结算暴击后的伤害
      shiver(m, p, u, SHIVER[lvl - 1]);
      collected.add(u);
    }
  }

  function castE(m, p, point) {
    if (!p.alive || p.stun > 0) return false;
    recover(p);
    const s = st(p);
    const cfg = m.c.heroes?.[HERO];
    const sk = cfg?.skills?.[SLOT];
    const lv = p.skillLv?.[SLOT] || 0;
    if (!sk || lv < 1) return false;
    if (s.gap > m.t) return false;                       // 施法间隔
    if (s.charges <= 0) return false;
    if ((p.skillCd?.[SLOT] || 0) > 0) return false;      // 充能耗尽后进入冷却
    if ((p.mp || 0) < (sk.mana || 0)) return false;

    // 锁定：范围内最近的敌人，英雄优先
    const cand = m.enemies(p, LOCK).filter(u => u && u.alive && u !== p);
    if (!cand.length) return false;
    cand.sort((a, b) => (b.kind === 'hero') - (a.kind === 'hero') || dist(p, a) - dist(p, b));
    const target = cand[0];

    const from = { x: p.x, z: p.z };
    const d = dist(p, target) || 1;
    const dir = { x: (target.x - p.x) / d, z: (target.z - p.z) / d };
    const travel = Math.min(d + BEHIND, DASH_CAP);
    const reached = d <= DASH_CAP;                        // 真冲到了才吃终点斩
    const raw = { x: p.x + dir.x * travel, z: p.z + dir.z * travel };
    const landing = m.nav?.resolve ? m.nav.resolve(raw.x, raw.z) : raw;

    p.mp -= sk.mana || 0;
    p.x = landing.x; p.z = landing.z;
    p.path = null; p.dest = null; p.pathGoal = null;
    p.face = dir.z >= 0 ? 1 : -1;

    const hits = new Set();
    const pathHits = [];
    for (const u of m.enemies(p, Infinity, landing, true)) {
      if (!u || !u.alive || u === p) continue;
      if (lineDistance(u, from, landing) <= SLASH_W / 2 + 1) pathHits.push(u);
    }
    slash(m, p, pathHits, lv, hits);                      // 路径第一刀
    slash(m, p, pathHits, lv, hits);                      // 路径第二刀
    if (reached) slash(m, p, m.enemies(p, END_R, landing, true), lv, hits);   // 终点斩

    s.casts++;
    s.charges--;
    const hitHero = [...hits].some(u => u.kind === 'hero');
    if (hitHero && s.charges < MAX_CHARGES) s.charges++;   // 命中英雄回充
    if (s.charges <= 0) p.skillCd[SLOT] = recharge(sk, lv, p.haste);
    s.gap = m.t + GAP;
    s.lastHit = [...hits].length;

    m.emit({ type: 'skill', from: p.id, hero: HERO, slot: SLOT, x: landing.x, z: landing.z, targets: [...hits].length });
    m.fx23?.(p, SLOT, target);
    return true;
  }

  P.skill = function (p, i, point) {
    if (this.jianSkill193 || p?.hero !== HERO || i !== SLOT) return old.skill.apply(this, arguments);
    return castE(this, p, point);
  };

  // Exhaustion starts the normal cooldown; its natural completion must restore
  // the initial charge without requiring a second input or touching other heroes.
  P.tick = function () {
    const result = old.tick.apply(this, arguments);
    for (const p of this.players) if (p.hero === HERO) recover(p);
    return result;
  };

  /* 只读查询，给测试和 UI 用 */
  P.jianState186 = function (p) {
    const s = st(p);
    return { charges: s.charges, gap: s.gap, casts: s.casts, dashCap: DASH_CAP, lock: LOCK, endRadius: END_R };
  };
})(Match,SYSTEMS,FOUNTAIN18);
/* JIAN186_HERO_END */

/* WALK_ATTACK188_CORE_BEGIN */
(function installWalkAttack188(Match){
 'use strict';
 const P=Match.prototype,O={};for(const k of ['attack','move','navigate','intent','skill','control23','tick','snapshot','emit'])O[k]=P[k];
 const actor=p=>p?.kind==='hero'&&!p.trainingDummy176;
 const blocked=(m,p)=>!p?.alive||p.stun>0||p.disarm23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t||p.mon3tr170?.transitionUntil188>m.t;
 function cancel(m,p,reason,keepAnimation=false){const s=p?.attack188;if(!s||s.phase!=='windup')return false;
  // No legacy attack/projectile has run during windup. Release only this
  // unfired reservation, never a real shot's recovery or a skill's new timer.
  // Pending callbacks run before the old tick decrements CD, so its own
  // reservation can be up to one current simulation step ahead of wall time.
  const remaining=Math.max(0,(s.reservedCd||0)-(m.t-s.startedAt)),tick=Math.max(0,m.attackTickDt188||0);
  const own=Number.isFinite(p.cd)&&p.cd>=remaining-1e-7&&p.cd<=remaining+tick+1e-7;
  if(reason==='move'&&own){p.cd=Math.max(0,(s.cooldownBefore||0)-(m.t-s.startedAt));s.cooldownReleased188=true;}
  s.phase='cancelled';s.reason=reason;s.cancelledAt=m.t;p.attackMoveUntil153=0;if(!keepAnimation&&p.anim==='attack'){p.anim='idle';p.animUntil=m.t;}m.emit({type:'attackCancel188',from:p.id,hero:p.hero,attack188Id:s.id,reason,cooldownReleased188:!!s.cooldownReleased188,x:p.x,z:p.z});return true;}
 function moving(m,p){if(!actor(p))return;if(!cancel(m,p,'move')){const s=p.attack188;if(s?.phase==='recovery'){p.attackMoveUntil153=0;if(p.anim==='attack'){p.anim='idle';p.animUntil=m.t;}}}}
 P.emit=function(e){const c=this.attackLaunch188;if(c&&c.p.id===e?.from){e.attack188Id=c.s.id;e.attackLaunched188=true;e.launchAt188=this.t;}return O.emit.call(this,e);};
 P.attack=function(p,u,...a){
  if(!actor(p)||this.attackLaunch188?.p===p)return O.attack.call(this,p,u,...a);
  if(blocked(this,p)||p.cd>1e-8||p.attack188?.phase==='windup'||this.attackMovementBlocked153?.(p)||!u?.alive||u.chess23||!this.visible(p.team,u)||Math.hypot(p.x-u.x,p.z-u.z)>(p.range||0)+1)return false;
  const interval=Math.max(.08,Number(p.atkCd)||1),timing194=this.attackTiming194?.(p),windup=timing194?.windupSeconds??Math.min(.30,Math.max(.06,interval*.24));
  const s={id:this.attackSequence188=(this.attackSequence188||0)+1,phase:'windup',startedAt:this.t,launchAt:this.t+windup,endAt:this.t+interval,target:u.id,windup,reservedCd:interval,cooldownBefore:Math.max(0,p.cd||0),sequence:this.state23(p).attackSeq||0};
  p.attack188=s;p.cd=interval;p.attackDuration153=Math.max(.08,interval*.81);p.attackMoveUntil153=s.launchAt;p.anim='attack';p.animUntil=s.startedAt+p.attackDuration153;if(Math.abs(u.z-p.z)>.03)p.face=u.z>=p.z?1:-1;
  this.cancelRecall(p,'普攻');this.emit({type:'attackWindup188',from:p.id,to:u.id,hero:p.hero,x:u.x,z:u.z,attack188Id:s.id,windup188:windup,launchAt:s.launchAt,endAt:s.endAt});
  this.pending13.push({at:s.launchAt,run:()=>{
   if(p.attack188!==s||s.phase!=='windup')return;
   if(blocked(this,p)||!u.alive||(this.state23(p).attackSeq||0)!==s.sequence){cancel(this,p,'interrupted');return;}
   const elapsed=this.t-s.startedAt,reserved=p.cd,seq=this.eventSeq||0,prior=this.attackLaunch188;
   p.cd=0;p.attackMoveUntil153=0;this.attackLaunch188={p,s};
   try{O.attack.call(this,p,u,...a);}finally{this.attackLaunch188=prior;}
   if(!(p.cd>0)){p.cd=reserved;cancel(this,p,'invalid-target');return;}
   // Legacy attack now owns the one real projectile/hit and its special cadence.
   // Its pending delay is flight/contact time, not another windup. Preserve
   // start-to-start cadence by subtracting the windup from its assigned CD.
   const assigned=p.cd;s.phase='recovery';s.launchAt=this.t;s.endAt=s.startedAt+assigned;
   p.cd=Math.max(0,assigned-elapsed+(this.attackTickDt188||0));
   p.attackMoveUntil153=Math.max(this.t,(p.attackMoveUntil153||this.t)-elapsed);
   if(p.anim==='attack')p.animUntil=Math.max(this.t,(p.animUntil||this.t)-elapsed);
   for(const e of this.events)if(e.id>seq&&e.from===p.id&&e.attackLaunched188){e.attackMoveUntil153=p.attackMoveUntil153;e.attackDuration153=p.attackDuration153;e.attack188Id=s.id;}
  }});return true;
 };
 P.move=function(p,x,z,...a){if(actor(p)&&Math.hypot(x-p.x,z-p.z)>.05)moving(this,p);return O.move.call(this,p,x,z,...a);};
 P.navigate=function(p,goal,...a){if(actor(p)&&goal&&Math.hypot(goal.x-p.x,goal.z-p.z)>.05)moving(this,p);return O.navigate.call(this,p,goal,...a);};
 P.intent=function(id,c,...a){const p=this.players.find(u=>u.id===id);if(actor(p)&&((c?.type==='move'&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&Math.hypot(c.x,c.z)>.05)||(c?.type==='moveTo'&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&Math.hypot(c.x-p.x,c.z-p.z)>.05)))moving(this,p);return O.intent.call(this,id,c,...a);};
 P.skill=function(p,...a){const s=p?.attack188,out=O.skill.call(this,p,...a);if(out&&s?.phase==='windup'&&p.attack188===s)cancel(this,p,'skill',true);return out;};
 P.control23=function(p,...a){const out=O.control23.call(this,p,...a);if(actor(p)&&blocked(this,p))cancel(this,p,'control');return out;};
 P.tick=function(dt=.05){for(const p of this.players)if(blocked(this,p))cancel(this,p,p.alive?'control':'death');const previous=this.attackTickDt188;this.attackTickDt188=dt;try{return O.tick.call(this,dt);}finally{this.attackTickDt188=previous;}};
 P.snapshot=function(...a){const out=O.snapshot.apply(this,a),lookup=new Map(this.players.map(p=>[p.id,p]));for(const row of [...out.units,...out.roster]){const s=lookup.get(row.id)?.attack188;if(s)row.attack188={id:s.id,phase:s.phase,startedAt:s.startedAt,launchAt:s.launchAt,endAt:s.endAt,target:s.target,reason:s.reason};}return out;};
})(Match);
/* WALK_ATTACK188_CORE_END */
/* THERESIS_HERO_BEGIN */
(function installTheresis(Match, SYSTEMS, FOUNTAIN18) {
  const P = Match.prototype;
  if (P.theresisInstalled) return;
  Object.defineProperty(P, 'theresisInstalled', { value: true });
  const O = {};
  for (const k of ['stats','skill','learn','tick','damage','snapshot','heroOwner170','pending149k','ai']) O[k] = P[k];
  const EPS = 1e-7, HERO = 'theresis';
  const V = {
    q: { ad:[2.4,2.6,2.8,3,3.2], hp:[.03,.035,.04,.045,.05], cd:[16,15,14,13,12], mana:50, gap:.75, windup:.45, speed:36, range:22, width:3.2 },
    e: { shield:[.30,.35,.40,.45,.50], heal:[.01,.015,.02,.025,.03], ally:[.12,.14,.16,.18,.20], ad:[1,1.2,1.4,1.6,1.8], cd:[24,22.8,21.6,20.4,19.2], mana:70, duration:8, recast:6, range:18, speed:22 },
    r: { hp:[.30,.35,.40], ad:[.30,.40,.50], cd:[100,95,90], mana:120, duration:15, radius:3.2, stun:3 }
  };
  const is = p => p?.kind === 'hero' && p.hero === HERO;
  const D = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  const point = p => ({x:p.x,z:p.z});
  const building = p => ['tower','base','building'].includes(p?.kind);
  const rank = (p,i) => Math.max(0,Math.min(i===2?3:5,Math.trunc(p.skillLv?.[i]||0)));
  const blocked = (m,p) => !p?.alive || p.stun>0 || p.silence23>0 || p.suppress23>0 || p.air149y?.until>m.t || p.timeEnd159F?.until>m.t || p.shop160?.stasis>m.t;
  const legal = (m,p,u) => u?.alive && p.team!==u.team && !building(u) && !u.chess23 && !m.schwarzUntargetable149m?.(u);
  const cooldown = (p,n) => n*100/(100+Math.max(-90,Number(p.haste)||0));
  function state(p) {
    return p.theresis || (p.theresis={version:1,qCharges:2,qRechargeRemaining:0,qGapUntil:0,offense:{},defense:{},eSerial:0,shield:null,eRecast:null,r:null,cast:null,wasAlive:p.alive!==false});
  }
  function event(m,type,phase,p,data={}) { m.emit({type,phase,from:p.id,owner:p.owner||p.id,hero:HERO,x:p.x,z:p.z,...data}); }
  function shield(m,p) { const s=state(p); return !!(p.alive && s.shield && s.shield.value>EPS && s.shield.until>m.t+EPS); }
  function endShield(m,p,reason) {const s=state(p);if(s.shield){const id=s.shield.id;s.shield=null;event(m,'theresisE','shieldEnd',p,{shieldId:id,reason});}}
  function decay(table,t) {for(const [id,s] of Object.entries(table)){if(t+EPS>=s.decayAt){const n=1+Math.floor(Math.max(0,t-s.decayAt)+EPS);s.stacks=Math.max(0,s.stacks-n);s.decayAt+=n;if(!s.stacks)delete table[id];}}}
  function addStack(table,id,t) {const a=table[id]||(table[id]={stacks:0,lastHit:t,decayAt:t+5});a.stacks=Math.min(20,a.stacks+1);a.lastHit=t;a.decayAt=t+5;return a.stacks;}
  function group(m,kind,owner) {return {id:'theresis-hit-'+(m.theresisHitSeq=(m.theresisHitSeq||0)+1),kind,owner:owner?.id,targets:new Map(),healed:false};}
  function context(m,g,fn) {const prior=m.theresisDamageContext;m.theresisDamageContext=g;try{return fn();}finally{m.theresisDamageContext=prior;}}
  function fresh(m,p,u,g) {
    let a=g.targets.get(u.id);
    if(!a){if(is(p))decay(state(p).offense,m.t);if(is(u))decay(state(u).defense,m.t);a={factor:(is(p)?1+.015*(state(p).offense[u.id]?.stacks||0):1)*(is(u)?1-.015*(state(u).defense[p.id]?.stacks||0):1),committed:false};g.targets.set(u.id,a);}
    return a;
  }
  function landed(m,p,u,hp,sh,seq) {return u.hp<hp-EPS || (u.shield||0)<sh-EPS || m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&((e.n||0)>0||(e.absorbed171||0)>0));}
  function healOnce(m,p,g) {if(!is(p)||g.healed||!shield(m,p))return;g.healed=true;const s=state(p).shield,n=m.heal(p,p.maxHp*V.e.heal[s.rank-1],p,'ability');if(n>0)event(m,'theresisE','attackHeal',p,{hitId:g.id,n});}
  function commit(m,p,u,g,a) {
    if(!a.committed){a.committed=true;const o=is(p)?addStack(state(p).offense,u.id,m.t):undefined,d=is(u)?addStack(state(u).defense,p.id,m.t):undefined;if(o!==undefined||d!==undefined)event(m,'theresisPassive','hit',p,{to:u.id,hitId:g.id,offenseStacks:o,defenseStacks:d});}
    healOnce(m,p,g);
  }
  function notifyKill(m,p,u,g) {
    if(!is(p)||u.kind!=='hero'||u.team===p.team)return;
    const s=state(p);
    if(shield(m,p)&&s.eRecast&&!s.eRecast.unlocked){s.eRecast.unlocked=true;s.eRecast.ready=true;s.eRecast.until=m.t+V.e.recast;event(m,'theresisE','recastReady',p,{until:s.eRecast.until,shieldId:s.eRecast.shieldId});}
    if(g.kind==='q'&&s.r?.active&&s.r.until>m.t+EPS)spawnClone(m,p,point(u),false,-1);
  }
  P.theresisAbsorb=function(source,u,n) {
    if(!is(u)||!shield(this,u))return 0;
    const s=state(u).shield,absorbed=Math.min(n,s.value);s.value-=absorbed;
    if(absorbed>0)this.recordHeroImpact170?.(source,u,'damage');
    if(s.value<=EPS)endShield(this,u,'broken');
    return absorbed;
  };
  P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false,...rest) {
    if(this.theresisDamageDepth>0||!p||!u?.alive||p.team===u.team||!(n>0))return O.damage.call(this,p,u,n,magic,trueDmg,slot,fixed,...rest);
    let g=this.theresisDamageContext;
    if(!g&&p.oldBasic154){g=p.oldBasic154.theresisGroup||(p.oldBasic154.theresisGroup=group(this,'basic',p));}
    if(!g)g=group(this,slot===null?'basic':'skill',p);
    // The real source owns offense/healing. A clone never borrows its owner's
    // talents, while a Theresis victim still defends against that clone source.
    const qualifies=!building(p)&&!p.legacyExtra154&&!this.itemProcDepth160&&(slot===null||slot<3)&&!building(u);
    const a=qualifies?fresh(this,p,u,g):null,hp=u.hp,sh=u.shield||0,seq=this.eventSeq;
    this.theresisDamageDepth=(this.theresisDamageDepth||0)+1;let out;
    try{out=O.damage.call(this,p,u,a?n*a.factor:n,magic,trueDmg,slot,fixed,...rest);}finally{this.theresisDamageDepth--;}
    if(landed(this,p,u,hp,sh,seq)){if(a)commit(this,p,u,g,a);if(hp>0&&!u.alive&&qualifies)notifyKill(this,p,u,g);}
    if(u.kind==='theresisClone'&&hp>0&&!u.alive)cloneDefeated(this,u);
    if(is(u)&&!u.alive)cleanup(this,u,'ownerDeath');
    return out;
  };
  P.pending149k=function(...a) {const prior=O.pending149k.apply(this,a),arr=[],push=prior.push,m=this;Object.defineProperty(arr,'push',{value:function(...jobs){const g=m.theresisDamageContext;return push.apply(this,jobs.map(job=>{if(!g||typeof job?.run!=='function')return job;const run=job.run;return {...job,run:function(...v){return context(m,g,()=>run.apply(this,v));}};}));}});return arr;};
  P.heroOwner170=function(p) {if(p?.kind==='theresisClone')return this.players.find(u=>u.id===p.owner&&u.team===p.team)||null;return O.heroOwner170.call(this,p);};
  P.stats=function(p,...a) {const out=O.stats.call(this,p,...a);if(is(p)){state(p);p.ap=(p.ap||0)+10;}return out;};
  P.learn=function(p,i,...a) {if(is(p)&&i>=0&&i<3&&rank(p,i)>=(i===2?3:5))return false;return O.learn.call(this,p,i,...a);};
  function syncQ(p) {const s=state(p);p.skillCd[0]=s.qCharges>0?0:Math.max(0,s.qRechargeRemaining);}
  function recharge(p) {const s=state(p);if(s.qCharges<2&&s.qRechargeRemaining<=EPS)s.qRechargeRemaining=cooldown(p,V.q.cd[Math.max(0,rank(p,0)-1)]);syncQ(p);}
  function cancelBasic(m,p) {const a=p.attack188;if(a?.phase==='windup'){a.phase='cancelled';a.reason='skill';a.cancelledAt=m.t;p.attackMoveUntil153=0;m.emit({type:'attackCancel188',from:p.id,hero:HERO,attack188Id:a.id,reason:'skill',x:p.x,z:p.z});}}
  function castAnimation(m,p,i) {cancelBasic(m,p);m.cancelRecall(p,'施放技能');p.anim='attack';p.animUntil=m.t+(i===0?V.q.windup:.4);m.emit({type:'skill',from:p.id,hero:HERO,slot:i,x:p.x,z:p.z});}
  function emitQ(m,phase,source,b,data={}) {event(m,'theresisQ',phase,source,{castId:b.castId,owner:b.owner,clone:!!b.clone,point:b.point,fromPoint:b.fromPoint,toPoint:b.toPoint,range:V.q.range,width:V.q.width,windup:V.q.windup,speed:V.q.speed,launchAt:b.launchAt,...data});}
  function launchQ(m,p,source,cast,clone) {
    if(!p.alive||!source.alive)return;
    const dx=cast.point.x-source.x,dz=cast.point.z-source.z,d=Math.hypot(dx,dz)||1,dir={x:dx/d,z:dz/d};
    const b={castId:cast.castId,owner:p.id,source:source.id,clone,point:cast.point,fromPoint:point(source),toPoint:{x:source.x+dir.x*V.q.range,z:source.z+dir.z*V.q.range},launchAt:m.t,dir,distance:0,hits:new Set(),rank:cast.rank,ad:p.ad,ratio:clone?state(p).r?.adRatio:V.q.ad[cast.rank-1],group:cast.group};
    if(clone){source.anim='attack';source.animUntil=m.t+.5;b.group=group(m,'cloneQ',p);}
    (m.theresisProjectiles||(m.theresisProjectiles=[])).push(b);emitQ(m,'launch',source,b);
  }
  function q(m,p,pt) {
    const s=state(p),lv=rank(p,0);if(!lv||s.qCharges<=0||s.qGapUntil>m.t+EPS||p.mp<V.q.mana||!Number.isFinite(pt?.x)||!Number.isFinite(pt?.z))return false;
    const at=point(pt);if(D(p,at)<.001)return false;
    s.qCharges--;s.qGapUntil=m.t+V.q.gap;p.mp-=V.q.mana;recharge(p);castAnimation(m,p,0);
    const c={kind:'q',castId:'theresis-q-'+(m.theresisCastSeq=(m.theresisCastSeq||0)+1),startedAt:m.t,launchAt:m.t+V.q.windup,point:at,rank:lv,group:group(m,'q',p)};s.cast=c;
    emitQ(m,'cast',p,{...c,owner:p.id,fromPoint:point(p),toPoint:at,clone:false});
    for(const u of clones(m,p)){u.anim='attack';u.animUntil=c.launchAt+.5;emitQ(m,'cast',u,{...c,owner:p.id,fromPoint:point(u),toPoint:at,clone:true});}
    m.pending13.push({at:c.launchAt,run:()=>{if(!p.alive||s.cast!==c)return;launchQ(m,p,p,c,false);for(const u of clones(m,p))launchQ(m,p,u,c,true);}});
    return true;
  }
  function clones(m,p) {const r=state(p).r;return r?.active&&r.until>m.t+EPS?m.units.filter(u=>u.kind==='theresisClone'&&u.owner===p.id&&u.alive&&u.theresisClone.group===r.group):[];}
  function position(m,p,desired,exclude) {
    const neighbors=m.units.filter(u=>u.alive&&u.id!==exclude&&(u===p||u.kind==='theresisClone'&&u.owner===p.id));
    for(const radius of [0,.8,1.6,2.4,3.2,4.8,6.4,8])for(let i=0;i<(radius?16:1);i++){
      const a=i*Math.PI/8,c={x:desired.x+Math.cos(a)*radius,z:desired.z+Math.sin(a)*radius},v=m.nav.resolve(c.x,c.z);
      if(D(v,c)>.15||neighbors.some(u=>D(u,v)<2.2-EPS))continue;
      if(m.nav.lineClear&&!m.nav.lineClear(c,v))continue;
      return v;
    }
    return null;
  }
  function spawnClone(m,p,desired,followOwner,orbitIndex) {
    const s=state(p),r=s.r;if(!r?.active||r.until<=m.t+EPS)return null;
    const at=position(m,p,desired);if(!at)return null;
    const id='theresis-clone-'+(m.theresisCloneSeq=(m.theresisCloneSeq||0)+1),meta={owner:p.id,group:r.group,expiresAt:r.until,spawnAt:m.t,followOwner,orbitIndex};
    const u=m.add({id,kind:'theresisClone',hero:HERO,name:'特雷西斯残影',owner:p.id,team:p.team,...at,maxHp:p.maxHp*r.hpRatio,armor:p.armor,mr:p.mr,ad:0,range:0,speed:p.speed,cd:999,atkCd:999,items:[],buffs:{},level:p.level,noBounty149f:true,bodySize:1.1,theresisClone:meta});
    r.cloneIds.push(id);event(m,'theresisR','cloneSpawn',p,{group:r.group,cloneId:id,until:r.until,followOwner,orbitIndex,x:u.x,z:u.z,maxHp:u.maxHp});return u;
  }
  function endR(m,p,reason) {const s=state(p),r=s.r;if(!r?.active)return;r.active=false;for(const u of m.units.filter(u=>u.kind==='theresisClone'&&u.owner===p.id&&u.theresisClone.group===r.group&&u.alive)){u.alive=false;u.hp=0;u.anim='die';u.theresisRemoveAt=m.t+1;event(m,'theresisR','cloneEnd',p,{group:r.group,cloneId:u.id,reason,x:u.x,z:u.z});}event(m,'theresisR','end',p,{group:r.group,reason,until:r.until});}
  function cloneDefeated(m,u) {const p=m.players.find(p=>p.id===u.owner);if(!p)return;const r=state(p).r;u.theresisRemoveAt=m.t+1;event(m,'theresisR','cloneEnd',p,{group:u.theresisClone.group,cloneId:u.id,reason:'defeated',x:u.x,z:u.z});if(r?.active&&r.group===u.theresisClone.group&&r.until>m.t+EPS&&!clones(m,p).length){endR(m,p,'allDefeated');if(p.alive){m.control23(p,'stun',V.r.stun);event(m,'theresisR','allDefeated',p,{group:r.group,stun:V.r.stun,until:m.t+V.r.stun});}}}
  function cleanup(m,p,reason) {endShield(m,p,reason);endR(m,p,reason);const s=state(p);s.eRecast=null;s.cast=null;}
  function r(m,p) {const lv=rank(p,2);if(!lv||p.skillCd[2]>EPS||p.mp<V.r.mana)return false;const s=state(p);endR(m,p,'replaced');p.mp-=V.r.mana;p.skillCd[2]=cooldown(p,V.r.cd[lv-1]);s.r={active:true,group:'theresis-r-'+(m.theresisRSeq=(m.theresisRSeq||0)+1),until:m.t+V.r.duration,rank:lv,hpRatio:V.r.hp[lv-1],adRatio:V.r.ad[lv-1],cloneIds:[]};s.qCharges=Math.min(3,s.qCharges+1);if(s.qCharges>=2)s.qRechargeRemaining=0;syncQ(p);castAnimation(m,p,2);event(m,'theresisR','start',p,{...s.r});for(let i=0;i<3;i++){const a=i*Math.PI*2/3;spawnClone(m,p,{x:p.x+Math.cos(a)*V.r.radius,z:p.z+Math.sin(a)*V.r.radius},true,i);}return true;}
  function e(m,p,pt) {const s=state(p),lv=rank(p,1);if(!lv)return false;
    if(s.eRecast?.ready&&s.eRecast.until>m.t+EPS){if(!Number.isFinite(pt?.x)||!Number.isFinite(pt?.z)||D(p,pt)<.001)return false;const d=D(p,pt),dir={x:(pt.x-p.x)/d,z:(pt.z-p.z)/d},id='theresis-orb-'+(m.theresisOrbSeq=(m.theresisOrbSeq||0)+1);s.eRecast.ready=false;const b={orbId:id,owner:p.id,source:p.id,rank:s.eRecast.rank,launchAt:m.t,fromPoint:point(p),toPoint:{x:p.x+dir.x*V.e.range,z:p.z+dir.z*V.e.range},dir,distance:0,group:group(m,'orb',p)};(m.theresisOrbs||(m.theresisOrbs=[])).push(b);castAnimation(m,p,1);event(m,'theresisE','orbLaunch',p,{...b,group:undefined,range:V.e.range,speed:V.e.speed});return true;}
    if(p.skillCd[1]>EPS||p.mp<V.e.mana)return false;endShield(m,p,'replaced');p.mp-=V.e.mana;p.skillCd[1]=cooldown(p,V.e.cd[lv-1]);const id=p.id+'-e-'+(++s.eSerial),value=p.maxHp*V.e.shield[lv-1];s.shield={id,value,max:value,until:m.t+V.e.duration,rank:lv};s.eRecast={ready:false,unlocked:false,until:0,rank:lv,shieldId:id};castAnimation(m,p,1);event(m,'theresisE','shieldStart',p,{shieldId:id,value,max:value,until:s.shield.until,rank:lv});return true;}
  P.theresisSkill=function(p,i,pt) {if(!is(p)||blocked(this,p))return false;if(i===0)return q(this,p,pt);if(i===1)return e(this,p,pt);if(i===2)return r(this,p);return false;};
  P.skill=function(p,i,pt,...a) {const g=group(this,'skill',p);return context(this,g,()=>O.skill.call(this,p,i,pt,...a));};
  function cooldownCandidate(m,p,i) {
    const simple=(remaining,apply)=>({slot:i,remaining:Math.max(0,Number(remaining)||0),apply});
    const nativeCooldown=n=>n*100/(100+Math.max(0,p.haste||0));
    const ordinary=()=>simple(p.skillCd?.[i],()=>{p.skillCd[i]=0;});
    // A visible skillCd may be zero while another charge is still recovering,
    // or may contain only a short recast lock. Compare the actual clock instead.
    if(is(p)&&i===0){const s=state(p);return simple(s.qCharges<2?s.qRechargeRemaining:0,()=>{s.qCharges=Math.min(2,s.qCharges+1);s.qRechargeRemaining=0;recharge(p);});}
    if(p.hero==='zuole'&&i===0)return simple((p.zlQCharges??2)<2?p.skillCd[0]:0,()=>{p.zlQCharges=Math.min(2,(p.zlQCharges||0)+1);p.skillCd[0]=p.zlQCharges<2?nativeCooldown(m.c.heroes.zuole.skills[0].cd*(1-.05*(Math.max(1,p.skillLv[0])-1))):0;});
    if(p.hero==='saria'&&i===0){const s=p.saria1511;return simple(s&&s.charges<2?p.skillCd[0]:0,()=>{s.charges=Math.min(2,s.charges+1);p.skillCd[0]=s.charges<2?m.sariaRecharge1511(p):0;});}
    if(p.hero==='ines'&&(i===0||i===2)){const s=p.ines149,key=i===0?'charges':'rCharges',clock=i===0?'recharge':'rRecharge',max=i===0?3:2;return simple(s&&s[key]<max?s[clock]:0,()=>{s[key]=Math.min(max,s[key]+1);const n=i===0?14-(Math.max(1,p.skillLv[0])-1):30-6*(Math.max(1,p.skillLv[2])-1);s[clock]=s[key]<max?nativeCooldown(n):0;p.skillCd[i]=0;});}
    if(['bagpipe','haruka'].includes(p.hero)&&i===1){const s=p.duo149y;return simple(s&&s.charges<3?m.duoCd149y(p,1)-s.chargeProgress:0,()=>{s.charges=Math.min(3,s.charges+1);s.chargeProgress=0;p.skillCd[1]=0;});}
    if(p.hero==='cqbw'&&i===0){const s=p.cqbw1514;return simple(s&&s.qCharges<2?p.skillCd[0]:0,()=>{s.qCharges=Math.min(2,s.qCharges+1);p.skillCd[0]=s.qCharges<2?m.cqbwCooldown1514(p,0):0;});}
    if(p.hero==='dusk'&&i===0){const s=p.dusk1517;return simple(s&&s.qCharges<2&&s.qNext?s.qNext-m.t:0,()=>{s.qCharges=Math.min(2,s.qCharges+1);s.qFull=s.qCharges<2?m.duskCd1517(p,0):0;s.qNext=s.qCharges<2?m.t+s.qFull:0;p.skillCd[0]=0;});}
    if(p.hero==='wang'&&(i===0||i===1)){const s=p.wang167,key=i===0?'black':'white',clock=i===0?'nextBlack':'nextWhite',max=i===0?7:3,period=i===0?5:10;return simple(s&&s[key]<max&&s[clock]?s[clock]-m.t:0,()=>{s[key]=Math.min(max,s[key]+1);s[clock]=s[key]<max?m.t+period:0;m.wangCharges167(p);});}
    if(p.hero==='gladiia'&&i===0){const s=p.gladiiaState171;return simple(s&&s.qCharges<2?(1-s.qProgress)*m.gladiiaCd171(p,0):0,()=>{s.qCharges=Math.min(2,s.qCharges+1);s.qProgress=0;p.skillCd[0]=Math.max(0,s.qLockUntil-m.t);});}
    if(p.hero==='mon3tr'){const s=m.mon3trState170(p);if(i===2)return simple(s.rCd,()=>{s.rCd=0;p.skillCd[2]=0;});if(s.mode==='medical')return simple(s.medCd[i],()=>{s.medCd[i]=0;p.skillCd[i]=0;});if(i===0)return simple(s.meltQ,()=>{s.meltQ=0;p.skillCd[0]=0;});return simple(s.eCharges<2?s.eRecharge:0,()=>{s.eCharges=Math.min(2,s.eCharges+1);s.eRecharge=s.eCharges<2?nativeCooldown(12-(Math.max(1,p.skillLv[1])-1)):0;p.skillCd[1]=0;});}
    // Jian's exhaustion cooldown restores its one initial charge. Its optional
    // second charge is earned by hits, rather than a second natural recharge.
    if(p.hero==='jian'&&i===1){const s=p.jian186;return simple(s&&s.charges<=0?p.skillCd[1]:0,()=>{s.charges=1;p.skillCd[1]=0;});}
    return ordinary();
  }
  function cooldownCandidates(m,p) {if(!p?.alive||p.kind!=='hero')return [];return [0,1,2].filter(i=>(p.skillLv?.[i]||0)>0).map(i=>cooldownCandidate(m,p,i)).filter(c=>c.remaining>EPS).sort((a,b)=>b.remaining-a.remaining||a.slot-b.slot);}
  P.theresisCooldowns=function(p){return cooldownCandidates(this,p).map(({slot,remaining})=>({slot,remaining}));};
  P.theresisRefreshLongest=function(p) {const selected=cooldownCandidates(this,p)[0];if(!selected)return null;selected.apply();return selected.slot;};
  function projection(u,a,b,width) {const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz,t=d2?Math.max(0,Math.min(1,((u.x-a.x)*dx+(u.z-a.z)*dz)/d2)):0,x=a.x+t*dx,z=a.z+t*dz;return Math.hypot(u.x-x,u.z-z)<=width/2+(u.bodySize||u.r172||.75)?t:null;}
  function advanceProjectiles(m,dt) {
    const keep=[];for(const b of m.theresisProjectiles||[]){const p=m.players.find(p=>p.id===b.owner),source=m.units.find(u=>u.id===b.source);if(!p||!source)continue;const n=Math.min(V.q.range,b.distance+Math.min(dt,Math.max(0,m.t-b.launchAt))*V.q.speed),a={x:b.fromPoint.x+b.dir.x*b.distance,z:b.fromPoint.z+b.dir.z*b.distance},z={x:b.fromPoint.x+b.dir.x*n,z:b.fromPoint.z+b.dir.z*n};
      const list=m.units.filter(u=>legal(m,source,u)&&!b.hits.has(u.id)).map(u=>({u,t:projection(u,a,z,V.q.width)})).filter(v=>v.t!==null).sort((a,b)=>a.t-b.t||String(a.u.id).localeCompare(String(b.u.id)));
      for(const {u} of list){b.hits.add(u.id);const hp=u.hp,sh=u.shield||0,seq=m.eventSeq;context(m,b.group,()=>{if(b.clone)m.damage(source,u,b.ad*b.ratio,false,false,0,true);else{const allTrue=shield(m,p);m.damage(p,u,b.ad*V.q.ad[b.rank-1],false,allTrue,0);if(u.alive)m.damage(p,u,u.maxHp*V.q.hp[b.rank-1],false,true,0);}});if(landed(m,source,u,hp,sh,seq))emitQ(m,'hit',source,b,{to:u.id,hitAt:m.t,x:u.x,z:u.z});}
      b.distance=n;if(n<V.q.range-EPS)keep.push(b);else emitQ(m,'end',source,b,{reason:'range'});
    }m.theresisProjectiles=keep;
    const orbs=[];for(const b of m.theresisOrbs||[]){const p=m.players.find(p=>p.id===b.owner);if(!p)continue;const n=Math.min(V.e.range,b.distance+Math.min(dt,Math.max(0,m.t-b.launchAt))*V.e.speed),a={x:b.fromPoint.x+b.dir.x*b.distance,z:b.fromPoint.z+b.dir.z*b.distance},z={x:b.fromPoint.x+b.dir.x*n,z:b.fromPoint.z+b.dir.z*n};const hit=m.units.filter(u=>u!==p&&u.alive&&!building(u)&&u.kind!=='theresisClone'&&!u.chess23&&(u.team===p.team?u.kind==='hero':legal(m,p,u))).map(u=>({u,t:projection(u,a,z,1.1)})).filter(v=>v.t!==null).sort((a,b)=>a.t-b.t||String(a.u.id).localeCompare(String(b.u.id)))[0]?.u;
      if(hit){let healed=0,mp=0,refreshed=null;if(hit.team===p.team){healed=m.heal(hit,hit.maxHp*V.e.ally[b.rank-1],p,'ability');const before=hit.mp;hit.mp=Math.min(hit.maxMp,hit.mp+hit.maxMp*V.e.ally[b.rank-1]);mp=hit.mp-before;refreshed=m.theresisRefreshLongest(hit);}else context(m,b.group,()=>m.damage(p,hit,p.ad*V.e.ad[b.rank-1],false,true,1));event(m,'theresisE','orbHit',p,{orbId:b.orbId,to:hit.id,team:hit.team,heal:healed,mp,refreshedSlot:refreshed,x:hit.x,z:hit.z});}
      else if(n<V.e.range-EPS){b.distance=n;orbs.push(b);}else event(m,'theresisE','orbEnd',p,{orbId:b.orbId,reason:'range',x:z.x,z:z.z});
    }m.theresisOrbs=orbs;
  }
  function follow(m,p,u,dt) {const meta=u.theresisClone;if(!meta.followOwner)return;const a=meta.orbitIndex*Math.PI*2/3,goal=position(m,p,{x:p.x+Math.cos(a)*V.r.radius,z:p.z+Math.sin(a)*V.r.radius},u.id);if(!goal)return;const travel=Math.max(0,p.speed||15)*dt,others=clones(m,p).filter(v=>v!==u),dist=D(u,goal);if(dist<.05){if(!(u.anim==='attack'&&u.animUntil>m.t))u.anim='idle';return;}
    // Existing Navigator supplies wall-aware paths; cap each movement step and
    // reject crossing/colliding steps instead of teleporting to the orbit point.
    if(!u.theresisPath||m.t>(u.theresisPathAt||0)+.35||D(goal,u.theresisGoal||goal)>1){u.theresisGoal=goal;u.theresisPath=m.nav.path?.(point(u),goal)||[goal];u.theresisPathAt=m.t;}
    const path=u.theresisPath;while(path.length&&D(u,path[0])<.4)path.shift();const target=path[0]||goal,delta=D(u,target);if(delta<.01)return;const step=Math.min(travel,delta),v=m.nav.resolve(u.x+(target.x-u.x)/delta*step,u.z+(target.z-u.z)/delta*step);
    if(D(u,v)>travel+.05||D(p,v)<2.2-EPS||others.some(c=>D(c,v)<2.2-EPS)||!m.nav.walkLine24(u,v))return;
    u.x=v.x;u.z=v.z;if(!(u.anim==='attack'&&u.animUntil>m.t))u.anim='move';u.face=target.z>=u.z?1:-1;
  }
  P.tick=function(dt=.05) {const before=this.t;for(const p of this.players.filter(is)){const s=state(p);if(s.shield&&(!p.alive||s.shield.until<=this.t+EPS))endShield(this,p,p.alive?'expired':'ownerDeath');if(s.r?.active&&(!p.alive||s.r.until<=this.t+EPS))endR(this,p,p.alive?'expired':'ownerDeath');}
    const out=O.tick.call(this,dt),elapsed=Math.max(0,this.t-before);if(!elapsed)return out;
    for(const p of this.players.filter(is)){const s=state(p);decay(s.offense,this.t);decay(s.defense,this.t);if(!p.alive){cleanup(this,p,'ownerDeath');s.wasAlive=false;}else{if(!s.wasAlive){s.wasAlive=true;s.offense={};s.defense={};}if(s.shield&&s.shield.until<=this.t+EPS)endShield(this,p,'expired');if(s.r?.active&&s.r.until<=this.t+EPS)endR(this,p,'expired');if(s.eRecast?.ready&&s.eRecast.until<=this.t+EPS)s.eRecast.ready=false;for(const u of clones(this,p))follow(this,p,u,elapsed);}
      if(s.qCharges<2){recharge(p);s.qRechargeRemaining-=elapsed*(p.buffs?.blue?1.2:1);while(s.qRechargeRemaining<=EPS&&s.qCharges<2){s.qCharges++;s.qRechargeRemaining=s.qCharges<2?s.qRechargeRemaining+cooldown(p,V.q.cd[Math.max(0,rank(p,0)-1)]):0;}}else s.qRechargeRemaining=0;syncQ(p);
      if(s.cast&&this.t>s.cast.launchAt+.6)s.cast=null;
    }advanceProjectiles(this,elapsed);this.units=this.units.filter(u=>u.kind!=='theresisClone'||!u.theresisRemoveAt||u.theresisRemoveAt>this.t);return out;
  };
  P.ai=function(p,dt,...a) {const out=O.ai.call(this,p,dt,...a);if(is(p)&&!blocked(this,p)&&this.t>=(p.theresisThinkAt||0)){p.theresisThinkAt=this.t+.35;const u=this.enemies(p,22).filter(u=>legal(this,p,u)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||D(a,p)-D(b,p))[0];if(u){if(state(p).eRecast?.ready)this.skill(p,1,u);if(u.kind==='hero')this.skill(p,2,p);if(D(p,u)<14)this.skill(p,1,p);this.skill(p,0,u);}}return out;};
  P.theresisState=function(p) {const s=state(p);return {version:1,qCharges:s.qCharges,qMax:2,qStoredCap:3,qRechargeRemaining:Math.max(0,s.qRechargeRemaining),qGapUntil:s.qGapUntil,shield:s.shield?{...s.shield}:null,eRecast:s.eRecast?{...s.eRecast}:null,r:s.r?{...s.r,cloneIds:s.r.cloneIds.slice()}:null,cast:s.cast?{kind:'q',castId:s.cast.castId,startedAt:s.cast.startedAt,launchAt:s.cast.launchAt,point:{...s.cast.point}}:null,offense:Object.entries(s.offense).map(([target,a])=>({target,...a,bonus:a.stacks*.015})),defense:Object.entries(s.defense).map(([source,a])=>({source,...a,reduction:a.stacks*.015}))};};
  P.snapshot=function(...a) {const out=O.snapshot.apply(this,a),lookup=new Map(this.units.map(u=>[u.id,u]));for(const row of [...out.units,...out.roster]){const u=lookup.get(row.id);if(is(u)){row.theresis=this.theresisState(u);row.shield=(u.shield||0)+(shield(this,u)?state(u).shield.value:0);}else if(u?.kind==='theresisClone'){row.theresisClone={...u.theresisClone};row.owner=u.owner;row.bodySize=1.1;}}return out;};
  P.theresisRules=function(){return JSON.parse(JSON.stringify(V));};
})(Match,SYSTEMS,FOUNTAIN18);
/* THERESIS_HERO_END */

/* THERESIS_TRIAL_RULES_BEGIN */
{const trialModule={exports:{}};(function(module){
'use strict';

const HERO='theresis', MAP='prts-duel149h', KEY='theresisTrial';
const CHEST={hp:3000,armor:50,mr:30,period:120,source:'trap_066_rarebox'};
const copy=x=>JSON.parse(JSON.stringify(x));
function isTrialConfig(c){return c?.theresisTrial?.enabled===true&&c.map?.id===MAP&&(c.map.teamSize===1||c.map.mode==='duel')&&c.training176!==true&&c.devSandbox!==true;}
function validateTheresisTrialRoster(c,seats){
  if(!isTrialConfig(c))throw Error('试炼必须使用正常1V1地图，不能开启训练营或沙盒');
  const a=seats.filter(p=>p.team==='A'),e=seats.filter(p=>p.team==='E');
  if(seats.length!==2||a.length!==1||e.length!==1||a[0].bot===true||a[0].hero===HERO||e[0].hero!==HERO||e[0].bot!==true||a[0].id!==c.theresisTrial.playerId)throw Error('试炼阵容必须为已有干员对战AI特雷西斯');
  const h=c.heroes?.[a[0].hero];if(!h||h.previewOnly||h.disabled||h.implemented===false||h.lockedByDefault&&!a[0].theresisTrialUnlocked&&!c.theresisUnlocked)throw Error('请选择已解锁的可用干员');
  return true;
}
function assertTheresisAccess(c,seats){
  if(c?.theresisTrial?.enabled===true)return validateTheresisTrialRoster(c,seats);
  for(const p of seats||[])if(p.hero===HERO){
    if(p.bot===true)throw Error('普通对局AI不能选择特雷西斯');
    if(!(c?.theresisUnlocked===true||c?.theresisUnlocks?.includes(KEY)||p.theresisTrialUnlocked===true))throw Error('请先完成特雷西斯的试炼');
  }
  return true;
}
function humanPool(heroes,seats=[]){return (Array.isArray(heroes)?heroes:Object.keys(heroes||{})).filter(k=>{
  const h=Array.isArray(heroes)?{}:heroes[k];return !['weedy','amiya'].includes(k)&&h&&h.previewOnly!==true&&h.disabled!==true&&h.implemented!==false&&(k!==HERO||h.trialUnlocked===true||seats.some(p=>!p.bot&&p.theresisTrialUnlocked===true));
});}
function createTheresisTrialConfig(base,options={}){
  const selected=base.maps17?.[MAP]||{};const c={...base,...selected,map:copy(selected.map||base.map),solids:copy(selected.solids||base.solids||[])};
  if(c.map?.id!==MAP)throw Error('试炼地图尚未载入');
  delete c.training176;delete c.draftRoles163;c.devSandbox=false;c.balance149k={version:1,heroes:{}};
  c.theresisTrial={enabled:true,playerId:options.playerId||'local23',matchId:String(options.matchId||'theresis-'+Date.now().toString(36))};
  return c;
}

function installTheresisTrial(Match,SYSTEMS){
  const P=Match.prototype;if(P.theresisTrialInstalled)return;
  Object.defineProperty(P,'theresisTrialInstalled',{value:true});
  Match.theresisTrialRules={assertTheresisAccess,validateTheresisTrialRoster,createTheresisTrialConfig,humanPool};
  const O={};for(const k of ['base149k','damage','tick','snapshot','ai','intent','devAllowed101','applyBalance149k'])O[k]=P[k];
  function state(m){return m.theresisTrialState||(m.theresisTrialState={version:1,matchId:m.c.theresisTrial.matchId,playerId:m.c.theresisTrial.playerId,nextAt:120,spawnSeq:0,slots:[],rewards:{},initialized:false,completed:null,invalidated:null});}
  function valid(m){return isTrialConfig(m.c);}
  // Gate by the trial marker, even if a debug caller tries to flip sandbox flags.
  function trial(m){return m.c?.theresisTrial?.enabled===true;}
  P.devAllowed101=function(...args){return trial(this)?false:O.devAllowed101.apply(this,args);};
  P.applyBalance149k=function(...args){if(trial(this))throw Error('试炼中禁用数值调试');return O.applyBalance149k.apply(this,args);};
  function emit(m,phase,data={}){m.emit({type:'theresisTrial',phase,matchId:state(m).matchId,...data});}
  function inside(b,p){const dx=p.x-b.x,dz=p.z-b.z,c=Math.cos(b.a||0),s=Math.sin(b.a||0),x=dx*c+dz*s,z=-dx*s+dz*c;return x*x/(b.rx*b.rx)+z*z/(b.rz*b.rz)<=1+1e-7;}
  function setup(m){
    const s=state(m);if(s.initialized)return s;validateTheresisTrialRoster(m.c,m.players);
    const brushes=(m.map.brushes||[]).filter(b=>b.rx>0&&b.rz>0).slice().sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
    const picks=[];
    for(const b of brushes){if(picks.length&&((b.z-b.x)*(picks[0].brush.z-picks[0].brush.x)>=0))continue;
      let pt=null;seek:for(const scale of [0,.2,.4,.6])for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){const q={x:b.x+Math.cos(angle)*b.rx*scale,z:b.z+Math.sin(angle)*b.rz*scale};const r=m.nav.resolve(q.x,q.z);if(inside(b,r)){pt=r;break seek;}}
      if(pt)picks.push({brush:b,point:pt});if(picks.length===2)break;
    }
    if(picks.length!==2)throw Error('试炼中场两侧草丛没有安全刷点');
    s.slots=picks.map((v,i)=>({slot:i,brushId:v.brush.id,x:v.point.x,z:v.point.z,unitId:null}));s.initialized=true;emit(m,'started',{playerId:s.playerId,slots:s.slots.map(v=>({...v}))});return s;
  }
  function reward(m,source,u){
    if(u.trialRewarded)return;u.trialRewarded=true;u.trialDeathAt=m.t;
    const owner=m.heroOwner170?.(source)||(source?.kind==='hero'?m.players.find(p=>p===source):null);
    if(!owner||!['A','E'].includes(owner.team))return;
    const s=state(m),r=s.rewards[owner.id]||(s.rewards[owner.id]={killCount:0,hp:0,ad:0,armor:0,gold:0}),factor=Math.pow(1.2,r.killCount);
    const a={gold:Math.round(500*factor),hp:100*factor,ad:30*factor,armor:30*factor};r.killCount++;for(const k of ['hp','ad','armor','gold'])r[k]+=a[k];
    const hp=owner.hp,max=owner.maxHp;m.stats(owner);owner.hp=owner.alive?Math.min(owner.maxHp,hp+Math.max(0,owner.maxHp-max)):0;m.credit(owner,a.gold,u);
    emit(m,'chestReward',{to:owner.id,team:owner.team,chestId:u.id,slot:u.theresisTrialChest.slot,killCount:r.killCount,reward:a,bonus:{hp:r.hp,ad:r.ad,armor:r.armor}});
  }
  P.base149k=function(p,...args){const base=O.base149k.call(this,p,...args),r=valid(this)&&this.theresisTrialState?.rewards[p?.id];return r?{...base,hp:(base.hp||0)+r.hp,ad:(base.ad||0)+r.ad,armor:(base.armor||0)+r.armor}:base;};
  P.damage=function(source,u,...args){
    if(!valid(this))return O.damage.call(this,source,u,...args);
    const s=setup(this),alive=!!u?.alive,seq=this.eventSeq,result=O.damage.call(this,source,u,...args);
    if(alive&&u&&!u.alive&&u.hp<=0&&this.units.includes(u)){
      if(u.kind==='trialChest')reward(this,source,u);
      if(u.id==='baseE'&&u.kind==='base'&&u.team==='E'&&this.result==='A'&&!s.invalidated&&!s.completed){
        const owner=this.heroOwner170?.(source)||source,end=this.events.find(e=>e.id>seq&&e.type==='end'&&e.winner==='A');
        if(owner?.team==='A'&&end){s.completed={winner:'A',source:'baseDeath',baseId:'baseE',at:this.t,matchId:s.matchId,endEventId:end.id,playerId:s.playerId};emit(this,'completed',{completion:{...s.completed}});}
      }
    }
    return result;
  };
  P.tick=function(dt=.05){
    if(!valid(this))return O.tick.call(this,dt);const s=setup(this),out=O.tick.call(this,dt);
    if(!this.result&&this.t+1e-7>=s.nextAt){const scheduledAt=Math.floor((this.t+1e-7)/120)*120;s.nextAt=scheduledAt+120;
      for(const slot of s.slots){if(this.units.some(u=>u.id===slot.unitId&&u.alive))continue;
        const id='theresis-trial-chest-'+(++s.spawnSeq),u=this.add({id,kind:'trialChest',team:'N',name:'尖刺宝箱',x:slot.x,z:slot.z,home:{x:slot.x,z:slot.z},maxHp:3000,hp:3000,armor:50,mr:30,ad:0,speed:0,range:0,cd:999,atkCd:999,respawn:0,noBounty149f:true,items:[],buffs:{},target:null,theresisTrialChest:{slot:slot.slot,source:'trap_066_rarebox'}});slot.unitId=id;emit(this,'chestSpawn',{chestId:id,slot:slot.slot,scheduledAt,x:u.x,z:u.z});
      }
    }
    for(const u of this.units)if(u.kind==='trialChest'&&u.alive){u.x=u.home.x;u.z=u.home.z;u.target=null;u.dest=null;u.speed=0;}
    this.units=this.units.filter(u=>u.kind!=='trialChest'||u.alive||this.t-(u.trialDeathAt??this.t)<1);
    return out;
  };
  P.ai=function(p,dt,...rest){
    if(valid(this)&&p?.bot&&p.hp>p.maxHp*.35&&!this.players.some(q=>q.alive&&q.team!==p.team&&this.visible(p.team,q)&&Math.hypot(q.x-p.x,q.z-p.z)<p.range+4)){
      const u=this.units.filter(q=>q.kind==='trialChest'&&q.alive&&Math.hypot(q.x-p.x,q.z-p.z)<25).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
      if(u){p.target=u.id;if(Math.hypot(u.x-p.x,u.z-p.z)>p.range||!this.visible(p.team,u)||!this.clearLine23(p,u))this.navigate(p,u,dt);else{p.goal=p.path=p.dest=p.pathGoal=null;p.input={x:0,z:0};p.inputTime=0;this.attack(p,u);}return;}
    }return O.ai.call(this,p,dt,...rest);
  };
  P.intent=function(id,c,...args){if(trial(this)&&['surrender','disconnect','leave','dev','training176','dev101','balance149k','level','gold','cooldown'].includes(c?.type)){state(this).invalidated=c.type;emit(this,'invalidated',{reason:c.type});if(['dev','training176','dev101','balance149k','level','gold','cooldown'].includes(c.type))return false;}return O.intent.call(this,id,c,...args);};
  P.snapshot=function(team){const out=O.snapshot.call(this,team);if(!valid(this))return out;const s=setup(this);
    out.theresisTrial={version:1,matchId:s.matchId,playerId:s.playerId,nextChestAt:s.nextAt,rewards:copy(s.rewards),slots:copy(s.slots),completion:s.completed?copy(s.completed):null,invalidated:s.invalidated};
    for(const row of out.units){const u=this.units.find(u=>u.id===row.id);if(u?.kind==='trialChest')row.theresisTrialChest={...u.theresisTrialChest};if(s.rewards[row.id])row.theresisTrialReward={...s.rewards[row.id]};}
    for(const row of out.roster||[])if(s.rewards[row.id])row.theresisTrialReward={...s.rewards[row.id]};return out;
  };
}
module.exports={installTheresisTrial,createTheresisTrialConfig,validateTheresisTrialRoster,assertTheresisAccess,humanPool,isTrialConfig,CHEST};

})(trialModule);trialModule.exports.installTheresisTrial(Match,SYSTEMS);module.exports.TheresisTrial=trialModule.exports;}
/* THERESIS_TRIAL_RULES_END */
/* JIAN193_LOGIC_BEGIN */
(function installJian193(Match,SYSTEMS,FOUNTAIN18){
 const P=Match.prototype;if(P.jianInstalled193)return;Object.defineProperty(P,'jianInstalled193',{value:true});
 const O={};for(const k of ['stats','skill','learn','tick','damage','attack','move','ai','snapshot','equipmentResist160','schwarzUntargetable149m','control23'])O[k]=P[k];
 const EPS=1e-7,HERO='jian',CODE=18.75,V={q:{flat:[20,30,40,50,60],ad:1,cd:[8,7.5,7,6.5,6],duration:5,rangeBonus:100/CODE,angle:120,slow:.25,critSlow:.25,slowDuration:1},e:{flat:[30,45,60,75,90],ad:.4,shiver:[.35,.4,.45,.5,.55],lock:275/CODE,dash:275/CODE,behind:1.5,width:2.2,endRadius:8,gap:2.5,charges:2},r:{flat:[60,90,120],ad:.25,range:400/CODE,width:2.2,untargetable:.3,lock:.5,shiver:.5,window:6,recasts:3,cd:[140,133,126]},passive:{critMin:.10,critMax:.25,ignoreMin:.10,ignoreMax:.20,shiver:.6}};
 const is=p=>p?.kind==='hero'&&p.hero===HERO,D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pos=p=>({x:p.x,z:p.z}),building=u=>['tower','base','building'].includes(u?.kind),level=p=>Math.max(0,Math.min(1,((p.level||1)-1)/17)),rank=(p,i)=>Math.max(0,Math.min(i===2?3:5,Math.trunc(p.skillLv?.[i]||0))),cool=(p,n)=>n*100/(100+Math.max(-90,Number(p.haste)||0));
 function state(p){const s=p.jian186||(p.jian186={charges:1,gap:0,casts:0,lastHit:null});if(!s.j193)s.j193={qUntil:0,qRank:0,rUntil:0,rRemaining:0,rInvulnerableUntil:0,rLockUntil:0,sequence:0};return s.j193;}
 function blocked(m,p,moving=false){return !p?.alive||p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t||is(p)&&state(p).rLockUntil>m.t+EPS||moving&&p.root23>0;}
 function invulnerable(m,u){return is(u)&&state(u).rInvulnerableUntil>m.t+EPS;}
 function legal(m,p,u){return u?.alive&&u!==p&&u.team!==p.team&&!building(u)&&!u.chess23&&!m.schwarzUntargetable149m?.(u)&&!(u.shop160?.stasis>m.t)&&!(u.timeEnd159F?.until>m.t);}
 function event(m,p,phase,data={}){m.emit({type:'jian193',hero:HERO,from:p.id,phase,x:p.x,z:p.z,...data});}
 function cancelBasic(m,p,reason='skill'){const a=p.attack188;if(a?.phase==='windup'){a.phase='cancelled';a.reason=reason;a.cancelledAt=m.t;p.attackMoveUntil153=0;m.emit({type:'attackCancel188',from:p.id,hero:p.hero,attack188Id:a.id,reason,x:p.x,z:p.z});}}
 function animate(m,p,slot,life){cancelBasic(m,p);m.cancelRecall(p,'施放技能');p.anim='attack';p.animUntil=m.t+life;p.jianAnim193={slot,startedAt:m.t,until:p.animUntil};}
 function announce(m,p,slot,phase,castId,from,to,extra={}){event(m,p,phase,{slot,castId,ox:from.x,oz:from.z,x:to.x,z:to.z,fromPoint:from,toPoint:to,...extra});}
 function sequence(p){return p.id+'-jian193-'+(++state(p).sequence);}
 function recovery(p){const s=p.jian186;if(s&&s.charges<=0&&(p.skillCd?.[1]||0)<=EPS)s.charges=1;}
 function shivers(u){return u.jianShivers193||(u.jianShivers193={});}
 function activeShiver(m,u,owner){return owner?u?.jianShivers193?.[owner]?.until>m.t+EPS:Object.values(u?.jianShivers193||{}).some(s=>s.until>m.t+EPS)||u?.shiver186?.until>m.t+EPS;}
 function aggregateShiver(m,u){const sources=Object.values(u?.jianShivers193||{}).filter(s=>s.until>m.t+EPS).map(s=>({...s}));if(u?.shiver186?.until>m.t+EPS&&!u.jianShivers193?.[u.shiver186.src])sources.push({...u.shiver186});sources.sort((a,b)=>b.until-a.until||String(a.src).localeCompare(String(b.src)));return sources.length?{...sources[0],sources}:null;}
 function applyShiver(m,p,u,duration,stack=false){
  if(!legal(m,p,u))return;const table=shivers(u),prior=table[p.id];if(prior?.until>m.t+EPS&&!stack)return;
  const s=prior?.until>m.t+EPS?{until:prior.until+duration,stacks:prior.stacks+1,src:p.id}:{until:m.t+duration,stacks:1,src:p.id};table[p.id]=s;u.shiver186={...s};cancelBasic(m,u,'shiver');event(m,p,'shiver',{to:u.id,x:u.x,z:u.z,duration,until:s.until,stacks:s.stacks,stack});
 }
 function landed(m,p,u,hp,shield,seq){return u.hp<hp-EPS||(u.shield||0)<shield-EPS||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&((e.n||0)>0||(e.absorbed171||0)>0));}
 function packet(m,p,u,n,slot,forcedCrit=false){
  if(!legal(m,p,u))return false;const hp=u.hp,shield=u.shield||0,seq=m.eventSeq||0,prior=m.critContext1517;
  if(forcedCrit)m.critContext1517={from:p.id,chance:1,multiplier:Math.max(1,p.critDamage||1.5),rolled:true,critical:true,seq:m.critSeq1517=(m.critSeq1517||0)+1,depth:0,currentHit:false,exclude:0};
  try{m.damage(p,u,n,false,false,slot);}finally{m.critContext1517=prior;}
  return landed(m,p,u,hp,shield,seq);
 }
 function pathDistance(u,a,b){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((u.x-a.x)*dx+(u.z-a.z)*dz)/l)):0;return Math.hypot(u.x-a.x-t*dx,u.z-a.z-t*dz);}
 function pathTargets(m,p,a,b,width){return m.units.filter(u=>legal(m,p,u)&&pathDistance(u,a,b)<=width/2+(u.bodySize||u.r172||1));}
 function dashLanding(m,from,raw){
  const distance=D(from,raw);if(distance<EPS)return from;const steps=Math.max(1,Math.ceil(distance/.2));let last=from;
  for(let i=1;i<=steps;i++){const f=i/steps,c={x:from.x+(raw.x-from.x)*f,z:from.z+(raw.z-from.z)*f},r=m.nav?.resolve?m.nav.resolve(c.x,c.z):c;if(D(c,r)>.05||m.nav?.walkLine24&&!m.nav.walkLine24(from,c))break;last=c;}return last;
 }
 function blinkLanding(m,from,aim){const length=D(from,aim);if(length<EPS)return from;const travel=Math.min(length,V.r.range),dx=(aim.x-from.x)/length,dz=(aim.z-from.z)/length;for(let n=travel;n>=0;n-=.2){const c={x:from.x+dx*n,z:from.z+dz*n},r=m.nav?.resolve?m.nav.resolve(c.x,c.z):c;if(D(c,r)<=.05)return c;}return from;}
 function q(m,p){const s=state(p),lv=rank(p,0),sk=m.c.heroes[HERO].skills[0];if(!lv||s.qUntil>m.t+EPS||p.skillCd[0]>EPS||p.mp<sk.mana)return false;p.mp-=sk.mana;p.skillCd[0]=cool(p,V.q.cd[lv-1]);s.qUntil=m.t+V.q.duration;s.qRank=lv;animate(m,p,0,.25);m.stats(p);announce(m,p,0,'qReady',sequence(p),pos(p),pos(p),{until:s.qUntil,rank:lv,range:p.range});return true;}
 function e(m,p){
  recovery(p);const s=state(p),legacy=p.jian186,lv=rank(p,1),sk=m.c.heroes[HERO].skills[1];if(!lv||legacy.gap>m.t+EPS||legacy.charges<=0||p.skillCd[1]>EPS||p.mp<sk.mana||p.root23>0)return false;
  const candidates=m.units.filter(u=>legal(m,p,u)&&D(p,u)<=V.e.lock&&m.visible(p.team,u));candidates.sort((a,b)=>(b.kind==='hero')-(a.kind==='hero')||D(p,a)-D(p,b)||String(a.id).localeCompare(String(b.id)));const target=candidates[0];if(!target)return false;
  const from=pos(p),d=D(from,target),dir=d>EPS?{x:(target.x-from.x)/d,z:(target.z-from.z)/d}:{x:p.face||1,z:0},travel=Math.min(d+V.e.behind,V.e.dash),raw={x:from.x+dir.x*travel,z:from.z+dir.z*travel},to=dashLanding(m,from,raw),reached=d<=V.e.dash+EPS&&D(to,target)<=V.e.behind+EPS&&(!m.nav?.walkLine24||m.nav.walkLine24(from,pos(target)));
  if(D(from,to)<.05)return false;p.mp-=sk.mana;animate(m,p,1,.55);p.x=to.x;p.z=to.z;p.path=p.dest=p.pathGoal=p.goal=null;p.input={x:0,z:0};p.inputTime=0;p.face=dir.z>=0?1:-1;
  const castId=sequence(p),hits=new Set(),hitCounts=new Map();let hitHero=false;announce(m,p,1,'eDash',castId,from,to,{target:target.id,reached,width:V.e.width,endRadius:V.e.endRadius,animationUntil:p.animUntil});
  const path=pathTargets(m,p,from,to,V.e.width),base=V.e.flat[lv-1]+V.e.ad*p.ad;
  for(let index=0;index<3;index++){if(index===2&&!reached)break;const list=index<2?path:m.units.filter(u=>legal(m,p,u)&&D(u,to)<=V.e.endRadius);for(const u of list){const repeats=hitCounts.get(u.id)||0;if(packet(m,p,u,base*(repeats? .2:1),1,true)){hitCounts.set(u.id,repeats+1);hits.add(u.id);if(u.kind==='hero')hitHero=true;applyShiver(m,p,u,V.e.shiver[lv-1],true);}}announce(m,p,1,'eSlash',castId,from,to,{index,reached,width:V.e.width,endRadius:V.e.endRadius,targets:[...hits]});}
  legacy.casts++;legacy.charges--;if(hitHero&&legacy.charges<V.e.charges)legacy.charges++;if(legacy.charges<=0)p.skillCd[1]=cool(p,(sk.cd||20)*(1-.05*(lv-1)));legacy.gap=m.t+V.e.gap;legacy.lastHit=hits.size;return true;
 }
 function r(m,p,point){
  const s=state(p),lv=rank(p,2),sk=m.c.heroes[HERO].skills[2],recast=s.rUntil>m.t+EPS&&s.rRemaining>0;if(!lv||p.root23>0||!Number.isFinite(point?.x)||!Number.isFinite(point?.z)||D(p,point)<.001||!recast&&(p.skillCd[2]>EPS||p.mp<sk.mana))return false;
  const from=pos(p),to=blinkLanding(m,from,point);if(D(from,to)<.05)return false;const castId=sequence(p);if(recast)s.rRemaining--;else{p.mp-=sk.mana;p.skillCd[2]=cool(p,V.r.cd[lv-1]);s.rUntil=m.t+V.r.window;s.rRemaining=V.r.recasts;}
  animate(m,p,2,V.r.lock);p.x=to.x;p.z=to.z;p.path=p.dest=p.pathGoal=p.goal=null;p.input={x:0,z:0};p.inputTime=0;p.face=to.z>=from.z?1:-1;s.rInvulnerableUntil=m.t+V.r.untargetable;s.rLockUntil=m.t+V.r.lock;const detonateAt=s.rLockUntil,damage=V.r.flat[lv-1]+V.r.ad*p.ad,life=s.life||0;
  announce(m,p,2,'rBlink',castId,from,to,{rank:lv,recast,remaining:s.rRemaining,until:s.rUntil,invulnerableUntil:s.rInvulnerableUntil,detonateAt,width:V.r.width});
  m.pending13.push({at:detonateAt,run:()=>{if(!p.alive||(s.life||0)!==life)return;const hits=new Set(),hitCounts=new Map();for(let index=0;index<3;index++){for(const u of pathTargets(m,p,from,to,V.r.width)){const repeats=hitCounts.get(u.id)||0;if(packet(m,p,u,damage*(repeats? .2:1),2)){hitCounts.set(u.id,repeats+1);hits.add(u.id);applyShiver(m,p,u,V.r.shiver,true);}}announce(m,p,2,'rDetonate',castId,from,to,{index,width:V.r.width,targets:[...hits]});}}});return true;
 }
 P.stats=function(p,...a){const out=O.stats.call(this,p,...a);if(is(p)){const s=state(p),t=level(p);p.critChance=Math.max(0,Math.min(1,(p.critChance||0)+V.passive.critMin+(V.passive.critMax-V.passive.critMin)*t));if(s.qUntil>this.t+EPS)p.range+=V.q.rangeBonus;}return out;};
 P.learn=function(p,i,...a){if(!is(p)||i!==0&&i!==1)return O.learn.call(this,p,i,...a);const n=rank(p,i);if(!(p.points>0)||n>=5||p.level<1+n*2)return false;p.points--;p.skillLv[i]=n+1;return true;};
 P.equipmentResist160=function(p,u,magic,...a){const n=O.equipmentResist160.call(this,p,u,magic,...a);return is(p)&&!magic&&activeShiver(this,u,p.id)?n*(1-(V.passive.ignoreMin+(V.passive.ignoreMax-V.passive.ignoreMin)*level(p))):n;};
 P.schwarzUntargetable149m=function(u,...a){return invulnerable(this,u)||O.schwarzUntargetable149m.call(this,u,...a);};
 P.control23=function(u,...a){if(invulnerable(this,u))return;return O.control23.call(this,u,...a);};
 P.attack=function(p,u,...a){if(activeShiver(this,p)||invulnerable(this,u)||is(p)&&blocked(this,p))return false;return O.attack.call(this,p,u,...a);};
 P.move=function(p,...a){if(is(p)&&state(p).rLockUntil>this.t+EPS)return false;return O.move.call(this,p,...a);};
 // The bounded patch routes the established inner skill dispatcher here, so
 // item spellblade/eternity/actualize middleware still owns the real cast.
 P.jianSkill193=function(p,i,point){if(!is(p)||blocked(this,p))return false;if(i===0)return q(this,p);if(i===1)return e(this,p);if(i===2)return r(this,p,point);return false;};
 P.ai=function(p,dt,...a){const out=O.ai.call(this,p,dt,...a);if(!is(p)||this.result||blocked(this,p)||this.trainingState176?.controls.ai===false&&(this.c.training176===true||this.c.devSandbox===true))return out;const s=state(p);if(s.rRemaining>0&&s.rUntil>this.t+EPS&&this.t>=(s.aiThinkAt||0)){s.aiThinkAt=this.t+.35;const u=this.enemies(p,V.r.range).filter(u=>legal(this,p,u)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||D(p,a)-D(p,b))[0];if(u){const point=D(p,u)>.1?pos(u):{x:p.x+3*(p.face||1),z:p.z};this.skill(p,2,point);}}return out;};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...a){
  // Disarm cancels windup and rejects new attacks. A projectile which was
  // already launched before the shiver remains a valid committed attack.
  if(invulnerable(this,u))return 0;
  if(!is(p)||this.jianDepth193>0||this.itemProcDepth160||p.legacyExtra154)return O.damage.call(this,p,u,n,magic,trueDmg,slot,...a);
  const s=state(p),basic=slot===null&&!magic&&!trueDmg&&n>0&&legal(this,p,u),empowered=basic&&s.qUntil>this.t+EPS,seq=this.eventSeq||0,hp=u?.hp,shield=u?.shield||0;
  let targets=[],direction,rankQ=0,sweepRange=0,sweepCritChance=0,qUntilBefore=0;if(empowered){rankQ=s.qRank;qUntilBefore=s.qUntil;sweepRange=Math.max(0,p.range||0);sweepCritChance=Math.max(0,Math.min(1,p.critChance||0));s.qUntil=0;s.qRank=0;const from=pos(p),d=D(p,u)||1;direction={x:(u.x-p.x)/d,z:(u.z-p.z)/d};targets=this.units.filter(v=>legal(this,p,v)&&D(p,v)<=sweepRange+(v.bodySize||v.r172||.75)&&((v.x-p.x)*direction.x+(v.z-p.z)*direction.z)/Math.max(EPS,D(p,v))>=.5-EPS);n=(n+V.q.flat[rankQ-1]+V.q.ad*p.ad)*.5;this.stats(p);}
  let out;this.jianDepth193=(this.jianDepth193||0)+1;try{out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...a);}finally{this.jianDepth193--;}
  const hit=basic&&landed(this,p,u,hp,shield,seq),critical=this.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.critical1517&&((e.n||0)>0||(e.absorbed171||0)>0));if(empowered&&!hit&&p.alive&&s.qUntil===0&&qUntilBefore>this.t+EPS){s.qUntil=qUntilBefore;s.qRank=rankQ;this.stats(p);}if(hit&&critical)applyShiver(this,p,u,V.passive.shiver,false);
  if(empowered&&hit){const castId=sequence(p),all=[u];for(const v of targets)if(v!==u){if(packet(this,p,v,(p.ad+V.q.flat[rankQ-1]+V.q.ad*p.ad)*.5,0,critical)){all.push(v);if(critical)applyShiver(this,p,v,V.passive.shiver,false);}}
   for(const v of all){v.slow=Math.max(v.slow||0,V.q.slowDuration);v.slowPct23=Math.max(v.slowPct23||0,V.q.slow+V.q.critSlow*sweepCritChance);}announce(this,p,0,'qSweep',castId,pos(p),pos(u),{rank:rankQ,angle:V.q.angle,range:sweepRange,critical,critChance:sweepCritChance,targets:all.map(v=>v.id)});
  }return out;
 };
 P.tick=function(dt=.05,...a){const out=O.tick.call(this,dt,...a);for(const p of this.players){if(is(p)){const s=state(p);recovery(p);if(!p.alive){if(!s.dead){s.dead=true;s.life=(s.life||0)+1;s.qUntil=s.rUntil=s.rRemaining=s.rInvulnerableUntil=s.rLockUntil=0;}}else s.dead=false;if(s.qUntil>0&&s.qUntil<=this.t+EPS){s.qUntil=0;s.qRank=0;this.stats(p);}if(s.rUntil<=this.t+EPS)s.rRemaining=0;}}for(const u of this.units){for(const[owner,s]of Object.entries(u.jianShivers193||{}))if(s.until<=this.t+EPS)delete u.jianShivers193[owner];const aggregate=aggregateShiver(this,u);if(aggregate)u.shiver186={until:aggregate.until,stacks:aggregate.stacks,src:aggregate.src};else if(u.shiver186)delete u.shiver186;}return out;};
 P.snapshot=function(...a){const out=O.snapshot.apply(this,a),lookup=new Map(this.units.map(u=>[u.id,u]));for(const row of[...out.units,...out.roster]){const u=lookup.get(row.id);if(!u)continue;if(is(u)){const s=state(u),e=u.jian186;row.jian193={...s,eCharges:e.charges,eMax:V.e.charges,eGapUntil:e.gap,animation:u.jianAnim193?{...u.jianAnim193}:null};}const aggregate=aggregateShiver(this,u);if(aggregate)row.shiver193=aggregate;}return out;};
 P.jianRules193=function(){return JSON.parse(JSON.stringify(V));};
})(Match,SYSTEMS,FOUNTAIN18);
/* JIAN193_LOGIC_END */
/* TEXAS193_LOGIC_BEGIN */
/* TEXAS194_RULES_BEGIN */
(function installTexas193(Match,SYSTEMS){
 const P=Match.prototype;if(P.texasInstalled193)return;Object.defineProperty(P,'texasInstalled193',{value:true});
 const O={};for(const k of ['stats','skill','tick','damage','attack','move','intent','ai','snapshot','equipmentResist160','visible'])O[k]=P[k];
 const EPS=1e-7,V={passive:{base:[55,65,75],ad:.30,ap:.70,max:2,as:.80},q:{base:[60,65,70,75,85],ad:.30,ap:.60,range:10,angle:120,edge:8,silence:1,windup:.22,dash:5,cd:5},e:{base:[70,75,80,85,95],ap:.75,range:14,behind:1.8,width:3,mr:.15,mrTime:1.5,killWindow:6,revealRange:28,revealTime:4,recastWindow:8,cd:12},r:{base:[150,175,210],ap:.80,range:16,radius:7,stun:1.5,rain:[30,50,70],rainAp:.10,rainRadius:9,duration:5,ticks:5,cap:600,cd:[60,50,45]}};
 const is=p=>p?.kind==='hero'&&p.hero==='texas2',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pos=p=>({x:p.x,z:p.z}),building=u=>['tower','base','building','construct'].includes(u?.kind),rank=(p,i)=>Math.max(0,Math.min(i===2?3:5,p.skillLv?.[i]|0)),cool=(p,n)=>n*100/(100+Math.max(0,p.haste||0));
 function state(p){return p.texas193||(p.texas193={stacks:0,sequence:0,life:0,qWindupUntil:0,qDashQueued:null,eKillWindowUntil:0,eRecastUntil:0,eRecastAvailable:false,rUntil:0,rNextTick:0,rTicks:0});}
 function disabled(m,p,moving=false){return !p?.alive||p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t||moving&&p.root23>0;}
 function locked(m,p){return is(p)&&state(p).qWindupUntil>m.t+EPS;}
 function legal(m,p,u){return u?.alive&&u!==p&&u.team!==p.team&&!building(u)&&!u.chess23&&!m.schwarzUntargetable149m?.(u)&&!(u.shop160?.stasis>m.t)&&!(u.timeEnd159F?.until>m.t);}
 function emit(m,p,phase,data={}){m.emit({type:'texas193',hero:'texas2',from:p.id,phase,x:p.x,z:p.z,...data});}
 function seq(p){return p.id+'-texas193-'+(++state(p).sequence);}
 function announce(m,p,phase,slot,castId,from,to,extra={}){emit(m,p,phase,{slot,castId,ox:from.x,oz:from.z,x:to.x,z:to.z,fromPoint:from,toPoint:to,...extra});}
 function cancelAttack(m,p){const a=p.attack188;if(a?.phase==='windup'){a.phase='cancelled';a.reason='skill';a.cancelledAt=m.t;p.attackMoveUntil153=0;m.emit({type:'attackCancel188',from:p.id,hero:p.hero,attack188Id:a.id,reason:'skill',x:p.x,z:p.z});}}
 function animate(m,p,slot,life){cancelAttack(m,p);m.cancelRecall(p,'施放技能');p.anim='attack';p.animUntil=m.t+life;state(p).animation={slot,startedAt:m.t,until:p.animUntil};}
 function stop(p){p.path=p.dest=p.pathGoal=p.goal=null;p.target=null;p.attackUntil=0;p.input={x:0,z:0};p.inputTime=0;}
 function empower(m,p,slot,castId){const s=state(p);s.stacks=Math.min(V.passive.max,s.stacks+1);m.stats(p);emit(m,p,'passiveReady',{slot,castId,stacks:s.stacks});}
 function magicShield(m,u){const s=u?.shop160?.magicShield;return s?.end>m.t+EPS?Math.max(0,Number(s.n)||0):0;}
 function landed(m,p,u,hp,shield,at,magicBefore=0){return u.hp<hp-EPS||(u.shield||0)<shield-EPS||magicShield(m,u)<magicBefore-EPS||m.events.some(e=>e.id>at&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&(e.n>0||e.absorbed171>0));}
 function packet(m,p,u,n,slot){if(!legal(m,p,u))return false;const hp=u.hp,shield=u.shield||0,magicBefore=magicShield(m,u),at=m.eventSeq||0;m.texasDepth193=(m.texasDepth193||0)+1;try{m.damage(p,u,n,true,false,slot);}finally{m.texasDepth193--;}return landed(m,p,u,hp,shield,at,magicBefore);}
 function landing(m,from,raw){const distance=D(from,raw);if(distance<EPS)return from;let last=from;const steps=Math.ceil(distance/.15);for(let i=1;i<=steps;i++){const f=i/steps,c={x:from.x+(raw.x-from.x)*f,z:from.z+(raw.z-from.z)*f},r=m.nav?.resolve?m.nav.resolve(c.x,c.z):c;if(D(c,r)>.05||m.nav?.walkLine24&&!m.nav.walkLine24(from,c))break;last=c;}return last;}
 function blinkLanding194(m,from,raw){const distance=D(from,raw);if(!Number.isFinite(distance)||distance<EPS)return from;const steps=Math.max(1,Math.ceil(distance/.1));for(let i=0;i<=steps;i++){const f=1-i/steps,c={x:from.x+(raw.x-from.x)*f,z:from.z+(raw.z-from.z)*f},r=m.nav?.resolve?m.nav.resolve(c.x,c.z):c;if(D(c,r)<=.05&&(!m.nav?.walkClear24||m.nav.walkClear24(c.x,c.z)))return c;}return from;}
 function line(u,a,b){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((u.x-a.x)*dx+(u.z-a.z)*dz)/l)):0;return Math.hypot(u.x-a.x-t*dx,u.z-a.z-t*dz);}
 function direction(p,point){const d=Number.isFinite(point?.x)&&Number.isFinite(point?.z)?D(p,point):0;return d>.001?{x:(point.x-p.x)/d,z:(point.z-p.z)/d}:{x:p.face>=0?1:-1,z:0};}
 function pay(m,p,i,cd){const sk=m.c.heroes.texas2.skills[i];if(!rank(p,i)||p.skillCd[i]>EPS||p.mp<sk.mana)return false;p.mp-=sk.mana;p.skillCd[i]=cool(p,cd);return true;}
 function q(m,p,point){const s=state(p),lv=rank(p,0);if(!pay(m,p,0,V.q.cd))return false;const from=pos(p),dir=direction(p,point),castId=seq(p),until=m.t+V.q.windup;stop(p);animate(m,p,0,.48);s.qWindupUntil=until;s.qDashQueued=null;s.qCast={castId,from,dir,rank:lv,ad:p.ad,ap:p.ap||0,life:s.life};empower(m,p,0,castId);announce(m,p,'qStart',0,castId,from,{x:from.x+dir.x*V.q.range,z:from.z+dir.z*V.q.range},{rank:lv,range:V.q.range,angle:V.q.angle,edge:V.q.edge,until});return true;}
 function finishQ(m,p){const s=state(p),c=s.qCast;if(!c)return;const queued=s.qDashQueued;s.qCast=null;s.qWindupUntil=0;s.qDashQueued=null;if(disabled(m,p)||c.life!==s.life){emit(m,p,'cancel',{slot:0,castId:c.castId,reason:'interrupted'});return;}const hits=[],silenced=[];for(const u of m.units){if(!legal(m,p,u))continue;const distance=D(c.from,u),body=u.bodySize||u.r172||.75,dot=distance>EPS?((u.x-c.from.x)*c.dir.x+(u.z-c.from.z)*c.dir.z)/distance:1;if(distance>V.q.range+body||dot<.5-EPS)continue;if(packet(m,p,u,V.q.base[c.rank-1]+V.q.ad*c.ad+V.q.ap*c.ap,0)){hits.push(u.id);if(u.alive&&distance>=V.q.edge-body*.25){m.control23(u,'silence23',V.q.silence,p);m.recordHeroDebuff170?.(p,u,V.q.silence,1);silenced.push(u.id);}}}announce(m,p,'qSlash',0,c.castId,c.from,{x:c.from.x+c.dir.x*V.q.range,z:c.from.z+c.dir.z*V.q.range},{rank:c.rank,range:V.q.range,angle:V.q.angle,edge:V.q.edge,hitTargets:hits,silenced});if(queued&&!disabled(m,p,true)){const from=pos(p),to=landing(m,from,{x:from.x+queued.x*V.q.dash,z:from.z+queued.z*V.q.dash});p.x=to.x;p.z=to.z;announce(m,p,'qDash',0,c.castId,from,to,{range:V.q.dash,reached:D(from,to)>=V.q.dash-.05});}}
 function e(m,p,point){const s=state(p),lv=rank(p,1),recast=s.eRecastAvailable&&s.eRecastUntil>m.t+EPS;if(!lv||disabled(m,p,true)||!recast&&(p.skillCd[1]>EPS||p.mp<m.c.heroes.texas2.skills[1].mana))return false;const candidates=m.units.filter(u=>legal(m,p,u)&&D(p,u)<=V.e.range+(u.bodySize||.75)&&m.visible(p.team,u));if(!candidates.length)return false;const aim=Number.isFinite(point?.x)&&Number.isFinite(point?.z)?point:p;candidates.sort((a,b)=>D(a,aim)-D(b,aim)||D(p,a)-D(p,b));const target=candidates[0],from=pos(p),dir=direction(p,target),raw={x:target.x+dir.x*V.e.behind,z:target.z+dir.z*V.e.behind},to=blinkLanding194(m,from,raw);if(D(from,to)<.05)return false;const castId=seq(p);if(recast){s.eRecastAvailable=false;s.eRecastUntil=0;s.eKillWindowUntil=0;}else{if(!pay(m,p,1,V.e.cd))return false;s.eKillWindowUntil=m.t+V.e.killWindow;s.eResetUsed=false;}animate(m,p,1,.45);stop(p);p.x=to.x;p.z=to.z;empower(m,p,1,castId);announce(m,p,'eDash',1,castId,from,to,{rank:lv,target:target.id,range:V.e.range,width:V.e.width,recast,reached:D(to,raw)<.05,until:p.animUntil});const hits=[];for(const u of m.units){if(!legal(m,p,u)||line(u,from,to)>V.e.width/2+(u.bodySize||u.r172||.75) )continue;if(packet(m,p,u,V.e.base[lv-1]+V.e.ap*(p.ap||0),1)){hits.push(u.id);if(u.alive){u.texasMr193||={};u.texasMr193[p.id]={until:m.t+V.e.mrTime,pct:V.e.mr};m.recordHeroDebuff170?.(p,u,V.e.mrTime,V.e.mr);}}}announce(m,p,'eHit',1,castId,from,to,{rank:lv,target:target.id,width:V.e.width,recast,hitTargets:hits,mrUntil:m.t+V.e.mrTime});return true;}
 function r(m,p,point){const lv=rank(p,2);if(disabled(m,p,true)||!Number.isFinite(point?.x)||!Number.isFinite(point?.z)||D(p,point)<.001)return false;const from=pos(p),dir=direction(p,point),travel=Math.min(V.r.range,D(p,point)),to=blinkLanding194(m,from,{x:from.x+dir.x*travel,z:from.z+dir.z*travel});if(D(from,to)<.05||!pay(m,p,2,V.r.cd[lv-1]))return false;const s=state(p),castId=seq(p);animate(m,p,2,.5);stop(p);p.x=to.x;p.z=to.z;s.rUntil=m.t+V.r.duration;s.rNextTick=m.t+1;s.rTicks=0;s.rCast={castId,rank:lv,ap:p.ap||0,damage:{},life:s.life};empower(m,p,2,castId);announce(m,p,'rDash',2,castId,from,to,{rank:lv,range:V.r.range,radius:V.r.radius,rainRadius:V.r.rainRadius,until:s.rUntil});const hits=[];for(const u of m.units)if(legal(m,p,u)&&D(u,to)<=V.r.radius+(u.bodySize||.75)&&(!m.nav?.walkLine24||m.nav.walkLine24(to,u))&&packet(m,p,u,V.r.base[lv-1]+V.r.ap*(p.ap||0),2)){hits.push(u.id);if(u.alive)m.control23(u,'stun',V.r.stun,p);}announce(m,p,'rImpact',2,castId,from,to,{rank:lv,radius:V.r.radius,hitTargets:hits,stun:V.r.stun,until:s.rUntil});return true;}
 function rain(m,p){const s=state(p),c=s.rCast;if(!c)return;while(s.rTicks<V.r.ticks&&s.rNextTick<=m.t+EPS&&s.rNextTick<=s.rUntil+EPS){s.rTicks++;const hits=[],time=s.rNextTick;s.rNextTick++;for(const u of m.units){if(!legal(m,p,u)||D(p,u)>V.r.rainRadius+(u.bodySize||.75)||m.nav?.walkLine24&&!m.nav.walkLine24(p,u))continue;const spent=c.damage[u.id]||0,n=Math.min(Math.max(0,V.r.cap-spent),V.r.rain[c.rank-1]+V.r.rainAp*c.ap);if(n>0&&packet(m,p,u,n,2)){hits.push(u.id);c.damage[u.id]=spent+n;}}announce(m,p,'rRainTick',2,c.castId,pos(p),pos(p),{rank:c.rank,index:s.rTicks,radius:V.r.rainRadius,hitTargets:hits,tickAt:time,until:s.rUntil});}if(s.rTicks>=V.r.ticks||s.rUntil<m.t-EPS){emit(m,p,'rEnd',{slot:2,castId:c.castId,index:s.rTicks});s.rUntil=0;s.rNextTick=0;s.rCast=null;}}
 function resetE(m,p,victim){const s=state(p);if(!p.alive||s.eResetUsed||s.eKillWindowUntil<m.t-EPS||s.eKillWindowUntil<=0)return;s.eResetUsed=true;s.eKillWindowUntil=0;s.eRecastAvailable=true;s.eRecastUntil=m.t+V.e.recastWindow;const revealed=[];for(const u of m.players)if(u.alive&&u.team!==p.team&&D(p,u)<=V.e.revealRange){u.revealed||={};u.revealed[p.team]=Math.max(u.revealed[p.team]||0,m.t+V.e.revealTime);revealed.push(u.id);}emit(m,p,'eReset',{slot:1,castId:seq(p),victim:victim.id,until:s.eRecastUntil,revealUntil:m.t+V.e.revealTime,radius:V.e.revealRange,hitTargets:revealed});}
 P.stats=function(p,...a){const out=O.stats.call(this,p,...a);if(is(p)&&state(p).stacks>0){p.as=Math.min(2.5,p.as*(1+V.passive.as));p.atkCd=1/Math.max(.25,p.as);}return out;};
 P.move=function(p,...a){if(locked(this,p))return false;return O.move.call(this,p,...a);};
 P.attack=function(p,u,...a){if(is(p)&&(locked(this,p)||!p.alive||p.stun>0||p.suppress23>0||p.air149y?.until>this.t||p.timeEnd159F?.until>this.t||p.shop160?.stasis>this.t))return false;return O.attack.call(this,p,u,...a);};
 P.intent=function(id,c,...a){const p=this.players.find(p=>p.id===id);if(is(p)&&locked(this,p)&&c&&['move','moveTo','attack'].includes(c.type)){if(disabled(this,p)||p.bot||this.result)return false;let d;if(c.type==='move'&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&Math.hypot(c.x,c.z)>.05){const len=Math.hypot(c.x,c.z);d={x:c.x/len,z:c.z/len};}else if(c.type==='moveTo'&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&D(p,c)>.05)d=direction(p,c);else if(c.type==='attack'&&Number.isFinite(c.p?.x)&&Number.isFinite(c.p?.z)&&D(p,c.p)>.05)d=direction(p,c.p);if(d){state(p).qDashQueued=d;state(p).qQueuedCommand=JSON.parse(JSON.stringify(c));return true;}return false;}return O.intent.call(this,id,c,...a);};
 P.texasSkill193=function(p,i,point){if(!is(p)||disabled(this,p)||locked(this,p)||!Number.isInteger(i)||i<0||i>2)return false;if(i===0)return q(this,p,point);if(i===1)return e(this,p,point);return r(this,p,point);};
 P.equipmentResist160=function(p,u,magic,...a){if(!magic||!u?.texasMr193)return O.equipmentResist160.call(this,p,u,magic,...a);let factor=1;for(const v of Object.values(u.texasMr193))if(v.until>this.t+EPS)factor=Math.min(factor,1-v.pct);const mr=u.mr;u.mr=mr*factor;try{return O.equipmentResist160.call(this,p,u,magic,...a);}finally{u.mr=mr;}};
 P.visible=function(team,u,...a){if(team&&u?.revealed?.[team]>this.t)return true;return O.visible.call(this,team,u,...a);};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...a){const wasAlive=u?.alive,assist=wasAlive&&u.kind==='hero'?{...(u.damageBy||{})}:null,at=this.eventSeq||0,hp=u?.hp,shield=u?.shield||0,basic=is(p)&&!magic&&!trueDmg&&slot===null&&n>0&&!this.texasDepth193&&!this.itemProcDepth160&&!p.legacyExtra154&&legal(this,p,u),s=basic?state(p):null;let out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...a);if(basic&&s.stacks>0&&landed(this,p,u,hp,shield,at)){s.stacks--;this.stats(p);const base=V.passive.base[p.level>=13?2:p.level>=7?1:0]+V.passive.ad*p.ad+V.passive.ap*(p.ap||0),hit=packet(this,p,u,base,0);emit(this,p,'passiveHit',{slot:0,castId:seq(p),to:u.id,x:u.x,z:u.z,hitTargets:hit?[u.id]:[],stacks:s.stacks,damage:base});}if(wasAlive&&!u.alive&&u.kind==='hero'){const killer=u.deathCredit170?.killer||p?.id;for(const h of this.players)if(is(h)&&h.team!==u.team&&(h.id===killer||this.t-(assist?.[h.id]??-999)<=10+EPS))resetE(this,h,u);}return out;};
 P.tick=function(dt=.05,...a){for(const p of this.players)if(is(p)){const s=state(p);if(s.qCast&&disabled(this,p)){emit(this,p,'cancel',{slot:0,castId:s.qCast.castId,reason:'interrupted'});s.qCast=null;s.qWindupUntil=0;s.qDashQueued=null;}}const before=this.t,out=O.tick.call(this,dt,...a);if(this.t<=before||this.result)return out;for(const p of this.players)if(is(p)){const s=state(p);if(!p.alive){if(!s.dead){s.life++;s.dead=true;emit(this,p,'cancel',{reason:'death'});}s.stacks=0;s.qCast=null;s.qWindupUntil=0;s.qDashQueued=null;s.eKillWindowUntil=s.eRecastUntil=0;s.eRecastAvailable=false;s.rUntil=s.rNextTick=0;s.rCast=null;s.animation=null;continue;}s.dead=false;if(s.eRecastUntil<=this.t+EPS)s.eRecastAvailable=false;if(s.qCast&&s.qWindupUntil<=this.t+EPS)finishQ(this,p);if(s.rCast)rain(this,p);}for(const u of this.units)for(const[k,v]of Object.entries(u.texasMr193||{}))if(v.until<=this.t+EPS)delete u.texasMr193[k];return out;};
 P.ai=function(p,dt,...a){const out=O.ai.call(this,p,dt,...a);if(!is(p)||disabled(this,p)||locked(this,p)||this.result||this.trainingState176?.controls.ai===false&&(this.c.training176===true||this.c.devSandbox===true))return out;const s=state(p);if(this.t<(s.aiNext||0))return out;s.aiNext=this.t+.35;const target=this.enemies(p,V.r.range).filter(u=>legal(this,p,u)).sort((a,b)=>(b.kind==='hero')-(a.kind==='hero')||D(p,a)-D(p,b))[0];if(!target)return out;if(rank(p,1)&&D(p,target)<=V.e.range&&(s.eRecastAvailable||p.skillCd[1]<=EPS))this.skill(p,1,pos(target));else if(rank(p,2)&&target.kind==='hero'&&D(p,target)<=V.r.range&&p.skillCd[2]<=EPS)this.skill(p,2,pos(target));else if(rank(p,0)&&D(p,target)<=V.q.range&&p.skillCd[0]<=EPS)this.skill(p,0,pos(target));return out;};
 P.snapshot=function(...a){const out=O.snapshot.apply(this,a),lookup=new Map(this.units.map(u=>[u.id,u]));for(const row of [...out.units,...out.roster]){const u=lookup.get(row.id);if(is(u)){const s=state(u);row.texas193={stacks:s.stacks,qWindupUntil:s.qWindupUntil,qDashQueued:s.qDashQueued?{...s.qDashQueued}:null,eKillWindowUntil:s.eKillWindowUntil,eRecastUntil:s.eRecastUntil,eRecastAvailable:s.eRecastAvailable&&s.eRecastUntil>this.t+EPS,rUntil:s.rUntil,rNextTick:s.rNextTick,rTicks:s.rTicks,animation:s.animation?{...s.animation}:null};}const sources=Object.entries(u?.texasMr193||{}).filter(([,v])=>v.until>this.t+EPS).map(([src,v])=>({src,...v}));if(sources.length)row.texasMr193={pct:Math.max(...sources.map(v=>v.pct)),until:Math.max(...sources.map(v=>v.until)),sources};}return out;};
 P.texasRules193=function(){return JSON.parse(JSON.stringify(V));};
})(Match,SYSTEMS);
/* TEXAS194_RULES_END */
/* TEXAS193_LOGIC_END */

/* THERESIS_TRIAL_NAVIGATION193_BEGIN */
(function installTheresisTrialNavigation193(Match){
 const P=Match.prototype,old=P.navigate,tick=P.tick,cache=new WeakMap(),deadlines=new WeakMap(),EPS=1e-7,RETRY=.6,MAX_CANDIDATES=8;
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),point=p=>({x:p.x,z:p.z});
 function trial(m){return m.c?.theresisTrial?.enabled===true&&m.map?.id==='prts-duel149h'&&(m.map.teamSize===1||m.map.mode==='duel')&&m.c.training176!==true&&m.c.devSandbox!==true;}
 function actor(m,p){return trial(m)&&p?.bot===true&&p.hero==='theresis';}
 function locked(m,p){return !p?.alive||p.stun>0||p.root23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t||m.attackMovementLocked153?.(p);}
 function discard(p,s,resetRetry=false){if(s?.path&&p.path===s.path){p.path=null;p.pathTime=0;p.pathGoal=null;}cache.delete(p);if(resetRetry)deadlines.delete(p);}
 function route(m,p,goal,s){
  const nav=m.nav,n=nav.n,cell=nav.cell(p),cx=cell%n,cz=Math.floor(cell/n),candidates=[];
  for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){
   const x=cx+dx,z=cz+dz;if(x<1||z<1||x>=n-1||z>=n-1)continue;
   const id=z*n+x;if(nav.block[id])continue;const q=nav.point(id);
   if(nav.walkClear24(q.x,q.z)&&nav.walkLine24(p,q))candidates.push({q,id,d:D(p,q)});
  }
  candidates.sort((a,b)=>a.d-b.d||a.id-b.id);
  for(const c of candidates.slice(0,MAX_CANDIDATES)){
   s.candidatesTested++;const tail=nav.path(c.q,goal),rows=[point(c.q)];
   if(!tail?.length&&!nav.walkLine24(c.q,goal))continue;
   for(const q of tail||[])if(D(rows[rows.length-1],q)>EPS)rows.push(point(q));
   if(!tail?.length&&D(rows[rows.length-1],goal)>EPS)rows.push(point(goal));
   let previous=p,valid=true;for(const q of rows){if(!nav.walkClear24(q.x,q.z)||!nav.walkLine24(previous,q)){valid=false;break;}previous=q;}
   if(valid){s.anchor=point(c.q);s.routes++;return rows;}
  }
  return null;
 }
 P.navigate=function(p,goal,dt,...args){
  if(!actor(this,p)){if(p)discard(p,cache.get(p),true);return old.call(this,p,goal,dt,...args);}
  let s=cache.get(p);
  if(s&&(!p.alive||!goal||D(s.goal,goal)>.05||D(s.lastPosition,p)>8)){discard(p,s,!p.alive||D(s.lastPosition,p)>8);s=null;}
  if(locked(this,p)||!goal)return old.call(this,p,goal,dt,...args);
  const before=point(p),out=old.call(this,p,goal,dt,...args);if(s)s.lastPosition=point(p);
  // Preserve every successful original route and ordinary attack/control wait.
  if(D(before,p)>0||locked(this,p)||this.nav.arenaWalls160||!this.nav.walkClear24(p.x,p.z)||!this.nav.block[this.nav.cell(p)]||p.path?.length)return out;
  if(!s){s={goal:point(goal),lastPosition:point(p),nextAt:deadlines.get(p)||0,attempts:0,candidatesTested:0,routes:0,anchor:null,path:null};cache.set(p,s);}
  if(this.t<s.nextAt-EPS)return out;s.nextAt=this.t+RETRY;deadlines.set(p,s.nextAt);s.attempts++;
  const found=route(this,p,goal,s);if(!found)return out;
  // Existing navigate -> move owns control gates, per-tick walking budget,
  // collision, and eventual replan. The anchor is a waypoint, never a teleport.
  p.path=s.path=found;p.pathTime=this.t+1.2;p.pathGoal=point(goal);const result=old.call(this,p,goal,dt,...args);s.lastPosition=point(p);return result;
 };
 P.tick=function(...args){
  for(const p of this.players||[]){const s=cache.get(p);if(!actor(this,p)||!p.alive||s&&D(s.lastPosition,p)>8)discard(p,s,true);}
  const out=tick.apply(this,args);
  for(const p of this.players||[])if(!p.alive)discard(p,cache.get(p),true);
  return out;
 };
 module.exports.TheresisTrialNavigation193=Object.freeze({version:'1.9.3-trial-navigation-1',trialRivalOnly:true,usesExistingCollision:true,maxCandidates:MAX_CANDIDATES,retrySeconds:RETRY,state:p=>{const s=cache.get(p);return s?{goal:point(s.goal),lastPosition:point(s.lastPosition),nextAt:s.nextAt,attempts:s.attempts,candidatesTested:s.candidatesTested,routes:s.routes,anchor:s.anchor&&point(s.anchor)}:null;}});
})(Match);
/* THERESIS_TRIAL_NAVIGATION193_END */
/* COMBAT_POLISH200_CORE_BEGIN */
(function installCombatPolish200(Match){
 'use strict';
 const P=Match.prototype,O={intent:P.intent,tick:P.tick,snapshot:P.snapshot};
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),actor=p=>p?.kind==='hero'&&!p.trainingDummy176;
 const legal=(m,p,u)=>u&&u!==p&&u.alive&&u.team!==p.team&&!u.chess23&&!m.schwarzUntargetable149m?.(u)&&m.visible(p.team,u);
 const radius=u=>u?.kind==='hero'?1.35:u?.kind==='minion'?(u.bodyRadius189||1.9):u?.kind==='crab'?1.55:u?.kind==='camp'?(u.epic163||u.boss23?3.25:2.15):0;
 const solid=u=>u?.alive&&radius(u)>0&&!u.chess23&&!u.trainingDummy176;
 const canMove=(m,u)=>solid(u)&&!(u.stun>0||u.root23>0||u.forcedMoveUntil153>m.t);
 const phasing=(m,u)=>(u?.hero==='talulah'&&!!u?.talulah202?.dash)||u?.forcedMoveUntil153>m.t||u?.air149y?.until>m.t||u?.jian186?.j193?.rLockUntil>m.t||m.schwarzUntargetable149m?.(u);
 function cancel(p){if(!p)return;p.autoAttackChase200=null;}
 P.intent=function(id,c,...args){
  const p=this.players.find(u=>u.id===id);
  if(c?.type==='attack'&&c.autoAttack199===true){
   const hard=c.hardLock200===true;
   if(!actor(p)||p.bot||this.result||!p.alive||p.stun>0||p.disarm23>0||p.suppress23>0||!hard&&(p.attack188?.phase==='windup'||p.cd>.32)||!Number.isFinite(c.p?.x)||!Number.isFinite(c.p?.z))return false;
   const acquisition=(p.range||0)+10,choices=this.units.filter(u=>legal(this,p,u)&&(hard||D(p,u)<=acquisition));
   const mouse=u=>Math.hypot(u.x-c.p.x,u.z-c.p.z),near=choices.filter(u=>mouse(u)<=4);
   const u=c.target199!=null?choices.find(u=>u.id===c.target199):(near.length?near.sort((a,b)=>mouse(a)-mouse(b)||D(p,a)-D(p,b)):choices.sort((a,b)=>D(p,a)-D(p,b)))[0];
   if(!u)return false;
   if(p.attack188?.phase==='windup'&&p.attack188.target!==u.id)O.intent.call(this,id,{type:'move',x:1,z:0,retarget194:true});
   p.explicitAttack194=null;p.protectedMove194=null;
   p.input={x:0,z:0};p.inputTime=this.t;p.path=null;p.goal=null;p.target=u.id;p.attackUntil=this.t+4;
   p.autoAttackChase200={target:u.id,expires:hard?Infinity:this.t+4,hard};
   if(D(p,u)<=p.range+1){p.dest=null;p.path=null;if(p.cd>1e-8||p.attack188?.phase==='windup')return true;if(p.walkAttackTick153===this.tickNo){p.pendingAutoAttack199={target:u.id};return true;}return !!this.attack(p,u);}
   p.dest={x:u.x,z:u.z};p.destAt=this.t;p.destStall=0;return true;
  }
  const moving=actor(p)&&c&&((c.type==='move'&&Math.hypot(c.x||0,c.z||0)>.05)||c.type==='moveTo');
  if(moving&&p.attack188?.phase==='windup'&&c.retarget194!==true&&!this.trainingTimingOverride199?.(p))return true;
  if(actor(p)&&c&&(moving||['skill','summon','recall','heal'].includes(c.type)))cancel(p);
  return O.intent.call(this,id,c,...args);
 };
 function separate(m,starts,dt){
  const rows=m.units.filter(solid).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  for(let pass=0;pass<8;pass++)for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
   const a=rows[i],b=rows[j];if(a.kind==='minion'&&b.kind==='minion'||a.kind==='hero'&&b.kind==='hero'||a.kind==='hero'&&b.kind==='minion'||a.kind==='minion'&&b.kind==='hero'||phasing(m,a)||phasing(m,b))continue;
   const want=radius(a)+radius(b),dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz);if(d>=want-1e-5)continue;
   let nx,nz;if(d<1e-5){const flip=String(a.id)<String(b.id)?1:-1;nx=flip;nz=0;}else{nx=dx/d;nz=dz/d;}
   const overlap=Math.min(.8,want-d),am=canMove(m,a),bm=canMove(m,b);if(!am&&!bm)continue;
   const share=am&&bm?.5:am?1:0;
   for(const [u,sign,part] of [[a,1,share],[b,-1,1-share]]){if(!canMove(m,u)||part<=0)continue;const q={x:u.x+nx*sign*overlap*part,z:u.z+nz*sign*overlap*part},start=starts.get(u),budget=Math.max(0,Number(u.speed)||0)*Math.max(0,dt);if(start&&D(start,q)>budget+1e-6)continue;if(m.nav.walkClear24(q.x,q.z)&&m.nav.walkLine24(u,q)){u.x=q.x;u.z=q.z;}}
  }
 }
 P.tick=function(dt=.05){
  for(const p of this.players){const s=p.autoAttackChase200;if(!s)continue;const u=this.units.find(u=>u.id===s.target);
   if(this.t>s.expires||!legal(this,p,u)){cancel(p);continue;}
   p.target=u.id;p.attackUntil=this.t+1;
   if(D(p,u)<=p.range+1){p.dest=null;p.path=null;if(p.cd<=1e-8&&p.attack188?.phase!=='windup')this.attack(p,u);}
   else {p.dest={x:u.x,z:u.z};p.destAt=Math.max(p.destAt||0,this.t-24);}
  }
  const starts=new Map(this.units.filter(solid).map(u=>[u,{x:u.x,z:u.z}])),out=O.tick.call(this,dt);separate(this,starts,dt);return out;
 };
 P.snapshot=function(...args){const out=O.snapshot.apply(this,args),lookup=new Map(this.units.map(u=>[u.id,u]));for(const row of out.units){const u=lookup.get(row.id);if(solid(u))row.bodyRadius200=radius(u);}return out;};
 module.exports.CombatPolish200=Object.freeze({version:'2.0.5-committed-basic-windup-1',inputBuffer:.32,acquisitionPadding:10,heroMinionCollision:false,radii:{hero:1.35,minion:1.7,crab:1.55,camp:2.15,epic:3.25}});
})(Match);
/* COMBAT_POLISH200_CORE_END */


/* COMBAT194_FEEDBACK_BEGIN */
(function installCombatFeedback194(Match){
 const P=Match.prototype,old={tick:P.tick,emit:P.emit},guards=new WeakMap(),r={"initialDelay":0.2,"interval":0.5,"flat":200,"initialRatio":0.3,"ratioStep":0.1,"maxRatio":0.6,"retainHeat":3},EPS=1e-8,totalShield=p=>(p.shield||0)+Math.max(0,p.theresis?.shield?.value||0);
 // Mode is captured by the native pending attack, not inferred from the later snapshot.
 P.emit=function(e){if(e?.hero==='mon3tr'&&(e.type==='attack'||e.type==='hit'&&e.slot==null)){
  const p=this.players.find(p=>p.id===e.from),frame=this.mon3trAudioFrame194;
  if(p){const mode=frame?.from===p.id?frame.mode:p.mon3tr170?.mode;if(mode==='medical'||mode==='meltdown')e={...e,mon3trMode194:mode};}
 }return old.emit.call(this,e);};
 P.tick=function(...args){const result=old.tick.apply(this,args);if(this.result)return result;
  for(const p of this.players||[]){
   if(!p.alive){guards.delete(p);continue;}
   const team=p.team==='A'?'E':p.team==='E'?'A':null;
   if(!team||!FOUNTAIN18.contains(this.map,team,p)){const s=guards.get(p);if(s){s.inside=false;if(this.t-s.lastInside>r.retainHeat)guards.delete(p);}continue;}
   const base=this.units.find(u=>u.kind==='base'&&u.team===team&&u.alive);if(!base)continue;
   let s=guards.get(p);if(!s||s.team!==team||this.t-s.lastInside>r.retainHeat){s={team,stack:0,nextAt:this.t+r.initialDelay,lastInside:this.t,inside:true};guards.set(p,s);}
   if(!s.inside){s.nextAt=Math.max(this.t+r.initialDelay,s.nextAt);s.inside=true;}s.lastInside=this.t;
   // The existing defender reveal lane is scoped to the existing fountain area.
   p.revealed||(p.revealed={});p.revealed[team]=Math.max(p.revealed[team]||0,this.t+1);
   if(this.t+EPS<s.nextAt)continue;s.nextAt=this.t+r.interval;
   const ratio=Math.min(r.maxRatio,r.initialRatio+s.stack*r.ratioStep),n=r.flat+p.maxHp*ratio,f=FOUNTAIN18.center(this.map,team),hp=p.hp,shield=totalShield(p);
   this.fountainPulse199(base,p,n);
   this.emit({type:'fountainGuard194',from:base.id,to:p.id,team,ox:f.x,oz:f.z,x:p.x,z:p.z,stack:s.stack,ratio,rawDamage:n,actualDamage:Math.max(0,hp-p.hp),absorbed:Math.max(0,shield-totalShield(p))});
   s.stack=Math.min(s.stack+1,Math.ceil((r.maxRatio-r.initialRatio)/r.ratioStep));
  }return result;
 };
 module.exports.CombatFeedback194=Object.freeze({version:'1.9.4-combat-feedback-1',fountain:r,state:p=>{const s=guards.get(p);return s?{...s}:null;},hiddenPlayerGate:true,nativeMon3trMode:true});
})(Match);
/* COMBAT194_FEEDBACK_END */

/* CONTROLS194_CORE_BEGIN */
(function installControls194(Match){
 'use strict';
 const P=Match.prototype,O={};for(const k of ['intent','move','navigate','tick','snapshot','attack'])O[k]=P[k];
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),point=p=>({x:p.x,z:p.z});
 const allowed=m=>m.c.training176===true&&m.c.devSandbox!==false;
 const selectable=(m,key)=>typeof key==='string'&&has(m.c.heroes||{},key)&&m.c.heroes[key].disabled!==true&&m.c.heroes[key].previewOnly!==true&&m.c.heroes[key].implemented!==false;
 const settings=m=>m.attackTimingSettings194||(m.attackTimingSettings194=Object.create(null));
 function blocked(m,p){return !p?.alive||p.stun>0||p.disarm23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t;}
 function timing(m,p){if(!allowed(m)||!p||!has(settings(m),p.hero))return null;const v=settings(m)[p.hero],interval=Math.max(.08,Number(p.atkCd)||1),base=m.attackDefault199?.(p)??Math.min(.30,Math.max(.06,interval*.24)),windup=v.windupMs>0?Math.min(interval*.85,Math.max(.025,v.windupMs/1000)):base;return{windupSeconds:windup,protectSeconds:Math.min(v.protectMs/1000,windup)};}
 function guarded(m,p){const t=timing(m,p),s=p?.attack188;return !!(t&&t.protectSeconds>0&&s?.phase==='windup'&&!blocked(m,p)&&m.t<s.launchAt-1e-8&&m.t>=s.launchAt-t.protectSeconds-1e-8);}
 function journal(m,id,row){const s=m.trainingState176;if(!s||!s.history)throw Error('Training history must be initialized');const h=s.history[id]||(s.history[id]=[]);h.push(row);if(h.length>32)h.shift();}
 P.attackTiming194=function(p){return timing(this,p);};
 P.explicitAttack194=function(p,u){return !!(p&&!p.bot&&p.explicitAttack194&&p.explicitAttack194.until>this.t&&u?.id===p.explicitAttack194.target&&u.alive&&u.team!==p.team&&this.visible(p.team,u));};
 P.intent=function(id,c,...args){
  const p=this.players.find(u=>u.id===id);
  if(c?.type==='training176'&&(c.action==='attackTiming194'||c.action==='undo')){
   const h=this.trainingState176?.history?.[id],last=h?.at(-1);
   if(c.action==='undo'&&last?.action!=='attackTiming194')return O.intent.call(this,id,c,...args);
   if(!allowed(this)||!p||p.bot||this.result)return false;
   // Initialize the existing shared training journal using the existing snapshot.
   if(!this.trainingState176)O.intent.call(this,id,{type:'training176',action:'controls'});
   if(c.action==='undo'){h.pop();if(last.before===null)delete settings(this)[last.hero];else settings(this)[last.hero]={...last.before};return true;}
   if(!selectable(this,c.hero)||!['set','reset'].includes(c.op))return false;
   const table=settings(this),before=has(table,c.hero)?{...table[c.hero]}:null;
   if(c.op==='set'){
    if(!Number.isFinite(c.windupMs)||c.windupMs<0||c.windupMs>600||!Number.isFinite(c.protectMs)||c.protectMs<0||c.protectMs>150)return false;
    const next={windupMs:Math.round(c.windupMs),protectMs:Math.round(c.protectMs)};if(before&&before.windupMs===next.windupMs&&before.protectMs===next.protectMs)return true;table[c.hero]=next;
   }else{if(before===null)return true;delete table[c.hero];}
   journal(this,id,{action:'attackTiming194',hero:c.hero,before});this.emit({type:'training176',action:'attackTiming194',from:id,hero:c.hero,op:c.op});return true;
  }
  const moving=c?.type==='move'&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&Math.hypot(c.x,c.z)>.05||c?.type==='moveTo'&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&p&&D(p,c)>.05;
  if(p&&moving&&guarded(this,p)){p.protectedMove194={...c};return true;}
  if(p&&(moving||['skill','recall','heal','summon'].includes(c?.type))){p.explicitAttack194=null;p.protectedMove194=null;}
  // Silence's Q changes basic attacks into ally healing. Keep its original
  // target-selection/attack handler instead of creating a hostile chase lock.
  if(p?.hero==='silence2'&&p.silence1512?.qEnd>this.t&&c?.type==='attack'){
   if(c.target!==undefined){const u=this.players.find(u=>u.id===c.target&&u.alive&&u.team===p.team);if(typeof c.target!=='string'||!u||!this.visible(p.team,u)||D(p,u)>(this.silenceRange1512(p)||p.range)+1e-8)return false;c={...c,p:point(u)};}
   p.explicitAttack194=null;p.protectedMove194=null;return O.intent.call(this,id,c,...args);
  }
  if(p&&c?.type==='attack'&&c.target!==undefined){
   if(p.bot||!p.alive||this.result||typeof c.target!=='string'||!Number.isFinite(c.p?.x)||!Number.isFinite(c.p?.z))return false;
   const u=this.units.find(u=>u.id===c.target&&u.alive&&u!==p&&u.team!==p.team&&!u.chess23);
   if(!u||!this.visible(p.team,u)||D(p,u)>Math.max(28,(p.range||0)+1))return false;
   if(p.hero==='mlynar')return O.intent.call(this,id,{...c,p:point(u)},...args);
   // Switching to another explicitly selected unit is an intentional new order.
   // Use the original unfired-attack cancellation/refund path without walking.
    if(p.attack188?.phase==='windup'&&p.attack188.target!==u.id)O.intent.call(this,id,{type:'move',x:1,z:0,retarget194:true});
   const previous={input:p.input,inputTime:p.inputTime,dest:p.dest,goal:p.goal,path:p.path};
   p.input={x:0,z:0};p.inputTime=0;p.dest=p.goal=p.path=null;
   let ok=O.intent.call(this,id,{...c,p:point(u)},...args);
   // Acquiring a target does not fire an attack. A movement earlier in this
   // tick may defer firing until the next tick without discarding the click.
   if(!ok){if(blocked(this,p)||!this.attackMovementBlocked153?.(p)){Object.assign(p,previous);return false;}this.cancelRecall(p,'选择攻击目标');ok=true;}
   // A skill may deliberately consume the order as an aim/buffer command.
   if(p.hero==='texas2'&&p.texas193?.qWindupUntil>this.t&&p.texas193?.qDashQueued)return ok;
   p.protectedMove194=null;p.target=u.id;p.attackUntil=this.t+6;p.explicitAttack194={target:u.id,until:p.attackUntil};p.input={x:0,z:0};p.inputTime=0;p.goal=null;return ok;
  }
  return O.intent.call(this,id,c,...args);
 };
 P.move=function(p,...a){if(guarded(this,p))return false;return O.move.call(this,p,...a);};
 P.navigate=function(p,...a){if(guarded(this,p))return false;return O.navigate.call(this,p,...a);};
 P.attack=function(p,u,...a){if(p?.explicitAttack194&&p.explicitAttack194.until>this.t&&u?.id!==p.explicitAttack194.target)return false;return O.attack.call(this,p,u,...a);};
 P.tick=function(dt=.05,...args){
  for(const p of this.players){
   if(!allowed(this))p.protectedMove194=null;
   const lock=p.explicitAttack194;if(!lock)continue;const u=this.units.find(u=>u.id===lock.target);
   if(!p.alive||lock.until<=this.t||!u?.alive||u.team===p.team||!this.visible(p.team,u)){p.explicitAttack194=null;p.target=null;p.attackUntil=0;continue;}
   if(!blocked(this,p)&&D(p,u)>(p.range||0)+1)this.navigate(p,u,dt);
  }
  const out=O.tick.call(this,dt,...args);
  for(const p of this.players)if(p.protectedMove194&&p.attack188?.phase!=='windup'){
   const c=p.protectedMove194;p.protectedMove194=null;
   if(p.alive&&!blocked(this,p)&&p.attack188?.phase==='recovery')O.intent.call(this,p.id,c);
  }
  return out;
 };
 P.snapshot=function(...args){const out=O.snapshot.apply(this,args);if(allowed(this)&&out.training176){const table=settings(this),overrides=Object.fromEntries(Object.entries(table).map(([k,v])=>[k,{...v}]));out.training176.attackTiming194={unit:'ms',windupMax:600,protectMax:150,overrides,catalog:Object.keys(this.c.heroes).filter(k=>selectable(this,k)).map(hero=>({hero,name:this.c.heroes[hero].name||hero,...(table[hero]||{windupMs:0,protectMs:0})}))};}return out;};
 module.exports.Controls194={version:194,trainingOnlyTiming:true,normalWindupUnchanged:true,explicitTargetValidated:true};
})(Match);
/* CONTROLS194_CORE_END */

/* MINION_SEPARATION194_BEGIN */
module.exports.MinionSeparation194=Object.freeze({version:'1.9.4-upstream-pr6-compat-1',owner:'upstream-pr6',head:'eb25978e59416a2064f6ac17eedd14866fa5f555',legacySteering:false,legacyTickRepulse:false,usesExistingWalkBudget:false,walkingBudget:'unchanged ordinary walker',correctionBudget:'4 world units per second, at most 0.1 seconds per tick',renderAndHealthBars:'minions194 retained'});
/* MINION_SEPARATION194_END */

/* UPSTREAM_PR6_ADAPTER_BEGIN */
module.exports.UpstreamPR6=Object.freeze({head:'eb25978e59416a2064f6ac17eedd14866fa5f555',source:'origin/pr-6',scope:'original minion body, target and lane navigation code',bodyCorrectionBudget:4,bodyCorrectionMaxDelta:.1});
/* UPSTREAM_PR6_ADAPTER_END */

/* EW195_CORE_BEGIN */
(function installEW195(Match, defaults) {
  const P=Match.prototype;
  if(P.ewInstalled195)return;
  Object.defineProperty(P,'ewInstalled195',{value:true});
  const O={};
  for(const name of['stats','skill','tick','damage','snapshot','emit','ai','visionSources','heroDeathSource170','spawnShadow154','shadows154'])O[name]=P[name];
  const EPS=1e-7,is=p=>p?.kind==='hero'&&p.hero==='wisdel';
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const cooldown=(p,n)=>n*100/(100+Math.max(0,p.haste||0));
  const blocked=(m,p)=>!p?.alive||p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t;
  function rules(m){const r=m.c.heroes.wisdel.mechanics195||defaults;if(!r?.finalized)throw Error('EW195 requires the finalized explicit rules metadata');return r;}
  function state(m,p){
    if(!p.ew195){const r=rules(m);p.ew195={version:195,life:1,wasAlive:p.alive!==false,counter:0,lastAttack:null,reserveQuarters:0,qCharges:r.q.charges,qRecharge:0,eUntil:0,eSerial:0,r:null,shotSequence:0,volleySequence:0};}
    return p.ew195;
  }
  function event(m,p,action,extra={}){const s=state(m,p);m.emit({type:'ew195',action,from:p.id,owner:p.id,hero:'wisdel',actor:p.id,life195:s.life,x:p.x,z:p.z,...extra});}
  function alive(m,p,life){return is(p)&&p.alive&&state(m,p).life===life;}
  function shadows(m,p){const life=state(m,p).life;return m.units.filter(u=>u.alive&&u.ewShadow195&&u.owner===p.id&&u.ewOwnerLife195===life&&u.ewExpires195>m.t+EPS);}
  function shadowValid(m,u){const p=m.players.find(p=>p.id===u.owner);return u.alive&&u.ewShadow195&&u.ewExpires195>m.t+EPS&&alive(m,p,u.ewOwnerLife195)?p:null;}
  function legal(m,p,u,origin=p,range=p.range){return u?.alive&&u.team!==p.team&&!u.chess23&&!m.schwarzUntargetable149m?.(u)&&distance(origin,u)<=range+1+EPS&&m.visible(p.team,u)&&m.clearLine23(origin,u);}
  function killQuarter(u){
    if(u.noBounty149f)return 0;
    if(u.kind==='hero')return 4;
    if(u.kind==='camp'||u.kind==='crab')return ['red','blue'].includes(u.camp)||u.boss23||u.epic163?4:1;
    return u.kind==='minion'&&!u.costElite?1:0;
  }
  function addReserve(m,p,u,reason='kill'){
    const s=state(m,p),amount=killQuarter(u);
    if(!p.alive||!amount||s.r?.until>m.t+EPS||m.ewNoReserve195===p.id)return 0;
    const before=s.reserveQuarters;s.reserveQuarters=Math.min(24,Math.max(0,before+amount));
    if(s.reserveQuarters!==before)event(m,p,'reserve',{reason,target:u.id,quarters:s.reserveQuarters,delta:s.reserveQuarters-before});
    return s.reserveQuarters-before;
  }
  function removeShadow(m,p,u,reason){if(!u?.alive)return;u.alive=false;u.hp=0;u.respawn=0;event(m,p,'shadowEnd',{actor:u.id,source:'shadow',reason});}
  function endE(m,p,reason){const s=state(m,p);if(s.eUntil<=0)return;s.eUntil=0;s.eSerial++;delete p.buffs.wisdel1;event(m,p,'eEnd',{reason});}
  function endR(m,p,reason){
    const s=state(m,p),r=s.r;if(!r)return;
    s.r=null;delete p.buffs.wisdel2;p.skillCd[2]=cooldown(p,8*r.startedRounds*[1,.95,.9][Math.max(0,Math.min(2,p.skillLv[2]-1))]);
    event(m,p,'rEnd',{reason,unusedAmmo:r.ammo,quarters:s.reserveQuarters,cooldown:p.skillCd[2]});m.stats(p);
  }
  function death(m,p,reason){
    const s=state(m,p);if(!s.wasAlive)return;
    for(const u of shadows(m,p))removeShadow(m,p,u,reason);
    // Invalidate legacy Good Gift's delayed aftershock as well as new flights.
    if(p.legacy154)p.legacy154.life=(p.legacy154.life||0)+1;
    s.wasAlive=false;s.life++;s.counter=0;s.lastAttack=null;endE(m,p,reason);endR(m,p,reason);
  }
  function counter(m,p){const s=state(m,p);if(s.lastAttack!==null&&m.t-s.lastAttack>=5-EPS)s.counter=0;const fifth=s.counter===4;s.counter=fifth?0:s.counter+1;s.lastAttack=m.t;return fifth;}

  P.ewRules195=function(){return rules(this);};
  P.ewState195=function(p){return state(this,p);};
  P.ewShadows195=function(p){return shadows(this,p);};
  P.ewShadowOwner195=function(u){return shadowValid(this,u);};
  P.ewEmit195=function(p,action,extra){return event(this,p,action,extra);};
  P.ewCounterLaunch195=function(p){return counter(this,p);};
  P.ewReserveKill195=function(p,u,reason){return addReserve(this,p,u,reason);};
  P.ewLifeAlive195=function(p,life){return alive(this,p,life);};
  P.ewLegalTarget195=function(p,u,origin,range){return legal(this,p,u,origin,range);};
  P.emit=function(e){const c=this.ewHitContext195;if(c&&e?.type==='hit'&&e.from===c.actor&&e.to===c.target&&e.slot!==3)Object.assign(e,{ew195:true,fifth:c.fifth,source:c.source,shotId:c.shotId,projectileId:c.shotId,volleyId:c.volleyId,ewActor195:c.actor,ownerID:c.owner});return O.emit.call(this,e);};

  // Legacy creator/follower/8%-coattack/30%-reduction are isolated. The renderer
  // marker on a new stationary Q entity is not a license to re-enter old AI.
  P.spawnShadow154=function(p,...args){return is(p)?null:O.spawnShadow154.call(this,p,...args);};
  P.shadows154=function(p,...args){return is(p)?[]:O.shadows154.call(this,p,...args);};

  function active(m,p){const s=state(m,p);if(s.eUntil>0&&s.eUntil<=m.t+EPS)endE(m,p,'expired');if(s.r&&s.r.until<=m.t+EPS)endR(m,p,'expired');return s;}
  function rank(p,i){return Math.max(0,Math.min(i===2?2:4,(p.skillLv[i]||1)-1));}
  function qCycle(m,p){return cooldown(p,rules(m).q.cd[rank(p,0)]);}
  function gate(m,p,i){
    const s=state(m,p);if(blocked(m,p))return'blocked';if(!p.skillLv[i])return'unlearned';
    if(i===2&&s.r)return null;if(i===1&&s.r)return'r-active';if(i===1&&s.eUntil>m.t+EPS)return null;
    if(i===0){if(s.qCharges<=0)return'charges';if(shadows(m,p).length>=2)return'shadow-limit';}
    else if(p.skillCd[i]>EPS)return'cooldown';
    if(i===2&&s.reserveQuarters<4)return'ammo';
    if(p.mp<rules(m)[['q','e','r'][i]].mana)return'mana';return null;
  }
  function serialize(m,p){
    const s=state(m,p),remaining=s.counter&&s.lastAttack!==null?Math.max(0,5-(m.t-s.lastAttack)):0;
    const qReason=gate(m,p,0),eReason=gate(m,p,1),rReason=gate(m,p,2);
    return{version:195,life:s.life,counter:remaining>EPS?s.counter:0,counterRemaining:remaining,
      reserveQuarters:s.reserveQuarters,reserveMaxQuarters:24,Ractive:!!s.r,Rremaining:s.r?Math.max(0,s.r.until-m.t):0,Rammo:s.r?.ammo||0,Eactive:s.eUntil>m.t+EPS,Eremaining:Math.max(0,s.eUntil-m.t),skillCd:p.skillCd.slice(),
      q:{charges:s.qCharges,maxCharges:2,rechargeRemaining:s.qRecharge,cycle:qCycle(m,p),canCast:qReason===null,reason:qReason},
      e:{canCast:eReason===null,reason:eReason,canCancel:s.eUntil>m.t+EPS&&!s.r},r:{canCast:rReason===null,reason:rReason,canCancel:!!s.r},
      shadows:shadows(m,p).map(u=>({id:u.id,x:u.x,z:u.z,hp:u.hp,maxHp:u.maxHp,remaining:Math.max(0,u.ewExpires195-m.t),empowered:!!u.ewEmpowered195,range:u.range,ownerLife:u.ewOwnerLife195}))};
  }
  P.ewSnapshot195=function(p){return serialize(this,p);};
  P.stats=function(p){const out=O.stats.call(this,p);if(is(p)){const s=state(this,p);p.atkCd=1/Math.max(.25,p.as);if(s.r?.until>this.t+EPS){p.speed*=.8;p.atkCd*=1.5;}else if(s.eUntil>this.t+EPS)p.atkCd*=.9;}return out;};
  P.ewSpawnShadow195=function(p,point){
    const s=state(this,p),u=this.add({id:'ew195-shadow-'+(++this.seq),kind:'summon',wisShadow154:true,ewShadow195:true,owner:p.id,team:p.team,name:'魂灵之影',x:point.x,z:point.z,
      maxHp:p.maxHp*.3,armor:0,mr:0,ad:p.ad*rules(this).q.damage[rank(p,0)],as:p.as*.9,range:p.range*.6,items:[],buffs:{},speed:0,cd:0,respawn:0,noBounty149f:true,
      ewOwnerLife195:s.life,ewExpires195:this.t+10,ewEmpowered195:false,ewShot195:0});
    event(this,p,'shadowSpawn',{actor:u.id,source:'shadow',x:u.x,z:u.z,expires:u.ewExpires195,ownerLife:s.life});return u;
  };
  P.ewSkill195=function(p,i,point){
    const s=active(this,p),r=rules(this);if(gate(this,p,i)!==null)return false;
    if(i===2&&s.r){if(this.ewAI195===p.id)return false;endR(this,p,'manual');return true;}
    if(i===1&&s.eUntil>this.t+EPS){if(this.ewAI195===p.id)return false;endE(this,p,'manual');this.stats(p);return true;}
    let q;
    if(i===0){if(!Number.isFinite(point?.x)||!Number.isFinite(point?.z)||distance(p,point)>p.range+EPS||!this.nav.walkClear24(point.x,point.z)||this.nav.inside149h&&!this.nav.inside149h(point.x,point.z))return false;q={x:point.x,z:point.z};}
    p.mp-=r[['q','e','r'][i]].mana;this.cancelRecall(p,'施法');p.anim='attack';p.animUntil=this.t+.35;
    if(i===0){s.qCharges--;if(s.qRecharge<=EPS)s.qRecharge=qCycle(this,p);p.skillCd[0]=s.qCharges?0:s.qRecharge;this.ewSpawnShadow195(p,q);}
    if(i===1){s.eUntil=this.t+10;s.eSerial++;p.skillCd[1]=cooldown(p,r.e.cd[rank(p,1)]);p.buffs.wisdel1={t:10,duration:10,slot:1};
      for(const u of shadows(this,p))if(distance(u,p)<=p.range+EPS){this.heal(u,u.maxHp*.2,p,'ability',1);u.ewExpires195=this.t+10;u.ewEmpowered195=true;}
      event(this,p,'eStart',{duration:10});
    }
    if(i===2){endE(this,p,'R');const ammo=Math.min(6,Math.floor(s.reserveQuarters/4));s.r={until:this.t+15,ammo,startedRounds:ammo};p.skillCd[2]=0;p.buffs.wisdel2={t:15,duration:15,slot:2,charges:ammo};event(this,p,'rStart',{duration:15,ammo,quarters:s.reserveQuarters});}
    this.stats(p);this.emit({type:'skill',from:p.id,hero:p.hero,team:p.team,slot:i,x:q?.x??p.x,z:q?.z??p.z});return true;
  };
  function packet(m,p,source,u,n,slot,volley,primary,impact){
    const prior=p.oldBasic154,basic=source.basic23,extra=source.legacyExtra154,credit=m.ewRewardOwner195,noReserve=m.ewNoReserve195,itemContext=m.basicItem160,critContext=m.critContext1517,hitContext=m.ewHitContext195;
    const hp=u.hp,shield=u.shield||0,seq=m.eventSeq||0;
    if(source===p){p.oldBasic154={primary:volley.target,rewarded:false,ewSkipAftershock195:volley.shared.goodGiftUsed,ewVolley195:{id:volley.id,shotId:volley.shotId,life:volley.life,mode:volley.mode}};source.basic23=true;m.basicItem160=volley.itemContext;m.critContext1517=volley.critContext;}
    else{source.basic23=false;source.legacyExtra154=true;m.ewRewardOwner195=p;m.basicItem160=null;m.critContext1517=null;}
    if(volley.mode==='R')m.ewNoReserve195=p.id;
    m.ewHitContext195={actor:source.id,target:u.id,owner:p.id,fifth:volley.fifth,source:source===p?'owner':'shadow',shotId:volley.shotId,volleyId:volley.id};
    try{m.damage(source,u,n,false,false,slot);}finally{p.oldBasic154=prior;source.basic23=basic;source.legacyExtra154=extra;m.ewRewardOwner195=credit;m.ewNoReserve195=noReserve;m.basicItem160=itemContext;m.critContext1517=critContext;m.ewHitContext195=hitContext;}
    const hit=m.events.findLast(e=>e.id>seq&&e.type==='hit'&&e.from===source.id&&e.to===u.id&&(e.n>0||e.absorbed171>0));
    const landed=u.hp<hp||(u.shield||0)<shield||!!hit;
    if(landed){if(source===p&&primary)volley.shared.goodGiftUsed=true;
      if(volley.fifth&&source===p&&u.alive){m.control23(u,'slow',1);u.slowPct23=Math.max(u.slowPct23||0,.3);m.recordHeroDebuff170(p,u,1,.3);}
      event(m,p,'hit',{actor:source.id,source:source===p?'owner':'shadow',mode:volley.mode,shotId:volley.shotId,volleyId:volley.id,subshot:volley.subshot,slot,target:u.id,centerTarget:volley.target.id,primary,fifth:volley.fifth,
        x:u.x,z:u.z,impactX:impact.x,impactZ:impact.z,n:hit?.n||0,absorbed:hit?.absorbed171||0});
    }return landed;
  }
  function launch(m,p,source,u,volley,n,slot,radius,fullSplash){
    if(!alive(m,p,volley.life)||source!==p&&!shadowValid(m,source)||blocked(m,source)||!legal(m,p,u,source,source.range))return false;
    const from={x:source.x,z:source.z},at={x:u.x,z:u.z},flight=Math.max(.15,distance(source,u)/65),shot={...volley,shotId:p.id+':'+volley.life+':'+(++state(m,p).shotSequence)};
    event(m,p,'launch',{actor:source.id,source:source===p?'owner':'shadow',mode:shot.mode,projectileId:shot.shotId,shotId:shot.shotId,volleyId:shot.id,subshot:shot.subshot,slot,target:u.id,fifth:shot.fifth,flight,x:from.x,z:from.z,tx:at.x,tz:at.z});
    if(source===p&&shot.subshot===0)m.emit({type:'attack',from:p.id,to:u.id,hero:p.hero,slot,x:at.x,z:at.z,flight40:flight,ew195:true,ewMode195:shot.mode,fifth195:shot.fifth,fifth:shot.fifth,source:'owner',projectileId:shot.shotId,volleyId:shot.id});
    source.anim='attack';source.animUntil=m.t+.45;if(Math.abs(u.z-source.z)>.03)source.face=u.z>=source.z?1:-1;
    (m.ewProjectiles195||(m.ewProjectiles195=[])).push({id:shot.shotId,shotId:shot.shotId,ownerID:p.id,actor:source.id,team:p.team,x:from.x,z:from.z,toID:u.id,speed:distance(source,u)/flight,alive:true,life:shot.life,kind:source===p?'ewOwner195':'ewShadow195',slot,updatedAt:m.t,origin:from,owner:p,source,target:u,volley:shot,amount:n,radius,fullSplash});return true;
  }
  function projectiles(m){
    for(const q of m.ewProjectiles195||[]){if(!q.alive)continue;const p=q.owner,u=q.target,elapsed=m.t-q.updatedAt;q.updatedAt=m.t;
      if(!alive(m,p,q.life)||q.source!==p&&!shadowValid(m,q.source)||!u.alive){q.alive=false;continue;}/* PR8_RELEASED_EW_BASIC195 */
      const field=m.projectileFields195?.(q)||{},factor=Number.isFinite(field.speedFactor)?Math.max(0,field.speedFactor):1;
      if(field.canExist===false){q.alive=false;continue;}if(elapsed<=EPS)continue;
      const d=distance(q,u),travel=q.speed*elapsed*factor,next=d<=travel+EPS?{x:u.x,z:u.z}:{x:q.x+(u.x-q.x)/d*travel,z:q.z+(u.z-q.z)/d*travel};
      if(!m.clearLine23(q,next)){q.alive=false;continue;}q.x=next.x;q.z=next.z;
      if(d>travel+EPS)continue;q.alive=false;const impact={x:u.x,z:u.z},targets=q.radius?m.enemies(p,q.radius,impact,true).filter(v=>m.visible(p.team,v)&&m.clearLine23(impact,v)):[u];
      if(!targets.includes(u))targets.unshift(u);for(const v of targets)if(v.alive&&!v.chess23)packet(m,p,q.source,v,q.amount*(v===u||q.fullSplash?1:.5),q.slot,q.volley,v===u,impact);
    }m.ewProjectiles195=(m.ewProjectiles195||[]).filter(q=>q.alive);
  }
  P.ewAttack195=function(p,u){
    const s=active(this,p);if(blocked(this,p)||p.cd>EPS||!legal(this,p,u))return false;
    const mode=s.r?'R':s.eUntil>this.t+EPS?'E':'basic';if(mode==='R'&&(s.r.ammo<=0||s.reserveQuarters<4)){endR(this,p,'ammo');return false;}
    const fifth=counter(this,p),interval=p.atkCd;
    const volley={id:p.id+':'+s.life+':v'+(++s.volleySequence),life:s.life,target:u,mode,fifth,subshot:0,shared:{goodGiftUsed:false},itemContext:this.basicItem160,critContext:this.critContext1517};
    let amount=mode==='R'?rules(this).r.damage[rank(p,2)]:mode==='E'?rules(this).e.damage[rank(p,1)]:1;amount*=p.ad*(fifth?1.5:1);if(p.buffs.red)amount+=18;
    const radius=mode==='R'?8:fifth?4.5:0,slot=mode==='R'?2:mode==='E'?1:-1;
    if(mode==='R'){if(s.r.ammo<=0||s.reserveQuarters<4)return false;s.r.ammo--;s.reserveQuarters-=4;if(p.buffs.wisdel2)p.buffs.wisdel2.charges=s.r.ammo;}
    p.cd=interval;const ok=launch(this,p,p,u,volley,amount,slot,radius,mode==='R'||fifth);
    if(!ok)throw Error('EW195 launch passed public legality but failed the same synchronous release check');
    if(mode==='E'){const serial=s.eSerial,gap=Math.min(.08,interval/6);for(let subshot=1;subshot<3;subshot++)this.pending13.push({at:this.t+gap*subshot,run:()=>{
      if(!alive(this,p,volley.life)||state(this,p).eSerial!==serial||state(this,p).eUntil<=this.t+EPS||state(this,p).r)return;
      launch(this,p,p,u,{...volley,subshot},amount,slot,radius,fifth);
    }});}
    if(mode==='R'&&s.r.ammo===0)endR(this,p,'ammo');return true;
  };
  P.heroDeathSource170=function(source,u){const owner=source?.ewShadow195?this.players.find(p=>p.id===source.owner):null;return O.heroDeathSource170.call(this,owner||source,u);};
  P.damage=function(source,u,n,magic=false,trueDmg=false,...rest){
    const was=!!u?.alive,owner=is(source)?source:source?.ewShadow195?this.players.find(p=>p.id===source.owner):null;
    const rewarded=this.ewRewardedDeaths195||(this.ewRewardedDeaths195=new WeakSet());if(was)rewarded.delete(u);
    if(is(u)&&!trueDmg)n*=1-.08*shadows(this,u).filter(v=>distance(v,u)<=u.range+EPS).length;
    const out=O.damage.call(this,source,u,n,magic,trueDmg,...rest);
    if(was&&!u.alive&&!rewarded.has(u)){rewarded.add(u);if(is(u))death(this,u,'death');if(owner&&u.team!==owner.team)addReserve(this,owner,u);}
    return out;
  };
  P.visionSources=function(team){return O.visionSources.call(this,team).concat(this.units.filter(u=>u.team===team&&shadowValid(this,u)).map(u=>({x:u.x,z:u.z,r:u.range,kind:'ewShadow195'})));};
  P.ai=function(p,...args){if(!is(p))return O.ai.call(this,p,...args);const prior=this.ewAI195;this.ewAI195=p.id;try{return O.ai.call(this,p,...args);}finally{this.ewAI195=prior;}};
  P.tick=function(dt=.05){
    for(const p of this.players.filter(is)){const s=state(this,p);if(!p.alive)death(this,p,'death');else if(!s.wasAlive){s.wasAlive=true;s.life++;s.counter=0;s.lastAttack=null;}active(this,p);
      if(s.lastAttack!==null&&this.t-s.lastAttack>=5-EPS)s.counter=0;
      for(const u of this.units.filter(u=>u.ewShadow195&&u.owner===p.id))if(u.alive&&!shadowValid(this,u))removeShadow(this,p,u,'expired');
    }
    const before=this.t,out=O.tick.call(this,dt),elapsed=this.t-before;if(elapsed<=0)return out;projectiles(this);
    for(const p of this.players.filter(is)){const s=state(this,p);active(this,p);
      if(s.qCharges<2){s.qRecharge-=elapsed*(p.buffs.blue?1.2:1);while(s.qRecharge<=EPS&&s.qCharges<2){s.qCharges++;if(s.qCharges<2)s.qRecharge+=qCycle(this,p);}if(s.qCharges===2)s.qRecharge=0;}
      p.skillCd[0]=s.qCharges?0:Math.max(0,s.qRecharge);
      for(const u of shadows(this,p)){
        u.range=p.range*.6;u.ad=p.ad*rules(this).q.damage[rank(p,0)]*(u.ewEmpowered195?1.2:1);u.as=p.as*.9*(u.ewEmpowered195?1.2:1);u.atkCd=1/Math.max(.25,u.as);u.path=u.dest=u.goal=null;u.input={x:0,z:0};
        const targets=this.units.filter(v=>['hero','minion','camp','crab'].includes(v.kind)&&legal(this,p,v,u,u.range));targets.sort((a,b)=>({hero:0,minion:1,camp:2,crab:2}[a.kind]-{hero:0,minion:1,camp:2,crab:2}[b.kind])||distance(a,u)-distance(b,u)||String(a.id).localeCompare(String(b.id)));
        if(u.cd<=EPS&&targets.length){const target=targets[0],volley={id:u.id+':'+(++u.ewShot195),life:s.life,target,mode:'shadow',fifth:false,subshot:0,shared:{goodGiftUsed:true}};if(launch(this,p,u,target,volley,u.ad,0,0,false))u.cd=u.atkCd;}
      }
    }
    this.units=this.units.filter(u=>!u.ewShadow195||u.alive);return out;
  };
  P.snapshot=function(...args){const out=O.snapshot.apply(this,args),team=args[0],table=new Map(this.players.filter(is).map(p=>[p.id,p]));for(const row of[...out.units,...(out.roster||[])]){const p=table.get(row.id);if(p)row.ew195=serialize(this,p);const u=this.units.find(u=>u.id===row.id);if(u?.ewShadow195)Object.assign(row,{ewShadow195:true,owner:u.owner,ewOwnerLife195:u.ewOwnerLife195,ewRemaining195:Math.max(0,u.ewExpires195-this.t),ewEmpowered195:u.ewEmpowered195});}
    out.ewProjectiles195=(this.ewProjectiles195||[]).filter(q=>q.alive&&(!team||q.team===team||this.visible(team,{...q,kind:'summon'}))).map(q=>({id:q.id,shotId:q.shotId,ownerID:q.ownerID,actor:q.actor,team:q.team,x:q.x,z:q.z,toID:q.toID,speed:q.speed,alive:true,life:q.life,kind:q.kind,source:q.kind==='ewOwner195'?'owner':'shadow',slot:q.slot,mode:q.volley.mode,fifth:q.volley.fifth,subshot:q.volley.subshot,volleyId:q.volley.id}));return out;};

  module.exports.EW195={version:195,reserveUnit:'quarter-round',reserveMaximum:24,ownerAndShadowLifeGuard:true};
})(Match,{"version":195,"finalized":true,"q":{"charges":2,"cd":[14,13,12,11,10],"mana":45,"damage":[0.6,0.65,0.7,0.75,0.8]},"e":{"cd":[22,20.9,19.8,18.7,17.6],"mana":70,"damage":[0.6,0.65,0.7,0.75,0.8]},"r":{"mana":100,"damage":[1.8,2,2.2]}});
/* EW195_CORE_END */

/* LOGOS195_CORE_BEGIN */
(function installLogos195(Match, spec, systems) {
 const P=Match.prototype;if(P.logosInstalled195)return;
 Object.defineProperty(P,'logosInstalled195',{value:true});
 const O={};for(const k of ['stats','skill','attack','intent','tick','snapshot','equipmentResist160','damage','summon','ai'])O[k]=P[k];
 const EPS=1e-7,is=p=>p?.kind==='hero'&&p.hero==='logos',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),rank=(p,i)=>Math.max(0,Math.min(i===2?2:4,(p.skillLv[i]||1)-1));
 const S=p=>p.logos195State||(p.logos195State={life:1,wasAlive:p.alive!==false,progress:0,credits:0,manaCarry:0,evolved:[false,false,false],nextQEnhanced:false,nextEEnhanced:false,q:null,e:null,r:null,sequence:0,paid:0});
 const blocked=(m,p)=>!p?.alive||p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t;
 const cool=(p,n)=>n*100/(100+Math.max(0,p.haste||0));
 function event(m,p,action,extra={}) {m.emit({type:'logos195'+action,hero:'logos',from:p.id,owner:p.id,team:p.team,life:S(p).life,x:p.x,z:p.z,...extra});}
 function legal(m,p,u,range,heroOnly=false){return !!(u&&u.alive&&u.team!==p.team&&(!heroOnly||u.kind==='hero')&&!['tower','base','construct','support1512'].includes(u.kind)&&!u.chess23&&!m.schwarzUntargetable149m?.(u)&&!(u.timeEnd159F?.until>m.t)&&!(u.shop160?.stasis>m.t)&&m.visible(p.team,u)&&D(p,u)<=range+EPS);}
 function inField(f,q){const d=D(f,q);if(d>f.rad+EPS)return false;if(d<EPS)return true;const a=Math.atan2(q.z-f.z,q.x-f.x),delta=Math.atan2(Math.sin(a-f.dir),Math.cos(a-f.dir));return Math.abs(delta)<=f.arc*Math.PI/360+EPS;}
 function field(m,p){const r=S(p).r;return r&&p.alive?{owner:p.id,team:p.team,x:p.x,z:p.z,dir:r.dir,rad:spec.r.range,arc:spec.r.angleDegrees,expires:r.end,life:S(p).life}:null;}
 function slow(m,p,u,n,t){if(!u?.alive)return;m.control23(u,'slow',t);u.slowPct23=Math.max(u.slowPct23||0,n);m.recordHeroDebuff170?.(p,u,t,n);}
 function recordMana(m,p,n){const s=S(p);s.paid+=n;
  if(s.evolved.every(Boolean))return true;s.manaCarry+=n;
  while(s.manaCarry+EPS>=spec.passive.manaStep){s.manaCarry-=spec.passive.manaStep;s.progress+=spec.passive.layersPerStep;}
  while(s.progress>=spec.passive.layersPerEvolution){s.progress-=spec.passive.layersPerEvolution;s.credits++;}
  const missing=s.evolved.filter(x=>!x).length;s.credits=Math.min(s.credits,missing);if(s.credits===missing){s.progress=0;s.manaCarry=0;}
  return true;
 }
 function spend(m,p,n){if(p.mp+EPS<n)return false;p.mp=Math.max(0,p.mp-n);return recordMana(m,p,n);}
 function canEvolve(m,p,i){return Number.isInteger(i)&&i>=0&&i<3&&p.alive&&p.skillLv[i]>0&&S(p).credits>0&&!S(p).evolved[i]&&!systems.canLearn(p.level,p.skillLv,p.points,i,p.passiveLv||0);}
 function end(m,p,i,reason,refund=false){const s=S(p),key=['q','e','r'][i],b=s[key];if(!b)return;s[key]=null;
  if(i===0)p.skillCd[0]=cool(p,spec.q.cd[rank(p,0)]);
  if(i===1&&refund)p.skillCd[1]=Math.max(0,p.skillCd[1]-Math.max(0,b.end-m.t));
  if(i===2)m.clearLogosProjectiles195(p,fieldFrom(p,b),reason);
  event(m,p,key+'End',{reason,refunded:refund?Math.max(0,b.end-m.t):0,serial:b.serial});m.stats(p);
 }
 function fieldFrom(p,r){return{owner:p.id,team:p.team,x:p.x,z:p.z,dir:r.dir,rad:spec.r.range,arc:spec.r.angleDegrees};}
 function death(m,p){const s=S(p);if(!s.wasAlive)return;s.wasAlive=false;for(let i=0;i<3;i++)end(m,p,i,'death');s.life++;s.nextQEnhanced=s.nextEEnhanced=false;}
 function gate(m,p,i){const s=S(p),key=['q','e','r'][i];if(blocked(m,p))return'blocked';if(!p.skillLv[i])return'unlearned';if(s[key])return null;if((i===1&&s.r)||(i===2&&s.e))return'mutual-exclusion';if(p.skillCd[i]>EPS)return'cooldown';const mana=i===0?spec.q.manaPerSecond:spec[key].mana;if(p.mp+EPS<mana)return'mana';return null;}
 function serialize(m,p){const s=S(p),x={version:195,life:s.life,progress:s.progress,credits:s.credits,evolved:s.evolved.slice(),canEvolve:[0,1,2].map(i=>canEvolve(m,p,i)),nextQEnhanced:s.nextQEnhanced,nextEEnhanced:s.nextEEnhanced,skillCd:p.skillCd.slice(),gates:[0,1,2].map(i=>({canCast:gate(m,p,i)===null,canCancel:!!s[['q','e','r'][i]]&&!blocked(m,p),reason:gate(m,p,i)}))};for(const [k,n]of[['q','Q'],['e','E'],['r','R']]){x[n+'active']=!!s[k];x[n+'remaining']=s[k]?(s[k].toggle?1:Math.max(0,s[k].end-m.t)):0;}x.Qtoggle=!!s.q?.toggle;x.ETarget=s.e?.target||null;x.field=field(m,p);return x;}
 P.logosState195=function(p){return S(p);};P.logosSnapshot195=function(p){return serialize(this,p);};P.logosSpend195=function(p,n){return spend(this,p,n);};
 P.logosAttackBlocked195=function(p){return is(p)&&!!(S(p).q||S(p).r);};
 P.logosInField195=inField;
 P.stats=function(p){const out=O.stats.call(this,p);if(is(p)){const s=S(p);if(s.evolved.every(Boolean))p.ap*=1+spec.passive.completeAPBonus;if(s.e){p.speed*=spec.e.selfMoveMultiplier;if(s.evolved[1])p.mr*=1+spec.e.evolvedMRBonus[rank(p,1)];}}return out;};
 P.equipmentResist160=function(p,u,magic){if(!magic||['tower','base'].includes(u?.kind))return O.equipmentResist160.call(this,p,u,magic);
  let shred=0;for(const a of Object.values(u?.logosDecay195||{}))if(a.end>this.t)shred=Math.max(shred,a.shred||0);const original=u.mr;let n;u.mr=Math.max(0,(original||0)-shred);try{n=O.equipmentResist160.call(this,p,u,magic);}finally{u.mr=original;}
  if(is(p)){const idx=Math.max(0,Math.min(4,(p.passiveLv||1)-1)),pct=Math.min(spec.passive.penetrationCap,spec.passive.penetrationByPassiveRank[idx]+Math.max(0,p.maxMp||0)*spec.passive.penetrationPerMaxMana);n*=1-pct;}return Math.max(0,n);
 };
 P.attack=function(p,...a){if(this.logosAttackBlocked195(p))return false;return O.attack.call(this,p,...a);};
 P.intent=function(id,c,...a){const p=this.players.find(p=>p.id===id);if(c?.type==='evolveLogos195'){if(!is(p)||p.bot||this.result||!canEvolve(this,p,c.i))return false;const s=S(p);s.credits--;s.evolved[c.i]=true;this.stats(p);event(this,p,'evolve',{slot:c.i,evolved:s.evolved.slice()});return true;}if(!is(p))return O.intent.call(this,id,c,...a);const before=p.mp,paid=S(p).paid,out=O.intent.call(this,id,c,...a),other=Math.max(0,before-p.mp-(S(p).paid-paid));if(other>EPS)recordMana(this,p,other);return out;};
 P.summon=function(p,...a){if(!is(p))return O.summon.call(this,p,...a);const before=p.mp,paid=S(p).paid,out=O.summon.call(this,p,...a),other=Math.max(0,before-p.mp-(S(p).paid-paid));if(other>EPS)recordMana(this,p,other);return out;};
 P.ai=function(p,...a){if(!is(p))return O.ai.call(this,p,...a);const before=this.logosAI195;this.logosAI195=p.id;try{return O.ai.call(this,p,...a);}finally{this.logosAI195=before;}};
 P.skill=function(p,i,point,...a){if(!is(p))return O.skill.call(this,p,i,point,...a);if(!Number.isInteger(i)||i<0||i>2||gate(this,p,i)!==null)return false;const s=S(p),key=['q','e','r'][i];if(s[key]){if(this.logosAI195===p.id)return false;end(this,p,i,'manual');return true;}
  let target=null;if(i===1){target=this.players.filter(u=>legal(this,p,u,spec.e.range,true)).sort((a,b)=>D(a,point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?point:p)-D(b,point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?point:p)||String(a.id).localeCompare(String(b.id)))[0];if(!target)return false;}
  const mana=i===0?spec.q.manaPerSecond:spec[key].mana;if(!spend(this,p,mana))return false;this.cancelRecall(p,'技能中断');
  const serial=++s.sequence,b={serial,start:this.t,end:this.t+spec[key].duration,next:this.t+(i===0?1/(s.nextQEnhanced?spec.q.enhancedBoltsPerSecond:spec.q.boltsPerSecond):spec[key].interval),enhanced:i===0?s.nextQEnhanced:i===1?s.nextEEnhanced:false,evolved:s.evolved[i]};
  if(i===0){b.toggle=true;b.end=null;b.rate=b.enhanced?spec.q.enhancedBoltsPerSecond:spec.q.boltsPerSecond;b.nextMana=this.t+1;b.used=[];s.nextQEnhanced=false;s.nextEEnhanced=true;p.skillCd[0]=0;}
  if(i===1){b.target=target.id;s.nextEEnhanced=false;s.nextQEnhanced=true;p.skillCd[1]=cool(p,spec.e.cd[rank(p,1)]);}
  if(i===2){const good=point&&Number.isFinite(point.x)&&Number.isFinite(point.z)&&D(p,point)>EPS;b.dir=good?Math.atan2(point.z-p.z,point.x-p.x):(p.face>=0?Math.PI/2:-Math.PI/2);p.skillCd[2]=cool(p,spec.r.cd[rank(p,2)]);}
  s[key]=b;if(i!==1){p.anim='skill';p.animUntil=this.t+(i===0?1:spec[key].duration);if(p.attack188){p.attack188.phase='cancelled';p.attack188=null;}p.attackMoveUntil153=0;}
  this.stats(p);event(this,p,key+'Cast',{slot:i,serial,target:target?.id,tx:target?.x??point?.x??p.x,tz:target?.z??point?.z??p.z,duration:i===0?null:spec[key].duration,toggle:i===0,enhanced:b.enhanced,evolved:b.evolved,rad:i===2?spec.r.range:undefined,arc:i===2?spec.r.angleDegrees:undefined,dir:b.dir});return true;
 };
 function landed(m,u,hp,shield,seq,p){return u.hp<hp||(u.shield||0)<shield||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.n>0);}
 P.logosHit195=function(p,u,n,i,extra={}){if(!legal(this,p,u,Infinity))return false;const hp=u.hp,shield=u.shield||0,seq=this.eventSeq||0,old=this.logosHitContext195;this.logosHitContext195={p,i,extra};try{this.damage(p,u,n,true,false,i,false,i);}finally{this.logosHitContext195=old;}const ok=landed(this,u,hp,shield,seq,p);if(ok){if(i===0&&extra.enhanced)slow(this,p,u,spec.q.enhancedSlow,spec.q.slowDuration);if(i===1&&S(p).evolved[1])slow(this,p,u,spec.e.evolvedSlow,spec.e.slowDuration);event(this,p,['qHit','eTick','rTick'][i],{slot:i,target:u.id,to:u.id,tx:u.x,tz:u.z,n:Math.max(0,hp-u.hp),enhanced:!!extra.enhanced});}return ok;};
 P.logosDecayHit195=function(p,u){if(!S(p).evolved[0]||!u.alive||this.logosDecayDepth195)return;u.logosDecay195||={};let a=u.logosDecay195[p.id];if(!a||a.end<=this.t)a=u.logosDecay195[p.id]={stacks:0,end:0,shred:0,burstAt:a?.burstAt??-Infinity};const ir=rank(p,0);a.stacks=Math.min(spec.decay.maximumStacks,a.stacks+1);a.end=this.t+spec.decay.duration;a.shred=a.stacks*spec.decay.mrPerStack[ir];
  event(this,p,'decay',{target:u.id,to:u.id,tx:u.x,tz:u.z,stacks:a.stacks,shred:a.shred});
  if(a.stacks<spec.decay.maximumStacks||this.t-a.burstAt<spec.decay.targetCooldown-EPS)return;a.burstAt=this.t;a.stacks=0;a.shred=0;a.end=this.t;
  const monster=['camp','crab'].includes(u.kind),wanted=u.maxHp*spec.decay.burstMaxHPRatio[ir],n=monster?Math.min(wanted,spec.decay.monsterCapBase[ir]+(p.ap||0)*spec.decay.monsterCapAP):wanted;
  this.logosDecayDepth195=(this.logosDecayDepth195||0)+1;try{this.damage(p,u,n,monster,!monster,3,true,3);}finally{this.logosDecayDepth195--;}
  event(this,p,'decay',{target:u.id,to:u.id,tx:u.x,tz:u.z,stacks:0,burst:true,n});
 };
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...a){const alive=!!u?.alive,hp=u?.hp,shield=u?.shield||0,seq=this.eventSeq||0;
  const participation=alive&&u?.kind==='hero'?this.players.filter(x=>is(x)&&x.alive&&S(x).e?.target===u.id&&(p===x||this.t-(u.damageBy?.[x.id]??-999)<10)).map(x=>x.id):[];
  const out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...a),hit=alive&&p&&landed(this,u,hp,shield,seq,p);
  if(hit&&is(p)&&!this.logosDecayDepth195&&!this.logosHitContext195?.extra?.drain&&Number.isInteger(slot)&&slot>=0&&slot<3){this.logosDecayHit195(p,u);if(u.alive&&slot===0&&u.kind==='minion'&&u.hp<u.maxHp*spec.q.minionExecuteRatio){this.logosDecayDepth195=(this.logosDecayDepth195||0)+1;try{O.damage.call(this,p,u,u.hp+Math.max(0,u.shield||0)+1,false,true,3,true,3);}finally{this.logosDecayDepth195--;}}
   if(u.alive&&slot===2&&S(p).evolved[2]&&u.kind==='hero'&&u.hp<u.maxHp*spec.r.evolvedExecuteRatio){this.logosDecayDepth195=(this.logosDecayDepth195||0)+1;try{O.damage.call(this,p,u,u.hp+Math.max(0,u.shield||0)+1,false,true,3,true,3);}finally{this.logosDecayDepth195--;}}}
  if(alive&&!u.alive){for(const id of participation){const owner=this.players.find(x=>x.id===id);if(owner?.alive)end(this,owner,1,'participating-kill',true);}if(is(u))death(this,u);}
  return out;
 };
 function update(m,p){const s=S(p);if(!p.alive){death(m,p);return;}if(!s.wasAlive){s.wasAlive=true;delete p.buffs.logos0;delete p.buffs.logos1;delete p.buffs.logos2;}
  if(p.bot&&s.credits)for(const i of [0,2,1])if(canEvolve(m,p,i)){s.credits--;s.evolved[i]=true;m.stats(p);event(m,p,'evolve',{slot:i,evolved:s.evolved.slice()});break;}
  for(const [i,key]of [[0,'q'],[1,'e'],[2,'r']]){let b=s[key];if(!b)continue;if(blocked(m,p)){end(m,p,i,'interrupted');continue;}
   if(i===1){const u=m.units.find(u=>u.id===b.target);if(!legal(m,p,u,spec.e.breakRange,true)){end(m,p,1,'target-lost');continue;}}
   if(i===0){p.anim='skill';p.animUntil=m.t+1;while((b.toggle||b.nextMana<b.end-EPS)&&b.nextMana<=m.t+EPS){if(!spend(m,p,spec.q.manaPerSecond)){end(m,p,0,'mana');break;}b.nextMana++;}if(s.q!==b)continue;}
   while(s[key]===b&&b.next<=Math.min(m.t,b.toggle?m.t:b.end)+EPS){const scheduled=b.next;b.next+=i===0?1/b.rate:spec[key].interval;
    if(i===0){const pool=m.units.filter(u=>legal(m,p,u,spec.q.range)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||D(p,a)-D(p,b)||String(a.id).localeCompare(String(b.id)));if(!pool.length)continue;
     let candidates=pool.filter(u=>!b.used.includes(u.id));if(!candidates.length){b.used=[];candidates=pool;}const u=candidates[0];b.used.push(u.id);
     const id='logos195-q-'+p.id+'-'+(++m.seq),flight=Math.max(.08,D(p,u)/65),life=s.life,n=spec.q.base[rank(p,0)]+(p.ap||0)*spec.q.ap,from={x:p.x,z:p.z};
     m.queueLogosFlying195(p,u,flight,()=>{if(p.alive&&S(p).life===life&&u.alive)m.logosHit195(p,u,n,0,{enhanced:b.enhanced});},id);
     event(m,p,'qShot',{slot:0,serial:b.serial,projectileId:id,target:u.id,to:u.id,tx:u.x,tz:u.z,ox:from.x,oz:from.z,flight,enhanced:b.enhanced});
    }else if(i===1){const u=m.units.find(u=>u.id===b.target);if(!legal(m,p,u,spec.e.breakRange,true))break;const n=spec.e.base[rank(p,1)]+(p.ap||0)*spec.e.ap;m.logosHit195(p,u,n,1,{enhanced:b.enhanced});
     if(s.e===b&&b.enhanced&&u.alive){const hp=u.hp;m.logosHit195(p,u,u.maxHp*spec.e.enhancedDrainMaxHPRatioPerSecond*spec.e.interval,1,{enhanced:true,drain:true});const gain=Math.max(0,hp-u.hp);if(gain>0)m.heal(p,gain,p,'ability',1);}
    }else{const f=field(m,p),targets=m.players.filter(u=>legal(m,p,u,spec.r.range,true)&&inField(f,u)).sort((a,b)=>D(p,a)-D(p,b)||String(a.id).localeCompare(String(b.id))).slice(0,spec.r.maximumTargets[rank(p,2)]);for(const u of targets)m.logosHit195(p,u,spec.r.base[rank(p,2)]+(p.ap||0)*spec.r.ap,2);}
   }
   if(s[key]===b&&!b.toggle&&m.t>=b.end-EPS)end(m,p,i,'expired');
  }
 }
 P.tick=function(dt=.05){if(this.result)return O.tick.call(this,dt);for(const p of this.players)if(is(p)){const s=S(p);if(!p.alive)death(this,p);for(const k of ['logos0','logos1','logos2'])delete p.buffs[k];if(s.r&&s.r.end<=this.t+EPS)end(this,p,2,'expired');}
  const before=this.t,out=O.tick.call(this,dt);if(this.t>before&&!this.result){for(const p of this.players)if(is(p))update(this,p);for(const u of this.units)for(const[k,a]of Object.entries(u.logosDecay195||{}))if(a.end<=this.t&&this.t-a.burstAt>spec.decay.targetCooldown)delete u.logosDecay195[k];}return out;
 };
 P.snapshot=function(team,...a){const out=O.snapshot.call(this,team,...a);for(const u of out.units){const actual=this.units.find(p=>p.id===u.id);if(is(actual))u.logos195=serialize(this,actual);if(actual?.logosDecay195)u.logosDecay195=Object.entries(actual.logosDecay195).filter(([,a])=>a.end>this.t&&a.stacks>0).map(([owner,a])=>({owner,stacks:a.stacks,remaining:Math.max(0,a.end-this.t)}));}out.logosFields195=this.players.filter(is).map(p=>field(this,p)).filter(f=>f&&(!team||f.team===team||this.visible(team,this.players.find(p=>p.id===f.owner))));return out;};
})(Match,{"version":195,"passive":{"manaStep":40,"layersPerStep":5,"layersPerEvolution":100,"maximumEvolutions":3,"completeAPBonus":0.15,"penetrationByPassiveRank":[0.02,0.03,0.04,0.05,0.06],"penetrationPerMaxMana":0.00001,"penetrationCap":0.25},"q":{"duration":null,"toggle":true,"cd":[1,1,1,1,1],"manaPerSecond":20,"range":18,"boltsPerSecond":3,"enhancedBoltsPerSecond":4,"base":[20,25,30,35,40],"ap":0.12,"minionExecuteRatio":0.2,"enhancedSlow":0.2,"slowDuration":0.5},"decay":{"maximumStacks":5,"duration":4,"mrPerStack":[2,2.5,3,3.5,4],"burstMaxHPRatio":[0.02,0.0225,0.025,0.0275,0.03],"targetCooldown":1,"monsterCapBase":[100,125,150,175,200],"monsterCapAP":0.4},"e":{"duration":6,"mana":60,"range":22,"breakRange":24,"interval":0.5,"base":[20,25,30,35,40],"ap":0.15,"selfMoveMultiplier":0.8,"evolvedMRBonus":[0.4,0.45,0.5,0.55,0.65],"evolvedSlow":0.15,"slowDuration":0.5,"enhancedDrainMaxHPRatioPerSecond":0.02,"cd":[15,14.5,14,13.5,12.5]},"r":{"duration":6,"mana":100,"range":18,"angleDegrees":240,"interval":0.6,"maximumTargets":[3,3,4],"base":[85,90,100],"ap":0.25,"projectileSpeedMultiplier":0.2,"evolvedExecuteRatio":0.1,"cd":[75,70,65]},"policy":{"qAndRStopOrdinaryAttacks":true,"eAndRMutuallyExclusive":true,"qAndEMutuallyEnhanceNextCast":true,"nextCastTokensExpireOnDeath":true,"evolutionPersistsOnDeath":true,"upgradeButtonPrecedesEvolution":true,"evolutionIntent":"evolveLogos195","evolutionRequiresLearnedSkill":true,"noAutomaticHumanEvolution":true,"decayDoesNotRecursivelyTrigger":true,"projectileClearOnlyEnemyFlyingProjectiles":true}},SYSTEMS);
(function installProjectileFields195(Match) {
 const P=Match.prototype;if(P.projectileFieldsInstalled195)return;Object.defineProperty(P,'projectileFieldsInstalled195',{value:true});
 const O={emit:P.emit,snapshot:P.snapshot};
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),EPS=1e-8;
 function fields(m){return m.players.filter(p=>p.hero==='logos'&&p.alive&&p.logos195State?.r&&p.logos195State.r.end>=m.t-EPS).map(p=>({owner:p.id,team:p.team,x:p.x,z:p.z,dir:p.logos195State.r.dir,rad:18,arc:240}));}
 function owner(m,q){return q.p||m.units.find(u=>u.id===(q.ownerID||q.owner||q.from))||null;}
 function team(m,q){return q.team||owner(m,q)?.team||'N';}
 function inField(m,f,q){return m.logosInField195(f,q);}
 function attachEvent(m,q){for(let i=m.events.length-1;i>=0;i--){const e=m.events[i];if(e.time<m.t-EPS)break;if(e.projectile195Id||e.from!==q.owner||(e.to||e.target)!==q.to)continue;if(e.type==='attack'||e.projectileId===q.id||e.flight>0||e.flight40>0){e.projectile195Id=q.id;q.slot=e.slot??q.slot;}}}
 function cleared(m,q,f){if(q.logosCleared195)return;q.logosCleared195=true;q.done=true;q.alive=false;const p=owner(m,q);if(q.kind==='homing'&&q.hero==='ceobe')m.ceobeEnd149w?.(p,q.id);if(q.schwarzToken195)m.releaseSchwarz149m?.(p,q.schwarzToken195);m.emit({type:'logos195projectileClear',projectileId:q.id,owner:q.ownerID||q.owner||q.p?.id,from:q.ownerID||q.owner||q.p?.id,team:team(m,q),x:q.x,z:q.z,fieldOwner:f.owner});}
 P.projectileFields195=function(q){if(q.logosCleared195||q.alive===false)return{speedFactor:0,canExist:false};const qt=team(this,q),f=fields(this).some(f=>f.team!==qt&&inField(this,f,q));return{speedFactor:f?.2:1,canExist:true};};
 P.projectileStep195=function(q,seconds){if(q.logosCleared195||seconds<=0)return 0;const v=q.speed||0;if(v<=0)return 0;const fs=fields(this).filter(f=>f.team!==team(this,q));if(!fs.length)return seconds*v;
  let t=seconds,x=q.x,z=q.z,travel=0,iterations=0;while(t>EPS&&iterations++<2048){const factor=fs.some(f=>inField(this,f,{x,z}))?.2:1,stepTime=Math.min(t,.25/(v*factor)),step=v*factor*stepTime;x+=(q.dx||0)*step;z+=(q.dz||0)*step;travel+=step;t-=stepTime;}return travel;
 };
 P.projectileIsFlying195=function(p){return !!p&&!['mlynar','theresis','chen','surtr','zuole','nearl2','mudrock','hsguma','texas2','ascln','gladiia','ulpian','bagpipe','saria','ines'].includes(p.hero);};
 P.projectileMeta195=function(p,u,duration,id=null,delay=0,releaseToken=null){if(!this.projectileIsFlying195(p)||!u||duration<=0)return null;const q={id:id||'flight195-'+(++this.seq),owner:p.id,from:p.id,to:u.id,hero:p.hero,slot:this.effectSlot149k?.(p)??null,kind:'homing',team:p.team,x:p.x,z:p.z,ox:p.x,oz:p.z,tx:u.x,tz:u.z,duration,progress:0,launchAt:this.t+delay,lastAt:this.t+delay,speedFactor:1,done:false,schwarzToken195:releaseToken};attachEvent(this,q);return q;};
 P.queueLogosFlying195=function(p,u,duration,run,id){const q=this.projectileMeta195(p,u,duration,id);this.pending13.push({at:this.t+duration,flying195:q,run});return q;};
 P.emit=function(e,...a){if(e&&(e.type==='attack'||e.type==='logos195qShot'||e.flight>0||e.flight40>0)){const id=e.projectileId;let row=null;for(let i=this.pending13.length-1;i>=0;i--){const q=this.pending13[i].flying195;if(q&&q.owner===e.from&&q.to===(e.to||e.target)&&(id?q.id===id:Math.abs(q.launchAt-this.t)<EPS)){row=q;break;}}if(row){row.slot=e.slot??row.slot;e={...e,projectile195Id:row.id};}}return O.emit.call(this,e,...a);};
 P.updateFlying195=function(){for(let i=this.pending13.length-1;i>=0;i--){const row=this.pending13[i],q=row.flying195;if(!q)continue;if(q.logosCleared195){this.pending13.splice(i,1);continue;}if(this.t<=q.launchAt)continue;
   const elapsed=Math.max(0,this.t-q.lastAt);q.lastAt=this.t;const u=this.units.find(u=>u.id===q.to);if(u){q.tx=u.x;q.tz=u.z;}
   const delta=elapsed/q.duration,n=Math.max(1,Math.ceil(D({x:q.ox+(q.tx-q.ox)*q.progress,z:q.oz+(q.tz-q.oz)*q.progress},{x:q.ox+(q.tx-q.ox)*(q.progress+delta),z:q.oz+(q.tz-q.oz)*(q.progress+delta)})/.25));let advanced=0;
   for(let j=0;j<n;j++){q.x=q.ox+(q.tx-q.ox)*q.progress;q.z=q.oz+(q.tz-q.oz)*q.progress;const f=this.projectileFields195(q).speedFactor,prior=q.progress;q.progress=Math.min(1,q.progress+delta/n*f);advanced+=q.progress-prior;if(q.progress>=1-EPS)break;}
   q.speedFactor=delta>EPS?advanced/delta:1;q.x=q.ox+(q.tx-q.ox)*q.progress;q.z=q.oz+(q.tz-q.oz)*q.progress;
   // Outside every field this leaves the original due time exactly unchanged.
   if(q.progress>=1-EPS)row.at=Math.min(row.at,this.t);else if(q.speedFactor<1-EPS||row.at<=this.t)row.at=this.t+(1-q.progress)*q.duration;
  }};
 P.clearLogosProjectiles195=function(p,f,reason){if(!f)return;const eligible=q=>team(this,q)!==p.team&&inField(this,f,q);
  this.pending13=this.pending13.filter(row=>{const q=row.flying195;if(q&&q.launchAt<=this.t+EPS&&eligible(q)){cleared(this,q,f);return false;}return true;});
  // Preserve the original context-capturing push implementation after filtering.
  const rows=this.pending13,queue=this.pending149k();Array.prototype.push.apply(queue,rows);this.pending13=queue;
  for(const key of ['ceobeProjectiles149w','schwarzProjectiles149m','swireShots158','harukaWaves149y','ewProjectiles195'])if(this[key])this[key]=this[key].filter(q=>{if(!q.done&&eligible(q)){cleared(this,q,f);if(key==='ceobeProjectiles149w')this.ceobeEnd149w?.(q.p,q.id);if(key==='schwarzProjectiles149m')this.releaseSchwarz149m?.(q.p,q.shot?.token);return false;}return true;});
  if(this.jungle163?.shots)this.jungle163.shots=this.jungle163.shots.filter(q=>{if(eligible(q)){cleared(this,q,f);return false;}return true;});
  if(this.cqbwObjects1514)this.cqbwObjects1514=this.cqbwObjects1514.filter(q=>{if(q.phase==='flight'&&eligible(q)){cleared(this,q,f);return false;}return true;});
 };
 P.snapshot=function(teamID,...a){const out=O.snapshot.call(this,teamID,...a),rows=this.pending13.filter(r=>r.flying195&&!r.flying195.logosCleared195).map(r=>r.flying195).map(q=>({id:q.id,owner:q.owner,from:q.owner,to:q.to,hero:q.hero,slot:q.slot,kind:q.kind,team:q.team,x:q.x,z:q.z,ox:q.ox,oz:q.oz,tx:q.tx,tz:q.tz,progress:q.progress,duration:q.duration,speedFactor:q.speedFactor,launchAt:q.launchAt}));
  for(const[kind,key]of[['ceobe','ceobeProjectiles149w'],['schwarz','schwarzProjectiles149m']])for(const q of this[key]||[]){if(q.done||q.logosCleared195)continue;const p=owner(this,q),max=q.max||0,travel=q.distance||0,ox=q.x-(q.dx||0)*travel,oz=q.z-(q.dz||0)*travel;rows.push({id:q.id,owner:p?.id,from:p?.id,hero:p?.hero,slot:q.slot??q.shot?.slot??null,aiming:!!q.shot?.aiming,last:!!q.shot?.last,kind,team:team(this,q),x:q.x,z:q.z,ox,oz,tx:ox+(q.dx||0)*max,tz:oz+(q.dz||0)*max,progress:max>0?Math.max(0,Math.min(1,travel/max)):0,duration:q.speed>0?max/q.speed:0,speedFactor:this.projectileFields195(q).speedFactor,weapon:q.weapon});}
  out.flyingProjectiles195=rows.filter(q=>!teamID||q.team===teamID||this.visible(teamID,q));return out;};
})(Match);
/* LOGOS195_CORE_END */

/* UPSTREAM_PR8_COMPAT195_BEGIN */
(function installPR8Compatibility195(Match){
 const P=Match.prototype;if(P.upstreamPR8Installed195)return;Object.defineProperty(P,'upstreamPR8Installed195',{value:true});const O={intent:P.intent,tick:P.tick,snapshot:P.snapshot};
 const healing=(m,p)=>p?.hero==='silence2'&&p.silence1512?.qEnd>m.t;
 P.intent=function(id,c,...args){const p=this.players.find(u=>u.id===id);
  if(c?.type==='attack'&&c.autoAttack199===true&&healing(this,p)){
   const target=c.target199??c.target;if(typeof target!=='string')return false;const u=this.players.find(u=>u.id===target&&u.alive&&u.team===p.team);
   const range=this.silenceRange1512(p)||p.range;if(!u||!p.alive||!this.visible(p.team,u)||Math.hypot(p.x-u.x,p.z-u.z)>range+1e-8)return false;
   p.autoAttackChase200=null;p.pendingAutoAttack199=null;return O.intent.call(this,id,{...c,autoAttack199:false,target:u.id,p:{x:u.x,z:u.z}},...args);
  }
  if(c?.type==='attack'&&c.autoAttack199===true&&this.logosAttackBlocked195?.(p))return false;
  const moving=c?.type==='moveTo'||c?.type==='move'&&Math.hypot(c.x||0,c.z||0)>.05;
  if(p&&(moving||['skill','summon','recall','heal'].includes(c?.type))&&p.attack188?.phase!=='windup')p.pendingAutoAttack199=null;
  if(p&&c?.type==='attack'&&c.autoAttack199===true){const previous=p.explicitAttack194;p.explicitAttack194=null;const accepted=O.intent.call(this,id,c,...args);if(!accepted)p.explicitAttack194=previous;return accepted;}
  return O.intent.call(this,id,c,...args);
 };
 P.tick=function(...args){const previous=new Map(this.players.filter(p=>p.autoAttackChase200).map(p=>[p,p.autoAttackChase200.target])),out=O.tick.apply(this,args);
  for(const p of this.players){const pending=p.pendingAutoAttack199;if(pending){p.pendingAutoAttack199=null;const u=this.units.find(u=>u.id===pending.target);if(p.autoAttackChase200?.target===u?.id&&p.alive&&u?.alive&&u.team!==p.team&&this.visible(p.team,u)&&p.cd<=1e-8&&p.attack188?.phase!=='windup'&&!this.logosAttackBlocked195?.(p))this.attack(p,u);}
   if(previous.has(p)&&!p.autoAttackChase200&&p.target===previous.get(p)){p.target=null;p.attackUntil=0;}
  }return out;
 };
 P.snapshot=function(...args){const out=O.snapshot.apply(this,args),units=new Map(this.units.map(u=>[u.id,u]));for(const row of[...out.units,...(out.roster||[])]){const u=units.get(row.id);if(u?.kind==='hero')row.basicAttackCd199=Math.max(0,u.cd||0);}return out;};
 module.exports.UpstreamPR8=Object.freeze({head:'65b0fb0f042ceec50f251e93376fe514b87c98ec',version:195,defaultWindupUnchanged:true,committedMovement:true,compactBodies:true,releasedEWLifeGuard:true,medicalDelegation:true});
})(Match);
/* UPSTREAM_PR8_COMPAT195_END */

/* BOUNTY1953_CORE_BEGIN */
(function installBounty1953(Match, RULES) {
  const P=Match.prototype,O={emit:P.emit,credit:P.credit,snapshot:P.snapshot},ledgers=new WeakMap(),settled=new WeakMap(),EPS=1e-8;
  const enabled=m=>!(m.c?.devSandbox===true||(m.c?.training176===true&&m.c?.devSandbox!==false));
  const excluded=p=>!p||p.noBounty149f||p.trainingDummy176||p.training||p.dummy;
  const player=(m,p)=>!excluded(p)&&p.kind==='hero'&&['A','E'].includes(p.team)&&m.players.includes(p);
  const valid=(m,p)=>enabled(m)&&player(m,p);
  const normal=p=>Math.min(RULES.baseCap,RULES.base+Math.max(0,Math.floor(Number(p?.level)||1)-RULES.levelStart)*RULES.levelGrowth);
  function table(m){let t=ledgers.get(m);if(!t){t=new Map();ledgers.set(m,t);}return t;}
  function peek(m,p){return ledgers.get(m)?.get(p.id)||{potential:0,debt:0,income:0};}
  function state(m,p){const t=table(m);let s=t.get(p.id);if(!s){s={potential:0,debt:0,income:0};t.set(p.id,s);}return s;}
  function suppression(m,p){if(m.t<RULES.suppressionAt)return false;const allies=m.players.filter(u=>player(m,u)&&u.team===p.team),enemies=m.players.filter(u=>player(m,u)&&u.team!==p.team);if(!allies.length||!enemies.length)return false;const a=allies.reduce((n,u)=>n+peek(m,u).income,0)/allies.length,b=enemies.reduce((n,u)=>n+peek(m,u).income,0)/enemies.length;return a-b+EPS<Math.max(RULES.leadPerPlayer,b*RULES.leadRatio);}
  function view(m,p){if(!valid(m,p))return{base:0,bonus:0,display:0,total:0};const s=peek(m,p),base=Math.max(RULES.minimum,Math.floor(normal(p)-s.debt+EPS)),bonus=suppression(m,p)?0:Math.min(RULES.bonusCap,Math.max(0,Math.floor(s.potential-RULES.freePotential+EPS))),display=bonus>=RULES.displayMinimum?Math.floor(bonus/RULES.displayStep)*RULES.displayStep:0;return{base,bonus,display,total:base+bonus};}
  P.bountyView1953=function(p){return view(this,p);};
  P.bountyDebug1953=function(p){return{...peek(this,p),suppressed:valid(this,p)?suppression(this,p):false};};
  P.bountyIncome1953=function(p,n,kind){
    if(!valid(this,p)||!Number.isFinite(n)||n<=0||!['combat','farm','bonus'].includes(kind))return;
    const s=state(this,p),amount=Math.max(0,n);let remainder=amount;
    if(s.debt>0){const recovered=Math.min(s.debt,amount*RULES.debtRecovery);s.debt-=recovered;remainder=Math.max(0,amount-recovered/RULES.debtRecovery);}
    if(kind==='bonus')return;
    s.income+=amount;s.potential+=remainder/(kind==='combat'?RULES.combatDivisor:RULES.farmDivisor);
  };
  P.bountyCredit1953=function(p,n,at,kind){
    if(excluded(p)||excluded(at))return 0;
    const before=Number(p?.gold)||0,out=O.credit.call(this,p,n,at,false),earned=Math.max(0,(Number(p?.gold)||0)-before);this.bountyIncome1953(p,earned,kind);return out;
  };
  // This is called only at the old ordinary death-settlement site, never generic income.
  P.bountyBaseDeathCredit1953=function(h,killer,u){
    if(excluded(h)||excluded(u)||u.kind==='minion'||u.epic163==='baron')return;
    if(u.kind==='hero'){if(!enabled(this))this.credit(h,h===killer?Math.max(90,230-35*((u.deathStreak||1)-1)):8,u);return;}
    const n=h===killer?(u.gold||(u.kind==='tower'?200:24)):8;
    if(h===killer&&['camp','crab'].includes(u.kind)&&!u.noBounty149f)this.bountyCredit1953(h,n,u,'farm');else this.credit(h,n,u);
  };
  function settle(m,e){
    const victim=m.players.find(p=>p.id===e.to),killer=m.players.find(p=>p.id===e.from),credit=victim?.deathCredit170;
    if(!victim||!credit||credit.at!==m.t||victim.alive||!valid(m,victim))return null;
    if(settled.has(credit))return settled.get(credit);
    const empty={base:0,bonus:0,total:0,assistPool:0};settled.set(credit,empty);
    // A genuine environmental execution keeps the victim's bounty and negative value unchanged.
    if(e.execution170||e.killerKind!=='hero'||credit.killer!==killer?.id||!valid(m,killer)||killer.team===victim.team)return empty;
    const price=view(m,victim),assists=m.players.filter(p=>valid(m,p)&&p!==killer&&p.team===killer.team&&p.team!==victim.team&&Number.isFinite(credit.damageBy?.[p.id])&&m.t-credit.damageBy[p.id]>=-EPS&&m.t-credit.damageBy[p.id]<RULES.assistWindow).sort((a,b)=>String(a.id).localeCompare(String(b.id))),pool=assists.length?Math.floor(price.base*RULES.assistRatio):0;
    const result={base:price.base,bonus:price.bonus,total:price.total,assistPool:pool};settled.set(credit,result);
    const vs=state(m,victim);if(price.bonus>0)vs.potential=Math.max(0,vs.potential-price.bonus-RULES.freePotential);vs.debt=Math.min(normal(victim)-RULES.minimum,vs.debt+RULES.deathDebt*(price.base+pool));
    m.bountyCredit1953(killer,price.base,victim,'combat');if(price.bonus>0)m.bountyCredit1953(killer,price.bonus,victim,'bonus');
    const share=assists.length?Math.floor(pool/assists.length):0,extra=pool-share*assists.length;assists.forEach((p,i)=>m.bountyCredit1953(p,share+(i<extra?1:0),victim,'combat'));
    return result;
  }
  P.emit=function(e){if(e?.type==='heroKill36'){const result=settle(this,e);if(result)e.bounty1953={...result};}return O.emit.call(this,e);};
  P.snapshot=function(...args){const out=O.snapshot.apply(this,args),players=new Map(this.players.map(p=>[p.id,p]));for(const row of[...(out.roster||[]),...(out.units||[])]){const p=players.get(row.id);if(p)row.bounty1953=view(this,p);}return out;};
  module.exports.Bounty1953=Object.freeze({version:1953,rules:{...RULES},adaptedLoLStyle:true,ordinaryIncomeOnly:true,publicScalarSnapshot:true});
})(Match,{"base":300,"levelStart":6,"levelGrowth":10,"baseCap":420,"minimum":60,"assistRatio":0.5,"assistWindow":10,"combatDivisor":3.5,"farmDivisor":17.5,"freePotential":100,"bonusCap":700,"deathDebt":0.4,"debtRecovery":0.2,"suppressionAt":360,"leadPerPlayer":100,"leadRatio":0.05,"displayMinimum":150,"displayStep":50});
/* BOUNTY1953_CORE_END */

/* VIVIANA196_CORE_BEGIN */
(function installViviana196(Match,spec,systems){
 const P=Match.prototype;
 if(P.vivianaInstalled196)return;
 Object.defineProperty(P,'vivianaInstalled196',{value:true});
 const O={};for(const k of ['stats','skill','attack','intent','move','navigate','damage','equipmentResist160','control23','tick','snapshot','ai','clearLogosProjectiles195'])O[k]=P[k];
 const EPS=1e-7,is=p=>p?.kind==='hero'&&p.hero==='viviana',D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pos=p=>({x:p.x,z:p.z});
 const building=u=>['tower','base','building','construct','support1512'].includes(u?.kind);
 const rank=(p,i)=>Math.max(0,Math.min(i===2?3:5,Math.trunc(Number(p.skillLv?.[i])||0)));
 const cooldown=(p,n)=>n*100/(100+Math.max(-90,Number(p.haste)||0));
 const blocked=(m,p)=>!p?.alive||p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t;
 const attackBlocked=(m,p)=>!p?.alive||p.stun>0||p.disarm23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t;
 const S=p=>p.viviana196State||(p.viviana196State={life:1,wasAlive:p.alive!==false,sequence:0,attackSequence:0,qStacks:0,qUntil:0,q:null,eUntil:0,rStacks:0,rUntil:0,shield:null,shieldReady:0,enlightenedUntil:0,rCharge:null});
 const live=(p,life)=>p?.alive&&S(p).life===life;
 function event(m,p,phase,data={}){m.emit({type:'viviana196',phase,from:p.id,owner:p.id,hero:'viviana',team:p.team,life:S(p).life,serial:S(p).sequence,x:p.x,z:p.z,...data});}
 function legal(m,p,u,range=Infinity,heroOnly=false,vision=true){return !!(u?.alive&&u.team!==p.team&&(!heroOnly||u.kind==='hero')&&!building(u)&&!u.chess23&&!m.schwarzUntargetable149m?.(u)&&!(u.shop160?.stasis>m.t)&&!(u.timeEnd159F?.until>m.t)&&(!vision||m.visible(p.team,u))&&D(p,u)<=range+EPS);}
 function slowRate(m,u){if(!u?.vivianaRSlows196)return 0;return Math.max(0,...Object.values(u.vivianaRSlows196).filter(v=>v.end>m.t+EPS).map(v=>v.pct));}
 function chargeSlow(m,p,u){const key='vivianaSlowProbe196',had=Object.prototype.hasOwnProperty.call(u,key),prior=u[key],ds=m.damageSource160,hs=m.heroSource170,cs=m.controlSource163;let duration=0;
  // A separate control key reuses the real immunity/tenacity middleware without
  // extending or overwriting the shared slow/slowPct23 clock from other heroes.
  u[key]=0;m.damageSource160=p;m.heroSource170=p;m.controlSource163=p;
  try{m.control23(u,key,.15);duration=Math.max(0,Number(u[key])||0);}finally{if(had)u[key]=prior;else delete u[key];m.damageSource160=ds;m.heroSource170=hs;m.controlSource163=cs;}
  if(duration>EPS){u.vivianaRSlows196||(u.vivianaRSlows196={});u.vivianaRSlows196[p.id]={pct:spec.r.targetSlow,end:m.t+duration};m.recordHeroDebuff170?.(p,u,duration,spec.r.targetSlow);}
 }
 function direction(p,point){const d=point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?D(p,point):0;return d>EPS?{x:(point.x-p.x)/d,z:(point.z-p.z)/d}:{x:0,z:p.face>=0?1:-1};}
 function cone(origin,dir,u,radius,angle){const d=D(origin,u);if(d>radius+EPS)return false;if(d<EPS)return true;return ((u.x-origin.x)*dir.x+(u.z-origin.z)*dir.z)/d>=Math.cos(angle*Math.PI/360)-EPS;}
 function landed(m,p,u,hp,shield,seq){return u.hp<hp-EPS||(u.shield||0)<shield-EPS||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&(e.n>0||e.absorbed171>0));}
 function hardStopAttack(m,p){if(p.attack188?.phase==='windup'){p.attack188.phase='cancelled';p.cd=0;}p.attack188=null;p.attackMoveUntil153=0;p.target=null;p.attackUntil=0;p.autoAttackChase200=null;p.pendingAutoAttack199=null;p.explicitAttack194=null;const ds=m.state23?.(p);if(ds)ds.attackSeq=(ds.attackSeq||0)+1;}
 function endShield(m,p,reason){const s=S(p);if(!s.shield)return;s.shield=null;event(m,p,'shieldEnd',{reason});}
 function shield(m,p,g){const s=S(p);if(g.shieldCommitted||s.shieldReady>m.t+EPS)return;g.shieldCommitted=true;
  let index=0;for(let i=1;i<spec.passive.cooldownLevels.length;i++)if(p.level>=spec.passive.cooldownLevels[i])index=i;
  const fx=m.items160?.(p)?.fx||{},amount=p.maxHp*spec.passive.shieldRatio*(1+(m.itemHealPower160?.(p)||0))*(1+(fx.spirit||0));
  const n=m.shieldAmountFang1511?m.shieldAmountFang1511(p,amount):amount;
  s.shield={value:n,max:n,end:m.t+spec.passive.duration};s.shieldReady=m.t+spec.passive.cooldowns[index];
  event(m,p,'shieldStart',{value:n,duration:spec.passive.duration,cooldown:spec.passive.cooldowns[index],castId:g.id});
 }
 function addRStack(m,p,add=true){if(!rank(p,2))return;const s=S(p);if(s.rUntil<=m.t+EPS)s.rStacks=0;if(add)s.rStacks=Math.min(spec.r.stackMaximum,s.rStacks+1);s.rUntil=m.t+spec.r.stackDuration[rank(p,2)-1];m.stats(p);event(m,p,'stacks',{kind:'r',stacks:s.rStacks,duration:spec.r.stackDuration[rank(p,2)-1]});}
 function commitBasic(m,p,u,g){const s=S(p);if(!g.stackCommitted){g.stackCommitted=true;if(rank(p,0)){s.qStacks=s.qUntil>m.t+EPS?s.qStacks:0;s.qStacks=Math.min(spec.q.maximumStacks,s.qStacks+1);s.qUntil=m.t+spec.q.stackDuration;event(m,p,'stacks',{kind:'q',stacks:s.qStacks,duration:spec.q.stackDuration,castId:g.id});}addRStack(m,p);}
  if(u.kind==='hero')shield(m,p,g);
 }
 function endCharge(m,p,reason,refund=true){const s=S(p),c=s.rCharge;if(!c)return false;s.rCharge=null;const target=m.players.find(u=>u.id===c.target);if(target?.vivianaRSlows196){delete target.vivianaRSlows196[p.id];if(!Object.keys(target.vivianaRSlows196).length)delete target.vivianaRSlows196;}
  if(refund&&p.alive)p.mp=Math.min(p.maxMp,p.mp+spec.r.mana*spec.r.cancelRefund);
  p.skillCd[2]=reason==='released'?cooldown(p,spec.r.cd[c.rank-1]):spec.r.cancelCooldown;
  event(m,p,'rEnd',{serial:c.serial,reason,refunded:refund&&p.alive?spec.r.mana*spec.r.cancelRefund:0});return true;
 }
 function death(m,p){const s=S(p);if(!s.wasAlive)return;s.wasAlive=false;endCharge(m,p,'death',false);if(s.q)event(m,p,'qEnd',{serial:s.q.serial,reason:'death'});s.q=null;s.qStacks=0;s.qUntil=0;s.eUntil=0;s.rStacks=0;s.rUntil=0;s.enlightenedUntil=0;delete p.vivianaRSlows196;endShield(m,p,'death');s.life++;hardStopAttack(m,p);
  m.vivianaAttacks196=(m.vivianaAttacks196||[]).filter(a=>a.owner!==p.id);m.vivianaShots196=(m.vivianaShots196||[]).filter(a=>a.owner!==p.id);
 }
 function gate(m,p,i){if(!Number.isInteger(i)||i<0||i>2)return'index';if(m.result)return'finished';if(blocked(m,p))return'blocked';if(!rank(p,i))return'unlearned';const s=S(p);if(s.q)return'casting';if(i===2&&s.rCharge)return null;if(p.skillCd[i]>EPS)return'cooldown';const refundable=s.rCharge&&i!==2?spec.r.mana*spec.r.cancelRefund:0;if(p.mp+refundable+EPS<spec[['q','e','r'][i]].mana)return'mana';return null;}
 function allowedPoint(m,p,q){return !!(q&&Number.isFinite(q.x)&&Number.isFinite(q.z)&&m.nav.inside149h(q.x,q.z)&&m.nav.walkClear24(q.x,q.z)&&!(m.boardConstraints167?.(p)||[]).some(b=>q.x<b.x-b.half+.25-EPS||q.x>b.x+b.half-.25+EPS||q.z<b.z-b.half+.25-EPS||q.z>b.z+b.half-.25+EPS));}
 function backward(m,p,dir,length){const origin=pos(p);let end=origin;for(let d=.15;d<=length+.15;d+=.15){const step=Math.min(d,length),q={x:origin.x-dir.x*step,z:origin.z-dir.z*step};if(!allowedPoint(m,p,q)||!m.nav.walkLine24(end,q))break;end=q;}p.x=end.x;p.z=end.z;return origin;}
 function blinkPoint(m,p,target){const d=D(p,target),dir=d>EPS?{x:(p.x-target.x)/d,z:(p.z-target.z)/d}:{x:0,z:-1},a=Math.atan2(dir.z,dir.x),candidates=[];
  for(const radius of [spec.r.blinkOffset,2.5,3,3.5,4,1.5])for(const delta of [0,.2,-.2,.4,-.4,.7,-.7,1,-1,1.4,-1.4,Math.PI]){const q={x:target.x+Math.cos(a+delta)*radius,z:target.z+Math.sin(a+delta)*radius};if(allowedPoint(m,p,q))candidates.push(q);}
  const desired={x:target.x+dir.x*spec.r.blinkOffset,z:target.z+dir.z*spec.r.blinkOffset};candidates.sort((a,b)=>D(a,desired)-D(b,desired));return candidates[0]||null;
 }
 function hit(m,p,u,n,magic,slot,ctx){if(!u?.alive)return false;const previous=m.vivianaHit196;m.vivianaHit196=ctx;const hp=u.hp,sh=u.shield||0,seq=m.eventSeq||0;try{m.damage(p,u,n,magic,false,slot);}finally{m.vivianaHit196=previous;}return landed(m,p,u,hp,sh,seq);}
 function qStrike(m,p,q,index,final){if(!live(p,q.life)||S(p).q!==q||blocked(m,p))return;const targets=m.units.filter(u=>legal(m,p,u,Infinity,false,false)&&cone(q.origin,q.dir,u,spec.q.radius,spec.q.angle)&&m.clearLine23(q.origin,u)),hits=[];
  for(const u of targets){if(!live(p,q.life))break;const n=final?spec.q.finalDamage[q.rank-1]+q.ap*spec.q.finalAP:spec.q.damage[q.rank-1]+q.ap*spec.q.ap;
   if(hit(m,p,u,n,true,0,{owner:p.id,kind:'q',group:q,final})){hits.push(u.id);if(final&&q.stacks===spec.q.maximumStacks&&u.alive&&!u.boss23){m.control23(u,'stun',spec.q.fullStackStun);m.recordHeroDebuff170?.(p,u,spec.q.fullStackStun);}}
  }
  event(m,p,'qHit',{serial:q.serial,index,final,dirX:q.dir.x,dirZ:q.dir.z,ox:q.origin.x,oz:q.origin.z,radius:spec.q.radius,hitTargets:hits});
 }
 function eStrike(m,p,a,index){if(!live(p,a.life)||attackBlocked(m,p))return;const origin=pos(p),targets=m.units.filter(u=>legal(m,p,u,Infinity,false,false)&&cone(origin,a.dir,u,spec.e.radius,spec.e.angle)&&m.clearLine23(origin,u)),hits=[];
  const old=p.oldBasic154,basic=p.basic23,items=m.basicItem160,crit=m.critContext1517;p.oldBasic154=a.basic;p.basic23=true;m.basicItem160=a.items;m.critContext1517=a.crit;
  try{for(const u of targets){if(!live(p,a.life))break;let ok=hit(m,p,u,a.amount*spec.e.physicalPerStrike,false,null,{owner:p.id,kind:'basic',group:a.group});if(u.alive){const itemContext=m.basicItem160,wasBasic=p.basic23;m.basicItem160=null;p.basic23=false;try{ok=hit(m,p,u,a.magic/spec.e.strikes,true,1,{owner:p.id,kind:'basic',group:a.group})||ok;}finally{m.basicItem160=itemContext;p.basic23=wasBasic;}}if(ok)hits.push(u.id);}}finally{p.oldBasic154=old;p.basic23=basic;m.basicItem160=items;m.critContext1517=crit;}
  event(m,p,'eAttack',{serial:a.serial,castId:a.group.id,index,dirX:a.dir.x,dirZ:a.dir.z,radius:spec.e.radius,hitTargets:hits});
 }
 function release(m,p){const s=S(p),c=s.rCharge;if(!c||blocked(m,p))return false;const target=m.players.find(u=>u.id===c.target);if(!legal(m,p,target,Infinity,true)){endCharge(m,p,'target-lost');return false;}
  const charge=Math.max(spec.r.minimumCharge,Math.min(spec.r.maximumCharge,m.t-c.start));if(m.t-c.start<spec.r.minimumCharge-EPS){c.releaseQueued=true;return true;}
  const origin=pos(p),at=pos(target),length=D(origin,at),dir=direction(origin,at),aoeRadius=spec.r.minimumRadius+(spec.r.maximumRadius-spec.r.minimumRadius)*(charge-spec.r.minimumCharge)/(spec.r.maximumCharge-spec.r.minimumCharge),id=p.id+':'+s.life+':r'+c.serial;
  const shot={id,owner:p.id,ownerID:p.id,hero:'viviana',team:p.team,life:s.life,serial:c.serial,kind:'viviana196',x:origin.x,z:origin.z,ox:origin.x,oz:origin.z,tx:at.x,tz:at.z,dx:dir.x,dz:dir.z,speed:spec.r.projectileSpeed,aoeRadius,radius:aoeRadius,charge,target:c.target,rank:c.rank,amount:spec.r.damage[c.rank-1]+(p.ap||0)*spec.r.ap,distance:0,max:length,at:m.t,lastAt:m.t,alive:true,endAt:m.t+Math.max(.1,length/spec.r.projectileSpeed)*5+1};
  (m.vivianaShots196||(m.vivianaShots196=[])).push(shot);endCharge(m,p,'released',false);event(m,p,'rRelease',{serial:c.serial,projectileId:id,charge,aoeRadius,ox:origin.x,oz:origin.z,tx:at.x,tz:at.z,target:c.target,dirX:dir.x,dirZ:dir.z,speed:spec.r.projectileSpeed});return true;
 }
 function impact(m,p,shot,point,reason){shot.alive=false;if(!live(p,shot.life))return;const hits=[],heroes=[];
  for(const u of m.units.filter(u=>legal(m,p,u,Infinity,false,false)&&D(point,u)<=shot.aoeRadius+EPS&&m.clearLine23(point,u))){if(!live(p,shot.life))break;if(hit(m,p,u,shot.amount,true,2,{owner:p.id,kind:'r',group:shot})){hits.push(u.id);if(u.kind==='hero')heroes.push(u);}}
  event(m,p,'rImpact',{serial:shot.serial,projectileId:shot.id,charge:shot.charge,aoeRadius:shot.aoeRadius,ox:shot.ox,oz:shot.oz,tx:point.x,tz:point.z,x:point.x,z:point.z,hitTargets:hits,reason});
  if(!live(p,shot.life)||!heroes.length)return;heroes.sort((a,b)=>D(p,a)-D(p,b)||String(a.id).localeCompare(String(b.id)));const target=heroes[0],at=blinkPoint(m,p,target),s=S(p),origin=pos(p);if(at){hardStopAttack(m,p);p.x=at.x;p.z=at.z;p.path=p.dest=p.goal=null;}
  s.enlightenedUntil=m.t+spec.r.enlightenedDuration[shot.rank-1];s.shieldReady=m.t;m.stats(p);event(m,p,'rBlink',{serial:shot.serial,target:target.id,ox:origin.x,oz:origin.z,x:p.x,z:p.z,blinkSucceeded:!!at,duration:spec.r.enlightenedDuration[shot.rank-1]});
 }
 function alongCircle(a,b,u,r){const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;if(l2<EPS)return D(a,u)<=r?0:null;const projection=((u.x-a.x)*dx+(u.z-a.z)*dz)/l2,t=Math.max(0,Math.min(1,projection)),cx=a.x+dx*t,cz=a.z+dz*t;if(Math.hypot(u.x-cx,u.z-cz)>r)return null;const perpendicular=(u.x-a.x)**2+(u.z-a.z)**2-projection*projection*l2,entry=projection-Math.sqrt(Math.max(0,r*r-perpendicular)/l2);return Math.max(0,Math.min(1,entry));}
 function projectiles(m){if(!m.vivianaShots196?.length)return;for(const shot of m.vivianaShots196){const p=m.players.find(p=>p.id===shot.owner);if(!shot.alive)continue;if(!p||!live(p,shot.life)||shot.endAt<=m.t){shot.alive=false;continue;}const field=m.projectileFields195?.(shot);if(field?.canExist===false){shot.alive=false;continue;}const elapsed=Math.max(0,m.t-shot.lastAt);shot.lastAt=m.t;const step=Math.min(shot.max-shot.distance,m.projectileStep195?m.projectileStep195(shot,elapsed):shot.speed*elapsed),start=pos(shot),end={x:shot.x+shot.dx*step,z:shot.z+shot.dz*step};
   const blockers=m.players.filter(u=>legal(m,p,u,Infinity,true,false)).map(u=>({u,t:alongCircle(start,end,u,spec.r.projectileRadius+Math.max(.6,u.radius||.75))})).filter(v=>v.t!==null).sort((a,b)=>a.t-b.t||String(a.u.id).localeCompare(String(b.u.id)));
   let stopped=false;const n=Math.max(1,Math.ceil(step/.2));for(let i=1;i<=n;i++){const t=i/n,q={x:start.x+(end.x-start.x)*t,z:start.z+(end.z-start.z)*t};if(blockers[0]&&blockers[0].t<=t+EPS){const h=blockers[0].t,point={x:start.x+(end.x-start.x)*h,z:start.z+(end.z-start.z)*h};if(m.clearLine23(start,point)){impact(m,p,shot,point,'hero-blocked');stopped=true;break;}}
    if(!m.nav.inside149h(q.x,q.z)||!m.clearLine23(start,q)){const t0=(i-1)/n,last={x:start.x+(end.x-start.x)*t0,z:start.z+(end.z-start.z)*t0};shot.x=last.x;shot.z=last.z;shot.alive=false;event(m,p,'rImpact',{serial:shot.serial,projectileId:shot.id,charge:shot.charge,aoeRadius:shot.aoeRadius,ox:shot.ox,oz:shot.oz,x:last.x,z:last.z,tx:last.x,tz:last.z,hitTargets:[],reason:'wall'});stopped=true;break;}}
   if(stopped)continue;shot.x=end.x;shot.z=end.z;shot.distance+=step;if(shot.distance>=shot.max-EPS)impact(m,p,shot,end,'destination');
  }m.vivianaShots196=(m.vivianaShots196||[]).filter(s=>s.alive);
 }
 function update(m,p){const s=S(p);if(!p.alive){death(m,p);return;}if(!s.wasAlive)s.wasAlive=true;
  if(s.qUntil<=m.t+EPS&&s.qStacks){s.qStacks=0;event(m,p,'stacks',{kind:'q',stacks:0});}
  if(s.rUntil<=m.t+EPS&&s.rStacks){s.rStacks=0;m.stats(p);event(m,p,'stacks',{kind:'r',stacks:0});}
  if(s.eUntil&&s.eUntil<=m.t+EPS){s.eUntil=0;m.stats(p);}
  if(s.enlightenedUntil&&s.enlightenedUntil<=m.t+EPS){s.enlightenedUntil=0;m.stats(p);event(m,p,'rEnd',{reason:'enlightenment-expired'});}
  if(s.shield&&(s.shield.end<=m.t+EPS||s.shield.value<=EPS))endShield(m,p,s.shield.value<=EPS?'broken':'expired');
  if(s.q){const q=s.q;if(blocked(m,p)){s.q=null;event(m,p,'qEnd',{serial:q.serial,reason:'interrupted'});}else{while(s.q===q&&q.next<=m.t+EPS){const final=q.index===q.small;qStrike(m,p,q,q.index,final);q.index++;if(final){s.q=null;event(m,p,'qEnd',{serial:q.serial,reason:'completed'});break;}q.next=q.start+(q.index+1)*spec.q.slashInterval+(q.index===q.small?spec.q.finalDelay-spec.q.slashInterval:0);}}}
  if(s.rCharge){const c=s.rCharge,target=m.players.find(u=>u.id===c.target);if(blocked(m,p))endCharge(m,p,'interrupted');else if(!legal(m,p,target,Infinity,true))endCharge(m,p,'target-lost');else{chargeSlow(m,p,target);if(m.t-c.start>=spec.r.maximumCharge-EPS||(!c.hold||c.releaseQueued)&&m.t-c.start>=spec.r.minimumCharge-EPS)release(m,p);}}
 }
 function serialize(m,p){const s=S(p),c=s.rCharge;return{version:196,life:s.life,qStacks:s.qUntil>m.t+EPS?s.qStacks:0,qRemaining:Math.max(0,s.qUntil-m.t),eRemaining:Math.max(0,s.eUntil-m.t),rStacks:s.rUntil>m.t+EPS?s.rStacks:0,rStackRemaining:Math.max(0,s.rUntil-m.t),shield:s.shield?.end>m.t+EPS?s.shield.value:0,shieldRemaining:s.shield?Math.max(0,s.shield.end-m.t):0,shieldCooldown:Math.max(0,s.shieldReady-m.t),enlightenedRemaining:Math.max(0,s.enlightenedUntil-m.t),qCast:s.q?{serial:s.q.serial,remaining:Math.max(0,s.q.end-m.t)}:null,rCharge:c?{serial:c.serial,target:c.target,elapsed:Math.max(0,m.t-c.start),min:spec.r.minimumCharge,max:spec.r.maximumCharge,releaseQueued:c.releaseQueued}:null,gates:[0,1,2].map(i=>({canCast:gate(m,p,i)===null,canRelease:i===2&&!!c&&!blocked(m,p),reason:gate(m,p,i)}))};}
 P.vivianaState196=function(p){return S(p);};P.vivianaSnapshot196=function(p){return serialize(this,p);};P.vivianaSlowRate196=function(u){return slowRate(this,u);};
 P.stats=function(p){const out=O.stats.call(this,p);if(is(p)){const s=S(p),n=s.rUntil>this.t+EPS?s.rStacks:0,mult=s.enlightenedUntil>this.t+EPS?spec.r.enlightenedPassiveMultiplier:1;p.armor*=1+n*spec.r.resistPerStack*mult;p.mr*=1+n*spec.r.resistPerStack*mult;if(s.enlightenedUntil>this.t+EPS){p.as=Math.min(2.5,p.as*(1+spec.r.enlightenedAS));p.atkCd=1/Math.max(.25,p.as);}if(s.eUntil>this.t+EPS)p.range=Math.max(p.range,spec.e.radius);}return out;};
 P.equipmentResist160=function(p,u,magic,...args){if(!magic||building(u))return O.equipmentResist160.call(this,p,u,magic,...args);const mr=u.mr,shreds=Object.values(u.vivianaMr196||{}).filter(v=>v.end>this.t+EPS),shred=shreds.length?Math.max(...shreds.map(v=>v.pct)):0;let result;u.mr=mr*(1-shred);try{result=O.equipmentResist160.call(this,p,u,magic,...args);}finally{u.mr=mr;}if(is(p)){const s=S(p),n=s.rUntil>this.t+EPS?s.rStacks:0,mult=s.enlightenedUntil>this.t+EPS?spec.r.enlightenedPassiveMultiplier:1;result*=1-n*spec.r.penetrationPerStack*mult;}return Math.max(0,result);};
 P.vivianaAbsorb196=function(source,u,n){if(!is(u)||!u.alive||!S(u).shield||S(u).shield.end<=this.t+EPS)return 0;const shield=S(u).shield,amount=Math.min(Math.max(0,n),shield.value);shield.value-=amount;if(amount>0)this.recordHeroImpact170?.(source,u,'damage');if(shield.value<=EPS)endShield(this,u,'broken');return amount;};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...args){const alive=u?.alive,hp=u?.hp,shieldValue=u?.shield||0,seq=this.eventSeq||0,depth=this.vivianaDamageDepth196||0,ctx=this.vivianaHit196;let group=null;
  if(!depth&&is(p)&&!p.legacyExtra154&&!this.itemProcDepth160&&!building(u)){if(ctx?.owner===p.id)group=ctx;else if(slot===null&&!magic&&!trueDmg&&p.oldBasic154){const basic=p.oldBasic154;basic.viviana196Group||(basic.viviana196Group={id:p.id+':'+S(p).life+':a'+(++S(p).attackSequence),stackCommitted:false,shieldCommitted:false});group={owner:p.id,kind:'basic',group:basic.viviana196Group};}}
  this.vivianaDamageDepth196=depth+1;let out;try{out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...args);}finally{this.vivianaDamageDepth196=depth;}
  if(alive&&is(u)&&!u.alive)death(this,u);if(!group||!p.alive||!alive||!landed(this,p,u,hp,shieldValue,seq))return out;
  if(group.kind==='basic')commitBasic(this,p,u,group.group);else if(group.kind==='q'){const g=group.group,fresh=!g.rTargets.has(u.id);if(fresh)g.rTargets.add(u.id);addRStack(this,p,fresh);}
  if(S(p).enlightenedUntil>this.t+EPS&&u.alive){u.vivianaMr196||(u.vivianaMr196={});u.vivianaMr196[p.id]={pct:spec.r.shred,end:this.t+spec.r.shredDuration};this.recordHeroDebuff170?.(p,u,spec.r.shredDuration,spec.r.shred);}
  return out;
 };
 P.vivianaEActive196=function(p,u){return is(p)&&S(p).eUntil>this.t+EPS&&!building(u);};
 P.vivianaEAttack196=function(p,u){if(!is(p)||attackBlocked(this,p)||S(p).q||S(p).rCharge||p.cd>EPS||!legal(this,p,u,p.range+1)||this.attackMovementBlocked153?.(p))return false;const s=S(p),r=rank(p,1);if(!r)return false;
  const group={id:p.id+':'+s.life+':a'+(++s.attackSequence),stackCommitted:false,shieldCommitted:false},a={owner:p.id,life:s.life,serial:++s.sequence,group,dir:direction(p,u),amount:this.artsAttack160?.(p)??p.ad,magic:spec.e.magicTotal[r-1]+(p.ap||0)*spec.e.magicAP,items:this.basicItem160,crit:this.critContext1517,basic:{primary:u,rewarded:false},next:this.t+spec.e.strikeInterval};
  a.basic.viviana196Group=group;p.cd=p.atkCd;p.anim='attack';p.animUntil=this.t+.4;this.emit({type:'attack',from:p.id,to:u.id,hero:'viviana',slot:1,x:u.x,z:u.z,hits:2,empowered:true,castId:group.id});eStrike(this,p,a,0);(this.vivianaAttacks196||(this.vivianaAttacks196=[])).push(a);return true;
 };
 P.vivianaSkill196=function(p,i,point){if(!is(p))return false;const s=S(p);if(i===2&&(point?.release||point?.cancel)){if(!s.rCharge)return false;if(point.cancel)return endCharge(this,p,'manual');if(blocked(this,p))return false;return release(this,p);}if(gate(this,p,i)!==null)return false;
  if(i===2&&s.rCharge)return release(this,p);let target=null;if(i===2){target=this.players.filter(u=>legal(this,p,u,spec.r.range,true)).sort((a,b)=>D(a,point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?point:p)-D(b,point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?point:p)||String(a.id).localeCompare(String(b.id)))[0];if(!target)return false;}
  if(s.rCharge)endCharge(this,p,'action');const v=spec[['q','e','r'][i]],r=rank(p,i);p.mp=Math.max(0,p.mp-v.mana);this.cancelRecall(p,'施法');hardStopAttack(this,p);const serial=++s.sequence;
  if(i===0){const stacks=s.qUntil>this.t+EPS?s.qStacks:0,small=1+stacks,start=this.t,end=start+small*spec.q.slashInterval+spec.q.finalDelay;s.q={serial,life:s.life,rank:r,stacks,small,index:0,start,end,next:start+spec.q.slashInterval,origin:pos(p),dir:direction(p,point),ap:p.ap||0,rTargets:new Set()};s.qStacks=0;s.qUntil=0;p.skillCd[0]=cooldown(p,v.cd[r-1]);p.anim='skill';p.animUntil=end;event(this,p,'qCast',{serial,stacks,slashes:small+1,duration:end-start,radius:v.radius,dirX:s.q.dir.x,dirZ:s.q.dir.z,ox:p.x,oz:p.z});}
  if(i===1){const origin=pos(p),dir=direction(p,point);backward(this,p,dir,v.distance);s.eUntil=this.t+v.duration;p.skillCd[1]=cooldown(p,v.cd[r-1]);p.anim='skill';p.animUntil=this.t+.3;event(this,p,'eCast',{serial,ox:origin.x,oz:origin.z,x:p.x,z:p.z,dirX:dir.x,dirZ:dir.z,duration:v.duration,radius:v.radius});}
  if(i===2){s.rCharge={serial,life:s.life,rank:r,target:target.id,start:this.t,hold:point?.hold===true,releaseQueued:false};p.skillCd[2]=0;p.anim='skill';p.animUntil=this.t+spec.r.minimumCharge;event(this,p,'rCharge',{serial,target:target.id,tx:target.x,tz:target.z,min:v.minimumCharge,max:v.maximumCharge,duration:v.maximumCharge});}
  this.stats(p);this.emit({type:'skill',from:p.id,hero:'viviana',team:p.team,slot:i,x:target?.x??point?.x??p.x,z:target?.z??point?.z??p.z,viviana196:true,serial});return true;
 };
 P.skill=function(p,i,point,...args){if(!is(p))return O.skill.call(this,p,i,point,...args);const s=S(p);if(i===2&&(point?.release||point?.cancel||s.rCharge)){if(this.vivianaAI196===p.id)return false;return this.vivianaSkill196(p,i,point);}if(this.vivianaAI196===p.id){const enemies=this.units.filter(u=>legal(this,p,u,30)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||D(p,a)-D(p,b)),u=enemies[0];if(!u)return false;if(i===0&&(D(p,u)>spec.q.radius||s.qStacks<2))return false;if(i===1&&(u.kind!=='hero'||D(p,u)>5||s.eUntil>this.t+EPS))return false;if(i===2&&(u.kind!=='hero'||D(p,u)<9||s.enlightenedUntil>this.t+EPS))return false;}return O.skill.call(this,p,i,point,...args);};
 P.attack=function(p,u,...args){if(is(p)&&(S(p).rCharge||S(p).q))return false;return O.attack.call(this,p,u,...args);};
 P.move=function(p,...args){if(is(p)&&S(p).q)return false;const raw=slowRate(this,p);if(raw<=EPS)return O.move.call(this,p,...args);const resistance=Math.max(0,Math.min(1,1-(this.items160?.(p)?.fx?.slowResist||0))),own=raw*resistance,generic=Math.max(p.slow>0?Math.max(0,Math.min(1,p.slowPct23==null?.4:p.slowPct23)):0,p.gladiiaSlow171?.rate||0)*resistance;if(own<=generic+EPS)return O.move.call(this,p,...args);const speed=p.speed,factor=(1-own)/Math.max(EPS,1-generic);p.speed=speed*factor;if(Number.isFinite(args[3]))args[3]*=factor;try{return O.move.call(this,p,...args);}finally{p.speed=speed;}};P.navigate=function(p,...args){if(is(p)&&S(p).q)return false;return O.navigate.call(this,p,...args);};
 P.intent=function(id,c,...args){const p=this.players.find(p=>p.id===id);if(is(p)){const charge=S(p).rCharge;if(c?.type==='skill'&&c.i===2&&(c.p?.release||c.p?.cancel)&&!charge)return false;if(charge&&c?.type==='attack'&&c.autoAttack199===true&&!c.hardLock200)return false;if(charge&&c?.type==='attack'&&!p.bot&&!this.result&&!attackBlocked(this,p)&&c.p&&Number.isFinite(c.p.x)&&Number.isFinite(c.p.z)){const id=c.target199??c.target,u=id?this.units.find(u=>u.id===id):this.units.filter(u=>legal(this,p,u,28)).sort((a,b)=>D(a,c.p)-D(b,c.p))[0];if(legal(this,p,u,Infinity))endCharge(this,p,'attack');}}return O.intent.call(this,id,c,...args);};
 P.control23=function(p,...args){const out=O.control23.call(this,p,...args);if(is(p)&&blocked(this,p)&&S(p).rCharge)endCharge(this,p,'interrupted');return out;};
 P.ai=function(p,dt,...args){if(!is(p))return O.ai.call(this,p,dt,...args);if(S(p).rCharge){const c=S(p).rCharge,u=this.players.find(u=>u.id===c.target);if(u&&D(p,u)>17&&!blocked(this,p))this.navigate(p,u,dt);return;}const before=this.vivianaAI196;this.vivianaAI196=p.id;try{return O.ai.call(this,p,dt,...args);}finally{this.vivianaAI196=before;}};
 P.clearLogosProjectiles195=function(p,field,reason){const out=O.clearLogosProjectiles195?.call(this,p,field,reason);if(field){this.vivianaShots196=(this.vivianaShots196||[]).filter(q=>{if(q.team!==p.team&&this.logosInField195?.(field,q)){q.alive=false;this.emit({type:'logos195projectileClear',projectileId:q.id,owner:q.owner,from:q.owner,team:q.team,x:q.x,z:q.z,fieldOwner:p.id});return false;}return true;});}return out;};
 P.tick=function(dt=.05,...args){if(this.result)return O.tick.call(this,dt,...args);for(const p of this.players)if(is(p))update(this,p);const before=this.t,out=O.tick.call(this,dt,...args);if(this.t>before&&!this.result){for(const p of this.players)if(is(p))update(this,p);for(const a of this.vivianaAttacks196||[]){if(a.next<=this.t+EPS){a.done=true;const p=this.players.find(p=>p.id===a.owner);if(p)eStrike(this,p,a,1);}}this.vivianaAttacks196=(this.vivianaAttacks196||[]).filter(a=>!a.done&&this.players.some(p=>p.id===a.owner&&live(p,a.life)));projectiles(this);for(const u of this.units)if(u.vivianaMr196)for(const[id,v]of Object.entries(u.vivianaMr196))if(v.end<=this.t+EPS)delete u.vivianaMr196[id];}return out;};
 P.snapshot=function(team,...args){const out=O.snapshot.call(this,team,...args),table=new Map(this.players.filter(is).map(p=>[p.id,p])),visibleIDs=new Set(out.units.map(u=>u.id));for(const row of [...out.units,...(out.roster||[])]){const p=table.get(row.id);if(p&&(!team||p.team===team||visibleIDs.has(p.id))){row.viviana196=serialize(this,p);row.shield=(p.shield||0)+row.viviana196.shield;}}if(team)out.events=out.events.map(e=>e.type==='viviana196'&&e.hitTargets?{...e,hitTargets:e.hitTargets.filter(id=>visibleIDs.has(id))}:e);out.vivianaProjectiles196=(this.vivianaShots196||[]).filter(q=>q.alive&&(!team||q.team===team||this.visible(team,{...q,kind:'projectile'}))).map(q=>({id:q.id,owner:q.owner,team:q.team,hero:'viviana',life:q.life,serial:q.serial,x:q.x,z:q.z,ox:q.ox,oz:q.oz,tx:q.tx,tz:q.tz,dx:q.dx,dz:q.dz,speed:q.speed,aoeRadius:q.aoeRadius,radius:q.aoeRadius,charge:q.charge,remaining:Math.max(0,q.max-q.distance),progress:q.max>EPS?q.distance/q.max:1}));return out;};
})(Match,{"version":196,"hero":"viviana","name":"薇薇安娜","role":"魔法近战／上路／打野","base":{"hp":1180,"hpPer":90,"ad":72,"adPer":4,"armor":32,"armorPer":3.6,"mr":30,"mrPer":1.5,"as":0.78,"asPer":0.022,"mp":400,"mpPer":42,"mpRegen":7,"speed":15.5,"range":8},"passive":{"name":"散华","shieldRatio":0.2,"duration":2,"cooldownLevels":[1,5,9,13,17],"cooldowns":[18,16,14,12,10]},"q":{"name":"光影迅捷剑","maximumStacks":3,"stackDuration":6,"radius":8,"angle":120,"damage":[10,15,20,25,30],"ap":0.07,"finalDamage":[60,85,110,135,160],"finalAP":0.35,"slashInterval":0.12,"finalDelay":0.18,"fullStackStun":0.5,"cd":[7.5,6.75,6,5.25,4.5],"mana":40},"e":{"name":"烛燃影息","distance":5,"duration":3,"radius":10,"angle":120,"strikes":2,"strikeInterval":0.12,"physicalPerStrike":0.5,"magicTotal":[20,24,28,32,36],"magicAP":0.5,"cd":[9,8.5,8,7.5,7],"mana":55},"r":{"name":"微光之触","passiveName":"燃烛施明","stackMaximum":3,"penetrationPerStack":0.02,"resistPerStack":0.03,"stackDuration":[1.5,2,2.5],"range":22,"minimumCharge":1,"maximumCharge":3,"targetSlow":0.2,"projectileSpeed":30,"projectileRadius":0.65,"minimumRadius":4,"maximumRadius":7,"damage":[200,300,400],"ap":0.8,"blinkOffset":2,"enlightenedDuration":[8,10,12],"enlightenedAS":0.4,"enlightenedPassiveMultiplier":2,"shred":0.15,"shredDuration":2,"cd":[80,70,60],"mana":100,"cancelRefund":0.5,"cancelCooldown":5},"contract":{"input":"Standard skill i=2, p.hold=true starts held charge; p.release=true requests release, queued until minimumCharge; p.cancel=true cancels. Release/cancel without charge reject. A second ordinary R while charging releases; ordinary R without hold releases after minimumCharge. move preserves charge. Legal Q/E/AA cancel charge before executing; death never refunds mana.","eventType":"viviana196","phases":["qCast","qHit","qEnd","eCast","eAttack","rCharge","rRelease","rImpact","rBlink","rEnd","shieldStart","shieldEnd","stacks"],"commonEventFields":["from","hero","team","life","serial","x","z"],"qHitFields":["index","final","dirX","dirZ","radius","hitTargets"],"eAttackFields":["index","castId","dirX","dirZ","radius","hitTargets"],"rReleaseFields":["projectileId","charge","aoeRadius","ox","oz","tx","tz","target"],"rImpactFields":["projectileId","charge","aoeRadius","hitTargets","ox","oz","tx","tz"],"snapshotField":"unit.viviana196","snapshotFields":["version","life","qStacks","qRemaining","eRemaining","rStacks","rStackRemaining","shield","shieldRemaining","shieldCooldown","enlightenedRemaining","rCharge","gates"],"chargeFields":["serial","target","elapsed","min","max","releaseQueued"],"projectilesField":"snapshot.vivianaProjectiles196"}},SYSTEMS);
/* VIVIANA196_CORE_END */

/* AI_RETREAT198_CORE_BEGIN */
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
/* AI_RETREAT198_CORE_END */

/* HERO_FEEDBACK199_CORE_BEGIN */
// Jian: five ranks, half Q, 275-code dash, per-cast repeated-hit falloff. Logos: mana toggle.
/* HERO_FEEDBACK199_CORE_END */

/* FEEDBACK_TARGETING199_CORE_BEGIN */
const TARGETING_PROFILES199={"texas2":{"name":"缄默德克萨斯","ratio":0.177,"maxMs":170,"native":{"animation":"Attack","firstContact":0.36666667461395264,"duration":0.9333333373069763,"skel":"assets/77cc6f440e531d84f35202288356228b2c77a3c3e9e4fe8bc3642c3623e41ae7.bin","sha256":"77cc6f440e531d84f35202288356228b2c77a3c3e9e4fe8bc3642c3623e41ae7"}},"theresis":{"name":"特雷西斯","ratio":0.22,"maxMs":240,"native":{"animation":"Attack","firstContact":3.2333333492279053,"duration":5.5,"skel":"assets/356302e21c7e2b0ce404c04c381d302e7387f3427b89322e478a94f75d6a3940.skel","sha256":"356302e21c7e2b0ce404c04c381d302e7387f3427b89322e478a94f75d6a3940"}},"jian":{"name":"锏","ratio":0.138,"maxMs":170,"native":{"animation":"Attack","firstContact":0.4000000059604645,"duration":1.2999999523162842,"skel":"assets/1ec9ae0fce39a338446520f889070bf6a65875c06d402f3bcf428b19939dd841.skel","sha256":"1ec9ae0fce39a338446520f889070bf6a65875c06d402f3bcf428b19939dd841"}},"ulpian":{"name":"乌尔比安","ratio":0.12,"maxMs":185,"native":{"animation":"Attack","firstContact":0.5333333611488342,"duration":2.5,"skel":"assets/f498d919ff86b7ed44c769d8dffcae84644035a647a2d5cd244c383e18c7f01f.bin","sha256":"f498d919ff86b7ed44c769d8dffcae84644035a647a2d5cd244c383e18c7f01f"}},"wisdel":{"name":"维什戴尔","ratio":0.129,"maxMs":190,"native":{"animation":"Attack_A","firstContact":0.6000000238418579,"duration":2.0999999046325684,"skel":"assets/3d80d908389551703f7422f63c950cea8eaf199372d201ea238bcf879901aec0.bin","sha256":"3d80d908389551703f7422f63c950cea8eaf199372d201ea238bcf879901aec0"}},"eyja":{"name":"艾雅法拉","ratio":0.22,"maxMs":195,"native":{"animation":"Attack","firstContact":0.6666666865348816,"duration":1.2000000476837158,"skel":"assets/1d073e4dd525f03df49733977521ae7ad6a9298e59d2de96fbef1863de3b048e.bin","sha256":"1d073e4dd525f03df49733977521ae7ad6a9298e59d2de96fbef1863de3b048e"}},"saria":{"name":"赛雷娅","ratio":0.219,"maxMs":185,"native":{"animation":"Attack","firstContact":0.5666666626930237,"duration":1.1666666269302368,"skel":"assets/2b9adb87ef6fd1137271f13f920d48f73fe5c7817c752bc63879e21e97b39775.bin","sha256":"2b9adb87ef6fd1137271f13f920d48f73fe5c7817c752bc63879e21e97b39775"}},"ascln":{"name":"阿斯卡伦","ratio":0.21,"maxMs":195,"native":{"animation":"Attack_A","firstContact":0.699999988079071,"duration":1.5,"skel":"assets/6f2c718bfcc41229c4458644d5c0fc3c8c3feab499ae06a118fd29dd9af8005a.bin","sha256":"6f2c718bfcc41229c4458644d5c0fc3c8c3feab499ae06a118fd29dd9af8005a"}},"hsguma":{"name":"星熊","ratio":0.15,"maxMs":165,"native":{"animation":"Attack","firstContact":0.3333333432674408,"duration":1,"skel":"assets/446346ecd9ad7bd8b2bf554c8fb917d5edc9796c7d530e6c23cd883b6916f91e.bin","sha256":"446346ecd9ad7bd8b2bf554c8fb917d5edc9796c7d530e6c23cd883b6916f91e"}},"typhon":{"name":"提丰","ratio":0.12,"maxMs":150,"native":{"animation":"Attack_Loop","firstContact":0.03333333507180214,"duration":2.4000000953674316,"skel":"assets/4f979f42922405d6ce338060bf6e1cca6f690adbe75afa6e97415dbaa637e578.bin","sha256":"4f979f42922405d6ce338060bf6e1cca6f690adbe75afa6e97415dbaa637e578"}},"logos":{"name":"逻各斯","ratio":0.141,"maxMs":180,"native":{"animation":"Attack_1","firstContact":0.5,"duration":1.600000023841858,"skel":"assets/f6fe452c5c12b7fc4a2fd3819c0c9067ac880383e4369243576299cc5eb59477.bin","sha256":"f6fe452c5c12b7fc4a2fd3819c0c9067ac880383e4369243576299cc5eb59477"}},"surtr":{"name":"史尔特尔","ratio":0.138,"maxMs":170,"native":{"animation":"Attack","firstContact":0.4000000059604645,"duration":1.2999999523162842,"skel":"assets/7b1ce13e44b6a0743400f58001a23bfd35662d257a33e5f3ae6132153da50369.skel","sha256":"7b1ce13e44b6a0743400f58001a23bfd35662d257a33e5f3ae6132153da50369"}},"zuole":{"name":"左乐","ratio":0.175,"maxMs":175,"native":{"animation":"Attack","firstContact":0.46666666865348816,"duration":1.2000000476837158,"skel":"assets/1f9e6c7b3a9122171a7e06589699094884d0df6bdff6afbb7fd57e7fa713167f.bin","sha256":"1f9e6c7b3a9122171a7e06589699094884d0df6bdff6afbb7fd57e7fa713167f"}},"mlynar":{"name":"玛恩纳","ratio":0.2,"maxMs":185,"native":{"animation":"Skill_1_Loop","firstContact":0.5333333611488342,"duration":1.2000000476837158,"skel":"assets/56cd5278c370baf5c26b771da7302138a51ca1b212f7fd11fe91883162987c56.bin","sha256":"56cd5278c370baf5c26b771da7302138a51ca1b212f7fd11fe91883162987c56"}},"mon3tr":{"name":"Mon3tr","ratio":0.12,"maxMs":185,"native":{"animation":"Attack","firstContact":0.5666666626930237,"duration":2.8333332538604736,"skel":"assets/39371927a29e4d83353d070c640eca535185a25c2beb0621ebc5bbdb2f6b1aac.bin","sha256":"39371927a29e4d83353d070c640eca535185a25c2beb0621ebc5bbdb2f6b1aac"}},"exusiai":{"name":"新约能天使","ratio":0.12,"maxMs":160,"native":{"animation":"Attack_Loop","firstContact":0.2666666805744171,"duration":1.3333333730697632,"skel":"assets/2b53b10e6518af9a2f870e08f0024bae0bfd9022f3e98bfe51eb967299cd9751.bin","sha256":"2b53b10e6518af9a2f870e08f0024bae0bfd9022f3e98bfe51eb967299cd9751"}},"dionysus":{"name":"酒神","ratio":0.141,"maxMs":180,"native":{"animation":"Attack_1","firstContact":0.5,"duration":1.600000023841858,"skel":"assets/0878a28bf8b77efbdf1aaec7405862323647d70ff4ff48fd5f96d9f1ed27642b.bin","sha256":"0878a28bf8b77efbdf1aaec7405862323647d70ff4ff48fd5f96d9f1ed27642b"}},"wang":{"name":"望","ratio":0.162,"maxMs":165,"native":{"animation":"Attack_1_A","firstContact":0.30000001192092896,"duration":0.8333333134651184,"skel":"assets/3064f5715b6f6b3a755951e856bb65a99e371f03ff8170088e4dbe7f0755ab97.bin","sha256":"3064f5715b6f6b3a755951e856bb65a99e371f03ff8170088e4dbe7f0755ab97"}},"ines":{"name":"伊内丝","ratio":0.21,"maxMs":175,"native":{"animation":"Attack","firstContact":0.46666666865348816,"duration":1,"skel":"assets/d08b965616318f78a68ba95ab8916fdd8d5b2221a30ff216cf15c12b7af4feb9.bin","sha256":"d08b965616318f78a68ba95ab8916fdd8d5b2221a30ff216cf15c12b7af4feb9"}},"schwarz":{"name":"黑","ratio":0.12,"maxMs":150,"native":{"animation":"Attack_Loop","firstContact":0.03333333507180214,"duration":1.600000023841858,"skel":"assets/9caf86df9509198419d4e7c7c656768bd29a3c4301badbbb272d076e17a5c0d9.bin","sha256":"9caf86df9509198419d4e7c7c656768bd29a3c4301badbbb272d076e17a5c0d9"}},"ceobe":{"name":"刻俄柏","ratio":0.197,"maxMs":195,"native":{"animation":"Attack","firstContact":0.699999988079071,"duration":1.600000023841858,"skel":"assets/bfc38924e0c779b8c23a14f060f88f2c8a51d46a8d1625a0c2db8fdbe343b6cd.bin","sha256":"bfc38924e0c779b8c23a14f060f88f2c8a51d46a8d1625a0c2db8fdbe343b6cd"}},"bagpipe":{"name":"风笛","ratio":0.144,"maxMs":160,"native":{"animation":"Attack_Loop","firstContact":0.2666666805744171,"duration":0.8333333134651184,"skel":"assets/926f2336114a45c076eb4b9ece8a4680bff4ddd6a017533a15ccc6a642906f0c.bin","sha256":"926f2336114a45c076eb4b9ece8a4680bff4ddd6a017533a15ccc6a642906f0c"}},"haruka":{"name":"遥","ratio":0.141,"maxMs":180,"native":{"animation":"Attack","firstContact":0.5,"duration":1.600000023841858,"skel":"assets/ac791ce13b716a68ae6ab4ed5f89520609a76717dafc11a2b08c57e222017311.bin","sha256":"ac791ce13b716a68ae6ab4ed5f89520609a76717dafc11a2b08c57e222017311"}},"chen":{"name":"陈","ratio":0.13,"maxMs":175,"native":{"animation":"Attack","firstContact":0.4333333373069763,"duration":1.5,"skel":"assets/1a9ae833849645839c362b9fbec63dcb558754796e508fbc9e5edd606397cc1e.bin","sha256":"1a9ae833849645839c362b9fbec63dcb558754796e508fbc9e5edd606397cc1e"}},"swire2":{"name":"琳琅诗怀雅","ratio":0.12,"maxMs":155,"native":{"animation":"Attack","firstContact":0.20000000298023224,"duration":1,"skel":"assets/17c685a07ad389edc9cdab9ad64e39c6fda6bf1763fa9f7672c1c5a5aac77907.bin","sha256":"17c685a07ad389edc9cdab9ad64e39c6fda6bf1763fa9f7672c1c5a5aac77907"}},"silence2":{"name":"淬羽赫默","ratio":0.188,"maxMs":195,"native":{"animation":"Attack","firstContact":0.6666666865348816,"duration":1.600000023841858,"skel":"assets/4adb527164d0fbb76f2f75f15ed570ab197a029aa8e75b6909d7d1cc3c19e394.skel","sha256":"4adb527164d0fbb76f2f75f15ed570ab197a029aa8e75b6909d7d1cc3c19e394"}},"amiya":{"name":"阿米娅","ratio":0.161,"maxMs":190,"native":{"animation":"Attack","firstContact":0.6333333253860474,"duration":1.7666666507720947,"skel":"assets/db049b479a3812517419c60d29751a6d7193c174fd128718bcaecc67fe064284.skel","sha256":"db049b479a3812517419c60d29751a6d7193c174fd128718bcaecc67fe064284"}},"mudrock":{"name":"泥岩","ratio":0.178,"maxMs":190,"native":{"animation":"Attack","firstContact":0.6333333253860474,"duration":1.600000023841858,"skel":"assets/be477704a54ecd83491134511063f09dc00f9650dcf6bcb1c3810bc522386bac.skel","sha256":"be477704a54ecd83491134511063f09dc00f9650dcf6bcb1c3810bc522386bac"}},"cqbw":{"name":"W","ratio":0.123,"maxMs":170,"native":{"animation":"Attack","firstContact":0.4000000059604645,"duration":1.4666666984558105,"skel":"assets/3ab7ab21b507667118909c5622f9dca281cef127bb1b22377f250f730370a1c5.skel","sha256":"3ab7ab21b507667118909c5622f9dca281cef127bb1b22377f250f730370a1c5"}},"gdglow":{"name":"澄闪","ratio":0.15,"maxMs":175,"native":{"animation":"Attack","firstContact":0.4333333373069763,"duration":1.2999999523162842,"skel":"assets/7674ba177605c472f0f4fc4330be90dc63a05c7f644ffb008a2d9022d7bc62bb.skel","sha256":"7674ba177605c472f0f4fc4330be90dc63a05c7f644ffb008a2d9022d7bc62bb"}},"dusk":{"name":"夕","ratio":0.162,"maxMs":225,"native":{"animation":"Attack","firstContact":1.0333333015441895,"duration":2.866666555404663,"skel":"assets/f4609d31aacf4308e5e0cf1cfcb543c99c759e976717663c776676bad3fa803a.skel","sha256":"f4609d31aacf4308e5e0cf1cfcb543c99c759e976717663c776676bad3fa803a"}},"nearl2":{"name":"耀骑士临光","ratio":0.13,"maxMs":175,"native":{"animation":"Attack_Loop","firstContact":0.4333333373069763,"duration":1.5,"skel":"assets/605965aec5e5a50692cf8e1cdd5e1bad84792d2736e7fd32373d7d4b9436b2b8.skel","sha256":"605965aec5e5a50692cf8e1cdd5e1bad84792d2736e7fd32373d7d4b9436b2b8"}},"gladiia":{"name":"歌蕾蒂娅","ratio":0.142,"maxMs":185,"native":{"animation":"Attack","firstContact":0.5666666626930237,"duration":1.7999999523162842,"skel":"assets/d521668fb7aa1841df6fd76dfe31eb22819cee06471d653acc9e694e5122f1ba.skel","sha256":"d521668fb7aa1841df6fd76dfe31eb22819cee06471d653acc9e694e5122f1ba"}},"viviana":{"name":"薇薇安娜","ratio":0.13,"maxMs":170,"native":{"animation":"Attack","firstContact":0.36666667461395264,"duration":1.2666666507720947,"skel":"assets/d6d6e62b376b37c6f208e79b8640a14d6d51909d33b3fbf46bbd20ba2e59321a.skel","sha256":"d6d6e62b376b37c6f208e79b8640a14d6d51909d33b3fbf46bbd20ba2e59321a"}}};
(function installFeedbackTargeting199(Match,PROFILES){
 'use strict';
 const P=Match.prototype;if(P.attackDefault199)return;
 const O={intent:P.intent,tick:P.tick,snapshot:P.snapshot,attackTiming:P.attackTiming194},has=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
 const training=m=>m.c.training176===true&&m.c.devSandbox!==false;
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const blocked=(m,p)=>!p?.alive||p.stun>0||p.disarm23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t;
 const valid=(m,p,u)=>u&&u!==p&&u.alive&&u.team!==p.team&&!u.chess23&&!m.schwarzUntargetable149m?.(u)&&m.visible(p.team,u)&&D(p,u)<=Math.max(28,(p.range||0)+10);
 P.attackDefault199=function(p){const v=PROFILES[p?.hero];if(!v)return null;const interval=Math.max(.08,Number(p.atkCd)||1);return Math.min(v.maxMs/1000,Math.max(.055,interval*v.ratio));};
 P.trainingTimingOverride199=function(p){return training(this)&&has(this.attackTimingSettings194,p?.hero);};
 P.attackTiming194=function(p){const d=this.attackDefault199(p);if(d===null)return O.attackTiming.call(this,p);const v=this.trainingTimingOverride199(p)?this.attackTimingSettings194[p.hero]:null,interval=Math.max(.08,Number(p.atkCd)||1),windup=v?.windupMs>0?Math.min(interval*.85,Math.max(.025,v.windupMs/1000)):d;return{windupSeconds:windup,protectSeconds:v?Math.min(v.protectMs/1000,windup):windup};};
 function protectedNow(m,p){if(!m.trainingTimingOverride199(p))return true;const s=p.attack188,t=m.attackTiming194(p);return t.protectSeconds>0&&m.t>=s.launchAt-t.protectSeconds-1e-8;}
 P.intent=function(id,c,...a){
  const p=this.players.find(u=>u.id===id);
  const moving=c&&((c.type==='move'&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&Math.hypot(c.x,c.z)>.05)||(c.type==='moveTo'&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&p&&D(p,c)>.05));
  if(p&&!p.bot&&c?.type==='attack'&&(c.target!==undefined||c.hardLock200===true)){
   // Silence healing remains a friendly-target command owned by its native kit.
   if(!(p.hero==='silence2'&&p.silence1512?.qEnd>this.t)){
    const id=c.target199??c.target,u=this.units.find(u=>u.id===id);if(typeof id!=='string'||blocked(this,p)||!valid(this,p,u))return false;
    // TEXAS_Q_BUFFER199_NATIVE: a validated attack aims the original Q follow-up dash.
    if(p.hero==='texas2'&&p.texas193?.qWindupUntil>this.t+1e-7)return O.intent.call(this,p.id,{...c,autoAttack199:false,hardLock200:false,target:id,p:{x:u.x,z:u.z}},...a);
    const order={...c,type:'attack',autoAttack199:true,hardLock200:true,target199:id,p:{x:u.x,z:u.z}};delete order.target;
    if(p.attack188?.phase==='windup'){
     p.nextTarget199={order,attackId:p.attack188.id};p.nextMove199=null;return true;
    }
    p.nextTarget199=p.nextMove199=null;return O.intent.call(this,p.id,order,...a);
   }
  }
  if(p&&!p.bot&&moving&&p.attack188?.phase==='windup'&&protectedNow(this,p)){
   p.nextMove199={...c};p.nextTarget199=null;return true;
  }
  if(p&&(moving||['skill','summon','recall','heal'].includes(c?.type))){p.nextTarget199=p.nextMove199=null;}
  return O.intent.call(this,id,c,...a);
 };
 P.tick=function(...a){const out=O.tick.apply(this,a);for(const p of this.players){
  if(!p.alive||blocked(this,p)){p.nextMove199=p.nextTarget199=null;continue;}
  if(p.attack188?.phase==='windup')continue;
  const target=p.nextTarget199,move=p.nextMove199;p.nextTarget199=p.nextMove199=null;
  if(target){const u=this.units.find(u=>u.id===target.order.target199);if(valid(this,p,u))O.intent.call(this,p.id,{...target.order,p:{x:u.x,z:u.z}});}
  else if(move)O.intent.call(this,p.id,move);
 }return out;};
 P.snapshot=function(...a){const out=O.snapshot.apply(this,a),info=out.training176?.attackTiming194;if(training(this)&&info){
  for(const row of info.catalog){const p=this.players.find(p=>p.hero===row.hero)||{hero:row.hero,atkCd:1/(this.c.heroes[row.hero].base.as||1)};row.defaultWindupMs=Math.round((this.attackDefault199(p)||0)*1000);row.defaultProtection='full-windup';}
 }return out;};
 module.exports.FeedbackTargeting199=Object.freeze({version:'1.9.9-manual-target-and-hero-timing-1',trainingOnlyOverrides:true,normalProtection:'entire windup; latest movement executes after release',profiles:PROFILES});
})(Match,TARGETING_PROFILES199);
/* FEEDBACK_TARGETING199_CORE_END */

/* MOVEMENT_SAFETY199_BEGIN */
(function install(Match,FOUNTAIN18){
 const P=Match.prototype;if(P.ascalonDash199)return;
 const O={ai:P.ai,navigate:P.navigate},D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),point=p=>({x:p.x,z:p.z}),searches=new WeakMap(),contexts=new WeakMap(),EPS=1e-8;
 P.structureImpactValid199=function(p,u,life){return !!(p?.alive&&u?.alive&&u.team!==p.team&&u.team!=='N'&&['hero','minion','summon','theresisClone'].includes(u.kind)&&(u.deaths||0)===life&&!u.chess23&&!this.schwarzUntargetable149m?.(u));};
 P.ascalonDash199=function(p,aim,apply=true){
  const start=point(p),dx=aim.x-start.x,dz=aim.z-start.z,d=Math.hypot(dx,dz),length=Math.min(4.5,d);if(!Number.isFinite(d)||d<.001)return start;
  const angle=Math.atan2(dz,dx),step=.12;let end=start,travel=0,lastAngle=angle;
  for(let n=0;n<40&&travel<length-EPS;n++){
   const amount=Math.min(step,length-travel),choices=[];
   for(const offset of [0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4,Math.PI/2,-Math.PI/2]){
    const a=angle+offset,q={x:end.x+Math.cos(a)*amount,z:end.z+Math.sin(a)*amount};
    if(!this.nav.walkClear24(q.x,q.z)||!this.nav.walkLine24(end,q)||!this.nav.walkLine24(start,q))continue;
    const turn=Math.abs(Math.atan2(Math.sin(a-lastAngle),Math.cos(a-lastAngle))),score=Math.cos(offset)*2-turn*.25;
    choices.push({q,a,score});
   }
   choices.sort((a,b)=>b.score-a.score);const next=choices[0];if(!next)break;travel+=D(end,next.q);end=next.q;lastAngle=next.a;
  }
  if(apply){p.x=end.x;p.z=end.z;p.dest=p.path=p.pathGoal=null;p.destStall=0;p.input={x:0,z:0};p.inputTime=0;}
  return end;
 };
 P.fountainPulse199=function(source,p,n){
  // Only the pre-existing enemy fountain guard may use these rules. Normal
  // crystal attacks and towers still traverse the ordinary combat shield path.
  const defending=p.team==='A'?'E':'A';
  if(source?.kind!=='base'||source.team!==defending||!FOUNTAIN18.contains(this.map,defending,p))return false;
  const previous=this.fountainPulseTarget199;
  this.fountainPulseTarget199=p.id;
  try{return this.damage(source,p,n,false,true,null,true);}finally{this.fountainPulseTarget199=previous;}
 };
 function theresis(p){return p?.kind==='hero'&&p.hero==='theresis'&&p.bot&&p.alive;}
 P.theresisSearch199=function(p){const s=searches.get(p);return s?{last:{...s.last},until:s.until,arrived:s.arrived}:null;};
 P.ai=function(p,dt,...args){
  if(!theresis(p))return O.ai.call(this,p,dt,...args);
  const visible=this.enemies(p,Math.max(26,(p.range||8)+4)).filter(u=>['hero','minion','camp','crab'].includes(u.kind));
  const target=visible.find(u=>u.id===p.target)||visible.find(u=>u.kind==='hero');
  if(target){searches.set(p,{last:point(target),until:this.t+1.8,arrived:false});return O.ai.call(this,p,dt,...args);}
  const s=searches.get(p);
  if(visible.length||!s||this.t>s.until){if(s&&this.t>s.until){searches.delete(p);p.path=null;p.pathTime=0;}return O.ai.call(this,p,dt,...args);}
  // Never dereference the hidden target's present position. Every search goal
  // below is a value copy captured during actual shared-team visibility.
  p.target=null;p.attackUntil=0;contexts.set(p,s);
  try{return O.ai.call(this,p,dt,...args);}finally{contexts.delete(p);}
 };
 P.navigate=function(p,goal,dt,...args){
  const s=contexts.get(p),mode=this.aiState198?.(p)?.mode;
  if(s&&mode==='fight'){
   p.target=null;p.attackUntil=0;
   if(D(p,s.last)<=1.3){s.arrived=true;p.goal=null;p.path=null;p.pathTime=0;p.anim='idle';return false;}
   p.goal=point(s.last);return O.navigate.call(this,p,p.goal,dt,...args);
  }
  return O.navigate.call(this,p,goal,dt,...args);
 };
 module.exports.MovementSafety199=Object.freeze({version:199,ascalonDash:4.5,ascalonWallSlide:true,theresisSearchSeconds:1.8,towerProjectilesKeepLock:true,fountainIgnoresCombatShields:true,fountainStopsLethalPassives:true,fountainPreservesUnactableInvulnerability:true});
})(Match,FOUNTAIN18);
/* MOVEMENT_SAFETY199_END */

/* TALULAH202_CORE_BEGIN */
(function installTalulah202(Match,spec){
 const P=Match.prototype;if(P.talulahInstalled202)return;Object.defineProperty(P,'talulahInstalled202',{value:true});
 const O={};for(const k of ['intent','skill','attack','damage','tick','snapshot','move','navigate','stats'])O[k]=P[k];
 const EPS=1e-7,is=p=>p?.kind==='hero'&&p.hero==='talulah',dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pos=p=>({x:p.x,z:p.z});
 const excluded=u=>['tower','base','building','construct'].includes(u?.kind)||u?.chess23;
 const rank=(p,i,max=5)=>Math.max(0,Math.min(max,Math.trunc(p.skillLv?.[i]||0))),extraRank=p=>Math.min(5,1+Math.floor((Math.max(1,p.level||1)-1)/4));
 const cool=(p,v)=>v*100/(100+Math.max(-90,Number(p.haste)||0));
 const blocked=(m,p)=>!p?.alive||p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t;
 const S=p=>p.talulah202||(p.talulah202={wasAlive:p.alive!==false,life:1,permanent:0,serial:0,q:null,w:null,extraCd:0,dash:null,channel:null,rain:null,lastQAttack:null});
 const event=(m,p,phase,data={})=>m.emit({type:'talulah202',phase,from:p.id,team:p.team,hero:'talulah',x:p.x,z:p.z,life:S(p).life,...data});
 const legal=(p,u)=>!!(u?.alive&&u.team!==p.team&&!excluded(u));
 function slowRate(m,u){if(!u?.alive)return 0;return Math.max(0,...Object.values(u.talulahSlows202||{}).filter(v=>v.until>m.t+EPS).map(v=>v.initial*(v.until-m.t)/v.duration));}
 function applySlow(m,p,u){if(!u?.alive)return;const key='talulahSlowProbe202',had=Object.prototype.hasOwnProperty.call(u,key),prior=u[key],ds=m.damageSource160,hs=m.heroSource170,cs=m.controlSource163;let duration=0;u[key]=0;m.damageSource160=p;m.heroSource170=p;m.controlSource163=p;try{m.control23(u,key,spec.r.slowDuration);duration=Math.max(0,Number(u[key])||0);}finally{if(had)u[key]=prior;else delete u[key];m.damageSource160=ds;m.heroSource170=hs;m.controlSource163=cs;}if(duration>EPS){u.talulahSlows202||(u.talulahSlows202={});u.talulahSlows202[p.id]={initial:spec.r.slow,duration,until:m.t+duration};m.recordHeroDebuff170?.(p,u,duration,spec.r.slow);}}
 function hitEvent(m,start,p,u){return m.events.find(e=>e.id>start&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&(Number(e.n)>0||Number(e.absorbed171)>0));}
 function damage(m,p,u,n,slot,kind='ability'){if(!legal(p,u)||!(n>0))return false;const start=m.eventSeq||0,old=m.talulahInternal202;m.talulahInternal202=kind;try{m.damage(p,u,n,true,false,slot);}finally{m.talulahInternal202=old;}return !!hitEvent(m,start,p,u);}
 function mark(m,p,u){if(!legal(p,u))return;const marks=u.talulahMarks202||(u.talulahMarks202={}),entry=marks[p.id]||{n:0,until:0},n=(entry.until>m.t+EPS?entry.n:0)+1;if(n<spec.passive.threshold){marks[p.id]={n,until:m.t+spec.passive.duration};event(m,p,'mark',{to:u.id,stacks:n});return;}delete marks[p.id];const s=S(p),i=Math.min(4,Math.floor((Math.max(1,p.level||1)-1)/4)),nDamage=spec.passive.detonationBase[i]+p.maxHp*spec.passive.healthRatio+(p.ap||0)*spec.passive.apRatio;s.permanent=Math.min(spec.passive.maxPermanent,s.permanent+1);if(u.alive)damage(m,p,u,nDamage,3,'detonation');m.stats(p);event(m,p,'detonate',{to:u.id,permanent:s.permanent});}
 function hit(m,p,u,n,slot,doesMark=true){const landed=damage(m,p,u,n,slot);if(landed&&doesMark&&p.alive)mark(m,p,u);return landed;}
 function shield(m,p,u,kind,value,duration){const shields=u.talulahShields202||(u.talulahShields202={});shields[kind+':'+p.id]={owner:p.id,value:Math.max(0,value),until:m.t+duration,life:S(p).life};event(m,p,'shield',{to:u.id,kind,value,duration});}
 // Integrator must call this before ordinary shared shields in the existing
 // post-mitigation damage block and add returned value to absorbed171.
 P.talulahAbsorb202=function(source,u,amount){let left=Math.max(0,amount),absorbed=0;for(const [key,v]of Object.entries(u?.talulahShields202||{})){const owner=this.players.find(p=>p.id===v.owner);if(!owner?.alive||S(owner).life!==v.life||v.until<=this.t+EPS||v.value<=EPS){delete u.talulahShields202[key];continue;}const n=Math.min(left,v.value);v.value-=n;left-=n;absorbed+=n;if(v.value<=EPS)delete u.talulahShields202[key];if(left<=EPS)break;}return absorbed;};
 function stop(m,p,reason){const s=S(p);if(s.dash){const d=s.dash;s.dash=null;event(m,p,'extraEnd',{seq:d.seq,to:d.target,reason,start:d.start,end:m.t,x:p.x,z:p.z});}if(s.channel){s.channel=null;event(m,p,'rCancel',{reason});}if(s.rain){s.rain=null;event(m,p,'rEnd',{reason});}}
 function cancelAttack(m,p){if(p.attack188?.phase==='windup')p.attack188.phase='cancelled';p.attack188=null;p.attackMoveUntil153=0;p.target=null;p.attackUntil=0;p.path=p.dest=p.goal=null;}
 function death(m,p){const s=S(p);if(!s.wasAlive)return;stop(m,p,'death');s.wasAlive=false;s.life++;s.q=s.w=null;s.lastQAttack=null;for(const u of m.units){for(const [key,v]of Object.entries(u.talulahShields202||{}))if(v.owner===p.id)delete u.talulahShields202[key];if(u.talulahProtection202)delete u.talulahProtection202[p.id];if(u.talulahMarks202)delete u.talulahMarks202[p.id];}}
 function aim(p,q){if(!Number.isFinite(q?.x)||!Number.isFinite(q?.z))return null;const d=dist(p,q);if(!Number.isFinite(d)||d<=EPS)return null;const x=(q.x-p.x)/d,z=(q.z-p.z)/d;return Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x,z)>.99?{x,z}:null;}
 function cone(p,dir,u,r,angle){const d=dist(p,u);return d<=r+EPS&&(d<EPS||((u.x-p.x)*dir.x+(u.z-p.z)*dir.z)/d>=Math.cos(angle*Math.PI/360)-EPS);}
 function slash(m,p,q){const s=S(p),w=s.w,dir=aim(p,q);if(!w||w.end<=m.t+EPS||!dir)return false;s.w=null;const power=spec.w.slashBase[w.rank-1]+(p.ap||0)*spec.w.apRatio+w.stored;let count=0;for(const u of m.units)if(legal(p,u)&&cone(p,dir,u,spec.w.coneRange,spec.w.coneAngle)&&m.clearLine23(p,u)){if(hit(m,p,u,power,1))count++;}m.stats(p);event(m,p,'wSlash',{dirX:dir.x,dirZ:dir.z,stored:w.stored,targets:count});return true;}
 function cast(m,p,i,q){if(blocked(m,p)||m.result)return false;const s=S(p);if(s.channel||s.dash||(i===2&&s.rain))return false;const r=rank(p,i,i===2?3:5);if(!r)return false;if(i===1&&s.w&&s.w.end>m.t+EPS)return slash(m,p,q);const cfg=[spec.q,spec.w,spec.r][i];if(!cfg||p.skillCd[i]>EPS||p.mp<cfg.mana)return false;let dir=null;if(i===2){const hx=m.map.halfX||m.map.half,hz=m.map.halfZ||m.map.half;if(!Number.isFinite(q?.x)||!Number.isFinite(q?.z)||!Number.isFinite(hx)||!Number.isFinite(hz)||Math.abs(q.x)>hx+EPS||Math.abs(q.z)>hz+EPS||!(dir=aim(p,q)))return false;}
  p.mp-=cfg.mana;p.skillCd[i]=cool(p,cfg.cooldown[r-1]);m.cancelRecall?.(p,'施法');s.serial++;
  if(i===0){s.q={charges:spec.q.charges,end:m.t+spec.q.duration,rank:r};event(m,p,'qStart',{charges:s.q.charges,duration:spec.q.duration});}
  else if(i===1){s.w={rank:r,end:m.t+spec.w.duration,stored:0};shield(m,p,p,'w',spec.w.shieldBase[r-1]+p.maxHp*spec.w.healthRatio,spec.w.duration);m.stats(p);event(m,p,'wStart',{duration:spec.w.duration});}
  else{cancelAttack(m,p);s.channel={rank:r,dir,start:m.t,end:m.t+spec.r.channel,origin:pos(p),life:s.life};event(m,p,'rChannel',{dirX:dir.x,dirZ:dir.z,duration:spec.r.channel,width:spec.r.width,length:spec.r.length});}return true;
 }
 function extra(m,p,id){const s=S(p),u=m.units.find(v=>v.id===id);if(blocked(m,p)||p.root23>0||m.result||s.channel||s.dash||s.extraCd>EPS||p.mp<spec.extra.mana||!u?.alive||u===p||dist(p,u)>spec.extra.range+EPS)return false;
  const enemy=u.team!==p.team;if(enemy?(!legal(p,u)||!m.visible(p.team,u)):(u.kind!=='hero'))return false;
  const from=pos(p),d=dist(p,u),dx=(u.x-p.x)/(d||1),dz=(u.z-p.z)/(d||1),length=Math.max(0,d-1.2),target={x:p.x+dx*length,z:p.z+dz*length};let prev=from;
  // Validate the intended route first, then recheck each step against dynamic changes.
  for(let v=.2;v<=length+.2;v+=.2){const x=Math.min(v,length),q={x:from.x+dx*x,z:from.z+dz*x};if(!m.nav.walkClear24(q.x,q.z)||!m.nav.walkLine24(prev,q))return false;prev=q;}
  p.mp-=spec.extra.mana;s.extraCd=cool(p,spec.extra.cooldown[extraRank(p)-1]);m.cancelRecall?.(p,'施法');cancelAttack(m,p);const seq=++s.serial,speed=15;
  s.dash={seq,target:id,enemy,from,to:target,start:m.t,end:m.t+length/speed,length,speed,travelled:0,last:from,life:s.life,rank:extraRank(p),hit:new Set()};
  event(m,p,'extraStart',{seq,to:id,enemy,ox:from.x,oz:from.z,tx:target.x,tz:target.z,start:m.t,end:s.dash.end,speed,rank:s.dash.rank});return true;}
 function dashEnd(m,p,reason){const s=S(p),d=s.dash;if(!d)return;s.dash=null;const u=m.units.find(v=>v.id===d.target);
  // Target is sampled at cast time. If it moved away, died, or changed team, no shield is delivered.
  if(reason==='arrived'&&!d.enemy&&u?.alive&&u.team===p.team&&dist(p,u)<=1.8+EPS){shield(m,p,u,'e',spec.extra.shieldBase[d.rank-1]+(p.ap||0)*spec.extra.apRatio,spec.extra.shieldDuration);for(const v of [p,u]){v.talulahProtection202||(v.talulahProtection202={});v.talulahProtection202[p.id]={until:m.t+spec.extra.retaliationDuration,last:{},life:s.life};}}
  else if(reason==='arrived'&&!d.enemy)reason='targetUnavailable';
  event(m,p,'extraEnd',{seq:d.seq,to:d.target,reason,start:d.start,end:m.t,x:p.x,z:p.z});
 }
 const bodyRadius=u=>u?.kind==='hero'?1.35:u?.kind==='minion'?(u.bodyRadius189||1.9):u?.kind==='crab'?1.55:u?.kind==='camp'?(u.epic163||u.boss23?3.25:2.15):Math.max(0,Number(u?.radius)||.6);
 function rainColumns(){const columns=spec.r.columns,slots=spec.r.columnSlots;return Array.from({length:columns},(_,i)=>{const slot=columns===1?(slots-1)/2:i*(slots-1)/(columns-1);return{column:i,slot,across:((slot+.5)/slots-.5)*spec.r.width,lag:(slot%3)*.35};});}
 function rainContact(rain,along,across,previous,distance,radius){let best=null,best2=Infinity;for(const c of rain.columns){const start=Math.max(0,previous-c.lag),end=Math.max(0,distance-c.lag),at=Math.max(start,Math.min(end,along)),a=along-at,b=across-c.across,d2=a*a+b*b;if(d2<=(radius+EPS)*(radius+EPS)&&d2<best2){best2=d2;best={column:c.column,slot:c.slot,along:at,across:c.across};}}return best;}
 function dashImpact(m,p,d,a,b){if(!d.enemy)return;const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;for(const u of m.units){if(!legal(p,u)||d.hit.has(u.id))continue;const t=l2>EPS?Math.max(0,Math.min(1,((u.x-a.x)*dx+(u.z-a.z)*dz)/l2)):0,q={x:a.x+dx*t,z:a.z+dz*t};if(dist(q,u)>spec.extra.pathRadius+bodyRadius(u)+EPS||!m.clearLine23(q,u))continue;d.hit.add(u.id);if(hit(m,p,u,spec.extra.damageBase[d.rank-1]+(p.ap||0)*spec.extra.damageApRatio,3)&&u.alive){u.talulahBurn202||(u.talulahBurn202={});u.talulahBurn202[p.id]={owner:p.id,until:m.t+spec.extra.burnDuration,next:m.t+spec.extra.burnInterval,amount:spec.extra.burnBase[d.rank-1]+(p.ap||0)*spec.extra.burnApRatio};event(m,p,'burn',{to:u.id,duration:spec.extra.burnDuration});}}}
 function tickDash(m,p,dt){const d=S(p).dash;if(!d)return;if(blocked(m,p)||p.root23>0||p.charm23?.t>0){dashEnd(m,p,'control');return;}if(dist(p,d.last)>.1){dashEnd(m,p,'displaced');return;}
  const total=Math.min(d.length,d.travelled+d.speed*dt);let at=pos(p),v=d.travelled;
  const start=pos(p);while(v<total-EPS){v=Math.min(total,v+.2);const ratio=d.length>EPS?v/d.length:1,q={x:d.from.x+(d.to.x-d.from.x)*ratio,z:d.from.z+(d.to.z-d.from.z)*ratio};if(!m.nav.walkClear24(q.x,q.z)||!m.nav.walkLine24(at,q)){p.x=at.x;p.z=at.z;d.travelled=dist(d.from,at);d.last=pos(p);dashImpact(m,p,d,start,at);dashEnd(m,p,'collision');return;}at=q;}
  p.x=at.x;p.z=at.z;d.travelled=total;d.last=pos(p);dashImpact(m,p,d,start,at);if(total>=d.length-EPS)dashEnd(m,p,'arrived');
 }
 P.intent=function(id,c,...args){const p=this.players.find(u=>u.id===id);if(is(p)){if(c?.type==='talulahExtra')return extra(this,p,c.target);if((S(p).channel||S(p).dash)&&['move','moveTo','attack','skill','summon','recall','heal'].includes(c?.type))return false;}return O.intent.call(this,id,c,...args);};
 P.skill=function(p,i,q,...args){if(is(p))return cast(this,p,i,q);return O.skill.call(this,p,i,q,...args);};
 P.attack=function(p,...args){if(is(p)&&(S(p).channel||S(p).dash))return false;return O.attack.call(this,p,...args);};
 P.move=function(p,...args){if(is(p)&&(S(p).channel||S(p).dash))return false;const own=slowRate(this,p),existing=Math.max(p.slow>0?Math.max(0,Math.min(1,p.slowPct23==null?.4:p.slowPct23)):0,p.gladiiaSlow171?.rate||0,this.vivianaSlowRate196?.(p)||0);if(own<=existing+EPS)return O.move.call(this,p,...args);const resistance=p.kind==='hero'?Math.max(0,Math.min(1,1-(this.items160?.(p)?.fx?.slowResist||0))):1,adjust=(1-own*resistance)/Math.max(EPS,1-existing*resistance),speed=p.speed;p.speed=speed*adjust;if(Number.isFinite(args[3]))args[3]*=adjust;try{return O.move.call(this,p,...args);}finally{p.speed=speed;}};
 P.navigate=function(p,...args){if(is(p)&&(S(p).channel||S(p).dash))return false;return O.navigate.call(this,p,...args);};
 P.damage=function(p,u,...args){const before=this.eventSeq||0,internal=this.talulahInternal202,launch=this.attackLaunch188,wasAlive=!!u?.alive;const out=O.damage.call(this,p,u,...args);if(wasAlive&&!u.alive){delete u.talulahSlows202;delete u.talulahBurn202;if(is(u))death(this,u);}if(!wasAlive||!p||!u||p.team===u.team)return out;const h=hitEvent(this,before,p,u);if(!h)return out;
  if(is(u)&&S(u).w&&S(u).w.end>this.t+EPS){const w=S(u).w,n=Math.max(0,Number(h.n)||0)+Math.max(0,Number(h.absorbed171)||0);w.stored=Math.min(u.maxHp*spec.w.storeCapMaxHealth,w.stored+n*spec.w.storeFraction);}
  if(internal==='detonation')return out;
  for(const [id,v]of Object.entries(u.talulahProtection202||{})){const owner=this.players.find(x=>x.id===id);if(!owner?.alive||v.life!==S(owner).life||v.until<=this.t+EPS){delete u.talulahProtection202[id];continue;}if(legal(owner,p)&&(v.last[p.id]??-Infinity)+spec.extra.markInterval<=this.t+EPS){v.last[p.id]=this.t;mark(this,owner,p);}}
  if(!internal&&is(p)&&launch?.p===p&&args[3]==null){const s=S(p),q=s.q,id=launch.s?.id;if(q&&q.end>this.t+EPS&&q.charges>0&&id!==s.lastQAttack){s.lastQAttack=id;q.charges--;const impact=pos(u),n=spec.q.base[q.rank-1]+(p.ad||0)*spec.q.adRatio+(p.ap||0)*spec.q.apRatio;for(const v of this.units)if(legal(p,v)&&dist(impact,v)<=spec.q.radius+EPS)hit(this,p,v,n,0);event(this,p,'qHit',{to:u.id,charges:q.charges,attack188Id:id,impactX:impact.x,impactZ:impact.z});if(!q.charges)s.q=null;}}
  return out;};
 P.stats=function(p,...args){const out=O.stats.call(this,p,...args);if(is(p)){const s=S(p),extra=s.permanent*spec.passive.healthPerPermanent;p.maxHp+=extra;if(s.w&&s.w.end>this.t+EPS){p.armor+=spec.w.resist[s.w.rank-1];p.mr+=spec.w.resist[s.w.rank-1];}}return out;};
 function tickHero(m,p,dt){const s=S(p);if(!p.alive){death(m,p);return;}if(!s.wasAlive)s.wasAlive=true;tickDash(m,p,dt);s.extraCd=Math.max(0,s.extraCd-dt);if(s.q&&s.q.end<=m.t+EPS)s.q=null;if(s.w&&s.w.end<=m.t+EPS){s.w=null;m.stats(p);event(m,p,'wEnd',{reason:'expired'});}if(s.channel){const c=s.channel;if(blocked(m,p)||dist(c.origin,p)>.1)stop(m,p,'interrupted');else if(m.t>=c.end-EPS){s.channel=null;s.rain={rank:c.rank,origin:c.origin,dir:c.dir,length:spec.r.length,columns:rainColumns(),life:c.life,waves:Math.min(spec.r.maxWaves,spec.r.waves+Math.floor(s.permanent*spec.r.perStackWaves)),next:c.end,index:0,active:[]};event(m,p,'rRelease',{ox:c.origin.x,oz:c.origin.z,dirX:c.dir.x,dirZ:c.dir.z,width:spec.r.width,length:s.rain.length,columns:spec.r.columns,columnSlots:spec.r.columnSlots,speed:spec.r.speed,waves:s.rain.waves});}}
  const rain=s.rain;if(!rain)return;while(rain.index<rain.waves&&rain.next<=m.t+EPS){rain.active.push({index:rain.index,born:rain.next,last:0,seen:new Set()});event(m,p,'rainWave',{wave:rain.index,ox:rain.origin.x,oz:rain.origin.z,dirX:rain.dir.x,dirZ:rain.dir.z,width:spec.r.width,length:rain.length,columns:spec.r.columns,columnSlots:spec.r.columnSlots,speed:spec.r.speed,born:rain.next});rain.index++;rain.next+=spec.r.interval;}const hx=m.map.halfX||m.map.half,hz=m.map.halfZ||m.map.half,max=rain.length;
  for(const wave of rain.active){const distance=Math.min(max,Math.max(0,m.t-wave.born)*spec.r.speed),a=wave.last;for(const u of m.units){if(!legal(p,u)||wave.seen.has(u.id)||Math.abs(u.x)>hx+EPS||Math.abs(u.z)>hz+EPS)continue;const dx=u.x-rain.origin.x,dz=u.z-rain.origin.z,along=dx*rain.dir.x+dz*rain.dir.z,across=dz*rain.dir.x-dx*rain.dir.z;if(along<-EPS||along>max+EPS||Math.abs(across)>spec.r.width/2+EPS)continue;const contact=rainContact(rain,along,across,a,distance,spec.r.impactRadius+bodyRadius(u));if(!contact)continue;wave.seen.add(u.id);if(hit(m,p,u,spec.r.base[rain.rank-1]+(p.ap||0)*spec.r.apRatio,2)){applySlow(m,p,u);event(m,p,'rImpact',{to:u.id,wave:wave.index,column:contact.column,slot:contact.slot,impactX:rain.origin.x+rain.dir.x*contact.along-rain.dir.z*contact.across,impactZ:rain.origin.z+rain.dir.z*contact.along+rain.dir.x*contact.across,radius:spec.r.impactRadius,ox:rain.origin.x,oz:rain.origin.z,dirX:rain.dir.x,dirZ:rain.dir.z,width:spec.r.width,length:rain.length});}}wave.last=distance;}
  rain.active=rain.active.filter(w=>w.last<max-EPS);if(rain.index===rain.waves&&!rain.active.length){s.rain=null;event(m,p,'rEnd',{reason:'complete'});}}
 P.tick=function(dt,...args){if(this.result)return O.tick.call(this,dt,...args);for(const p of this.players)if(is(p)){if(S(p).channel&&blocked(this,p))stop(this,p,'interrupted');if(S(p).dash&&(blocked(this,p)||p.root23>0||p.charm23?.t>0))dashEnd(this,p,'control');}const out=O.tick.call(this,dt,...args);for(const p of this.players)if(is(p))tickHero(this,p,dt);for(const u of this.units){for(const v of Object.values(u.talulahBurn202||{})){const owner=this.players.find(p=>p.id===v.owner);while(u.alive&&owner&&v.next<=this.t+EPS&&v.next<=v.until+EPS){damage(this,owner,u,v.amount,3,'burn');v.next+=spec.extra.burnInterval;}}for(const key of ['talulahShields202','talulahProtection202','talulahMarks202','talulahSlows202','talulahBurn202']){const values=u[key];if(!values)continue;for(const[id,v]of Object.entries(values))if(v.until<=this.t+EPS||((key==='talulahSlows202'||key==='talulahBurn202')&&!u.alive))delete values[id];if(!Object.keys(values).length)delete u[key];}}return out;};
 P.snapshot=function(...args){
  const out=O.snapshot.call(this,...args),visible=new Set((out.units||[]).map(row=>row.id)),visibleKeys=new Set((out.units||[]).map(row=>String(row.id)));
  for(const row of out.units||[]){
   const p=this.players.find(u=>u.id===row.id);
   if(is(p)){
    const s=S(p);row.talulah202={permanent:s.permanent,qCharges:s.q?.charges||0,wRemaining:Math.max(0,(s.w?.end||0)-this.t),wStored:s.w?.stored||0,extraRank:extraRank(p),extraCooldown:s.extraCd,channelRemaining:Math.max(0,(s.channel?.end||0)-this.t),rainActive:!!s.rain,dash:s.dash?{seq:s.dash.seq,target:s.dash.target,from:s.dash.from,to:s.dash.to,start:s.dash.start,end:s.dash.end,position:pos(p),progress:s.dash.length>EPS?s.dash.travelled/s.dash.length:1}:null,channel:s.channel?{origin:s.channel.origin,dir:s.channel.dir,width:spec.r.width,length:spec.r.length,start:s.channel.start,end:s.channel.end,life:s.channel.life}:null,rain:s.rain?{origin:s.rain.origin,dir:s.rain.dir,rank:s.rain.rank,life:s.rain.life,width:spec.r.width,length:s.rain.length,columns:spec.r.columns,columnSlots:spec.r.columnSlots,impactRadius:spec.r.impactRadius,speed:spec.r.speed,total:s.rain.waves,next:s.rain.next,index:s.rain.index,active:s.rain.active.map(w=>({index:w.index,born:w.born,distance:w.last}))}:null,serverTime:this.t};
    if(args[0]&&args[0]!==p.team&&row.talulah202.dash){delete row.talulah202.dash.target;delete row.talulah202.dash.to;}
   }
   const u=this.units.find(v=>v.id===row.id);
   if(u?.talulahMarks202)row.talulahMarks202=Object.fromEntries(Object.entries(u.talulahMarks202).filter(([owner,v])=>visibleKeys.has(owner)&&v.until>this.t).map(([k,v])=>[k,{stacks:v.n,remaining:v.until-this.t}]));
   if(u?.talulahBurn202){const active=Object.values(u.talulahBurn202).filter(v=>v.until>this.t+EPS);if(active.length)row.talulahBurn202={remaining:Math.max(...active.map(v=>v.until-this.t)),stacks:active.length};}
   if(u?.alive&&u.talulahShields202){
    // Do not expose an unseen caster's identity through an otherwise visible
    // recipient. Delayed spectator frames call snapshot() and retain their own
    // frame time and already-filtered layer values when serialized.
    const layers=[];let total=0;
    for(const [key,v] of Object.entries(u.talulahShields202)){
     const owner=this.players.find(q=>q.id===v.owner),kind=key===`w:${v.owner}`?'w':key===`e:${v.owner}`?'e':null;
     if(!kind||!is(owner)||!owner.alive||S(owner).life!==v.life||!Number.isFinite(v.value)||v.value<=EPS||!Number.isFinite(v.until)||v.until<=this.t+EPS)continue;
     total+=v.value;if(visible.has(owner.id))layers.push({owner:owner.id,kind,remaining:v.until-this.t,value:v.value});
    }
    if(total>0)row.talulahShield202=total;if(layers.length)row.talulahShieldLayers202=layers;
   }
   if(slowRate(this,u)>EPS)row.talulahSlow202=slowRate(this,u);
  }
  return out;
 };
 P.talulahState202=function(p){return S(p);};
 P.talulahSlowRate202=function(p){return slowRate(this,p);};
})(Match,{"status":"isolated-prototype-numbers-require-playtest","passive":{"threshold":5,"duration":6,"maxPermanent":20,"detonationBase":[35,45,55,65,75],"healthRatio":0.025,"apRatio":0.25,"healthPerPermanent":8},"q":{"cooldown":[9,8.5,8,7.5,7],"mana":35,"duration":7,"charges":2,"radius":3.5,"base":[25,35,45,55,65],"adRatio":0.3,"apRatio":0.25},"w":{"cooldown":[16,15,14,13,12],"mana":60,"duration":4,"shieldBase":[80,110,140,170,200],"healthRatio":0.06,"resist":[8,12,16,20,24],"storeFraction":0.2,"storeCapMaxHealth":0.2,"coneRange":9,"coneAngle":100,"slashBase":[40,65,90,115,140],"apRatio":0.45},"extra":{"cooldown":[18,17,16,15,14],"mana":50,"range":12,"shieldDuration":4,"shieldBase":[65,85,105,125,145],"apRatio":0.35,"retaliationDuration":4,"markInterval":1,"pathRadius":1.2,"damageBase":[50,70,90,110,130],"damageApRatio":0.3,"burnDuration":3,"burnInterval":1,"burnBase":[10,15,20,25,30],"burnApRatio":0.05},"r":{"cooldown":[100,85,70],"mana":100,"channel":5,"width":44,"length":48,"columns":7,"columnSlots":13,"impactRadius":2.05,"waves":3,"perStackWaves":0.1,"maxWaves":5,"interval":0.8,"speed":38,"base":[60,90,120],"apRatio":0.25,"slow":0.3,"slowDuration":1.5}});
/* TALULAH202_CORE_END */

/* KALTSIT201_CORE_BEGIN */
(function installKaltsit201(Match,V){
 const P=Match.prototype;if(P.kaltsitInstalled201)return;Object.defineProperty(P,'kaltsitInstalled201',{value:true});
 const O={};for(const k of ['stats','skill','intent','attack','damage','heal','tick','snapshot','emit','visionSources','heroDeathSource170','heroOwner170','items160','base149k','baseRange149k','itemProc160','itemShield160','itemLethal160','itemSupport160','itemKill160','ai','control23','structureTargetValid154'])O[k]=P[k];
 const EPS=1e-7,D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z),is=p=>p?.kind==='hero'&&p.hero==='kaltsit'&&!p.kaltsitActual201,pet=u=>!!u?.kaltsitPet201,real=u=>u?.kaltsitActual201||u,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),pos=u=>({x:u.x,z:u.z});
 const owner=(m,u)=>{u=real(u);const p=m.players.find(p=>is(p)&&p.id===u?.owner&&p.team===u.team);return p&&S(p).life===u.ownerLife201&&S(p).generation===u.petGeneration201?p:null;};
 const S=p=>p.kaltsit201||(p.kaltsit201={version:201,life:1,generation:0,wasAlive:p.alive!==false,petId:null,mode:'dead',rebuildAt:0,initialized:false,raw:null,fraction:null,qUntil:0,qRank:0,r:null,serial:0,heal:null,healOrder:null,petOrder:null,dash:null,petAttack:null});
 const body=(m,p)=>m.units.find(u=>pet(u)&&u.id===S(p).petId&&u.alive&&owner(m,u)===p)||null;
 const control=(m,u)=>!u?.alive||u.stun>0||u.suppress23>0||u.air149y?.until>m.t||u.timeEnd159F?.until>m.t||u.shop160?.stasis>m.t;
 const blocked=(m,p)=>control(m,p)||p.silence23>0,rank=(p,i)=>cl(Math.trunc(p.skillLv?.[i]||0),0,i===2?3:5),cd=(p,n)=>n*100/(100+Math.max(-90,p.haste||0));
 const validEnemy=(m,p,u,at,r)=>u?.alive&&u.team!==p.team&&!u.chess23&&!u.noTarget201&&!m.schwarzUntargetable149m?.(u)&&m.visible(p.team,u)&&D(at,u)<=r+EPS&&m.clearLine23(at,u);
 const eid=(m,p,action,data={},actor=p)=>{const s=S(p),event={type:'kaltsit201',action,from:actor.id,owner:p.id,actor:actor.id,hero:'kaltsit',life:s.life,ownerLife201:s.life,generation:s.generation,petGeneration201:s.generation,x:actor.x,z:actor.z,...data};m.emit(event);return event;};
 function equipmentState(u){return u.shop160||(u.shop160={cd:{},buff:{},targets:{},mana:0,glory:0,jungle:0,tributes:3,tributeAt:0,quest:0,energy:0,shots:0,refill:2,roaAt:0,roa:0,heart:0,slain:0,cull:0,ward:0});}
 const logical=new Set(['cd','targets','mana','glory','jungle','tributes','tributeAt','quest','energy','shots','refill','roaAt','roa','heart','slain','cull','ward','spellbladeEnd','breakerEnd','eclipse']);
 const attackBuff=new Set(['guinsoo','terminus','yuntal','fiend','ardent','water','hunger','hubris','optics','actualize','hexplate','zeke','move','flatMove','titanic','maw','pipesAura','ironElixir','artsElixir','wrathElixir']);
 function view(m,u){u=real(u);const p=owner(m,u);if(!p)return u;const own=equipmentState(p),local=equipmentState(u),buff=new Proxy(local.buff,{get(t,k){return(attackBuff.has(k)?own.buff:t)[k];},set(t,k,v){(attackBuff.has(k)?own.buff:t)[k]=v;return true;},deleteProperty(t,k){return delete(attackBuff.has(k)?own.buff:t)[k];}}),state=new Proxy(local,{get(t,k){return k==='buff'?buff:(logical.has(k)?own:t)[k];},set(t,k,v){if(k==='buff')throw Error('Cannot replace pet equipment state');(logical.has(k)?own:t)[k]=v;return true;}});
  return new Proxy(u,{get(t,k){if(k==='kaltsitActual201')return u;if(k==='kind')return'hero';if(k==='hero')return'kaltsit';if(k==='shop160')return state;if(k==='items'||k==='skillCd'||k==='sumCd'||k==='mp'||k==='maxMp'||k==='gold'||k==='xp'||k==='itemCache160')return p[k];return t[k];},set(t,k,v){if(['kind','hero','owner','id'].includes(k))throw Error('Cannot change transient equipment identity');if(k==='items'||k==='mp'||k==='gold'||k==='xp'||k==='itemCache160'){p[k]=v;return true;}if(k==='shop160')throw Error('Cannot share complete equipment state');t[k]=v;return true;}});
 }
 P.kaltsitUnwrap201=real;
 P.kaltsitEquipmentDispatch201=function(fn,args){const [a,b,...rest]=args;return fn.call(this,pet(real(a))?view(this,a):a,pet(real(b))?view(this,b):b,...rest);};
 P.kaltsitEquipmentActors201=function(){return this.players.map(p=>is(p)&&p.alive&&body(this,p)?view(this,body(this,p)):p);};
 P.items160=function(u){return pet(real(u))?O.items160.call(this,view(this,u)):O.items160.call(this,u);};
 P.base149k=function(u,...a){if(pet(real(u))){const p=owner(this,u),l=Math.max(1,p?.level||1);return{...V.base,hp:V.base.hp*V.pet.healthFraction,hpPer:V.base.hpPer*V.pet.healthFraction,ad:V.pet.attackBase,adPer:(V.pet.attackAt18-V.pet.attackBase)/17,armor:V.pet.armorBase,armorPer:V.pet.armorPerLevel,mr:V.pet.mrBase,mrPer:V.pet.mrPerLevel,range:V.pet.range};}return O.base149k.call(this,u,...a);};
 P.baseRange149k=function(u,...a){return pet(real(u))?V.pet.range:is(u)?V.doctor.range:O.baseRange149k.call(this,u,...a);};
 P.heroOwner170=function(u){const actual=real(u);return pet(actual)?owner(this,actual):O.heroOwner170.call(this,u);};
 P.heroDeathSource170=function(u,target){const p=pet(real(u))?owner(this,u):null;return O.heroDeathSource170.call(this,p||real(u),real(target));};
 function statsPet(m,p,u){const s=S(p),r=s.raw;if(!r||!u)return;const old=u.maxHp,hp=u.hp,lev=Math.max(0,(p.level||1)-1),near=D(p,u)<=V.doctor.range+EPS,bonus=s.r?Math.max(0,s.r.initial-Math.floor(Math.max(0,m.t-s.r.start))*V.r.decayPerSecond):0;
  u.level=p.level;u.maxHp=Math.max(1,r.maxHp*V.pet.healthFraction);u.hp=hp==null?u.maxHp:old>0&&Math.abs(old-u.maxHp)>EPS?cl(hp/old*u.maxHp,0,u.maxHp):cl(hp,0,u.maxHp);u.ad=(V.pet.attackBase+(V.pet.attackAt18-V.pet.attackBase)*lev/17+V.pet.attackAP*p.ap+V.pet.bonusADFraction*Math.max(0,p.ad-(V.base.ad+V.base.adPer*lev)))*(1+bonus);u.ap=p.ap*(1+bonus);u.as=Math.max(V.pet.minimumAS,p.as*V.pet.attackSpeedFraction);u.atkCd=1/u.as;u.armor=V.pet.armorBase+V.pet.armorPerLevel*lev+(near?r.armor*V.pet.nearResistFraction:0)+(s.qUntil>m.t?V.q.armor[s.qRank-1]:0);u.mr=V.pet.mrBase+V.pet.mrPerLevel*lev+(near?r.mr*V.pet.nearResistFraction:0);u.speed=Math.max(1,p.speed);u.range=V.pet.range;u.hurtRadius201=V.pet.hurtRadius;u.itemStats160={...p.itemStats160};u.critChance=p.critChance||0;u.critDamage=p.critDamage||2;u.rRemaining201=s.r?Math.max(0,s.r.end-m.t):0;u.qRemaining201=Math.max(0,s.qUntil-m.t);
 }
 P.stats=function(p,...a){p=real(p);if(pet(p)){const h=owner(this,p);if(h&&!this.kaltsitStatsDepth201)this.stats(h);if(h)statsPet(this,h,p);return;}if(!is(p))return O.stats.call(this,p,...a);const s=S(p),hp=p.hp,old=p.maxHp,f=s.initialized&&body(this,p)?V.doctor.aliveStatFraction:V.doctor.absentStatFraction;this.kaltsitStatsDepth201=(this.kaltsitStatsDepth201||0)+1;let out;try{out=O.stats.call(this,p,...a);}finally{this.kaltsitStatsDepth201--;}s.raw={maxHp:p.maxHp,armor:p.armor,mr:p.mr};p.maxHp=Math.max(1,p.maxHp*f);p.armor=p.armor*f+(s.qUntil>this.t?V.q.armor[s.qRank-1]:0);p.mr*=f;p.range=V.doctor.range;p.hp=hp==null?p.maxHp:s.fraction!==null&&s.fraction!==f&&old>0?cl(hp/old*p.maxHp,0,p.maxHp):cl(hp,0,p.maxHp);s.fraction=f;statsPet(this,p,body(this,p));return out;};
 P.itemKill160=function(p,u,...a){return O.itemKill160.call(this,real(p),real(u),...a);};
 P.itemProc160=function(p,u,...a){return O.itemProc160.call(this,real(p),real(u),...a);};
 P.itemShield160=function(p,u,...a){return O.itemShield160.call(this,pet(real(p))?view(this,p):p,pet(real(u))?view(this,u):u,...a);};
 P.itemLethal160=function(u,...a){return O.itemLethal160.call(this,pet(real(u))?view(this,u):u,...a);};
 P.itemSupport160=function(p,u,...a){return O.itemSupport160.call(this,pet(real(p))?view(this,p):p,pet(real(u))?view(this,u):u,...a);};
 P.heal=function(u,n,p=u,...a){return O.heal.call(this,pet(real(u))?view(this,u):u,n,pet(real(p))?view(this,p):p,...a);};
 function formation(m,p){return m.nav.resolve(p.x+V.pet.followDistance*Math.SQRT1_2,p.z-V.pet.followDistance*Math.SQRT1_2);}
 function spawn(m,p){const s=S(p);if(!p.alive||body(m,p))return null;s.generation++;s.mode='follow';s.initialized=true;const at=formation(m,p),u=m.add({id:'kaltsit201-pet-'+(++m.seq),kind:'summon',role:'kaltsit-mon3tr',kaltsitPet201:true,owner:p.id,ownerLife201:s.life,petGeneration201:s.generation,team:p.team,name:'Mon3tr',x:at.x,z:at.z,maxHp:1,hp:null,ad:0,ap:0,armor:0,mr:0,as:1,atkCd:1,cd:0,range:V.pet.range,speed:p.speed,items:[],buffs:{},respawn:0,noBounty149f:true,target:null,petMode:'follow'});u.hp=null;s.petId=u.id;s.rebuildAt=0;m.stats(p);u.hp=u.maxHp;eid(m,p,'petSpawn',{maxHp:u.maxHp},u);return u;}
 function remove(m,p,reason,defeated=false,deathViewers=null){const s=S(p),u=m.units.find(u=>u.id===s.petId);if(!u||u.kaltsitRemoved201)return;const teams=defeated?(deathViewers||['A','E'].filter(team=>m.visible(team,u))):null;u.kaltsitRemoved201=true;u.kaltsitRemovedAt201=m.t;s.dash=s.petAttack=null;s.petOrder=null;s.petId=null;s.mode='dead';s.r=null;s.rebuildAt=defeated?m.t+V.pet.respawn:0;u.alive=false;u.hp=0;u.respawn=0;const deathEvent=eid(m,p,defeated?'petDeath':'petEnd',{reason,rebuild:Math.max(0,s.rebuildAt-m.t)},u);if(defeated){m.kaltsitDeathViews201||(m.kaltsitDeathViews201=new Map());m.kaltsitDeathViews201.set(deathEvent.id,{time:m.t,teams});}m.stats(p);
  if(defeated&&p.alive){const lev=Math.max(0,(p.level||1)-1),amount=V.reconstruct.damageBase+(V.reconstruct.damageAt18-V.reconstruct.damageBase)*lev/17+V.reconstruct.damageAP*p.ap,extra=Math.max(0,(s.raw?.maxHp||0)-(V.base.hp+V.base.hpPer*lev)),stun=V.reconstruct.stunBase+(V.reconstruct.stunAt18-V.reconstruct.stunBase)*lev/17+Math.min(V.reconstruct.maximumBonusStun,Math.floor(extra/V.reconstruct.bonusHealthStep)*V.reconstruct.stunPerStep);const reward=m.kaltsitRewardOwner201,source=m.kaltsitReconstructSource201;m.kaltsitRewardOwner201=p;m.kaltsitReconstructSource201=u;try{for(const v of m.units.slice())if(v.alive&&v.team!==p.team&&!['base','tower','construct'].includes(v.kind)&&D(u,v)<=V.reconstruct.radius+EPS){m.damage(u,v,amount,false,true,3);m.withHeroSource170(p,()=>m.control23(v,'stun',stun));}}finally{m.kaltsitRewardOwner201=reward;m.kaltsitReconstructSource201=source;}}
 }
 function legalPoint(m,p,q){return point(q)&&Math.abs(q.x)<=Math.min(m.map.halfX||m.map.half,1e5)&&Math.abs(q.z)<=Math.min(m.map.halfZ||m.map.half,1e5)&&D(p,q)<=V.pet.deployRange+EPS&&m.nav.inside149h(q.x,q.z)&&m.nav.walkClear24(q.x,q.z);}
 function order(m,p,action,q){const s=S(p),u=body(m,p);if(blocked(m,p)||!u||s.dash||!['deploy','recall'].includes(action))return false;if(action==='deploy'&&!legalPoint(m,p,q))return false;s.mode=action==='recall'?'follow':'deployed';u.petMode=s.mode;u.anchor201=action==='deploy'?pos(q):null;u.path=null;s.petOrder=null;eid(m,p,'order',{mode:s.mode,action,tx:q?.x,tz:q?.z},u);return true;}
 function beginDash(m,p,u,mode,q,slot,level){const s=S(p);if(s.dash)return false;let to;if(mode==='recall')to=formation(m,p);else if(!legalPoint(m,p,q))return false;else to=pos(q);if(D(u,to)>V.pet.dashMaxDistance+EPS)return false;s.petAttack=null;s.dash={serial:++s.serial,slot,rank:level,from:pos(u),to,mode,hit:new Set()};
  // Recall changes the standing order immediately. A wall/control interruption
  // must resume ordinary following rather than walk back to the old deployment.
  if(mode==='recall'){s.mode=u.petMode='follow';u.anchor201=null;s.petOrder=null;u.target=null;}u.path=null;u.pathGoal=null;u.pathTime=0;eid(m,p,'dashStart',{slot,mode,castId:s.dash.serial,ox:u.x,oz:u.z,tx:to.x,tz:to.z,duration:D(u,to)/V.pet.dashSpeed},u);return true;}
 function packet(m,p,u,v,n,slot,attack){if(!u?.alive||!v?.alive||v.team===p.team||owner(m,u)!==p)return false;const before=v.hp,at=m.eventSeq;const old=m.basicItem160,reward=m.kaltsitRewardOwner201,crit=m.critContext1517,r=S(p).r,prior=r?.contributions[v.id];const basic=slot===null;if(r&&v.kind==='hero')r.contributions[v.id]=m.t;if(basic)m.critContext1517={from:u.id,chance:attack?.gear?.chance??u.critChance??0,multiplier:attack?.gear?.multiplier??u.critDamage??2,rolled:false,critical:false,depth:0,currentHit:false,exclude:0};m.basicItem160=basic?{from:u.id,primary:v.id,done:new Set(),naturalCrit:!!attack?.gear?.naturalCrit}:null;m.kaltsitRewardOwner201=p;try{m.damage(u,v,n,false,!!S(p).r,slot);}finally{m.basicItem160=old;m.kaltsitRewardOwner201=reward;m.critContext1517=crit;}const hit=m.events.find(e=>e.id>at&&e.type==='hit'&&e.from===u.id&&e.to===v.id&&(e.n>0||e.absorbed171>0));if(hit||v.hp<before){if(v.team!=='N'){u.revealed||(u.revealed={});u.revealed[v.team]=Math.max(u.revealed[v.team]||0,m.t+1.5);u.brushRevealedUntil=Math.max(u.brushRevealedUntil||0,m.t+1.5);}if(S(p).r&&v.kind==='hero')S(p).r.contributions[v.id]=m.t;eid(m,p,'petHit',{to:v.id,target:v.id,slot,trueDamage:!!S(p).r,impactX:v.x,impactZ:v.z,attackId:S(p).serial},u);return true;}if(r&&v.kind==='hero'){if(prior==null)delete r.contributions[v.id];else r.contributions[v.id]=prior;}return false;}
 function endR(m,p,reason){const s=S(p),r=s.r;if(!r)return;s.r=null;const u=body(m,p);eid(m,p,'rEnd',{reason,success:!!r.success},u||p);if(u){statsPet(m,p,u);if(reason==='expired'&&!r.success){u.hp=Math.max(0,u.hp-u.maxHp*V.r.penaltyHealthFraction);if(u.hp<=0)remove(m,p,'meltdown-penalty',true);}}}
 P.skill=function(p,i,q,...a){if(!is(p))return O.skill.call(this,p,i,q,...a);if(!Number.isInteger(i)||i<0||i>2||blocked(this,p)||this.result)return false;const s=S(p),u=body(this,p),r=rank(p,i),cfg=[V.q,V.e,V.r][i],mode=q?.kaltsitMode||'tap';if(!r||p.skillCd[i]>EPS||p.mp<cfg.mana||!['tap','deploy','recall'].includes(mode)||i>0&&!u||i===2&&s.r)return false;if(i<2&&mode!=='tap'&&(!u||s.dash||mode==='deploy'&&!legalPoint(this,p,q)||D(u,mode==='recall'?formation(this,p):q)>V.pet.dashMaxDistance+EPS))return false;
  const priorMana=p.mp,priorCd=p.skillCd[i];if(this.kaltsitSkillCan201&&!this.kaltsitSkillCan201(p,cfg.mana))return false;p.mp-=cfg.mana;p.skillCd[i]=cd(p,cfg.cd[r-1]);this.cancelRecall(p,'施法');s.heal=null;
  if(i===0){s.qUntil=this.t+cfg.duration;s.qRank=r;this.stats(p);eid(this,p,'qStart',{duration:cfg.duration,rank:r},u||p);if(u&&mode!=='tap')beginDash(this,p,u,mode,q,0,r);}
  if(i===1){const target=this.units.find(v=>v.id===u.target&&validEnemy(this,p,v,u,V.pet.range)),aim=q?.kaltsitAim201&&point(q)?q:target,dir=aim&&D(u,aim)>.01?{x:(aim.x-u.x)/D(u,aim),z:(aim.z-u.z)/D(u,aim)}:u.attackDir201||{x:0,z:u.face||1};eid(this,p,'eCast',{mode,rank:r,dirX:dir.x,dirZ:dir.z},u);if(mode==='tap'){for(const v of this.units.slice())if(validEnemy(this,p,v,u,cfg.coneRange)){const d=D(u,v)||1;if(((v.x-u.x)*dir.x+(v.z-u.z)*dir.z)/d>=Math.cos(cfg.coneAngle*Math.PI/360)-EPS)packet(this,p,u,v,cfg.damage[r-1]+cfg.damageAP*u.ap,1);}}else beginDash(this,p,u,mode,q,1,r);}
  if(i===2){s.r={serial:++s.serial,start:this.t,end:this.t+cfg.duration,rank:r,initial:cfg.power[r-1],contributions:{},success:false};statsPet(this,p,u);eid(this,p,'rStart',{duration:cfg.duration,power:cfg.power[r-1]},u);}this.kaltsitSkillEffects201?.(p,i,priorMana,priorCd);return true;
 };
 function healTarget(m,p,id){const u=m.units.find(u=>u.id===id);return u?.alive&&u.team===p.team&&(u.kind==='hero'||pet(u)&&owner(m,u)===p)&&u.hp<u.maxHp-EPS&&D(p,u)<=V.doctor.range+EPS&&m.visible(p.team,u)&&m.clearLine23(p,u)?u:null;}
 function chooseHeal(m,p){const s=S(p);let u=s.healOrder&&healTarget(m,p,s.healOrder.target);if(u)return u;s.healOrder=null;u=body(m,p);if(u&&healTarget(m,p,u.id))return u;return m.players.filter(u=>u!==p&&healTarget(m,p,u.id)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||D(a,p)-D(b,p))[0]||healTarget(m,p,p.id);}
 function healStart(m,p,u){if(control(m,p)||p.cd>EPS||p.disarm23>0||!healTarget(m,p,u?.id))return false;const s=S(p),timing=m.attackTiming194?.(p),windup=V.doctor.windup+(timing?.windupMs||0)/1000;s.heal={seq:++s.serial,life:s.life,target:u.id,launch:m.t+windup,windup};p.cd=p.atkCd;p.anim='attack';p.animUntil=m.t+Math.max(windup,.4);eid(m,p,'healStart',{to:u.id,target:u.id,windup,attackId:s.heal.seq});return true;}
 P.attack=function(p,u,...a){if(is(p)){const v=healTarget(this,p,u?.id);return v?healStart(this,p,v):false;}if(pet(real(p)))return false;return O.attack.call(this,p,u,...a);};
 P.intent=function(id,c,...a){const p=this.players.find(u=>u.id===id);if(!is(p))return O.intent.call(this,id,c,...a);if(p.bot||!p.alive||this.result||!c)return false;const s=S(p);if(c.type==='kaltsitCommand201')return order(this,p,c.action,c.p);if(c.type==='attack'){const id=c.target199??c.target,u=this.units.find(u=>u.id===id);if(c.kaltsitHeal201&&u?.team!==p.team||c.kaltsitPetOrder201&&u?.team===p.team)return false;if(u?.team===p.team){if(!healTarget(this,p,id))return false;s.healOrder={target:id};p.target=null;p.autoAttackChase200=null;p.explicitAttack194=null;return p.cd>EPS||healStart(this,p,u);}if(validEnemy(this,p,u,p,V.doctor.range)){s.petOrder=u.id;s.healOrder=null;return true;}return false;}if(['moveTo','recall','summon'].includes(c.type)||c.type==='move'&&Math.hypot(Number(c.x)||0,Number(c.z)||0)>.05){s.heal=null;s.healOrder=null;}return O.intent.call(this,id,c,...a);};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false,...a){p=real(p);u=real(u);if(pet(p)&&!owner(this,p))return;if(pet(u)&&u.kaltsitRemoved201)return;const s=is(u)?S(u):null,b=s&&body(this,u),redirect=s&&b&&s.mode==='follow'&&D(u,b)<=V.doctor.followShareRange+EPS&&p?.team!==u.team&&p!==u&&this.fountainPulseTarget199!==u.id&&!this.kaltsitRedirect201;if(redirect){const old=this.kaltsitRedirect201,depth=this.itemProcDepth160;this.kaltsitRedirect201=true;this.itemProcDepth160=(depth||0)+1;try{this.damage(p,b,n*V.doctor.followDamageShare,magic,trueDmg,slot,fixed,...a);}finally{this.kaltsitRedirect201=old;this.itemProcDepth160=depth;}n*=1-V.doctor.followDamageShare;}
  if(s&&s.qUntil>this.t&&!magic&&!trueDmg)n*=1-V.q.ownerPhysicalReduction[s.qRank-1];const deathViewers=pet(u)&&u.alive?['A','E'].filter(team=>this.visible(team,u)):null,hp=u?.hp,was=u?.alive,assist=u?.kind==='hero'?{...u.damageBy}:null;let out=O.damage.call(this,p,u,n,magic,trueDmg,slot,fixed,...a);if(was&&!u.alive){if(pet(u)){const own=owner(this,u);if(own)remove(this,own,'defeated',true,deathViewers);}if(is(u)){S(u).life++;remove(this,u,'owner-death',false);S(u).wasAlive=false;S(u).heal=null;S(u).qUntil=0;}if(u.kind==='hero')for(const h of this.players.filter(is)){const r=S(h).r;if(r&&r.contributions[u.id]!=null&&this.t-r.contributions[u.id]<=V.r.takedownWindow&&(u.deathCredit170?.killer===h.id||this.t-(assist?.[h.id]??-Infinity)<=V.r.takedownWindow))r.success=true;}}
  return out;
 };
 function dashTick(m,p,u,dt){const s=S(p),d=s.dash;if(!d)return;if(control(m,u)){s.dash=null;eid(m,p,'dashEnd',{reason:'control'},u);return;}const from=pos(u),len=D(u,d.to),travel=Math.min(len,V.pet.dashSpeed*dt),to=len>EPS?{x:u.x+(d.to.x-u.x)/len*travel,z:u.z+(d.to.z-u.z)/len*travel}:pos(u);if(!m.nav.walkLine24(from,to)||!m.nav.walkClear24(to.x,to.z)){s.dash=null;eid(m,p,'dashEnd',{reason:'wall'},u);return;}u.x=to.x;u.z=to.z;u.anim='move';if(Math.abs(to.z-from.z)>.01)u.face=to.z>=from.z?1:-1;const dx=to.x-from.x,dz=to.z-from.z,l2=dx*dx+dz*dz;for(const v of m.units.slice()){if(!v.alive||v.team===p.team||d.hit.has(v.id)||v.chess23||!m.visible(p.team,v)||!m.clearLine23(u,v))continue;const t=l2?cl(((v.x-from.x)*dx+(v.z-from.z)*dz)/l2,0,1):0,near={x:from.x+dx*t,z:from.z+dz*t};if(D(near,v)>V[d.slot?'e':'q'].pathRadius+(v.kind==='hero'?1.35:v.kind==='minion'?(v.bodyRadius189||1.9):V.pet.hurtRadius))continue;d.hit.add(v.id);const n=d.slot===0?V.q.damageArmor*u.armor+V.q.damageAP*u.ap:V.e.dashDamage[d.rank-1]+V.e.dashAP*u.ap;if(packet(m,p,u,v,n,d.slot)&&d.slot===0&&!['base','tower'].includes(v.kind)){const lev=Math.max(0,p.level-1),extra=Math.max(0,(s.raw?.maxHp||0)-(V.base.hp+V.base.hpPer*lev)),duration=V.q.knockDuration+Math.min(V.q.maximumBonusKnock,Math.floor(extra/V.q.bonusHealthStep)*V.q.knockPerStep),n=Math.hypot(dx,dz)||1,knock={x:v.x+dx/n*V.q.knockDistance,z:v.z+dz/n*V.q.knockDistance};m.withHeroSource170(p,()=>m.control23(v,'stun',duration));if(m.nav.walkLine24(v,knock)&&m.nav.walkClear24(knock.x,knock.z)){v.x=knock.x;v.z=knock.z;}}eid(m,p,'dashHit',{to:v.id,slot:d.slot,castId:d.serial,impactX:v.x,impactZ:v.z},u);}
  if(len<=travel+EPS){s.dash=null;s.mode=d.mode==='recall'?'follow':'deployed';u.petMode=s.mode;u.anchor201=s.mode==='deployed'?pos(d.to):null;eid(m,p,'dashEnd',{mode:s.mode,reason:'arrived',castId:d.serial},u);}
 }
 function movePet(m,p,u,dt){const s=S(p);if(s.dash){dashTick(m,p,u,dt);return;}if(control(m,u)||u.root23>0)return;const goal=s.mode==='follow'?formation(m,p):u.anchor201;if(!goal||D(u,goal)<.2)return;if(s.petAttack&&m.t<s.petAttack.launch)return;m.navigate(u,goal,dt);}
 function attackPet(m,p,u){const s=S(p);if(control(m,u)||u.disarm23>0||s.dash||u.cd>EPS||s.petAttack)return;let target=m.units.find(v=>v.id===s.petOrder&&validEnemy(m,p,v,u,V.pet.range));if(!target)target=m.units.filter(v=>validEnemy(m,p,v,u,V.pet.range)).sort((a,b)=>({hero:0,minion:1,camp:2,crab:2,tower:3,base:3}[a.kind]??2)-({hero:0,minion:1,camp:2,crab:2,tower:3,base:3}[b.kind]??2)||D(a,u)-D(b,u)||String(a.id).localeCompare(String(b.id)))[0];if(!target)return;const windup=s.r?(V.pet.meltdownWindup||.42):V.pet.windup;s.petAttack={serial:++s.serial,target:target.id,life:s.life,generation:s.generation,launch:m.t+windup,gear:m.kaltsitBasicGear201?.(view(m,u))};u.cd=u.atkCd;u.anim='attack';u.animUntil=m.t+Math.max(windup,.45);u.target=target.id;{const d=D(u,target)||1;u.attackDir201={x:(target.x-u.x)/d,z:(target.z-u.z)/d};}if(Math.abs(target.z-u.z)>.01)u.face=target.z>=u.z?1:-1;eid(m,p,'petAttack',{to:target.id,target:target.id,windup,attackId:s.petAttack.serial,meltdown:!!s.r,anim:s.r?'Skill_2':'Attack'},u);}
 function fountain(m,p,u,dt){const team=p.team==='A'?'E':'A',base=m.units.find(v=>v.kind==='base'&&v.team===team&&v.alive),r=module.exports.CombatFeedback194.fountain;if(!base)return;const inside=FOUNTAIN18.contains(m.map,team,u);let g=u.kaltsitFountain201;if(!inside){if(g){g.inside=false;if(m.t-g.lastInside>r.retainHeat)delete u.kaltsitFountain201;}return;}if(!g||m.t-g.lastInside>r.retainHeat)g=u.kaltsitFountain201={stack:0,nextAt:m.t+r.initialDelay,lastInside:m.t,inside:true};if(!g.inside){g.nextAt=Math.max(m.t+r.initialDelay,g.nextAt);g.inside=true;}g.lastInside=m.t;u.revealed||(u.revealed={});u.revealed[team]=Math.max(u.revealed[team]||0,m.t+1);if(m.t+EPS<g.nextAt)return;g.nextAt=m.t+r.interval;const ratio=Math.min(r.maxRatio,r.initialRatio+g.stack*r.ratioStep),hp=u.hp;m.fountainPulse199(base,u,r.flat+u.maxHp*ratio);m.emit({type:'fountainGuard194',from:base.id,to:u.id,team,x:u.x,z:u.z,stack:g.stack,ratio,actualDamage:Math.max(0,hp-u.hp)});g.stack=Math.min(g.stack+1,Math.ceil((r.maxRatio-r.initialRatio)/r.ratioStep));}
 P.tick=function(dt=.05,...a){const before=this.t,paused=[];for(const p of this.players.filter(is)){const s=S(p);if(p.alive&&!s.initialized)spawn(this,p);if(p.alive&&!s.wasAlive){s.life++;s.wasAlive=true;s.initialized=false;spawn(this,p);}if(!body(this,p)){paused.push([p,p.skillCd[1],p.skillCd[2]]);}s.petAttack&&control(this,body(this,p))&&(s.petAttack=null);if(s.heal&&control(this,p))s.heal=null;}
  const out=O.tick.call(this,dt,...a),step=this.t-before;if(step<=0)return out;for(const[p,e,r]of paused){p.skillCd[1]=e;p.skillCd[2]=r;}for(const p of this.players.filter(is)){const s=S(p);if(!p.alive){if(s.wasAlive){s.life++;remove(this,p,'owner-death',false);s.wasAlive=false;s.heal=null;}continue;}if(s.mode==='dead'&&s.rebuildAt>0&&this.t>=s.rebuildAt-EPS)spawn(this,p);let u=body(this,p);if(s.qUntil&&s.qUntil<=this.t+EPS){s.qUntil=0;this.stats(p);eid(this,p,'qEnd');}if(s.r&&this.t>=s.r.end-EPS)endR(this,p,'expired');u=body(this,p);if(u){for(const k of ['silence23','disarm23','suppress23','fear23','taunt23'])u[k]=Math.max(0,(u[k]||0)-step);for(const[k,b]of Object.entries(u.buffs||{}))if(!b.permanent&&Number.isFinite(b.t)){b.t-=step;if(b.t<=0){delete u.buffs[k];if(k==='shield')u.shield=0;}}if(FOUNTAIN18.contains(this.map,p.team,u))this.heal(u,u.maxHp*.18*step,u,'fountain');}
   if(s.heal&&this.t>=s.heal.launch-EPS){const h=s.heal;s.heal=null;const v=healTarget(this,p,h.target);if(h.life===s.life&&v&&!control(this,p)){const amount=(V.doctor.healBase+V.doctor.healPerLevel*Math.max(0,p.level-1)+V.doctor.healAP*p.ap)*(v===u&&s.mode==='follow'?V.doctor.followingPetHealMultiplier:1),n=this.heal(v,amount,p,'ability');if(n>0)eid(this,p,'healHit',{to:v.id,target:v.id,n,impactX:v.x,impactZ:v.z,attackId:h.seq});}}
   if(!s.heal&&p.cd<=EPS){const v=chooseHeal(this,p);if(v)healStart(this,p,v);}if(!u)continue;statsPet(this,p,u);fountain(this,p,u,step);if(!u.alive)continue;movePet(this,p,u,step);if(s.petAttack&&this.t>=s.petAttack.launch-EPS){const attack=s.petAttack;s.petAttack=null;const v=this.units.find(v=>v.id===attack.target);if(attack.life===s.life&&attack.generation===s.generation&&!control(this,u)&&validEnemy(this,p,v,u,V.pet.range))packet(this,p,u,v,u.ad,null,attack);}attackPet(this,p,u);if(!s.heal&&p.cd<=EPS){const v=chooseHeal(this,p);if(v)healStart(this,p,v);}
  }this.units=this.units.filter(u=>!pet(u)||u.alive&&!u.kaltsitRemoved201||this.t-(u.kaltsitRemovedAt201||0)<1.3);for(const[id,v]of this.kaltsitDeathViews201||[])if(this.t-v.time>=1.3)this.kaltsitDeathViews201.delete(id);return out;
 };
 P.ai=function(p,dt,...a){if(!is(p))return O.ai.call(this,p,dt,...a);if(!p.alive||blocked(this,p))return;const s=S(p),u=body(this,p),foes=u?this.units.filter(v=>validEnemy(this,p,v,u,V.pet.range)):[],ally=chooseHeal(this,p),enemy=this.units.filter(v=>validEnemy(this,p,v,p,V.doctor.range)&&['hero','minion','camp','crab'].includes(v.kind)).sort((a,b)=>(a.kind==='hero'?0:1)-(b.kind==='hero'?0:1)||D(p,a)-D(p,b))[0];if(u&&enemy&&p.hp/p.maxHp>=.22&&this.t>=(s.aiOrderAt||0)&&(!u.anchor201||D(u.anchor201,enemy)>2)){const distance=D(p,enemy)||1,dest=this.nav.resolve(enemy.x+(p.x-enemy.x)/distance*1.5,enemy.z+(p.z-enemy.z)/distance*1.5);if(legalPoint(this,p,dest)&&order(this,p,'deploy',dest)){s.aiOrderAt=this.t+.5;s.petOrder=enemy.id;}}if(ally&&!s.heal&&p.cd<=EPS)healStart(this,p,ally);if(u&&foes.length){if(u.hp/u.maxHp<.65||p.hp/p.maxHp<.6)this.skill(p,0,{kaltsitMode:'tap'});this.skill(p,1,{...foes[0],kaltsitMode:'tap',kaltsitAim201:true});if(foes.some(v=>v.kind==='hero')&&u.hp/u.maxHp>.35)this.skill(p,2,{kaltsitMode:'tap'});}if(p.hp/p.maxHp<.22){s.mode='follow';u&&(u.petMode='follow');const f=FOUNTAIN18.center(this.map,p.team);this.navigate(p,f,dt);return;}const friend=this.players.filter(v=>v!==p&&v.team===p.team&&v.alive&&D(p,v)<30).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(friend&&D(p,friend)>V.doctor.range*.65)this.navigate(p,friend,dt);else if(!friend)O.ai.call(this,p,dt,...a);};
 P.visionSources=function(team){return O.visionSources.call(this,team).concat(this.units.filter(u=>pet(u)&&u.alive&&u.team===team&&owner(this,u)?.alive).map(u=>({x:u.x,z:u.z,r:V.pet.visionRadius,kind:'kaltsitPet201',detectR:0})));};
 // Structures sit inside their own terrain footprints. Use the same target
 // validity/range/fog rules as other units, without a pet-only terrain ray.
 P.structureTargetValid154=function(p,u,...a){if(pet(u)&&!owner(this,u))return false;return O.structureTargetValid154.call(this,p,u,...a);};
 P.emit=function(e){const out=O.emit.call(this,e);if(e?.type==='heroKill36')for(const p of this.players.filter(is)){const r=S(p).r;if(r&&this.players.some(h=>h.id===e.from&&h.team===p.team)&&r.contributions[e.to]!=null&&this.t-r.contributions[e.to]<=V.r.takedownWindow)r.success=true;}return out;};
 P.snapshot=function(...a){const out=O.snapshot.apply(this,a),visible=new Set(out.units.map(u=>u.id)),team=a[0];for(const row of out.units){const u=this.units.find(v=>v.id===row.id);if(is(u)){const s=u.kaltsit201;if(!s)continue;const v=this.units.find(v=>v.id===s.petId&&v.alive);row.kaltsit201={version:201,life:s.life,petId:v&&visible.has(v.id)?v.id:null,petMode:s.mode,rebuildRemaining:Math.max(0,s.rebuildAt-this.t),qRemaining:Math.max(0,s.qUntil-this.t),rRemaining:s.r?Math.max(0,s.r.end-this.t):0,rPower:s.r?Math.max(0,s.r.initial-Math.floor(this.t-s.r.start)*V.r.decayPerSecond):0,qCanCast:rank(u,0)>0&&u.skillCd[0]<=EPS,eCanCast:!!v&&rank(u,1)>0&&u.skillCd[1]<=EPS,rCanCast:!!v&&!s.r&&rank(u,2)>0&&u.skillCd[2]<=EPS};}if(pet(u)){Object.assign(row,{kaltsitPet201:true,role:'kaltsit-mon3tr',owner:visible.has(u.owner)?u.owner:null,ownerLife201:u.ownerLife201,petGeneration201:u.petGeneration201,petMode:u.petMode,hurtRadius201:V.pet.hurtRadius,rRemaining:u.rRemaining201,qRemaining:u.qRemaining201,as:u.as,atkCd:u.atkCd,ap:u.ap});if(row.target&&!visible.has(row.target))delete row.target;}}
  const deathVisible=e=>{if(e.type!=='kaltsit201'||e.action!=='petDeath'||this.t-e.time>=1.2)return false;const v=this.kaltsitDeathViews201?.get(e.id);return !!v&&(!team||v.teams.includes(team));};for(const e of this.events)if(deathVisible(e)&&!out.events.some(v=>v.id===e.id))out.events.push({...e});out.events=out.events.filter(e=>e.type!=='kaltsit201'||(e.action==='petDeath'?deathVisible(e):(!e.owner||visible.has(e.owner)||visible.has(e.actor))&&(!e.to||visible.has(e.to)))).map(e=>e.type==='kaltsit201'?{...e,...(deathVisible(e)?{visiblePetDeath201:true}:{}),...(!visible.has(e.owner)?{owner:null}:{}),...(!visible.has(e.target)?{target:undefined}:{} )}:e);return out;
 };
 P.kaltsitState201=function(p){return S(p);};P.kaltsitPet201=function(p){return body(this,p);};P.kaltsitSpawn201=function(p){return spawn(this,p);};
})(Match,{
  "version": 201,
  "hero": "kaltsit",
  "name": "凯尔希",
  "design": "Latest submitted doctor + following/deployed Mon3tr design; Q/E adapted to five ranks by user approval",
  "units": {
    "yardsPerWorldUnit": 50
  },
  "base": {
    "hp": 1260,
    "hpPer": 100,
    "ad": 60,
    "adPer": 3.3,
    "armor": 36,
    "armorPer": 3.6,
    "mr": 32,
    "mrPer": 1.25,
    "as": 0.72,
    "asPer": 0.018,
    "mp": 420,
    "mpPer": 45,
    "mpRegen": 9,
    "range": 10.5
  },
  "doctor": {
    "range": 10.5,
    "healBase": 18,
    "healPerLevel": 2,
    "healAP": 0.35,
    "followingPetHealMultiplier": 0.5,
    "windup": 0.24,
    "aliveStatFraction": 0.4,
    "absentStatFraction": 0.6,
    "followDamageShare": 0.7,
    "followShareRange": 7
  },
  "pet": {
    "range": 4.5,
    "healthFraction": 0.8,
    "bonusADFraction": 0.8,
    "attackBase": 40,
    "attackAt18": 80,
    "attackAP": 0.3,
    "attackSpeedFraction": 0.8,
    "minimumAS": 0.35,
    "armorBase": 8,
    "armorPerLevel": 0.8,
    "mrBase": 8,
    "mrPerLevel": 0.6,
    "nearResistFraction": 0.8,
    "followDistance": 6.5,
    "respawn": 30,
    "hurtRadius": 1.35,
    "windup": 0.24,
    "visionRadius": 8,
    "deployRange": 10.5,
    "dashMaxDistance": 21,
    "dashSpeed": 26,
    "minionBlocking": false,
    "meltdownWindup": 0.42,
    "followDirection": {
      "x": 0.7071067811865476,
      "z": -0.7071067811865476
    }
  },
  "reconstruct": {
    "radius": 5.5,
    "damageBase": 40,
    "damageAt18": 100,
    "damageAP": 0.4,
    "stunBase": 0.4,
    "stunAt18": 1,
    "bonusHealthStep": 300,
    "stunPerStep": 0.1,
    "maximumBonusStun": 1
  },
  "q": {
    "name": "指令：结构加固",
    "cd": [
      15,
      13.75,
      12.5,
      11.25,
      10
    ],
    "mana": 50,
    "duration": 4,
    "armor": [
      12,
      17,
      22,
      27,
      32
    ],
    "ownerPhysicalReduction": [
      0.05,
      0.1125,
      0.175,
      0.2375,
      0.3
    ],
    "damageArmor": 0.5,
    "damageAP": 0.4,
    "pathRadius": 1.25,
    "knockDuration": 0.5,
    "bonusHealthStep": 300,
    "knockPerStep": 0.1,
    "maximumBonusKnock": 0.5,
    "knockDistance": 2.5
  },
  "e": {
    "name": "指令：战术协同",
    "cd": [
      7,
      6.25,
      5.5,
      4.75,
      4
    ],
    "mana": 45,
    "coneRange": 4.5,
    "coneAngle": 120,
    "damage": [
      30,
      52,
      75,
      98,
      120
    ],
    "damageAP": 0.5,
    "dashDamage": [
      25,
      44,
      63,
      82,
      100
    ],
    "dashAP": 0.4,
    "pathRadius": 1.25
  },
  "r": {
    "name": "指令：熔毁",
    "cd": [
      80,
      60,
      40
    ],
    "mana": 100,
    "duration": 20,
    "power": [
      0.2,
      0.25,
      0.3
    ],
    "decayPerSecond": 0.01,
    "penaltyHealthFraction": 0.5,
    "takedownWindow": 10
  },
  "contract": {
    "latestVersionOnly": "No W heal charges, summon self-detonation E, R1.5xHP or owner40% backlash from the earlier alternative designs",
    "skills": "Q/E five ranks, R three; skill i0/i1 with p.kaltsitMode tap/deploy/recall; R i2 self cast",
    "command": "type kaltsitCommand201, action deploy or recall, point for deploy; public server validates owned hero and endpoints",
    "doctorAttack": "attack with target199 and kaltsitHeal201 for friendly hero or own pet. Ordinary attacks never damage enemies. Explicit ally healing overrides automatic pet preference until target becomes invalid/full. Empty automatic choice prefers injured own pet, then injured nearby ally, then self.",
    "deployment": "Ordinary deploy/recall walks along navigable terrain and preserves HP. Q/E paid commands dash along a wall-checked straight segment, at most21 units, to a point within10.5 of the owner. No free teleport, wall crossing or HP reset.",
    "petTargeting": "Deployed pet holds its anchor, attacks visible in-range hero > minion > neutral > structure. Follow mode follows the owner and attacks nearby targets. Explicit enemy attack order controls the pet but does not make the doctor damage enemies.",
    "stats": "Owner unsplit HP/armor/MR are multiplied by0.4 while pet alive and0.6 while absent. Only actual state transitions preserve current HP ratio. Pet has0.8 unsplit maxHP, attack40..80+0.3 ownerAP+0.8 bonusAD,0.8 ownerAS; near bonus resist is0.8 unsplit owner resist plus its small base, removed beyond heal range. Extra HP for stun scaling excludes the owner's natural base HP.",
    "followProtection": "Within3.5 in follow mode,70% incoming enemy damage is redirected through the pet's actual mitigation. Fountain damage/self-cost bypass this. A deployed pet does not redirect. Avoid damage/reflection recursion or duplicate rewards.",
    "equipment": "Inherit equipment effects at full coefficient with one logical owner and shared proc cooldowns; isolate actual recipient HP/shield state. Never insert a fake hero/player or duplicate active equipment. Preserve damage actor as actual pet and reward/assist owner as doctor.",
    "death": "Pet defeat triggers one true-damage reconstruct burst and30s reconstruction; owner death silently removes pet and cancels pending generation commands. No free gold/XP or champion KDA for killing the pet. Q cooldown runs when pet absent; E/R pause and reject while absent.",
    "ultimate": "Only pet AD/AP and pet attacks/Q/E damage are empowered/converted to true damage. Doctor continues healing. Power loses one percentage point per elapsed second. A hero takedown counts only if this pet actually damaged that hero during current R and within the normal10s assist window. Otherwise pet loses50% maxHP at expiry, bypassing shields; this can defeat pet. No owner stun/health penalty.",
    "snapshot": "unit.kaltsit201 for doctor status, unit.kaltsitPet201 for visible pet state; hide owner IDs/targets/coordinates when corresponding units are not visible. Snapshot/renderer must not spawn or mutate simulation.",
    "events": "type kaltsit201 with action, owner, actor, actor generation, x/z; actor pet for pet effects. Planned actions healStart/healHit/petSpawn/petAttack/petHit/petDeath/petEnd/order/dashStart/dashHit/dashEnd/qStart/qEnd/eCast/rStart/rEnd. Heal impacts and pet damage are authoritative.",
    "inputs": "Retain standard Q/E/R and equipment active slot. Mobile long-hold attack chooses deploy; double joystick or explicit compact recall control recalls. PC double right-click self or compact recall control recalls; ordinary right-click movement remains unaffected. No header/large head-up status panel.",
    "formation": "Original doctor/pet proportions are preserved. Following/recall uses actual nav-resolved side formation at 6.5 world units along normalized (1,-1), within 10.5 heal range; shared damage applies within7. Do not hide model overlap with a visual-only offset."
  }
}
);
/* KALTSIT201_CORE_END */
