'use strict';

const damageRule = '只加成我方干员普攻和自身技能对敌方干员造成的直接物理、法术伤害。真实伤害、召唤物攻击、装备和海克斯的追加伤害、反伤及分担伤害均不触发。';
const stackingRule = '同队多份同名藏品只生效一次。狙击镜和电锯的倍率分别计算并相乘。';

const newCards = [
  {
    id: 'NC04',
    name: 'Scout的狙击镜',
    category: 'collectible',
    rarity: 6,
    family: null,
    icon: 'art-source/hex009/icons/scout-scope.png',
    description: '友方干员离敌方干员越远，普攻与技能直伤越高，最远提高100%。',
    rules: [
      '命中时按双方的距离计算。2单位以内无加成，7单位时伤害提高50%，12单位及以外提高100%。中间距离按直线比例计算。',
      damageRule,
      stackingRule,
    ],
  },
  {
    id: 'NC05',
    name: 'Blaze的电锯',
    category: 'collectible',
    rarity: 6,
    family: null,
    icon: 'art-source/hex009/icons/blaze-chainsaw.png',
    description: '友方干员离敌方干员越近，普攻与技能直伤越高，近身提高100%。',
    rules: [
      '命中时按双方的距离计算。2单位以内伤害提高100%，7单位时提高50%，12单位及以外无加成。中间距离按直线比例计算。',
      damageRule,
      stackingRule,
    ],
  },
];

module.exports = { newCards };
