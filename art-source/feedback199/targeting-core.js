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
