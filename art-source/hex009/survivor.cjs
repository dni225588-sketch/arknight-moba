'use strict';

const assert = require('node:assert/strict');

function applySurvivorRules(installerSource) {
  const previous = "  if(m.hexHas206(p,'UC04')){s.stacks.UC04=(s.stacks.UC04||0)+1;const hp=p.hp,max=p.maxHp;restat(m,p);if(p.alive)p.hp=Math.min(p.maxHp,hp+Math.max(0,p.maxHp-max));emit(m,p,'growth',{stacks:s.stacks.UC04,cardId:'UC04'});}";
  const killAnchor = ' function onKill(m,p,u,info){';
  const settled = 'if(was&&!u.alive&&!u.hexDeathSettled206){u.hexDeathSettled206=true;';
  for (const anchor of [previous,killAnchor,settled]) {
    assert.equal(installerSource.split(anchor).length,2,'expected one b1 survivor rule anchor');
  }
  // Native death credit includes a summoner's own kills and recent operator
  // hits finished by a tower. A01 and A05 still follow their original farm rules.
  const reward = `
 function survivorKill209(m,source,victim) {
   if(!operator(m,victim))return;
   const holder=m.creditedHero170(source,victim);
   if(!operator(m,holder)||holder.team===victim.team||!m.hexHas206(holder,'UC04'))return;
   const s=S(holder),hp=holder.hp,max=holder.maxHp;
   s.stacks.UC04=(s.stacks.UC04||0)+1;
   restat(m,holder);
   if(holder.alive)holder.hp=Math.min(holder.maxHp,hp+Math.max(0,holder.maxHp-max));
   emit(m,holder,'growth',{stacks:s.stacks.UC04,cardId:'UC04'});
 }
`;
  return installerSource.replace(previous,'')
    .replace(killAnchor,()=>reward+killAnchor)
    .replace(settled,()=>settled+'survivorKill209(this,p,u);');
}

module.exports = {applySurvivorRules};
