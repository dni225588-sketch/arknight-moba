'use strict';
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');process.chdir(root);
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs'),ctx=W.context(root,{version:'2.0.7',source:'docs/releases/HEX-009-b2-source.json',sourceSHA256:'c49ad14d9536fdc64f9275fdc6aa2dbba7438202edc911d9ff49ba2755b77c72',inventory:'docs/releases/HEX-009-b2-files.json',inventorySHA256:'f5e600f2f2e07d4254187a74e95ecdcbc4466fe314a1ce736102247d54cec5f5'}),meta=ctx.meta;
assert.equal(meta.previewId,'HEX-009-b2');const dir=path.resolve(meta.game),utf=n=>fs.readFileSync(path.join(dir,n),'utf8');
const runtime=utf('assets/'+meta.runtime),core=utf('lan-core.cjs'),cfg=utf('lan-config.json');
assert.equal(W.sha(runtime),meta.runtimeSHA256);assert.equal(W.sha(core),meta.coreSHA256);assert.equal(W.sha(cfg),meta.configSHA256);
const r=browserCoreRange(runtime),mod=new Module(path.join(dir,'fx-coordinates-inspect.cjs'));mod.filename=mod.id;mod.paths=module.paths;mod._compile(runtime.slice(r.bodyStart,r.bodyEnd),mod.id);
const config=JSON.parse(cfg),heroes=Object.entries(config.heroes).filter(([,v])=>!v.disabled&&!v.previewOnly).map(([h])=>h);
const dirs=[[1,0],[-1,0],[.6,.8],[-.6,-.8]],round=n=>Math.round(n*10000)/10000;
function run(M,hero,dx,dz,card){
 const healer=hero==='kaltsit',team=healer?'A':'E';const m=new M(config,[{id:'actor',hero,theresisTrialUnlocked:hero==='theresis',team:'A'},{id:'target',hero:'saria',team},{id:'spare',hero:hero==='chen'?'hsguma':'chen',team:healer?'E':'A'}],{mode:card?'hex':'standard',fillAI:false,seed:'fxpos2026'});
 m.t=30;m.wave=1e8;const [p,t,other]=['actor','target','spare'].map(id=>m.players.find(u=>u.id===id));assert(p.team===other.team||healer);assert(healer? t.team===p.team:t.team!==p.team);for(const a of m.players)Object.assign(a,{connected:true,bot:false,cd:0});
 const dist=p.range>9?8:4;Object.assign(p,{x:0,z:0});Object.assign(t,{x:dx*dist,z:dz*dist});Object.assign(other,{x:-40,z:40});if(healer)t.hp*=.3;
 if(card)assert(m.hexGrant206(p,card));
 const events=[],old=m.emit.bind(m);let moved=false;
 m.emit=e=>{if(e.from===p.id&&(e.to===t.id||e.target===t.id)){
   const actual=Number.isFinite(e.impactX)&&Number.isFinite(e.impactZ)?[e.impactX,e.impactZ]:[e.x,e.z];
   events.push({type:e.type,kind:e.kind||e.action||null,time:round(m.t),from:e.from,to:e.to,targetPose:[round(t.x),round(t.z)],actorPose:[round(p.x),round(p.z)],eventXY:actual.every(Number.isFinite)?actual.map(round):null,explicitOrigin:Number.isFinite(e.ox)&&Number.isFinite(e.oz)?[e.ox,e.oz].map(round):null,dest:Number.isFinite(e.targetX)?[e.targetX,e.targetZ].map(round):null,flight:e.flight??e.flight40??null});
 }return old(e);};
 const accepted=m.intent(p.id,{type:'attack',target199:t.id,p:{x:t.x,z:t.z},...(healer?{kaltsitHeal201:true}:{})});
 for(let i=0;i<110;i++){
  m.tick(.025);if(events.some(e=>e.type==='hit'||e.kind==='healHit'))break;
  if(!moved&&events.some(e=>e.type==='attack'&&e.flight>0||e.kind==='healStart')){t.x-=dz*1.0;t.z+=dx*1.0;moved=true;}
 }
 const main=events.find(e=>e.type==='hit'||e.kind==='healHit');
 const impactError=main?.eventXY?round(Math.hypot(main.eventXY[0]-main.targetPose[0],main.eventXY[1]-main.targetPose[1])):null;
 const emitType=events.find(e=>e.type==='attack'||e.kind==='healStart');
 return {hero,card:card||null,direction:[dx,dz],accepted,moved,emitType:emitType?.type||null,impactError,events};
}
const report={task:'FX-POS-001',runtimeSHA256:ctx.fp.runtimeSHA256,configSHA256:ctx.fp.configSHA256,coreSHA256:ctx.fp.coreSHA256,scope:'Normal roster configuration; base attack intent, no skill upgrades, controlled local Match. Moving-target check shifts target 1 world unit perpendicular after release and before impact when there is travel time. This is event telemetry, not a weapon-anchor/visual pass.',testedHeroes:heroes,excluded:Object.keys(config.heroes).filter(h=>!heroes.includes(h)),engines:{}};
for(const [name,M] of Object.entries({server:require(path.join(dir,'lan-core.cjs')).Match,embedded:mod.exports.Match})){
 const cases=[];for(const h of heroes)for(const [dx,dz]of dirs)cases.push(run(M,h,dx,dz));
 const hex=Object.keys(require('../art-source/hex006/vfx-spec.json').projectiles).map(c=>run(M,'typhon',.6,.8,c));
 report.engines[name]={cases,hex,measured:cases.filter(c=>c.impactError!=null).length,unmeasured:cases.filter(c=>c.impactError==null).map(x=>x.hero),nonzero:cases.filter(c=>c.impactError>0).map(x=>({hero:x.hero,dir:x.direction,error:x.impactError}))};
}
const canonical=a=>a.cases.map(c=>[c.hero,c.direction,c.accepted,c.emitType,c.impactError,c.moved]);assert.deepEqual(canonical(report.engines.server),canonical(report.engines.embedded));
for(const e of Object.values(report.engines)){assert(e.cases.every(c=>c.accepted&&c.impactError!==null),'Missing accepted, measured attack or heal');assert(e.hex.every(h=>h.events.some(v=>v.kind==='projectileHit')),'Missing replacement impact event');}
const out='reports/fx-pos-001/roster-events.json';fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
const v=report.engines.server;console.log({heroes:heroes.length,dirs:dirs.length,measured:v.measured,unmeasured:[...new Set(v.unmeasured)],nonzero:v.nonzero,hex:v.hex.map(c=>[c.card,c.impactError])});
