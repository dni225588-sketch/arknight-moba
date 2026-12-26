'use strict';
const assert=require('node:assert/strict');
function replace(text,a,b,count){assert.equal(text.split(a).length-1,count,a);return text.replaceAll(a,b);}
function lanes(text){
  // The same table is embedded in the browser, authoritative match core and LAN draft.
  return text.replace(/const lanes=\{top:[^\n]+?\};/g,table=>{
    if(!table.includes("'viviana'") || !table.includes("'typhon'"))return table;
    return table.replace("],jungle:",",'lee'],jungle:").replace("],mid:",",'ray'],mid:").replace("],support:",",'ray'],support:").replace(/\]\};$/,",'magallan','lee']};");
  });
}
function patchServer(text){
  text=lanes(text);
  text=replace(text,'return {d:out,f:f};',"if(prev.trioMarks209 && !cur.trioMarks209){out.trioMarks209=[];f.push('trioMarks209');}return {d:out,f:f};",1);
  text=replace(text,'snap.vivianaProjectiles196||[],snap.hexFields206','snap.vivianaProjectiles196||[],snap.trioSummons209||[],snap.hexFields206',1);
  return replace(text,'vivianaProjectiles196:snap.vivianaProjectiles196||[],','vivianaProjectiles196:snap.vivianaProjectiles196||[],trioSummons209:snap.trioSummons209||[],',3);
}
function patchClient(text){
  text=lanes(text);
  text=replace(text,'vivianaProjectiles196:(inc.vivianaProjectiles196||[]).slice(),','vivianaProjectiles196:(inc.vivianaProjectiles196||[]).slice(),trioSummons209:(inc.trioSummons209||[]).slice(),',1);
  return replace(text,'if(inc.vivianaProjectiles196!==undefined)acc.vivianaProjectiles196=inc.vivianaProjectiles196.slice();','if(inc.trioSummons209!==undefined)acc.trioSummons209=inc.trioSummons209.slice();if(inc.vivianaProjectiles196!==undefined)acc.vivianaProjectiles196=inc.vivianaProjectiles196.slice();',1);
}
module.exports={lanes,patchServer,patchClient};
