'use strict';

const assert = require('node:assert/strict');

const oldCast = "this.emit({type:'equipment160',kind:k,from:p.id,to:target?.id,x:pt.x,z:pt.z,item:id});return true;";
const newCast = `// Describe the resolved action, after command validation and application. The cursor
  // is not the impact of a missile, the end of a collision-limited dash, or a self cast.
  const recipient212=k==='gunblade'?enemy:['vow','mikael'].includes(k)?target:null;
  const deployed212=['ward','controlWard','farWard','supportWard'].includes(k)?this.wards160?.at(-1):null;
  const at212=recipient212||deployed212||(k==='redemption'?pt:p);
  this.emit({type:'equipment160',kind:k,from:p.id,to:recipient212?.id,x:at212.x,z:at212.z,item:id,equip212:true});return true;`;
const oldImpact = "type:'equipment160',kind:'healArea',from:p.id,x:at.x,z:at.z,radius:8";
const newImpact = oldImpact + ",equip212:true";
const oldSnapshot = 'out.wards160=(this.wards160||[]).filter(w=>this.itemWardVisible160(team,w)).map(w=>({...w}));return out;';
const newSnapshot = oldSnapshot.replace('return out;', `
  if(team)out.events=out.events.filter(e=>{
    if(!e.equip212||!['redemption','healArea','ward','controlWard','farWard','supportWard'].includes(e.kind))return true;
    const source=this.players.find(u=>u.id===e.from);
    return !!source&&(source.team===team||this.visible(team,{kind:'minion',alive:true,team:source.team,x:e.x,z:e.z},out.vision));
  });
  return out;`);
const oldVisuals = "['shield','reborn','healArea','redemption','locket','stasis','chain'].includes(e.kind)";
const newVisuals = "['shield','reborn','chain'].includes(e.kind)";
const fields = [[oldCast,newCast], [oldImpact,newImpact], [oldSnapshot,newSnapshot]];
function applyEdits(input, pairs, reverse) {
  for (const [before, after] of pairs) {
    const from = reverse ? after : before;
    const to = reverse ? before : after;
    assert.equal(input.split(from).length, 2, 'Expected a single equipment feedback anchor: ' + from.slice(0,90));
    input = input.replace(from, () => to);
  }
  return input;
}
module.exports = {
  patch:source=>applyEdits(source,fields,false),
  strip:source=>applyEdits(source,fields,true),
  patchClient:source=>applyEdits(source,[[oldVisuals,newVisuals]],false),
  stripClient:source=>applyEdits(source,[[oldVisuals,newVisuals]],true)
};

