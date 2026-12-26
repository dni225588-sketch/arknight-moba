'use strict';
// PERF-005-R1/R4. Reuse the COMPLETE final vision-source chain only within
// the two existing read-only minion target filters, or one pure enemies query.
// Each scope ends before its caller chooses, attacks, moves or applies damage.
const assert=require('node:assert/strict'),vm=require('node:vm'),A=require('../../tools/add-theresis.cjs');
const BEGIN='/* PERF005_MINION_READ_BEGIN */',END='/* PERF005_MINION_READ_END */';
const NEAR_OLD='this.units.filter(v=>this.minionLegal170(p,v,p.range+1)&&this.minionAttackDistance193(p,v)<=(this.minionReach193?.(p,v)??p.range+.08))';
const LIST_OLD="this.units.filter(v=>this.minionLegal170(p,v,r.minionSense)&&!(v.kind==='hero'&&ignored[v.id]))";
const NEAR_NEW='Targeting005.read(this,()=>'+NEAR_OLD+')',LIST_NEW='Targeting005.read(this,()=>'+LIST_OLD+')';
function installMinionRead005(Match){
 'use strict';
 const P=Match.prototype,scopes=new WeakMap(),measurements=new WeakMap(),names=['minionLegal170','visible','minionAttackDistance193','minionReach193','schwarzUntargetable149m','items160'];
 const guards=names.map(name=>[name,P[name]]),enemyGuards=guards.filter(([name])=>name==='visible'||name==='schwarzUntargetable149m'||name==='items160'),descriptor=Object.getOwnPropertyDescriptor(P,'visionSources');
 const enemyDescriptor=Object.getOwnPropertyDescriptor(P,'enemies'),enemies=enemyDescriptor?.value;
 const source=descriptor?.value,canInstall=!!descriptor&&descriptor.configurable&&descriptor.writable&&typeof source==='function';
 const canInstallEnemies=canInstall&&!!enemyDescriptor&&enemyDescriptor.configurable&&enemyDescriptor.writable&&typeof enemies==='function';
 let measurementCount=0;
 function wrapped(team){
  const scope=scopes.get(this),measure=measurementCount?measurements.get(this):null;
  if(measure)measure.totalSourceRequests++;
  if(arguments.length!==1){if(measure)measure.outsideSourceCalls++;return source.apply(this,arguments);}
  if(!scope){if(measure)measure.outsideSourceCalls++;return source.call(this,team);}
  const sources=scope.sources||(scope.sources=new Map());
  if(sources.has(team)){if(scope.measure)scope.measure.completeSourceReuses++;return sources.get(team);}
  const rows=source.call(this,team);sources.set(team,rows);if(scope.measure)scope.measure.completeSourceBuilds++;return rows;
 }
 if(canInstall)Object.defineProperty(P,'visionSources',{...descriptor,value:wrapped});
 function scoped(match,filter,kind){
  // Unknown future/custom methods retain their full existing behavior. No own
  // method descriptor is overwritten, and no getter or read-only method is set.
  const measure=measurements.get(match),expected=kind==='enemies'?enemyGuards:guards;
  if(!canInstall||Object.getPrototypeOf(match)!==P||Object.hasOwn(match,'visionSources')||
     Object.getOwnPropertyDescriptor(P,'visionSources')?.value!==wrapped||match.visionSources!==wrapped||
     !Array.isArray(match.units)||match.units.filter!==Array.prototype.filter||
     kind==='enemies'&&(Object.hasOwn(match,'enemies')||Object.getOwnPropertyDescriptor(P,'enemies')?.value!==wrappedEnemies||match.enemies!==wrappedEnemies)||
     expected.some(([name,method])=>Object.hasOwn(match,name)||Object.getOwnPropertyDescriptor(P,name)?.value!==method||match[name]!==method)){
   if(measure)measure.fallbackReads++;return filter();
  }
  if(measure)measure[kind==='enemies'?'enemyReads':'minionReads']++;
  const previous=scopes.get(match);scopes.set(match,{sources:null,measure});
  try{return filter();}finally{if(previous)scopes.set(match,previous);else scopes.delete(match);}
 }
 function read(match,filter){return scoped(match,filter,'minion');}
 function wrappedEnemies(...args){if(args[3])return enemies.apply(this,args);return scoped(this,()=>enemies.apply(this,args),'enemies');}
 if(canInstallEnemies)Object.defineProperty(P,'enemies',{...enemyDescriptor,value:wrappedEnemies});
 function status(match){return{version:'perf005-complete-target-read-v3',installed:canInstall,enemiesInstalled:canInstallEnemies,scope:'one pure enemies query or one of two minion selection filters',scopeActive:!!match&&scopes.has(match),persistentVisibilityCache:false};}
 function measure(match,on=true){if(!on){if(measurements.delete(match))measurementCount--;return null;}if(!measurements.has(match))measurementCount++;const row={enemyReads:0,minionReads:0,fallbackReads:0,completeSourceBuilds:0,completeSourceReuses:0,totalSourceRequests:0,outsideSourceCalls:0};measurements.set(match,row);return{...row};}
 function stats(match){const row=measurements.get(match);return row?{...row}:null;}
 return{read,status,measure,stats};
}
const BLOCK='\n'+BEGIN+'\n'+installMinionRead005.toString()+'\nconst Targeting005=installMinionRead005(Match);\nmodule.exports.TargetingPerformance005=Object.freeze({status:Targeting005.status,measure:Targeting005.measure,stats:Targeting005.stats});\n'+END+'\n';
const one=(s,t,label)=>assert.equal(s.split(t).length,2,'One exact '+label+' required');
function stripCore(source){
 assert.equal(typeof source,'string');
 if(!source.includes(BEGIN)){assert(!source.includes(END)&&!source.includes(NEAR_NEW)&&!source.includes(LIST_NEW),'Orphan PERF005 marker or filter');return source;}
 one(source,BLOCK,'intact PERF005 install block');one(source,NEAR_NEW,'PERF005 nearby filter');one(source,LIST_NEW,'PERF005 target-list filter');
 const out=source.replace(BLOCK,'').replace(NEAR_NEW,NEAR_OLD).replace(LIST_NEW,LIST_OLD);
 assert(!out.includes(BEGIN)&&!out.includes(END),'Duplicate PERF005 marker');return out;
}
function patchCore(source){
 const base=stripCore(source);one(base,NEAR_OLD,'original nearby selection filter');one(base,LIST_OLD,'original target-list filter');
 const out=base.replace(NEAR_OLD,NEAR_NEW).replace(LIST_OLD,LIST_NEW)+BLOCK;
 new vm.Script(out,{filename:'perf005-targeting-core.js'});assert.equal(stripCore(out),base);return out;
}
function throughRuntime(source,fn){const r=A.browserCoreRange(source);return source.slice(0,r.bodyStart)+fn(source.slice(r.bodyStart,r.bodyEnd))+source.slice(r.bodyEnd);}
function patchRuntime(source){const out=throughRuntime(source,patchCore);new vm.Script(out,{filename:'perf005-targeting-runtime.js'});assert.equal(stripRuntime(out),stripRuntime(source));return out;}
function stripRuntime(source){return throughRuntime(source,stripCore);}
module.exports={BEGIN,END,NEAR_OLD,LIST_OLD,NEAR_NEW,LIST_NEW,BLOCK,installMinionRead005,patchCore,stripCore,patchRuntime,stripRuntime};
