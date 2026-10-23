'use strict';

/* 锏 · 轻装战刺 — E「无声的嘲笑」核心实现（186）

 * 设计已按评审意见收敛：
 *   - 锁定 275 码（14.67 u），但突进距离封顶 150 码（8 u）
 *   - 只有真正冲到目标身边（d <= 8 u）才触发"终点斩"；远距离先手只吃路径斩
 *   - 充能初始 1 次，命中敌方英雄才回充 1 次（上限 2）
 *   - 施法间隔 2.5 s
 *   - 斩击必定暴击；每个敌人每段至多一次攻击特效（本实现不重复触发 on-hit）
 *
 * 尚未接的部分（等实测）：Q / R、被动「天生的武者」暴击率、战栗的"禁止普攻"执行。
 * 战栗目前只记录状态（u.shiver186），执行开关默认关闭。
 */

function installJian186(Match, SYSTEMS, FOUNTAIN18) {
  const P = Match.prototype;
  if (P.jianInstalled186) return;
  Object.defineProperty(P, 'jianInstalled186', { value: true });
  const old = { skill: P.skill, tick: P.tick };

  const HERO = 'jian';
  const SLOT = 1;
  const CODE = 18.75;                 // 码 / 单位：150 码 = 8 u
  const DASH_CAP = 8;                 // 突进封顶（150 码）
  const LOCK = 275 / CODE;            // 锁定距离 14.67 u
  const END_R = 150 / CODE;           // 终点斩半径 8 u
  const BEHIND = 1.5;                 // 落点越过目标 1.5 u（"身后"）
  const GAP = 2.5;                    // 施法间隔
  const SLASH_W = 2.2;                // 路径斩宽度
  const MAX_CHARGES = 2;
  const DMG = [30, 45, 60, 75, 90, 115];
  const RATIO = .4;
  const SHIVER = [.35, .4, .45, .5, .55, .6];

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function st(p) {
    return p.jian186 || (p.jian186 = { charges: 1, gap: 0, casts: 0, lastHit: null });
  }
  function recharge(sk, lv, haste) {
    return (sk.cd || 12) * (1 - .05 * (lv - 1)) * 100 / (100 + (haste || 0));
  }
  function recover(p) {
    const s = p.jian186;
    if (s && s.charges <= 0 && (p.skillCd?.[SLOT] || 0) <= 0) s.charges = 1;
  }
  function shiver(m, p, u, sec) {
    if (!u || !u.alive) return;
    const s = u.shiver186;
    if (s && s.until > m.t) { s.until += sec; s.stacks = (s.stacks || 1) + 1; }
    else u.shiver186 = { until: m.t + sec, stacks: 1, src: p.id };
  }
  function slash(m, p, list, lv, collected) {
    const lvl = clamp(lv, 1, 6);
    const base = DMG[lvl - 1] + RATIO * p.ad;
    const mult = p.critDamage || 1.5;
    for (const u of list) {
      if (!u || !u.alive) continue;
      m.damage(p, u, base * mult, false, false, SLOT);   // 必定暴击：直接结算暴击后的伤害
      shiver(m, p, u, SHIVER[lvl - 1]);
      collected.add(u);
    }
  }

  function castE(m, p, point) {
    if (!p.alive || p.stun > 0) return false;
    recover(p);
    const s = st(p);
    const cfg = m.c.heroes?.[HERO];
    const sk = cfg?.skills?.[SLOT];
    const lv = p.skillLv?.[SLOT] || 0;
    if (!sk || lv < 1) return false;
    if (s.gap > m.t) return false;                       // 施法间隔
    if (s.charges <= 0) return false;
    if ((p.skillCd?.[SLOT] || 0) > 0) return false;      // 充能耗尽后进入冷却
    if ((p.mp || 0) < (sk.mana || 0)) return false;

    // 锁定：范围内最近的敌人，英雄优先
    const cand = m.enemies(p, LOCK).filter(u => u && u.alive && u !== p);
    if (!cand.length) return false;
    cand.sort((a, b) => (b.kind === 'hero') - (a.kind === 'hero') || dist(p, a) - dist(p, b));
    const target = cand[0];

    const from = { x: p.x, z: p.z };
    const d = dist(p, target) || 1;
    const dir = { x: (target.x - p.x) / d, z: (target.z - p.z) / d };
    const travel = Math.min(d + BEHIND, DASH_CAP);
    const reached = d <= DASH_CAP;                        // 真冲到了才吃终点斩
    const raw = { x: p.x + dir.x * travel, z: p.z + dir.z * travel };
    const landing = m.nav?.resolve ? m.nav.resolve(raw.x, raw.z) : raw;

    p.mp -= sk.mana || 0;
    p.x = landing.x; p.z = landing.z;
    p.path = null; p.dest = null; p.pathGoal = null;
    p.face = dir.z >= 0 ? 1 : -1;

    const hits = new Set();
    const pathHits = [];
    for (const u of m.enemies(p, Infinity, landing, true)) {
      if (!u || !u.alive || u === p) continue;
      if (lineDistance(u, from, landing) <= SLASH_W / 2 + 1) pathHits.push(u);
    }
    slash(m, p, pathHits, lv, hits);                      // 路径第一刀
    slash(m, p, pathHits, lv, hits);                      // 路径第二刀
    if (reached) slash(m, p, m.enemies(p, END_R, landing, true), lv, hits);   // 终点斩

    s.casts++;
    s.charges--;
    const hitHero = [...hits].some(u => u.kind === 'hero');
    if (hitHero && s.charges < MAX_CHARGES) s.charges++;   // 命中英雄回充
    if (s.charges <= 0) p.skillCd[SLOT] = recharge(sk, lv, p.haste);
    s.gap = m.t + GAP;
    s.lastHit = [...hits].length;

    m.emit({ type: 'skill', from: p.id, hero: HERO, slot: SLOT, x: landing.x, z: landing.z, targets: [...hits].length });
    m.fx23?.(p, SLOT, target);
    return true;
  }

  P.skill = function (p, i, point) {
    if (p?.hero !== HERO || i !== SLOT) return old.skill.apply(this, arguments);
    return castE(this, p, point);
  };

  // Exhaustion starts the normal cooldown; its natural completion must restore
  // the initial charge without requiring a second input or touching other heroes.
  P.tick = function () {
    const result = old.tick.apply(this, arguments);
    for (const p of this.players) if (p.hero === HERO) recover(p);
    return result;
  };

  /* 只读查询，给测试和 UI 用 */
  P.jianState186 = function (p) {
    const s = st(p);
    return { charges: s.charges, gap: s.gap, casts: s.casts, dashCap: DASH_CAP, lock: LOCK, endRadius: END_R };
  };
}

module.exports = { installJian186 };
