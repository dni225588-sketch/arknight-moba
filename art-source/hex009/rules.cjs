'use strict';

const assert = require('node:assert/strict');

// Resolve the distance per actual target, after the native attack has formed its
// splash, split or redirected packets. Scaling the source attack upfront would
// also amplify its native splash against minions.
function applyRelicRules(installerSource) {
  const anchor = ' P.hexInstalled206=true;';
  assert.equal(installerSource.split(anchor).length, 2, 'HEX-009 needs the HEX-008 installer');
  const rules = `
 const incomingBeforeDistanceRelics = P.itemIncoming160;
 P.itemIncoming160 = function(source, target, damage, trueDamage) {
   if (enabled(this) && !trueDamage && damage > 0 &&
       !this.hexDepth206 && !this.itemProcDepth160 && !this.extra23 &&
       operator(this, source) && operator(this, target) && source.team !== target.team) {
     const scope = teamHas(this, source.team, 'NC04');
     const saw = teamHas(this, source.team, 'NC05');
     if (scope || saw) {
       // 一格折合两个世界单位。两张收藏品分别乘算，同名光环只生效一次。
       const far = cl((D(source,target) - 2) / 10, 0, 1);
       if (scope) damage *= 1 + far;
       if (saw) damage *= 2 - far;
     }
   }
   return incomingBeforeDistanceRelics.call(this, source, target, damage, trueDamage);
 };
`;
  return installerSource.replace(anchor, () => rules + anchor);
}

module.exports = {applyRelicRules};
