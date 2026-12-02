'use strict';

const assert = require('node:assert/strict');

function installSkadiRankHud(spec) {
  const slots = [spec.mechanics210.q, spec.mechanics210.e, spec.mechanics210.r];
  const previousCooldown = skillCdBase;
  skillCdBase = function(i) {
    if (hero.key !== 'skadi' || !slots[i]) return previousCooldown.apply(this, arguments);
    const values = slots[i].cd;
    return values[Math.max(0, Math.min(values.length - 1, (skillLv[i] || 1) - 1))];
  };

  function valuesAt(i, rank) {
    const config = slots[i], cd = '基础冷却 ' + config.cd[rank - 1] + ' 秒';
    if (i === 1) return '每段伤害 ' + config.damage[rank - 1] + '＋' + Math.round(config.adRatio * 100) + '% 攻击力，' + cd;
    if (i === 2) return '护盾 ' + Math.round(config.shield[rank - 1] * 100) + '% 最大生命，' + cd;
    return cd;
  }

  const previousTooltip = tacticalTooltip;
  tacticalTooltip = function() {
    const result = previousTooltip.apply(this, arguments);
    const i = tacticalTip, tip = tacticalUI?.tip;
    if (hero.key !== 'skadi' || !slots[i] || !tip || tip.hidden) return result;
    const rank = skillLv[i] || 0, max = slots[i].cd.length;
    const details = document.createElement('p');
    details.dataset.skadiRank = String(rank);
    if (rank > 0) details.append('当前 ' + rank + ' 级　' + valuesAt(i, rank));
    if (rank < max) {
      if (rank > 0) details.append(document.createElement('br'));
      details.append((rank ? '下一级' : '学习后') + '　' + valuesAt(i, rank + 1));
    }
    tip.querySelector('small').before(details);
    return result;
  };
}

function patchRuntime(text) {
  const marker = '/* SKADI210_FORMAL_SKILL_RANKS */';
  assert(!text.includes(marker), 'Rank tooltip patch was already applied');
  const anchor = "const own=()=>LAN.active&&hero.key==='skadi'&&LAN.me?.alive?LAN.me.skadi210:null;";
  assert.equal(text.split(anchor).length, 2, 'Skadi client HUD anchor changed');
  return text.replace(anchor, () => marker + '\n(' + installSkadiRankHud + ')(spec);\n' + anchor);
}

module.exports = {patchRuntime};
