// SANCTUM_CORE183_BEGIN
// Shared, authored indexed core geometry. The match still owns health, targets,
// collision and the existing crystalMuzzle154 projectile origin.
const SANCTUM_CORE183 = {
  ready: false, promise: null, model: null, error: null,
  geometries: new Map(), materials: new Map(), textures: new Map(),
  assets: { model: '__SANCTUM_CORE_MODEL__' },
  animatedFrames: 0
};

function sanctumShared183(resource, name) {
  resource.name = 'SanctumCore183 / ' + name;
  resource.userData.heroShared179 = true;
  resource.userData.sanctumShared183 = true;
  return resource;
}

function sanctumValidate183(model) {
  if (model?.format !== 'sanctum-core183' || !Array.isArray(model.nodes)) throw Error('Invalid Sanctum core model');
  const names = new Set(model.nodes.map(node => node.name));
  if (names.size !== model.nodes.length || !names.has('static') || !names.has('crys')) throw Error('Missing or duplicate Sanctum core node');
  const materials = new Set(['whiteArmor', 'ivoryStone', 'graphite', 'gold', 'energy', 'crystal']);
  for (const node of model.nodes) {
    for (const [key, width] of [['translation', 3], ['rotation', 4], ['scale', 3]]) {
      if (node[key] && (node[key].length !== width || !node[key].every(Number.isFinite))) throw Error('Invalid Sanctum node transform');
    }
    if (node.parent !== null && node.parent !== undefined && !names.has(node.parent)) throw Error('Invalid Sanctum node parent');
  }
  for (const lod of ['high', 'low']) {
    const groups = model.lods?.[lod]?.geometries;
    if (!Array.isArray(groups) || !groups.length) throw Error('Missing Sanctum LOD ' + lod);
    let triangles = 0;
    for (const part of groups) {
      const vertices = part.positions?.length / 3;
      if (!names.has(part.node) || !materials.has(part.material) ||
          !Number.isInteger(vertices) || vertices <= 0 ||
          part.normals?.length !== vertices * 3 || part.uvs?.length !== vertices * 2 ||
          !part.indices?.length || part.indices.length % 3 ||
          !part.positions.every(Number.isFinite) || !part.normals.every(Number.isFinite) || !part.uvs.every(Number.isFinite) ||
          !part.indices.every(i => Number.isInteger(i) && i >= 0 && i < vertices)) throw Error('Invalid Sanctum geometry ' + lod + '/' + part.name);
      if (part.colors && (part.colors.length !== vertices * 3 || !part.colors.every(Number.isFinite))) throw Error('Invalid Sanctum vertex AO');
      if (part.tangents && (part.tangents.length !== vertices * 4 || !part.tangents.every(Number.isFinite))) throw Error('Invalid Sanctum tangent frame');
      triangles += part.indices.length / 3;
    }
    if (triangles > (lod === 'high' ? 18000 : 7000)) throw Error('Sanctum geometry budget exceeded: ' + lod);
  }
  return model;
}

const sanctumLoadBase183 = loadMapArt15;
loadMapArt15 = async function () {
  await sanctumLoadBase183.apply(this, arguments);
  if (SANCTUM_CORE183.ready) return;
  if (!SANCTUM_CORE183.promise) SANCTUM_CORE183.promise = (async () => {
    if (!SENTINEL_TOWER183.ready || !SANCTUARY183.slab) throw Error('Shared Sanctum surface maps are unavailable');
    const response = await fetch(SANCTUM_CORE183.assets.model);
    if (!response.ok) throw Error('Sanctum model failed: ' + response.status);
    const model = sanctumValidate183(await response.json());
    const shared = new Map();
    for (const key of ['baseColor', 'normal', 'orm']) {
      const texture = SENTINEL_TOWER183.textures.get(key);
      if (!texture?.isTexture) throw Error('Missing shared Sentinel texture: ' + key);
      shared.set(key, texture);
    }
    shared.set('stone', SANCTUARY183.slab);
    SANCTUM_CORE183.model = model;
    SANCTUM_CORE183.textures = shared;
    SANCTUM_CORE183.ready = true;
    SANCTUM_CORE183.error = null;
  })().catch(error => {
    SANCTUM_CORE183.promise = null;
    SANCTUM_CORE183.error = String(error?.message || error);
    console.warn('[SanctumCore183] Using the previous core model:', error);
  });
  await SANCTUM_CORE183.promise;
};

function sanctumGeometry183(lod, index) {
  const key = lod + ':' + index;
  if (SANCTUM_CORE183.geometries.has(key)) return SANCTUM_CORE183.geometries.get(key);
  const part = SANCTUM_CORE183.model.lods[lod].geometries[index];
  const geometry = sanctumShared183(new THREE.BufferGeometry(), key);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(part.positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(part.normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(part.uvs, 2));
  geometry.setAttribute('uv2', new THREE.Float32BufferAttribute(part.uvs, 2));
  if (part.colors) geometry.setAttribute('color', new THREE.Float32BufferAttribute(part.colors, 3));
  if (part.tangents) geometry.setAttribute('tangent', new THREE.Float32BufferAttribute(part.tangents, 4));
  geometry.setIndex(part.indices);
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  SANCTUM_CORE183.geometries.set(key, geometry);
  return geometry;
}

function sanctumMaterial183(key, team) {
  const energy = key === 'energy' || key === 'crystal';
  const cacheKey = key + (energy ? ':' + team : '');
  if (SANCTUM_CORE183.materials.has(cacheKey)) return SANCTUM_CORE183.materials.get(cacheKey);
  const definitions = {
    whiteArmor: ['#ffffff', 1, 1],
    ivoryStone: ['#f4f5f6', .84, .02],
    graphite: ['#27323e', .53, .56],
    gold: ['#a18b59', .39, .72],
    energy: [team === 'A' ? '#319bd6' : '#db4637', .38, .14],
    crystal: [team === 'A' ? '#348fbe' : '#cf4138', .23, .22]
  };
  const definition = definitions[key], source = SANCTUM_CORE183.model.materials?.[key] || {};
  const material = sanctumShared183(new THREE.MeshStandardMaterial({
    color: sRGB(source.colorByTeam?.[team] || source.color || definition[0]),
    roughness: source.roughness ?? definition[1], metalness: source.metalness ?? definition[2], vertexColors: true
  }), cacheKey);
  if (key === 'whiteArmor') {
    material.map = SANCTUM_CORE183.textures.get('baseColor');
    material.normalMap = SANCTUM_CORE183.textures.get('normal');
    material.normalScale.setScalar(source.normalScale ?? .24);
    material.aoMap = material.roughnessMap = material.metalnessMap = SANCTUM_CORE183.textures.get('orm');
    material.aoMapIntensity = .2;
  } else if (key === 'ivoryStone') {
    material.map = SANCTUM_CORE183.textures.get('stone');
  } else if (energy) {
    material.emissive.copy(material.color);
    material.emissiveIntensity = source.emissiveIntensity ?? (key === 'energy' ? .34 : .16);
  }
  const time = { value: 0 };
  material.userData.sanctumTime183 = time;
  material.userData.sanctumMaterial183 = { key, team: energy ? team : null, sharedTextures: true };
  material.onBeforeCompile = shader => {
    const usePosition = energy;
    if (usePosition) {
      shader.uniforms.sanctumTime183 = time;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 sanctumPosition183;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nsanctumPosition183=position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
        '#include <common>\nvarying vec3 sanctumPosition183;uniform float sanctumTime183;');
    }
    if (key === 'ivoryStone') shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\nfloat sanctumStoneGray183=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(sanctumStoneGray183),.80)*vec3(.99,1.0,1.025);');
    if (key === 'crystal') {
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\nfloat sanctumHeight183=smoothstep(-3.7,4.5,sanctumPosition183.y);diffuseColor.rgb*=mix(vec3(.40,.60,.73),vec3(1.0),sanctumHeight183);');
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=.94+.06*sin(sanctumTime183*1.22);');
    } else if (key === 'energy') {
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nfloat sanctumFlow183=.5+.5*sin(sanctumPosition183.y*1.5-sanctumTime183*.8);totalEmissiveRadiance*=.86+.14*sanctumFlow183;');
    }
    const rolloff = key === 'whiteArmor' || key === 'ivoryStone' ? '.46' : energy ? '.26' : '.34';
    shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>',
      'outgoingLight=outgoingLight/(vec3(1.0)+outgoingLight*' + rolloff + ');\n#include <output_fragment>');
  };
  material.customProgramCacheKey = () => 'sanctum183/' + cacheKey + '/v1';
  SANCTUM_CORE183.materials.set(cacheKey, material);
  return material;
}

function sanctumPose183(state, time) {
  const elapsed = Number.isFinite(time) ? time : performance.now() * .001;
  state.crys.position.copy(state.crystalRest);
  state.crys.position.y += Math.sin(elapsed * .80 + state.phase) * .10;
  state.crys.rotation.set(0, elapsed * .10 + state.phase, 0);
  state.crys.updateMatrixWorld(true);
  for (const material of state.animatedMaterials) material.userData.sanctumTime183.value = elapsed;
  state.poseTime = elapsed;
  state.poseY = state.crys.position.y;
  state.poseYaw = state.crys.rotation.y;
}

function sanctumEnsurePose183(state) {
  const frame = renderer.info.render.frame;
  if (state.frame !== frame) {
    state.frame = frame;
    sanctumPose183(state, performance.now() * .001);
    SANCTUM_CORE183.animatedFrames++;
  } else if (state.crys.position.y !== state.poseY || state.crys.rotation.y !== state.poseYaw) {
    // Legacy LAN/offline updates still increment `crys.rotation.y`. Restore the
    // same pose used by an earlier projectile query in this render frame.
    sanctumPose183(state, state.poseTime);
  }
}

function sanctumRender183(state) {
  sanctumEnsurePose183(state);
}

function sanctumInstance183(team) {
  const model = SANCTUM_CORE183.model, g = new THREE.Group(), nodes = {}, parts = [];
  g.name = 'Sanctum Core183 / ' + team;
  g.userData.heroFacility179 = 'core'; g.userData.heroTeam179 = team;
  g.userData.structure18 = 'core'; g.userData.sanctumCore183 = true;
  for (const desc of model.nodes) {
    const node = new THREE.Group(); node.name = 'Sanctum Core183 / ' + desc.name;
    if (desc.translation) node.position.fromArray(desc.translation);
    if (desc.rotation) node.quaternion.fromArray(desc.rotation);
    if (desc.scale) node.scale.fromArray(desc.scale);
    nodes[desc.name] = node;
  }
  for (const desc of model.nodes) (nodes[desc.parent] || g).add(nodes[desc.name]);
  const mobile = typeof MOBILE_BOOT177 !== 'undefined' ? MOBILE_BOOT177 : matchMedia('(pointer: coarse)').matches;
  for (const flag of [false, true]) {
    const lod = mobile || flag ? 'low' : 'high';
    model.lods[lod].geometries.forEach((part, index) => {
      const mesh = new THREE.Mesh(sanctumGeometry183(lod, index), sanctumMaterial183(part.material, team));
      mesh.name = 'Sanctum Core183 / ' + part.name;
      // The scene's structure shadow map is static. Keep the moving crystal out
      // of it; fixed armor and the pedestal still cast their grounded shadow.
      mesh.castShadow = part.material !== 'energy' && part.material !== 'crystal'; mesh.receiveShadow = false;
      mesh.userData.heroFacilityMesh179 = 'core'; mesh.userData.heroLOD179 = flag;
      mesh.userData.sanctumLOD183 = lod; mesh.visible = flag === (camZoom < .8);
      nodes[part.node].add(mesh); parts.push(mesh);
    });
  }
  const crys = nodes.crys;
  const state = { root: g, nodes, parts, crys, frame: -1, phase: team === 'A' ? .18 : Math.PI + .18,
    crystalRest: crys.position.clone(), animatedMaterials: [sanctumMaterial183('energy', team), sanctumMaterial183('crystal', team)] };
  state.onRender = () => sanctumRender183(state);
  for (const part of parts) part.onBeforeRender = state.onRender;
  g.userData.heroParts179 = parts; g.userData.heroNodes179 = nodes;
  g.userData.sanctumState183 = state;
  ARENA_HERO179.instances.add(g);
  sanctumPose183(state, performance.now() * .001);
  return { g, crys };
}

const sanctumCoreBase183 = makeArkCore;
makeArkCore = function (team) {
  if (!MAP.arena160 || !SANCTUM_CORE183.ready) return sanctumCoreBase183.apply(this, arguments);
  const result = sanctumInstance183(team);
  scene.add(result.g); renderer.shadowMap.needsUpdate = true;
  return result;
};

const sanctumMuzzleBase183 = crystalMuzzle154;
crystalMuzzle154 = function (view) {
  const state = view?.mesh?.userData?.sanctumState183;
  if (state) sanctumEnsurePose183(state);
  // Keep the existing actual crystal-only bounds calculation and shot height;
  // damage and authoritative flight duration remain in their original paths.
  return sanctumMuzzleBase183.apply(this, arguments);
};
// SANCTUM_CORE183_END
