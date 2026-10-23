// SANCTUARY183_BEGIN
// White-stone highgrounds. Rendering follows authoritative map walls, including
// the four side-gap seals authored by tools/close-sanctuary-gaps.cjs.
// This file is inserted before initClient23 by tools/apply-sanctuary.cjs.
const SANCTUARY183 = {
  ready: false, promise: null, atlas: null, slab: null, medallion: null,
  canvas: null, cacheKey: '', atlasSide: 1024, extent: 100, origin: -132,
  contourCache: new Map(), trim: null,
  assets: { slab: '__SANCTUARY_SLAB__', medallion: '__SANCTUARY_MEDALLION__', trim: '__SANCTUARY_TRIM__' }
};

const SANCTUARY_FLOOR_GLSL183 = `
  uniform sampler2D sanctuaryAtlas183;
  uniform sampler2D sanctuarySlab183;
  uniform float sanctuaryAtlasTexel183;
  uniform float sanctuaryOrigin183;
  vec4 sanctuaryFloorAlbedo183(vec2 world183) {
    float sanctuaryTeam183=step(0.0,world183.x+world183.y);
    vec2 sanctuaryCanonical183=world183*mix(1.0,-1.0,sanctuaryTeam183);
    vec2 sanctuaryLocal183=(sanctuaryCanonical183+sanctuaryOrigin183)/100.0;
    float sanctuaryInside183=step(0.0,sanctuaryLocal183.x)*step(sanctuaryLocal183.x,1.0)*step(0.0,sanctuaryLocal183.y)*step(sanctuaryLocal183.y,1.0);
    if(sanctuaryInside183<.5) return vec4(0.0);
    vec2 sanctuaryClamped183=clamp(sanctuaryLocal183,vec2(sanctuaryAtlasTexel183*.5),vec2(1.0-sanctuaryAtlasTexel183*.5));
    vec2 sanctuaryUV183=vec2((sanctuaryClamped183.x+sanctuaryTeam183)*.5,1.0-sanctuaryClamped183.y);
    vec4 sanctuaryArt183=texture2D(sanctuaryAtlas183,sanctuaryUV183);
    sanctuaryArt183.a*=sanctuaryInside183;
    if(sanctuaryArt183.a<=.001) return vec4(0.0);
    vec2 sanctuaryTileUV183=mat2(.70710678,-.70710678,.70710678,.70710678)*world183/13.0;
    vec3 sanctuarySlabColor183=texture2D(sanctuarySlab183,sanctuaryTileUV183).rgb;
    float sanctuaryStoneDetail183=clamp((dot(sanctuarySlabColor183,vec3(.2126,.7152,.0722))-.82)*.16,-.10,.025);
    vec3 sanctuaryRaw183=clamp(sanctuaryArt183.rgb*(1.0+sanctuaryStoneDetail183),0.0,1.0);
    float sanctuaryLuminance183=dot(sanctuaryRaw183,vec3(.2126,.7152,.0722));
    vec3 sanctuaryNeutral183=mix(vec3(sanctuaryLuminance183),sanctuaryRaw183,.86);
    return vec4(pow(sanctuaryNeutral183,vec3(2.2))*vec3(.82,.88,.98),sanctuaryArt183.a);
  }
`;

function sanctuaryFloorShader183(shader, world, weight, anchor) {
  shader.uniforms.sanctuaryAtlas183 = { value: SANCTUARY183.atlas };
  shader.uniforms.sanctuarySlab183 = { value: SANCTUARY183.slab };
  shader.uniforms.sanctuaryAtlasTexel183 = { value: 1 / SANCTUARY183.atlasSide };
  shader.uniforms.sanctuaryOrigin183 = { value: MAP.layout185 ? 151.2 : 132 };
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + SANCTUARY_FLOOR_GLSL183);
  if (!shader.fragmentShader.includes(anchor)) throw Error('Sanctuary183: material shader anchor changed');
  shader.fragmentShader = shader.fragmentShader.replace(anchor, anchor + `
    float sanctuaryWeight183=${weight};
    if(sanctuaryWeight183>0.0) {
      vec4 sanctuaryAlbedo183=sanctuaryFloorAlbedo183(${world});
      diffuseColor.rgb=mix(diffuseColor.rgb,sanctuaryAlbedo183.rgb,sanctuaryAlbedo183.a*sanctuaryWeight183);
    }
  `);
}

function sanctuaryTexture183(canvas, name, repeat = false) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.name = 'Sanctuary183 / ' + name;
  texture.encoding = THREE.sRGBEncoding;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.wrapS = texture.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  texture.userData.heroShared179 = true;
  texture.userData.artShared180 = true;
  ARENA_HERO179.tiles.set('sanctuary183/' + name, texture);
  return texture;
}

const sanctuaryLoadBase183 = loadMapArt15;
loadMapArt15 = async function () {
  await sanctuaryLoadBase183.apply(this, arguments);
  if (!SANCTUARY183.promise) SANCTUARY183.promise = (async () => {
    const images = await Promise.all([
      loadImage(SANCTUARY183.assets.slab), loadImage(SANCTUARY183.assets.trim)
    ]);
    const downsample = image => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1024;
      canvas.getContext('2d').drawImage(image, 0, 0, 1024, 1024);
      return canvas;
    };
    SANCTUARY183.slab = sanctuaryTexture183(downsample(images[0]), 'limestone', true);
    SANCTUARY183.trim = sanctuaryTexture183(downsample(images[1]), 'cathedral-trim', true);
    // Keep the prior mobile atlas budget; the desktop camera gets sharper inlays.
    const mobileAtlas = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 680;
    SANCTUARY183.atlasSide = mobileAtlas || renderer.capabilities.maxTextureSize < 4096 ? 1024 : 2048;
    SANCTUARY183.canvas = document.createElement('canvas');
    SANCTUARY183.canvas.width = SANCTUARY183.atlasSide * 2;
    SANCTUARY183.canvas.height = SANCTUARY183.atlasSide;
    SANCTUARY183.atlas = sanctuaryTexture183(SANCTUARY183.canvas, 'courtyard-atlas');
    SANCTUARY183.ready = true;
  })().catch(error => {
    SANCTUARY183.promise = null;
    SANCTUARY183.ready = false;
    throw error;
  });
  await SANCTUARY183.promise;
};

function sanctuaryPaint183(map) {
  if (!SANCTUARY183.ready || !map.arena160) return false;
  const surfaces = (map.surfaces28 || []).filter(surface => surface.kind === 'base');
  if (surfaces.length !== 2) return false;
  const bases = [map.allyBase, map.enemyBase];
  const towers = [map.towersA, map.towersE];
  const key = JSON.stringify({
    style: 'cathedral-floor183-grey-inlays-v2', surfaces, bases,
    towers: towers.map(list => list.filter(t => t.tier28 === 'inhibitor'))
  });
  if (key === SANCTUARY183.cacheKey) return true;
  const canvas = SANCTUARY183.canvas, ctx = canvas.getContext('2d');
  const side = SANCTUARY183.atlasSide, k = side / SANCTUARY183.extent;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const path = (points, close = true) => {
    ctx.beginPath();
    points.forEach((point, i) => i ? ctx.lineTo(point.x, point.z) : ctx.moveTo(point.x, point.z));
    if (close) ctx.closePath();
  };
  const stroke = (points, width, color, close = true) => {
    path(points, close); ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.stroke();
  };
  const ring = (x, z, r, width, color) => {
    ctx.beginPath(); ctx.arc(x, z, r, 0, Math.PI * 2);
    ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
  };
  const star = (x, z, r, rotation, color, center = '#edf1f4') => {
    ctx.save(); ctx.translate(x, z); ctx.rotate(rotation);
    // Four long points, concave intermediate corners: legible from a normal
    // battle camera, unlike a busy eight-point compass or tiny random scratches.
    path([{ x: 0, z: -r }, { x: r * .18, z: -r * .18 },
      { x: r, z: 0 }, { x: r * .18, z: r * .18 },
      { x: 0, z: r }, { x: -r * .18, z: r * .18 },
      { x: -r, z: 0 }, { x: -r * .18, z: -r * .18 }]);
    ctx.fillStyle = color; ctx.fill();
    path([{ x: 0, z: -r * .21 }, { x: r * .21, z: 0 },
      { x: 0, z: r * .21 }, { x: -r * .21, z: 0 }]);
    ctx.fillStyle = center; ctx.fill(); ctx.restore();
  };
  const wing = (x, z, scale, rotation, color) => {
    ctx.save(); ctx.translate(x, z); ctx.rotate(rotation); ctx.scale(scale, scale);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(.85, -.10, 1.48, -.77, 1.70, -1.66);
    ctx.bezierCurveTo(1.05, -1.49, .27, -1.08, 0, 0);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    // An unfilled stone incision splits the leaf, rather than a second dark line.
    ctx.beginPath(); ctx.moveTo(.28, -.28); ctx.quadraticCurveTo(.89, -.65, 1.35, -1.27);
    ctx.strokeStyle = '#e9eef2'; ctx.lineWidth = .13; ctx.stroke(); ctx.restore();
  };
  for (let team = 0; team < 2; team++) {
    const sign = team === 0 ? 1 : -1;
    const surface = surfaces.find(s => s.points.reduce((sum, p) => sum + p.x + p.z, 0) * sign < 0);
    if (!surface) continue;
    const canonical = p => ({ x: p.x * sign, z: p.z * sign });
    const points = surface.points.map(canonical), core = canonical(bases[team]);
    const navy = '#526e9b', paleBlue = '#b1bfd0', gold = '#b4a17b';
    // Both courts share white/blue stone. Only small metal bearings have a team
    // tint; no broad red floor, saturated paint field or change of floor value.
    const teamMetal = team === 0 ? '#7f9cb3' : '#ad8f82';
    ctx.save();
    ctx.beginPath(); ctx.rect(team * side, 0, side, side); ctx.clip();
    ctx.translate(team * side - SANCTUARY183.origin * k, -SANCTUARY183.origin * k);
    ctx.scale(k, k);
    path(points); ctx.clip();

    // White limestone panels with grey stone ribbons, baked once into the atlas.
    // Broad, low-contrast courses remain legible without adding scene meshes.
    const field = ctx.createLinearGradient(-132, -132, -45, -45);
    field.addColorStop(0, '#e2e7eb'); field.addColorStop(.52, '#e9edef');
    field.addColorStop(1, '#e1e7eb');
    ctx.fillStyle = field; ctx.fillRect(-132, -132, 100, 100);

    ctx.save(); ctx.translate(core.x, core.z); ctx.rotate(Math.PI / 4);
    const stoneTones = ['#e7ebee', '#e1e6ea', '#e9edef', '#e4e8eb'];
    for (let row = -16; row <= 16; row++) {
      for (let col = -12; col <= 12; col++) {
        const x = col * 8 + (row % 2 ? 4 : 0), z = row * 5.5;
        ctx.fillStyle = stoneTones[((row * 3 + col) % 4 + 4) % 4];
        ctx.fillRect(x + .045, z + .045, 7.91, 5.41);
      }
    }
    // Paired grey courses divide the open court into architectural bays.
    // The blue three-lane axes below retain visual priority over these inlays.
    for (let i = -9; i <= 9; i++) {
      const z = i * 16.5;
      ctx.fillStyle = '#c7ced4'; ctx.fillRect(-110, z - .70, 220, 1.40);
      ctx.fillStyle = '#adb8c1'; ctx.fillRect(-110, z - .29, 220, .58);
      ctx.fillStyle = '#dce2e7';
      ctx.fillRect(-110, z - .59, 220, .12);
      ctx.fillRect(-110, z + .47, 220, .12);
      for (let x = -108; x <= 108; x += 8) {
        ctx.fillStyle = '#939faa'; ctx.fillRect(x - .035, z - .29, .07, .58);
      }
    }
    for (let x = -96; x <= 96; x += 32) {
      ctx.fillStyle = '#bbc5cd'; ctx.fillRect(x - .19, -110, .38, 220);
      ctx.fillStyle = '#d2dae0';
      ctx.fillRect(x - .39, -110, .09, 220);
      ctx.fillRect(x + .30, -110, .09, 220);
    }
    ctx.restore();

    const gates = towers[team].filter(t => t.tier28 === 'inhibitor');
    for (const tower of gates) {
      const q = canonical(tower), dx = q.x - core.x, dz = q.z - core.z;
      const length = Math.hypot(dx, dz);
      if (length < .01) continue;
      const ux = dx / length, uz = dz / length, nx = -uz, nz = ux;
      const angle = Math.atan2(dz, dx);
      const line = (offset, width, color, from = 5.3, to = length + 12) => {
        stroke([{ x: core.x + ux * from + nx * offset, z: core.z + uz * from + nz * offset },
          { x: core.x + ux * to + nx * offset, z: core.z + uz * to + nz * offset }], width, color, false);
      };
      // An eight-unit nave remains empty and readable for character silhouettes.
      // Long crisp blue cuts and a restrained gold inner wire give the court
      // architectural scale without outlining every paving slab in black.
      line(0, 9.2, '#c5cfd8'); line(0, 8.68, '#e8edef');
      for (const offset of [-4.28, 4.28]) line(offset, .27, navy);
      for (const offset of [-3.94, 3.94]) line(offset, .075, gold);
      for (const offset of [-4.66, 4.66]) line(offset, .12, paleBlue);
      // Quiet transverse stone joints prevent the broad central aisle from
      // reading as a featureless luminous strip between its blue borders.
      for (let d = 15; d < length - 6; d += 6.5) {
        stroke([{ x: core.x + ux * d - nx * 3.8, z: core.z + uz * d - nz * 3.8 },
          { x: core.x + ux * d + nx * 3.8, z: core.z + uz * d + nz * 3.8 }], .15, '#b9c4cd', false);
      }

      // A clean polygonal dais around each tower. Ornament stays by the tower
      // and at the entrance, not under every fight in the open white field.
      ctx.save(); ctx.translate(q.x, q.z); ctx.rotate(angle);
      path([{x:-5.7,z:-3.9},{x:-3.9,z:-5.7},{x:3.9,z:-5.7},{x:5.7,z:-3.9},
        {x:5.7,z:3.9},{x:3.9,z:5.7},{x:-3.9,z:5.7},{x:-5.7,z:3.9}]);
      ctx.fillStyle = '#e5ebf0'; ctx.fill();
      ctx.strokeStyle = '#9cacbf'; ctx.lineWidth = .14; ctx.stroke();
      ring(0, 0, 4.68, .20, '#6c84a7');
      ring(0, 0, 4.32, .075, gold);
      for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        star(Math.cos(a) * 5.1, Math.sin(a) * 5.1, .78, a, navy);
      }
      // One pair of leaf/wing inlays at the rear of the tower setting.
      wing(-3.8, -4.7, .78, Math.PI * .72, '#98abc4');
      wing(-3.8, 4.7, .78, Math.PI * .28, '#98abc4');
      // Perpendicular threshold is only painted paving, never a physical step.
      ctx.fillStyle = '#c6d3df'; ctx.fillRect(7.7, -4.9, .64, 9.8);
      ctx.fillStyle = navy; ctx.fillRect(7.85, -4.9, .12, 9.8);
      ctx.fillStyle = gold; ctx.fillRect(8.29, -4.9, .075, 9.8);
      star(10.8, 0, 1.42, Math.PI / 4, '#6d88ad');
      ctx.restore();
    }

    // Core court: white stone first, a restrained four-point radial setting
    // second. The former 34-unit grey medallion is deliberately not reproduced.
    ctx.beginPath(); ctx.arc(core.x, core.z, 13.35, 0, Math.PI * 2);
    ctx.fillStyle = '#edf1f3'; ctx.fill();
    ring(core.x, core.z, 13.10, .26, '#728bab');
    ring(core.x, core.z, 12.62, .085, gold);
    ring(core.x, core.z, 11.90, .12, '#bfccd8');
    star(core.x, core.z, 9.8, Math.PI / 4, '#c2cddb');
    star(core.x, core.z, 6.4, Math.PI / 4, '#edf1f3');
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      const x = core.x + Math.cos(a) * 12.95, z = core.z + Math.sin(a) * 12.95;
      star(x, z, 1.15, a + Math.PI / 4, navy);
    }
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + i * Math.PI / 4;
      ctx.save(); ctx.translate(core.x + Math.cos(a) * 13.55, core.z + Math.sin(a) * 13.55);
      ctx.rotate(a); ctx.fillStyle = teamMetal; ctx.fillRect(-.17, -.48, .34, .96); ctx.restore();
    }

    // A fine blue dressed-stone border binds the court to the colonnades.
    // Exact existing polygon clipping above keeps the lane mouths and navigation.
    const outline = arenaOutline161(points, .62);
    stroke(outline, 2.00, '#869bb6');
    stroke(outline, 1.50, '#e7edf1');
    stroke(outline, .20, '#506d9b');
    if (typeof arenaInset161 === 'function') {
      const inner = arenaInset161(outline, 1.10);
      if (inner.length >= 3 && inner.every(p => Number.isFinite(p.x) && Number.isFinite(p.z) && Arena160.inside(p, points))) {
        stroke(inner, .075, '#b4a17b');
      }
    }
    ctx.restore();
  }
  SANCTUARY183.cacheKey = key;
  SANCTUARY183.atlas.needsUpdate = true;
  return true;
}


const sanctuaryStoneGradeBase183 = arenaStoneGrade179;
arenaStoneGrade179 = function (shader) {
  sanctuaryStoneGradeBase183.apply(this, arguments);
  if (!SANCTUARY183.ready || !MAP.arena160) return;
  const marker = 'diffuseColor.rgb*=mix(vec3(value180),paving180,.70)*vec3(.46,.49,.51)*wear180;';
  sanctuaryFloorShader183(shader, 'pavingWorld180', '1.0', marker);
};
const sanctuaryStoneMeshBase183 = arenaStoneMesh179;
arenaStoneMesh179 = function () {
  const mesh = sanctuaryStoneMeshBase183.apply(this, arguments);
  if (mesh && SANCTUARY183.ready && MAP.arena160) {
    mesh.material.customProgramCacheKey = () => 'sanctuary183-paving-v3';
    mesh.material.userData.sanctuary183 = true;
  }
  return mesh;
};

// Fountain surfaces and the thin core pavement skirt have separate cache keys.
// These ground-only overrides are separate from the Sentinel tower and Sanctum core renderers.
const sanctuaryFacilityMaterialBase183 = heroMaterial179;
heroMaterial179 = function (key, team = 'A', facility = '') {
  const base = sanctuaryFacilityMaterialBase183.apply(this, arguments);
  // The old core model includes a thin octagonal pavement skirt. Match that
  // near-ground top face to the plaza; keep every upper core surface original.
  if (facility === 'core' && key === 'stone' && SANCTUARY183.ready) {
    const coreKey = 'sanctuary183/core-ground-only';
    if (ARENA_HERO179.materials.has(coreKey)) return ARENA_HERO179.materials.get(coreKey);
    const material = base.clone();
    material.name = 'Sanctuary183 / core ground skirt';
    material.userData.heroShared179 = true;
    material.onBeforeCompile = shader => {
      base.onBeforeCompile(shader);
      const varyings = '\nvarying vec3 sanctuaryCoreWorld183;varying float sanctuaryCoreHeight183;varying float sanctuaryCoreNormal183;';
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>' + varyings)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nsanctuaryCoreWorld183=(modelMatrix*vec4(transformed,1.0)).xyz;sanctuaryCoreHeight183=position.y;sanctuaryCoreNormal183=normal.y;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>' + varyings);
      sanctuaryFloorShader183(shader, 'sanctuaryCoreWorld183.xz', '(1.0-smoothstep(.06,.14,sanctuaryCoreHeight183))*step(.8,sanctuaryCoreNormal183)', '#include <map_fragment>');
    };
    material.customProgramCacheKey = () => 'sanctuary183-core-ground-only-v1';
    ARENA_HERO179.materials.set(coreKey, material);
    return material;
  }
  if (facility !== 'fountain179' || !['stone', 'trim'].includes(key)) return base;
  const cacheKey = 'sanctuary183/fountain/' + key;
  if (ARENA_HERO179.materials.has(cacheKey)) return ARENA_HERO179.materials.get(cacheKey);
  const material = base.clone();
  material.name = 'Sanctuary183 / fountain ' + key;
  material.color = sRGB(key === 'stone' ? '#e8edf2' : '#dfe3e3');
  material.onBeforeCompile = shader => {
    base.onBeforeCompile(shader);
    const anchor = '#include <map_fragment>';
    shader.fragmentShader = shader.fragmentShader.replace(anchor, anchor + '\nfloat sanctuaryDeckLight183=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(vec3(sanctuaryDeckLight183),diffuseColor.rgb,.22)*vec3(.96,1.02,1.12);');
  };
  material.customProgramCacheKey = () => 'sanctuary183-fountain-white-v2';
  material.userData.heroShared179 = true;
  ARENA_HERO179.materials.set(cacheKey, material);
  return material;
};

const sanctuaryFloorCanvasBase183 = arenaFloorCanvas160;
arenaFloorCanvas160 = function (map, size = 1024) {
  const canvas = sanctuaryFloorCanvasBase183.apply(this, arguments);
  if (!sanctuaryPaint183(map)) return canvas;
  const ctx = canvas.getContext('2d'), k = size / (2 * map.halfX);
  ctx.save(); ctx.translate(map.halfX * k, map.halfZ * k); ctx.scale(k, k);
  for (let team = 0; team < 2; team++) {
    ctx.save(); if (team) ctx.scale(-1, -1);
    const side = SANCTUARY183.atlasSide;
    const origin = map.layout185 ? -151.2 : -132;
    ctx.drawImage(SANCTUARY183.canvas, team * side, 0, side, side, origin, origin, 100, 100);
    ctx.restore();
  }
  ctx.restore();
  return canvas;
};

// Highground terrain islands become architectural colonnades. The continuous
// plinth retains the complete visible solid footprint, including between pillars.
function sanctuaryEdgeDistance183(p, points) {
  let distance = Infinity;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    distance = Math.min(distance, Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t));
  }
  return distance;
}

function sanctuaryColumnIsland183(w) {
  if (!SANCTUARY183.ready || !MAP.arena160 || !w.points?.length || buildingFootprint167(w)) return false;
  return MAP.surfaces28.some(s => s.kind === 'base' && w.points.every(p =>
    Arena160.inside(p, s.points) || sanctuaryEdgeDistance183(p, s.points) < 1e-5));
}

// SANCTUARY183_CONTOUR_HELPERS
function sanctuaryUpperContour183(w) {
  const key = w.id + ':' + JSON.stringify(w.points);
  if (!SANCTUARY183.contourCache.has(key)) {
    // A user-edited exceptionally thin obstacle can retain its original outline.
    // Never change collision to make decorative stone fit.
    try { SANCTUARY183.contourCache.set(key, sanctuarySmoothContour183(w.points)); }
    catch (error) { SANCTUARY183.contourCache.set(key, { points: w.points.map(p => ({ ...p })), fallback: String(error) }); }
    if (SANCTUARY183.contourCache.size > 96) SANCTUARY183.contourCache.delete(SANCTUARY183.contourCache.keys().next().value);
  }
  return SANCTUARY183.contourCache.get(key);
}

function sanctuaryColumnPlan183(w) {
  const ps = sanctuaryUpperContour183(w).points, xs = ps.map(p => p.x), zs = ps.map(p => p.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const area = Math.abs(ps.reduce((sum, p, i) => {
    const q = ps[(i + 1) % ps.length]; return sum + p.x * q.z - q.x * p.z;
  }, 0)) / 2;
  const count = area > 44 ? 2 : 1, shaftRadius = .72, radius = shaftRadius * 1.46;
  const candidates = [];
  for (let x = minX + .25; x < maxX; x += .55) for (let z = minZ + .25; z < maxZ; z += .55) {
    const p = { x, z };
    if (!Arena160.inside(p, ps)) continue;
    const clearance = sanctuaryEdgeDistance183(p, ps);
    if (sanctuaryColumnFitsContour183({ x, z, radius }, ps, .10)) candidates.push({ x, z, clearance });
  }
  const columns = [];
  while (columns.length < count && candidates.length) {
    let best = null, bestScore = -Infinity;
    for (const p of candidates) {
      const separation = columns.length ? Math.min(...columns.map(q => Math.hypot(p.x - q.x, p.z - q.z))) : 0;
      if (columns.length && separation < 3.5) continue;
      const score = columns.length ? separation + Math.min(p.clearance, 2) * .45 : p.clearance;
      if (score > bestScore) { best = p; bestScore = score; }
    }
    if (!best) break;
    const variation = columns.length ? -.65 : 0;
    const altar = ['sr-wall-006', 'sr-wall-011', 'sr-wall-078', 'sr-wall-083'].includes(w.id);
    columns.push({ wallId: w.id, x: best.x, z: best.z, radius, shaftRadius, height: (altar ? 3.25 : count > 1 ? 6.6 : 5.7) + variation, baseHeight: .74, altar });
  }
  return columns;
}

function sanctuaryColumnWall183(root, w) {
  if (SANCTUARY183.ready && MAP.arena160 && w.sanctuarySeal183) {
    // A visible, solid masonry bridge, not an invisible blocker. Its complete
    // footprint is the same polygon consumed by movement and the map editor.
    arenaWallHeight163(w, w.points[0].x, w.points[0].z);
    const draft = root.userData.sanctuaryColumns183 ||= { footprints: [], columns: [], collisionChanged: false };
    const seals = draft.seals ||= [], upper = sanctuaryUpperContour183(w);
    seals.push({ wallId: w.id, points: w.points.map(p => ({ x: p.x, z: p.z })),
      upperPoints: upper.points, height: 2.59 });
    arenaWallAO162(root, w.points, 2.59);
    return true;
  }
  if (!sanctuaryColumnIsland183(w)) return false;
  const columns = sanctuaryColumnPlan183(w);
  if (!columns.length) return false;
  // Preserve the original wall-model cache contract used by other map dressing.
  arenaWallHeight163(w, w.points[0].x, w.points[0].z);
  const draft = root.userData.sanctuaryColumns183 ||= { footprints: [], columns: [], collisionChanged: false };
  const upper = sanctuaryUpperContour183(w);
  draft.footprints.push({ wallId: w.id, points: w.points.map(p => ({ x: p.x, z: p.z })), upperPoints: upper.points, contourDiagnostics: upper.diagnostics, height: .74 });
  draft.columns.push(...columns);
  arenaWallAO162(root, w.points, .74);
  return true;
}

function sanctuaryColumnGeometry183(segments) {
  // Profile contains actual recessed collars, a tapered ribbed shaft and a
  // hollow-looking inset crown. UV bands address one authored shared trim sheet.
  const profile = [[1.42, 0], [1.42, .025], [1.28, .045], [1.28, .065],
    [1.13, .09], [1.10, .115], [1.10, .18], [1.19, .19],
    [1.19, .215], [1.04, .24], [.98, .27], [.96, .48], [.91, .70],
    [.92, .78], [1.06, .80], [1.06, .825], [.99, .835], [.99, .86],
    [1.12, .875], [1.30, .90], [1.40, .94], [1.40, .965],
    [1.30, .985], [.98, .985], [.88, .95], [.40, .95], [0, .965]];
  const geometry = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  const position = geometry.attributes.position, colors = [];
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i), angle = Math.atan2(position.getZ(i), position.getX(i));
    const shaft = y >= .27 && y <= .78;
    if (shaft) {
      const flute = 1 - .10 * (.5 + .5 * Math.cos(angle * 8));
      position.setX(i, position.getX(i) * flute); position.setZ(i, position.getZ(i) * flute);
    }
    const c = sRGB(y < .045 ? '#a6b6c5' : y < .09 ? '#d3dce4' : y >= .835 && y <= .86 ? '#607d99' : '#f4f6f8');
    if (shaft) c.multiplyScalar(.91 + .09 * (.5 - .5 * Math.cos(angle * 8)));
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  // Split UV boundaries per profile band, keeping the smoothed geometric normals.
  // Sharing a ring between atlas bands would smear all intervening artwork.
  const baked = geometry.toNonIndexed(); geometry.dispose();
  const bp = baked.attributes.position, bu = baked.attributes.uv;
  for (let i = 0; i < bp.count; i += 3) {
    const middleY = (bp.getY(i) + bp.getY(i + 1) + bp.getY(i + 2)) / 3;
    for (let j = i; j < i + 3; j++) {
      const y = bp.getY(j); let imageY = .07 + y * .08;
      if (middleY >= .27 && middleY <= .78) imageY = .735 - (y - .27) / .51 * .275;
      else if (middleY >= .115 && middleY <= .18) imageY = .39 - (y - .115) / .065 * .077;
      else if (middleY >= .875 && middleY <= .94) imageY = .955 - (y - .875) / .065 * .17;
      bu.setXY(j, bu.getX(j) * .5, 1 - imageY);
    }
  }
  // Inlaid four-point crown, flush to the inset top, visible from the game camera.
  const data = {};
  for (const key of ['position', 'normal', 'uv', 'color']) data[key] = Array.from(baked.attributes[key].array);
  const blue = sRGB('#405e86');
  for (let i = 0; i < 8; i++) {
    const points = [[0, .976, 0], i, i + 1].map(v => Array.isArray(v) ? v : [
      Math.cos(v * Math.PI / 4) * (v % 2 ? .14 : .62), .976,
      Math.sin(v * Math.PI / 4) * (v % 2 ? .14 : .62)
    ]);
    for (const p of [points[0], points[2], points[1]]) {
      data.position.push(...p); data.normal.push(0, 1, 0); data.uv.push(.1, .9); data.color.push(blue.r, blue.g, blue.b);
    }
  }
  for (const key of Object.keys(data)) baked.setAttribute(key, new THREE.Float32BufferAttribute(data[key], key === 'uv' ? 2 : 3));
  baked.computeBoundingSphere(); baked.userData.heroShared179 = true;
  baked.name = 'Sanctuary183 / carved round column / ' + segments;
  return baked;
}

function sanctuaryColumnResources183() {
  if (SANCTUARY183.columnResources) return SANCTUARY183.columnResources;
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: .78, metalness: .025, vertexColors: true,
    map: SANCTUARY183.trim
  });
  material.name = 'Sanctuary183 / white carved limestone';
  material.userData.heroShared179 = true;
  material.onBeforeCompile = shader => {
    // Existing arena lighting is intentionally bright. Roll off just this white
    // stone's highlights so the column mouldings retain detail instead of clipping.
    shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>',
      'outgoingLight=outgoingLight/(vec3(1.0)+outgoingLight*.56);\n#include <output_fragment>');
  };
  material.customProgramCacheKey = () => 'sanctuary183-cathedral-white-v1';
  ARENA_HERO179.materials.set('sanctuary183/columns', material);
  const resources = { material, geometryHi: sanctuaryColumnGeometry183(32), geometryLo: sanctuaryColumnGeometry183(16) };
  SANCTUARY183.columnResources = resources;
  return resources;
}

function sanctuaryStoneBand183(batch, lower, upper, y0, y1, color, band = 'stone') {
  // Explicit atlas UVs keep the relief continuous along a fascia. Tops use the
  // undecorated white stone swatch; no random world-space atlas band sampling.
  const ranges = { stone: [.04, .19], blue: [.317, .39], arch: [.463, .735], leaf: [.785, .96] };
  const [topV, bottomV] = ranges[band], tint = arenaColor161(color);
  let distance = 0;
  for (let i = 0; i < lower.length; i++) {
    const j = (i + 1) % lower.length, p = lower[i], q = lower[j], a = upper[i], b = upper[j];
    const length = Math.hypot(q.x - p.x, q.z - p.z), u0 = distance / 14, u1 = (distance + length) / 14;
    const A = [p.x, y0, p.z], B = [q.x, y0, q.z], C = [a.x, y1, a.z], D = [b.x, y1, b.z];
    const uvA = [u0, 1 - bottomV], uvB = [u1, 1 - bottomV], uvC = [u0, 1 - topV], uvD = [u1, 1 - topV];
    batch.tri(A, C, B, tint, [uvA, uvC, uvB]);
    batch.tri(B, C, D, tint, [uvB, uvC, uvD]);
    distance += length;
  }
}

function sanctuaryStoneTop183(batch, points, y, color) {
  const shape = new THREE.Shape();
  points.forEach((p, i) => i ? shape.lineTo(p.x, -p.z) : shape.moveTo(p.x, -p.z));
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape), pos = geometry.attributes.position;
  const indices = geometry.index, tint = arenaColor161(color);
  for (let i = 0; i < indices.count; i += 3) {
    const vertices = [0, 1, 2].map(k => {
      const n = indices.getX(i + k); return [pos.getX(n), y, -pos.getY(n)];
    });
    batch.tri(...vertices, tint, vertices.map(v => [v[0] / 19, .88 + Math.sin(v[2] * .2) * .055]));
  }
  geometry.dispose();
}

function sanctuaryScreen183(batch, a, b, footprint) {
  const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
  if (length < 3.3) return false;
  const ux = dx / length, uz = dz / length, nx = -uz, nz = ux, width = .30;
  const start = { x: a.x + ux * .55, z: a.z + uz * .55 };
  const end = { x: b.x - ux * .55, z: b.z - uz * .55 };
  // Entire rail footprint is checked, including concave turns in old islands.
  for (let d = .55; d <= length - .55; d += .16) {
    const p = { x: a.x + ux * d, z: a.z + uz * d };
    if (!Arena160.inside(p, footprint.upperPoints) || sanctuaryEdgeDistance183(p, footprint.upperPoints) < width + .14) return false;
  }
  // Ordered rectangle: do not cross the short ends.
  const outline = half => [
    { x: start.x + nx * half, z: start.z + nz * half },
    { x: start.x - nx * half, z: start.z - nz * half },
    { x: end.x - nx * half, z: end.z - nz * half },
    { x: end.x + nx * half, z: end.z + nz * half }
  ];
  const lower = outline(.30), body = outline(.23), upper = outline(.34);
  sanctuaryStoneBand183(batch, lower, body, .74, 1.02, '#c7d4df');
  sanctuaryStoneBand183(batch, body, body, 1.02, 2.34, '#f3f6f8', 'arch');
  sanctuaryStoneBand183(batch, body, upper, 2.34, 2.44, '#d0dbe5');
  sanctuaryStoneBand183(batch, upper, upper, 2.44, 2.59, '#edf3f8', 'blue');
  sanctuaryStoneTop183(batch, upper, 2.59, '#f8fafb');
  if (length > 10) {
    // One taller relief niche punctuates long screens. It remains entirely over
    // the already-validated opaque rail; it is not a doorway into a solid wall.
    const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
    const arch = [[-1.1, 1.02], [1.1, 1.02], [1.1, 3.12], [.88, 3.50], [.45, 3.87],
      [0, 4.12], [-.45, 3.87], [-.88, 3.50], [-1.1, 3.12]];
    const shape = new THREE.Shape(arch.map(p => new THREE.Vector2(...p)));
    const geometry = new THREE.ShapeGeometry(shape), pos = geometry.attributes.position, idx = geometry.index;
    const world = (x, y, side) => [cx + ux * x + nx * side, y, cz + uz * x + nz * side];
    const tint = arenaColor161('#f3f5f7');
    for (const side of [-.29, .29]) for (let k = 0; k < idx.count; k += 3) {
      const vertices = [0, 1, 2].map(j => { const n = idx.getX(k + j); return [pos.getX(n), pos.getY(n)]; });
      if (side < 0) vertices.reverse();
      batch.tri(...vertices.map(p => world(p[0], p[1], side)), tint,
        vertices.map(p => [(p[0] / 2.2 + .5) * .125, 1 - (.735 - (p[1] - 1.02) / 3.10 * .275)]));
    }
    for (let i = 0; i < arch.length; i++) {
      const p = arch[i], q = arch[(i + 1) % arch.length], white = arenaColor161('#dbe5ed');
      batch.tri(world(...p, -.29), world(...q, -.29), world(...q, .29), white, [[.1,.9],[.15,.9],[.15,.85]]);
      batch.tri(world(...p, -.29), world(...q, .29), world(...p, .29), white, [[.1,.9],[.15,.85],[.1,.85]]);
    }
    geometry.dispose();
  }
  return true;
}

function sanctuaryFinishColumns183(root) {
  const draft = root.userData.sanctuaryColumns183;
  if (!draft?.columns.length) return;
  // These legacy octagonal pads are decorative landmarks, not combat objects.
  // Retire only pads now covered by a column island; retain all map definitions.
  const landmarks = (MAP.landmarks28 || []).filter(q => q.kind === 'inhibitor' &&
    draft.footprints.some(f => Arena160.inside(q, f.points)));
  draft.legacyLandmarkMarkersRemoved = 0;
  for (const mesh of root.children.slice()) {
    const p = mesh.geometry?.parameters;
    if (!mesh.isMesh || !mesh.userData.arkOwned || p?.radiusTop !== 1.6 || p.radiusBottom !== 2 || p.height !== .55) continue;
    if (!landmarks.some(q => Math.hypot(mesh.position.x - q.x, mesh.position.z - q.z) < .001)) continue;
    root.remove(mesh); disposeObj(mesh); draft.legacyLandmarkMarkersRemoved++;
  }
  const resources = sanctuaryColumnResources183(), pedestal = arenaBatch161(), screens = arenaBatch161();
  draft.screenCount = 0;
  for (const f of draft.footprints) {
    const top = f.upperPoints;
    // The old grid outline reads as a flush paving apron, not a row of raised
    // white teeth. The visible vertical mass begins on the dressed upper contour.
    sanctuaryStoneBand183(pedestal, f.points, f.points, .015, .025, '#e8edf1');
    sanctuaryStoneBand183(pedestal, f.points, top, .025, .105, '#edf1f4');
    sanctuaryStoneBand183(pedestal, top, top, .105, .34, '#b7c5d2');
    sanctuaryStoneBand183(pedestal, top, top, .34, .56, '#e8eef4', 'blue');
    sanctuaryStoneBand183(pedestal, top, top, .56, .74, '#f3f6f9');
    sanctuaryStoneTop183(pedestal, top, .74, '#edf2f7');
    const columns = draft.columns.filter(c => c.wallId === f.wallId);
    for (let i = 1; i < columns.length; i++) if (sanctuaryScreen183(screens, columns[i - 1], columns[i], f)) draft.screenCount++;
  }
  for (const f of draft.seals || []) {
    const top = f.upperPoints;
    // Full-footprint grey footing meets the ground before the narrower carved
    // wall rises. This avoids a bridge-like pale strip above a dark AO shadow.
    sanctuaryStoneBand183(pedestal, f.points, f.points, .015, .22, '#aab8c4');
    sanctuaryStoneBand183(pedestal, f.points, top, .22, .34, '#d2dce5');
    sanctuaryStoneBand183(pedestal, top, top, .34, .56, '#e8eef4', 'blue');
    sanctuaryStoneBand183(pedestal, top, top, .56, .74, '#f3f6f9');
    sanctuaryStoneTop183(pedestal, top, .74, '#edf2f7');
    const center = top.reduce((sum, p) => ({ x: sum.x + p.x / top.length, z: sum.z + p.z / top.length }), { x: 0, z: 0 });
    const body = top.map(p => ({ x: center.x + (p.x - center.x) * .94, z: center.z + (p.z - center.z) * .94 }));
    sanctuaryStoneBand183(screens, top, body, .74, 1.02, '#c7d4df');
    sanctuaryStoneBand183(screens, body, body, 1.02, 2.34, '#f3f6f8', 'arch');
    sanctuaryStoneBand183(screens, body, top, 2.34, 2.44, '#d0dbe5');
    sanctuaryStoneBand183(screens, top, top, 2.44, 2.59, '#edf3f8', 'blue');
    sanctuaryStoneTop183(screens, top, 2.59, '#edf2f7');
  }
  draft.sealCount = draft.seals?.length || 0;
  const plinth = pedestal.mesh(root, resources.material, '白庭 / 连续白石台基');
  plinth.castShadow = plinth.receiveShadow = true;
  if (draft.screenCount || draft.sealCount) {
    const screen = screens.mesh(root, resources.material, '白庭 / 尖拱浮雕护栏');
    screen.castShadow = screen.receiveShadow = true;
    draft.screenTriangles = screen.geometry.attributes.position.count / 3;
  }
  const group = new THREE.Group(); group.name = '白庭 / 高地白石圆柱';
  group.userData.heroFacility179 = 'sanctuary183-columns';
  group.userData.heroParts179 = [];
  for (const [low, geometry] of [[false, resources.geometryHi], [true, resources.geometryLo]]) {
    const mesh = new THREE.InstancedMesh(geometry, resources.material, draft.columns.length);
    mesh.name = low ? '白石圆柱 / 远景' : '白石圆柱 / 近景';
    mesh.userData.arkOwned = true; mesh.userData.heroLOD179 = low;
    mesh.visible = low === (camZoom < .8);
    mesh.castShadow = mesh.receiveShadow = true;
    const matrix = new THREE.Matrix4(), rotation = new THREE.Quaternion();
    for (let i = 0; i < draft.columns.length; i++) {
      const c = draft.columns[i];
      matrix.compose(new THREE.Vector3(c.x, c.baseHeight, c.z), rotation, new THREE.Vector3(c.shaftRadius, c.height, c.shaftRadius));
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    // Older bundled Three does not expose InstancedMesh.computeBoundingSphere.
    mesh.frustumCulled = false;
    group.add(mesh); group.userData.heroParts179.push(mesh);
  }
  root.add(group); ARENA_HERO179.instances.add(group);
  draft.renderBatches = 2 + (draft.screenCount || draft.sealCount ? 1 : 0);
  draft.columnCount = draft.columns.length;
  draft.highDetailTriangles = resources.geometryHi.attributes.position.count / 3 * draft.columns.length;
  draft.lowDetailTriangles = resources.geometryLo.attributes.position.count / 3 * draft.columns.length;
  draft.pedestalTriangles = plinth.geometry.attributes.position.count / 3;
  draft.sharedResources = true;
  renderer.shadowMap.needsUpdate = true;
}

const sanctuaryArenaBuildBase183 = buildArena160;
buildArena160 = function () {
  const enabled = sanctuaryPaint183(MAP);
  const result = sanctuaryArenaBuildBase183.apply(this, arguments);
  const root = mapDecor.getObjectByName('卡西米尔竞技场 / stadium');
  if (root && enabled) {
    sanctuaryFinishColumns183(root);
    root.userData.sanctuary183 = {
      design: 'white limestone / grey stone ribbons / radial inlay / three ceremonial avenues / sealed side gaps',
      baseSurfaceIds: MAP.surfaces28.filter(s => s.kind === 'base').map(s => s.id),
      additionalFloorDrawCalls: 0, additionalFloorTriangles: 0,
      sharedTextures: 3, atlasSize: [SANCTUARY183.atlasSide * 2, SANCTUARY183.atlasSide], slabSize: [1024, 1024], trimSize: [1024, 1024],
      collisionChangedByRenderer: false, authoredSideGapSeals: root.userData.sanctuaryColumns183?.sealCount || 0,
      structurePlacementUnchanged: true, facilityModelsHandledBySeparateRenderers: true
    };
    if (buildArena160.audit161) buildArena160.audit161.highground183 = root.userData.sanctuary183;
  }
  return result;
};
Object.assign(buildArena160, sanctuaryArenaBuildBase183);
// SANCTUARY183_END
