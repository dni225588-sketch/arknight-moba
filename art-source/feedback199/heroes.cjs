'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=fs.existsSync(path.resolve(__dirname,'../../tools/add-theresis.cjs'))?path.resolve(__dirname,'../..'):'D:/CodexBuild/ark-moba-pr190-ci';
const A=require(path.join(ROOT,'tools/add-theresis.cjs'));
const BEGIN='/* HERO_FEEDBACK199_CORE_BEGIN */',END='/* HERO_FEEDBACK199_CORE_END */',CB='/* HERO_FEEDBACK199_CLIENT_BEGIN */',CE='/* HERO_FEEDBACK199_CLIENT_END */';
const START=['arena_3070','arena_2003'],BUILD=['arena_3020','arena_6657','arena_3003','arena_3157','arena_4645','arena_3089'];
const JIAN_DESCS=[
 '强化下一次普攻，持续5秒：攻击距离增加100码（5.33单位），横扫前方120°。本次强化普攻的原伤害整包乘50%，主目标与横扫目标一致；原基础加成为20/30/40/50/60+100%攻击力。命中减速25%+25%当前暴击率，持续1秒。冷却8/7.5/7/6.5/6秒，最高5级。',
 '自动锁定275码内的敌人（干员优先），向其突进至多275码（14.67单位）；路径斩击两次，抵达目标身边后补终点斩。每段基础30/45/60/75/90+40%攻击力物理伤害，必定暴击，并叠加0.35/0.4/0.45/0.5/0.55秒战栗。同一次施放连续命中同一目标时，首段100%，后续各段20%伤害；不同目标分别计算。命中敌方干员（包括终点斩）回充1次，上限2次；施法间隔2.5秒，最高5级。突进不能穿墙。',
 '向指定方向闪烁至多400码，0.3秒内不可选中，动作锁定0.5秒后引爆路径上的3道斩击；每道基础60/90/120+25%攻击力物理伤害并叠加0.5秒战栗。同一次施放连续命中同一目标时，首段100%，后续各段20%伤害；每次再次施放独立计算。首次施放后6秒内最多免费再次施放3次，不延长窗口。'
];
function applyHeroes(heroes){
 const j=heroes.jian,l=heroes.logos;if(!j?.skills||!l?.skills)throw Error('Known Jian and Logos heroes required');
 j.skills.forEach((s,i)=>{s.desc=JIAN_DESCS[i];s.maxLevel=i===2?3:5;});j.skills[1].range=275/18.75;
 l.skills[0].desc=String(l.skills[0].desc).replace('殁亡：持续6秒并停止普攻','殁亡：开关型技能，开启后持续生效并停止普攻，再次施放关闭');
 l.skills[0].duration=null;l.skills[0].toggle=true;
 if(Array.isArray(l.desc))l.desc[1]=l.skills[0].desc;
 if(l.mechanics195?.q){l.mechanics195.q.duration=null;l.mechanics195.q.toggle=true;}
 l.recommendedStart194=START.slice();l.recommendedBuild149m=BUILD.slice();
}
function one(s,from,to){const at=s.indexOf(from);assert(at>=0&&s.indexOf(from,at+from.length)<0,'Unique heroes199 anchor: '+from.slice(0,120));return s.slice(0,at)+to+s.slice(at+from.length);}
const EDITS=[
 ['q:{flat:[20,30,40,50,60,70],ad:1,cd:[8,7.5,7,6.5,6,5.5]','q:{flat:[20,30,40,50,60],ad:1,cd:[8,7.5,7,6.5,6]'],
 ['e:{flat:[30,45,60,75,90,115],ad:.4,shiver:[.35,.4,.45,.5,.55,.6],lock:275/CODE,dash:8,','e:{flat:[30,45,60,75,90],ad:.4,shiver:[.35,.4,.45,.5,.55],lock:275/CODE,dash:275/CODE,'],
 ['Math.min(i===2?3:6,Math.trunc(p.skillLv?.[i]||0))),cool=(p,n)=>n*100/(100+Math.max(-90,Number(p.haste)||0));','Math.min(i===2?3:5,Math.trunc(p.skillLv?.[i]||0))),cool=(p,n)=>n*100/(100+Math.max(-90,Number(p.haste)||0));'],
 ["const n=rank(p,i);if(!(p.points>0)||n>=6||p.level<1+n*2)","const n=rank(p,i);if(!(p.points>0)||n>=5||p.level<1+n*2)"],
 ["skillCap193 = Math.min(p.hero==='jian'?6:5, Math.floor((p.level+1)/2))","skillCap193 = Math.min(5, Math.floor((p.level+1)/2))"],
 ['n+=V.q.flat[rankQ-1]+V.q.ad*p.ad;this.stats(p);','n=(n+V.q.flat[rankQ-1]+V.q.ad*p.ad)*.5;this.stats(p);'],
 ['packet(this,p,v,p.ad+V.q.flat[rankQ-1]+V.q.ad*p.ad,0,critical)','packet(this,p,v,(p.ad+V.q.flat[rankQ-1]+V.q.ad*p.ad)*.5,0,critical)'],
 ["const castId=sequence(p),hits=new Set();announce(m,p,1,'eDash'","const castId=sequence(p),hits=new Set(),hitCounts=new Map();let hitHero=false;announce(m,p,1,'eDash'"],
 ['for(const u of list)if(packet(m,p,u,base,1,true)){hits.add(u.id);applyShiver(m,p,u,V.e.shiver[lv-1],true);}',
  "for(const u of list){const repeats=hitCounts.get(u.id)||0;if(packet(m,p,u,base*(repeats? .2:1),1,true)){hitCounts.set(u.id,repeats+1);hits.add(u.id);if(u.kind==='hero')hitHero=true;applyShiver(m,p,u,V.e.shiver[lv-1],true);}}"],
 ["if([...hits].some(id=>m.units.find(u=>u.id===id)?.kind==='hero')&&legacy.charges<V.e.charges)","if(hitHero&&legacy.charges<V.e.charges)"],
 ["if(!p.alive||(s.life||0)!==life)return;const hits=new Set();for(let index=0;index<3;index++){for(const u of pathTargets(m,p,from,to,V.r.width))if(packet(m,p,u,damage,2)){hits.add(u.id);applyShiver(m,p,u,V.r.shiver,true);}",
  "if(!p.alive||(s.life||0)!==life)return;const hits=new Set(),hitCounts=new Map();for(let index=0;index<3;index++){for(const u of pathTargets(m,p,from,to,V.r.width)){const repeats=hitCounts.get(u.id)||0;if(packet(m,p,u,damage*(repeats? .2:1),2)){hitCounts.set(u.id,repeats+1);hits.add(u.id);applyShiver(m,p,u,V.r.shiver,true);}}"],
 ['"q":{"duration":6,"cd":[1,1,1,1,1]','"q":{"duration":null,"toggle":true,"cd":[1,1,1,1,1]'],
 ["if(i===0){b.rate=b.enhanced?spec.q.enhancedBoltsPerSecond:spec.q.boltsPerSecond;b.nextMana=this.t+1;","if(i===0){b.toggle=true;b.end=null;b.rate=b.enhanced?spec.q.enhancedBoltsPerSecond:spec.q.boltsPerSecond;b.nextMana=this.t+1;"],
 ["x[n+'remaining']=s[k]?Math.max(0,s[k].end-m.t):0;}x.ETarget=","x[n+'remaining']=s[k]?(s[k].toggle?1:Math.max(0,s[k].end-m.t)):0;}x.Qtoggle=!!s.q?.toggle;x.ETarget="],
 ["if(i===0){while(b.nextMana<b.end-EPS&&b.nextMana<=m.t+EPS)","if(i===0){p.anim='skill';p.animUntil=m.t+1;while((b.toggle||b.nextMana<b.end-EPS)&&b.nextMana<=m.t+EPS)"],
 ['while(s[key]===b&&b.next<=Math.min(m.t,b.end)+EPS)','while(s[key]===b&&b.next<=Math.min(m.t,b.toggle?m.t:b.end)+EPS)'],
 ["if(s[key]===b&&m.t>=b.end-EPS)end(m,p,i,'expired');","if(s[key]===b&&!b.toggle&&m.t>=b.end-EPS)end(m,p,i,'expired');"],
 ["p.animUntil=this.t+spec[key].duration;if(p.attack188)","p.animUntil=this.t+(i===0?1:spec[key].duration);if(p.attack188)"],
 ["duration:spec[key].duration,enhanced:b.enhanced,evolved:b.evolved,rad:","duration:i===0?null:spec[key].duration,toggle:i===0,enhanced:b.enhanced,evolved:b.evolved,rad:"]
];
const STAMP='\n'+BEGIN+'\n// Jian: five ranks, half Q, 275-code dash, per-cast repeated-hit falloff. Logos: mana toggle.\n'+END+'\n';
function patchCore(s){if(s.includes(BEGIN)){const b=stripCore(s);assert.equal(patchCore(b),s,'Exact existing hero patch');return s;}assert(!s.includes(END));const old=s;for(const [a,b]of EDITS)s=one(s,a,b);s+=STAMP;new vm.Script(s);assert.equal(stripCore(s),old);return s;}
function stripCore(s){if(!s.includes(BEGIN)){assert(!s.includes(END));return s;}s=one(s,STAMP,'');for(const [a,b]of [...EDITS].reverse())s=one(s,b,a);return s;}
const CLIENT_EDITS=[
 ["const rank=skillLv[i]||0;return skillPts>0&&rank<6&&champ.level>=1+rank*2;","const rank=skillLv[i]||0;return skillPts>0&&rank<5&&champ.level>=1+rank*2;"],
 ['const caps=SKILL_MAX.slice(),mana=HEROES.jian.skills[2].mana;SKILL_MAX.splice(0,3,6,6,3);','const caps=SKILL_MAX.slice(),mana=HEROES.jian.skills[2].mana;SKILL_MAX.splice(0,3,5,5,3);'],
 ["if(active&&remaining>0)out.push(row('duration',labels[i],remaining,remaining,seconds(remaining)+'s',labels[i]+'有效状态剩余 '+seconds(remaining)+' 秒。'));",
  "if(active&&remaining>0){if(i===0&&s.Qtoggle)out.push(row('meter','Q',1,1,'开启','Q 持续消耗法力，再次施放关闭。'));else out.push(row('duration',labels[i],remaining,remaining,seconds(remaining)+'s',labels[i]+'有效状态剩余 '+seconds(remaining)+' 秒。'));}"],
 ["state:!learned?'未学习':active?'生效 '+seconds(remaining)+'s':g.canCast===true?",
  "state:!learned?'未学习':active?(i===0&&s.Qtoggle?'开启 · 再按关闭':'生效 '+seconds(remaining)+'s'):g.canCast===true?"]
];
function clientBlock(){return CB+'\n(function(){const START='+JSON.stringify(START)+',BUILD='+JSON.stringify(BUILD)+',JIAN_DESCS='+JSON.stringify(JIAN_DESCS)+';const apply='+applyHeroes.toString()+';apply(HEROES);const prior=window.__EXPANSION.config;window.__EXPANSION.config=function(){const c=prior.apply(this,arguments);apply(c.heroes);return c;};const priorPlan=plan17;plan17=function(key,spells=[]){const p=priorPlan.apply(this,arguments);if(key!=="logos")return p;return{...p,start:p.jungle?p.start:START.slice(),...(!p.custom171?{items:BUILD.slice(),why:["移动与法术穿透","法力与持续施法","法力成长与技能急速","凝滞与护甲","强化低生命目标伤害","源石技艺强度"]}:{})};};window.__HERO_FEEDBACK199=Object.freeze({jianRanks:[5,5,3],jianDashWorld:275/18.75,repeatDamage:.2,logosToggle:true,start:START.slice(),build:BUILD.slice(),texasWallsAlreadyFixed194:true});})();\n'+CE+'\n';}
function patchRuntime(s){if(s.includes(CB)){assert.equal(patchRuntime(stripRuntime(s)),s);return s;}const old=s,r=A.browserCoreRange(s);s=s.slice(0,r.bodyStart)+patchCore(s.slice(r.bodyStart,r.bodyEnd))+s.slice(r.bodyEnd);for(const [a,b]of CLIENT_EDITS)s=one(s,a,b);s=one(s,'window.__EXPANSION.ready=true;',clientBlock()+'window.__EXPANSION.ready=true;');new vm.Script(s);assert.equal(stripRuntime(s),old);return s;}
function stripRuntime(s){if(!s.includes(CB)){assert(!s.includes(BEGIN));return s;}s=one(s,clientBlock(),'');for(const [a,b]of [...CLIENT_EDITS].reverse())s=one(s,b,a);const r=A.browserCoreRange(s);return s.slice(0,r.bodyStart)+stripCore(s.slice(r.bodyStart,r.bodyEnd))+s.slice(r.bodyEnd);}
function patchConfig(raw){const c=typeof raw==='string'?JSON.parse(raw):structuredClone(raw);for(const id of [...START,...BUILD])assert(c.items.some(i=>i.id===id&&!i.hidden160),'Known available recommended item '+id);applyHeroes(c.heroes);return typeof raw==='string'?JSON.stringify(c)+'\n':c;}
module.exports={BEGIN,END,CB,CE,EDITS,CLIENT_EDITS,START,BUILD,JIAN_DESCS,applyHeroes,patchCore,stripCore,patchRuntime,stripRuntime,patchConfig};
