(function installOperators250(Match) {
  'use strict';
  const P=Match.prototype,O={};
  for(const k of ['intent','learn','attack','skill','stats','damage','heal','itemOnhit160','itemProc160','equipmentResist160',
    'control23','air149y','move','navigate','summon','tick','ai','snapshot','visible','visionSources']) O[k]=P[k];
  const EPS=1e-6, is=p=>p?.kind==='hero'&&!p.trainingDummy176&&['qiubai','hellagur','chongyue','crownslayer'].includes(p.hero);
  const states=new WeakMap(), pos=p=>({x:p.x,z:p.z}), d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const point=q=>!!q&&Number.isFinite(q.x)&&Number.isFinite(q.z)&&Math.abs(q.x)<1000&&Math.abs(q.z)<1000;
  const four=p=>p.hero==='chongyue'||p.hero==='crownslayer', hero=u=>u?.kind==='hero', building=u=>['tower','base','building'].includes(u?.kind);
  const neutral=u=>u?.kind==='camp'&&(!!u.boss23||!!u.epic163||u.maxHp>=1300);
  const rank=(p,i)=>i===3?(four(p)?Math.min(5,1+Math.floor((p.level-1)/4)):0):p.skillLv[i]||0;
  const def=(m,p,i)=>i===3?m.c.heroes[p.hero].extraSkill202:m.c.heroes[p.hero].skills[i];
  const haste=(p,n)=>100*n/(100+Math.max(-90,p.haste||0)), cd=(m,p,i)=>haste(p,def(m,p,i).cdRanks250[Math.max(0,rank(p,i)-1)]);
  const bonus=(m,p)=>{const b=m.base149k(p);return Math.max(0,p.ad-b.ad-(p.level-1)*b.adPer);};
  const legal=(m,p,u)=>u?.alive&&u.team!==p.team&&!u.chess23&&!u.noTarget201&&!['trioMimic','sentry'].includes(u.kind)&&!m.schwarzUntargetable149m?.(u)&&!(u.shop160?.stasis>m.t);
  const enemy=(m,p,u)=>legal(m,p,u)&&!building(u);
  const busy=(m,p)=>!p?.alive||p.stun>0||p.suppress23>0||p.charm23?.t>0||p.air149y?.until>m.t||p.shop160?.stasis>m.t||p.timeEnd159F?.until>m.t;
  const unstop=p=>is(p)&&!!S(p).grab;
  const blind=(m,p)=>p?.blindUntil250>m.t+EPS;
  function S(p){
    let s=states.get(p);
    if(!s||s.hero!==p.hero||s.body!==p.court234?.body){
      s={hero:p.hero,body:p.court234?.body,count:0,extraCd:0,charges:0,gate:0,recharge:0,learned:false,
        marks:new Map(),slashes:[],peaks:[0,0,0],power:0,empower:false,seen:new Map(),combat:-100};
      states.set(p,s);
    }
    return s;
  }
  P.opIs250=is;
  const withValue=(obj,key,value,fn)=>{const old=obj[key];obj[key]=value;try{return fn();}finally{obj[key]=old;}};
  function direction(p,q){
    const n=d(p,q);return n<EPS?{x:0,z:p.face||1}:{x:(q.x-p.x)/n,z:(q.z-p.z)/n};
  }
  const advance=(p,v,n)=>({x:p.x+n*v.x,z:p.z+n*v.z});
  const along=(u,p,v)=>(u.x-p.x)*v.x+(u.z-p.z)*v.z;
  const lateral=(u,p,v)=>Math.abs((u.x-p.x)*v.z-(u.z-p.z)*v.x);
  function line(m,p,a,v,len,width) {
    return m.units.filter(u=>enemy(m,p,u)&&along(u,a,v)>=-EPS&&along(u,a,v)<=len+EPS&&lateral(u,a,v)<=width/2+EPS)
      .sort((u,w)=>along(u,a,v)-along(w,a,v));
  }
  const around=(m,p,at,r)=>m.units.filter(u=>enemy(m,p,u)&&d(at,u)<=r+EPS);
  const cone=(m,p,v,r,angle)=>around(m,p,p,r).filter(u=>along(u,p,v)>=d(p,u)*Math.cos(angle*Math.PI/360)-EPS);
  const primary=(list,p)=>[...list].sort((a,b)=>Number(hero(b))-Number(hero(a))||d(a,p)-d(b,p))[0];
  function trace(m,p,v,n,cross=false){
    let a=pos(p);
    const steps=Math.ceil(n/.14);
    for(let i=1;i<=steps;i++){
      const b=advance(p,v,n*i/steps);
      if(!m.nav.walkClear24(b.x,b.z)){if(!cross)break;continue;}
      a=b;
    }
    return a;
  }
  function place(p,q){p.x=q.x;p.z=q.z;p.dest=p.path=p.goal=null;p.attackMoveUntil153=0;}
  function wall(m,p){
    if(m.units.some(u=>u!==p&&u.alive&&(building(u)||u.kind==='construct'&&!u.chess23)&&d(p,u)<=(u.radius||u.radius23||(u.kind==='base'?4:2))+1.95))return true;
    for(let i=0;i<16;i++){const a=i*Math.PI/8;if(!m.nav.walkClear24(p.x+1.05*Math.cos(a),p.z+1.05*Math.sin(a)))return true;}
    return false;
  }
  function target(m,p,q,range,build=false){
    const id=q.target??q.to??q.id;
    if(blind(m,p)||!point(q)||(id!=null&&typeof id!=='string'))return null;
    return m.units.filter(u=>(id!=null?u.id===id:d(u,q)<=3.25)&&legal(m,p,u)&&(build||!building(u))&&d(p,u)<=range+EPS&&m.visible(p.team,u))
      .sort((a,b)=>d(q,a)-d(q,b))[0]||null;
  }
  function fx(m,p,i,to=p,action=null,extra={}){
    const key=i===1?(four(p)?'W':'E'):['Q',null,'R','E'][i];
    const data={type:action?'op250':'skill',op250:p.hero+key,hero:p.hero,from:p.id,team:p.team,slot:i,x:to.x,z:to.z,tx:to.x,tz:to.z,ox:p.x,oz:p.z,...extra};
    if(action)data.action=action;
    else {p.anim='attack';p.animUntil=m.t+.35;if(Math.abs(to.z-p.z)>.03)p.face=to.z>=p.z?1:-1;}
    m.emit(data);
  }
  function control(m,p,u,k,t){
    if(!u?.alive||u.boss23||u.objective||u.epic163||unstop(u))return;
    m.withHeroSource170(p,()=>m.control23(u,k,t));
  }
  function slow(m,p,u,rate,t=1){
    if(!u.alive||u.boss23||u.objective||u.epic163||unstop(u))return;
    const prev=u.slow>0?u.slowPct23??.4:0;
    control(m,p,u,'slow',t);
    if(u.slow>0){u.slowPct23=Math.max(rate,prev);m.recordHeroDebuff170(p,u,u.slow,rate);}
  }
  function regen(m,p,n){
    if(!p.alive)return;
    const hp=p.hp;m.heal(p,n,p,'ability');
    if(p.hp>hp)m.emit({type:'passiveHeal',from:p.id,to:p.id,n:Math.round(p.hp-hp),x:p.x,z:p.z});
  }
  const chargeSlot=p=>p.hero==='hellagur'?1:p.hero==='chongyue'?0:-1;
  function charge(m,p,dt=0){
    const i=chargeSlot(p);if(i<0)return;
    const s=S(p);
    if(!rank(p,i)){s.learned=false;s.charges=0;return;}
    if(!s.learned){s.charges=2;s.gate=0;s.learned=true;}
    if(s.charges<2){
      s.recharge-=dt;
      while(s.recharge<=EPS&&s.charges<2){s.charges++;s.recharge+=cd(m,p,i);}
    }
    if(s.charges>=2)s.recharge=0;
    p.skillCd[i]=Math.max(0,s.gate-m.t,s.charges?0:s.recharge);
  }
  function refund(m,p){
    const i=chargeSlot(p);if(i<0||!rank(p,i))return;
    const s=S(p);s.charges=Math.min(2,s.charges+1);charge(m,p);
  }
  function spend(m,p,i,cost,wait=cd(m,p,i)){
    const s=S(p);p.mp=Math.max(0,p.mp-cost);m.cancelRecall(p,'施法');
    if(i===chargeSlot(p)){
      if(s.charges===2)s.recharge=cd(m,p,i);
      s.charges--;s.gate=m.t+(i===0?4:5.5-.5*rank(p,1));charge(m,p);
    }else if(i===3)s.extraCd=wait;
    else p.skillCd[i]=wait;
  }
  P.learn=function(p,i,...a){const ok=O.learn.call(this,p,i,...a);if(ok&&is(p))charge(this,p);return ok;};
  // Health based speed and R thresholds update on both damage and healing.
  const missing=p=>Math.max(0,p.maxHp-(p.hp??p.maxHp));
  const lost=p=>missing(p)/Math.max(1,p.maxHp);
  function lunar(m,p){
    const s=S(p),l=lost(p);
    for(let i=0;i<3;i++)if(l+EPS>=(i+1)*.15)s.peaks[i]=m.t+3;
    if(s.baseAS){p.as=s.baseAS*(1+.015*Math.min(30,Math.floor((l+EPS)/.02)));p.atkCd=1/Math.max(.25,p.as);}
  }
  function tiers(m,p){lunar(m,p);return S(p).peaks.reduce((n,v,i)=>v>m.t+EPS?i+2:n,1);}
  P.heal=function(p,...a){
    const moon=p?.hero==='hellagur'&&p.alive;
    if(moon)lunar(this,p);
    const out=O.heal.call(this,p,...a);if(moon)lunar(this,p);return out;
  };
  function attributes(m,p){
    const s=S(p);if(!s.baseAS)return;
    p.as=s.baseAS;p.speed=s.baseSpeed;
    if(p.hero==='hellagur'){
      lunar(m,p);
      if(s.block>m.t+EPS)p.speed*=.7;
      if(s.volley)p.speed*=.55;
    }else if(p.hero==='qiubai'){
      p.range=Math.max(s.baseRange,s.count>=4?10.5:0);
      if(s.snow&&s.snow.end>m.t+EPS){
        const {lv,end}=s.snow,t=Math.max(0,Math.min(1,(m.t+10-end)/4));
        p.speed*=1.15+.05*lv;p.range=Math.max(11,p.range);
        p.as=Math.max(s.baseAS,Math.min(2.5,s.baseAS*(1+(.35+.05*lv)*(1-t)+(.6+.2*lv)*t)));
      }
    }else if(p.hero==='chongyue'){
      if(s.fists)p.speed*=.9;
      s.power=Math.min(s.power,p.maxHp*.18);
    }else {
      if(s.haste>m.t+EPS)p.speed+=m.base149k(p).speed*.9405*.85*(m.c.world1517?.walkSpeedMultiplier??.91626366)*.25;
      if(s.q&&s.count<3)p.as*=1.3;
    }
    p.atkCd=1/Math.max(.25,p.as);
  }
  P.stats=function(p,...a){
    const r=O.stats.call(this,p,...a);if(!is(p))return r;
    const s=S(p);s.baseAS=p.as;s.baseSpeed=p.speed;s.baseRange=p.range;
    if(p.hero==='hellagur'||p.hero==='chongyue')p.maxMp=p.mp=0;
    charge(this,p);attributes(this,p);return r;
  };
  // Only actual lost health feeds the reserve. The separate shield does not overwrite barriers.
  P.opDamage250=function(p,u,hp,shield,trueDmg){
    if(!(hp>0||shield>0))return;
    if(hero(p)&&hero(u)&&p.team!==u.team){
      if(is(p))S(p).combat=this.t;
      if(is(u)){
        const s=S(u);s.combat=this.t;
        if(u.hero==='chongyue'&&!trueDmg&&hp>0)s.power=Math.min(u.maxHp*.18,s.power+.3*hp);
      }
    }
    if(u.hero==='hellagur')lunar(this,u);
    if(p.hero==='crownslayer'&&is(p))S(p).exposed=this.t+.75;
  };
  function reserve(m,p,ratio=1){
    const s=S(p);if(!s.empower||s.power<=0)return 0;
    const amount=Math.min(s.power,p.maxHp*.054),shield=m.shieldAmountFang1511(p,amount*ratio);
    s.power-=amount;s.empower=false;
    if(shield>(s.shield?.left||0))s.shield={left:shield,base:shield,start:m.t};
    return amount;
  }
  P.opAbsorb250=function(u,n){const h=S(u).shield;if(!h)return 0;const a=Math.min(h.left,n);h.left-=a;return a;};
  function mark(m,p,u,life,add=true){
    if(!p.alive||!u.alive)return;
    const marks=S(p).marks,old=marks.get(u);
    marks.set(u,{n:add?Math.min(5,1+(old?.end>m.t?old.n:0)):1,end:m.t+life});
  }
  const marked=(m,p,u)=>S(p).marks.get(u)?.end>m.t+EPS;
  function petal(m,p,u,apply){
    if(!p.alive)return;
    if(rank(p,1)&&marked(m,p,u)){S(p).marks.delete(u);p.skillCd[1]=0;}
    if(apply)mark(m,p,u,6,false);
  }
  P.opBlock250=function(p,u,trigger=false){
    if(u?.hero!=='hellagur'||!u.alive||building(p)||p.team===u.team||!(S(u).block>this.t+EPS))return false;
    const s=S(u);
    if(trigger&&!s.blocked){s.blocked=true;s.counter=this.t+6;fx(this,u,1,u,'block');}
    return true;
  };
  P.damage=function(p,u,n,magic=false,trueDmg=false,i=null,fixed=false,...a){
    if(!p||!u?.alive)return O.damage.call(this,p,u,n,magic,trueDmg,i,fixed,...a);
    const basic=!!p.oldBasic154||this.basicItem160?.from===p.id&&this.basicItem160.primary===u.id&&!this.itemProcDepth160;
    if(n>0&&(basic||!magic&&!trueDmg)&&this.opBlock250(p,u,true))return 0;
    if(p.hero==='chongyue'&&!trueDmg&&hero(u)&&marked(this,p,u))n*=1+.015*S(p).marks.get(u).n;
    const check=hero(u)&&!u.noBounty149f&&u.hp<=n*3?this.players.filter(x=>x.alive&&x.hero==='hellagur'&&x.team!==u.team).map(x=>[x,x.kills,x.assists||0]):null;
    const out=O.damage.call(this,p,u,n,magic,trueDmg,i,fixed,...a);
    if(!u.alive){
      if(is(u))death(this,u);
      if(check)for(const [x,k,b] of check)if(x.alive&&(x.kills>k||(x.assists||0)>b)&&S(x).credited!==u.deathCredit170){
        S(x).credited=u.deathCredit170;refund(this,x);
      }
      for(const v of this.players)if(is(v)){const s=S(v);s.marks.delete(u);s.seen.delete(u);}
    }
    return out;
  };
  P.equipmentResist160=function(p,u,magic,...a){
    if(!magic&&this.pierce250?.owner===p&&this.pierce250.u===u){
      if(!this.itemProcDepth160&&!this.extra23)return 0;
      return withValue(u,'armor',u.armor*.67,()=>O.equipmentResist160.call(this,p,u,magic,...a));
    }
    return O.equipmentResist160.call(this,p,u,magic,...a);
  };
  P.itemOnhit160=function(p,u,...a){
    const ctx=this.scale250;
    if(ctx?.owner===p&&ctx.factor<=0)return;
    if(this.opBlock250(p,u,true))return;
    return withValue(this,'onhit250',ctx,()=>O.itemOnhit160.call(this,p,u,...a));
  };
  P.itemProc160=function(p,u,n,...a){
    const c=this.onhit250;
    if(c?.owner===p)n*=c.cleave&&u!==c.u?1:c.factor;
    return O.itemProc160.call(this,p,u,n,...a);
  };
  function onhit(m,p,u,factor,cleave=false,repeat=false){
    if(!u.alive||!p.alive||factor<=0||m.opBlock250(p,u,true))return;
    withValue(m,'scale250',{owner:p,u,factor,cleave},()=>m.itemOnhit160(p,u,repeat));
  }
  function hit(m,p,u,n,i,magic=false){
    if(!p.alive||!legal(m,p,u)||n<=0)return false;
    const before=m.eventSeq,hp=u.hp;
    m.damage(p,u,n,magic,false,i);
    return u.hp<hp||m.events.some(e=>e.id>before&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&(e.n||e.absorbed171));
  }
  function freshCrit(m,p,fn){
    return withValue(m,'critContext1517',null,fn);
  }
  function strike(m,p,u,n,coef=1,critical=false){
    return withValue(m,'scale250',{owner:p,u,factor:coef},()=>critical?freshCrit(m,p,()=>hit(m,p,u,n,null)):hit(m,p,u,n,null));
  }
  function takeCounter(m,p){const s=S(p),ready=s.counter>m.t+EPS;s.counter=0;return ready;}
  function counter(m,p,u,active){
    if(!active||!u.alive)return;
    const log=u.lunarHit250||(u.lunarHit250=new Map());
    if(log.get(p)>m.t)return;
    log.set(p,m.t+6);slow(m,p,u,.4+.05*rank(p,1));
  }
  function moonHeal(m,p,u){
    const s=S(p),full=!(s.healGate>m.t+EPS);
    if(full)s.healGate=m.t+4;
    regen(m,p,(14+3*(p.level-1)+.03*missing(p))*(full?1:.5)*(hero(u)?1:.5));
  }
  function fistHit(m,p,u,s,proc){
    const lv=rank(p,3);
    let landed=false;
    for(let i=0;i<2&&u.alive;i++){
      const critical=Math.random()<(p.critChance||0),dmg=.6*p.ad*(critical?(p.critDamage||2)*.75:1);
      const ok=proc?strike(m,p,u,dmg,1,true):freshCrit(m,p,()=>hit(m,p,u,dmg,3));
      if(ok&&s.bonus){const n=s.bonus;s.bonus=0;hit(m,p,u,n,3);}
      landed=ok||landed;
    }
    if(landed&&hero(u)){
      slow(m,p,u,.1);
      const n=s.hits.get(u)||0;
      if(n<2){s.hits.set(u,n+1);mark(m,p,u,4);}
    }
  }
  P.opBasic250=function(p,u,n){
    if(!enemy(this,p,u)){this.damage(p,u,n);return;}
    const s=S(p),b=bonus(this,p);
    if(p.hero==='qiubai'){
      const open=s.snow?.first,passive=s.count>=4;
      if(!strike(this,p,u,n)||!p.alive)return;
      s.count=passive?0:s.count+1;
      const lv=p.passiveLv||0;
      if(passive){hit(this,p,u,20+15*lv+.1*b+.2*p.ap,3,true);slow(this,p,u,.15+.02*lv,1.5);}
      petal(this,p,u,passive||open);
      if(open&&s.snow){
        s.snow.first=false;
        const damage=20*s.snow.lv+.3*b+.2*p.ap;
        const v=direction(p,u),others=cone(this,p,v,11,100).filter(q=>q!==u).sort((a,c)=>d(p,a)-d(p,c)).slice(0,2);
        hit(this,p,u,damage,3,true);
        for(const q of others)if(hit(this,p,q,damage,3,true))petal(this,p,q,true);
      }
    }else if(p.hero==='hellagur'){
      const lv=rank(p,0),double=s.banked||(lv&&s.count>=3);
      if(double){
        const crit=Math.random()<(p.critChance||0),damage=(5+5*Math.max(1,lv)+.55*p.ad)*(crit?1.45:1)+.025*missing(p);
        const bonusSlow=takeCounter(this,p);
        if(s.banked)s.banked=false;else s.count=0;
        if(!strike(this,p,u,damage,.75,true))return;
        if(u.alive&&strike(this,p,u,damage,.75,true))onhit(this,p,u,.75,false,true);
        counter(this,p,u,bonusSlow);
      }else{
        if(!strike(this,p,u,n))return;
        if(lv)s.count=Math.min(3,s.count+1);
      }
      moonHeal(this,p,u);
    }else if(p.hero==='chongyue'){
      if(!s.fists){
        if(strike(this,p,u,n)&&hero(u))mark(this,p,u,4);
      }else{
        const f=s.fists;f.v=direction(p,u);
        const ready=!(f.next>this.t+EPS);
        if(ready)f.next=this.t+.5;
        fistHit(this,p,u,f,ready);
        for(const q of cone(this,p,f.v,8,90))if(q!==u)fistHit(this,p,q,f,false);
      }
    }else{
      const group={};assassinHit(this,p,u,n,null,group,0,true);
    }
    if(p.alive)attributes(this,p);
  };
  function slashes(s){return s.slashes.map(({a,b})=>({x:a.x,z:a.z,ex:b.x,ez:b.z}));}
  function sheath(m,p,s,lv){
    const paths=s.slashes,tail=paths[paths.length-1],first=20+20*lv+.4*bonus(m,p);
    fx(m,p,1,p,'sheath',{slashes:slashes(s)});
    const victims=[];
    for(const u of m.units){
      if(!enemy(m,p,u))continue;
      const count=paths.filter(({a,b},i)=>lineDistance(u,a,b)<=.8+EPS||lineDistance(u,b,paths[(i+1)%paths.length].a)<=.8+EPS).length;
      if(!count)continue;
      let execute=0;
      if(lineDistance(u,tail.a,tail.b)<=.8+EPS&&(hero(u)||neutral(u))){
        execute=missing(u)*(.027+.003*lv)*paths.length;
        if(!hero(u))execute=Math.min(400,execute);
      }
      victims.push([u,first*(1+.25*(count-1))+execute]);
    }
    s.slashes=[];p.skillCd[1]=s.snow?haste(p,3):cd(m,p,1);
    for(const [u,n] of victims)hit(m,p,u,n,1);
  }
  function qiubai(m,p,i,q,lv,cost){
    const s=S(p),b=bonus(m,p);
    if(i===0){
      const v=direction(p,q);
      spend(m,p,i,cost);fx(m,p,i,advance(p,v,16));
      let count=0;
      for(const u of line(m,p,p,v,16,2.4)){
        if(!hit(m,p,u,25+35*lv+.6*p.ad+.35*p.ap,0,true))continue;
        if(!count){control(m,p,u,'root23',.75);p.mp=Math.min(p.maxMp,p.mp+15);}
        petal(m,p,u,++count<=2);
      }
    }else if(i===1){
      const u=target(m,p,q,11.5);if(!u||p.root23>0)return false;
      const a=pos(p),v=direction(p,u),len=d(p,u),beyond=trace(m,p,v,len+2);
      spend(m,p,i,cost);fx(m,p,i,beyond);place(p,beyond);
      if(d(a,beyond)+EPS<len)return true;
      const had=marked(m,p,u);
      if(!hit(m,p,u,(20+30*lv+.5*b+.3*p.ap)*(hero(u)?1:.6),1)||!p.alive)return true;
      s.marks.delete(u);
      s.slashes=s.slashes.filter(x=>x.end>m.t+EPS);
      s.slashes.push({a,b:pos(p),end:m.t+30});
      if(!had||s.slashes.length>=5)sheath(m,p,s,lv);else p.skillCd[1]=0;
    }else{
      spend(m,p,i,cost);s.snow={end:m.t+10,lv,first:true};fx(m,p,i);attributes(m,p);
    }
    return true;
  }
  function hellagur(m,p,i,q,lv,cost){
    const s=S(p);
    if(i===0){
      if(p.root23>0)return false;
      const v=direction(p,q),from=pos(p),tip=trace(m,p,v,9.5);
      const len=d(from,tip),end=advance(from,v,Math.min(8,len));
      spend(m,p,i,cost);fx(m,p,i,tip,null,{duration:d(from,end)/17});
      s.dash={from,v,tip,len,end,start:m.t,duration:d(from,end)/17,hit:new Set(),counter:takeCounter(m,p),
        n:5+5*lv+.55*p.ad+.025*missing(p)};
      runDash(m,p,s.dash);
    }else if(i===1){
      spend(m,p,i,cost);s.block=m.t+1;s.blocked=false;s.banked=true;fx(m,p,i);attributes(m,p);
    }else{
      const count=tiers(m,p),v=direction(p,q),lag=Math.max(.2,.35*Math.min(1,(m.base149k(p).as||.76)/p.as));
      spend(m,p,i,cost);s.banked=true;
      s.volley={v,count,lv,next:m.t+lag,end:m.t+2*lag+.15*(count-1),index:0,counter:takeCounter(m,p)};
      fx(m,p,i,advance(p,v,11),null,{count,windup:lag});attributes(m,p);
    }
    return true;
  }
  function runDash(m,p,c){
    const s=S(p),progress=c.duration>EPS?Math.min(1,(m.t-c.start)/c.duration):1;
    place(p,advance(c.from,c.v,d(c.from,c.end)*progress));
    for(const u of line(m,p,c.from,c.v,Math.min(c.len,d(c.from,p)+1.5),4)){
      if(c.hit.has(u)||!m.clearLine23(c.from,u)||!hit(m,p,u,c.n,0))continue;
      c.hit.add(u);counter(m,p,u,c.counter);
      if(!c.counted){s.count=Math.min(3,s.count+1);c.counted=true;}
      if(!c.main&&hero(u)){c.main=u;onhit(m,p,u,1);moonHeal(m,p,u);}
    }
    if(progress>=1-EPS){
      if(!c.main&&c.hit.size){const u=primary(c.hit,c.from);onhit(m,p,u,1);moonHeal(m,p,u);}
      s.dash=null;
    }
  }
  function volley(m,p,r){
    while(r.index<r.count&&m.t+EPS>=r.next&&p.alive){
      const crit=Math.random()<(p.critChance||0),n=(15*r.lv+.95*p.ad)*(crit?1.3:1);
      const hits=[];
      fx(m,p,2,advance(p,r.v,11),'slash',{index:r.index,count:r.count});
      for(const u of line(m,p,p,r.v,11,4)){
        if(!hit(m,p,u,n+.03*missing(u),2))continue;
        counter(m,p,u,r.counter);hits.push(u);
      }
      const u=primary(hits,p);
      if(u){
        onhit(m,p,u,.25,false,!!r.proc);
        if(!r.proc){moonHeal(m,p,u);r.proc=true;}
      }
      r.index++;r.next+=.15;
    }
    if(m.t+EPS>=r.end)S(p).volley=null;
  }
  function finish(m,p,s,manual){
    const f=s.fists;if(!f)return false;
    const amount=f.boosted?f.bonus:manual?.4*reserve(m,p):0;
    s.fists=null;s.extraCd=cd(m,p,3);
    const hitList=cone(m,p,f.v,8,90),u0=primary(hitList,p);
    fx(m,p,3,advance(p,f.v,8),'finish');
    for(const u of hitList){
      const damage=missing(u)*(hero(u)?.06:.03)*(Math.random()<(p.critChance||0)?.75*(p.critDamage||2):1);
      if(hit(m,p,u,damage+(u===u0?amount:0),3)&&hero(u))mark(m,p,u,4);
    }
    attributes(m,p);return true;
  }
  function chongyue(m,p,i,q,lv,cost){
    const s=S(p),v=direction(p,q||p);
    if(i===0){
      const n=Math.min(d(p,q),5.5);
      if(p.root23>0&&n>EPS)return false;
      const end=trace(m,p,v,n),a=pos(p);
      spend(m,p,i,cost);
      const amount=reserve(m,p,.5);fx(m,p,i,end,null,{dx:v.x,dz:v.z});place(p,end);
      const hits=line(m,p,p,v,3,3).filter(u=>m.clearLine23(a,u)),u0=primary(hits,p);
      let back=false;
      for(const u of hits){
        const held=u.root23>0||u.stun>0||u.air149y?.until>m.t;
        if(!hit(m,p,u,35+30*lv+.85*bonus(m,p)+(u===u0?amount*.4:0),0)||!hero(u))continue;
        mark(m,p,u,4);
        if(held&&!back&&!(s.refund>m.t+EPS)){
          s.refund=m.t+.75;s.recharge-=Math.min(3,cd(m,p,0)/2);back=true;charge(m,p);
        }
      }
    }else if(i===1){
      spend(m,p,i,cost);
      const r=reserve(m,p)?8.05:7;
      const targets=cone(m,p,v,r,110),u0=targets.filter(hero).sort((a,b)=>along(b,p,v)/(d(p,b)||1)-along(a,p,v)/(d(p,a)||1)||d(p,a)-d(p,b))[0];
      fx(m,p,i,advance(p,v,r),null,{r});
      s.drop={at:m.t+.45,hits:[],main:u0,v,n:p.ad*.5};
      for(const u of targets)if(hit(m,p,u,25+25*lv+.55*p.ad,1)){
        if(hero(u))mark(m,p,u,4);
        if(u.alive&&!u.boss23&&!u.epic163&&!u.objective&&!unstop(u)){
          m.air149y(p,u,.45);
          if(u.air149y)u.air149y.until=Math.min(u.air149y.until,m.t+(u.stun||0));
        }
        s.drop.hits.push(u);
      }
    }else if(i===3){
      if(s.fists){
        if(q&&d(p,q)>EPS)s.fists.v=v;
        return finish(m,p,s,true);
      }
      spend(m,p,i,0,0);
      const amount=reserve(m,p);
      s.fists={end:m.t+4,hits:new Map(),v,boosted:amount>0,bonus:.4*amount};
      fx(m,p,i);attributes(m,p);
    }else{
      if(p.root23>0)return false;
      const n=Math.min(8,d(p,q));if(n<EPS)return false;
      spend(m,p,i,cost);
      s.grab={v,n,lv,from:pos(p),begin:m.t+.35,end:m.t+.65,boosted:s.empower};
      fx(m,p,i,advance(p,v,n));
    }
    return true;
  }
  function grapple(m,p,g){
    if(m.t+EPS<g.begin)return;
    if(!g.tip){
      g.tip=trace(m,p,g.v,g.n);
      for(const u of m.units){
        if(!building(u)||!u.alive)continue;
        const r=u.kind==='base'?4:1.7;
        const w=lateral(u,p,g.v),distance=along(u,p,g.v);
        if(distance>0&&w<r&&distance-Math.sqrt(r*r-w*w)<d(p,g.tip))g.tip=advance(p,g.v,Math.max(0,distance-Math.sqrt(r*r-w*w)));
      }
      g.len=d(g.from,g.tip);g.wall=g.len<g.n-EPS;fx(m,p,2,g.tip,'grab');
    }
    const t=Math.min(1,(m.t-g.begin)/.3),len=Math.max(0,t*g.len);
    if(!g.u){
      const u=line(m,p,g.from,g.v,len+Math.min(.7,g.len-len),3).find(u=>hero(u)&&!unstop(u));
      if(u){
        g.u=u;
        control(m,p,u,'stun',Math.max(.05,g.end-m.t));
        if(g.boosted)g.amount=reserve(m,p);
      }
    }
    place(p,advance(g.from,g.v,len));
    if(g.u?.alive)place(g.u,advance(g.from,g.v,Math.max(0,len-.6)));
    if(m.t+EPS>=g.end){
      const u=g.u;
      fx(m,p,2,p,'slam',{wall:g.wall});
      if(u?.alive&&hit(m,p,u,60+100*g.lv+1.1*bonus(m,p)+.4*(g.amount||0),2)){
        mark(m,p,u,4);slow(m,p,u,.2+.1*g.lv);
        if(g.wall)control(m,p,u,'stun',.6);
        refund(m,p);
      }
      S(p).grab=null;
    }
  }
  for(const k of ['control23','air149y'])P[k]=function(p,...a){
    const u=k==='air149y'?a[0]:p;
    if(unstop(u))return false;
    return O[k].call(this,p,...a);
  };
  function smokeOf(m,p){
    if(p?.hero!=='crownslayer'||!p.alive)return null;
    const c=S(p).smoke;
    return c&&c.end>m.t+EPS?c:null;
  }
  function concealed(m,p){
    const s=S(p),c=smokeOf(m,p);
    return s.hide>m.t+EPS||!!c&&d(p,c)<=12&&!(s.exposed>m.t+EPS);
  }
  const revealed=(src,p)=>src.some(x=>x.detectR>0&&d(x,p)<=x.detectR);
  P.visionSources=function(team,...a){
    const result=O.visionSources.call(this,team,...a);
    let out=result;
    for(const p of this.players)if(p.team===team&&p.hero==='crownslayer'){
      const c=smokeOf(this,p);
      if(c){if(out===result)out=result.slice();out.push({x:c.x,z:c.z,r:12,detectR:0,kind:'smoke250'});}
    }
    return out;
  };
  P.visible=function(team,u,sources,...a){
    if(team&&u?.team!==team&&u?.hero==='crownslayer'&&u.alive){
      const src=sources||this.visionSources(team),c=smokeOf(this,u);
      if(revealed(src,u))return true;
      if(concealed(this,u))return false;
      if(c&&d(c,u)>12&&!src.some(v=>d(v,c)>12&&d(v,u)<=v.r))return false;
    }
    return O.visible.call(this,team,u,sources,...a);
  };
  function sees(m,p,u,src,shown){
    if(building(u))return true;
    const c=smokeOf(m,p);
    if(c&&d(c,u)<=12&&d(c,p)>12&&!revealed(src,p))return false;
    if(hero(u))return shown;
    return d(p,u)<=16&&!concealed(m,p);
  }
  const other=p=>p.team==='A'?'E':'A';
  function scout(m,p){
    const s=S(p),team=other(p),src=m.visionSources(team),shown=m.visible(team,p,src);
    if(!s.refreshedAt||m.t-Math.max(s.combat,s.refreshedAt)>=4-EPS)s.refreshedAt=0;
    let watched=false;
    for(const u of m.units){
      if(!u.alive||u.team===p.team||!(hero(u)||neutral(u)))continue;
      const seen=sees(m,p,u,src,shown),h=s.seen.get(u)||{};
      if(hero(u)&&seen)watched=true;
      if(!seen&&h.visible)h.lost=m.t;
      if(!seen&&h.lost!=null&&m.t-h.lost>=.3-EPS&&!(h.cool>m.t+EPS))h.ready=true;
      if(seen)h.lost=null;
      h.visible=seen;s.seen.set(u,h);
    }
    if(s.watched&&!watched&&!s.refreshedAt&&p.skillCd[1]>EPS){p.skillCd[1]=0;s.refreshedAt=m.t||EPS;}
    s.watched=watched;
  }
  function assassinHit(m,p,u,n,i,group,factor=0,basic=false){
    const s=S(p),view=s.seen.get(u),pierce=view?.ready&&!(view.cool>m.t+EPS)&&!(p.seal23>0||p.passiveSeal250>m.t);
    const boosted=!building(u)&&s.q&&s.count<3&&!group.enhanced&&(basic||i===1||i===3);
    const run=()=>{
      if(!hit(m,p,u,n,i))return false;
      if(factor)onhit(m,p,u,factor,i===3);
      return true;
    };
    if(!(pierce?withValue(m,'pierce250',{owner:p,u},run):run()))return false;
    if(pierce){
      view.ready=false;view.cool=m.t+6;view.lost=null;
      if(!group.healed){
        group.healed=true;
        regen(m,p,20+5*(p.level-1)+.35*p.ap+missing(p)*(.08+.01*Math.floor(bonus(m,p)/90)));
      }
    }
    if(boosted&&p.alive){
      s.count++;group.enhanced=true;
      hit(m,p,u,20+4*rank(p,0)+.35*bonus(m,p),3);attributes(m,p);
    }
    return true;
  }
  function closeKnife(m,p,s,q){
    const lv=rank(p,0),count=s.count;
    s.q=null;s.count=0;p.skillCd[0]=cd(m,p,0);
    if(!q)return;
    const v=direction(p,q),n=40+30*lv+.8*bonus(m,p)+count*(10+5*lv+.15*p.ad);
    fx(m,p,0,advance(p,v,10),'cut',{count});
    let first=true,lock=false;
    const group={};
    for(const u of line(m,p,p,v,10,2.2)){
      if(!assassinHit(m,p,u,n*(first?1:[.75,.8,.85,.9,1][lv-1]),0,group))continue;
      first=false;
      if(!lock&&hero(u)){
        if(count<2)slow(m,p,u,count?.9:.1,count?.55:.1);
        else control(m,p,u,count===2?'root23':'stun',count===2?.55:.75);
        lock=true;
      }
    }
    s.cut=m.t+.2;attributes(m,p);
  }
  function jump(m,p,s){
    const a=s.jump;
    if(busy(m,p)||p.root23>0||d(a.last,p)>.5){s.jump=null;return;}
    const t=Math.min(1,(m.t-a.start)/a.duration),q=advance(a.from,a.v,a.len*t);
    if(m.nav.walkClear24(q.x,q.z)){place(p,q);a.last=pos(q);}
    if(t>=1-EPS){
      s.jump=null;fx(m,p,1,p,'land');
      const list=around(m,p,p,4.5),u0=primary(list,p),group={};
      for(const u of [u0,...list.filter(u=>u!==u0)])if(u)assassinHit(m,p,u,(.75+.05*a.lv)*p.ad+.65*bonus(m,p),1,group,u.kind==='minion'?1:1.25);
    }
  }
  function smoke(m,p,s){
    if(s.cast&&m.t+EPS>=s.cast.at){
      s.smoke={...pos(p),end:s.cast.at+5,next:s.cast.at+1,migrate:s.cast.brush};
      s.cast=null;fx(m,p,2,p,'smoke');
    }
    const c=s.smoke;if(!c)return;
    while(c.next<=Math.min(m.t,c.end)+EPS){p.hp=Math.max(1,p.hp*.98);c.next++;}
    if(m.t+EPS>=c.end)s.smoke=null;
  }
  function crownslayer(m,p,i,q,lv,cost){
    const s=S(p);
    if(i===0){
      if(s.q){closeKnife(m,p,s,q);return true;}
      scout(m,p);
      spend(m,p,i,cost,0);s.count=0;s.q={end:m.t+5};s.hide=m.t+.5;s.haste=m.t+3;
      fx(m,p,i);attributes(m,p);scout(m,p);
    }else if(i===1){
      if(p.root23>0)return false;
      const v=direction(p,q),to=trace(m,p,v,Math.min(10.5,d(p,q)),true),len=d(p,to);
      if(len<EPS&&d(p,q)>EPS)return false;
      spend(m,p,i,cost);
      s.jump={from:pos(p),last:pos(p),v,len,start:m.t,duration:Math.max(.01,len/44),lv};
      fx(m,p,i,to,null,{duration:s.jump.duration});
    }else if(i===3){
      const u=target(m,p,q,12,true);if(!u)return false;
      const team=other(p),src=m.visionSources(team),canDash=!building(u)&&!sees(m,p,u,src,m.visible(team,p,src));
      if(d(p,u)>p.range+EPS&&!canDash)return false;
      const v=direction(p,u),to=canDash?trace(m,p,v,Math.max(0,d(p,u)-1.35),true):pos(p);
      if(canDash&&(p.root23>0||d(to,u)>2.5))return false;
      spend(m,p,i,cost);fx(m,p,i,u);place(p,to);p.cd=0;
      const n=20*lv+(.65+.1*lv)*p.ad+.35*bonus(m,p);
      // The normal structure spell modifier is 55%. This single-target strike is 75%.
      assassinHit(m,p,u,n*(building(u)?.75/.55:Math.random()<(p.critChance||0)?1.55:1),3,{},.65);
      s.cut=0;s.buffer=null;s.recovery=m.t+.5*Math.min(1,m.base149k(p).as/p.as);
    }else if(s.smoke){
      const c=s.smoke;
      if(c.migrate&&!BRUSH9.at(m.map,p)){
        c.migrate=false;Object.assign(c,pos(p));fx(m,p,i,c,'smoke',{migrated:true});return true;
      }
      s.smoke=null;fx(m,p,2,c,'explode');
      for(const u of around(m,p,c,12)){
        if(hit(m,p,u,50+150*lv+1.25*p.ap,2,true)&&hero(u)&&u.alive){
          u.blindUntil250=m.t+2;u.target=null;u.attackUntil=0;
        }
      }
    }else{
      if(s.cast)return false;
      spend(m,p,i,cost);p.hp=Math.max(1,p.hp*.9);
      s.cast={at:m.t+.5,brush:!!BRUSH9.at(m.map,p)};fx(m,p,i);
    }
    return true;
  }
  const mods={qiubai,hellagur,chongyue,crownslayer};
  const motion=s=>s.jump||s.grab||s.dash;
  function targetOnly(m,p,i){
    const x=def(m,p,i);
    return x?.shape==='target'||x?.aggro170?.startsWith('targeted')||p.hero==='crownslayer'&&i===3||p.hero==='duke234'&&i===2;
  }
  P.opSkill250=function(p,i,q){
    const s=S(p),lv=rank(p,i);
    if(!lv||this.result||busy(this,p)||p.silence23>0||motion(s)||s.volley||s.recovery>this.t+EPS)return false;
    if(q!=null&&!point(q))return false;
    const sk=def(this,p,i);
    if(!q&&!sk.self&&!(p.hero==='crownslayer'&&i===0&&!s.q)&&!(p.hero==='chongyue'&&i===3))return false;
    if(blind(this,p)&&targetOnly(this,p,i))return false;
    const recast=p.hero==='crownslayer'&&(i===0&&s.q||i===2&&s.smoke)||p.hero==='chongyue'&&i===3&&s.fists;
    const cost=recast?0:sk.manaRanks250?.[lv-1]??sk.mana;
    charge(this,p);
    if(!recast&&((i===3?s.extraCd:p.skillCd[i])>EPS||i===chargeSlot(p)&&!s.charges||p.mp+EPS<cost))return false;
    return mods[p.hero](this,p,i,q,lv,cost);
  };
  P.skill=function(p,i,q,...a){
    if(is(p)){
      if(!Number.isInteger(i)||i<0||i>(four(p)?3:2)||p.court234?.body&&i>1||q!=null&&!point(q))return false;
      const s=S(p);
      if(s.cut>this.t+EPS&&i!==3){
        if(!rank(p,i)||busy(this,p)||this.result||p.silence23>0||s.buffer)return false;
        s.buffer={i,q:q&&{...pos(q),target:q.target}};return true;
      }
    }
    if(blind(this,p)&&targetOnly(this,p,i))return false;
    return O.skill.call(this,p,i,q,...a);
  };
  P.intent=function(id,c,...a){
    if(!c||typeof c.type!=='string')return false;
    const p=this.players.find(v=>v.id===id);
    if(is(p)){
      const s=S(p);
      if(c.type==='skill'){
        if(this.result||p.bot||!p.alive)return false;
        if(c.i===4){
          if(p.hero!=='chongyue'||p.court234?.body||s.grab)return false;
          s.empower=!s.empower;return true;
        }
        const target=c.target??c.target199;
        if(target!=null){if(typeof target!=='string'||!point(c.p))return false;c={...c,p:{...c.p,target}};}
        if(!Number.isInteger(c.i)||c.i<0||c.i>3||c.p!=null&&!point(c.p))return false;
        if(c.p?.target!=null&&typeof c.p.target!=='string')return false;
      }
      if((motion(s)||s.recovery>this.t+EPS||s.volley)&&['recall','summon','attack','item160','heal'].includes(c.type))return false;
    }
    if(blind(this,p)&&(['attack','talulahExtra','kaltsitCommand201'].includes(c.type)||c.type==='skill'&&targetOnly(this,p,c.i)||c.type==='summon'&&['ignite','exhaust','smite'].includes(p.summons?.[c.i])||c.type==='item160'&&(c.target||c.target199)))return false;
    return O.intent.call(this,id,c,...a);
  };
  P.attack=function(p,u,...a){
    if(blind(this,p)||is(p)&&(motion(S(p))||S(p).volley||S(p).recovery>this.t+EPS||S(p).cut>this.t+EPS))return false;
    return O.attack.call(this,p,u,...a);
  };
  for(const k of ['move','navigate','summon'])P[k]=function(p,...a){
    if(is(p)&&motion(S(p)))return false;
    if(k==='summon'&&(blind(this,p)&&['ignite','smite','exhaust'].includes(p.summons?.[a[0]])||is(p)&&S(p).recovery>this.t+EPS))return false;
    return O[k].call(this,p,...a);
  };
  function death(m,p){
    const s=S(p);if(s.dead)return;
    if(s.q)p.skillCd[0]=cd(m,p,0);
    if(s.fists)s.extraCd=cd(m,p,3);
    const {gate,charges,learned,recharge,extraCd}=s;
    states.delete(p);const next=S(p);
    Object.assign(next,{gate,charges,learned,recharge,extraCd,dead:true});delete p.blindUntil250;
  }
  function update(m,p,dt){
    charge(m,p,dt);
    const s=S(p);s.extraCd=Math.max(0,s.extraCd-dt*(p.buffs.blue?1.2:1));
    if(!p.alive){death(m,p);return;}
    if(s.dead){s.dead=false;m.stats(p);}
    for(const [u,x] of s.marks)if(!u.alive||x.end<=m.t+EPS)s.marks.delete(u);
    if(p.hero==='qiubai'){
      if(s.slashes.length)s.slashes=s.slashes.filter(x=>x.end>m.t+EPS);
      if(s.snow&&s.snow.end<=m.t+EPS){
        const lv=s.snow.lv;s.snow=null;fx(m,p,2,p,'snow');
        for(const u of around(m,p,p,9))if(hit(m,p,u,100+100*lv+bonus(m,p)+.8*p.ap,2,true))petal(m,p,u,true);
      }
    }else if(p.hero==='hellagur'){
      if(s.dash)runDash(m,p,s.dash);
      if(s.volley)volley(m,p,s.volley);
    }else if(p.hero==='chongyue'){
      if(s.power>0&&m.t>s.combat+4){
        s.power*=Math.pow(.88,Math.min(dt,m.t-s.combat-4));if(s.power<1)s.power=0;
      }
      if(s.shield){
        const h=s.shield,end=m.t-h.start;
        h.left-=h.base*.5*Math.max(0,Math.min(dt,end-2));
        if(end>=4-EPS||h.left<=EPS)s.shield=null;
      }
      if(s.drop&&m.t+EPS>=s.drop.at){
        const r=s.drop;s.drop=null;
        fx(m,p,1,r.main||advance(p,r.v,7),'drop');
        for(const u of r.hits)if(hit(m,p,u,r.n,1)&&u===r.main&&wall(m,u))control(m,p,u,'stun',.7);
      }
      if(s.fists&&m.t+EPS>=s.fists.end)finish(m,p,s,false);
      if(s.grab)grapple(m,p,s.grab);
    }else{
      smoke(m,p,s);scout(m,p);
      if(s.q&&m.t+EPS>=s.q.end)closeKnife(m,p,s);
      if(s.jump)jump(m,p,s);
      if(s.buffer&&m.t+EPS>=s.cut){const b=s.buffer;s.buffer=null;m.skill(p,b.i,b.q);}
    }
    if(p.alive)attributes(m,p);
  }
  P.tick=function(...a){
    const before=this.t;
    const out=O.tick.apply(this,a),dt=this.t-before;
    if(dt>0&&!this.result)for(const p of this.players){
      if(p.blindUntil250&&(!p.alive||p.blindUntil250<=this.t+EPS))delete p.blindUntil250;
      if(is(p))update(this,p,dt);
    }
    return out;
  };
  P.ai=function(p,...a){
    const r=O.ai.call(this,p,...a);
    if(!is(p)||!p.bot||!p.alive||this.result||busy(this,p)||p.silence23>0||
        this.trainingState176?.controls.ai===false&&(this.c.training176===true||this.c.devSandbox===true))return r;
    const s=S(p);if(motion(s)||s.think>this.t)return r;s.think=this.t+.28;
    const list=this.enemies(p,16).filter(u=>enemy(this,p,u)&&(u.team!=='N'||p.lane==='jungle'||u.target===p.id));
    const u=primary(list,p);if(!u)return r;
    const len=d(p,u),cast=(i,q=u)=>this.skill(p,i,q);
    if(p.hero==='qiubai'){
      if(hero(u)&&len<=11&&cast(2))return r;
      if(marked(this,p,u)&&cast(1))return r;
      if(!cast(0)&&len<=11.5&&(len>7||s.slashes.length))cast(1);
    }else if(p.hero==='hellagur'){
      if(hero(u)&&len<=11&&!s.banked&&cast(1))return r;
      if(hero(u)&&len<=11&&tiers(this,p)>=2&&cast(2))return r;
      if(len<=9.5)cast(0);
    }else if(p.hero==='chongyue'){
      s.empower=s.power>0;
      if(len<=7&&cast(1))return r;
      if(len<=8.5&&cast(0,advance(p,direction(p,u),Math.max(0,len-1.5))))return r;
      if(hero(u)&&len<=8&&cast(2,advance(p,direction(p,u),8)))return r;
      if(len<=8&&(!s.fists||s.fists.end<this.t+1))cast(3);
    }else{
      if(s.q&&(s.count>=3||s.q.end<this.t+.5)&&cast(0))return r;
      if(!s.q&&len<=12&&cast(0))return r;
      if(s.hide>this.t+.2)return r;
      if(len<=12&&cast(3))return r;
      if(hero(u)&&len<11&&(!s.smoke||s.smoke.end<this.t+1)&&cast(2))return r;
      if(len>6&&len<=13)cast(1);
    }
    return r;
  };
  function view(m,p,visible){
    const s=S(p),c=smokeOf(m,p),left=end=>Math.max(0,(end||0)-m.t);
    return {extraLv:rank(p,3),extraCd:s.extraCd,charges:s.charges,chargeCd:s.recharge,count:s.count,
      activeQ:left(s.q?.end),activeE:left(s.fists?.end||s.block),activeR:left(c?.end||s.snow?.end||s.grab?.end||s.volley?.end),
      power:s.power,powerMax:p.hero==='chongyue'?p.maxHp*.18:0,empower:s.empower,
      smoke:c?{x:c.x,z:c.z,r:12}:null,slashes:slashes(s),
      marks:[...s.marks].filter(([u])=>visible.has(u.id)).map(([u,x])=>({id:u.id,n:x.n})),
      blind:left(p.blindUntil250),shield:s.shield?.left||0,newMoon:!!s.banked,counter:left(s.counter),
      slashesReady:p.hero==='hellagur'?s.peaks.reduce((n,v,i)=>v>m.t+EPS?i+2:n,1):0,concealed:p.hero==='crownslayer'&&concealed(m,p)};
  }
  P.snapshot=function(team,...a){
    const snap=O.snapshot.call(this,team,...a);
    const visible=new Set(snap.units.map(u=>u.id)),players=new Map(this.players.map(p=>[p.id,p]));
    for(const row of snap.units){
      if(row.kind!=='hero')continue;
      const p=players.get(row.id);if(!p)continue;
      if(is(p)){
        const data=view(this,p,visible);
        row.op250=data;
        if(data.shield)row.shield=(row.shield||0)+data.shield;
      }else if(blind(this,p))row.op250={blind:p.blindUntil250-this.t};
    }
    // An enemy in vision can see a smoke field even while its owner is hidden.
    // Relay only its centre/radius, never the hidden player ID or position.
    if(team){
      const witness=snap.units.find(u=>u.team===team&&hero(u));
      if(witness)for(const p of this.players){
        if(p.team===team||visible.has(p.id))continue;
        const field=smokeOf(this,p);
        if(!field||!snap.vision.some(src=>d(src,field)<=src.r))continue;
        (witness.smokeAreas250??=[]).push({x:field.x,z:field.z,r:12});
      }
    }
    return snap;
  };
})(Match);
