'use strict';
// Pure, bounded gameplay/UI adapter. This module never writes a shared source,
// rebuilds assets, or reinstalls an older complete hero/core implementation.
const assert=require('node:assert/strict');
const U=require('../../tools/jian186-patch-utils.cjs');
const RANGE=22,WIDTH=3.2,OLD_RANGE=18,OLD_WIDTH=2.4;
const OLD_RULE='speed:36, range:18, width:2.4',NEW_RULE='speed:36, range:22, width:3.2';
const OLD_INDICATOR="if(i===0){sk.shape='line';sk.width=2.4;sk.range=18;}",NEW_INDICATOR="if(i===0){sk.shape='line';sk.width=3.2;sk.range=22;}";
const OLD_DISTANCE='distance=Math.min(e.range||18,len)',NEW_DISTANCE='distance=Math.min(e.range||22,len)';
const OLD_DESC='贯穿剑气造成',NEW_DESC='射程22、剑气宽度3.2。贯穿剑气造成';
function known(source,oldValue,newValue,label,count=1){
 const old=source.split(oldValue).length-1,next=source.split(newValue).length-1;
 // The new description contains the old description as a suffix; count only
 // unprefixed occurrences, so a mixed or partially patched block fails closed.
 const before=oldValue===OLD_DESC?old-next:old;
 assert(before===count&&next===0||before===0&&next===count,label+': expected '+count+' complete old or new anchors');
 return before?source.split(oldValue).join(newValue):source;
}
function bounded(source,label,transform){
 const begin='/* '+label+'_BEGIN */',end='/* '+label+'_END */';
 const a=U.uniqueIndex(source,begin,label+' begin')+begin.length,b=U.uniqueIndex(source,end,label+' end');
 assert(b>a,label+' bounds');return source.slice(0,a)+transform(source.slice(a,b))+source.slice(b);
}
function rule(source){return known(source,OLD_RULE,NEW_RULE,'Theresis Q centerline range/full width');}
function transformCore(source){return U.syntax(bounded(source,'THERESIS_HERO',rule),'theresis-q193-core.cjs');}
function transformHeroJSON(raw){
 const hero=JSON.parse(raw),q=hero.skills?.[0];assert.equal(hero.key,'theresis');assert.equal(q?.key,'KeyQ');
 assert(q.range===OLD_RANGE&&q.width===OLD_WIDTH||q.range===RANGE&&q.width===WIDTH,'Theresis Q config must have complete known dimensions');
 const skills=U.jsonProperty(raw,0,'skills');assert(skills,'Theresis skills missing');
 // JSON array has stable skill ordering but no direct-property key for item 0.
 const qStart=raw.indexOf('{',skills.start);
 let out=raw,range=U.jsonProperty(raw,qStart,'range'),width=U.jsonProperty(raw,qStart,'width');
 assert(range&&width,'Theresis Q range/width absent');
 for(const [r,value]of [[range,RANGE],[width,WIDTH]].sort((a,b)=>b[0].start-a[0].start))out=out.slice(0,r.start)+value+out.slice(r.end);
 out=known(out,OLD_DESC,NEW_DESC,'Theresis Q tooltip');
 JSON.parse(out);return out;
}
function transformConfig(raw){
 const heroes=U.jsonProperty(raw,0,'heroes');assert(heroes,'Missing heroes');const h=U.jsonProperty(raw,heroes.start,'theresis');assert(h,'Missing Theresis');
 const out=raw.slice(0,h.start)+transformHeroJSON(raw.slice(h.start,h.end))+raw.slice(h.end);JSON.parse(out);return out;
}
function transformVisuals(source){
 let out=known(source,OLD_INDICATOR,NEW_INDICATOR,'Theresis Q PC/mobile indicator');
 // Both native body and original trap761 clone fronts follow authoritative
 // event endpoints, with a 22-unit fallback only for a missing range field.
 out=known(out,OLD_DISTANCE,NEW_DISTANCE,'Theresis Q body/clone visual endpoint fallback',2);
 return out;
}
function transformRuntime(source){
 const core=require('../../tools/add-theresis.cjs').browserCoreRange(source),at=U.uniqueIndex(source,'/* THERESIS_HERO_BEGIN */');
 assert(at>core.bodyStart&&at<core.bodyEnd,'Theresis rules must remain inside CORE23');
 let out=transformCore(source);
 out=bounded(out,'THERESIS_CLIENT_20261023',s=>{
  const head='HEROES.theresis=',tail=';AVATARS.theresis=',a=U.uniqueIndex(s,head)+head.length,b=U.uniqueIndex(s,tail);assert(b>a,'Theresis registration bounds');
  return s.slice(0,a)+transformHeroJSON(s.slice(a,b))+s.slice(b);
 });
 out=bounded(out,'THERESIS_VISUALS_20261023',transformVisuals);
 return U.syntax(out,'theresis-q193-runtime.js');
}
function transformAuthor(source){
 let out=rule(source);
 out=known(out,"mana:50,range:18,width:2.4,shape:'line'","mana:50,range:22,width:3.2,shape:'line'",'Theresis Q authored skill dimensions');
 return U.syntax(known(out,OLD_DESC,NEW_DESC,'Theresis Q authored tooltip'),'theresis-q193-author.cjs');
}
module.exports={RANGE,WIDTH,OLD_RANGE,OLD_WIDTH,OLD_RULE,NEW_RULE,OLD_INDICATOR,NEW_INDICATOR,OLD_DISTANCE,NEW_DISTANCE,OLD_DESC,NEW_DESC,transformCore,transformConfig,transformHeroJSON,transformRuntime,transformAuthor,transformVisuals,transformVisualAuthor:transformVisuals,patchCore:transformCore,patchConfig:transformConfig,patchRuntime:transformRuntime,patchAuthor:transformAuthor,patchVisualAuthor:transformVisuals};
