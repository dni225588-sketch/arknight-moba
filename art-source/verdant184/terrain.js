// VERDANT184_TERRAIN_BEGIN
// Cosmetic map variant. No map polygons, walkability or concealment are edited.
const VERDANT184 = {
  ready: false, promise: null, error: null, mossTexture: null, slateTexture: null,
  pavingTexture: null, textures: new Map(),
  assets: { moss: '__VERDANT_MOSS184__', slate: '__VERDANT_SLATE184__' }
};
function verdantActive184() {
  return MAP.arena160 && MAP_ART184.isNew() && VERDANT184.ready;
}
function verdantTexture184(canvas, name, repeat = true) {
  const texture = arenaTexture161(canvas);
  texture.name = 'Verdant184 / ' + name;
  texture.wrapS = texture.wrapT = repeat ? THREE.MirroredRepeatWrapping : THREE.ClampToEdgeWrapping;
  texture.userData.artShared180 = true;
  texture.userData.heroShared179 = true;
  VERDANT184.textures.set(name, texture);
  return texture;
}
function verdantPavingCanvas184(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d'), k = size / 1024;
  c.scale(k, k);
  c.fillStyle = '#7c858c'; c.fillRect(0, 0, 1024, 1024);
  // Eight large slabs across a 28 WU repeat: calm stone first, restrained trims.
  for (let z = 0; z < 8; z++) for (let x = 0; x < 8; x++) {
    const n = (x * 31 + z * 17 + x * z * 3) % 11;
    const dark = (x === 3 || x === 4) && z !== 0 && z !== 7;
    const px = x * 128, pz = z * 128;
    c.fillStyle = dark ? ['#526572', '#5c6e79'][n % 2] : ['#cbd0ce', '#c3cac8', '#d4d7d2', '#c7cecc'][n % 4];
    c.fillRect(px + 1.5, pz + 1.5, 125, 125);
    // Reuse the authored limestone's grain inside each slab without copying its
    // original mortar layout. This is baked once into the shared paving atlas.
    if (SANCTUARY183.slab?.image) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = dark ? .47 : .78;
      c.drawImage(SANCTUARY183.slab.image, 24 + (x % 3) * 135, 28 + (z % 2) * 72,
        245, 165, px + 2, pz + 2, 124, 124);
      c.restore();
    }
    c.strokeStyle = dark ? '#a1adb4' : '#e4e7e5'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(px + 3, pz + 124); c.lineTo(px + 3, pz + 3); c.lineTo(px + 124, pz + 3); c.stroke();
    c.strokeStyle = dark ? '#4d5b65' : '#98a3a8';
    c.beginPath(); c.moveTo(px + 124, pz + 3); c.lineTo(px + 124, pz + 124); c.lineTo(px + 3, pz + 124); c.stroke();
    if (dark || ((z % 4 === 1 || z % 4 === 2) && x >= 2 && x <= 5)) {
      c.strokeStyle = dark ? '#af9d75' : '#b5b6a7'; c.lineWidth = 1.25;
      c.strokeRect(px + 10, pz + 10, 108, 108);
      c.strokeStyle = dark ? '#8394a0' : '#bac4c8';
      c.strokeRect(px + 15, pz + 15, 98, 98);
      if (dark) {
        c.strokeStyle = '#c0af87'; c.lineWidth = 1.4;
        for (const [xx, zz, dx, dz] of [[px+10,pz+10,1,1],[px+118,pz+10,-1,1],[px+10,pz+118,1,-1],[px+118,pz+118,-1,-1]]) {
          c.beginPath(); c.moveTo(xx,zz+dz*14); c.lineTo(xx,zz); c.lineTo(xx+dx*14,zz); c.stroke();
        }
      }
    }
    // Hand-placed stone grain, fixed seed and no per-frame painting.
    let seed = (x + 1) * 7349 + (z + 1) * 491;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    c.save(); c.beginPath(); c.rect(px + 5, pz + 5, 118, 118); c.clip();
    for (let j = 0; j < 65; j++) {
      c.fillStyle = j % 2 ? 'rgba(48,63,72,.025)' : 'rgba(250,252,249,.04)';
      const xx = px + random() * 128, zz = pz + random() * 128;
      c.fillRect(xx, zz, 1 + random() * 5, .5 + random() * 1.2);
    }
    c.restore();
  }
  // Fine double gold inlays, with slate shoulders and occasional white joints.
  for (const x of [250, 774]) {
    c.fillStyle = '#a1adb4'; c.fillRect(x - 3, 0, 7, 1024);
    c.fillStyle = '#b6a37b'; c.fillRect(x - .4, 0, 1.6, 1024);
    c.fillStyle = '#e0ded2'; c.fillRect(x + 1.8, 0, .8, 1024);
  }
  return canvas;
}
const verdantLoadBase184 = loadMapArt15;
loadMapArt15 = async function () {
  await verdantLoadBase184.apply(this, arguments);
  if (!MAP_ART184.isNew() || VERDANT184.ready) return;
  if (!VERDANT184.promise) VERDANT184.promise = (async () => {
    const images = await Promise.all([loadImage(VERDANT184.assets.moss), loadImage(VERDANT184.assets.slate)]);
    const size = MOBILE_BOOT177 ? 512 : 1024;
    const canvases = images.map(image => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      canvas.getContext('2d').drawImage(image, 0, 0, size, size);
      return canvas;
    });
    VERDANT184.mossTexture = verdantTexture184(canvases[0], 'moss-floor');
    VERDANT184.slateTexture = verdantTexture184(canvases[1], 'slate-rock');
    VERDANT184.pavingTexture = verdantTexture184(verdantPavingCanvas184(size), 'ceremonial-paving');
    VERDANT184.ready = true;
  })().catch(error => {
    VERDANT184.error = String(error?.message || error);
    VERDANT184.promise = null;
    console.warn('[Verdant184] Retaining legacy terrain:', error);
  });
  await VERDANT184.promise;
};
const verdantTileBase184 = arenaTerrainTexture163;
arenaTerrainTexture163 = function (index) {
  if (verdantActive184()) {
    if (index === 0) return VERDANT184.mossTexture;
    if (index === 1) return VERDANT184.slateTexture;
    if (index === 3) return VERDANT184.pavingTexture;
  }
  return verdantTileBase184.apply(this, arguments);
};
const VERDANT_TURF_GLSL184 = `
float arenaTurfZone179(vec2 p) {
  return .5+.5*cos(p.x*.043+p.y*.027)*cos(p.y*.033-p.x*.019);
}
vec3 arenaTurfTone179(vec3 turf,vec3 tint,float zone) {
  vec3 c=mix(turf,vec3(.10,.155,.070),.14)*vec3(.82,.94,.91);
  float l=dot(c,vec3(.2126,.7152,.0722));
  return mix(vec3(l),c,.72)*tint*(.72+.12*zone);
}
vec3 arenaTurfColor179(sampler2D atlas,vec2 world,vec2 halfSize,vec3 tint) {
  vec2 p=vec2(world.x,-world.y),phase=halfSize/26.0;
  vec2 a=mat2(.95630476,.29237170,-.29237170,.95630476)*p/18.0+phase;
  vec2 b=mat2(.61566148,-.78801075,.78801075,.61566148)*p/31.0+phase+vec2(5.817,12.463);
  float zone=arenaTurfZone179(world);
  return arenaTurfTone179(mix(texture2D(atlas,a).rgb,texture2D(atlas,b).rgb,.18+.34*zone),tint,zone);
}`;
function verdantGroundMaterial184(material) {
  if (!material || material.userData.verdantGround184) return;
  material.userData.verdantGround184 = true;
  const base = material.onBeforeCompile, oldKey = material.customProgramCacheKey();
  material.onBeforeCompile = shader => {
    base.call(material, shader);
    if (!shader.fragmentShader.includes(ARENA_TURF_GLSL179)) return;
    shader.fragmentShader = shader.fragmentShader.replaceAll(ARENA_TURF_GLSL179, VERDANT_TURF_GLSL184);
    if (shader.uniforms.edgeGrass180) shader.uniforms.edgeGrass180.value = VERDANT184.mossTexture;
    if (shader.uniforms.edgeTint180) shader.uniforms.edgeTint180.value.setRGB(.94, 1, .96);
    shader.fragmentShader = shader.fragmentShader
      .replace('vec3(.145,.110,.065)+bankValue179*vec3(.30,.24,.15)', 'vec3(.18,.175,.125)+bankValue179*vec3(.28,.30,.25)')
      .replace('mix(vec3(edgeLuma180),edgeSoilColor180,.38)*vec3(.45,.48,.44)', 'mix(vec3(edgeLuma180),edgeSoilColor180,.16)*vec3(.53,.55,.47)')
      .replace('vec3(.045,.050,.037),edge180.b', 'vec3(.065,.079,.052),edge180.b');
  };
  material.customProgramCacheKey = () => oldKey + '/verdant184-ground-v2';
  material.needsUpdate = true;
}
const verdantStoneGradeBase184 = arenaStoneGrade179;
arenaStoneGrade179 = function (shader) {
  verdantStoneGradeBase184.apply(this, arguments);
  if (!verdantActive184()) return;
  // The existing sanctuary mask runs after this statement and retains both bases.
  const anchor = 'diffuseColor.rgb*=mix(vec3(value180),paving180,.70)*vec3(.46,.49,.51)*wear180;';
  if (!shader.fragmentShader.includes(anchor)) throw Error('Verdant184 paving contract changed');
  shader.fragmentShader = shader.fragmentShader
    .replace('pavingWorld180/14.4', 'pavingWorld180/28.0')
    .replace(anchor, 'diffuseColor.rgb=mix(vec3(value180),paving180,.95)*vec3(.55,.58,.62)*wear180;');
};
const verdantStoneMeshBase184 = arenaStoneMesh179;
arenaStoneMesh179 = function () {
  const mesh = verdantStoneMeshBase184.apply(this, arguments);
  if (mesh && verdantActive184()) {
    mesh.material.customProgramCacheKey = () => 'verdant184-sanctuary-paving-v2';
    mesh.material.userData.verdantPaving184 = true;
  }
  return mesh;
};
const verdantBuildBase184 = buildArena160;
buildArena160 = function () {
  const result = verdantBuildBase184.apply(this, arguments);
  if (!verdantActive184()) return result;
  const root = mapDecor.getObjectByName('卡西米尔竞技场 / stadium');
  if (!root) return result;
  const floor = root.getObjectByName('Arena / hand-painted ground');
  if (floor) floor.material.color.setRGB(.94, 1, .96);
  const outer = root.getObjectByName('Arena / outer terrain');
  if (outer) outer.material.color.setRGB(.79, .84, .78);
  root.traverse(mesh => {
    if (mesh.isMesh) for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (material?.map === VERDANT184.mossTexture ||
          mesh.name === 'Arena / sparse turf and soil transition' ||
          /bank|shore/i.test(mesh.name) || material?.userData.artExterior180) verdantGroundMaterial184(material);
    }
  });
  root.userData.verdant184 = { version: 1, profile: MAP_ART184.active, newFloorMeshes: 0,
    newSurfaceTextures: VERDANT184.textures.size, authoritativeGeometryUnchanged: true };
  buildArena160.mini = null;
  if (typeof TACTICAL163 !== 'undefined') TACTICAL163.base = null;
  return result;
};
const verdantMiniBase184 = arenaFloorCanvas160;
arenaFloorCanvas160 = function (map, size = 1024) {
  const old = verdantMiniBase184.apply(this, arguments);
  if (!verdantActive184()) return old;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const c = canvas.getContext('2d'), H = map.halfX, k = size / (H * 2), px = v => (v + H) * k;
  const path = ps => { c.beginPath(); ps.forEach((p,i)=>i?c.lineTo(px(p.x),px(p.z)):c.moveTo(px(p.x),px(p.z)));c.closePath(); };
  const poly = (ps,color) => { path(ps);c.fillStyle=color;c.fill(); };
  c.fillStyle = map.layout185 ? '#697985' : '#5d7550'; c.fillRect(0,0,size,size);
  for (const surface of map.surfaces28 || []) if (surface.kind !== 'base') {
    poly(arenaOutline161(surface.points),surface.kind === 'river' ? '#589b9c' : '#bac5cc');
  }
  if (map.paving28?.enabled !== false) for (const tile of [...(map.paving28?.underlay || []),...(map.paving28?.tiles || [])]) {
    poly(tile.p.map(p=>({x:p[0],z:p[1]})),tile.c % 3 === 0 ? '#aebac2' : '#c2c9cd');
  }
  for (const brush of map.brushes || []) if (brush.points28) poly(arenaOutline161(brush.points28,.4),'#345d43');
  // Exact legacy sanctuary pixels are retained, including fountain and core inlays.
  for (const base of map.surfaces28 || []) if (base.kind === 'base') {
    c.save(); path(base.points); c.clip(); c.drawImage(old,0,0); c.restore();
  }
  return canvas;
};
// VERDANT184_TERRAIN_END
