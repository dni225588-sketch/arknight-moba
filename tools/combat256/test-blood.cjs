'use strict';
// node tools/combat256/test-blood.cjs <candidate game directory>
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {browserCoreRange}=require('../add-theresis.cjs'),W=require('../workflow.cjs');
const game=path.resolve(process.argv[2]);
const read=f=>fs.readFileSync(path.join(game,f),'utf8');
const cfg=JSON.parse(read('lan-config.json')),core=read('lan-core.cjs');
const rt=read(read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1]);
const {bodyStart,bodyEnd}=browserCoreRange(rt),embedded=rt.slice(bodyStart,bodyEnd);
const spec=JSON.parse(rt.split('const DUKE_SPEC234=')[1].split(',DUKE_ART234=')[0]);
assert.deepEqual(spec,cfg.heroes.duke234);
assert.deepEqual([spec.base.mp,spec.base.mpPer,spec.base.mpRegen,spec.bloodRegenRatio],[100,4,0,.025]);
assert.match(spec.desc,/每升1级上限和当前值各增加4，18级上限168。每秒恢复上限的2.5%/);
assert.deepEqual(spec.skills.map(s=>s.blood),[[18,19,20,21,22],[14,15,16,17,18],[55,60,65]]);
for(const s of spec.skills)assert(s.desc.includes('消耗'+s.blood.join('/')+'血液'));
assert(spec.skills[1].desc.includes('无血珀时额外消耗10血液'));
assert.equal(spec.skills[1].forceBlood,10);

function checkHud() {
 // Run the actual cost lookup and meter update with a deterministic snapshot.
 const hud=rt.split('/* DUKE_HUD234_CLIENT_BEGIN */')[1].split('/* DUKE_HUD234_CLIENT_END */')[0];
 const costSource=hud.slice(hud.indexOf('const forceSummon='),hud.indexOf('const cdRanks='));
 const meter=hud.slice(hud.indexOf('const guard=s.guardRemaining'),hud.indexOf('if(MOBILE149O.enabled){',hud.indexOf('const guard=s.guardRemaining'))).trim();
 assert(meter.endsWith('}'));
 const apply=new Function('spec','LAN','skillLv','tacticalUI','tacticalText',
   'const own=()=>LAN.me.duke234,s=own();'+costSource+meter.slice(0,-1));
 const ui={mp:{},mpFill:{style:{}},slots:[0,1,2].map(()=>({cost:{}}))};
 const LAN={me:{id:'D',x:0,z:0,duke234:{blood:84,maxBlood:168}},snapshot:{units:[]}};
 const paint=()=>apply(spec,LAN,[5,5,3],ui,(el,t)=>el.text=String(t));
 paint();assert.match(ui.mp.text,/血液 84 \/ 168.*免死就绪/);
 assert.equal(ui.mpFill.style.width,'50%');assert.deepEqual(ui.slots.map(v=>v.cost.text),['22','28','65']);
 LAN.snapshot.units.push({kind:'amber234',ownerId:'D',x:0,z:1,alive:true});
 LAN.me.duke234.blood=168;paint();
 assert.equal(ui.slots[1].cost.text,'18');assert.equal(ui.mpFill.style.width,'100%');
 return {full:ui.mp.text,halfWidth:'50%',forceCost:28,conversionCost:18};
}
const close=(n,want)=>assert(Math.abs(n-want)<1e-7,n+' != '+want);
function scene(C,level=1,trial=false) {
 const m=new C.Match(trial?C.DukeTrial234.createConfig(cfg):{...cfg,dukeTrialUnlocked:true},trial?[
  {id:'local23',name:'博士',hero:'ulpian',team:'A',bot:false},
  {id:'D',name:'AI',hero:'duke234',team:'E',bot:true}
 ]:[{id:'D',hero:'duke234',team:'A'},{id:'foe',hero:'eyja',team:'E'}],{fillAI:false});
 const p=m.players.find(v=>v.id==='D'),u=m.players.find(v=>v!==p);
 assert.equal(p.maxMp,100);assert.equal(p.mp,100);
 m.nav=new C.Navigator([],84);m.wave=9999;m.t=60;m.units=m.players.slice();
 for(const h of [p,u]){Object.assign(h,{x:h===p?0:40,z:0,level:h===p?level:1,skillLv:[5,5,3],skillCd:[0,0,0],target:null,items:[],input:{x:0,z:0}});m.stats(h);h.hp=h.maxHp;h.mp=h.maxMp;}
 const tick=n=>{for(let i=0;i<n;i++)m.tick(.05);};
 const cast=i=>m.intent(p.id,{type:'skill',i,p:{x:i===2?u.x:p.x,z:0}});
 const row=()=>m.snapshot(p.team).units.find(v=>v.id===p.id);
 return {m,p,u,tick,cast,row};
}

function suite(code) {
 const mod={exports:{}};new Function('module','exports','require',code)(mod,mod.exports,require);
 const C=mod.exports,result={growth:[]};
 {
  const {m,p,tick,row}=scene(C);
  for(let lv=1;lv<=18;lv++){
   p.level=lv;m.stats(p);const cap=100+4*(lv-1);assert.equal(p.maxMp,cap);
   p.mp=0;tick(20);close(p.mp,cap*.025);
   const r=row();assert.equal(r.duke234.maxBlood,cap);assert.equal(r.maxMp,cap);
   close(r.duke234.blood,p.mp);close(r.mp,p.mp);
   result.growth.push([lv,cap,+p.mp.toFixed(1)]);
  }
  tick(780);assert.equal(p.mp,168);tick(3);assert.equal(p.mp,168);
  p.mp=111;m.stats(p);m.stats(p);assert.equal(p.mp,111);
 }
 {
  const {m,p,u}=scene(C);u.x=2;p.mp=30;p.xp=279;
  m.damage(p,u,99999,true,true);
  assert(!u.alive&&p.level>1);assert.equal(p.mp,30+35+4*(p.level-1));
  result.killAndLevel=[p.level,p.mp,p.maxMp];
  p.xp=1e6;m.levelUp(p);assert.equal(p.level,18);assert.equal(p.mp,133);
  m.dukeDeath234({kind:'camp',team:'N',epic163:'baron',x:40,z:0},p);
  assert.equal(p.mp,168);m.levelUp(p);assert.equal(p.mp,168);
 }
 {
  const {m,p}=scene(C,18);
  for(const [kind,epic163,amount] of [['camp','dragon',60],['camp','baron',60],['hero',null,35],['minion',null,5],['camp',null,3]]){
   p.mp=105;m.dukeDeath234({kind,epic163,x:40,z:0,team:'E'},p);assert.equal(p.mp,105+amount);
  }
  p.mp=122;m.dukeDeath234({kind:'hero',team:'E',x:40,z:0,damageBy:{D:m.t}},{team:'A'});assert.equal(p.mp,142);
 }
 {
  const {p,m,u,cast}=scene(C,18);u.x=16;u.hp=1;
  const hp=p.hp;result.combo=[];
  for(const i of [0,1,1,2]){assert(cast(i));result.combo.push(p.mp);m.t+=.2;}
  assert.deepEqual(result.combo,[146,118,90,25]);assert.equal(p.hp,hp);
 }
 for(let r=1;r<=5;r++){
  const {p,m,u,cast}=scene(C,18);p.skillLv=[r,r,Math.min(3,r)];u.x=16;u.hp=1;
  assert(cast(0));assert.equal(p.mp,168-(17+r));m.t+=.2;
  const before=p.mp;assert(cast(1));assert.equal(p.mp,before-(13+r)-10);
  const beforeR=p.mp;m.t+=.2;assert(cast(2));assert.equal(p.mp,beforeR-50-5*Math.min(3,r));
 }
 {
  const {p,m,u,cast}=scene(C,18);p.mp=120;
  m.dukeDeath234({kind:'minion',x:-1,z:0,team:'E'},p);assert.equal(p.mp,125);
  assert(cast(1));assert.equal(p.mp,107);
  const pet=m.bloodCourt234.pets.find(v=>v.kind==='spawn234');
  m.damage(u,pet,99999,true,true);assert(!pet.alive);assert.equal(p.mp,111);
 }
 {
  const {p,m,u,tick,cast}=scene(C,18);p.mp=0;p.hp=1;
  assert(!cast(0));assert.equal(p.hp,1);assert.equal(p.skillCd[0],0);
  p.hp=p.maxHp;assert(cast(0));assert.equal(p.hp,p.maxHp-Math.ceil(22*.005*p.maxHp));assert.equal(p.mp,0);
  p.mp=20;m.damage(u,p,99999,true,true);assert(p.alive);assert.equal(p.mp,0);
  tick(21);close(p.mp,4.41);m.damage(u,p,99999,true,true);assert(!p.alive);
  const b=p.mp;tick(10);assert.equal(p.mp,b);p.respawn=.05;tick(1);
  assert(p.alive);assert.equal(p.mp,168);result.respawn=p.mp;
 }
 {
  const {p,m,u,tick,row,cast}=scene(C,18);u.x=16;u.hp=1;assert(cast(2));tick(8);
  const s=row().duke234;assert.equal(s.possessed,'eyja');assert.equal(s.maxBlood,168);
  close(s.blood,168-65+35+.4*4.2);assert.equal(p.maxMp,u.maxMp);
  const mob=m.add({id:'mob',kind:'minion',team:'E',x:14,z:0,ad:100,items:[],buffs:{},hp:5000,maxHp:5000,role:'melee'});
  m.damage(mob,p,99999,true,true);assert.equal(p.hero,'duke234');close(p.mp,s.blood);assert.equal(p.maxMp,168);
  result.earlyReturn=p.mp;
 }
 {
  const {p,m,u,tick,cast}=scene(C,10);u.x=16;u.hp=1;p.mp=82;assert(cast(2));tick(8);
  assert.equal(p.hero,'eyja');p.xp+=1200;m.levelUp(p);assert.equal(p.level,1);
  tick(102);assert.equal(p.hero,'duke234');assert(p.level>10);
  assert.equal(p.maxMp,100+4*(p.level-1));
  close(p.mp,82-65+35+(p.maxMp-136)+(106*136+4*p.maxMp)*.05*.025);
  result.releaseAndLevel=[p.level,p.mp,p.maxMp];
 }
 {
  const {p,tick,row}=scene(C,18,true);assert(p.bot);p.mp=0;tick(20);
  close(p.mp,4.2);assert.equal(row().duke234.maxBlood,168);result.trial=p.mp;
 }
 return result;
}
const hud=checkHud(),server=suite(core),offline=suite(embedded);
assert.deepEqual(server,offline);
console.log(JSON.stringify({task:'COMBAT256-02',passed:true,runtimeSHA256:W.sha(rt),
  coreSHA256:W.sha(core),embeddedCoreSHA256:W.sha(embedded),bothCores:true,server,offline,hud}));
