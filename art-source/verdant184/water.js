// VERDANT184_WATER_BEGIN
// Presentation only: reuse the current river meshes and their exact outlines.
// Both channels share a baked depth field; animation changes one time uniform.
const VERDANT_WATER184 = {
  cache: new Map(), time: { value: 0 }, frame: -1, maskBuilds: 0,
  maxDepth: 12, palette: {
    // Scene sunlight is strong. These are albedos, not final screen colours.
    shallow: '#456e5c', middle: '#335f5a', deep: '#234b4f',
    foam: '#b0c2b5', silt: '#3e5540', sky: '#597f7a'
  }
};
window.VERDANT_WATER184 = VERDANT_WATER184;

function verdantNoiseHash184(x, z, period) {
  let n = Math.imul(x & (period - 1), 374761393) ^
    Math.imul(z & (period - 1), 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function verdantNoise184(u, v, period) {
  const x = u * period, z = v * period, ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const a = fx * fx * (3 - 2 * fx), b = fz * fz * (3 - 2 * fz);
  const n00 = verdantNoiseHash184(ix, iz, period), n10 = verdantNoiseHash184(ix + 1, iz, period);
  const n01 = verdantNoiseHash184(ix, iz + 1, period), n11 = verdantNoiseHash184(ix + 1, iz + 1, period);
  return (n00 + (n10 - n00) * a) * (1 - b) + (n01 + (n11 - n01) * a) * b;
}

function verdantRefraction184(u, v) {
  // Periodic scalar noise lives in the depth field's formerly unused blue
  // channel. It adds neither a texture nor per-frame CPU noise generation.
  return verdantNoise184(u, v, 64) * .76 + verdantNoise184(u, v, 128) * .24;
}

function verdantDistance184(inside, side, halfX, halfZ) {
  const distance = new Float32Array(side * side);
  const dx = halfX * 2 / side, dz = halfZ * 2 / side, diagonal = Math.hypot(dx, dz);
  for (let z = 0; z < side; z++) for (let x = 0; x < side; x++) {
    const i = z * side + x;
    distance[i] = !inside[i] ? 0 :
      x === 0 || x === side - 1 || z === 0 || z === side - 1 ? Math.min(dx, dz) * .5 : 1e6;
  }
  for (let z = 0; z < side; z++) for (let x = 0; x < side; x++) {
    const i = z * side + x;
    if (!inside[i]) continue;
    let d = distance[i];
    if (x) d = Math.min(d, distance[i - 1] + dx);
    if (z) {
      d = Math.min(d, distance[i - side] + dz);
      if (x) d = Math.min(d, distance[i - side - 1] + diagonal);
      if (x + 1 < side) d = Math.min(d, distance[i - side + 1] + diagonal);
    }
    distance[i] = d;
  }
  for (let z = side - 1; z >= 0; z--) for (let x = side - 1; x >= 0; x--) {
    const i = z * side + x;
    if (!inside[i]) continue;
    let d = distance[i];
    if (x + 1 < side) d = Math.min(d, distance[i + 1] + dx);
    if (z + 1 < side) {
      d = Math.min(d, distance[i + side] + dz);
      if (x) d = Math.min(d, distance[i + side - 1] + diagonal);
      if (x + 1 < side) d = Math.min(d, distance[i + side + 1] + diagonal);
    }
    distance[i] = d;
  }
  return distance;
}

function verdantWaterTrim184() {
  // A rebuild retires geometries before it requests the next map. Keep only two
  // unused map masks; never evict a field still referenced by a rendered river.
  const idle = [...VERDANT_WATER184.cache.values()].filter(entry => entry.users === 0);
  while (idle.length > 2) {
    const entry = idle.shift();
    VERDANT_WATER184.cache.delete(entry.key); entry.texture.dispose();
  }
}

function verdantWaterField184(map) {
  const mobile = typeof MOBILE_BOOT177 !== 'undefined' ? !!MOBILE_BOOT177 : false;
  const size = mobile ? 512 : 1024, halfX = map.halfX, halfZ = map.halfZ || halfX;
  const rivers = (map.surfaces28 || []).filter(surface => surface.kind === 'river');
  const brushes = (map.brushes || []).map(brush => brush.points28?.length ? brush.points28 :
    Array.from({ length: 24 }, (_, i) => BRUSH9.edge(brush, i * Math.PI / 12)));
  const key = JSON.stringify([map.id, size, halfX, halfZ, rivers.map(s => s.points), brushes]);
  const cached = VERDANT_WATER184.cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const px = x => (x + halfX) * size / (2 * halfX);
  const pz = z => (z + halfZ) * size / (2 * halfZ);
  const polygon = points => {
    ctx.beginPath();
    points.forEach((p, i) => i ? ctx.lineTo(px(p.x), pz(p.z)) : ctx.moveTo(px(p.x), pz(p.z)));
    ctx.closePath(); ctx.fill();
  };
  ctx.fillStyle = '#fff';
  // Draw the union. Overlapping river polygons must not introduce an inland
  // foam seam or an artificial shallow strip through a dragon pit.
  for (const river of rivers) polygon(arenaRiverOutline162(river.points));
  const pixels = ctx.getImageData(0, 0, size, size).data;
  const inside = new Uint8Array(size * size);
  for (let i = 0; i < inside.length; i++) inside[i] = pixels[i * 4 + 3] > 127 ? 1 : 0;
  const distance = verdantDistance184(inside, size, halfX, halfZ);
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#fff';
  for (const points of brushes) polygon(points);
  const reed = ctx.getImageData(0, 0, size, size).data;
  const data = new Uint8Array(size * size * 4);
  let waterPixels = 0;
  for (let i = 0; i < inside.length; i++) {
    data[i * 4] = Math.round(Math.min(1, distance[i] / VERDANT_WATER184.maxDepth) * 255);
    data[i * 4 + 1] = inside[i] ? reed[i * 4 + 3] : 0;
    data[i * 4 + 2] = Math.round(verdantRefraction184((i % size) / size, Math.floor(i / size) / size) * 255);
    data[i * 4 + 3] = inside[i] ? 255 : 0;
    waterPixels += inside[i];
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = 'Verdant184 / shared river depth, reedbed and refraction field';
  texture.flipY = false; texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.userData.heroShared179 = texture.userData.artShared180 = true;
  texture.userData.mapArt184 = true; texture.needsUpdate = true;
  const entry = { key, texture, size, half: new THREE.Vector2(halfX, halfZ), users: 0,
    riverCount: rivers.length, waterPixels, maskBytes: data.byteLength };
  VERDANT_WATER184.cache.set(key, entry); VERDANT_WATER184.maskBuilds++;
  verdantWaterTrim184();
  return entry;
}

function verdantWaterMaterial184(paintedMap, field) {
  const material = new THREE.MeshStandardMaterial({
    map: paintedMap, color: 0xffffff, roughness: .86, metalness: 0,
    side: THREE.DoubleSide, transparent: false, opacity: 1
  });
  material.name = 'Verdant184 / clear jade shallows';
  material.userData.mapArt184 = 'water';
  const colors = {};
  for (const [key, value] of Object.entries(VERDANT_WATER184.palette)) colors[key] = sRGB(value);
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      verdantWaterTime184: VERDANT_WATER184.time,
      verdantDepth184: { value: field.texture }, verdantHalf184: { value: field.half },
      verdantShallow184: { value: colors.shallow }, verdantMiddle184: { value: colors.middle },
      verdantDeep184: { value: colors.deep }, verdantFoam184: { value: colors.foam },
      verdantSilt184: { value: colors.silt }, verdantSky184: { value: colors.sky }
    });
    shader.vertexShader = shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying vec2 verdantWaterWorld184;')
      .replace('#include <begin_vertex>',
        '#include <begin_vertex>\nverdantWaterWorld184=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 verdantWaterWorld184;
uniform sampler2D verdantDepth184;
uniform vec2 verdantHalf184;
uniform float verdantWaterTime184;
uniform vec3 verdantShallow184,verdantMiddle184,verdantDeep184,verdantFoam184,verdantSilt184,verdantSky184;`)
      .replace('#include <map_fragment>', `
vec2 waterUV184=(verdantWaterWorld184+verdantHalf184)/(2.0*verdantHalf184);
vec2 waterField184=texture2D(verdantDepth184,waterUV184).rg;
float waterDistance184=waterField184.r*12.0;
float waterBroad184=.5+.5*cos(verdantWaterWorld184.x*.062-verdantWaterWorld184.y*.045);
float waterDepth184=smoothstep(.35,7.8,waterDistance184);
vec3 waterColor184=mix(verdantShallow184,verdantMiddle184,smoothstep(.04,1.55,waterDistance184));
waterColor184=mix(waterColor184,verdantDeep184,waterDepth184*(.24+.32*waterBroad184));
// Retain the original painted bed, reeds and reflected fragments at low contrast.
vec3 waterPaint184=texture2D(map,vUv).rgb;
float waterPaintValue184=dot(waterPaint184,vec3(.2126,.7152,.0722));
waterColor184*=.98+clamp((waterPaintValue184-.13)*.24,-.025,.025);
waterColor184=mix(waterColor184,verdantSilt184,waterField184.g*.67);
// Two slow, differently oriented reads of the same baked noise create small
// broken refraction curves instead of long, parallel sine-wave stripes.
vec2 waterDrift184=vec2(verdantWaterTime184*.00025,-verdantWaterTime184*.00018);
vec2 waterNoiseUvB184=mat2(.75471,-.65606,.65606,.75471)*waterUV184*1.31-waterDrift184*.71+vec2(.27,.43);
// Keep shoreline fragmentation at its previous scale. Only the inner
// refraction field becomes 2.75 times finer, with half the colour contrast.
float waterShoreNoise184=texture2D(verdantDepth184,fract(waterNoiseUvB184)).b;
float waterNoiseA184=texture2D(verdantDepth184,fract((waterUV184*1.7+waterDrift184)*2.75)).b;
float waterNoiseB184=texture2D(verdantDepth184,fract(waterNoiseUvB184*2.75)).b;
float waterCurveA184=1.0-smoothstep(.012,.052,abs(waterNoiseA184-.49));
float waterCurveB184=1.0-smoothstep(.014,.048,abs(waterNoiseB184-.54));
float waterRefraction184=waterCurveA184*smoothstep(.44,.67,waterNoiseB184)*.026+
  waterCurveB184*smoothstep(.51,.73,waterNoiseA184)*.012;
waterColor184*=.9825+.035*waterNoiseA184;
waterColor184=mix(waterColor184,verdantFoam184,waterRefraction184*(1.0-waterField184.g)*(.68+.32*(1.0-waterDepth184)));
// Bright foam is confined to a thin broken water-side line. The broader
// shallows remain muted green, never an uninterrupted white shoreline.
float waterFoam184=(1.0-smoothstep(.04,.36,waterDistance184))*smoothstep(.51,.68,waterShoreNoise184)*.24;
waterColor184=mix(waterColor184,verdantFoam184,waterFoam184);
diffuseColor.rgb*=waterColor184;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=normalize(normal+vec3((waterNoiseA184-.5)*.018,(waterNoiseB184-.5)*.012,0.0));`)
      .replace('#include <output_fragment>', `
float waterSky184=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),3.0);
outgoingLight=mix(outgoingLight,verdantSky184,waterSky184*.016);
#include <output_fragment>`);
    material.userData.shader184 = shader;
  };
  material.customProgramCacheKey = () => 'verdant184-jade-water-fine-refraction-v3';
  return material;
}

const verdantWaterBase184 = arenaWater161;
arenaWater161 = function (root, surface) {
  const result = verdantWaterBase184.apply(this, arguments);
  if (!window.MAP_ART184?.isNew()) return result;
  const mesh = root.children[root.children.length - 1];
  if (!mesh?.isMesh || mesh.name !== 'River / painted depth and slow current') {
    throw Error('Verdant184: original river mesh contract changed');
  }
  const field = verdantWaterField184(MAP), previous = mesh.material;
  const material = verdantWaterMaterial184(previous.map, field);
  material.depthWrite = previous.depthWrite; material.depthTest = previous.depthTest;
  material.polygonOffset = previous.polygonOffset;
  material.polygonOffsetFactor = previous.polygonOffsetFactor;
  material.polygonOffsetUnits = previous.polygonOffsetUnits;
  mesh.material = material; previous.map = null; previous.dispose();
  mesh.castShadow = mesh.receiveShadow = false;
  mesh.userData.verdantWater184 = true;
  field.users++;
  const release = () => {
    mesh.geometry.removeEventListener('dispose', release);
    field.users = Math.max(0, field.users - 1); verdantWaterTrim184();
  };
  mesh.geometry.addEventListener('dispose', release);
  mesh.onBeforeRender = () => {
    const frame = renderer.info.render.frame;
    if (VERDANT_WATER184.frame !== frame) {
      VERDANT_WATER184.frame = frame;
      VERDANT_WATER184.time.value = performance.now() * .001;
    }
  };
  const audit = root.userData.water184 ||= {
    profile: 'verdant184', surfaces: 0, sharedMask: field.texture.uuid,
    maskSize: field.size, maskBytes: field.maskBytes, addedMeshes: 0,
    transparentPasses: 0, topologyUnchanged: true, perFramePolygonQueries: 0
  };
  audit.surfaces++;
  return result;
};
// VERDANT184_WATER_END
