'use strict';
// Restore only Jian after the playable implementation passes acceptance.
const assert=require('node:assert/strict'),U=require('../../tools/jian186-patch-utils.cjs');
const flags={disabled:false,previewOnly:false,excludeFromAIPool:false,unavailableReason:''};
const oldFlags=require('../../tools/disable-jian189.cjs').flags;
function known(s,a,b,label){const before=s.split(a).length-1,after=s.split(b).length-1;assert(before===1&&after===0||before===0&&after===1,label+': unknown or ambiguous input');return before?s.replace(a,b):s;}
function lists(s){for(const[a,b]of [["['weedy','texas2','amiya','jian']","['weedy','texas2','amiya']"],['["weedy","texas2","amiya","jian"]','["weedy","texas2","amiya"]']])s=s.split(a).join(b);return s;}
function patchConfig(s){const hs=U.jsonProperty(s,0,'heroes'),h=hs&&U.jsonProperty(s,hs.start,'jian');assert(h,'Jian config required');const before=JSON.parse(s.slice(h.start,h.end)),next={...before,...flags};assert.equal(next.key,'jian');return s.slice(0,h.start)+JSON.stringify(next)+s.slice(h.end);}
function patchCore(s){return U.syntax(lists(s),'jian193-availability-core.cjs');}
function patchServer(s){return U.syntax(lists(s),'jian193-availability-server.cjs');}
function patchRuntime(s){
 let out=lists(s);
 out=known(out,'/* JIAN_DISABLED189 */Object.assign(HEROES.jian,'+JSON.stringify(oldFlags)+');','/* JIAN_ENABLED193 */Object.assign(HEROES.jian,'+JSON.stringify(flags)+');','Jian availability metadata');
 for(const[a,b,label]of [
  ['if((key==="amiya"||key==="jian")&&!window.__REPLAY165?.active)','if(key==="amiya"&&!window.__REPLAY165?.active)','direct selector'],
  ['if((selHeroKey==="amiya"||selHeroKey==="jian")&&!window.__REPLAY165?.active)','if(selHeroKey==="amiya"&&!window.__REPLAY165?.active)','offline selector'],
  ['const h=HEROES[k];if(k==="jian")continue;const card=document.createElement("div");','const h=HEROES[k];const card=document.createElement("div");','main cards'],
  ['return Object.values(HEROES).filter(h=>h.key!=="jian").map(h=>{const taken=roomTaken8','return Object.values(HEROES).map(h=>{const taken=roomTaken8','room selector'],
  ["label=['amiya','jian'].includes(key)?'暂时禁用 · 适配维护'","label=key==='amiya'?'暂时禁用 · 适配维护'",'BP label'],
  ["requested&&HEROES[requested]&&requested!=='amiya'&&requested!=='jian'?requested:'ulpian'","requested&&HEROES[requested]&&requested!=='amiya'?requested:'ulpian'",'mobile URL'],
  ["HEROES[key]&&key!=='amiya'&&key!=='jian'?key:'ulpian',serial=++MOBILE177.selectSerial","HEROES[key]&&key!=='amiya'?key:'ulpian',serial=++MOBILE177.selectSerial",'mobile selector']
 ])out=known(out,a,b,'Jian '+label);
 return U.syntax(out,'jian193-availability-runtime.js');
}
module.exports={flags,lists,patchCore,patchConfig,patchServer,patchRuntime};
