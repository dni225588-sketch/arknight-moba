// SENTINEL_TOWER183_BEGIN
// Authored Sanctum Sentinel geometry, adapted to the existing facility contract.
// The converter supplies rigid nodes, indexed LODs and original Attack tracks;
// no GLTFLoader, new engine build, collision or gameplay data is introduced.
const SENTINEL_TOWER183 = {
  ready: false, promise: null, model: null, error: null,
  geometries: new Map(), materials: new Map(), textures: new Map(),
  attacks: 0, animatedFrames: 0,
  assets: {
    model: '__SENTINEL_MODEL__', baseColor: '__SENTINEL_BASECOLOR__',
    normal: '__SENTINEL_NORMAL__', orm: '__SENTINEL_ORM__'
  }
};

const SENTINEL_TEAM_CLOTH_GLSL183 = `
  vec3 sentinelTeamCloth183(vec3 source183) {
    float sentinelRed183=max(source183.r,.0001);
    float sentinelDominance183=(source183.r-max(source183.g,source183.b))/sentinelRed183;
    float sentinelClothMask183=smoothstep(.30,.52,sentinelDominance183)
      *smoothstep(1.65,2.05,source183.r/max(source183.g,.0001))
      *smoothstep(.004,.02,source183.r);
    float sentinelClothLuma183=dot(source183,vec3(.2126,.7152,.0722));
    vec3 sentinelRoyalBlue183=vec3(.022,.16,.60);
    sentinelRoyalBlue183*=sentinelClothLuma183/dot(sentinelRoyalBlue183,vec3(.2126,.7152,.0722));
    return mix(source183,sentinelRoyalBlue183,sentinelClothMask183);
  }
`;

function sentinelShared183(resource, name) {
  resource.name = 'Sentinel183 / ' + name;
  resource.userData.heroShared179 = true;
  resource.userData.sentinelShared183 = true;
  return resource;
}

function sentinelValidate183(model) {
  if (model?.format !== 'sentinel-tower183' || !Array.isArray(model.nodes)) throw Error('Invalid Sentinel183 model format');
  const names = new Set(model.nodes.map(node => node.name));
  for (const name of ['Sanctum_Pedestal', 'Sanctum_Knight', 'Weapon_Pivot', 'SOCKET_MUZZLE']) {
    if (!names.has(name)) throw Error('Sentinel183 node is missing: ' + name);
  }
  for (const key of ['high', 'low']) {
    const parts = model.lods?.[key]?.geometries;
    if (!Array.isArray(parts) || !parts.length) throw Error('Missing Sentinel183 LOD ' + key);
    let triangles = 0;
    for (const part of parts) {
      const count = part.positions?.length / 3;
      if (!names.has(part.node) || !Number.isInteger(count) || !count ||
          part.normals?.length !== count * 3 || part.uvs?.length !== count * 2 ||
          !part.indices?.length || part.indices.length % 3 ||
          !part.positions.every(Number.isFinite) || !part.normals.every(Number.isFinite) ||
          !part.uvs.every(Number.isFinite) ||
          !part.indices.every(index => Number.isInteger(index) && index >= 0 && index < count)) {
        throw Error('Invalid Sentinel183 indexed part ' + key + '/' + part.name);
      }
      if (part.tangents && part.tangents.length !== count * 4) throw Error('Invalid Sentinel183 tangents');
      triangles += part.indices.length / 3;
    }
    if (triangles > (key === 'high' ? 24000 : 10000)) throw Error('Sentinel183 LOD budget exceeded: ' + key);
  }
  for (const clip of model.animations || []) for (const track of clip.tracks || []) {
    const width = track.path === 'rotation' ? 4 : 3;
    if (!names.has(track.node) || !['translation', 'rotation', 'scale'].includes(track.path) ||
        !['LINEAR', 'STEP'].includes(track.interpolation || 'LINEAR') ||
        !track.times?.length || track.values?.length !== track.times.length * width ||
        !track.times.every((time, i) => Number.isFinite(time) && (!i || time >= track.times[i - 1])) ||
        !track.values.every(Number.isFinite)) throw Error('Invalid Sentinel183 animation track');
  }
  return model;
}

function sentinelTexture183(image, key, color) {
  const texture = sentinelShared183(new THREE.Texture(image), key);
  texture.flipY = false; // The UVs and tangent basis remain in their glTF convention.
  texture.encoding = color ? THREE.sRGBEncoding : THREE.LinearEncoding;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

const sentinelLoadBase183 = loadMapArt15;
loadMapArt15 = async function () {
  await sentinelLoadBase183.apply(this, arguments);
  if (SENTINEL_TOWER183.ready) return;
  if (!SENTINEL_TOWER183.promise) SENTINEL_TOWER183.promise = (async () => {
    const [model, baseColor, normal, orm] = await Promise.all([
      fetch(SENTINEL_TOWER183.assets.model).then(response => {
        if (!response.ok) throw Error('Sentinel183 model failed: ' + response.status);
        return response.json();
      }),
      loadImage(SENTINEL_TOWER183.assets.baseColor), loadImage(SENTINEL_TOWER183.assets.normal),
      loadImage(SENTINEL_TOWER183.assets.orm)
    ]);
    sentinelValidate183(model);
    // Commit only after every source validates, so a retry cannot strand GPU objects.
    const pending = new Map();
    try {
      pending.set('baseColor', sentinelTexture183(baseColor, 'baseColor', true));
      pending.set('normal', sentinelTexture183(normal, 'normal', false));
      pending.set('orm', sentinelTexture183(orm, 'orm', false));
    } catch (error) {
      for (const texture of pending.values()) texture.dispose();
      throw error;
    }
    SENTINEL_TOWER183.model = model;
    SENTINEL_TOWER183.textures = pending;
    SENTINEL_TOWER183.ready = true;
    SENTINEL_TOWER183.error = null;
  })().catch(error => {
    SENTINEL_TOWER183.promise = null;
    SENTINEL_TOWER183.error = String(error?.message || error);
    console.warn('[Sentinel183] Using the previous tower model:', error);
    // Optional cosmetic assets never prevent an otherwise valid match from loading.
  });
  await SENTINEL_TOWER183.promise;
};

function sentinelGeometry183(lod, index) {
  const key = lod + ':' + index;
  if (SENTINEL_TOWER183.geometries.has(key)) return SENTINEL_TOWER183.geometries.get(key);
  const part = SENTINEL_TOWER183.model.lods[lod].geometries[index];
  const geometry = sentinelShared183(new THREE.BufferGeometry(), key);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(part.positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(part.normals, 3));
  // Independent PBR atlas: deliberately bypass heroGeometry179's old UV scaling.
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(part.uvs, 2));
  geometry.setAttribute('uv2', new THREE.Float32BufferAttribute(part.uvs, 2));
  if (part.tangents) geometry.setAttribute('tangent', new THREE.Float32BufferAttribute(part.tangents, 4));
  geometry.setIndex(part.indices);
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  SENTINEL_TOWER183.geometries.set(key, geometry);
  return geometry;
}

function sentinelMaterial183(key, team) {
  const energy = key === 'MAT_TeamEnergy' || key === 'energy' || key === 1;
  const cacheKey = (energy ? 'energy:' : 'atlas:') + team;
  if (SENTINEL_TOWER183.materials.has(cacheKey)) return SENTINEL_TOWER183.materials.get(cacheKey);
  const source = energy ? SENTINEL_TOWER183.model.materials?.teams?.[team] : SENTINEL_TOWER183.model.materials?.atlas;
  const pbr = source?.pbrMetallicRoughness || source || {};
  const factor = pbr.baseColorFactor || (energy ? (team === 'A' ? [.165, .565, 1, 1] : [1, .16, .05, 1]) : [1, 1, 1, 1]);
  const material = sentinelShared183(new THREE.MeshStandardMaterial({
    color: new THREE.Color().fromArray(factor),
    roughness: pbr.roughnessFactor ?? 1, metalness: pbr.metallicFactor ?? 1
  }), cacheKey);
  if (energy) {
    material.emissive = new THREE.Color().fromArray(source?.emissiveFactor || factor);
    material.emissiveIntensity = Math.min(1.25, source?.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? source?.emissiveStrength ?? 1);
  } else {
    material.map = SENTINEL_TOWER183.textures.get('baseColor');
    material.normalMap = SENTINEL_TOWER183.textures.get('normal');
    material.normalScale.setScalar(source?.normalTexture?.scale ?? source?.normalScale ?? .35);
    material.aoMap = material.roughnessMap = material.metalnessMap = SENTINEL_TOWER183.textures.get('orm');
    material.aoMapIntensity = source?.occlusionTexture?.strength ?? 1;
    material.userData.sentinelTeamMask183 = {
      enabled: team === 'A', team, mask: 'saturated-crimson', preservesLinearLuminance: true
    };
    // Preserve white-armour highlights in the existing bright map exposure.
    material.onBeforeCompile = shader => {
      if (team === 'A') {
        // This acts on decoded linear albedo before lighting. Crimson cloth is
        // remapped by its original luminance; gold, white armour and steel fail
        // the red/green dominance test and retain their authored atlas colour.
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
          '#include <common>\n' + SENTINEL_TEAM_CLOTH_GLSL183);
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\ndiffuseColor.rgb=sentinelTeamCloth183(diffuseColor.rgb);');
      }
      shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>',
        'outgoingLight=outgoingLight/(vec3(1.0)+outgoingLight*.46);\n#include <output_fragment>');
    };
    material.customProgramCacheKey = () => 'sentinel183-pbr-cloth-' + team + '-v1';
  }
  SENTINEL_TOWER183.materials.set(cacheKey, material);
  return material;
}

function sentinelRestore183(state) {
  for (const [name, pose] of state.rest) {
    const node = state.nodes[name];
    node.position.fromArray(pose.position); node.quaternion.fromArray(pose.quaternion); node.scale.fromArray(pose.scale);
  }
}

function sentinelTrack183(state, track, time) {
  const node = state.nodes[track.node], times = track.times, width = track.path === 'rotation' ? 4 : 3;
  let lo = 0, hi = times.length - 1;
  while (lo + 1 < hi) { const mid = (lo + hi) >>> 1; if (times[mid] <= time) lo = mid; else hi = mid; }
  if (time >= times[hi]) lo = hi;
  const next = Math.min(lo + 1, times.length - 1);
  const alpha = track.interpolation === 'STEP' || next === lo ? 0 : Math.max(0, Math.min(1, (time - times[lo]) / (times[next] - times[lo] || 1)));
  if (width === 4) {
    state.qa.fromArray(track.values, lo * 4); state.qb.fromArray(track.values, next * 4);
    node.quaternion.copy(state.qa).slerp(state.qb, alpha);
  } else {
    const value = track.path === 'translation' ? node.position : node.scale;
    value.set(
      track.values[lo * 3] * (1 - alpha) + track.values[next * 3] * alpha,
      track.values[lo * 3 + 1] * (1 - alpha) + track.values[next * 3 + 1] * alpha,
      track.values[lo * 3 + 2] * (1 - alpha) + track.values[next * 3 + 2] * alpha
    );
  }
}

function sentinelRenderAttack183(state) {
  // onBeforeRender runs only for a visible, actually submitted mesh. It is
  // installed only during attacks; no per-frame idle scan or animation mixer.
  const frame = renderer.info.render.frame;
  if (state.lastFrame === frame) return;
  state.lastFrame = frame;
  const time = Math.max(0, (performance.now() - state.started) / 1000);
  sentinelRestore183(state);
  if (time < state.clip.duration) {
    for (const track of state.clip.tracks) sentinelTrack183(state, track, time);
    SENTINEL_TOWER183.animatedFrames++;
  } else {
    state.started = -Infinity;
    for (const mesh of state.parts) mesh.onBeforeRender = state.idleCallback;
  }
  state.root.updateMatrixWorld(true);
}

function sentinelPose183(state, time) {
  sentinelRestore183(state);
  if (state.clip && time >= 0 && time < state.clip.duration) {
    for (const track of state.clip.tracks) sentinelTrack183(state, track, time);
  }
  state.root.updateMatrixWorld(true);
}

function sentinelInstance183(team) {
  const model = SENTINEL_TOWER183.model, g = new THREE.Group(), visual = new THREE.Group(), nodes = {}, parts = [];
  g.name = '圣律守望 / ' + team;
  g.userData.structure18 = 'tower'; g.userData.heroFacility179 = 'tower'; g.userData.heroTeam179 = team;
  g.userData.sentinelTower183 = true;
  visual.scale.setScalar(model.runtimeScale ?? model.bounds?.recommendedUniformScale ?? 1.16); g.add(visual);
  for (const desc of model.nodes) {
    const node = new THREE.Group(); node.name = desc.name;
    if (desc.matrix) { node.matrix.fromArray(desc.matrix); node.matrix.decompose(node.position, node.quaternion, node.scale); }
    else {
      if (desc.translation) node.position.fromArray(desc.translation);
      if (desc.rotation) node.quaternion.fromArray(desc.rotation);
      if (desc.scale) node.scale.fromArray(desc.scale);
    }
    nodes[desc.name] = node;
  }
  for (const desc of model.nodes) {
    const parentName = typeof desc.parent === 'number' ? model.nodes[desc.parent]?.name : desc.parent;
    (nodes[parentName] || visual).add(nodes[desc.name]);
  }
  const turret = new THREE.Group(); turret.name = 'Sentinel183 turret';
  (nodes.Sanctum_Root || visual).add(turret);
  for (const name of model.turretChildren || ['Sanctum_Knight', 'Weapon_Pivot', 'Energy_Ring_Pivot', 'SOCKET_TARGET']) {
    if (nodes[name]) turret.add(nodes[name]);
  }
  turret.rotation.y = team === 'A' ? Math.PI / 4 : Math.PI * 1.25;
  const mobile = typeof MOBILE_BOOT177 !== 'undefined' ? MOBILE_BOOT177 : matchMedia('(pointer: coarse)').matches;
  for (const low of [false, true]) {
    const lod = low || mobile ? 'low' : 'high';
    model.lods[lod].geometries.forEach((part, index) => {
      const mesh = new THREE.Mesh(sentinelGeometry183(lod, index), sentinelMaterial183(part.material, team));
      mesh.name = 'Sentinel183 / ' + part.name;
      mesh.castShadow = part.material !== 'MAT_TeamEnergy' && part.material !== 'energy' && part.material !== 1;
      mesh.receiveShadow = false;
      mesh.userData.heroFacilityMesh179 = 'tower'; mesh.userData.heroLOD179 = low;
      mesh.userData.sentinelLOD183 = lod;
      mesh.visible = low === (camZoom < .8);
      nodes[part.node].add(mesh); parts.push(mesh);
    });
  }
  const crys = new THREE.Group(); crys.name = 'Sentinel183 legacy rotation proxy'; g.add(crys);
  const clip = (model.animations || []).find(animation => animation.name.toLowerCase() === 'attack');
  const state = { root: g, nodes, parts, turret, clip, rest: new Map(), started: -Infinity, lastFrame: -1,
    qa: new THREE.Quaternion(), qb: new THREE.Quaternion(), muzzle: new THREE.Vector3(), idleCallback: THREE.Object3D.prototype.onBeforeRender };
  for (const track of clip?.tracks || []) {
    const node = nodes[track.node];
    if (!state.rest.has(track.node)) state.rest.set(track.node, { position: node.position.toArray(), quaternion: node.quaternion.toArray(), scale: node.scale.toArray() });
  }
  state.renderAttack = () => sentinelRenderAttack183(state);
  g.userData.heroParts179 = parts;
  g.userData.heroNodes179 = { ...nodes, turret, crys };
  g.userData.sentinelState183 = state;
  ARENA_HERO179.instances.add(g);
  return { g, turret, crys, icon: null };
}

const sentinelTowerBase183 = makeArkTower;
makeArkTower = function (team, inner) {
  if (!MAP.arena160 || !SENTINEL_TOWER183.ready) return sentinelTowerBase183.apply(this, arguments);
  const result = sentinelInstance183(team);
  scene.add(result.g); renderer.shadowMap.needsUpdate = true;
  return result;
};

function sentinelFire183(view, target) {
  const state = view?.mesh?.userData?.sentinelState183;
  if (!state) return null;
  if (target && Number.isFinite(target.x) && Number.isFinite(target.z)) state.turret.rotation.y = Math.atan2(target.x - view.x, target.z - view.z);
  const now = performance.now();
  if (state.clip && now - state.started > 30) {
    sentinelRestore183(state); state.started = now; state.lastFrame = -1;
    for (const mesh of state.parts) mesh.onBeforeRender = state.renderAttack;
    SENTINEL_TOWER183.attacks++;
  }
  state.root.updateWorldMatrix(true, true);
  const socket = state.nodes.SOCKET_MUZZLE;
  if (!socket) return null;
  socket.getWorldPosition(state.muzzle);
  return { x: state.muzzle.x, y: state.muzzle.y, z: state.muzzle.z };
}

const sentinelShotBase183 = spawnTowerShot;
spawnTowerShot = function (view, target) {
  const muzzle = sentinelFire183(view, target || { x: charX, z: charZ });
  const count = projectiles.length, result = sentinelShotBase183.apply(this, arguments);
  if (muzzle && projectiles.length > count) {
    const shot = projectiles[projectiles.length - 1];
    // Change only the cosmetic origin; preserve original duration and the damage
    // closure's tower position, target and range checks without proxying view.
    shot.from = { x: muzzle.x, z: muzzle.z }; shot.baseY = muzzle.y;
    shot.mesh.position.set(muzzle.x, muzzle.y, muzzle.z);
  }
  return result;
};

const sentinelLaunchBase183 = towerLaunch149n;
towerLaunch149n = function (caster, event) {
  const view = LAN.views?.get(event?.from) || caster;
  const muzzle = sentinelFire183(view, event);
  return sentinelLaunchBase183.call(this, muzzle ? { ...caster, x: muzzle.x, z: muzzle.z, shotY: muzzle.y } : caster, event);
};
// SENTINEL_TOWER183_END
