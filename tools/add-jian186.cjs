'use strict';
/* 把锏 186 接进协作仓库：写入 lan-config.heroes.jian，并把 E 模块追加到 lan-core.cjs。
 * 幂等：已有配置保留；仅替换明确的锏安装块，保留后续安装器。 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const CFG = path.join(ROOT, 'game', 'lan-config.json');
const CORE = path.join(ROOT, 'game', 'lan-core.cjs');
const MOD = path.join(ROOT, 'heroes', 'jian186.cjs');
const MARK = '/* JIAN186_HERO */';
const { jsonProperty, installerBlock, replaceInstaller, syntax, commitFiles } = require('./jian186-patch-utils.cjs');

const HERO = {
  key: 'jian', name: '锏', title: '轻装战刺', role: '战士|刺客', range: 8,
  base: {
    level: 1, hp: 1150, hpPer: 88, ad: 90, adPer: 4.2, armor: 32, armorPer: 3.6,
    mr: 30, mrPer: 1.4, as: 0.84, asPer: 0.024, mp: 360, mpPer: 40, mpRegen: 7, speed: 15.5
  },
  talents: [{
    id: 'jian186', name: '天生的武者', innate: true, on: true,
    desc: '1 级自动生效。基础暴击率 +10%~25%（随等级）。普攻暴击命中时使目标战栗 0.6 秒；重复触发不叠加、不刷新持续时间。攻击被自身战栗的目标时无视其 10%~20% 防御力。'
  }],
  skills: [
    {
      key: 'KeyQ', label: 'Q', name: '纯粹的武力', anim: 'Skill_1', cd: 8, mana: 40,
      range: 12, angle: 120, shape: 'cone', kind: 'cone', color: '#d8d2c4',
      desc: '5 秒内下一次普攻替换为横扫：距离 +100 码（+5.3 单位），120° 扇形，额外造成 20~70 +100% 攻击力物理伤害，并减速 25%+0.25×暴击率，持续 1 秒。冷却 8~5.5 秒。（未实装）'
    },
    {
      key: 'KeyE', label: 'E', name: '无声的嘲笑', anim: 'Skill_2', cd: 20, mana: 50,
      range: 14.67, shape: 'target', kind: 'target', color: '#b9c6d8',
      desc: '锁定 275 码内最近的敌人，突进至其身后（突进距离封顶 150 码）。对路径上的敌人斩击两次；若真正冲到目标身边（≤150 码）再补一次终点斩。每段 30~115 +40% 攻击力物理伤害并施加战栗 0.35~0.6 秒（可叠加）。斩击必定暴击。每敌每段至多一次攻击特效。初始 1 次充能，命中敌方英雄回充 1 次（上限 2），施法间隔 2.5 秒。'
    },
    {
      key: 'KeyR', label: 'R', name: '归于宁静', anim: 'Skill_3', cd: 140, mana: 100,
      range: 21.33, shape: 'point', kind: 'point', color: '#e8e2d6',
      desc: '0.3 秒不可选中并向前闪烁至多 400 码，路径留下 3 道斩击，0.5 秒硬直后引爆。每道 60~120 +25% 攻击力物理伤害并战栗 0.5 秒。6 秒内可再次使用至多 3 次。（未实装）'
    }
  ],
  desc: '轻装战刺。双击普攻、暴击战栗、突进收割。数值为 186 草案，待实测平衡。'
};

function buildConfig(raw) {
  const parsed = JSON.parse(raw);
  const heroes = jsonProperty(raw, 0, 'heroes');
  if (!heroes || !parsed.heroes || Array.isArray(parsed.heroes)) throw Error('config: top-level heroes object missing');
  const existing = jsonProperty(raw, heroes.start, 'jian');
  if (existing) {
    if (parsed.heroes.jian?.key !== 'jian' || !Array.isArray(parsed.heroes.jian.skills)) throw Error('config: invalid existing heroes.jian');
    return raw; // Preserve collaborators' tuning; do not replace unrelated balance.heroes.
  }
  const at = heroes.start + 1;
  const candidate = raw.slice(0, at) + '"jian":' + JSON.stringify(HERO) + (Object.keys(parsed.heroes).length ? ',' : '') + raw.slice(at);
  if (JSON.parse(candidate).heroes.jian.key !== 'jian') throw Error('config: insertion failed validation');
  return candidate;
}

function buildCore(src, installJian186) {
  if (!src.includes('})(Match,SYSTEMS,FOUNTAIN18);')) throw Error('core: installer anchor not found');
  const block = installerBlock('JIAN186_HERO', installJian186);
  const replaced = replaceInstaller(src, 'JIAN186_HERO', block);
  const out = replaced === null ? src + (src.endsWith('\n') ? '' : '\n') + block : replaced;
  if (out.split(MARK).length !== 2) throw Error('core: injection ambiguous');
  return syntax(out, CORE);
}

function main() {
  delete require.cache[require.resolve(MOD)];
  const { installJian186 } = require(MOD);
  const config = buildConfig(fs.readFileSync(CFG, 'utf8'));
  const core = buildCore(fs.readFileSync(CORE, 'utf8'), installJian186);
  const changed = commitFiles([[CFG, config], [CORE, core]]);
  console.log('jian config/server: verified, changed files', changed, '| core bytes', Buffer.byteLength(core));
}
if (require.main === module) main();
module.exports = { HERO, buildConfig, buildCore };
