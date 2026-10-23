'use strict';
/* Pure/temporary-fixture integration tests; never writes the live game. */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const vm = require('node:vm'), assert = require('node:assert/strict');
const U = require('./jian186-patch-utils.cjs');
const { HERO, buildConfig, buildCore } = require('./add-jian186.cjs');
const { buildRuntime, prepare, modelBlock } = require('./patch-jian186-client.cjs');
const { installJian186 } = require('../heroes/jian186.cjs');
const ROOT = path.resolve(__dirname, '..');
const legacy = '(function installJian186(Match, SYSTEMS, FOUNTAIN18) {\n Match.prototype.legacy = true;\n})(Match,SYSTEMS,FOUNTAIN18);\n';
const meta = Object.fromEntries(['atlas', 'skel', 'png', 'portrait'].map((key, i) => [key, { file: String(i + 1).repeat(64) + (key === 'atlas' ? '.atlas' : key === 'skel' ? '.skel' : '.png') }]));
meta.walk = Object.fromEntries(['atlas', 'skel', 'png'].map((key, i) => [key, { file: String(i + 5).repeat(64) + (key === 'atlas' ? '.atlas' : key === 'skel' ? '.skel' : '.png') }]));
function fixture() {
  return `const ATTACK_ANIM_END=.7,ATTACK_TIME_SCALE=1.4;
var HEROES={chen:{}},AVATARS={};var C={icons:["q.png","e.png","r.png"]};
var LAN_SKILLS={},tacticalDescriptions={},SKILL_VFX_DATA={};
HEROES.chen={name:'陈'};
const MODELS={battle:{original:true}};const HERO_UNITS={hu_jian:{modelKey:'battle'},hu_ulpian:{modelKey:'battle'}};
const MODEL_HEIGHT153={};var models={};
async function loadModels23(){globalThis.baseLoads=(globalThis.baseLoads||0)+1;}
async function mobileLegacyHero177(h){globalThis.otherMobile=h;}
const MOBILE_BOOT177=false,MOBILE177={current:null};
function duoCalibrate149y(m,key){m.calibrated=key;}
const TARGET_H=7,spine={Skeleton:function(data){this.data=data;this.findBone=()=>null;this.setToSetupPose=()=>{};this.updateWorldTransform=()=>{};},AnimationStateData:function(data){this.data=data;},AnimationState:function(){this.setAnimation=()=>{};this.apply=()=>{};}};
async function loadModel(cfg){(globalThis.loadedCfgs||(globalThis.loadedCfgs=[])).push(cfg);return{scale:.02,bottom:0,centerX:0,data:{animations:(cfg===MODELS.jian186Walk?['Move','Relax']:['Idle','Attack','Skill_1','Skill_2','Skill_3']).map(name=>({name,duration:1})),findAnimation(name){return this.animations.find(a=>a.name===name)}}};}
const CORE23=(()=>{const module={exports:{}};class Match{}const SYSTEMS={},FOUNTAIN18={};
/* JIAN186_CORE */
${legacy}/* KEEP_OTHER_CORE_INSTALLER */
module.exports.kept=42;
return module.exports;})();
globalThis.probe={HEROES,AVATARS,MODELS,HERO_UNITS,models,CORE23};
`;
}
const tests = [], test = (name, fn) => tests.push([name, fn]);

test('bounded server replacement preserves a later installer and is byte-idempotent', () => {
  const src = "class Match{};const SYSTEMS={},FOUNTAIN18={};\n(function(){})(Match,SYSTEMS,FOUNTAIN18);\n/* JIAN186_HERO */\n" + legacy + '/* KEEP_AFTER_SERVER */\nMatch.prototype.after=true;\n';
  const out = buildCore(src, installJian186);
  assert.ok(out.endsWith('/* KEEP_AFTER_SERVER */\nMatch.prototype.after=true;\n'));
  assert.equal(buildCore(out, installJian186), out);
  assert.throws(() => buildCore(src + '/* JIAN186_HERO */', installJian186), /exactly one/);
  assert.throws(() => buildCore(src.replace('function installJian186', 'function unexpected'), installJian186), /unrecognized/);
});

test('top-level config insertion ignores balance.heroes and preserves custom existing tuning', () => {
  const raw = '{ "balance": {"heroes":{"jian":{"custom":true}}}, "heroes" : {"chen":{"key":"chen"}},"after":5}\n';
  const out = buildConfig(raw), cfg = JSON.parse(out);
  assert.equal(cfg.heroes.jian.key, 'jian');
  assert.equal(cfg.balance.heroes.jian.custom, true);
  assert.ok(out.startsWith('{ "balance": {"heroes":{"jian":{"custom":true}}}, "heroes" : {'));
  cfg.heroes.jian.base.ad = 177;
  const tuned = JSON.stringify(cfg);
  assert.equal(buildConfig(tuned), tuned);
  assert.equal(buildConfig(out), out);
});

test('client replacement preserves later CORE23 code and is byte-idempotent', () => {
  const out = buildRuntime(fixture(), HERO, meta, installJian186).out;
  assert.ok(out.includes('/* KEEP_OTHER_CORE_INSTALLER */\nmodule.exports.kept=42;'));
  assert.equal(buildRuntime(out, HERO, meta, installJian186).out, out);
  assert.ok(out.includes(installJian186.toString()));
});

test('PC/mobile hooks load the dedicated jian model and never overwrite battle/other heroes', async () => {
  const out = buildRuntime(fixture(), HERO, meta, installJian186).out;
  const context = { console };
  vm.runInNewContext(out, context);
  // This fixture checks loader/registry isolation; the separate production UI
  // test runs the real calibration on the original native Spine assets.
  context.calibrateJianModel186 = (m, role) => { m.calibrated = role === 'battle' ? 'jian186' : 'jian186Walk'; };
  const p = context.probe, originalBattle = p.MODELS.battle;
  assert.equal(p.HEROES.jian.battleModel, 'jian186');
  assert.equal(p.HEROES.jian.walkModel, 'jian186Walk');
  assert.equal(p.HEROES.jian.avatar, 'jian');
  assert.equal(Array.isArray(p.HEROES.jian.desc), true);
  assert.equal(p.HEROES.jian.desc[0], HERO.desc);
  assert.equal(p.AVATARS[p.HEROES.jian.avatar], p.AVATARS.jian);
  await context.loadModels23();
  assert.equal(p.MODELS.battle, originalBattle);
  assert.equal(p.HERO_UNITS.hu_ulpian.modelKey, 'battle');
  assert.equal(context.loadedCfgs[0], p.MODELS.jian186);
  assert.equal(context.loadedCfgs[1], p.MODELS.jian186Walk);
  assert.ok(p.models.jian186Walk.data.findAnimation('Move'));
  assert.equal(p.models.jian186.data.findAnimation('Move'), undefined, 'battle asset has no synthetic Move alias');
  assert.equal(p.models.jian186.calibrated, 'jian186');
  assert.equal(p.HERO_UNITS.hu_jian.modelKey, 'jian186');
  assert.equal(p.HERO_UNITS.hu_jian.buildKey, 'jian186Walk');
  assert.equal(p.HERO_UNITS.hu_jian.move, 'Move');
  assert.equal(context.SKILL_VFX_DATA.jian[1].name, HERO.skills[1].name);
  assert.equal(context.LAN_SKILLS.jian[1], HERO.skills[1].desc);
  assert.equal(context.tacticalDescriptions.jian, context.LAN_SKILLS.jian);
  assert.equal(p.HEROES.jian.skills[1].animation, 'Skill_2');
  delete p.models.jian186;
  await context.mobileLegacyHero177('jian');
  assert.ok(p.models.jian186);
  await context.mobileLegacyHero177('chen');
  assert.equal(context.otherMobile, 'chen');
  assert.equal(p.CORE23.kept, 42);
});

test('runtime comes from HTML and ambiguous/missing references are rejected', () => {
  assert.equal(U.linkedRuntime('<script src="assets/runtime-05-abc123.js?rev=1"></script>'), 'runtime-05-abc123.js');
  assert.throws(() => U.linkedRuntime('<script src="other.js"></script>'), /exactly one/);
  assert.throws(() => U.linkedRuntime('<script src="assets/runtime-05-a.js"></script><script src="assets/runtime-05-b.js"></script>'), /exactly one/);
});

function temporary(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jian186-test-'));
  return Promise.resolve().then(() => fn(dir)).finally(() => {
    const absolute = path.resolve(dir), tempRoot = path.resolve(os.tmpdir()) + path.sep;
    assert.ok(absolute.startsWith(tempRoot) && path.basename(absolute).startsWith('jian186-test-'));
    fs.rmSync(absolute, { recursive: true, force: true });
  });
}

test('real prepare/commit selects linked runtime, fixes UTF-8 bytes, and reruns without changes', () => temporary(dir => {
  fs.mkdirSync(path.join(dir, 'game', 'assets'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'heroes'));
  fs.copyFileSync(path.join(ROOT, 'heroes', 'jian186.cjs'), path.join(dir, 'heroes', 'jian186.cjs'));
  const source = fixture(), runtime = 'runtime-05-' + U.sha256(source).slice(0, 20) + '.js';
  const manifest = {}, m = { walk: {} };
  for (const key of ['atlas', 'skel', 'png', 'portrait']) {
    const bytes = Buffer.from('asset-' + key), ext = key === 'atlas' ? 'atlas' : key === 'skel' ? 'skel' : 'png';
    const file = U.sha256(bytes) + '.' + ext;
    fs.writeFileSync(path.join(dir, 'game', 'assets', file), bytes);
    m[key] = { file, bytes: bytes.length }; manifest[file] = { bytes: bytes.length, mime: 'test/asset' };
  }
  for (const key of ['atlas', 'skel', 'png']) {
    const bytes = Buffer.from('walk-asset-' + key), ext = key === 'atlas' ? 'atlas' : key === 'skel' ? 'skel' : 'png';
    const file = U.sha256(bytes) + '.' + ext;
    fs.writeFileSync(path.join(dir, 'game', 'assets', file), bytes);
    m.walk[key] = { file, bytes: bytes.length }; manifest[file] = { bytes: bytes.length, mime: 'test/asset' };
  }
  fs.writeFileSync(path.join(dir, 'heroes', 'jian186-assets.json'), JSON.stringify(m));
  fs.writeFileSync(path.join(dir, 'game', 'lan-config.json'), JSON.stringify({ heroes: { jian: HERO } }));
  fs.writeFileSync(path.join(dir, 'game', 'assets', 'runtime-05-0000.js'), 'throw Error("wrong runtime");');
  fs.writeFileSync(path.join(dir, 'game', 'assets', runtime), source);
  manifest[runtime] = { bytes: source.length, mime: 'text/javascript', keep: 'custom' };
  fs.writeFileSync(path.join(dir, 'game', 'assets-manifest.json'), JSON.stringify(manifest));
  fs.writeFileSync(path.join(dir, 'game', 'moba_single.html'), '<script src="assets/' + runtime + '"></script>');
  const plan = prepare(dir);
  assert.equal(plan.runtimeName, runtime);
  U.commitFiles(plan.changes, plan.removals);
  const asset = fs.readFileSync(path.join(dir, 'game', 'assets', plan.newName));
  const nextManifest = JSON.parse(fs.readFileSync(path.join(dir, 'game', 'assets-manifest.json')));
  assert.equal(nextManifest[plan.newName].bytes, asset.length);
  assert.equal(nextManifest[plan.newName].keep, 'custom');
  assert.notEqual(asset.toString().length, asset.length, 'fixture has multibyte Chinese');
  assert.equal(U.sha256(asset).slice(0, 20), plan.newName.slice(11, -3));
  assert.equal(fs.existsSync(path.join(dir, 'game', 'assets', runtime)), false);
  assert.equal(fs.existsSync(path.join(dir, 'game', 'assets', 'runtime-05-0000.js')), true);
  const repeat = prepare(dir);
  assert.equal(repeat.newName, plan.newName);
  assert.equal(U.commitFiles(repeat.changes, repeat.removals), 0);
  const manifestBefore = fs.readFileSync(path.join(dir, 'game', 'assets-manifest.json'));
  fs.writeFileSync(path.join(dir, 'game', 'assets', m.png.file), 'corrupt');
  assert.throws(() => prepare(dir), /hash mismatch/);
  assert.deepEqual(fs.readFileSync(path.join(dir, 'game', 'assets-manifest.json')), manifestBefore, 'preflight failure cannot partially edit manifest');
}));

test('a failed transaction restores original files and removes staged files', () => temporary(dir => {
  const a = path.join(dir, 'a.txt'), b = path.join(dir, 'b.txt');
  fs.writeFileSync(a, 'original A'); fs.writeFileSync(b, 'original B');
  const rename = fs.renameSync; let n = 0;
  try {
    fs.renameSync = function () { if (++n === 2) throw Error('injected write failure'); return rename.apply(this, arguments); };
    assert.throws(() => U.commitFiles([[a, 'new A'], [b, 'new B']]), /injected/);
  } finally { fs.renameSync = rename; }
  assert.equal(fs.readFileSync(a, 'utf8'), 'original A');
  assert.equal(fs.readFileSync(b, 'utf8'), 'original B');
  assert.deepEqual(fs.readdirSync(dir).sort(), ['a.txt', 'b.txt']);
}));

if (process.argv.includes('--installed')) test('installed server/client, manifest/hash and repeat application agree', () => {
  const core = fs.readFileSync(path.join(ROOT, 'game', 'lan-core.cjs'), 'utf8');
  assert.equal(buildCore(core, installJian186), core);
  const plan = prepare(ROOT);
  assert.equal(plan.runtimeName, plan.newName, 'installed runtime is exactly the new installer/model registration');
  assert.equal(plan.removals.length, 0);
  for (const [file, content] of plan.changes) assert.equal(fs.readFileSync(file, 'utf8'), content, 'installed bytes differ: ' + file);
});

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log('PASS  ' + name); }
    catch (error) { failed++; console.error('FAIL  ' + name + '\n' + error.stack); }
  }
  console.log('\n' + (tests.length - failed) + '/' + tests.length + ' integration checks passed');
  process.exitCode = failed ? 1 : 0;
})();
