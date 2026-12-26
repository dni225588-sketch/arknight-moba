'use strict';
module.exports=function ray209({S,rank,eps,pos,point,d,clear,legal,haste,bonus,select,segment,toward,land,displace,find,event,control,slow,hit,spend,summon}){
  const qcd=[14,12.5,11,9.5,8],ecd=[12,11,10,9,8],rcd=[100,85,70];
  const pet=p=>S(p).summons[0], sees=(p,u)=>{const v=pet(p);return !!(u&&v&&!v.returning&&d(u,v)<=6+eps);};
  function rate(m,p){const s=S(p);return s.boost>m.t?[1.8,2,2.2][Math.max(0,rank(p,2)-1)]:s.ammo>0?1.5:.8;}
  function cadence(m,p){p.as=rate(m,p);p.atkCd=1/p.as;}
  function stats(m,p){const s=S(p),items=m.items160(p).list;
    p.ad+=60*items.reduce((sum,it)=>sum+((it.stats||it).asPct||0)+((it.stats||it).as||0)/1.5,0);
    p.maxMp=p.mp=0;if(s.speedUntil>m.t)p.speed*=1.2;cadence(m,p);}
  function noDummy(m,v){if(v?.dummy){m.units=m.units.filter(u=>u.id!==v.dummy);delete v.dummy;}}
  function home(m,p,kind,aim){const s=S(p),v=pet(p);if(!v||v.returning)return;noDummy(m,v);v.returning=kind;v.aim=point(aim)?pos(aim):null;
    if(v.source==='q')p.skillCd[0]=haste(p,qcd[Math.max(0,rank(p,0)-1)]);
    if(v.source==='e'||v.target)p.skillCd[1]=haste(p,ecd[Math.max(0,rank(p,1)-1)]);
    event(m,p,'rayRecall',v,p,{mode:kind});}
  function bite(m,p,v,u){noDummy(m,v);v.kind='sandbeast';v.mode='bite';v.target=u.id;v.x=u.x;v.z=u.z;v.end=m.t+5;v.shots=0;
    const n=rank(p,1);if(n&&hit(m,p,u,30+30*n+.6*bonus(m,p),false,1))slow(m,p,u,.4,2);
    event(m,p,'rayBite',v,u,{duration:5});}
  function prey(m,p,v){return m.units.filter(u=>legal(m,p,u)&&sees(p,u)&&m.visible(p.team,u)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||d(a,v)-d(b,v))[0];}
  function reveal(m,p,v){noDummy(m,v);v.kind='sandbeast';const u=prey(m,p,v);
    if(u)bite(m,p,v,u);else{v.mode='revealed';v.end=m.t+1.5;event(m,p,'rayMimic',v,v,{mode:'reveal'});}}
  function roll(m,p,q){if(!point(q)||d(q,p)<eps||p.root23>0)return false;const a=pos(p);displace(m,p,toward(p,q,7));S(p).roll=0;event(m,p,'rayRoll',a,p);return true;}
  function skill(m,p,i,q){const s=S(p),v=pet(p),k=rank(p,i)-1;
    if(i===0){
      if(s.roll>m.t)return roll(m,p,q);
      if(v){if(v.returning)return false;home(m,p,'roll',q);return true;}
      const dest=land(m,p,q,10);if(!dest||!spend(m,p,i,0,0))return false;
      summon(m,p,'sandbeast',dest,{source:'q',mode:'patrol',anchor:dest,end:m.t+10,born:m.t});event(m,p,'rayDeploy',p,dest);return true;
    }
    if(i===1){if(v){if(v.returning)return false;if(v.kind==='mimic'){home(m,p,'recall');return true;}
      if(v.mode==='bite'||p.skillCd[1]>eps)return false;const u=prey(m,p,v);if(!u)return false;bite(m,p,v,u);return true;}
      if(!point(q))return false;
      const corpses=s.corpses.filter(c=>c.until>m.t&&d(c,p)<=10&&d(c,q)<3&&!find(m,c.id)?.alive).sort((a,b)=>d(a,q)-d(b,q));
      const corpse=corpses[0];if(!corpse||!spend(m,p,i,0,0))return false;s.corpses=s.corpses.filter(c=>c!==corpse);
      const beast=summon(m,p,'mimic',corpse,{source:'e',mode:'mimic',camp:corpse.camp,end:m.t+30});
      // An enemy can actually target the fake monster. Damage to it only reveals the decoy.
      beast.dummy=beast.id; m.add({id:beast.id,kind:'trioMimic',owner:p.id,team:p.team,x:beast.x,z:beast.z,camp:beast.camp,maxHp:corpse.maxHp,armor:0,mr:0});
      event(m,p,'rayMimic',p,beast,{to:undefined,mode:'deploy'});return true;
    }
    if(s.aim||s.boost>m.t)return false;
    if(s.selectUntil>m.t){
      const u=select(m,p,q,u=>legal(m,p,u)&&m.visible(p.team,u)&&(sees(p,u)||d(p,u)<=14+eps));
      if(!u)return false;s.selectUntil=0;s.aim={id:u.id,end:m.t+1};event(m,p,'rayAim',p,u,{duration:1,mode:'aim'});return true;
    }
    if(!spend(m,p,i,0,0))return false;s.ammo=8;s.selectUntil=m.t+10;cadence(m,p);event(m,p,'rayAim',p,p,{duration:10,mode:'select'});return true;
  }
  function expire(m,p){const s=S(p);s.aim=null;s.selectUntil=0;p.skillCd[2]=haste(p,rcd[Math.max(0,rank(p,2)-1)]);}
  function fire(m,p,u){const s=S(p),boosted=sees(p,u),n=Math.max(0,rank(p,2)-1);expire(m,p);s.boost=m.t+10;s.ammo=7;s.nextLoad=m.t+.5;
    s.bullet={...pos(p),end:pos(u),n:(boosted?[200,350,500]:[150,250,350])[n]+bonus(m,p)*(boosted?1.5:1),boosted};
    cadence(m,p);event(m,p,'rayFire',p,u,{enhanced:boosted});}
  function tick(m,p,dt){
    const s=S(p),v=pet(p);s.corpses=s.corpses.filter(c=>c.until>m.t);
    if(v){if(v.returning){const l=d(v,p),travel=34*dt;if(l<=travel+.1){
        s.summons=[];if(v.shots!=null){s.ammo=Math.min(8,s.ammo+v.shots);s.speedUntil=m.t+1.5;m.stats(p);}
        if(v.returning==='roll'){s.roll=m.t+2;if(v.aim)roll(m,p,v.aim);}
      }else Object.assign(v,toward(v,p,travel));}
      else if(v.mode==='bite'){const u=find(m,v.target);if(u?.alive){v.x=u.x;v.z=u.z;}if(!u?.alive||m.t>=v.end)home(m,p,'recover');}
      else if(m.t>=v.end)home(m,p,'recall');
      else if(v.kind==='mimic'){if(m.players.some(u=>legal(m,p,u)&&sees(p,u)&&m.visible(p.team,u)))reveal(m,p,v);}
      else if(v.mode==='patrol'){const t=(m.t-v.born)*1.35,goal={x:v.anchor.x+1.65*Math.sin(t),z:v.anchor.z+1.65*(1-Math.cos(t))};
        if(d(p,goal)<=10&&m.nav.walkClear24(goal.x,goal.z))Object.assign(v,goal);}
    }
    if(s.selectUntil&&s.selectUntil<=m.t||s.aim&&!clear(m,p))expire(m,p);
    if(s.aim&&m.t+eps>=s.aim.end){const u=find(m,s.aim.id);if(u&&legal(m,p,u)&&m.visible(p.team,u)&&(sees(p,u)||d(p,u)<=14+eps))fire(m,p,u);else expire(m,p);}
    const b=s.bullet;if(b){const n=Math.min(d(b,b.end),dt*48),end=toward(b,b.end,n);
      const intercept=m.units.filter(u=>legal(m,p,u)).map(u=>[u,segment(u,b,end,.8)]).filter(a=>Number.isFinite(a[1])).sort((a,b)=>a[1]-b[1])[0]?.[0];
      if(intercept){s.bullet=null;if(hit(m,p,intercept,b.n,false,2)&&b.boosted)control(m,p,intercept,'root23',1);event(m,p,'rayHit',b,intercept);}
      else if(d(end,b.end)<.01)s.bullet=null;else Object.assign(b,end);}
    if(s.ammo<8&&m.t+eps>=s.nextLoad&&p.attack188?.phase!=='windup'){s.ammo++;s.nextLoad=m.t+(s.boost>m.t?.5:1);}
    if(s.speedUntil&&s.speedUntil<=m.t){s.speedUntil=0;m.stats(p);}cadence(m,p);
  }
  return {init:()=>({ammo:8,corpses:[],nextLoad:0}),skill,tick,stats,
    range:(m,p,base)=>pet(p)&&!pet(p).returning?base+4:base,
    attackBlocked:(m,p,u)=>S(p).selectUntil>m.t||!!S(p).aim||!u||d(p,u)>(sees(p,u)?12.5:8.5)+eps,
    immobile:(m,p)=>!!S(p).aim,
    outgoing:(m,p,u,n)=>n*(rank(p,0)&&sees(p,u)?1.2:1)*(S(p).focus===u.id?1+(S(p).focusStacks||0)*(.05+.01*rank(p,2)):1),
    shot(m,p,u){const s=S(p);s.ammo=Math.max(0,s.ammo-1);s.nextLoad=m.t+Math.max(1/rate(m,p)+.04,s.boost>m.t?.5:1);
      if(rank(p,2)){s.focusStacks=s.focus===u.id?Math.min(2,(s.focusStacks||0)+1):0;s.focus=u.id;}
      const v=pet(p);if(v&&v.target===u.id&&!v.returning)v.shots++;cadence(m,p);},
    dealt(m,p,u){if(!u.alive&&u.team==='N'&&['camp','crab'].includes(u.kind)&&!u.boss23&&!u.objective)S(p).corpses.push({...pos(u),id:u.id,camp:u.camp||u.kind,maxHp:u.maxHp,until:m.t+10});},
    contact(m,p,dummy,from){const v=pet(p);if(v?.dummy===dummy.id&&from?.team!==p.team&&(from.kind==='hero'||d(from,v)>6))reveal(m,p,v);},
    death(m,p){const s=S(p),v=pet(p);if(v){home(m,p,'recall');noDummy(m,v);}if(s.aim||s.selectUntil)expire(m,p);
      Object.assign(s,{aim:null,bullet:null,selectUntil:0,roll:0,boost:0,speedUntil:0,focus:null,focusStacks:0,corpses:[]});},
    respawn(m,p){S(p).ammo=8;m.stats(p);},
    ai(m,p){const s=S(p),u=find(m,p.target),v=pet(p);if(p.retreat){if(v&&!v.returning)m.skill(p,0,p.goal||p);return;}
      if(s.aim)return;if(!u||!legal(m,p,u)||!m.visible(p.team,u))return;
      if(s.selectUntil>m.t){m.skill(p,2,u);return;}
      if(!v&&m.skill(p,0,toward(p,u,Math.min(9,d(p,u)))))return;
      if(v&&v.mode==='patrol'&&m.skill(p,1,u))return;if(u.kind==='hero')m.skill(p,2,u);},
    view(m,p){const s=S(p),v=pet(p);return{ammo:s.ammo,aiming:!!s.aim,qPhase:s.roll>m.t?'roll':v?(v.returning?'return':'recall'):'deploy',rPhase:s.aim?'aim':s.selectUntil>m.t?'select':s.boost>m.t?'boost':'ready'};}
  };
};