'use strict';
module.exports=function lee209({S,rank,eps,pos,point,d,mobile,clear,legal,bonus,select,segment,toward,land,displace,find,event,control,slow,hit,spend}){
  const inField=(m,s,u)=>s.field?.end>m.t&&d(s.field,u)<=8;
  function tag(m,p,u){const s=S(p);if(!rank(p,0)||!legal(m,p,u)||s.marks.length>=3)return;
    s.marks.push({id:u.id,end:m.t+3,amp:0});u.trioLeeMarks209||={};u.trioLeeMarks209[p.id]=m.t+3;}
  function knock(m,p,origin,u,n,t){if(u.boss23||u.objective||!mobile(u))return;
    control(m,p,u,'stun',t);if(u.stun>0)displace(m,u,toward(origin,u,d(origin,u)+n));}
  function burst(m,p,mark){const s=S(p),u=find(m,mark.id);
    if(!legal(m,p,u))return;
    const n=(30+30*rank(p,0)+.8*bonus(m,p))*(1+.1*mark.amp);
    if(hit(m,p,u,n,false,0))slow(m,p,u,.3,1.5);
    event(m,p,'leeBurst',u,u,{to:u.id,stacks:mark.amp});
    if(inField(m,s,u)&&m.t+eps>=(s.retag||0)){s.retag=m.t+2;tag(m,p,u);}}
  function explode(m,p,check){const s=S(p),ready=s.marks.filter(check);s.marks=s.marks.filter(v=>!ready.includes(v));
    for(const v of ready){const u=find(m,v.id);if(u?.trioLeeMarks209&&!s.marks.some(m=>m.id===v.id))delete u.trioLeeMarks209[p.id];burst(m,p,v);}}
  function combat(m,p){const s=S(p);s.combat=m.t+3;if(!s.inCombat){s.inCombat=true;m.stats(p);}}
  function stats(m,p){const s=S(p);if(s.inCombat){const lv=(Math.min(18,p.level)-1)/17;p.ad*=1.1+.1*lv;p.as*=1.15+.15*lv;p.atkCd=1/p.as;}if(s.evade>m.t)p.speed*=1.2;}
  function skill(m,p,i,q){const s=S(p),k=rank(p,i)-1;if(s.blink||s.channel)return false;
    if(i===0){if(!point(q)||d(p,q)<.02||!spend(m,p,i,50+5*k,10-k))return false;
      for(const angle of [-.14,0,.14]){const end=toward(p,q,14,angle);
        s.cards.push({...pos(p),end});event(m,p,'leeCharm',p,end,{mode:'throw'});}return true;}
    if(i===1){const dest=land(m,p,q,9);if(!dest||p.root23>0||!spend(m,p,i,60,16-k))return false;
      s.blink={end:m.t+.3,pt:dest};p.trioBlinkUntil209=s.blink.end;
      event(m,p,'leeBlink',p,dest,{duration:.3,mode:'leave'});return true;}
    const u=select(m,p,q,v=>v!==p&&v.alive&&v.kind==='hero'&&!v.trainingDummy176&&v.team===p.team&&d(v,p)<=28&&v.hp<.7*v.maxHp);
    if(!u||!spend(m,p,i,100,[120,100,80][k]))return false;
    s.channel={target:u.id,end:m.t+3};p.dest=p.path=null;p.input={x:0,z:0};
    event(m,p,'leeChannel',p,u,{duration:3});return true;
  }
  function tick(m,p,dt){const s=S(p);
    if(s.inCombat&&s.combat<=m.t){s.inCombat=false;m.stats(p);}
    if(!s.inCombat&&m.t>=(s.combat??3)&&p.hp<p.maxHp)m.heal(p,p.maxHp*.015*dt,p,'regen');
    if(p.hp<.35*p.maxHp&&m.t>=(s.evadeAt||0)){s.evade=m.t+3;s.evadeAt=m.t+20;m.stats(p);}
    if(s.evade&&s.evade<=m.t){s.evade=0;m.stats(p);}
    if(s.blink&&s.blink.end<=m.t+eps){const old=pos(p),pt=s.blink.pt;s.blink=null;displace(m,p,pt,true);
      const near=m.units.filter(u=>legal(m,p,u)&&d(u,p)<=3.5),ids=new Set(near.map(u=>u.id));
      for(const u of near)knock(m,p,p,u,3,.2);explode(m,p,v=>ids.has(v.id));event(m,p,'leeBlink',old,p,{mode:'land'});}
    if(s.channel){const u=find(m,s.channel.target);
      if(!clear(m,p)||p.silence23>0||!u?.alive||u.team!==p.team){s.channel=null;event(m,p,'leeChannel',p,p,{mode:'cancel'});}
      else if(s.channel.end<=m.t+eps){s.channel=null;const end=m.nav.resolve(u.x,u.z);displace(m,p,end,true);
        s.field={...pos(p),end:m.t+6};event(m,p,'leeField',p,p,{radius:8,duration:6});}}
    if(s.field&&m.t>=s.field.end)s.field=null;
    s.cards=s.cards.filter(c=>{const n=Math.min(d(c,c.end),dt*37),next=toward(c,c.end,n);
      const u=m.units.filter(u=>legal(m,p,u)).map(u=>[u,segment(u,c,next,.85)]).filter(v=>Number.isFinite(v[1])).sort((a,b)=>a[1]-b[1])[0]?.[0];
      if(u){tag(m,p,u);event(m,p,'leeCharm',c,u,{mode:'attach'});return false;}
      Object.assign(c,next);return d(c,c.end)>.01;});
    s.marks=s.marks.filter(v=>find(m,v.id)?.alive);explode(m,p,v=>v.end<=m.t+eps);
  }
  return {init:()=>({cards:[],marks:[],combat:3}),skill,tick,stats,
    range:(m,p,base)=>inField(m,S(p),p)?8:base,
    attackBlocked:(m,p)=>!!(S(p).blink||S(p).channel),
    immobile:(m,p)=>!!(S(p).blink||S(p).channel),
    avoid:(m,p,src,magic,trueDmg,fixed)=>!!S(p).blink||(!trueDmg&&!magic&&!fixed&&src?.team!==p.team&&S(p).evade>m.t&&Math.random()<.15),
    dealt:combat,taken:combat,
    shot(m,p,u){const s=S(p);if(!legal(m,p,u))return;combat(m,p);
      for(const mark of s.marks)if(mark.id===u.id)mark.amp=Math.min(5,mark.amp+1);
      if(rank(p,0)&&m.t+eps>=(s.empowerAt||0)){s.empowerAt=m.t+8;if(!(p.root23>0))displace(m,p,toward(p,u,Math.max(0,Math.min(3,d(p,u)-.8))));tag(m,p,u);}
      if(inField(m,s,p)){event(m,p,'leeWave',p,u,{mode:'sword'});if(m.t+eps>=(s.knockAt||0)){s.knockAt=m.t+.5;
        for(const v of m.units)if(legal(m,p,v)&&inField(m,s,v))knock(m,p,s.field,v,1,.15);}}},
    death(m,p){const s=S(p);for(const mark of s.marks){const u=find(m,mark.id);if(u?.trioLeeMarks209)delete u.trioLeeMarks209[p.id];}
      Object.assign(s,{cards:[],marks:[],blink:null,channel:null,field:null,evade:0,inCombat:false});p.trioBlinkUntil209=0;},
    respawn(m,p){S(p).combat=m.t+3;m.stats(p);},
    ai(m,p){const s=S(p);if(p.retreat||s.channel||s.blink)return;
      const friend=m.players.filter(v=>v!==p&&v.team===p.team&&v.alive&&v.hp<.7*v.maxHp&&d(v,p)<=28).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(friend&&m.skill(p,2,friend))return;
      const u=find(m,p.target);if(!u||!legal(m,p,u)||!m.visible(p.team,u))return;
      if(d(p,u)<=14&&m.skill(p,0,u))return;if(s.marks.some(v=>v.id===u.id)&&d(p,u)<=9)m.skill(p,1,u);},
    view(m,p){const s=S(p);return{field:s.field?{...pos(s.field),r:8,remaining:Math.max(0,s.field.end-m.t)}:null,fieldRemaining:Math.max(0,(s.field?.end||0)-m.t),channelRemaining:Math.max(0,(s.channel?.end||0)-m.t)};}
  };
};