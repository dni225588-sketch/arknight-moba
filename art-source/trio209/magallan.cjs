'use strict';
module.exports=function magallan209({S,eps,pos,point,d,clear,legal,haste,segment,toward,land,find,event,control,slow,hit,spend,summon}){
  const modes=['frost','laser','armed'];
  function heal(m,p,u){
    if(u.kind!=='hero')return;
    const friend=m.units.filter(v=>v!==p&&v.team===p.team&&v.alive&&v.hp<v.maxHp&&!['base','tower'].includes(v.kind)&&d(v,p)<=12).sort((a,b)=>a.hp-b.hp)[0];
    for(const v of [p,friend])if(v)m.heal(v,20+.05*v.maxHp,p,'ability');
  }
  function root(m,p,u,time){const before=u.root23||0;control(m,p,u,'root23',time);if((u.root23||0)>before)heal(m,p,u);}
  function rSync(m,p){const s=S(p);p.skillCd[2]=Math.max(0,s.ready[s.mode]-m.t);}
  function skill(m,p,i,q){const s=S(p);
    if(i===0){if(!spend(m,p,0,0,1))return false;for(const v of s.summons)if(!v.returning){v.returning=true;v.hit=[];event(m,p,'magRecall',v,p,{mode:v.mode});}
      s.mode=modes[(modes.indexOf(s.mode)+1)%3];rSync(m,p);return true;}
    if(i===1){const pt=land(m,p,q,12);if(!pt||s.charges<1||s.summons.length>=2||!spend(m,p,i,50,3))return false;
      if(s.charges===3)s.rechargeAt=m.t+15;s.charges--;
      summon(m,p,'drone',pt,{mode:s.mode,next:m.t+(s.mode==='frost'?5:1.5),stealthEnd:m.t+(s.mode==='armed'?5:10)});
      const friend=m.players.filter(v=>v!==p&&v.alive&&v.team===p.team&&d(v,p)<=12).sort((a,b)=>d(p,a)-d(p,b))[0];
      for(const v of [p,friend])if(v)v.trioStealthUntil209=Math.max(v.trioStealthUntil209||0,m.t+1.5);
      event(m,p,'magDeploy',p,pt,{mode:s.mode});return true;}
    if(s.ready[s.mode]>m.t+eps||s.mode==='laser'&&(!point(q)||d(p,q)<.01))return false;
    if(!spend(m,p,i,80,0))return false;
    if(s.mode==='laser'){s.laser={at:m.t+.22,heading:toward(p,q,1)};s.laser.dx=s.laser.heading.x-p.x;s.laser.dz=s.laser.heading.z-p.z;s.ready.laser=m.t+haste(p,6);}
    else if(s.mode==='frost'){s.frost=m.t+15;s.ready.frost=s.frost+haste(p,15);}
    else{s.armed=m.t+10;s.ready.armed=s.armed+haste(p,20);
      for(const v of s.summons)if(v.mode==='armed'&&!v.returning){v.stealthEnd=s.armed;v.next=Math.min(v.next,m.t+.75);}}
    rSync(m,p);event(m,p,'magUltimate',p,point(q)?q:p,{mode:s.mode});return true;
  }
  function laser(m,p){const s=S(p),beam=s.laser;s.laser=null;if(!clear(m,p)||p.silence23>0)return;
    for(const source of [p,...s.summons.filter(v=>v.mode==='laser'&&!v.returning&&d(p,v)<=12)]){
      const end={x:source.x+16*beam.dx,z:source.z+16*beam.dz};event(m,p,'magLaser',source,end,{mode:'laser',ultimate:true});
      for(const u of m.units)if(legal(m,p,u)&&Number.isFinite(segment(u,source,end,.85))){
        if(hit(m,p,u,source===p?60+.5*p.ap:100+.7*p.ap,true,2)&&source!==p)root(m,p,u,.3);}
    }}
  function tick(m,p,dt){const s=S(p);if(!p.skillLv[1])s.rechargeAt=m.t+15;
    else if(s.charges<3&&m.t+eps>=s.rechargeAt){s.charges++;s.rechargeAt=m.t+15;}
    rSync(m,p);if(s.laser&&m.t>=s.laser.at)laser(m,p);
    if(s.armed&&s.armed<=m.t){s.armed=0;s.summons=[];}
    s.summons=s.summons.filter(v=>{
      if(v.returning){const travel=Math.min(d(v,p),27*dt),next=toward(v,p,travel);
        for(const u of m.units)if(legal(m,p,u)&&!v.hit.includes(u.id)&&Number.isFinite(segment(u,v,next,1))){
          v.hit.push(u.id);root(m,p,u,.2);}
        Object.assign(v,next);return d(v,p)>.08;}
      if(v.mode==='laser'||m.t+eps<v.next)return true;
      if(v.mode==='frost'){v.next=m.t+5;event(m,p,'magFrost',v,v,{mode:'frost',to:undefined,radius:8});
        for(const u of m.units)if(legal(m,p,u)&&d(u,v)<=8){const duration=1+.01*p.level;
          if(s.frost>m.t)root(m,p,u,duration);else {const before=u.slow||0;slow(m,p,u,.15,duration);if((u.slow||0)>before)heal(m,p,u);}}
      }else{const strong=s.armed>m.t;
        const u=m.units.filter(u=>legal(m,p,u)&&d(u,v)<=10&&m.visible(p.team,u)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||d(a,v)-d(b,v))[0];
        if(!u){v.next=m.t+.2;return true;}v.next=m.t+(strong?.75:1.5);event(m,p,'magBomb',v,u,{mode:'armed',radius:strong?3:2});
        for(const e of m.units)if(legal(m,p,e)&&d(e,u)<=(strong?3:2)){
          // Convert the 20% ignored armor into the pre-mitigation amount;
          // retain shields, damage reduction, item effects and normal attribution.
          const armor=m.equipmentResist160(p,e,false),ratio=strong?(100+armor)/(100+.8*armor):1;
          hit(m,p,e,e.maxHp*(strong?.02:.01)*ratio,false,1);}
      }return true;
    });
  }
  return {init:()=>({mode:'frost',charges:3,ready:{frost:0,laser:0,armed:0},rechargeAt:15}),skill,tick,
    shot(m,p,u){const s=S(p);if(!legal(m,p,u))return;
      for(const v of s.summons)if(v.mode==='laser'&&!v.returning&&d(v,u)<=12){hit(m,p,u,30+.25*p.ap,true,1);event(m,p,'magLaser',v,u,{mode:'laser'});}},
    death(m,p){const s=S(p);s.armed=0;s.frost=0;s.laser=null;p.trioStealthUntil209=0;},
    ai(m,p){if(p.retreat)return;const s=S(p),u=find(m,p.target);if(!u||!legal(m,p,u)||!m.visible(p.team,u))return;
      const next=u.kind==='hero'?(u.hp/u.maxHp<.5?'laser':'frost'):'armed';
      if(next!==s.mode&&m.t>(s.switchAt||0)){if(m.skill(p,0,p))s.switchAt=m.t+4;return;}
      if(s.summons.length<2&&m.skill(p,1,toward(p,u,Math.min(d(u,p),10))))return;
      if(s.summons.length&&u.kind==='hero')m.skill(p,2,u);},
    view(m,p){const s=S(p);return{mode:s.mode,charges:s.charges,remainingByMode:Object.fromEntries(modes.map(k=>[k,Math.max(0,s.ready[k]-m.t)]))};}
  };
};