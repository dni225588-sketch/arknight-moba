'use strict';
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),CFG=path.join(ROOT,'game','lan-config.json'),CORE=path.join(ROOT,'game','lan-core.cjs');
const {HERO,installTheresis}=require('../heroes/theresis.cjs');
const {jsonProperty,syntax,uniqueIndex}=require('./jian186-patch-utils.cjs');
const BEGIN='/* THERESIS_HERO_BEGIN */',END='/* THERESIS_HERO_END */';
function buildConfig(raw){const parsed=JSON.parse(raw),heroes=jsonProperty(raw,0,'heroes');if(!heroes||!parsed.heroes)throw Error('heroes object missing');const existing=jsonProperty(raw,heroes.start,'theresis'),data=JSON.stringify(HERO);const out=existing?raw.slice(0,existing.start)+data+raw.slice(existing.end):raw.slice(0,heroes.start+1)+'"theresis":'+data+(Object.keys(parsed.heroes).length?',':'')+raw.slice(heroes.start+1);if(JSON.parse(out).heroes.theresis.key!=='theresis')throw Error('config validation failed');return out;}
function buildCore(src){
  const block=BEGIN+'\n('+installTheresis.toString()+')(Match,SYSTEMS,FOUNTAIN18);\n'+END+'\n';
  const start=src.indexOf(BEGIN);if(start>=0){const end=src.indexOf(END,start);if(end<0||src.indexOf(BEGIN,start+1)>=0||src.indexOf(END,end+1)>=0)throw Error('ambiguous Theresis block');src=src.slice(0,start)+block+src.slice(end+END.length).replace(/^\r?\n/,'');}else src+=(src.endsWith('\n')?'':'\n')+block;
  // This hook sits after resistances and before ordinary barriers. It keeps the
  // dedicated E barrier independent from all existing sources of u.shield.
  const original='let absorbed171=0;if(u.shield>0){const absorbed=Math.min(dmg,u.shield);absorbed171=absorbed;u.shield-=absorbed;dmg-=absorbed;}';
  const patched='let absorbed171=0;/* THERESIS_SHIELD_ABSORB */const theresisAbsorbed=this.theresisAbsorb?.(p,u,dmg)||0;dmg-=theresisAbsorbed;absorbed171+=theresisAbsorbed;if(u.shield>0){const absorbed=Math.min(dmg,u.shield);absorbed171+=absorbed;u.shield-=absorbed;dmg-=absorbed;}';
  if(src.includes(original))src=src.replace(original,patched);else if(!src.includes(patched))throw Error('shield absorption anchor missing');
  const skillAnchor="P.skill=function(p,i,point){if(p?.hero==='mon3tr'&&this.mon3trSkill170)",skillHook="P.skill=function(p,i,point){/* THERESIS_SKILL_DISPATCH */if(p?.hero==='theresis'&&this.theresisSkill)return this.theresisSkill(p,i,point);if(p?.hero==='mon3tr'&&this.mon3trSkill170)";
  const jianSkillHook=skillHook.replace('P.skill=function(p,i,point){',"P.skill=function(p,i,point){/* JIAN193_SKILL_DISPATCH */if(p?.hero==='jian'&&this.jianSkill193)return this.jianSkill193(p,i,point);");
  const texasDispatch="/* TEXAS193_SKILL_DISPATCH */if(p?.hero==='texas2'&&this.texasSkill193)return this.texasSkill193(p,i,point);",texasSkillHook=skillHook.replace("if(p?.hero==='mon3tr'",texasDispatch+"if(p?.hero==='mon3tr'"),jianTexasSkillHook=jianSkillHook.replace("if(p?.hero==='mon3tr'",texasDispatch+"if(p?.hero==='mon3tr'");
  if(src.includes(skillAnchor))src=src.replace(skillAnchor,skillHook);else if(![skillHook,jianSkillHook,texasSkillHook,jianTexasSkillHook].some(h=>src.includes(h)))throw Error('skill middleware dispatch anchor missing');
  const pool='heroes[h].implemented!==false&&heroes[h].disabled!==true';
  if(!src.includes(pool+'&&heroes[h].excludeFromAIPool!==true')){if(!src.includes(pool))throw Error('AI pool anchor missing');src=src.replace(pool,pool+'&&heroes[h].excludeFromAIPool!==true');}
  // Extend only the existing NPC allow-lists. The target priority comparators,
  // aggro, leash, fog and neutral chest exclusions remain the same.
  const npcHooks=[
    ['structure clone target',"P.structureTargetValid154=function(p,u){return p?.alive&&u?.alive&&u.team!==p.team&&u.team!=='N'&&['hero','minion','summon'].includes(u.kind)","P.structureTargetValid154=function(p,u){return p?.alive&&u?.alive&&u.team!==p.team&&u.team!=='N'&&/* THERESIS_CLONE_NPC_STRUCTURE */['hero','minion','summon','theresisClone'].includes(u.kind)"],
    ['minion clone target',"P.minionLegal170=function(p,u,r=rules(this).minionSense){return !unavailable(this,u)&&u!==p&&u.team!==p.team&&u.team!=='N'&&['hero','minion','summon','construct','sentry','tower','base'].includes(u.kind)","P.minionLegal170=function(p,u,r=rules(this).minionSense){return !unavailable(this,u)&&u!==p&&u.team!==p.team&&u.team!=='N'&&/* THERESIS_CLONE_NPC_MINION */['hero','minion','summon','construct','sentry','tower','base','theresisClone'].includes(u.kind)"],
    ['neutral clone target',"const hostile=u=>['A','E'].includes(u?.team)&&['hero','minion','summon','construct','sentry'].includes(u.kind);","const hostile=u=>['A','E'].includes(u?.team)&&/* THERESIS_CLONE_NPC_NEUTRAL */['hero','minion','summon','construct','sentry','theresisClone'].includes(u.kind);"],
    ['neutral projectile clone collision',"hostile=u=>u.alive&&['A','E'].includes(u.team)&&['hero','minion','construct','sentry'].includes(u.kind)&&!u.chess23;","hostile=u=>u.alive&&['A','E'].includes(u.team)&&/* THERESIS_CLONE_NPC_NEUTRAL_PROJECTILE */['hero','minion','construct','sentry','theresisClone'].includes(u.kind)&&!u.chess23;"],
    ['native neutral clone attack',"const legal=(m,u,v)=>!!(v?.alive&&['A','E'].includes(v.team)&&['hero','minion','summon','construct','sentry'].includes(v.kind)&&m.neutralLegal170(u,v));","const legal=(m,u,v)=>!!(v?.alive&&['A','E'].includes(v.team)&&/* THERESIS_CLONE_NPC_NEUTRAL_NATIVE */['hero','minion','summon','construct','sentry','theresisClone'].includes(v.kind)&&m.neutralLegal170(u,v));"]
  ];
  for(const [name,before,after]of npcHooks){if(src.includes(before)){uniqueIndex(src,before,name);src=src.replace(before,after);}else uniqueIndex(src,after,name+' installed');}
  return syntax(src,CORE);
}
// Pure browser transform. Match/SYSTEMS/FOUNTAIN18 exist inside this closure;
// appending a server installer to the runtime's outer scope cannot access them.
// Reuse the bounded server transform only on the body of that one closure.
function browserCoreRange(source){
  const start=uniqueIndex(source,'const CORE23=','browser CORE23 declaration');
  const head='const CORE23=(()=>{const module={exports:{}};';
  if(!source.startsWith(head,start))throw Error('browser CORE23 wrapper not recognized');
  const tail='return module.exports;})();',end=uniqueIndex(source,tail,'browser CORE23 return');
  const bodyStart=start+head.length;
  if(end<=bodyStart)throw Error('browser CORE23 block order invalid');
  return {start,bodyStart,bodyEnd:end,end:end+tail.length};
}
function buildBrowserCore(runtimeSource){
  if(typeof runtimeSource!=='string')throw TypeError('runtimeSource must be a string');
  const r=browserCoreRange(runtimeSource),body=runtimeSource.slice(r.bodyStart,r.bodyEnd);
  const out=runtimeSource.slice(0,r.bodyStart)+buildCore(body)+runtimeSource.slice(r.bodyEnd);
  return syntax(out,'Theresis prepared browser runtime');
}
function atomic(file,value){const tmp=file+'.theresis-'+process.pid+'.tmp';fs.writeFileSync(tmp,value);try{fs.renameSync(tmp,file);}catch(e){try{fs.unlinkSync(tmp);}catch{}throw e;}}
function main(){const originalConfig=fs.readFileSync(CFG,'utf8'),originalCore=fs.readFileSync(CORE,'utf8'),config=buildConfig(originalConfig),core=buildCore(originalCore);let changed=0;if(config!==originalConfig){atomic(CFG,config);changed++;}if(core!==originalCore){atomic(CORE,core);changed++;}console.log('Theresis config/server verified; changed files:',changed);}
if(require.main===module)main();
module.exports={HERO,buildConfig,buildCore,buildBrowserCore,browserCoreRange};
