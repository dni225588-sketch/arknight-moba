'use strict';
// CPU verification using shipped Three r150, actual map polygons and original
// MT-10 assets. This is not a hardware FPS test or a visual approval.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..'), read = name => fs.readFileSync(path.join(root, name), 'utf8');
const THREE = require('../game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js');
const map = require('../art-source/verdant185/layout.cjs').build(), beforeMap = JSON.stringify(map);
const city = JSON.parse(read('art-source/city187/native/city-candidates.json'));
const materialData = JSON.parse(read('art-source/city187/native/city-materials.json'));
const previous = JSON.parse(read('tools/fixtures/jungle188-input.json'));
const church = previous.church186.metadata;
let mode = 'all';
const inside = (p, ps) => { let yes = false; for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
  const a = ps[i], b = ps[j]; if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) yes = !yes;
} return yes; };
const context = { THREE, MAP: map, URLSearchParams, location: { get search() { return '?jungle188=' + mode; } },
  CITY187: { models: new Map(city.models.map(m => [m.id, m])), materials: new Map(), textures: new Map(), ready: true, modelData: materialData },
  CHURCH186: { ready: true }, Arena160: { inside }, churchEnabled186: () => true,
  cityActive187: () => !!map.layout185, console };
vm.createContext(context);
const resources = read('art-source/city187/resources.js');
vm.runInContext(resources.slice(resources.indexOf('CITY187.material=function(group)')), context);
for (const key of ['unrealD', 'unrealM', 'unrealE']) context.CITY187.textures.set(key, new THREE.DataTexture(new Uint8Array([210, 210, 210, 255]), 1, 1));
vm.runInContext(read('art-source/city187/paving188.js') + '\n' + read('art-source/city187/surfaces.js') + '\n' + read('art-source/city187/jungle188.js'), context);
function fixture() {
  const object = new THREE.Group(), p = [], index = [], metadata = JSON.parse(JSON.stringify(church));
  for (const wall of metadata.walls) {
    // Independent reconstruction of the actual source roof outline and every
    // published recess. The final browser test additionally uses emitted roofs.
    let triangles = THREE.ShapeUtils.triangulateShape(wall.solidBodyPoints.map(p => new THREE.Vector2(p.x, p.z)), [])
      .map(ids => ids.map(i => wall.solidBodyPoints[i]));
    for (const cut of wall.roofCutouts || []) {
      const r = context.cityRect188(cut.x0, cut.z0, cut.x1, cut.z1);
      triangles = triangles.flatMap(t => context.citySubtractConvex188(t, r));
    }
    wall.bodyIndexStart = index.length;
    for (const triangle of triangles) for (let i = 1; i + 1 < triangle.length; i++) {
      const points = [triangle[0], triangle[i], triangle[i + 1]];
      const start = p.length / 3; for (const q of points) p.push(q.x, wall.solidBodyHeight, q.z);
      index.push(start, start + 1, start + 2);
    }
    wall.bodyIndexCount = index.length - wall.bodyIndexStart;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); mesh.name = 'Church186 / sealed native stone terraces'; object.add(mesh);
  object.userData.church186 = metadata;
  object.userData.city187Surfaces = { placements: previous.city187?.surfaces?.placements || [], actualStructureBoxes: [] };
  return object;
}
const tests = [], check = (condition, message) => assert(condition, message);
const offRoot = fixture(), offGeometry = offRoot.children[0].geometry;
mode = 'off'; check(context.cityJungle188(offRoot) === null && offRoot.children.length === 1 && offRoot.children[0].geometry === offGeometry, 'Explicit off changed legacy roof');
tests.push('explicit-off preserves church geometry and adds no draw');
mode = 'all'; const newRoot = fixture(), source = newRoot.children[0].geometry;
const snapshot = [source.attributes.position.array.slice(), source.index.array.slice()];
const report = context.cityJungle188(newRoot), mesh = newRoot.children.find(m => m.userData.city188?.role === 'jungle-coping');
check(report && report.drawCalls === 1 && mesh && newRoot.children.length === 2, 'Roof and ornament batching exceeds one added draw');
check(context.cityJungle188(newRoot) === report && newRoot.children.length === 2, 'Repeated decoration call duplicated geometry');
check(snapshot[0].every((v, i) => source.attributes.position.array[i] === v) && snapshot[1].every((v, i) => source.index.array[i] === v), 'Original roof geometry was modified');
tests.push('one added draw, idempotent construction and untouched source geometry');
const g = mesh.geometry, p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;
for (let i = 0; i < p.count; i++) check(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i) + uv.getX(i) + uv.getY(i)) && Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 2e-5, 'Nonfinite roof vertex or nonunit normal');
check(!mesh.castShadow && mesh.receiveShadow && report.newTextureCount === 0 && report.noPerFrameWork, 'Coping creates shadow/light/texture work');
check(report.walls.length >= 20 && report.nativeTiles.length > 100 && report.ornaments.length >= 15, 'White roof or varied native nodes are missing');
check(new Set(report.ornaments.map(p => p.role)).size === 3, 'All nodes have the same height/role');
tests.push('finite merged vertices, static unshadowed geometry, three visible node heights');
let testedVertices = 0, minClearance = Infinity, cutoutVertices = 0, maxUVError = 0, originalNodeUVComponents = 0;
for (const tile of report.nativeTiles) {
  const wall = map.walls23.find(w => w.id === tile.wallId), sourceModel = context.CITY187.models.get(tile.modelId), t = tile.transform;
  const roof = church.walls.find(w => w.id === wall.id);
  for (let i = tile.vertexStart; i < tile.vertexStart + tile.vertexCount; i++) {
    const point = { x: p.getX(i), z: p.getZ(i) }, d = context.cityEdgeDistance187(point, wall.points);
    check(inside(point, wall.points) && d >= .15 - 3e-5, 'Coping spills over the old blocking footprint'); minClearance = Math.min(minClearance, d);
    for (const cut of roof.roofCutouts || []) if (point.x > cut.x0 + 3e-5 && point.x < cut.x1 - 3e-5 && point.z > cut.z0 + 3e-5 && point.z < cut.z1 - 3e-5) cutoutVertices++;
    check(p.getY(i) > roof.solidBodyHeight + .045 && p.getY(i) < roof.solidBodyHeight + .11, 'Raised coping bevel height is invalid');
  }
  for (const emitted of tile.lineage) {
    const ids = sourceModel.indices.slice(emitted.sourceTriangle * 3, emitted.sourceTriangle * 3 + 3);
    const [a, b, c] = ids.map(k => ({ x: t.x + sourceModel.positions[k * 3] * t.sx, z: t.z + sourceModel.positions[k * 3 + 2] * t.sz }));
    const denominator = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    for (let k = 0; k < 3; k++) {
      const i = g.index.getX(emitted.indexStart + k), x = p.getX(i), z = p.getZ(i);
      const wa = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / denominator;
      const wb = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / denominator, weights = [wa, wb, 1 - wa - wb];
      check(weights.every(w => w > -.001 && w < 1.001), 'Native coping triangle extrapolated outside source');
      for (let channel = 0; channel < 2; channel++) {
        const expected = weights.reduce((s, w, j) => s + w * sourceModel.uv[ids[j] * 2 + channel], 0), actual = channel ? uv.getY(i) : uv.getX(i);
        maxUVError = Math.max(maxUVError, Math.abs(expected - actual));
      }
      testedVertices++;
    }
  }
}
check(!cutoutVertices && testedVertices > 3000 && maxUVError < 4e-5, 'Source recess or original barycentric UV failed');
tests.push('all coping vertices stay within old walls with 0.15 margin and retain facility holes');
tests.push('independent native triangle barycentric UV reconstruction');
for (const ornament of report.ornaments) {
  const model = context.CITY187.models.get(ornament.modelId), wall = map.walls23.find(w => w.id === ornament.wallId);
  check(ornament.minimumClearance >= .15 - 1e-6, 'Ornament footprint escaped protected margin');
  for (let i = 0; i < model.uv.length; i++) {
    const actual = i % 2 ? uv.getY(ornament.vertexStart + (i >> 1)) : uv.getX(ornament.vertexStart + (i >> 1));
    check(Math.abs(actual - model.uv[i]) < 6e-8, 'Carved native ornament UV was regenerated'); originalNodeUVComponents++;
  }
  for (let i = 0; i < ornament.vertexCount; i++) {
    const point = { x: p.getX(ornament.vertexStart + i), z: p.getZ(ornament.vertexStart + i) };
    check(inside(point, wall.points) && context.cityEdgeDistance187(point, wall.points) >= .15 - 3e-5, 'An original ornament vertex crosses navigable space');
  }
}
tests.push('whole original ornament geometry/UV and projection stay inside collision islands');
const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
mesh.material.onBeforeCompile(shader);
check(shader.fragmentShader.includes('jungleLuma188') && shader.fragmentShader.includes('cityMask187'), 'White limestone styling lost native mask adaptation');
for (const slot of ['map', 'metalnessMap', 'roughnessMap', 'emissiveMap']) check(mesh.material[slot] === context.CITY187.material('unreal')[slot], 'Ornaments duplicate native source maps');
tests.push('white limestone shader chains the source R/A material adaptation and shares every texture');
check(JSON.stringify(map) === beforeMap, 'Authoritative map/collision data changed');
delete map.layout185; const legacy = fixture(); check(context.cityJungle188(legacy) === null && legacy.children.length === 1, 'Legacy map receives new jungle art');
tests.push('map data remains exact and old map receives no new roof');
const result = { passed: true, tests, wallCount: report.walls.length, tiles: report.nativeTiles.length, ornaments: report.ornaments.length,
  ornamentRoles: report.ornaments.reduce((s, p) => (s[p.role] = (s[p.role] || 0) + 1, s), {}), triangles: report.triangles, draws: report.drawCalls,
  checkedNativeTileVertices: testedVertices, originalNodeUVComponents, minimumClearance: minClearance, maxUVError, cutoutVertices,
  sourceMapSHA256: crypto.createHash('sha256').update(beforeMap).digest('hex'), sourceSHA256: crypto.createHash('sha256').update(read('art-source/city187/jungle188.js')).digest('hex'),
  visualApprovalGranted: false, hardwareFPSBenchmark: false };
fs.mkdirSync(path.join(root, 'reports/sanctuary'), { recursive: true });
fs.writeFileSync(path.join(root, 'reports/sanctuary/jungle188-cpu.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
