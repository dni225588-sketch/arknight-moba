'use strict';
// Use in the already running production eval hook. This file starts no browser,
// loads no substitute models, changes no production files and poses only clones.
// report.jian186 = await run(require('./probe-jian186.cjs').expression({
//   expectedMobile: mobile, requireActualPlayer: true
// }));
const fs = require('node:fs'), path = require('node:path');

function probeJian186(options) {
  const must = (ok, message) => { if (!ok) throw Error('Jian186 native model: ' + message); };
  must(typeof ASSETS_JIAN186 !== 'undefined' && typeof HEROES !== 'undefined' && HEROES.jian,
    'hero/config registration missing');
  must(typeof MODELS !== 'undefined' && typeof models !== 'undefined', 'production model registry missing');
  const mobile = typeof MOBILE_BOOT177 !== 'undefined' && !!MOBILE_BOOT177;
  if ('expectedMobile' in options) must(mobile === options.expectedMobile, 'bootstrap mobile mode mismatch');
  const h = HEROES.jian, m = models[h.battleModel], w = models[h.walkModel];
  must(h.battleModel === 'jian186', 'battle model points to a shared/other hero key: ' + h.battleModel);
  must(h.walkModel === 'jian186Walk', 'walk model is not the original dedicated build source: ' + h.walkModel);
  must(m?.data && m.skeleton && m.state && m.stateData && w?.data, 'production bootstrap did not actually load the jian model');
  must(m !== models.battle && m.data !== models.battle?.data && w !== models.battle,
    'jian is using Ulpian battle model/data');
  const asset = ASSETS_JIAN186.heroes.jian.models.jian186;
  must(MODELS.jian186 === asset, 'model registry does not use the registered jian source');
  for (const key of ['atlas', 'skel', 'png']) {
    must(MODELS.jian186[key] === options.expectedBattleAssets[key], 'original asset URL mismatch: ' + key);
    for (const [other, cfg] of Object.entries(MODELS)) {
      if (/^jian186(?:Walk)?$/.test(other)) continue;
      must(cfg?.[key] !== MODELS.jian186[key], 'jian source overwrote another model: ' + other + '/' + key);
    }
  }
  for (const key of ['atlas', 'skel', 'png']) must(MODELS.jian186Walk[key] === options.expectedWalkAssets[key], 'original walk URL mismatch: ' + key);
  must(w !== m && w.data !== m.data, 'walk must use the real build asset, not a synthetic Move alias');
  must(HEROES.ulpian.battleModel === 'battle' && HERO_UNITS.hu_ulpian.modelKey === 'battle', 'Ulpian model registration changed');
  must(HERO_UNITS.hu_jian?.modelKey === h.battleModel, 'remote unit model registration differs from player');
  if (h.walkModel !== h.battleModel) must(HERO_UNITS.hu_jian.buildKey === h.walkModel, 'remote walk model registration differs');
  must([m.scale, m.bottom, m.centerX, w.scale, w.bottom, w.centerX].every(Number.isFinite) && m.scale > 0 && w.scale > 0,
    'body calibration contains invalid values');

  const before = {
    map: JSON.stringify({ map: MAP, solids: SOLIDS, snapshot: LAN.snapshot }),
    others: JSON.stringify(Object.entries(HEROES).filter(([key]) => key !== 'jian')),
    source: [m, w].map(q => JSON.stringify(q.skeleton.bones.map(b => [b.worldX, b.worldY, b.a, b.b, b.c, b.d]))),
    modelKeys: Object.keys(models).join('|'), battle: models.battle,
    state: m.state, skeleton: m.skeleton
  };
  const textures = [];
  must(m.atlas177?.pages?.length > 0, 'real parsed Spine atlas missing');
  for (const [role, model, expected] of [['battle', m, options.expectedBattleAssets], ['walk', w, options.expectedWalkAssets]]) {
   must(model.atlas177?.pages?.length > 0, role + ': real parsed Spine atlas missing');
   for (const page of model.atlas177.pages) {
    const texture = page.texture, image = texture?.getImage?.(), context = texture?.context?.gl;
    const width = image?.naturalWidth || image?.width, height = image?.naturalHeight || image?.height;
    must(width > 0 && height > 0 && page.width === width && page.height === height, 'atlas image did not decode');
    must(context && texture.texture && context.isTexture(texture.texture), 'atlas has no live uploaded WebGL texture');
    const url = image.currentSrc || image.src;
    must(url && new URL(url, location.href).pathname === new URL(expected.png, location.href).pathname,
      'atlas texture is from another hero');
    textures.push({ role, page: page.name, width, height, uploaded: true, source: url });
   }
  }

  const attack = h.atkAnim, e = h.skills[1].animation || h.skills[1].anim;
  const walk = options.expectedWalkAnimation || 'Move';
  const walkExists = !!w.data.findAnimation(walk);
  // Battle lacks Move; only the original build skeleton may provide it.
  if (options.requireWalkCompatibility !== false) must(walkExists,
    'player walk animation absent: ' + h.walkModel + '/' + walk + '; a battle-only asset must not claim Move support');
  must(m.data.findAnimation('Idle') && m.data.findAnimation(attack) && m.data.findAnimation(e), 'Idle/attack/E animation missing');
  must(attack === HERO_UNITS.hu_jian.attack, 'remote/local attack animation mismatch');
  must(e === 'Skill_2' || e === 'Skill_2_B', 'E fell back to a generic attack/idle animation: ' + e);
  must(m.data.bones.length > 0 && m.data.slots.length > 0, 'parsed native skeleton is empty');

  const requests = [{ role: 'idle', model: m, name: 'Idle' },
    { role: 'walk', model: w, name: walkExists ? walk : (HERO_UNITS.hu_jian.move || 'Idle') },
    { role: 'attack', model: m, name: attack }, { role: 'e', model: m, name: e }];
  const samples = [], bodyHeights = { idle: [], walk: [] };
  // Measure the rendered native body independently of calibration metadata.
  // B_ is the battle back-facing rig; F_ is the original build/walking rig.
  function measureBody(skeleton, prefix) {
    let top = -Infinity, feet = Infinity, count = 0, footCount = 0;
    for (const slot of skeleton.slots) {
      const attachment = slot.attachment;
      if (!slot.data.name.startsWith(prefix) || !attachment || typeof attachment.computeWorldVertices !== 'function' ||
        slot.color.a <= .001 || attachment.color?.a <= .001) continue;
      let vertices;
      if (attachment.computeWorldVertices.length >= 6) {
        vertices = new Float32Array(attachment.worldVerticesLength);
        attachment.computeWorldVertices(slot, 0, attachment.worldVerticesLength, vertices, 0, 2);
      } else { vertices = new Float32Array(8); attachment.computeWorldVertices(slot.bone, vertices, 0, 2); }
      must(vertices.length > 0 && vertices.every(Number.isFinite), 'native body attachment is invalid');
      let bottom = Infinity;
      for (let i = 1; i < vertices.length; i += 2) { top = Math.max(top, vertices[i]); bottom = Math.min(bottom, vertices[i]); }
      if (slot.data.name === prefix + 'L_Foot' || slot.data.name === prefix + 'R_Foot') { feet = Math.min(feet, bottom); footCount++; }
      count++;
    }
    must(count >= 20 && footCount === 2 && top > feet, 'body/feet were not measured from the actual native attachments');
    return { top, feet, nativeHeight: top - feet, slots: count, footCount };
  }
  for (const request of requests) {
    const data = request.model.data, animation = data.findAnimation(request.name);
    must(animation && Number.isFinite(animation.duration) && animation.duration > 0,
      request.role + ': no positive-duration native animation: ' + request.name);
    let firstPose = null, maximumBoneDelta = 0;
    const frames = [];
    for (const time of [...new Set([0, Math.min(.2, animation.duration * .25), animation.duration * .55])]) {
      // These are the exact APIs used by loadModel/duoCalibrate149y in runtime-05.
      const skeleton = new spine.Skeleton(data);
      if (request.model.skeleton.skin) skeleton.setSkin(request.model.skeleton.skin);
      skeleton.setToSetupPose();
      const stateData = new spine.AnimationStateData(data), state = new spine.AnimationState(stateData);
      state.setAnimation(0, request.name, false); state.update(time);
      must(state.apply(skeleton), request.role + ': native animation did not apply');
      skeleton.updateWorldTransform();
      const pose = skeleton.bones.flatMap(b => [b.worldX, b.worldY, b.a, b.b, b.c, b.d]);
      must(pose.length > 0 && pose.every(Number.isFinite), request.role + ': non-finite world bone transforms');
      const off = new spine.Vector2(), size = new spine.Vector2();
      skeleton.getBounds(off, size);
      must([off.x, off.y, size.x, size.y].every(Number.isFinite) && size.x > 0 && size.y > 0,
        request.role + ': empty/non-finite rendered attachment bounds');
      if (firstPose) for (let i = 0; i < pose.length; i++) maximumBoneDelta = Math.max(maximumBoneDelta, Math.abs(pose[i] - firstPose[i]));
      else firstPose = pose;
      let body = null;
      if (request.role === 'idle' || request.role === 'walk') {
        const prefix = request.role === 'walk' ? 'F_' : 'B_', q = measureBody(skeleton, prefix);
        const worldHeight = q.nativeHeight * request.model.scale, footOffset = (q.feet - request.model.bottom) * request.model.scale;
        const chest = skeleton.findBone(prefix + 'Chest'), centerOffset = chest ? (chest.worldX - request.model.centerX) * request.model.scale : Infinity;
        must(worldHeight >= TARGET_H * .95 && worldHeight <= TARGET_H * 1.05,
          request.role + ': visible body height differs from TARGET_H (tiny/oversized native model): ' + worldHeight);
        must(Math.abs(footOffset) < .1, request.role + ': actual foot soles do not touch the world anchor: ' + footOffset);
        must(Math.abs(centerOffset) < .15, request.role + ': chest is offset from the actual world anchor: ' + centerOffset);
        const calibration = request.model.jianCalibration186;
        must(calibration?.prefix === prefix && calibration.targetHeight === TARGET_H &&
          calibration.method.includes('two-foot-soles'), request.role + ': dedicated source/body calibration metadata missing');
        bodyHeights[request.role].push(worldHeight);
        body = { ...q, worldHeight, renderedHeightWithCharacterScale: worldHeight * CHAR_SCALE,
          target: TARGET_H, footOffset, centerOffset, prefix };
      }
      frames.push({ time, bounds: { x: off.x, y: off.y, width: size.x, height: size.y }, body,
        worldBounds: { width: size.x * request.model.scale, height: size.y * request.model.scale },
        bones: skeleton.bones.length, finiteTransforms: true });
    }
    if (['walk', 'attack', 'e'].includes(request.role)) must(maximumBoneDelta > 1e-6, request.role + ': native animation is frozen');
    samples.push({ role: request.role, name: request.name, duration: animation.duration, maximumBoneDelta, frames });
  }
  const mean = values => values.reduce((sum, n) => sum + n, 0) / values.length;
  const heightRatio = mean(bodyHeights.idle) / mean(bodyHeights.walk);
  must(heightRatio > .95 && heightRatio < 1.05, 'standing/walking body size changes by more than 5%: ' + heightRatio);

  let player = null;
  if (options.requireActualPlayer !== false) {
    must(hero.key === 'jian' && LAN.active && LAN.me?.hero === 'jian', 'test URL did not deploy jian as the real local player');
    must(battle === m && build === w && battle.skeleton.data === m.data, 'active player combat/walk objects do not use jian native data');
    const visible = node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden';
    must(visible(fxCanvas) && fxCanvas.width > 0 && fxCanvas.height > 0, 'production Spine overlay is not drawable');
    player = { hero: hero.key, id: LAN.id, battleModel: h.battleModel, walkModel: h.walkModel,
      actualNativeSkeleton: true, overlay: { width: fxCanvas.width, height: fxCanvas.height } };
  }
  must(JSON.stringify({ map: MAP, solids: SOLIDS, snapshot: LAN.snapshot }) === before.map, 'probe changed gameplay/map state');
  must(JSON.stringify(Object.entries(HEROES).filter(([key]) => key !== 'jian')) === before.others, 'probe changed another hero');
  must([m, w].every((q, i) => JSON.stringify(q.skeleton.bones.map(b => [b.worldX, b.worldY, b.a, b.b, b.c, b.d])) === before.source[i]),
    'probe posed a live skeleton instead of temporary clones');
  must(Object.keys(models).join('|') === before.modelKeys && models.battle === before.battle && m.state === before.state && m.skeleton === before.skeleton,
    'probe replaced live models/state or introduced a surrogate');
  return { passed: true, mobileMode: mobile, player, source: { battle: options.expectedBattleAssets, walk: options.expectedWalkAssets },
    model: { battleKey: h.battleModel, walkKey: h.walkModel, scale: m.scale, bottom: m.bottom, centerX: m.centerX,
      bones: m.data.bones.length, slots: m.data.slots.length, animations: m.data.animations.map(a => a.name) },
    textures, samples, bodyScale: { targetHeight: TARGET_H, characterScale: CHAR_SCALE, heightRatio, bodyHeights,
      nativeFootAnchorsVerified: true, nativeChestAnchorsVerified: true, maximumAllowedBodyRatio: 1.05 },
    walk: { requestedAnimation: walk, exists: walkExists, compatibilityRequired: options.requireWalkCompatibility !== false },
    isolatedFromOtherHeroes: true, gameplayUnchanged: true, liveSkeletonsUnchanged: true,
    clonesOnly: true, visualApprovalGranted: false, hardwareFPSBenchmark: false };
}

module.exports = {
  expression(options = {}) {
    const root = path.resolve(__dirname, '../..'), meta = JSON.parse(fs.readFileSync(path.join(root, 'heroes', 'jian186-assets.json'), 'utf8'));
    const expectedBattleAssets = Object.fromEntries(['atlas', 'skel', 'png'].map(key => [key, 'assets/' + meta[key].file]));
    if (!meta.walk) throw Error('Run tools/add-jian186-walk.cjs before native walk probe');
    const expectedWalkAssets = Object.fromEntries(['atlas', 'skel', 'png'].map(key => [key, 'assets/' + meta.walk[key].file]));
    return '(' + probeJian186.toString() + ')(' + JSON.stringify({ ...options, expectedBattleAssets, expectedWalkAssets }) + ')';
  }
};
