'use strict';
// Run through the existing real-match eval hook. This helper starts no browser.
// "before" and "after" straddle the harness's existing rebuild checks, avoiding
// additional scene rebuilds solely for this cosmetic variant.
function probeVerdant184(options) {
  const must = (condition, message) => { if (!condition) throw Error('Verdant184: ' + message); };
  must(typeof MAP_ART184 !== 'undefined' && typeof VERDANT184 !== 'undefined', 'profile/terrain API missing');
  must(MAP.arena160 && LAN.active && local23?.nav, 'actual Match is required');
  const active = MAP_ART184.active, enabled = MAP_ART184.isNew();
  must(['legacy183', 'verdant184'].includes(active), 'unknown active profile');
  must(enabled === (active === 'verdant184'), 'profile predicate differs from active choice');
  if (options.expectedProfile) must(active === options.expectedProfile, 'URL profile was not applied');
  const stadium = mapDecor.getObjectByName('卡西米尔竞技场 / stadium');
  must(stadium, 'actual stadium root missing');
  const mapState = () => JSON.stringify({
    id: MAP.id, halfX: MAP.halfX, halfZ: MAP.halfZ, walls: MAP.walls23, solids: MAP.solids23,
    surfaces: MAP.surfaces28, brushes: MAP.brushes, lanes: MAP.lanes, camps: MAP.camps,
    objectives: MAP.objectives, towersA: MAP.towersA, towersE: MAP.towersE,
    allyBase: MAP.allyBase, enemyBase: MAP.enemyBase, fountains: MAP.fountains28,
    navigation: SOLIDS
  });
  const materials = new Set(), water = [], decoration = [], functional = [];
  scene.traverse(node => {
    if (node.userData?.providesConcealment) functional.push(node);
    if (!node.isMesh) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) if (material) materials.add(material);
    if (node.userData.verdantWater184) water.push(node);
    if (node.userData.verdant184?.decorativeOnly) decoration.push(node);
  });
  const textures = [...VERDANT184.textures.entries()];
  const fields = typeof VERDANT_WATER184 === 'undefined' ? [] : [...VERDANT_WATER184.cache.values()];
  const currentFields = fields.filter(field => field.users > 0);
  const slate = [...materials].filter(material => material.userData.verdant184?.role === 'slate');
  const ground = [...materials].filter(material => material.userData.verdantGround184);
  const paving = [...materials].filter(material => material.userData.verdantPaving184);
  if (enabled) {
    must(VERDANT184.ready && !VERDANT184.error, 'new textures failed to load');
    must(textures.length === 3 && new Set(textures.map(([, value]) => value)).size === 3, 'unexpected terrain texture count');
    const size = MOBILE_BOOT177 ? 512 : 1024;
    for (const [key, texture] of textures) {
      must(texture.isTexture && texture.image.width === size && texture.image.height === size, 'wrong texture resolution: ' + key);
      must(texture.userData.heroShared179 && texture.userData.artShared180, 'terrain texture is not protected during disposal: ' + key);
    }
    must(arenaTerrainTexture163(0) === VERDANT184.mossTexture &&
      arenaTerrainTexture163(1) === VERDANT184.slateTexture &&
      arenaTerrainTexture163(3) === VERDANT184.pavingTexture, 'terrain selector is not using new shared textures');
    must(verdantTileBase184(0) === ARENA_VISUAL180.tiles.get(0), 'legacy texture branch was lost');
    must(stadium.userData.verdant184?.authoritativeGeometryUnchanged === true, 'terrain audit metadata missing');
    must(ground.length > 0 && paving.length > 0 && slate.length > 0, 'new ground/paving/slate materials absent from the live scene');
    must(slate.every(material => material.userData.verdant184.closedOriginalTopology), 'slate topology contract missing');
    must(decoration.length > 0 && decoration.every(mesh =>
      mesh.userData.verdant184.collision === false && mesh.userData.verdant184.grantsConcealment === false), 'decorative moss/roots alter concealment or collision');
    const jungle = stadium.userData.verdantJungle184;
    must(jungle && jungle.wallCount > 0 && jungle.collisionChanged === false, 'jungle audit missing');
    must(jungle.addedDrawCalls <= 3 && jungle.addedTriangles > 0, 'jungle batching budget exceeded or empty');
    must(water.length === MAP.surfaces28.filter(surface => surface.kind === 'river').length, 'actual river mesh count changed');
    must(water.every(mesh => mesh.material.userData.mapArt184 === 'water' && !mesh.material.transparent), 'river material requires extra transparency passes');
    must(currentFields.length === 1 && currentFields[0].users === water.length, 'river field reference count differs from actual river users');
    const field = currentFields[0];
    must(field.size === size && field.maskBytes === size * size * 4 && field.waterPixels > 0, 'water field budget/content is invalid');
    must(field.texture.userData.heroShared179 && field.texture.userData.artShared180, 'water field is not protected during disposal');
    const waterAudit = stadium.userData.water184;
    must(waterAudit?.topologyUnchanged && waterAudit.addedMeshes === 0 &&
      waterAudit.transparentPasses === 0 && waterAudit.perFramePolygonQueries === 0, 'water render budget/topology contract changed');
  } else {
    must(!VERDANT184.ready && textures.length === 0 && fields.length === 0, 'legacy profile allocated new map textures');
    must(!stadium.userData.verdant184 && !stadium.userData.verdantJungle184 &&
      water.length === 0 && decoration.length === 0 && slate.length === 0 &&
      ground.length === 0 && paving.length === 0, 'legacy profile contains new render treatment');
    must(arenaTerrainTexture163(0) === ARENA_VISUAL180.tiles.get(0), 'legacy terrain selector changed');
  }
  must(functional.length > 0, 'functional concealment vegetation is missing');
  const cosmeticTextures = new Set(textures.map(([, texture]) => texture));
  let functionalMeshes = 0;
  for (const root of functional) root.traverse(node => {
    if (!node.isMesh) return;
    functionalMeshes++;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      must(!cosmeticTextures.has(material?.map), 'functional grass reused decorative moss material');
    }
  });
  must(functionalMeshes > 0, 'functional brush has no renderable geometry');
  const summary = {
    passed: true, phase: options.phase, profile: { active, selected: MAP_ART184.selected, source: MAP_ART184.source },
    mobile: !!MOBILE_BOOT177, enabled, legacyBranchPreserved: true,
    textures: textures.map(([key, texture]) => ({ key, uuid: texture.uuid, width: texture.image.width, height: texture.image.height })),
    materials: { ground: ground.length, paving: paving.length, slate: slate.length },
    jungle: stadium.userData.verdantJungle184 || null,
    water: { meshes: water.length, fieldUsers: fields.map(field => field.users),
      fields: fields.map(field => ({ uuid: field.texture.uuid, size: field.size, maskBytes: field.maskBytes, waterPixels: field.waterPixels })),
      maskBuilds: typeof VERDANT_WATER184 === 'undefined' ? 0 : VERDANT_WATER184.maskBuilds },
    functionalBrush: { roots: functional.length, meshes: functionalMeshes, distinctFromDecorativeMoss: true }
  };
  const stateKey = '__VERDANT_QA184';
  if (options.phase === 'before') {
    must(!window[stateKey], 'previous resource audit is still active');
    const shared = [...new Set([...textures.map(([, t]) => t), ...fields.map(field => field.texture)])];
    const retired = new Set();
    for (const mesh of [...water, ...decoration]) {
      if (!mesh.geometry.userData.heroShared179) retired.add(mesh.geometry);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (!material.userData.heroShared179) retired.add(material);
      }
    }
    const listeners = [];
    const watch = (resource, kind) => {
      const row = { resource, kind, count: 0 };
      row.listener = () => row.count++;
      resource.addEventListener('dispose', row.listener); listeners.push(row);
    };
    shared.forEach(resource => watch(resource, 'shared'));
    retired.forEach(resource => watch(resource, 'retired'));
    window[stateKey] = { active, map: mapState(), textures, fields: fields.map(field => field.texture),
      maskBuilds: summary.water.maskBuilds, listeners };
    summary.cleanupAuditStarted = { shared: shared.length, disposable: retired.size };
  } else if (options.phase === 'after') {
    const before = window[stateKey];
    must(before, 'resource audit baseline missing');
    try {
      must(before.active === active && before.map === mapState(), 'art checks changed authoritative map or collision data');
      must(before.textures.length === textures.length &&
        before.textures.every(([key, texture]) => VERDANT184.textures.get(key) === texture), 'terrain textures were duplicated during rebuild');
      must(before.fields.every(texture => fields.some(field => field.texture === texture)), 'current river field was replaced during rebuild');
      must(summary.water.maskBuilds === before.maskBuilds, 'same map depth field was rebuilt');
      must(before.listeners.filter(row => row.kind === 'shared').every(row => row.count === 0), 'shared map resource was disposed');
      must(before.listeners.filter(row => row.kind === 'retired').every(row => row.count > 0), 'old decorative GPU resources survived map rebuild');
      summary.cleanup = { collisionUnchanged: true, sharedIdentitiesPreserved: true, sharedDisposals: 0,
        retiredResourcesReleased: before.listeners.filter(row => row.kind === 'retired' && row.count > 0).length,
        sameMapMaskReused: true };
    } finally {
      for (const row of before.listeners) row.resource.removeEventListener('dispose', row.listener);
      delete window[stateKey];
    }
  }
  return summary;
}

function verdantSites184() {
  const out = [], nav = local23.nav;
  const walk = point => {
    const q = nav.resolve(point.x, point.z);
    if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.z) || !nav.walkClear24(q.x, q.z)) {
      throw Error('Verdant184: no valid actor position near ' + JSON.stringify(point));
    }
    return { x: q.x, z: q.z };
  };
  const site = (name, theme, point, source) => {
    const actor = walk({ x: point.x - 4, z: point.z + 4 });
    // Separate silhouettes in the production isometric camera, while retaining
    // actual navigation-resolved positions in both profile comparisons.
    const ally = [[4,-4],[-4,4],[6,0],[0,-6]].map(([x,z]) => walk({ x:actor.x+x,z:actor.z+z }))
      .sort((a,b) => Math.abs((b.x-actor.x)-(b.z-actor.z)) - Math.abs((a.x-actor.x)-(a.z-actor.z)))[0];
    out.push({ name, kind: 'terrain', theme, x: point.x, z: point.z, source, actor, ally });
  };
  const reds = MAP.camps.filter(camp => camp.kind === 'red').sort((a, b) => a.x - b.x);
  if (reds.length < 2) throw Error('Verdant184: both actual red camps are required');
  site('jungle-west', 'jungle', reds[0], { camp: reds[0].id });
  site('jungle-east', 'jungle', reds[reds.length - 1], { camp: reds[reds.length - 1].id });
  for (const name of ['mid', 'top', 'bot']) {
    const lane = MAP.lanes.find(lane => lane.id === name);
    if (!lane?.points?.length) throw Error('Verdant184: missing actual lane ' + name);
    const lengths = lane.points.slice(1).map((point, i) => Math.hypot(point.x - lane.points[i].x, point.z - lane.points[i].z));
    const fraction = name === 'mid' ? .35 : .5;
    let distance = lengths.reduce((a, b) => a + b, 0) * fraction, point = lane.points[0];
    for (let i = 0; i < lengths.length; i++) {
      if (distance <= lengths[i]) {
        const a = lane.points[i], b = lane.points[i + 1], t = distance / (lengths[i] || 1);
        point = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }; break;
      }
      distance -= lengths[i];
    }
    site('lane-' + name, 'lane', point, { lane: lane.id, arcFraction: fraction });
  }
  const rivers = MAP.surfaces28.filter(surface => surface.kind === 'river').map(surface => ({
    surface, center: surface.points.reduce((p, q) => ({ x: p.x + q.x / surface.points.length, z: p.z + q.z / surface.points.length }), { x: 0, z: 0 })
  })).sort((a, b) => a.center.z - b.center.z);
  if (rivers.length < 2) throw Error('Verdant184: both actual river polygons are required');
  for (const [index, name] of [[0, 'upper'], [rivers.length - 1, 'lower']]) {
    const { surface, center } = rivers[index];
    let best = null, bestDistance = Infinity;
    const xs = surface.points.map(p => p.x), zs = surface.points.map(p => p.z);
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1.5) {
      for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1.5) {
        const point = { x, z }, distance = Math.hypot(x - center.x, z - center.z);
        if (distance < bestDistance && Arena160.inside(point, surface.points) && nav.walkClear24(x, z)) {
          best = point; bestDistance = distance;
        }
      }
    }
    if (!best) throw Error('Verdant184: no walkable point inside ' + surface.id);
    site('river-' + name, 'river', best, { river: surface.id, method: 'walkable polygon sample nearest centroid' });
  }
  return out;
}

module.exports = {
  expression: (options = {}) => '(' + probeVerdant184.toString() + ')(' + JSON.stringify(options) + ')',
  sitesExpression: () => '(' + verdantSites184.toString() + ')()'
};
