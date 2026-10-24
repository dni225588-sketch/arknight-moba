'use strict';
// Uses real original meshes, original perimeter contours and the game Navigator.
// It writes no game/config/report files and never opens a browser.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const rootPath = path.resolve(__dirname, '..'), read = file => fs.readFileSync(path.join(rootPath, file), 'utf8');
const THREE = require(path.join(rootPath, 'game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
const { Navigator } = require('../game/lan-core.cjs');
const map = JSON.parse(read('game/lan-config.json')).maps17['sanctuary-forest-185'].map, before = JSON.stringify(map);
const runtimePath = read('game/moba_single.html').match(/src="(assets\/runtime-05-[^"]+)"/)[1], runtime = read('game/' + runtimePath);
const first = runtime.indexOf('function arenaBoundaryPlan182('), last = runtime.indexOf('function arenaBoundary182(', first);
assert(first >= 0 && last > first, 'Actual low boundary plan missing');
const models = JSON.parse(read('art-source/city187/native/city-candidates.json')).models, materials = new Map();
const source = read('art-source/city187/boundary.js'); new vm.Script(source);
const sandbox = { THREE, MAP: map, MOBILE_BOOT177: false, enabled: true,
  CITY187: { mode: 'all', models: new Map(models.map(m => [m.id, m])), material: group => {
    if (!materials.has(group)) { const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); m.userData.heroShared179 = true; materials.set(group, m); }
    return materials.get(group);
  } }, cityActive187: () => sandbox.enabled && sandbox.CITY187.mode !== 'off' };
vm.createContext(sandbox); vm.runInContext(runtime.slice(first, last) + '\n' + source, sandbox);
const nav = new Navigator(map.solids23, map.halfX, map.duel149h); nav.setArena160(map);
const distance = (p, a, b) => {
  const x = b.x - a.x, z = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)));
  return Math.hypot(p.x - a.x - x * t, p.z - a.z - z * t);
};
const inside = (p, poly) => { let yes = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) yes = !yes; } return yes; };
function scene() {
  const root = new THREE.Group(), base = sandbox.arenaBoundaryPlan182(map.walls23, map.halfX, map.halfZ), ps = [], cs = [], uv = [];
  for (const t of base.triangles) { for (const p of t.v) ps.push(...p); for (let i = 0; i < 3; i++) cs.push(...t.col); for (const u of t.uv) uv.push(...u); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  const old = new THREE.Mesh(g, sandbox.CITY187.material('old')); old.name = 'Arena182 / low continuous perimeter wall'; root.add(old);
  return { root, old, base };
}
const results = [];
for (const mode of ['sample', 'all', 'off']) {
  sandbox.CITY187.mode = mode; const { root, old, base } = scene(), report = sandbox.cityBoundary187(root);
  if (mode === 'off') { assert.equal(report, null); assert.equal(root.children.length, 1); assert.equal(old.visible, true); continue; }
  assert.equal(old.visible, false); assert.equal(root.children.length - 1, mode === 'sample' ? 4 : 3);
  assert(report.drawCalls <= (mode === 'sample' ? 4 : 3)); assert(report.triangles < 75000, JSON.stringify({ mode, triangles: report.triangles, instances: report.instances.length, upper: report.upperInnerContour.length, cap: report.capCovers })); assert(report.instances.length > 30);
  assert.equal(report.widths.nominal, 2.2); assert.equal(report.widths.cap, 2.4); assert.equal(report.heights.bottom, -2.42);
  assert.equal(report.heights.wall, 4); assert.equal(report.heights.pier, 4.8); assert.equal(report.heights.base, .30);
  assert.equal(report.heights.capBase, 3.78); assert.equal(report.heights.capBed, 3.98);
  assert.equal(report.capCovers.recessedBed, 3.98); assert.equal(report.capCovers.coverTop, 4);
  assert(report.piers.every(p => p.top === 4.8));
  for (const p of report.innerContour) assert(base.ring.some(q => Math.hypot(q.inner[0] - p.x, q.inner[1] - p.z) < 1e-8), 'inner line moved');
  for (const edge of base.ring) assert(Math.min(...report.innerContour.map((a, i) => distance({ x: edge.inner[0], z: edge.inner[1] }, a, report.innerContour[(i + 1) % report.innerContour.length]))) < 1e-6, 'inner line simplified across a source corner');
  assert(report.upperInnerContour.length < report.innerContour.length * .55, 'upper wall still follows pixel steps');
  assert(report.upperInnerContour.some((a, i) => { const b = report.upperInnerContour[(i + 1) % report.upperInnerContour.length]; return Math.hypot(a.x - b.x, a.z - b.z) > 12; }), 'no continuous architectural runs');
  assert(report.capCovers.tiles > 30 && report.capCovers.perCoverUV, 'wall crown has no separate stone covers');
  assert(report.piers.some(p => p.role === 'original-corner-pier'), 'real corner nodes absent');
  const structural = root.getObjectByName('City187 / boundary / stone'); assert(structural);
  for (let i = report.capCovers.start; i < report.capCovers.start + report.capCovers.count; i += 3) {
    const uv = structural.geometry.attributes.uv, ids = [0, 1, 2].map(k => structural.geometry.index.getX(i + k));
    const u = ids.map(id => uv.getX(id)), v = ids.map(id => uv.getY(id));
    assert(u.every(x => x >= -.00001 && x <= 1.00001) && v.every(x => x >= -.00001 && x <= 1.00001), 'cap UV spans more than one physical cover');
    assert(Math.max(...u) - Math.min(...u) <= 1 && Math.max(...v) - Math.min(...v) <= 1, 'cap interpolates a wrapped atlas discontinuity');
  }
  const crown = report.closedSurfaces.find(face => face.name === 'sealed-wall-crown');
  assert(structural.geometry.attributes.color); assert(Math.abs(structural.geometry.attributes.color.getX(structural.geometry.index.getX(crown.start)) - .76) < 1e-6, 'recessed cap joint lost its grey stone value');
  let checkedSurfaces = 0, outsideBoard = 0;
  for (const face of report.closedSurfaces) {
    assert(face.count > 0, 'empty closure surface ' + face.name); checkedSurfaces++;
    const g = structural.geometry, p = g.attributes.position;
    for (let i = face.start; i < face.start + face.count; i += 3) {
      const ids = [0, 1, 2].map(k => g.index.getX(i + k));
      const vertices = ids.map(n => ({ x: p.getX(n), z: p.getZ(n), y: p.getY(n) }));
      const points = vertices.concat(vertices.map((a, k) => { const b = vertices[(k + 1) % 3]; return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }; }));
      points.push({ x: vertices.reduce((n, p) => n + p.x, 0) / 3, z: vertices.reduce((n, p) => n + p.z, 0) / 3 });
      for (const point of points) {
        const near = Math.min(...report.innerContour.map((a, k) => distance(point, a, report.innerContour[(k + 1) % report.innerContour.length])));
        assert(!inside(point, report.innerContour) || near < 4e-5, 'support face entered legal field');
        if (Math.max(Math.abs(point.x), Math.abs(point.z)) > map.halfX + .05) outsideBoard++;
        if (vertices.every(p => p.y > .1)) assert(!nav.walkClear24(point.x, point.z), 'wall entered actual navigable road/highground');
      }
    }
  }
  assert.equal(checkedSurfaces, mode === 'sample' ? 22 : 20);
  // Independent rays through the actual structural triangles must enter at the
  // roof and exit at the sealed bottom; sideways rays check front and back.
  const supportGeometry = structural.geometry.clone(); supportGeometry.setIndex(Array.from(structural.geometry.index.array).slice(0, report.supportSurfacesIndexEnd)); supportGeometry.computeBoundingSphere();
  const support = new THREE.Mesh(supportGeometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); support.updateMatrixWorld();
  const ray = new THREE.Raycaster(), hits = (origin, direction) => {
    ray.set(origin, direction); return ray.intersectObject(support).map(v => v.distance).filter((v, i, a) => !i || Math.abs(v - a[i - 1]) > 5e-4);
  };
  let rayTests = 0;
  for (let i = 0; i < report.upperInnerContour.length; i += 2) {
    const a = report.upperInnerContour[i], b = report.upperInnerContour[(i + 1) % report.upperInnerContour.length], len = Math.hypot(a.x - b.x, a.z - b.z);
    if (len < 1.0) continue;
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, ox = (b.z - a.z) / len, oz = -(b.x - a.x) / len;
    if (mode === 'sample') { const angle = Math.atan2(z, x); if (angle < report.sampleInterval[0] + .03 || angle > report.sampleInterval[1] - .03) continue; }
    const h = hits(new THREE.Vector3(x + ox * 1.1, 8, z + oz * 1.1), new THREE.Vector3(0, -1, 0));
    assert.equal(h.length, 2, 'support is open or doubled through roof/floor'); assert(Math.abs(h[0] - 4.02) < 1e-4); assert(Math.abs(h[1] - 10.42) < 1e-4);
    const side = hits(new THREE.Vector3(x - ox * .5, 1.1, z - oz * .5), new THREE.Vector3(ox, 0, oz));
    assert(side.length >= 2, 'support has no opaque front/back'); assert(Math.abs(side[0] - .66) < 1e-3, JSON.stringify({ mode, i, side, a, b }));
    // Swallowed short concave notches can make the outward support thicker.
    assert(side[1] >= 2.538 && side[1] < 3.8, JSON.stringify({ mode, i, side, a, b, faces: ray.intersectObject(support).map(hit=>({distance:hit.distance,name:report.closedSurfaces.find(f=>hit.faceIndex*3>=f.start&&hit.faceIndex*3<f.start+f.count)?.name})) }));
    const upperSide = hits(new THREE.Vector3(x - ox * .5, 2.9, z - oz * .5), new THREE.Vector3(ox, 0, oz));
    assert(upperSide.length >= 2 && Math.abs(upperSide[0] - .66) < 1e-3 && upperSide[1] >= 2.538, 'upper storey is open or no taller than the old wall');
    const waist = hits(new THREE.Vector3(x - ox * .5, 2.04, z - oz * .5), new THREE.Vector3(ox, 0, oz));
    assert(waist.length >= 2 && Math.abs(waist[0] - .5) < 1e-3 && waist[1] >= 2.698, 'waist band has no sealed projecting stone layer'); rayTests += 4;
  }
  assert(rayTests >= (mode === 'sample' ? 2 : 12)); if (mode === 'all') assert(outsideBoard > 0, 'narrow corners were compressed instead of supported outside board');
  for (const instance of report.instances) {
    const model = sandbox.CITY187.models.get(instance.id), mesh = root.getObjectByName('City187 / boundary / ' + instance.group), g = mesh.geometry, t = instance.transform, co = Math.cos(t.yaw), si = Math.sin(t.yaw);
    for (let i = 0; i < model.positions.length / 3; i++) {
      const n = instance.vertexStart + i;
      assert(Math.abs(g.attributes.uv.getX(n) - model.uv[i * 2]) < 6e-8 && Math.abs(g.attributes.uv.getY(n) - model.uv[i * 2 + 1]) < 6e-8, 'native UV changed');
      const x = t.x + co * model.positions[i * 3] * t.scale - si * model.positions[i * 3 + 2] * t.scale,
        z = t.z + si * model.positions[i * 3] * t.scale + co * model.positions[i * 3 + 2] * t.scale;
      assert(Math.abs(g.attributes.position.getX(n) - x) < 2e-5 && Math.abs(g.attributes.position.getZ(n) - z) < 2e-5);
      const sy = t.scaleY ?? t.scale, y = t.y + model.positions[i * 3 + 1] * sy;
      assert(Math.abs(g.attributes.position.getY(n) - y) < 1e-6, 'native height does not use its declared vertical scale');
      let nx = model.normals[i * 3] / t.scale, ny = model.normals[i * 3 + 1] / sy, nz = model.normals[i * 3 + 2] / t.scale, nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      assert(Math.abs(g.attributes.normal.getX(n) - (co * nx - si * nz)) < 1e-6 && Math.abs(g.attributes.normal.getY(n) - ny) < 1e-6 && Math.abs(g.attributes.normal.getZ(n) - (si * nx + co * nz)) < 1e-6, 'nonuniform pier normal was not inverse-scaled');
      assert(!inside({ x, z }, report.innerContour), 'original facade entered walkable side');
    }
    for (let k = 0; k < model.indices.length; k++) assert.equal(g.index.getX(instance.indexStart + k), instance.vertexStart + model.indices[k], 'native winding/index changed');
  }
  const lowerFacades = report.instances.filter(i => i.id === 'S_Outworld_WallB_18' && i.role.endsWith('-lower')),
    upperFacades = report.instances.filter(i => i.id === 'S_Outworld_WallB_18' && i.role.endsWith('-upper'));
  assert(lowerFacades.length > 20 && lowerFacades.length === upperFacades.length, 'boundary lacks matching original facade storeys');
  assert(lowerFacades.every(i => i.transform.y === .30 && i.transform.scale < 2));
  assert(upperFacades.every(i => i.transform.y === 2.1 && i.transform.scale === lowerFacades[0].transform.scale), 'facade was stretched into a single oversized panel');
  for (const mesh of root.children.filter(x => x !== old)) { assert(mesh.userData.arkOwned); assert(mesh.material.userData.heroShared179); for (const attr of Object.values(mesh.geometry.attributes)) assert(attr.array.every(Number.isFinite)); }
  assert.equal(JSON.stringify(map), before, 'art mutated collision/map');
  results.push({ mode, drawCalls: report.drawCalls, triangles: report.triangles, instances: report.instances.length,
    upperSegments: report.upperInnerContour.length, footSegments: report.innerContour.length, piers: report.piers.length, cornerPiers: report.piers.filter(p => p.role === 'original-corner-pier').length,
    capCovers: report.capCovers.tiles, closureSurfaces: checkedSurfaces, independentRayTests: rayTests, outwardSupportSamples: outsideBoard, unchangedNavigation: true });
}
sandbox.enabled = false; sandbox.CITY187.mode = 'all'; { const { root, old } = scene(); assert.equal(sandbox.cityBoundary187(root), null); assert(old.visible); }
sandbox.enabled = true; sandbox.CITY187.models.delete('S_Outworld_WallB_18'); assert.throws(() => sandbox.cityBoundary187(scene().root), /native mesh is missing/);
console.log(JSON.stringify({ passed: true, runtimePath, results, realModels: true, realNavigator: true, noFilesWritten: true }, null, 2));
