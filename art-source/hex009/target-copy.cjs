'use strict';

const assert = require('node:assert/strict');
const { cards: originalCards } = require('../hex007/live-cards.json');
const originals = new Map(originalCards.map(card => [card.id, card]));
const projectileEligibility = '仅基础攻击为远程的干员可选，凯尔希、淬羽赫默和Mon3tr除外。';

// These cards use their original attack targets or explicitly affect their own
// summon. Keep their original numbers, target exceptions and descriptions.
const originalTargets = new Set(['A04', 'A05', 'S01', 'S03', 'S05', 'UC02']);
const distanceRule = '加成给全队干员本体。对敌方目标的普攻与自身技能直伤按距离提高，包括攻击小兵和野怪。真实伤害、召唤物攻击、装备和海克斯追加伤害、反伤及分担伤害不参与放大。';

function applyTargetCopy(cards) {
  assert(Array.isArray(cards) && cards.length === 63 && new Set(cards.map(card => card.id)).size === 63);
  return cards.map(card => {
    const old = originals.get(card.id);
    if (card.category === 'projectile') {
      return { ...card, description: old.description, rules: [...old.rules, projectileEligibility] };
    }
    if (originalTargets.has(card.id)) {
      return { ...card, description: old.description, rules: [...old.rules] };
    }
    if (card.id === 'C04') {
      return { ...card, description: '你的原生召唤物普攻命中敌方干员时，你和它各获得持续3秒的护盾。所有召唤物共享12秒冷却。',
        rules: [...old.rules, '仅凯尔希、维什戴尔和夕可以抽到本卡。'] };
    }
    if (card.id === 'UP01-IV') {
      return { ...card, description: '自身最大生命和双抗提高15%。保留III阶分担，按自身实际生命损失的15%反弹伤害。',
        rules: [...old.rules] };
    }
    if (card.id === 'S04') {
      return { ...card, description: old.description, rules: [...old.rules] };
    }
    if (card.id === 'UC12') {
      return { ...card, description: '召唤一名猎潮骑士跟随你，攻击己方视野内的敌人。追击超过18世界单位时归队。', rules: [...old.rules] };
    }
    if (card.id === 'UC04') {
      return { ...card, description: '每击败一名敌方干员，你的最大生命和攻击力永久增加，增量各为获得本卡时对应数值的20%。',
        rules: ['只统计归属持有者的敌方干员击杀。助攻、队友击杀、补刀和摧毁建筑不叠层。同一名干员的一次阵亡只结算一次。', old.rules[1]] };
    }
    if (card.id === 'UC05' || card.id === 'UC09') {
      return { ...card, rules: [...old.rules] };
    }
    if (card.id === 'NC04' || card.id === 'NC05') {
      const direction = card.id === 'NC04' ? '与目标相距越远' : '离目标越近';
      return { ...card, description: '友方干员' + direction + '，普攻与技能直伤越高，最多提高100%。',
        rules: [card.rules[0], distanceRule, card.rules[2]] };
    }
    return card;
  });
}

module.exports = { applyTargetCopy };
