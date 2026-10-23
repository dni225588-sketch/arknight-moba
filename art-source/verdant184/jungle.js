// VERDANT184_JUNGLE_BEGIN
// Render-only jungle treatment. Authoritative wall polygons, cap topology,
// support shelves, brush visibility and all navigation data remain untouched.
const VERDANT_JUNGLE184 = { building: false, materialCache: null, revision: 'cool-slate-continuous-roots-v3' };

function verdantJungleEnabled184() {
  return typeof MAP_ART184 !== 'undefined' && MAP_ART184.isNew() &&
    typeof VERDANT184 !== 'undefined' && VERDANT184.ready && MAP.arena160;
}

function verdantJungleMobile184() {
  return typeof MOBILE_BOOT177 !== 'undefined' ? !!MOBILE_BOOT177 :
    typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

function verdantSlateMaterial184(texture, ruin = false) {
  texture = VERDANT184.slateTexture || texture;
  const moss = VERDANT184.mossTexture || texture;
  const key = texture.uuid + ':' + moss.uuid + ':' + Number(ruin);
  const cached = VERDANT_JUNGLE184.materialCache?.get(key);
  if (cached) return cached;
  const material = new THREE.MeshStandardMaterial({
    map: texture, color: 0xffffff, vertexColors: true,
    roughness: .94, metalness: 0, side: THREE.DoubleSide
  });
  material.extensions = { ...(material.extensions || {}), derivatives: true };
  material.name = ruin ? 'Verdant184 / weathered slate foundations' : 'Verdant184 / broad blue-grey slate';
  material.userData.verdant184 = { role: 'slate', closedOriginalTopology: true, textureFetches: 4 };
  material.onBeforeCompile = shader => {
    shader.uniforms.verdantRock184 = { value: texture };
    shader.uniforms.verdantMoss184 = { value: moss };
    shader.uniforms.verdantRuin184 = { value: ruin ? 1 : 0 };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
varying vec3 verdantWallWorld184;
varying vec3 verdantWallNormal184;`).replace('#include <begin_vertex>', `#include <begin_vertex>
verdantWallWorld184=(modelMatrix*vec4(transformed,1.0)).xyz;
verdantWallNormal184=normalize(mat3(modelMatrix)*normal);`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D verdantRock184;
uniform sampler2D verdantMoss184;
uniform float verdantRuin184;
varying vec3 verdantWallWorld184;
varying vec3 verdantWallNormal184;
vec3 verdantRelief184(vec3 p,vec3 n,float height,float facing) {
  vec3 dx=dFdx(p),dy=dFdy(p),r1=cross(dy,n),r2=cross(n,dx);
  float determinant=dot(dx,r1)*facing;
  vec3 gradient=sign(determinant)*(dFdx(height)*r1+dFdy(height)*r2);
  return normalize(abs(determinant)*n-gradient);
}
`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
vec3 vp184=verdantWallWorld184;
vec3 vn184=normalize(verdantWallNormal184);
vec3 weights184=pow(abs(vn184),vec3(4.0));
weights184/=max(dot(weights184,vec3(1.0)),.00001);
// Newly authored broad slate plates; continuous world-space projection avoids
// stretched cliff UVs. Three stone fetches plus one shared moss fetch.
vec3 grain184=texture2D(verdantRock184,vp184.zy/18.0).rgb*weights184.x+
              texture2D(verdantRock184,vp184.xz/18.0).rgb*weights184.y+
              texture2D(verdantRock184,vp184.xy/18.0).rgb*weights184.z;
float stoneLuma184=dot(grain184,vec3(.2126,.7152,.0722));
float upward184=smoothstep(.24,.80,vn184.y);
float broad184=.5+.5*sin(vp184.x*.073+vp184.z*.045)*cos(vp184.z*.088);
vec3 slate184=mix(grain184,vec3(stoneLuma184)*vec3(.79,.98,1.23),.58);
slate184*=1.24*(.94+.12*broad184)*mix(1.16,.88,upward184);
slate184=mix(slate184,slate184*vec3(1.09,1.035,.89),verdantRuin184*.35);
float mossGrain184=dot(texture2D(verdantMoss184,(vp184.xz+vec2(13.4,-7.1))/29.0).rgb,vec3(.2126,.7152,.0722));
float climate184=.5+.5*sin(vp184.x*.077+vp184.z*.053)*cos(vp184.z*.095-vp184.x*.031);
// Shared slate is an sRGB texture: texture2D returns LINEAR radiance. These
// thresholds isolate the dark joints, instead of treating the whole slab as moss.
float margin184=1.0-smoothstep(.028,.067,stoneLuma184);
float toe184=1.0-smoothstep(.08,1.05,vp184.y);
float growth184=clamp((margin184*.40+toe184*.38)*(.15+.35*climate184)*(upward184*.55+.45),0.0,.26);
vec3 mossColour184=mix(vec3(.035,.065,.018),vec3(.078,.115,.033),clamp(mossGrain184*3.0,0.0,1.0));
slate184=mix(slate184,mossColour184,growth184);
slate184*=mix(.76,1.0,smoothstep(.035,1.1,vp184.y));
diffuseColor.rgb*=slate184;
`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=verdantRelief184(-vViewPosition,normal,stoneLuma184*.055,faceDirection);
`);
    material.userData.shader184 = shader;
  };
  material.customProgramCacheKey = () => 'verdant184-cool-slate-sparse-linear-moss-v2';
  VERDANT_JUNGLE184.materialCache?.set(key, material);
  return material;
}

function verdantJungleWall184(w) {
  return w?.points?.length >= 3 && !w.sanctuarySeal183 &&
    !['sr-wall-044', 'sr-wall-045'].includes(w.id) &&
    !(typeof buildingFootprint167 === 'function' && buildingFootprint167(w)) &&
    !(typeof sanctuaryColumnIsland183 === 'function' && sanctuaryColumnIsland183(w));
}

function verdantWallSurface184(root) {
  // Build-time only. The rendered crown interpolates a coarse, warped mesh;
  // evaluating the geological height function again can place roots below it.
  const cells = new Map(), size = 8;
  const names = new Set(['Arena / layered natural stone crowns', 'Arena / boulder and weathered masonry',
    'Arena / carved ruin masonry', 'Arena / chipped wall rims']);
  for (const mesh of root.children) {
    if (!names.has(mesh.name) || !mesh.geometry?.attributes.position) continue;
    mesh.updateMatrix();
    const p = mesh.geometry.attributes.position, indices = mesh.geometry.index;
    const count = indices ? indices.count : p.count;
    for (let i = 0; i < count; i += 3) {
      const triangle = [0, 1, 2].map(j => new THREE.Vector3()
        .fromBufferAttribute(p, indices ? indices.getX(i + j) : i + j).applyMatrix4(mesh.matrix));
      const [a, b, c] = triangle;
      const determinant = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(determinant) < .00001) continue;
      const record = { a, b, c, determinant };
      const minX = Math.floor(Math.min(a.x, b.x, c.x) / size), maxX = Math.floor(Math.max(a.x, b.x, c.x) / size);
      const minZ = Math.floor(Math.min(a.z, b.z, c.z) / size), maxZ = Math.floor(Math.max(a.z, b.z, c.z) / size);
      for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) {
        const key = x + ':' + z;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(record);
      }
    }
  }
  return (x, z) => {
    let height = -Infinity;
    for (const { a, b, c, determinant } of cells.get(Math.floor(x / size) + ':' + Math.floor(z / size)) || []) {
      const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / determinant;
      const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / determinant;
      const w = 1 - u - v;
      if (u >= -.00001 && v >= -.00001 && w >= -.00001) height = Math.max(height, u * a.y + v * b.y + w * c.y);
    }
    return Number.isFinite(height) ? height : null;
  };
}

function verdantJungleDecoration184(root) {
  const mobile = verdantJungleMobile184();
  const wood = arenaBatch161(), ruins = arenaBatch161(), moss = arenaBatch161();
  const report = { wallCount: 0, roots: 0, ruinGroups: 0, decorativeMoss: 0,
    addedDrawCalls: 0, addedTriangles: 0, mobile, placements: [], collisionChanged: false };
  const colour = hex => arenaColor161(hex);
  const rootColour = colour('#514335'), mossColour = colour('#3d542d');
  // The slate map supplies the stone colour; keep this linear vertex tint
  // neutral so small masonry does not receive a second dark sRGB multiplier.
  const ruinColour = [.82, .85, .84];
  const surface = (w, x, z) => arenaWallHeight163(w, x, z);
  const renderedSurface = verdantWallSurface184(root);
  const rootSurface = (w, x, z) => renderedSurface(x, z) ?? surface(w, x, z);
  const inside = (w, p) => Arena160.inside({ x: p[0], z: p[2] }, w.points);
  function tube(points, radius, batch, col, seed, wall) {
    const radial = mobile ? 6 : 8, rings = [], lengths = [0];
    for (let i = 0; i < points.length; i++) {
      const p = new THREE.Vector3(...points[i]);
      const a = new THREE.Vector3(...points[Math.max(0, i - 1)]);
      const b = new THREE.Vector3(...points[Math.min(points.length - 1, i + 1)]);
      const tangent = b.sub(a).normalize();
      let side = new THREE.Vector3(0, 1, 0).cross(tangent);
      if (side.lengthSq() < .001) side = new THREE.Vector3(1, 0, 0);
      side.normalize();
      const fraction = i / Math.max(1, points.length - 1);
      if (i) lengths.push(lengths[i - 1] + p.distanceTo(new THREE.Vector3(...points[i - 1])));
      const r = radius * Math.pow(1 - fraction * .92, .78);
      const emergence = Math.min(1, i / 1.5, (points.length - 1 - i) / 1.5);
      rings.push(Array.from({ length: radial }, (_, j) => {
        const angle = j / radial * Math.PI * 2;
        const ridge = .87 + .13 * Math.sin(j * 2.73 + i * .72 + seed * .00013);
        const vertex = p.clone().addScaledVector(side, Math.cos(angle) * r * ridge);
        // Sample every ring edge, not only the path centre: rough stone under a
        // sloped root must not hide its upper half. The lower half embeds, and
        // both tapered endpoints sink naturally back into the stone.
        vertex.y = rootSurface(wall, vertex.x, vertex.z) +
          r * ridge * (.14 + Math.sin(angle) * .72 - (1 - emergence) * .84);
        return vertex.toArray();
      }));
    }
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < radial; j++) {
      const k = (j + 1) % radial, tone = .72 + .20 * (j / radial) + .05 * Math.sin(seed + i * 1.8);
      const c = col.map(v => v * tone);
      const u = j / radial, v = (j + 1) / radial, a = lengths[i] / 2.2, b = lengths[i + 1] / 2.2;
      batch.tri(rings[i][j], rings[i + 1][k], rings[i + 1][j], c, [[u, a], [v, b], [u, b]]);
      batch.tri(rings[i][j], rings[i][k], rings[i + 1][k], c, [[u, a], [v, a], [v, b]]);
    }
    for (let j = 1; j + 1 < radial; j++) batch.tri(rings[0][0], rings[0][j + 1], rings[0][j], col);
  }
  function bevelBlock(cx, cy, cz, width, depth, height, angle, col, seed) {
    const bevel = Math.min(width, depth) * .13;
    const corners = [[-width / 2 + bevel, -depth / 2], [width / 2 - bevel, -depth / 2],
      [width / 2, -depth / 2 + bevel], [width / 2, depth / 2 - bevel],
      [width / 2 - bevel, depth / 2], [-width / 2 + bevel, depth / 2],
      [-width / 2, depth / 2 - bevel], [-width / 2, -depth / 2 + bevel]];
    const co = Math.cos(angle), si = Math.sin(angle);
    const make = (scale, y, top) => corners.map(([x, z], i) =>
      [cx + (x * co - z * si) * scale,
        cy + y + (top ? Math.sin(i * 1.7 + seed) * height * .09 : 0),
        cz + (x * si + z * co) * scale]);
    const rings = [make(.96, 0, false), make(1, height * .12, false),
      make(1, height * .81, false), make(.91, height, true)];
    for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, tone = r === 0 ? .68 : .80 + i / 8 * .14;
      const c = col.map(v => v * tone);
      ruins.tri(rings[r][i], rings[r + 1][i], rings[r + 1][j], c);
      ruins.tri(rings[r][i], rings[r + 1][j], rings[r][j], c);
    }
    for (let i = 1; i + 1 < 8; i++) ruins.tri(rings[3][0], rings[3][i + 1], rings[3][i], col);
  }
  function mossRosette(w, x, z, radius, seed) {
    const centre = [x, surface(w, x, z) + .038, z], ps = [], n = mobile ? 5 : 7;
    for (let i = 0; i < n; i++) {
      const angle = i / n * Math.PI * 2, rr = radius * (.73 + .27 * Math.sin(seed + i * 2.4) ** 2);
      const px = x + Math.cos(angle) * rr, pz = z + Math.sin(angle) * rr;
      const p = [px, surface(w, px, pz) + .045, pz];
      if (!inside(w, p)) return;
      ps.push(p);
    }
    for (let i = 0; i < n; i++) moss.tri(centre, ps[(i + 1) % n], ps[i], mossColour);
    report.decorativeMoss++;
  }
  for (const w of MAP.walls23 || []) {
    if (!verdantJungleWall184(w)) continue;
    const model = arenaWallHeight163.cache179?.get(w);
    if (!model || model.perimeter179) continue;
    report.wallCount++;
    // The existing model already excludes narrow passages and structure pads.
    // Decorations use only large interior ridge candidates, never free ground.
    const candidates = (model.ridges || []).filter(p => p.d > 2.15 &&
      !(model.pads || []).some(q => Math.abs(p.x - q.x) < q.rx + 1.5 && Math.abs(p.z - q.z) < q.rz + 1.5));
    if (!candidates.length) continue;
    const p = candidates[0], x = p.x * model.flip, z = p.z * model.flip;
    const seed = model.seed, random = model.hash(p.x, p.z, 184);
    const selection = model.hash(0, 0, 187);
    if (selection < (mobile ? .055 : .10)) {
      const angle = random * Math.PI * 2;
      const length = Math.min(6.3, p.d * 1.25);
      const points = [], samples = mobile ? 8 : 12;
      for (let s = 0; s < samples; s++) {
        const t = s / (samples - 1), distance = length * (t - .42);
        const bend = Math.sin(t * Math.PI * 1.35) * .49 + Math.sin(t * Math.PI * 2.6) * .12;
        const xx = x + Math.cos(angle) * distance - Math.sin(angle) * bend;
        const zz = z + Math.sin(angle) * distance + Math.cos(angle) * bend;
        const q = [xx, rootSurface(w, xx, zz), zz];
        if (!inside(w, q) || model.nearest({ x: xx * model.flip, z: zz * model.flip }).d < .50) break;
        points.push(q);
      }
      if (points.length >= 5) {
        tube(points, .34, wood, rootColour, seed, w);
        report.roots++;
        // A short off-centre daughter root, with different angle and thickness.
        // The former three equal radial arms read as a yellow Y-shaped ornament.
        const start = points[Math.floor(points.length * .42)];
        const sideAngle = angle + .72 + random * .33, side = [];
        const sideLength = Math.min(2.7, length * .43);
        for (let s = 0; s < (mobile ? 5 : 7); s++) {
          const t = s / ((mobile ? 5 : 7) - 1);
          const xx = start[0] + Math.cos(sideAngle) * sideLength * t;
          const zz = start[2] + Math.sin(sideAngle) * sideLength * t + Math.sin(t * Math.PI) * .23;
          const q = [xx, rootSurface(w, xx, zz), zz];
          if (!inside(w, q) || model.nearest({ x: xx * model.flip, z: zz * model.flip }).d < .30) break;
          side.push(q);
        }
        if (side.length >= 4) { tube(side, .18, wood, rootColour, seed + 2, w); report.roots++; }
      }
      mossRosette(w, x + .4, z - .3, .65, random);
      report.placements.push({ wall: w.id, kind: 'root', x, z });
    } else if (selection > .27 && selection < (mobile ? .32 : .38) && p.d > 2.7) {
      // Sparse, solid remnant masonry: no arch openings, floating glyphs or
      // endlessly repeating carved panels. Three offset large cut stones.
      const y = surface(w, x, z) - .08, a = random * Math.PI;
      bevelBlock(x, y, z, 2.35, 1.65, .68, a, ruinColour, random);
      bevelBlock(x - .12, y + .59, z + .07, 1.84, 1.32, .82, a + .025, ruinColour, random + 2);
      if (!mobile) bevelBlock(x + .12, y + 1.32, z - .08, 1.69, 1.18, .43, a - .04, ruinColour, random + 4);
      mossRosette(w, x - .65, z + .65, .56, random + 1);
      report.ruinGroups++;
      report.placements.push({ wall: w.id, kind: 'solid masonry remnant', x, z });
    }
  }
  const bark = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 0,
    defines: { USE_UV: '' } });
  bark.name = 'Verdant184 / aged root bark';
  bark.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 rootBarkUv184;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nrootBarkUv184=uv;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 rootBarkUv184;')
      .replace('#include <color_fragment>', `#include <color_fragment>
float rootFibre184=sin(rootBarkUv184.x*100.53+sin(rootBarkUv184.y*3.1)*1.8);
float rootSplit184=smoothstep(.54,.95,rootFibre184);
float rootGrain184=.5+.5*sin(rootBarkUv184.y*27.0+sin(rootBarkUv184.x*52.0)*2.0);
diffuseColor.rgb*=.68+.24*rootGrain184-rootSplit184*.25;
`);
  };
  bark.customProgramCacheKey = () => 'verdant184-matte-root-longitudinal-bark-v2';
  const stone = verdantSlateMaterial184(VERDANT184.slateTexture, true);
  stone.name = 'Verdant184 / remnant masonry';
  const mossMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 0,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  mossMat.name = 'Verdant184 / low decorative wall moss';
  for (const [batch, mat, name] of [[wood, bark, 'root network'], [ruins, stone, 'solid masonry remnants'], [moss, mossMat, 'attached low moss']]) {
    const mesh = batch.mesh(root, mat, 'Verdant184 / ' + name);
    if (!mesh) { mat.dispose(); continue; }
    mesh.castShadow = !mobile && batch !== moss;
    mesh.receiveShadow = true;
    mesh.userData.verdant184 = { decorativeOnly: true, grantsConcealment: false, collision: false };
    report.addedDrawCalls++;
    report.addedTriangles += batch.p.length / 9;
  }
  root.userData.verdantJungle184 = report;
  return report;
}

{
  const legacyWallTile184 = arenaWallTile163;
  arenaWallTile163 = function (index) {
    if (VERDANT_JUNGLE184.building && verdantJungleEnabled184() && VERDANT184.slateTexture) {
      return VERDANT184.slateTexture;
    }
    return legacyWallTile184(index);
  };
  const legacyMaterial184 = arenaRockMaterial180;
  arenaRockMaterial180 = function (topTexture, sideTexture = topTexture, profile = 0) {
    if (!VERDANT_JUNGLE184.building || !verdantJungleEnabled184()) {
      return legacyMaterial184(topTexture, sideTexture, profile);
    }
    return verdantSlateMaterial184(topTexture, profile === 1);
  };
  const legacyWalls184 = arenaWalls163;
  arenaWalls163 = function (root) {
    if (!verdantJungleEnabled184()) return legacyWalls184(root);
    const previous = new Set(root.children);
    VERDANT_JUNGLE184.building = true;
    VERDANT_JUNGLE184.materialCache = new Map();
    let result;
    try { result = legacyWalls184(root); }
    finally { VERDANT_JUNGLE184.building = false; VERDANT_JUNGLE184.materialCache = null; }
    // Replace the old small rubble/leaf garnish. Closed cap/cliff geometry and
    // its AO are retained; no render opening or new walkable passage is made.
    const removeNames = new Set(['Arena / foot rubble and fallen stone',
      'Arena / sparse wall ivy', 'Arena / leaf litter at wall foot']);
    let removed = 0;
    const removedMaterials = new Set();
    for (const mesh of [...root.children]) {
      if (previous.has(mesh) || !removeNames.has(mesh.name)) continue;
      root.remove(mesh);
      if (mesh.geometry && !mesh.geometry.userData?.heroShared179) mesh.geometry.dispose();
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (material) removedMaterials.add(material);
      }
      removed++;
    }
    const retainedMaterials = new Set();
    root.traverse(object => {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (material) retainedMaterials.add(material);
      }
    });
    for (const material of removedMaterials) {
      if (!retainedMaterials.has(material) && !material.userData?.heroShared179) material.dispose();
    }
    const wallFaces = root.children.filter(mesh => !previous.has(mesh) &&
      ['Arena / layered natural stone crowns', 'Arena / boulder and weathered masonry',
        'Arena / carved ruin masonry', 'Arena / chipped wall rims'].includes(mesh.name));
    // Lighting only: share normals over broad adjoining slate faces, retaining
    // the positions and the major vertical/cap breaks of the closed mesh.
    if (wallFaces.length) arenaRockNormals180(wallFaces, 72);
    const dressing = verdantJungleDecoration184(root);
    if (result) {
      result.verdant184 = { revision: VERDANT_JUNGLE184.revision, originalTopologyRetained: true,
        removedBatches: removed, ...dressing };
      result.drawCalls += dressing.addedDrawCalls - removed;
    }
    return result;
  };
}
// VERDANT184_JUNGLE_END
