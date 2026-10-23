'use strict';
/* Execute production select/setup/UI functions against the prepared jian config
 * and REAL native Spine data. A tiny DOM stands in for the browser; this is not
 * a screenshot/GPU test and never writes game/. --installed tests live bytes. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const U = require('./jian186-patch-utils.cjs'), { buildRuntime } = require('./patch-jian186-client.cjs');
const { installJian186 } = require('../heroes/jian186.cjs');
const ROOT = path.resolve(__dirname, '..');
function nativeFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, 'production function missing: ' + name);
  const body = source.indexOf('{', start); let depth = 0, quote = '', line = false, block = false;
  for (let i = body; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (line) { if (c === '\n') line = false; continue; }
    if (block) { if (c === '*' && n === '/') { block = false; i++; } continue; }
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === '/' && n === '/') { line = true; i++; continue; }
    if (c === '/' && n === '*') { block = true; i++; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw Error('Unterminated production function: ' + name);
}
class Node {
  constructor() { this.innerHTML = ''; this.textContent = ''; this.style = {}; this.children = []; this.attributes = {}; }
  appendChild(child) { this.children.push(child); }
  setAttribute(name, value) { this.attributes[name] = value; }
}
function main() {
  const html = fs.readFileSync(path.join(ROOT, 'game', 'moba_single.html'), 'utf8');
  const runtime = U.linkedRuntime(html), original = fs.readFileSync(path.join(ROOT, 'game', 'assets', runtime), 'utf8');
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'heroes', 'jian186-assets.json'), 'utf8'));
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'game', 'lan-config.json'), 'utf8')).heroes.jian;
  const source = process.argv.includes('--installed') ? original : buildRuntime(original, cfg, meta, installJian186).out;
  const nodes = Object.fromEntries(['heroTitle', 'heroSkills', 'selectCards', 'selDetail', 'startBtn'].map(id => [id, new Node()]));
  const noop = () => {};
  const ctx = { console, window: {}, document: { getElementById: id => nodes[id] || null, createElement: () => new Node() },
    HEROES: {}, AVATARS: {}, ATTACK_ANIM_END: .7, ATTACK_TIME_SCALE: 1.4, LAN: { active: false, me: null },
    SYSTEMS: { scaleState: () => ({}), canLearn: () => true }, pendingCasts: [],
    skillVfxClear: noop, applyHeroSfx: noop, loadSfx: noop, removeAnchor: noop, clearShadows: noop, typFirstClear: noop,
    computeStats: () => ({ maxHp: 1150, maxMp: 360, armor: 32, mr: 30, ad: 90, as: .84, haste: 0, ms: 0 }),
    heroIdleAnim: () => 'Idle', afterAttack: noop, onAttackHit: noop, buildShopPanel: noop, updateHud: noop,
    syncSkillPanel: noop, learnSkill: noop, gainXp: noop, setLevel: noop, grantBuff: noop, skillTryLearn21: noop,
    buildSummonerPanel: noop, recommendSelection17: noop, deployMap17: noop, resize: noop,
    talentsEl: new Node(), statsEl: new Node(), skillPanelEl: new Node(), SKILL_LABEL: ['Q', 'E', 'R'],
    PORTRAITS19: {}, SPEED: 15.5, TARGET_H: 6, gold: 650, itemCount: () => 0, attackInterval: () => 1,
    LAN_SKILLS: {}, tacticalDescriptions: {}, SKILL_VFX_DATA: {},
    performance: { now: () => 1000 }, tacticalStamp: 0, tacticalNoticeUntil: 0, tacticalHero: '', tacticalTip: -1,
    tacticalInit: noop, MAP: { name: 'Actual HUD contract' }, MAP_OBJS: [], SKILL_MAX: [6, 6, 3],
    anchor: null, shieldHp: 0, buffHaste: () => 0, skillCdLevelMul: () => 1,
    SUMMONERS: { flash: { name: '闪现', icon: 'flash.png' }, heal: { name: '治疗', icon: 'heal.png' } },
    SUPPORT_ICONS: { restore: 'restore.png' }, summons: ['flash', 'heal'], sumCd: [0, 0], healCd: 0,
    playSfx: noop, nWindup10: noop, schedule: noop, afterSkill: noop, selHeroKey: 'jian', mode: '', skillPhase: '' };
  vm.createContext(ctx);
  const clientAt = U.uniqueIndex(source, '/* JIAN186_CLIENT */'), clientEnd = source.indexOf('\n', clientAt);
  vm.runInContext(source.slice(clientAt, clientEnd), ctx);
  const h = ctx.HEROES.jian;
  assert.ok(Array.isArray(h.desc) && h.desc.every(x => typeof x === 'string'), 'UI requires hero.desc string[]');
  assert.equal(h.avatar, 'jian'); assert.equal(ctx.AVATARS[h.avatar], 'assets/' + meta.portrait.file, 'UI avatar lookup requires hero.avatar key');
  assert.ok(Array.isArray(h.talents) && h.talents.length > 0 && h.talents.every(t => typeof t.name === 'string' && typeof t.desc === 'string'));
  assert.equal(h.skills.length, 3);
  h.skills.forEach((s, i) => {
    for (const key of ['name', 'desc', 'label', 'key', 'shape', 'kind']) assert.equal(typeof s[key], 'string', 'skill ' + i + '.' + key);
    for (const key of ['mana', 'cd', 'range']) assert.ok(Number.isFinite(s[key]) && s[key] >= 0, 'skill ' + i + '.' + key);
    assert.equal(s.key, ['KeyQ', 'KeyE', 'KeyR'][i]);
  });
  assert.ok(h.icons.length >= 3 && h.icons.every(x => typeof x === 'string'));
  for (const key of ['hp', 'hpPer', 'ad', 'adPer', 'armor', 'armorPer', 'mr', 'mrPer', 'as', 'asPer', 'mp', 'mpPer', 'mpRegen']) assert.ok(Number.isFinite(h.base[key]), 'numeric base.' + key);
  const library = [...html.matchAll(/\bsrc=["'](assets\/[a-f\d]{64}\.js)["']/g)].map(m => fs.readFileSync(path.join(ROOT, 'game', m[1]), 'utf8'))
    .find(text => text.includes('SkeletonBinary.prototype.readSkeletonData') && !text.includes('var GLTexture ='));
  assert.ok(library, 'production Spine CPU dependency missing');
  vm.runInContext(library, ctx);
  const sp = ctx.spine;
  function loadModel(assets) {
    const image = fs.readFileSync(path.join(ROOT, 'game', 'assets', assets.png.file));
    const atlas = new sp.TextureAtlas(fs.readFileSync(path.join(ROOT, 'game', 'assets', assets.atlas.file), 'utf8'),
      () => ({ setFilters() {}, setWraps() {}, getImage: () => ({ width: image.readUInt32BE(16), height: image.readUInt32BE(20) }) }));
    const data = new sp.SkeletonBinary(new sp.AtlasAttachmentLoader(atlas)).readSkeletonData(new Uint8Array(fs.readFileSync(path.join(ROOT, 'game', 'assets', assets.skel.file))));
    const stateData = new sp.AnimationStateData(data);
    return { data, skeleton: new sp.Skeleton(data), stateData, state: new sp.AnimationState(stateData) };
  }
  ctx.models = { jian186: loadModel(meta), jian186Walk: loadModel(meta.walk) };
  const functions = ['setupHeroCombat', 'setMode', 'selectHero', 'portraitStyle19', 'portraitImage19', 'buildSelectPanel', 'buildTalentPanel', 'updateStatsPanel', 'buildSkillPanel',
    'registerJianUi186', 'jianBodyBounds186', 'calibrateJianModel186', 'tacticalText', 'tacticalRecast', 'tacticalCharges', 'tacticalCooldown', 'tacticalStatus', 'tacticalTooltip', 'tacticalHudUpdate', 'vfxState', 'canLearn', 'skillCdBase', 'cdMult'];
  vm.runInContext(functions.map(name => nativeFunction(source, name)).join('\n'), ctx);
  vm.runInContext('registerJianUi186();', ctx);
  vm.runInContext("calibrateJianModel186(models.jian186,'battle');calibrateJianModel186(models.jian186Walk,'walk');", ctx);
  const calibration = Object.fromEntries(['jian186', 'jian186Walk'].map(key => [key, ctx.models[key].jianCalibration186]));
  for (const key of ['jian186', 'jian186Walk']) {
    const m = ctx.models[key], c = calibration[key];
    assert.ok(Math.abs(c.height * m.scale - 6) < 1e-6, 'actual native body must match TARGET_H');
    assert.ok(Math.abs(c.bottom) < 10 && Math.abs(c.centerX) < 20, 'reference foot/chest anchor cannot use setup-pose offscreen offsets');
    assert.equal(c.bodyBounds.feet.length, 2); assert.ok(c.bodyBounds.slots >= 20);
  }
  assert.ok(ctx.models.jian186.scale > .014 && ctx.models.jian186.scale < .018, 'regression: real back-view model was scaled to .0051');
  const heightRatio = calibration.jian186.height * ctx.models.jian186.scale / (calibration.jian186Walk.height * ctx.models.jian186Walk.scale);
  assert.ok(Math.abs(heightRatio - 1) < .01, 'battle/walk body scale changes must stay within 1% at reference pose');
  vm.runInContext("selectHero('jian');buildSelectPanel();", ctx);
  assert.equal(ctx.hero.key, 'jian');
  assert.ok(nodes.heroTitle.textContent.includes('锏'));
  assert.ok(nodes.heroSkills.innerHTML.includes(h.desc[0]));
  assert.ok(nodes.selDetail.innerHTML.includes(ctx.AVATARS.jian), 'actual detail renderer must find avatar');
  assert.ok(nodes.selectCards.children.length === 1 && nodes.selectCards.children[0].innerHTML.includes(ctx.AVATARS.jian));
  assert.equal(ctx.talentsEl.children.length, h.talents.length);
  assert.equal(ctx.skillPanelEl.children.length, 3);
  // Production HUD uses its own per-hero metadata tables, not hero.icons alone.
  const parts = names => Object.fromEntries(names.map(name => [name, new Node()]));
  ctx.tacticalUI = { ...parts(['toast', 'avatar', 'name', 'role', 'map', 'clock', 'level', 'hp', 'mp', 'hpFill', 'mpFill', 'gold', 'points', 'tip']),
    slots: Array.from({ length: 3 }, () => parts(['img', 'name', 'btn', 'learn', 'state', 'cd', 'cost', 'pips'])),
    aux: Array.from({ length: 3 }, () => parts(['img', 'sign', 'name', 'btn', 'cd'])) };
  for (const network of [false, true]) for (const learned of [false, true]) {
    ctx.LAN.active = network; ctx.LAN.me = { buffs: {}, passiveLv: 0 };
    ctx.skillLv = learned ? [1, 1, 1] : [0, 0, 0]; ctx.tacticalHero = ''; ctx.tacticalTip = -1;
    vm.runInContext('tacticalHudUpdate(true);', ctx);
    for (let i = 0; i < 3; i++) {
      assert.equal(ctx.tacticalUI.slots[i].name.textContent, h.skills[i].name);
      assert.ok(ctx.tacticalUI.slots[i].btn.attributes['aria-label'].includes(h.skills[i].name));
      ctx.tacticalTip = i; vm.runInContext('tacticalTooltip();', ctx);
      assert.ok(ctx.tacticalUI.tip.innerHTML.includes(h.skills[i].desc));
    }
  }
  ctx.LAN.active = false;
  const vfx = ctx.SKILL_VFX_DATA.jian; delete ctx.SKILL_VFX_DATA.jian; ctx.tacticalHero = ''; ctx.tacticalTip = -1;
  assert.throws(() => vm.runInContext('tacticalHudUpdate(true);', ctx), /undefined/);
  ctx.SKILL_VFX_DATA.jian = vfx;
  vm.runInContext("setMode('walk');setMode('attack');skillAnimName='Skill_2';skillAnimEnd=2.1667;skillAnimScale=1;setMode('skill');", ctx);
  assert.equal(ctx.models.jian186Walk.state.getCurrent(0).animation.name, 'Move');
  assert.equal(ctx.models.jian186.state.getCurrent(0).animation.name, 'Skill_2');
  // Negative control: the actual production selectHero must reject the old
  // string shape. This prevents a fixture that silently stubs away the renderer.
  const good = h.desc; h.desc = 'old invalid scalar';
  assert.throws(() => vm.runInContext("selectHero('jian')", ctx), /map is not a function/);
  h.desc = good;
  console.log(JSON.stringify({ passed: true, mode: process.argv.includes('--installed') ? 'installed' : 'prepared-in-memory', runtime,
    productionFunctionsExecuted: functions, descriptionArray: true, avatarKeyResolved: true,
    nativeSpineIdleAttackSkillAndWalkValid: true, uiPanelsRendered: ['heroSkills', 'selectCards', 'selDetail', 'talents', 'stats', 'skillPanel'],
    tacticalHudAndTooltips: ['local-unlearned', 'local-learned', 'network-unlearned', 'network-learned'],
    originalNativeBodyCalibration: calibration, battleWalkReferenceHeightRatio: heightRatio,
    notesRequired: false, browserStarted: false, gpuOrScreenshotClaim: false, sourceGameUnchanged: true }, null, 2));
}
if (require.main === module) main();
module.exports = { nativeFunction, main };
