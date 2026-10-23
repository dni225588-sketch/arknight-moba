'use strict';
// Use inside the existing real-match eval hook. No browser is started here.
// Only temporary visual instances/poses are exercised; all shared time uniforms,
// view poses, cosmetic shot arrays and LOD/camera state are restored afterwards.
function probeSanctumCore183(options) {
  const must = (ok, message) => { if (!ok) throw Error('Sanctum core183: ' + message); };
  const near = (a, b, epsilon = 1e-6) => Math.abs(a - b) <= epsilon;
  const arrayNear = (a, b, epsilon = 1e-6) =>
    a.length === b.length && a.every((value, i) => near(value, b[i], epsilon));
  const transforms = root => {
    const out = new Map();
    root.traverse(node => out.set(node, {
      position: node.position.toArray(), quaternion: node.quaternion.toArray(),
      scale: node.scale.toArray(), visible: node.visible
    }));
    return out;
  };
  const restoreTransforms = saved => {
    for (const [node, pose] of saved) {
      node.position.fromArray(pose.position); node.quaternion.fromArray(pose.quaternion);
      node.scale.fromArray(pose.scale); node.visible = pose.visible;
    }
  };
  const sameTransforms = saved => [...saved].every(([node, pose]) =>
    arrayNear(node.position.toArray(), pose.position) &&
    arrayNear(node.quaternion.toArray(), pose.quaternion) &&
    arrayNear(node.scale.toArray(), pose.scale) && node.visible === pose.visible);
  const ancestor = (node, parent) => { for (let p = node; p; p = p.parent) if (p === parent) return true; return false; };
  const effectiveVisible = node => { for (let p = node; p; p = p.parent) if (!p.visible) return false; return true; };
  const edgeDistance = (p, points) => {
    let minimum = Infinity;
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length], dx = b.x - a.x, dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      minimum = Math.min(minimum, Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t));
    }
    return minimum;
  };
  const resources = cache => [...new Set([...cache.geometries.values(), ...cache.materials.values(), ...cache.textures.values()])];
  must(typeof SANCTUM_CORE183 !== 'undefined' && SANCTUM_CORE183.ready, 'new model is not ready');
  must(MAP.arena160 && LAN.active && LAN.snapshot?.units && LAN.views, 'real match is required');
  must(typeof sanctumPose183 === 'function', 'isolated crystal pose API is missing');
  const cache = SANCTUM_CORE183, model = cache.model;
  const mobile = typeof MOBILE_BOOT177 !== 'undefined' ? !!MOBILE_BOOT177 : matchMedia('(pointer: coarse)').matches;
  if ('expectedMobile' in options) must(mobile === options.expectedMobile, 'actual mobile bootstrap differs');
  const roots = [];
  scene.traverse(node => { if (node.userData?.sanctumCore183) roots.push(node); });
  const units = LAN.snapshot.units.filter(unit => unit.kind === 'base');
  must(units.length === 2 && roots.length === 2 && new Set(roots).size === 2, 'expected exactly two actual cores');
  const views = units.map(unit => ({ unit, view: LAN.views.get(unit.id) }));
  const mapping = [], geometryReport = [], footprintReport = [], lodReport = [], launchReport = [];
  for (const { unit, view } of views) {
    const team = unit.team, source = team === 'A' ? MAP.allyBase : MAP.enemyBase;
    // Match (lan-core.cjs) creates "base"+team, distinct from the editor nexus id.
    must(['A', 'E'].includes(team) && unit.id === 'base' + team, 'network core identity is incorrect');
    must(view?.isBase && view.mesh?.userData?.sanctumCore183 && roots.includes(view.mesh), 'actual core view is not the new model');
    must(near(unit.x, source.x) && near(unit.z, source.z) && near(view.x, source.x) && near(view.z, source.z) &&
      near(view.mesh.position.x, source.x) && near(view.mesh.position.z, source.z), 'view moved away from authoritative core location');
    must(view.mesh.userData.heroFacility179 === 'core' && view.mesh.userData.structure18 === 'core' &&
      ARENA_HERO179.instances.has(view.mesh), 'existing structure/LOD identity is broken');
    must(view.crys === view.mesh.userData.heroNodes179.crys && ancestor(view.crys, view.mesh), 'actual projectile crystal is detached');
    must(view.hp === unit.hp && view.type.hp === unit.maxHp && view.alive === unit.alive &&
      view.mesh.visible === unit.alive, 'live health/alive visibility differs from server snapshot');
    must(view.barY === 14 && view.type.barY === 14, 'existing health-bar anchor was changed');
    mapping.push({ networkId: unit.id, authoredId: source.id, team, x: source.x, z: source.z,
      hp: unit.hp, maxHp: unit.maxHp, barY: view.barY, barWorldY: view.barY * CHAR_SCALE });
  }
  must(new Set(views.map(({ view }) => view.mesh)).size === 2, 'teams share an instance instead of resources');
  must(cache.textures.size === 4, 'expected three borrowed PBR maps and one borrowed stone map');
  for (const key of ['baseColor', 'normal', 'orm']) {
    must(cache.textures.get(key) === SENTINEL_TOWER183.textures.get(key), 'core duplicated the Sentinel texture: ' + key);
  }
  must(cache.textures.get('stone') === SANCTUARY183.slab, 'core duplicated the sanctuary stone texture');
  must(resources(cache).every(resource => resource.userData.heroShared179), 'an instance disposal can destroy a shared resource');
  const energyA = cache.materials.get('energy:A'), energyE = cache.materials.get('energy:E');
  const crystalA = cache.materials.get('crystal:A'), crystalE = cache.materials.get('crystal:E');
  must(energyA && energyE && crystalA && crystalE && energyA !== energyE && crystalA !== crystalE, 'faction energy materials are not isolated');
  must(!arrayNear(energyA.color.toArray(), energyE.color.toArray(), .03) &&
    !arrayNear(crystalA.color.toArray(), crystalE.color.toArray(), .03), 'blue/red crystals are not distinct');
  for (const [key, geometry] of cache.geometries) {
    const [lod, index] = key.split(':'), source = model.lods?.[lod]?.geometries?.[Number(index)];
    must(source && geometry.isBufferGeometry && geometry.userData.heroShared179, 'invalid geometry cache entry: ' + key);
    const position = geometry.attributes.position, normal = geometry.attributes.normal, uv = geometry.attributes.uv;
    must(position?.count > 0 && normal?.count === position.count && uv?.count === position.count &&
      geometry.index?.count === source.indices.length, 'geometry lost positions/normals/UV/index data: ' + key);
    for (const attribute of Object.values(geometry.attributes)) must(attribute.array.every(Number.isFinite), 'non-finite GPU vertex data: ' + key);
    must(geometry.index.array.every(i => i >= 0 && i < position.count), 'out-of-range triangle index: ' + key);
    geometryReport.push({ key, node: source.node, material: source.material,
      vertices: position.count, triangles: geometry.index.count / 3 });
  }
  const verifyParts = (root, label) => {
    const state = root.userData.sanctumState183, parts = root.userData.heroParts179;
    must(state?.root === root && state.parts === parts && state.crys === root.userData.heroNodes179.crys, label + ': state identity mismatch');
    must(state.nodes.static && state.nodes.crys && state.nodes.static !== state.crys &&
      !ancestor(state.nodes.static, state.crys), label + ': armor sits inside spinning crystal node');
    must(parts?.length && parts.every(part => ancestor(part, root)), label + ': render part escaped core root');
    for (const flag of [false, true]) {
      const lod = mobile || flag ? 'low' : 'high', source = model.lods[lod].geometries;
      const selected = parts.filter(mesh => mesh.userData.heroLOD179 === flag);
      must(selected.length === source.length, label + ': missing LOD groups');
      source.forEach((part, index) => {
        const mesh = selected[index], energy = part.material === 'energy' || part.material === 'crystal';
        const materialKey = part.material + (energy ? ':' + root.userData.heroTeam179 : '');
        must(mesh.geometry === cache.geometries.get(lod + ':' + index) && mesh.userData.sanctumLOD183 === lod,
          label + ': wrong shared LOD geometry');
        must(mesh.material === cache.materials.get(materialKey) && mesh.parent === state.nodes[part.node],
          label + ': wrong shared material/node binding');
        if (part.material === 'crystal') must(ancestor(mesh, state.crys), label + ': crystal not in projectile bounds');
        if (['whiteArmor', 'ivoryStone', 'graphite', 'gold'].includes(part.material))
          must(!ancestor(mesh, state.crys), label + ': static architecture would spin or move the projectile origin');
      });
    }
  };
  for (const root of roots) verifyParts(root, root.name);
  const savedVisibility = new Map();
  for (const root of ARENA_HERO179.instances) for (const mesh of root.userData.heroParts179 || []) savedVisibility.set(mesh, mesh.visible);
  const before = {
    zoom: camZoom, near: camera.near, far: camera.far,
    projection: camera.projectionMatrix.clone(), inverse: camera.projectionMatrixInverse.clone(),
    shadowNeedsUpdate: renderer.shadowMap.needsUpdate,
    registry: new Set(ARENA_HERO179.instances), animatedFrames: cache.animatedFrames,
    uniforms: new Map([...cache.materials.values()].filter(m => m.userData.sanctumTime183).map(m => [m, m.userData.sanctumTime183.value])),
    gameplay: JSON.stringify({ map: MAP, solids: SOLIDS, snapshot: LAN.snapshot })
  };
  const temporary = [], listeners = [], disposedShared = [];
  const watchResources = () => {
    for (const resource of resources(cache)) {
      if (listeners.some(entry => entry.resource === resource)) continue;
      const listener = () => disposedShared.push(resource.name || resource.uuid);
      resource.addEventListener('dispose', listener); listeners.push({ resource, listener });
    }
  };
  const disposeTemporary = root => { root.removeFromParent(); disposeObj(root); };
  let animationReport, hideReport, rebuildReport;
  watchResources();
  try {
    for (const zoom of [2.2, .4]) {
      camZoom = zoom; heroLOD179();
      for (const root of roots) {
        const parts = root.userData.heroParts179;
        must(parts.every(mesh => mesh.visible === (mesh.userData.heroLOD179 === (zoom < .8))), 'global LOD visibility contract broken');
        const visible = parts.filter(mesh => mesh.visible);
        must(visible.every(mesh => mesh.userData.sanctumLOD183 === (mobile || zoom < .8 ? 'low' : 'high')), 'wrong visible LOD');
      }
      const visible = roots[0].userData.heroParts179.filter(mesh => mesh.visible);
      lodReport.push({ zoom, lod: visible[0].userData.sanctumLOD183, drawsPerCore: visible.length,
        trianglesPerCore: visible.reduce((n, mesh) => n + mesh.geometry.index.count / 3, 0) });
    }
    if (mobile) must([...cache.geometries.keys()].every(key => key.startsWith('low:')), 'mobile allocated hidden high-detail buffers');
    for (const { unit, view } of views) {
      const state = view.mesh.userData.sanctumState183;
      const wall = MAP.walls23.find(w => w.collision !== false && Arena160.inside({ x: unit.x, z: unit.z }, w.points));
      must(wall, 'original core collision polygon is missing');
      const saved = transforms(view.mesh), pose = { frame: state.frame, poseTime: state.poseTime, poseY: state.poseY, poseYaw: state.poseYaw };
      const point = new THREE.Vector3();
      let maximumHeight = -Infinity, minimumMargin = Infinity, checkedVertices = 0;
      try {
        for (const time of [0, 7, 16, 31]) {
          sanctumPose183(state, time); view.mesh.updateWorldMatrix(true, true);
          for (const mesh of state.parts) {
            const position = mesh.geometry.attributes.position;
            for (let i = 0; i < position.count; i++) {
              point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
              const p = { x: point.x, z: point.z }, margin = edgeDistance(p, wall.points);
              must(Arena160.inside(p, wall.points) || margin < 1e-5, 'core extends outside real collision footprint: ' + unit.id);
              minimumMargin = Math.min(minimumMargin, margin);
              maximumHeight = Math.max(maximumHeight, point.y); checkedVertices++;
            }
          }
        }
        must(maximumHeight + .3 < view.barY * CHAR_SCALE, 'core overlaps the existing world health-bar anchor');
        footprintReport.push({ team: unit.team, wallId: wall.id, checkedVertices, minimumMargin, maximumHeight,
          healthAnchor: view.barY * CHAR_SCALE, collisionPreserved: true });
      } finally {
        restoreTransforms(saved); Object.assign(state, pose); view.mesh.updateMatrixWorld(true);
      }
    }

    const a = makeArkCore('A'), b = makeArkCore('E');
    temporary.push(a.g, b.g); a.g.visible = b.g.visible = false;
    verifyParts(a.g, 'temporary A'); verifyParts(b.g, 'temporary E'); watchResources();
    const state = a.g.userData.sanctumState183, otherBefore = transforms(b.g);
    a.g.updateMatrixWorld(true);
    const staticBefore = state.nodes.static.matrixWorld.elements.slice();
    let minimumBob = Infinity, maximumBob = -Infinity, maximumRadius = 0;
    const orientations = [];
    for (const time of [0, 1, 2, 4, 8, 12]) {
      sanctumPose183(state, time); a.g.updateMatrixWorld(true);
      const bob = state.crys.position.y - state.crystalRest.y;
      minimumBob = Math.min(minimumBob, bob); maximumBob = Math.max(maximumBob, bob);
      maximumRadius = Math.max(maximumRadius, Math.hypot(state.crys.position.x - state.crystalRest.x, state.crys.position.z - state.crystalRest.z));
      orientations.push(state.crys.quaternion.toArray());
      must(arrayNear(state.nodes.static.matrixWorld.elements, staticBefore), 'animation moves pedestal/armor');
      must(sameTransforms(otherBefore), 'one core animation changes the other instance');
    }
    must(maximumBob - minimumBob > .05 && Math.max(Math.abs(minimumBob), Math.abs(maximumBob)) <= .101 && maximumRadius < 1e-6,
      'crystal bob is missing, excessive or drifting sideways');
    must(!arrayNear(orientations[0], orientations[orientations.length - 1]), 'crystal never changes orientation');
    animationReport = { minimumBob, maximumBob, maximumRadius, armorFixed: true, instanceTransformsIsolated: true };
    // Original lanSync/hurtEnemy toggles root.visible. All model parts must obey
    // that exact lifecycle contract, without unattached lights or crystal meshes.
    a.g.visible = true; heroLOD179();
    const liveParts = state.parts.filter(effectiveVisible);
    must(liveParts.length > 0, 'temporary core has no renderable live parts');
    a.g.visible = false;
    must(state.parts.every(mesh => !effectiveVisible(mesh)), 'core death visibility leaves orphan render parts');
    hideReport = { liveParts: liveParts.length, hiddenParts: state.parts.length, allPartsFollowRoot: true };

    for (const { unit, view } of views) {
      const target = LAN.snapshot.units.find(u => u.alive && u.team !== unit.team && u.kind === 'hero') ||
        local23.players.find(u => u.alive && u.team !== unit.team);
      must(target, 'no real opposing player for visual launch check');
      const current = view.mesh.userData.sanctumState183, saved = transforms(view.mesh);
      const pose = { frame: current.frame, poseTime: current.poseTime, poseY: current.poseY, poseYaw: current.poseYaw };
      const fx = { shots: TOWER_FX149N.shots.slice(), flashes: TOWER_FX149N.flashes.slice(),
        launched: TOWER_FX149N.launched, structureLaunched: structures154.launched };
      try {
        const shot = towerLaunch149n(view, { type: 'attack', from: unit.id, to: target.id,
          x: target.x, z: target.z, structure154: true, flight40: .3 });
        must(shot && TOWER_FX149N.shots.includes(shot) && shot.structure154 === 'base', 'real core produced no crystal attack');
        view.mesh.updateWorldMatrix(true, true);
        const bounds = new THREE.Box3().setFromObject(view.crys), center = bounds.getCenter(new THREE.Vector3());
        const muzzle = crystalMuzzle154(view); center.y = Math.max(3, center.y);
        must(arrayNear([shot.from.x, shot.from.y, shot.from.z], center.toArray()) &&
          arrayNear([muzzle.x, muzzle.y, muzzle.z], center.toArray()), 'core projectile does not start at actual animated crystal center');
        const flash = TOWER_FX149N.flashes[TOWER_FX149N.flashes.length - 1];
        must(flash?.kind === 'muzzle' && arrayNear([flash.p.x, flash.p.y, flash.p.z], center.toArray()), 'core muzzle flash starts elsewhere');
        must(near(shot.life, .3), 'core visual integration changed authoritative projectile duration');
        launchReport.push({ team: unit.team, coreId: unit.id, crystalCenter: center.toArray(),
          projectileOrigin: [shot.from.x, shot.from.y, shot.from.z], authoritativeFlightPreserved: true });
      } finally {
        TOWER_FX149N.shots.splice(0, TOWER_FX149N.shots.length, ...fx.shots);
        TOWER_FX149N.flashes.splice(0, TOWER_FX149N.flashes.length, ...fx.flashes);
        TOWER_FX149N.launched = fx.launched; structures154.launched = fx.structureLaunched;
        restoreTransforms(saved); Object.assign(current, pose); view.mesh.updateMatrixWorld(true);
      }
    }

    const refs = resources(cache).slice(), registryWithTemps = ARENA_HERO179.instances.size;
    disposeTemporary(a.g); disposeTemporary(b.g);
    must(ARENA_HERO179.instances.size === registryWithTemps - 2, 'core disposal leaves a registry leak');
    must(disposedShared.length === 0, 'core disposal destroyed borrowed/shared resources');
    const rebuilt = makeArkCore('A'); temporary.push(rebuilt.g); rebuilt.g.visible = false;
    verifyParts(rebuilt.g, 'rebuilt A'); watchResources();
    must(resources(cache).length === refs.length && resources(cache).every((resource, i) => resource === refs[i]),
      'core rebuild duplicates shared resources');
    disposeTemporary(rebuilt.g);
    rebuildReport = { retiredInstances: 3, sharedResources: refs.length, allIdentitiesReused: true, disposedShared: disposedShared.slice() };
  } finally {
    for (const root of temporary) if (root.parent || ARENA_HERO179.instances.has(root)) disposeTemporary(root);
    for (const { resource, listener } of listeners) resource.removeEventListener('dispose', listener);
    camZoom = before.zoom; camera.near = before.near; camera.far = before.far;
    camera.projectionMatrix.copy(before.projection); camera.projectionMatrixInverse.copy(before.inverse);
    for (const [mesh, visible] of savedVisibility) mesh.visible = visible;
    renderer.shadowMap.needsUpdate = before.shadowNeedsUpdate;
    cache.animatedFrames = before.animatedFrames;
    for (const [material, time] of before.uniforms) material.userData.sanctumTime183.value = time;
  }
  must(disposedShared.length === 0, 'final cleanup destroyed shared resources');
  must(ARENA_HERO179.instances.size === before.registry.size &&
    [...before.registry].every(root => ARENA_HERO179.instances.has(root)), 'registry did not return to its original contents');
  must(JSON.stringify({ map: MAP, solids: SOLIDS, snapshot: LAN.snapshot }) === before.gameplay, 'probe changed battle/map data');
  return { passed: true, mobileMode: mobile, actualCores: roots.length, mapping, geometryReport, lodReport,
    footprintReport, animationReport, hideReport, launchReport, rebuildReport,
    newTextureAllocations: 0, gameplayUnchanged: true, visualApprovalGranted: false, hardwareFPSBenchmark: false };
}

module.exports = {
  expression(options = {}) { return '(' + probeSanctumCore183.toString() + ')(' + JSON.stringify(options) + ')'; }
};
