'use strict';

// Embed these changes in the existing HEX-007 installer rather than layering another
// damage/stats wrapper on every simulation tick. A missing or duplicated anchor is an error.
function replaceOne(source, before, after) {
  const start = source.indexOf(before);
  if (start < 0 || source.indexOf(before,start+before.length) !== -1) {
    throw Error('HEX-008 expected one source anchor: '+before.slice(0,140));
  }
  return source.slice(0,start)+after+source.slice(start+before.length);
}
function replaceSpan(source,start,end,replacement) {
  const a=source.indexOf(start), b=source.indexOf(end,a+start.length);
  if(a<0||b<0||source.lastIndexOf(start)!==a) throw Error('HEX-008 missing span: '+start);
  return source.slice(0,a)+replacement+source.slice(b);
}

function applyOperatorCore(source) {
  const change=(a,b)=>{source=replaceOne(source,a,b);};
  const span=(a,b,c)=>{source=replaceSpan(source,a,b,c);};
  change('function own(m,u){','function operator(m,u){return u?.kind===\'hero\' && m.players.includes(u);}\n function own(m,u){');
  change('const legal=(m,p,u,r=Infinity)=>u?.alive&&','const legal=(m,p,u,r=Infinity)=>operator(m,u)&&u.alive&&');
  change('function control(m,u,kind,t){if(u?.alive)','function control(m,u,kind,t){if(operator(m,u)&&u.alive)');
  change('function shield(m,p,u,n,t,key){if(!u?.alive)','function shield(m,p,u,n,t,key){if(!operator(m,u)||!u.alive)');
  change('function heal(m,p,u,n){return derived','function heal(m,p,u,n){if(!operator(m,u))return 0;return derived');
  change('function packet(m,p,u,n,magic=true){if(!u?.alive)','function packet(m,p,u,n,magic=true){if(!operator(m,u)||!u.alive)');
  change('function restat(m,p,ratio=false){if(!hero(p))','function restat(m,p,ratio=false){if(!operator(m,p))');
  span(' function refreshNativeM3',' function nativeSummoner', '');
  change("function useWard(m,p,u,slot){if(!m.hexHas206(p,'C05')||p===u||!hero(u)","function useWard(m,p,u,slot){if(!m.hexHas206(p,'C05')||p===u||!operator(m,u)");
  change("if(!hero(p)||!m.hexHas206(p,'A04'))","if(!operator(m,p)||!m.hexHas206(p,'A04'))");
  change("if((s.stacks.A04||0)>=10&&hero(target)&&ready","if((s.stacks.A04||0)>=10&&operator(m,target)&&ready");
  change("damage:(10+1.5*p.level+.06*extraAD(m,p)+.04*(p.ap||0))","damage:(10+1.5*p.level+.06*Math.max(0,m.hexNativeAttribute208(p,'ad')-baseStat(m,p,'ad','adPer'))+.04*m.hexNativeAttribute208(p,'ap'))");
  change("hp=(60+8*p.level)*(1+contract*.01)","hp=60+8*p.level");
  span("const ally=nearFriends(m,p,12).filter(q=>m.hexHas206(q,'A05'))","emit(m,p,'section',{to:u.id","");
  change("if(!hero(p)||p.team===source.team)","if(!operator(m,p)||p.team===source.team)");
  change("if(!p.alive||info.derived||info.source!==p)return;","if(!p.alive||!operator(m,u)||info.derived||info.source!==p)return;");
  change("function incoming(m,p,u,loss,absorbed,info){if(!hero(u)","function incoming(m,p,u,loss,absorbed,info){if(!operator(m,u)");
  change("&&loss>0&&p?.alive&&!building(p)&&D(u,p)<=18","&&loss>0&&operator(m,p)&&p.alive&&D(u,p)<=18");
  span(' function updateMobs(m)', ' P.hexInstalled206=true;',String.raw` 
 P.hexOperator208=function(u){return operator(this,u);};
 P.hexNativeAttribute208=function(p,key){
   const values=p?.hex206?.nativeAttributes208;
   if(!enabled(this)||!values||this.hexNativeReading208===p)return p?.[key]??0;
   return values[key]??p[key]??0;
 };
 function originalSummonBasic(m,source,target,info){
   if(info.derived||!operator(m,target)||!source?.alive)return false;
   if(source.kaltsitPet201)return info.slot==null&&m.basicItem160?.from===source.id&&m.basicItem160.primary===target.id;
   if(source.ewShadow195){const shot=m.ewHitContext195;return shot?.source==='shadow'&&shot.actor===source.id&&shot.target===target.id;}
   return source.kind==='summon'&&info.basic&&info.primaryId===target.id;
 }

`);
  change("return !!p?.hex206?.selected?.includes(id);","return operator(this,p)&&!!p.hex206?.selected?.includes(id);");
  change("function(p,fam){let rank=0;","function(p,fam){if(!operator(this,p))return 0;let rank=0;");
  change("if(!enabled(this)||!p||!c||S(p).selected","if(!enabled(this)||!operator(this,p)||!c||S(p).selected");
  change("if(!enabled(this)||this.result||!p)return null","if(!enabled(this)||this.result||!operator(this,p))return null");
  change("if(!enabled(this)||!c||!p)return false","if(!enabled(this)||!c||!operator(this,p))return false");
  change("allStats(this,true);updateMobs(this);emit","allStats(this,true);emit");
  change("if(!enabled(this)||this.result||!p||!internal","if(!enabled(this)||this.result||!operator(this,p)||!internal");
  span(' P.stats=function(p,...a){','s.baseAD??=p.ad;',String.raw` P.stats=function(p,...a){
   if(!enabled(this)||!operator(this,p))return O.stats.call(this,p,...a);
   const beforeHp=p.hp,beforeMax=p.maxHp,s=S(p),previousSolo=s.soloActive208;
   const previousNativeMax=s.nativeAttributes208?.maxHp;
   const previous=this.hexNativeReading208;this.hexNativeReading208=p;
   let out;try{out=O.stats.call(this,p,...a);}finally{this.hexNativeReading208=previous;}
   const native=s.nativeAttributes208||(s.nativeAttributes208={});
   for(const key of ['maxHp','ad','as','ap','armor','mr','speed','range'])native[key]=p[key]??0;
   `);
  change("if(this.hexHas206(p,'UP02-V')&&nearFriends(this,p,12).length===0){","const hasSolo=this.hexHas206(p,'UP02-V');s.soloActive208=hasSolo&&nearFriends(this,p,12).length===0;if(s.soloActive208){");
  change("s.lastRawAD=rawAD;refreshNativeM3(this,p);return out;",String.raw`s.lastRawAD=rawAD;
  // Legacy stat calculation clamps HP before Hex extends its ceiling. Restore
  // that precise clamp only; native form changes, damage and death keep their effects.
  if(p.alive&&Number.isFinite(beforeHp)&&beforeMax>0){
    if(hasSolo&&previousSolo!==undefined&&previousSolo!==s.soloActive208){
      p.hp=cl(beforeHp/beforeMax*p.maxHp,1,p.maxHp);
    }else if((def||s.soloActive208||s.stacks.UC04>0)&&beforeMax>native.maxHp&&
        beforeHp>native.maxHp&&p.hp===native.maxHp&&previousNativeMax===native.maxHp){
      p.hp=Math.min(beforeHp,p.maxHp);
    }
  }
  return out;`);
  change("P.hexShopMultiplier206=function(p){if(!enabled(this))","P.hexShopMultiplier206=function(p){if(!enabled(this)||!operator(this,p))");
  change("if(enabled(this)&&hero(p)){const s=S(p),gain","if(enabled(this)&&operator(this,p)){const s=S(p),gain");
  change("if(owner){useWard(this,owner,u);","if(owner&&operator(this,u)){useWard(this,owner,u);");
  change("P.hexLethal206=function(attacker,u){if(!enabled(this)||u.hp>0","P.hexLethal206=function(attacker,u){if(!enabled(this)||!operator(this,u)||u.hp>0");
  change("P.skill=function(p,i,q,...a){if(!enabled(this)||!hero(p))","P.skill=function(p,i,q,...a){if(!enabled(this)||!operator(this,p))");
  change("if(!derivedFlag&&hero(u)&&this.fountainPulseTarget199","if(!derivedFlag&&operator(this,u)&&this.fountainPulseTarget199");
  change("if(hero(u)&&h&&h.team!==u.team){S(u).combatAt","if(operator(this,u)&&h&&h.team!==u.team){S(u).combatAt");
  change("this.hexHit206?.(h,u,info);if(!derivedFlag&&p!==h&&ctx&&hero(u)&&this.hexHas206(h,'C04')", "if(operator(this,u))this.hexHit206?.(h,u,info);if(p!==h&&originalSummonBasic(this,p,u,info)&&this.hexHas206(h,'C04')");
  change("shield(this,h,h,amount,3,'C04');shield(this,h,p,amount,3,'C04');","shield(this,h,h,amount,3,'C04');");
  change("this.hexKill206?.(h,u,{derived:derivedFlag,source:p});if(hero(u)&&!derivedFlag)","if(operator(this,u))this.hexKill206?.(h,u,{derived:derivedFlag,source:p});if(operator(this,u)&&!derivedFlag)");
  change("}}}}if(hero(u)){const s=S(u);","}}}}if(operator(this,u)){const s=S(u);");
  change("else if(hero(u)&&D(p,u)<=12)summonSection", "else if(operator(m,u)&&D(p,u)<=12)summonSection");
  change("if(building(u)||u.hexMirror206","if((hero(u)&&!operator(m,u))||building(u)||u.hexMirror206");
  change("this.enemies(p,z.r,z))if(!building(u)){","this.enemies(p,z.r,z))if(operator(this,u)){");
  span('  if(this.t>=(this.hex206.auraHealAt||0))', 'this.units=this.units.filter(u=>!u.hexSection206||u.alive);','  ');
  change("this.units.filter(u=>!u.hexSection206||u.alive);updateMobs(this);","this.units.filter(u=>!u.hexSection206||u.alive);");
  return source;
}

// Native deployables read owner stats synchronously, including while a shadow is
// firing. Limit the change to their inheritance formulas at the original read sites.
function applyOperatorNativeBodies(source,reverse=false){
  const use=(anchor,keys,receiver='this')=>{
    let revised=anchor;
    for(const key of keys){
      revised=revised.replace(new RegExp('\\bp\\.'+key+'\\b','g'),
        '('+receiver+".hexNativeAttribute208?.(p,'"+key+"')??p."+key+')');
    }
    if(anchor===revised)throw Error('HEX-008 empty inheritance substitution: '+anchor);
    source=reverse?replaceOne(source,revised,anchor):replaceOne(source,anchor,revised);
  };
  use('maxHp:chess?0:p.maxHp*.25',['maxHp']);
  use('maxHp:Math.round(250+p.maxHp*.30)',['maxHp']);
  use('maxHp:Math.round(300+p.maxHp*.2),ad:Math.round(30+this.artsPower160(p)*.35),armor:20,mr:20,range:p.range+6,speed:p.speed*1.1',['maxHp','speed']);
  use('maxHp:p.maxHp*1.5,armor:0,mr:0,range:p.range,ad:p.ad*.08',['maxHp','ad']);
  use('maxHp:p.maxHp*v.hp,armor:0,mr:0,ad:0,range:0,speed:0',['maxHp']);
  use('n=Math.max(1,p.maxHp*.45)',['maxHp']);
  use('maxHp:p.maxHp*r.hpRatio,armor:p.armor,mr:p.mr,ad:0,range:0,speed:p.speed',['maxHp','armor','mr','speed'],'m');
  use('maxHp:p.maxHp*.3,armor:0,mr:0,ad:p.ad*rules(this).q.damage[rank(p,0)],as:p.as*.9',['maxHp','ad','as']);
  use('u.range=p.range*.6;u.ad=p.ad*rules(this).q.damage[rank(p,0)]*(u.ewEmpowered195?1.2:1);u.as=p.as*.9',['ad','as']);
  use('V.pet.attackAP*p.ap+V.pet.bonusADFraction*Math.max(0,p.ad-(V.base.ad+V.base.adPer*lev))',['ad'],'m');
  use('Math.max(V.pet.minimumAS,p.as*V.pet.attackSpeedFraction)',['as'],'m');
  use('u.speed=Math.max(1,p.speed);u.range=V.pet.range',['speed'],'m');
  return source;
}
module.exports={applyOperatorCore,applyOperatorNativeBodies};
