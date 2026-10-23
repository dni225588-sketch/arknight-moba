'use strict';
// Read-only scene QA, apart from temporary visual poses/instances restored in
// finally. Invoke inside the existing production eval hook; no browser starts.
//
// const towerProbe = require('./probe-sentinel-tower183.cjs');
// report.sentinel183 = await run(towerProbe.expression({ expectedMobile: mobile }));
// assert(report.sentinel183.passed);
//
// Run once on the existing desktop page and once on its real --mobile bootstrap.
// A desktop result deliberately does not claim that the mobile branch ran.
function probeSentinelTower183(options) {
  const must = (ok, message) => { if (!ok) throw Error('Sentinel tower183: ' + message); };
  const near = (a, b, epsilon = 1e-6) => Math.abs(a - b) <= epsilon;
  const arrayNear = (a, b, epsilon = 1e-6) =>
    a.length === b.length && a.every((value, i) => near(value, b[i], epsilon));
  const matrix = node => node.matrixWorld.elements.slice();
  const transforms = root => {
    const out = new Map();
    root.traverse(node => out.set(node, {
      position: node.position.toArray(), quaternion: node.quaternion.toArray(),
      scale: node.scale.toArray(), visible: node.visible, onBeforeRender: node.onBeforeRender
    }));
    return out;
  };
  const restoreTransforms = saved => {
    for (const [node, pose] of saved) {
      node.position.fromArray(pose.position); node.quaternion.fromArray(pose.quaternion);
      node.scale.fromArray(pose.scale); node.visible = pose.visible; node.onBeforeRender = pose.onBeforeRender;
    }
  };
  const sameTransforms = saved => [...saved].every(([node, pose]) =>
    arrayNear(node.position.toArray(), pose.position) &&
    arrayNear(node.quaternion.toArray(), pose.quaternion) &&
    arrayNear(node.scale.toArray(), pose.scale) && node.visible === pose.visible);
  const resources = cache => [...cache.geometries.values(), ...cache.materials.values(), ...cache.textures.values()];
  must(typeof SENTINEL_TOWER183 !== 'undefined' && SENTINEL_TOWER183.ready, 'new assets are not loaded');
  must(MAP.arena160 && LAN.active && LAN.snapshot?.units && LAN.views, 'actual match/view registry is required');
  must(typeof sentinelPose183 === 'function', 'precise Attack pose API is missing');
  const cache = SENTINEL_TOWER183, model = cache.model;
  const mobile = typeof MOBILE_BOOT177 !== 'undefined' ? !!MOBILE_BOOT177 : matchMedia('(pointer: coarse)').matches;
  if ('expectedMobile' in options) must(mobile === options.expectedMobile, 'bootstrap mobile mode differs from requested test');
  const sceneRoots = [];
  scene.traverse(node => { if (node.userData?.sentinelTower183) sceneRoots.push(node); });
  const units = LAN.snapshot.units.filter(unit => unit.kind === 'tower');
  const authored = [...MAP.towersA, ...MAP.towersE];
  must(authored.length === 22 && units.length === 22, 'expected 22 authored and actual match towers');
  must(sceneRoots.length === 22 && new Set(sceneRoots).size === 22, 'scene does not contain exactly 22 new tower roots');
  const views = units.map(unit => ({ unit, view: LAN.views.get(unit.id) }));
  must(views.every(({ view }) => view?.mesh?.userData?.sentinelTower183), 'an actual LAN tower view has no new tower mesh');
  must(new Set(views.map(({ view }) => view.mesh)).size === 22, 'tower views reuse another tower instance');
  must(views.every(({ view }) => sceneRoots.includes(view.mesh)), 'a match tower view points to an unattached model');
  const teamCounts = { A: 0, E: 0 };
  const towerMapping = [];
  for (const { unit, view } of views) {
    // Match constructor (lan-core.cjs) assigns "tower" + team + array index;
    // the authored editor id is deliberately not the network entity id.
    const indexed = /^tower([AE])(\d+)$/.exec(unit.id);
    must(indexed && indexed[1] === unit.team, 'unexpected actual tower id/team: ' + unit.id);
    const index = Number(indexed[2]), layout = unit.team === 'A' ? MAP.towersA : MAP.towersE;
    const source = layout[index];
    must(source && unit.id === 'tower' + unit.team + index &&
      near(unit.x, source.x) && near(unit.z, source.z), 'network tower does not match authored team/index position: ' + unit.id);
    must(near(view.x, source.x) && near(view.z, source.z) &&
      near(view.mesh.position.x, source.x) && near(view.mesh.position.z, source.z),
      'tower view/model moved away from its authoritative footprint: ' + unit.id);
    towerMapping.push({ networkId: unit.id, authoredId: source.id, team: unit.team, index, x: source.x, z: source.z });
    must(ARENA_HERO179.instances.has(view.mesh), 'tower is absent from existing LOD/lifecycle registry');
    must(view.mesh.userData.heroFacility179 === 'tower', 'existing facility identity was not preserved');
    must(view.turret === view.mesh.userData.heroNodes179.turret, 'live view does not own its aiming pivot');
    must(view.crys === view.mesh.userData.heroNodes179.crys, 'legacy crystal proxy is missing from live view');
    must(['A', 'E'].includes(unit.team), 'unexpected tower team');
    teamCounts[unit.team]++;
  }
  must(teamCounts.A === 11 && teamCounts.E === 11, 'expected 11 towers per faction');

  const textureReport = [];
  must(cache.textures.size === 3, 'expected exactly three shared atlas textures');
  for (const key of ['baseColor', 'normal', 'orm']) {
    const texture = cache.textures.get(key), image = texture?.image;
    const width = image?.naturalWidth || image?.width, height = image?.naturalHeight || image?.height;
    must(texture?.isTexture && width > 0 && height > 0, 'missing or undecoded texture: ' + key);
    must(width === 1024 && height === 1024, 'unexpected mobile atlas dimensions: ' + key);
    must(texture.flipY === false && texture.repeat.x === 1 && texture.repeat.y === 1 &&
      texture.offset.x === 0 && texture.offset.y === 0, 'glTF atlas orientation/scale changed: ' + key);
    must(texture.encoding === (key === 'baseColor' ? THREE.sRGBEncoding : THREE.LinearEncoding), 'incorrect PBR colour encoding: ' + key);
    must(texture.userData.heroShared179 && texture.userData.sentinelShared183, 'texture is not protected from instance disposal');
    textureReport.push({ key, width, height, uuid: texture.uuid, flipY: texture.flipY, encoding: texture.encoding });
  }
  const atlases = { A: cache.materials.get('atlas:A'), E: cache.materials.get('atlas:E') }, maskReport = [];
  must(cache.materials.size === 4 && atlases.A && atlases.E && atlases.A !== atlases.E,
    'expected one independent shared atlas and energy material per faction');
  for (const team of ['A', 'E']) {
    const atlas = atlases[team], mask = atlas.userData.sentinelTeamMask183;
    must(atlas.isMeshStandardMaterial && atlas.map === cache.textures.get('baseColor') &&
      atlas.normalMap === cache.textures.get('normal') &&
      ['aoMap', 'roughnessMap', 'metalnessMap'].every(key => atlas[key] === cache.textures.get('orm')),
      'rendered faction material lost/shared a wrong PBR map: ' + team);
    must(atlas.userData.heroShared179 && atlas.userData.sentinelShared183,
      'faction atlas material is not protected during disposal: ' + team);
    must(mask?.team === team && mask.enabled === (team === 'A') &&
      mask.mask === 'saturated-crimson' && mask.preservesLinearLuminance === true,
      'faction recolour metadata is missing or inconsistent: ' + team);
    // Run the real material compiler hook against its actual THREE shader chunk
    // slots. This checks wiring and cache separation, not a fake recolour clone.
    // The parent verifier still checks real WebGL compile errors and screenshots.
    const shader = { uniforms: {}, vertexShader: '#include <common>',
      fragmentShader: '#include <common>\nvoid main(){\nvec4 diffuseColor=vec4(1.0);\n#include <map_fragment>\nvec3 outgoingLight=diffuseColor.rgb;\n#include <output_fragment>\n}' };
    atlas.onBeforeCompile(shader, renderer);
    const definition = 'vec3 sentinelTeamCloth183(vec3 source183)';
    const call = 'diffuseColor.rgb=sentinelTeamCloth183(diffuseColor.rgb);';
    if (team === 'A') {
      must(shader.fragmentShader.includes(definition) && shader.fragmentShader.split(call).length === 2,
        'blue faction shader hook did not inject the cloth mask once');
      must(shader.fragmentShader.indexOf(definition) < shader.fragmentShader.indexOf('void main') &&
        shader.fragmentShader.indexOf(call) > shader.fragmentShader.indexOf('#include <map_fragment>') &&
        shader.fragmentShader.indexOf(call) < shader.fragmentShader.indexOf('#include <output_fragment>'),
        'cloth mask was injected outside decoded albedo / before-lighting stage');
      must(shader.fragmentShader.includes('sentinelClothLuma183') &&
        shader.fragmentShader.includes('sentinelClothMask183') &&
        shader.fragmentShader.includes('return mix(source183,sentinelRoyalBlue183,sentinelClothMask183);'),
        'blue recolour does not retain the masked source/luminance path');
    } else must(!shader.fragmentShader.includes('sentinelTeamCloth183'),
      'red faction shader unexpectedly recolours original red cloth');
    must(shader.fragmentShader.includes('outgoingLight=outgoingLight/'),
      'faction recolour discarded the white-armour highlight treatment');
    maskReport.push({ team, enabled: mask.enabled, sharedMaterialUUID: atlas.uuid,
      programCacheKey: atlas.customProgramCacheKey(), compilerHookVerified: true, sharedTextureUUIDs: textureReport.map(t => t.uuid) });
  }
  must(atlases.A.customProgramCacheKey() !== atlases.E.customProgramCacheKey(),
    'blue and red faction materials can alias the same shader program');
  must(arrayNear(atlases.A.color.toArray(), atlases.E.color.toArray()),
    'whole-atlas faction tint would recolour white armour/gold');
  const energyA = cache.materials.get('energy:A'), energyE = cache.materials.get('energy:E');
  must(energyA && energyE && energyA !== energyE, 'faction energy materials must be independent');
  must(!arrayNear(energyA.color.toArray(), energyE.color.toArray(), .02), 'blue/red energy colours are indistinguishable');

  const geometryReport = [];
  for (const [key, geometry] of cache.geometries) {
    const [lod, index] = key.split(':'), source = model.lods?.[lod]?.geometries?.[Number(index)];
    must(source && geometry.isBufferGeometry && geometry.userData.heroShared179, 'invalid shared indexed geometry: ' + key);
    const uv = geometry.attributes.uv?.array, uv2 = geometry.attributes.uv2?.array;
    must(uv && uv2 && uv.length === source.uvs.length && uv2.length === uv.length, 'missing UV/UV2: ' + key);
    let maximumUVError = 0;
    for (let i = 0; i < uv.length; i++) {
      const expected = Math.fround(source.uvs[i]);
      maximumUVError = Math.max(maximumUVError, Math.abs(uv[i] - expected), Math.abs(uv2[i] - expected));
    }
    must(maximumUVError < 1e-7, 'source UVs were rescaled/flipped: ' + key);
    must(geometry.attributes.position.count * 3 === source.positions.length &&
      geometry.attributes.normal.count === geometry.attributes.position.count &&
      geometry.index?.count === source.indices.length, 'geometry topology/normal count mismatch: ' + key);
    for (const name of ['position', 'normal', 'uv', 'uv2']) {
      must(geometry.attributes[name].array.every(Number.isFinite), 'non-finite vertex attribute: ' + key + '/' + name);
    }
    must(geometry.index.array.every((value, i) => value === source.indices[i]), 'indices differ from converted source: ' + key);
    if (source.tangents) must(geometry.attributes.tangent?.count === geometry.attributes.position.count, 'source tangent basis was discarded: ' + key);
    geometryReport.push({ key, triangles: geometry.index.count / 3, vertices: geometry.attributes.position.count, maximumUVError });
  }
  const savedVisibility = new Map();
  for (const root of ARENA_HERO179.instances) for (const mesh of root.userData.heroParts179 || []) savedVisibility.set(mesh, mesh.visible);
  const before = {
    zoom: camZoom, near: camera.near, far: camera.far,
    projection: camera.projectionMatrix.clone(), inverse: camera.projectionMatrixInverse.clone(),
    shadowNeedsUpdate: renderer.shadowMap.needsUpdate,
    registry: new Set(ARENA_HERO179.instances), resources: resources(cache),
    attacks: cache.attacks, animatedFrames: cache.animatedFrames,
    gameplay: JSON.stringify({ map: MAP, solids: SOLIDS, snapshot: LAN.snapshot })
  };
  const temporary = [], listeners = [], disposedShared = [], lodReport = [], launchReport = [];
  let animationReport = null, rebuildReport = null;
  const disposeTemporary = root => { root.removeFromParent(); disposeObj(root); };
  const watchResources = () => {
    for (const resource of resources(cache)) {
      if (listeners.some(entry => entry.resource === resource)) continue;
      const listener = () => disposedShared.push(resource.name || resource.uuid);
      resource.addEventListener('dispose', listener); listeners.push({ resource, listener });
    }
  };
  const verifyParts = (root, label) => {
    const parts = root.userData.heroParts179, state = root.userData.sentinelState183;
    must(state && parts?.length && state.parts === parts, label + ': state/parts contract missing');
    must(state.nodes.Sanctum_Pedestal && state.nodes.Sanctum_Knight && state.nodes.Weapon_Pivot && state.nodes.SOCKET_MUZZLE,
      label + ': required rigid nodes missing');
    must(state.turret !== root && state.nodes.Sanctum_Pedestal.parent !== state.turret &&
      state.nodes.Sanctum_Knight.parent === state.turret, label + ': base and aiming upper body were not separated');
    must(root.userData.heroNodes179.crys !== state.turret && root.userData.heroNodes179.crys.children.length === 0,
      label + ': legacy idle rotation will spin the statue');
    for (const flag of [false, true]) {
      const expectedLOD = mobile || flag ? 'low' : 'high';
      const selected = parts.filter(mesh => mesh.userData.heroLOD179 === flag);
      const sources = model.lods[expectedLOD].geometries;
      must(selected.length === sources.length, label + ': missing LOD draw parts');
      for (let i = 0; i < selected.length; i++) {
        const mesh = selected[i], source = sources[i];
        must(mesh.geometry === cache.geometries.get(expectedLOD + ':' + i) &&
          mesh.userData.sentinelLOD183 === expectedLOD, label + ': does not share expected LOD geometry');
        const energy = ['MAT_TeamEnergy', 'energy', 1].includes(source.material);
        must(mesh.material === (energy ? cache.materials.get('energy:' + root.userData.heroTeam179) : atlases[root.userData.heroTeam179]),
          label + ': missing/shared material mismatch');
        must(mesh.parent === state.nodes[source.node], label + ': geometry bound to the wrong rigid node');
      }
    }
  };
  watchResources();
  try {
    for (const root of sceneRoots) verifyParts(root, root.name);
    for (const zoom of [2.2, .4]) {
      camZoom = zoom; heroLOD179();
      for (const root of sceneRoots) {
        const parts = root.userData.heroParts179;
        must(parts.every(mesh => mesh.visible === (mesh.userData.heroLOD179 === (zoom < .8))), 'existing LOD visibility contract broken');
        const visible = parts.filter(mesh => mesh.visible);
        must(visible.every(mesh => mesh.userData.sentinelLOD183 === (mobile || zoom < .8 ? 'low' : 'high')), 'visible geometry has wrong detail level');
      }
      const visible = sceneRoots[0].userData.heroParts179.filter(mesh => mesh.visible);
      lodReport.push({ zoom, actualLOD: visible[0].userData.sentinelLOD183, drawsPerTower: visible.length,
        trianglesPerTower: visible.reduce((sum, mesh) => sum + mesh.geometry.index.count / 3, 0), checkedTowers: sceneRoots.length });
    }
    if (mobile) must([...cache.geometries.keys()].every(key => key.startsWith('low:')), 'mobile bootstrap allocated hidden high-poly geometry');

    // Two independently created real instances test transform isolation and the
    // same factory/disposal path used when map views are rebuilt.
    const a = makeArkTower('A', false), b = makeArkTower('E', false);
    temporary.push(a.g, b.g); a.g.visible = b.g.visible = false;
    verifyParts(a.g, 'temporary A'); verifyParts(b.g, 'temporary E'); watchResources();
    a.g.updateMatrixWorld(true); b.g.updateMatrixWorld(true);
    const state = a.g.userData.sentinelState183, otherBefore = transforms(b.g);
    const pedestalBefore = matrix(state.nodes.Sanctum_Pedestal), knightBefore = matrix(state.nodes.Sanctum_Knight);
    sentinelFire183({ mesh: a.g, x: 0, z: 0 }, { x: 13, z: 7 });
    a.g.updateMatrixWorld(true);
    must(arrayNear(matrix(state.nodes.Sanctum_Pedestal), pedestalBefore), 'aim rotates the fixed pedestal');
    must(!arrayNear(matrix(state.nodes.Sanctum_Knight), knightBefore), 'aim does not rotate the upper knight');
    const recoil = state.clip?.tracks.find(track => track.node === 'Weapon_Pivot' && track.path === 'translation');
    must(recoil?.times.length > 1, 'authored Attack recoil track missing');
    const rest = state.rest.get('Weapon_Pivot').position;
    let peakIndex = 0, peakDistance = 0;
    for (let i = 0; i < recoil.times.length; i++) {
      const distance = Math.hypot(...rest.map((value, j) => recoil.values[i * 3 + j] - value));
      if (recoil.times[i] < state.clip.duration && distance > peakDistance) { peakIndex = i; peakDistance = distance; }
    }
    must(peakDistance > .01, 'Attack recoil is imperceptibly small or absent');
    const aimedYaw = state.turret.quaternion.toArray();
    sentinelPose183(state, recoil.times[peakIndex]);
    must(arrayNear(state.nodes.Weapon_Pivot.position.toArray(), recoil.values.slice(peakIndex * 3, peakIndex * 3 + 3)), 'Attack sample does not reproduce authored recoil');
    must(arrayNear(matrix(state.nodes.Sanctum_Pedestal), pedestalBefore), 'Attack moves the pedestal');
    must(arrayNear(state.turret.quaternion.toArray(), aimedYaw), 'recoil overwrites target aiming');
    must(sameTransforms(otherBefore), 'one tower Attack changes another tower');
    sentinelPose183(state, -1);
    must(arrayNear(state.nodes.Weapon_Pivot.position.toArray(), rest), 'Attack does not restore rest pose');
    animationReport = { fixedPedestal: true, upperBodyAims: true, recoilSeconds: recoil.times[peakIndex],
      recoilDistance: peakDistance, isolatedFromOtherTower: true, restPoseRestored: true };

    // Exercise the actual live tower view through the production visual launch
    // wrapper, not sentinelFire183(mock). Its cosmetic arrays and poses are
    // restored; no Match.attack / damage / timers are advanced.
    for (const team of ['A', 'E']) {
      const entry = views.find(({ unit }) => unit.team === team && unit.alive);
      must(entry, 'no living actual tower for launch integration test');
      const { unit, view } = entry, current = view.mesh.userData.sentinelState183;
      // The initial fog snapshot may legitimately contain no enemy hero.
      // Use a real authoritative local Match player as the fallback target;
      // this calls only the cosmetic launch path and never reveals/spawns a unit.
      const target = LAN.snapshot.units.find(candidate => candidate.alive && candidate.team !== team && candidate.kind === 'hero') ||
        (typeof local23 !== 'undefined' ? local23?.players?.find(candidate => candidate.alive && candidate.team !== team) : null);
      must(target, 'no actual opposing hero for cosmetic launch test');
      const livePose = transforms(view.mesh);
      const stateBefore = { started: current.started, lastFrame: current.lastFrame };
      const fxBefore = { shots: TOWER_FX149N.shots.slice(), flashes: TOWER_FX149N.flashes.slice(),
        launched: TOWER_FX149N.launched, structureLaunched: typeof structures154 !== 'undefined' ? structures154.launched : null };
      const attacksBefore = cache.attacks;
      try {
        current.started = -Infinity;
        const shot = towerLaunch149n(view, { type: 'attack', from: unit.id, to: target.id,
          x: target.x, z: target.z, structure154: true, flight40: .3 });
        must(shot && TOWER_FX149N.shots.includes(shot), 'real towerLaunch149n produced no visual shot');
        must(cache.attacks === attacksBefore + 1, 'live tower launch did not trigger exactly one new-model Attack');
        view.mesh.updateWorldMatrix(true, true);
        const muzzle = current.nodes.SOCKET_MUZZLE.getWorldPosition(new THREE.Vector3());
        must(arrayNear([shot.from.x, shot.from.y, shot.from.z], muzzle.toArray()), 'live projectile did not start at weapon muzzle');
        const flash = TOWER_FX149N.flashes[TOWER_FX149N.flashes.length - 1];
        must(flash?.kind === 'muzzle' && arrayNear([flash.p.x, flash.p.y, flash.p.z], muzzle.toArray()), 'live muzzle flash starts elsewhere');
        must(current.parts.every(mesh => mesh.onBeforeRender === current.renderAttack), 'live Attack render callbacks were not armed');
        launchReport.push({ team, towerId: unit.id, actualViewMesh: true, attacksAdded: cache.attacks - attacksBefore,
          muzzle: muzzle.toArray(), projectileOrigin: [shot.from.x, shot.from.y, shot.from.z], originalVisualFlightPreserved: near(shot.life, .3) });
        must(near(shot.life, .3), 'launch wrapper overwrote authoritative projectile flight');
      } finally {
        TOWER_FX149N.shots.splice(0, TOWER_FX149N.shots.length, ...fxBefore.shots);
        TOWER_FX149N.flashes.splice(0, TOWER_FX149N.flashes.length, ...fxBefore.flashes);
        TOWER_FX149N.launched = fxBefore.launched;
        if (fxBefore.structureLaunched !== null) structures154.launched = fxBefore.structureLaunched;
        restoreTransforms(livePose); Object.assign(current, stateBefore);
        view.mesh.updateMatrixWorld(true);
      }
    }

    const sharedBeforeRebuild = resources(cache).slice(), registryWithTemps = ARENA_HERO179.instances.size;
    disposeTemporary(a.g); disposeTemporary(b.g);
    must(ARENA_HERO179.instances.size === registryWithTemps - 2, 'disposing tower roots leaks instance registry entries');
    must(disposedShared.length === 0, 'disposing instances destroyed shared GPU resources');
    const rebuilt = makeArkTower('A', false); temporary.push(rebuilt.g); rebuilt.g.visible = false;
    verifyParts(rebuilt.g, 'rebuilt A'); watchResources();
    must(resources(cache).length === sharedBeforeRebuild.length &&
      resources(cache).every((resource, i) => resource === sharedBeforeRebuild[i]), 'rebuild allocates duplicate atlas/geometry resources');
    disposeTemporary(rebuilt.g);
    must(disposedShared.length === 0, 'rebuild/dispose destroyed shared resources');
    rebuildReport = { retiredInstances: 3, sharedResourceCount: sharedBeforeRebuild.length,
      disposedShared: disposedShared.slice(), allSharedIdentitiesReused: true };
  } finally {
    for (const root of temporary) if (root.parent || ARENA_HERO179.instances.has(root)) disposeTemporary(root);
    for (const { resource, listener } of listeners) resource.removeEventListener('dispose', listener);
    camZoom = before.zoom; camera.near = before.near; camera.far = before.far;
    camera.projectionMatrix.copy(before.projection); camera.projectionMatrixInverse.copy(before.inverse);
    for (const [mesh, visible] of savedVisibility) mesh.visible = visible;
    renderer.shadowMap.needsUpdate = before.shadowNeedsUpdate;
    cache.attacks = before.attacks; cache.animatedFrames = before.animatedFrames;
  }
  must(disposedShared.length === 0, 'temporary cleanup destroyed shared resources');
  must(ARENA_HERO179.instances.size === before.registry.size &&
    [...before.registry].every(root => ARENA_HERO179.instances.has(root)), 'scene registry did not return to original state');
  must(JSON.stringify({ map: MAP, solids: SOLIDS, snapshot: LAN.snapshot }) === before.gameplay, 'test altered map or battle data');
  return { passed: true, mobileMode: mobile, mobileBranchVerified: mobile,
    actualTowers: sceneRoots.length, teamCounts, towerMapping, textureReport, maskReport, geometryReport, lodReport,
    animationReport, launchReport, rebuildReport, sourceUVPreserved: true,
    sharedDisposalPreserved: true, gameplayUnchanged: true, visualApprovalGranted: false, hardwareFPSBenchmark: false };
}

module.exports = {
  expression(options = {}) { return '(' + probeSentinelTower183.toString() + ')(' + JSON.stringify(options) + ')'; }
};
