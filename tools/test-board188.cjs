'use strict';
// Read-only real-map geometry/Navigator checks. Canvas recording validates the
// projection and cache; real Canvas2D rasterization/GL is checked by browser QA.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const rootPath = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(rootPath, f), 'utf8');
const THREE = require(path.join(rootPath, 'game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
const { Navigator } = require('../game/lan-core.cjs'), config = JSON.parse(read('game/lan-config.json')),
  map = config.maps17['sanctuary-forest-185'].map, snapshot = JSON.stringify(map), old = config.maps17['summoners-rift-14-1'].map;
const runtimeMatch = read('game/moba_single.html').match(/(?:src|data-runtime-05)="(assets\/runtime-05-[^"]+)"/);
assert(runtimeMatch, 'Expected a runtime-05 script or loader data reference');
const runtimePath = runtimeMatch[1], runtime = read('game/' + runtimePath),
  start = runtime.indexOf('function arenaBoundaryPlan182('), end = runtime.indexOf('function arenaBoundary182(', start);
assert(start >= 0 && end > start);
const inside = (q, ps) => { let t = false; for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) { const a = ps[i], b = ps[j]; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) t = !t; } return t; };
class CanvasRecorder {
  constructor() { this.width = this.height = 1; this.paths = []; }
  getContext() {
    if (this.ctx) return this.ctx;
    const owner = this; let sx = 1, sy = 1, tx = 0, ty = 0, ps = [], stack = [];
    return this.ctx = {
      fillStyle: '#000', globalCompositeOperation: 'source-over', fillRect() {}, drawImage(source) { owner.copiedSource = source; },
      save() { stack.push([sx, sy, tx, ty, this.globalCompositeOperation]); },
      restore() { [sx, sy, tx, ty, this.globalCompositeOperation] = stack.pop(); },
      translate(x, y) { tx += x * sx; ty += y * sy; }, scale(x, y) { sx *= x; sy *= y; },
      beginPath() { ps = []; }, moveTo(x, y) { ps.push({ x: tx + sx * x, z: ty + sy * y }); }, lineTo(x, y) { this.moveTo(x, y); }, closePath() {},
      fill() { owner.paths.push({ points: ps.map(p => ({ ...p })), colour: this.fillStyle, mode: this.globalCompositeOperation }); }
    };
  }
}
let active = true;
const sandbox = { THREE, MAP: map, MOBILE_BOOT177: false, URLSearchParams, location: { search: '' },
  document: { createElement: tag => { assert.equal(tag, 'canvas'); return new CanvasRecorder(); } },
  CITY187: { textures: new Map() }, buildArena160: { floor: new CanvasRecorder() }, cityActive187: () => active,
  scene: new THREE.Scene(), FOG: { sources: [{ x: 132, z: -26, r: 20 }], canvas: null, texture: null, mesh: null },
  systemsInit() {
    const f = sandbox.FOG; f.canvas = new CanvasRecorder(); f.canvas.width = f.canvas.height = 512;
    f.texture = new THREE.CanvasTexture(f.canvas);
    f.mesh = new THREE.Mesh(new THREE.PlaneGeometry(map.halfX * 2, map.halfZ * 2), new THREE.MeshBasicMaterial({ map: f.texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    f.mesh.rotation.x = -Math.PI / 2; f.mesh.position.y = .25; sandbox.scene.add(f.mesh); return 'systems-init-result';
  } };
sandbox.buildArena160.floor.width = sandbox.buildArena160.floor.height = 1024;
vm.createContext(sandbox); vm.runInContext(runtime.slice(start, end) + '\n' + read('art-source/city187/boundary.js') + '\n' + read('art-source/city187/board188.js'), sandbox);
const plan = sandbox.cityBoundaryPlan187(map.walls23, map.halfX, map.halfZ, 'all'), contour = plan.loops.get(2.65), sourceBoundary = {
  mode: 'all', loops: [{ width: 2.65, points: contour }]
};
const cachedMaterials = new Map(), material = name => {
  if (!cachedMaterials.has(name)) { const m = new THREE.MeshStandardMaterial(); m.name = name; cachedMaterials.set(name, m); }
  return cachedMaterials.get(name);
};
const names = ['Arena / hand-painted ground', 'Arena / road foundations', 'Arena / vector paving',
  'City188 / original-UV unreal paving', 'City188 / original-UV latelan paving',
  'Arena / sparse turf and soil transition', 'Arena / defined river banks', 'Arena / gravel and wet banks',
  'River / painted depth and slow current', 'Arena / ambient contact 0', 'Arena / ambient contact 1', 'Arena / ambient contact 2'];
function makeRoot(boundary = sourceBoundary) {
  const root = new THREE.Group(); root.userData.city187Boundary = boundary;
  for (const name of names) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(map.halfX * 2, map.halfZ * 2), material(name));
    mesh.name = name; mesh.rotation.x = -Math.PI / 2; mesh.position.y = name === names[0] ? .015 : .052; mesh.userData.arkOwned = true; root.add(mesh);
  }
  const secondRiver = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), material('second disconnected river'));
  secondRiver.name = 'River / painted depth and slow current'; root.add(secondRiver);
  for (const sign of [-1, 1]) {
    const terrace = new THREE.Group(); terrace.name = 'Arena180 / exterior maintenance terrace';
    terrace.position.x = sign * 150; terrace.add(new THREE.Mesh(new THREE.BoxGeometry(12, 1, 6), material('exterior terrace'))); root.add(terrace);
  }
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(map.halfX * 2, 2.42, map.halfZ * 2), material('fascia'));
  fascia.name = 'Sanctuary185 / dressed platform fascia'; root.add(fascia); root.updateMatrixWorld(true); return root;
}
function compile(material) {
  const library = material.isMeshBasicMaterial ? THREE.ShaderLib.basic : THREE.ShaderLib.standard,
    shader = { uniforms: {}, vertexShader: library.vertexShader, fragmentShader: library.fragmentShader };
  material.onBeforeCompile(shader); return shader;
}
const root = makeRoot(), floor = root.getObjectByName(names[0]), native = names.slice(1).map(n => root.getObjectByName(n)),
  nativeBuffers = native.map(m => ({ m, g: m.geometry, arrays: Object.fromEntries(Object.entries(m.geometry.attributes).map(([k, a]) => [k, Array.from(a.array)])), index: Array.from(m.geometry.index.array) })),
  originalGeometry = floor.geometry, originalMinimap = sandbox.buildArena160.floor;
let oldDisposed = 0; originalGeometry.addEventListener('dispose', () => oldDisposed++);
const report = sandbox.cityBoard188(root);
assert(report.fog.pendingSystemsInit && !report.fog.available, 'test must cover map constructed before fog');
assert.equal(sandbox.systemsInit(), 'systems-init-result');
const fog = sandbox.FOG, fogCanvas = fog.canvas, fogTexture = fog.texture, fogGeometry = fog.mesh.geometry, fogSources = fog.sources, fogSourceJSON = JSON.stringify(fog.sources);
assert.equal(fog.mesh.parent, sandbox.scene); assert.notEqual(fog.mesh.parent, root, 'fog should be outside stadium traversal');
assert(report.fog.available && !report.fog.pendingSystemsInit && report.fog.materialHookInstalled);
assert.equal(fog.mesh.material.type, 'MeshBasicMaterial'); assert.equal(fog.mesh.visible, true);
assert.equal(report.mode, 'on'); assert.equal(report.newDrawCalls, 0); assert.equal(report.newTextures, 1); assert.equal(report.keepMask.size, 1024);
assert.equal(oldDisposed, 1); assert.notEqual(floor.geometry, originalGeometry); assert.equal(root.getObjectByName('Sanctuary185 / dressed platform fascia').visible, false);
assert.equal(report.clippedMeshes.length, names.length + 1); assert.equal(root.children.length, names.length + 4, 'floor edging adds no scene mesh');
assert.equal(report.hiddenExteriorTerraces.count, 2); assert.equal(report.hiddenExteriorTerraces.navigationChanged, false);
assert(root.children.filter(m => m.name === 'Arena180 / exterior maintenance terrace').every(m => !m.visible), 'obsolete outside terrace remains floating');
assert(root.children.filter(m => m.name === 'River / painted depth and slow current').every(m => m.userData.board188Clip), 'only one disconnected river got clipped');
for (const record of nativeBuffers) {
  assert.equal(record.m.geometry, record.g, 'native/source paving geometry was replaced');
  for (const [k, a] of Object.entries(record.g.attributes)) assert.deepEqual(Array.from(a.array), record.arrays[k], 'native source attribute changed: ' + k);
  assert.deepEqual(Array.from(record.g.index.array), record.index, 'native/source paving index changed');
}
const p = floor.geometry.attributes.position, uv = floor.geometry.attributes.uv, matrix = floor.matrixWorld, world = [];
for (let i = 0; i < p.count; i++) {
  const q = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(matrix); world.push({ x: q.x, z: q.z });
  assert(Math.hypot(q.x - contour[i].x, q.z - contour[i].z) < 2e-5, 'main floor does not end at its actual support');
  assert(Math.abs(uv.getX(i) - (q.x + map.halfX) / (map.halfX * 2)) < 1e-7);
  assert(Math.abs(uv.getY(i) - (map.halfZ - q.z) / (map.halfZ * 2)) < 1e-7, 'world UV was stretched to polygon bounds');
}
let triangleArea = 0;
for (let i = 0; i < floor.geometry.index.count; i += 3) {
  const [a, b, c] = [0, 1, 2].map(k => world[floor.geometry.index.getX(i + k)]), cross = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  assert(cross < -1e-7, 'floor winding is not upward'); triangleArea += -cross / 2;
}
const polygonArea = Math.abs(sandbox.cityBoundaryArea187(contour)); assert(Math.abs(triangleArea - polygonArea) < .05, 'main floor has gaps or overlapping fan triangles');
const mask = sandbox.CITY187.textures.get('boardKeep188'), texturePath = mask.image.paths.at(-1).points, extent = report.keepMask.extent;
assert.equal(texturePath.length, contour.length); assert.equal(mask.flipY, true); assert.equal(mask.generateMipmaps, false); assert(mask.userData.heroShared179 && mask.userData.cityShared187);
for (let i = 0; i < contour.length; i++) {
  assert(Math.abs(texturePath[i].x - (contour[i].x + extent) / (extent * 2) * mask.image.width) < 1e-8);
  assert(Math.abs(texturePath[i].z - (contour[i].z + extent) / (extent * 2) * mask.image.height) < 1e-8);
}
const minimapPath = sandbox.buildArena160.floor.paths.at(-1);
assert.notEqual(sandbox.buildArena160.floor, originalMinimap, 'board edging modified a source/profile canvas');
assert.equal(originalMinimap.paths.length, 0); assert.equal(sandbox.buildArena160.floor.copiedSource, originalMinimap);
assert.equal(minimapPath.mode, 'destination-in', 'minimap still preserves the full square');
assert.equal(minimapPath.points.length, contour.length);
for (let i = 0; i < contour.length; i++) {
  assert(Math.abs(minimapPath.points[i].x - (contour[i].x + map.halfX) / (map.halfX * 2) * 1024) < 1e-8);
  assert(Math.abs(minimapPath.points[i].z - (contour[i].z + map.halfZ) / (map.halfZ * 2) * 1024) < 1e-8);
}
const nav = new Navigator(map.solids23, map.halfX, map.duel149h); nav.setArena160(map);
let walkableChecked = 0, outsideChecked = 0;
for (let x = -map.halfX + 1; x < map.halfX; x += 3) for (let z = -map.halfZ + 1; z < map.halfZ; z += 3) {
  const q = { x, z }, keep = inside(q, contour);
  if (nav.walkClear24(x, z)) { walkableChecked++; assert(keep, 'true playable floor would be removed: ' + JSON.stringify(q)); }
  if (!keep) { outsideChecked++; assert(!nav.walkClear24(x, z), 'there is a navigable gap outside the wall'); }
}
assert(walkableChecked > 5000 && outsideChecked > 500);
// Audit actual water/bank source triangles, not just their bounding boxes.
// These passes also receive the same keep mask, including repeated river names.
const sourceFunction = (name, next) => {
  const a = runtime.indexOf('function ' + name + '('), b = runtime.indexOf('function ' + next + '(', a);
  assert(a >= 0 && b > a); return runtime.slice(a, b);
};
sandbox.Arena160 = { inside }; sandbox.arenaColor161 = () => [1, 1, 1];
vm.runInContext(sourceFunction('arenaOutline161', 'arenaInset161') + sourceFunction('arenaInset161', 'arenaTexture161') +
  sourceFunction('arenaRiverOutline162', 'arenaWallAO162') + sourceFunction('arenaBank162', 'arenaRock162') +
  sourceFunction('arenaRock162', 'arenaCrystal162'), sandbox);
function auditTriangles(label, triangles) {
  let samples = 0, outside = 0, bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const tri of triangles) for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3 - a; b++) {
    const c = 3 - a - b, q = { x: (tri[0].x * a + tri[1].x * b + tri[2].x * c) / 3,
      z: (tri[0].z * a + tri[1].z * b + tri[2].z * c) / 3 };
    samples++; if (!inside(q, contour)) outside++;
    bounds.minX = Math.min(bounds.minX, q.x); bounds.maxX = Math.max(bounds.maxX, q.x);
    bounds.minZ = Math.min(bounds.minZ, q.z); bounds.maxZ = Math.max(bounds.maxZ, q.z);
  }
  return { label, triangles: triangles.length, samples, exteriorSamples: outside, bounds };
}
const terrainAudit = [], bankTriangles = [], bank = { c: [], tri(a, b, c) { bankTriangles.push([a, b, c].map(p => ({ x: p[0], z: p[2] }))); this.c.push(...Array(9).fill(1)); } },
  unused = { tri() {} };
for (const surface of map.surfaces28.filter(s => s.kind === 'river')) {
  const points = sandbox.arenaRiverOutline162(surface.points), shape = new THREE.Shape(points.map(p => new THREE.Vector2(p.x, p.z))), geometry = new THREE.ShapeGeometry(shape), triangles = [], pos = geometry.attributes.position;
  for (let i = 0; i < geometry.index.count; i += 3) triangles.push([0, 1, 2].map(k => { const j = geometry.index.getX(i + k); return { x: pos.getX(j), z: pos.getY(j) }; }));
  terrainAudit.push({ ...auditTriangles('River / painted depth and slow current:' + (surface.id || terrainAudit.length), triangles), keepMaskApplied: true });
  sandbox.arenaBank162({}, points, bank, unused, unused); geometry.dispose();
}
terrainAudit.push({ ...auditTriangles('Arena / gravel and wet banks', bankTriangles), keepMaskApplied: true });
assert(runtime.includes("shore.mesh(root,flat(),'Arena / defined river banks')"));
// The defined-banks builder currently has no added triangles; retaining its
// material hook also covers future authored additions without another batch.
terrainAudit.push({ label: 'Arena / defined river banks', source: 'empty shore batch in actual builder', keepMaskApplied: true });
assert(runtime.includes("new THREE.PlaneGeometry(H*2,H*2),mat);mesh.rotation.x=-Math.PI/2;mesh.position.y=.033"));
terrainAudit.push({ label: 'Arena / sparse turf and soil transition', geometry: 'full 294.4 square with nonzero baked field alpha', keepMaskApplied: true });
const boundaryDistance = q => Math.min(...contour.map((a, i) => {
  const b = contour[(i + 1) % contour.length], x = b.x - a.x, z = b.z - a.z,
    t = Math.max(0, Math.min(1, ((q.x - a.x) * x + (q.z - a.z) * z) / (x * x + z * z)));
  return Math.hypot(q.x - a.x - t * x, q.z - a.z - t * z);
}));
const facilityAudit = [];
for (const core of [map.allyBase, map.enemyBase]) {
  const radius = JSON.parse(read('art-source/sanctum-core/sanctum-core.json')).footprint.maximumRadius, clearance = boundaryDistance(core) - radius;
  assert(inside(core, contour) && clearance > 15, 'core skirt can escape retained floor');
  facilityAudit.push({ label: core.id, geometry: 'complete core including ground skirt, verified maximum footprint disk', radius, minimumClearance: clearance, clipRequired: false });
}
const fountainUrl = runtime.match(/"fountain179":"(assets\/[^"]+\.json)"/)[1], fountainSource = JSON.parse(read('game/' + fountainUrl));
for (const fountain of map.fountains28) {
  const matrix = new THREE.Matrix4().compose(new THREE.Vector3(fountain.x, 0, fountain.z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2 - fountain.angle166),
    new THREE.Vector3(-fountain.radius / 10, 1, fountain.radius / 10)), triangles = [], vertices = [];
  for (const group of fountainSource.groups) {
    const points = [];
    for (let i = 0; i < group.positions.length; i += 3) {
      const q = new THREE.Vector3(...group.positions.slice(i, i + 3)).applyMatrix4(matrix); points.push(q); vertices.push(q);
    }
    for (let i = 0; i < group.indices.length; i += 3) triangles.push([0, 1, 2].map(k => points[group.indices[i + k]]));
  }
  const audit = auditTriangles('Fountain / actual complete facility ' + fountain.team, triangles), clearance = Math.min(...vertices.map(boundaryDistance));
  assert.equal(audit.exteriorSamples, 0, 'fountain skirt would escape the retained floor'); assert(clearance > 3.9);
  facilityAudit.push({ ...audit, minimumVertexClearance: clearance, clipRequired: false, source: fountainUrl });
}
for (const q of [{ x: 142, z: 0 }, { x: 0, z: -142 }, { x: -142, z: 0 }, { x: 133, z: -133 }]) {
  assert(!inside(q, contour)); assert(!nav.walkClear24(q.x, q.z));
  const pixel = { x: (q.x + extent) / (extent * 2) * mask.image.width, z: (q.z + extent) / (extent * 2) * mask.image.height };
  assert(!inside(pixel, texturePath), 'mask still preserves the reported exterior strip');
}
for (const name of names) {
  const s = compile(material(name)); assert(s.fragmentShader.includes('if(texture2D(boardKeep188,boardUV188).r<.5)discard;'));
  assert.equal(s.uniforms.boardKeep188.value, mask); assert.equal(s.uniforms.boardEnabled188.value, 1);
  assert(s.vertexShader.includes('boardWorld188=(modelMatrix*vec4(transformed,1.0)).xz;'));
}
const fogShader = compile(fog.mesh.material);
assert(fogShader.fragmentShader.includes('if(texture2D(boardKeep188,boardUV188).r<.5)discard;'));
assert.equal(fogShader.uniforms.boardKeep188.value, mask); assert.equal(fogShader.uniforms.boardEnabled188.value, 1);
assert(fog.mesh.material.userData.board188Clip.compiled, 'scene-level actual fog material hook did not compile');
assert.equal(fog.canvas, fogCanvas); assert.equal(fog.texture, fogTexture); assert.equal(fog.mesh.material.map, fogTexture);
assert.equal(fog.canvas.paths.length, 0, 'board edging edited vision pixels'); assert.equal(fog.mesh.geometry, fogGeometry);
assert.equal(fog.sources, fogSources); assert.equal(JSON.stringify(fog.sources), fogSourceJSON); assert.equal(fog.mesh.visible, true);
const fogUsesTerrainMask = fogShader.uniforms.boardKeep188.value === mask;
let maskDisposed = 0; mask.addEventListener('dispose', () => maskDisposed++);
const keys = names.map(n => material(n).customProgramCacheKey()); sandbox.citySetBoardEnabled188(false);
assert.equal(compile(material(names[0])).uniforms.boardEnabled188.value, 0);
assert.equal(compile(fog.mesh.material).uniforms.boardEnabled188.value, 0, 'legacy mode retains outer fog mask');
const repeated = sandbox.cityBoard188(makeRoot()); assert.equal(sandbox.CITY187.textures.get('boardKeep188'), mask); assert.equal(repeated.keepMask.allocations, 1); assert.equal(maskDisposed, 0);
assert.deepEqual(names.map(n => material(n).customProgramCacheKey()), keys, 'same-map rebuild chained shader hooks');
sandbox.location.search = '?city188=off'; assert(sandbox.cityBoard188(makeRoot()), 'city188=off should not disable board edging');
sandbox.location.search = '?board188=off'; { const fresh = makeRoot(), g = fresh.getObjectByName(names[0]).geometry; sandbox.buildArena160.floor = originalMinimap; assert.equal(sandbox.cityBoard188(fresh), null); assert.equal(fresh.getObjectByName(names[0]).geometry, g); assert(fresh.getObjectByName('Sanctuary185 / dressed platform fascia').visible); assert(fresh.children.filter(m => m.name === 'Arena180 / exterior maintenance terrace').every(m => m.visible), 'before exterior terraces unexpectedly hidden'); assert.equal(sandbox.buildArena160.floor, originalMinimap); assert.equal(originalMinimap.paths.length, 0, 'before/old minimap source erased'); }
assert.equal(compile(material(names[0])).uniforms.boardEnabled188.value, 0); sandbox.location.search = ''; active = false;
assert.equal(sandbox.cityBoard188(makeRoot()), null, 'old profile unexpectedly edged'); sandbox.MAP = old; { const fresh = makeRoot(); assert.equal(sandbox.cityBoard188(fresh), null); assert(fresh.children.filter(m => m.name === 'Arena180 / exterior maintenance terrace').every(m => m.visible), 'old-map exterior terraces unexpectedly hidden'); } sandbox.MAP = map; active = true;
const partial = { mode: 'sample', loops: [{ width: 2.65, points: contour.slice(0, 5) }] }, partialReport = sandbox.cityBoard188(makeRoot(partial));
assert(partialReport.recomputedFullContour); assert.equal(partialReport.closedContour.length, contour.length); assert.equal(sandbox.CITY187.textures.get('boardKeep188'), mask);
sandbox.MOBILE_BOOT177 = true; const mobile = sandbox.cityBoard188(makeRoot()); assert.equal(mobile.keepMask.size, 512); assert.equal(maskDisposed, 1); assert.equal(sandbox.CITY187.textures.size, 1, 'mask cache grows on mobile/map replacement');
assert.equal(fogShader.uniforms.boardKeep188.value, sandbox.CITY187.textures.get('boardKeep188'), 'fog retained a stale disposed mask after replacement');
assert.equal(JSON.stringify(map), snapshot, 'board edging changed map/collision');
console.log(JSON.stringify({ passed: true, runtimePath, exactMainFloorTriangles: report.exactMainFloorGeometry.triangles, squareArea: map.halfX * map.halfZ * 4,
  floorPolygonArea: polygonArea, measuredFloorTriangleArea: triangleArea, walkableSamplesPreserved: walkableChecked, exteriorSamplesUnwalkable: outsideChecked,
  masks: { desktop: 1024, mobile: mobile.keepMask.size, sharedIdentityOnRebuild: true, boundedCache: true }, newDrawCalls: 0,
  allTerrainPassesClipped: true, clippedMeshNames: report.clippedMeshes, terrainAudit, facilityAudit,
  exteriorTerracesHidden: report.hiddenExteriorTerraces,
  fog: { firstMapBeforeFogCovered: true, materialType: fog.mesh.material.type, sourceCanvasUnchanged: fog.canvas === fogCanvas,
    sourceTextureUnchanged: fog.texture === fogTexture, sourcesUnchanged: fog.sources === fogSources && JSON.stringify(fog.sources) === fogSourceJSON,
    geometryUnchanged: fog.mesh.geometry === fogGeometry, visibilityUnchanged: fog.mesh.visible === true,
    outsideStadium: fog.mesh.parent === sandbox.scene, materialHookCompiled: fog.mesh.material.userData.board188Clip.compiled,
    sameMaskAsTerrain: fogUsesTerrainMask, maskReplacementFollowsSharedUniform: true, oldProfileDisabledBySharedUniform: true },
  minimapSourcePreserved: true, minimapProjectionChecked: true, materialHooksCompiled: report.patchedMaterials,
  nativeUVAndBuffersUnchanged: true, explicitBeforeSwitch: 'board188=off', oldProfilePreserved: true, noFilesWritten: true }, null, 2));
