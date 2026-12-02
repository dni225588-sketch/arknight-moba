'use strict';

const assert = require('node:assert/strict');

const tooltip = 'function tacticalTooltip(){';
const original = '(skillCdBase(i)*cdMult()).toFixed(1)+" 秒<br>等级 "';
const display = 'tooltipCooldown211(i).toFixed(1)+" 秒<br>等级 "';
const marker = '/* RAY211_RECALL_TOOLTIP */';

function replaceOnce(source, before, after) {
  assert.equal(source.split(before).length, 2, 'Expected one Ray HUD patch anchor');
  return source.replace(before, () => after);
}

function tooltipCooldown211(i) {
  if (hero.key !== 'ray' || i !== 0) return skillCdBase(i) * cdMult();
  const rank = Math.max(1, Math.min(rayRecallRanks211.length, skillLv[0] || 1));
  const base = rayRecallRanks211[rank - 1];
  if (LAN.active && Number.isFinite(LAN.me?.haste)) return rayCooldownWithHaste211(LAN.me, base);
  return base * cdMult();
}

function hudSource(source) {
  // Capture the constants and haste calculation from the embedded combat core.
  // Fail the build if their representation changes instead of shipping stale UI.
  const rules = [...source.matchAll(/function ray209\([^)]*\)\{\s*const qcd=(\[[\d.,\s]+\]),ecd=/g)];
  const haste = [...source.matchAll(/\bhaste=(\(p,n\)=>n\*100\/\(100\+Math\.max\(-90,p\.haste\|\|0\)\));/g)];
  assert.equal(rules.length, 1, 'Expected one set of Ray recall cooldowns');
  assert.equal(haste.length, 1, 'Expected the trio combat haste calculation');
  const ranks = JSON.parse(rules[0][1]);
  assert.equal(ranks.length, 5);
  assert(ranks.every(value => Number.isFinite(value) && value > 0));
  return marker + '\nconst rayRecallRanks211=' + JSON.stringify(ranks) + ';\n' +
    'const rayCooldownWithHaste211=' + haste[0][1] + ';\n' + tooltipCooldown211 + '\n';
}

function patchRuntime(source) {
  assert(!source.includes(marker), 'Ray recall HUD patch already installed');
  const patched = replaceOnce(source, tooltip, hudSource(source) + tooltip);
  return replaceOnce(patched, original, display);
}

function stripRuntime(source) {
  return replaceOnce(replaceOnce(source, hudSource(source) + tooltip, tooltip), display, original);
}

module.exports = {patchRuntime, stripRuntime};
