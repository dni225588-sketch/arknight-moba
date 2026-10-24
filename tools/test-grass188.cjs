'use strict';
// Actual Three r150 CPU geometry tests; no foreground browser or game edits.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict'), crypto = require('node:crypto'), { performance } = require('node:perf_hooks');
const root = path.resolve(__dirname, '..'), source = fs.readFileSync(path.join(root, 'art-source/city187/grass188.js'), 'utf8');
const THREE = require(path.join(root, 'game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
const html = fs.readFileSync(path.join(root, 'game/moba_single.html'), 'utf8');
const runtimePath = html.match(/src="(assets\/runtime-05-[^"]+)"/)[1];
const runtime = fs.readFileSync(path.join(root, 'game', runtimePath), 'utf8');
const start = runtime.lastIndexOf('buildReed147=function(){');
const end = runtime.indexOf('/* Static, batched stone geometry.', start);
assert(start > 0 && end > start, 'Final 178 leaf-card baseline was not found');
const baselineSource = runtime.slice(start, end).trim();
assert(baselineSource.includes('narrow reed clumps 178') && baselineSource.includes('spots.length*2'), 'Baseline is not the final optimized 178 representation');
const config = JSON.parse(fs.readFileSync(path.join(root, 'game/lan-config.json'), 'utf8'));
const before = JSON.stringify({ map: config.map, solids: config.solids });
const png = fs.readFileSync(path.join(root, 'game/assets/85d5dfba1a42129548ccce5d99732fae448143a2b3cf0098afc58776ade96e9d.png'));
const textureSource = { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
function inside(p, ps) {
  let yes = false;
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
    const a = ps[i], b = ps[j];
    if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) yes = !yes;
  }
  return yes;
}
function segment(p, a, b) {
  const x = b.x - a.x, z = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)));
  return Math.hypot(p.x - a.x - t * x, p.z - a.z - t * z);
}
function arenaBatch161() {
  const points = [];
  return {
    poly(ps, y) {
      const g = new THREE.ShapeGeometry(new THREE.Shape(ps.map(p => new THREE.Vector2(p.x, -p.z))));
      const p = g.attributes.position, index = g.index;
      for (let i = 0; i < (index?.count || p.count); i++) {
        const k = index ? index.getX(i) : i; points.push(p.getX(k), y, -p.getY(k));
      }
      g.dispose();
    },
    mesh(parent, material, name) {
      if (!points.length) return null;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      g.computeBoundingSphere(); const m = new THREE.Mesh(g, material); m.name = name;
      m.userData.arkOwned = true; parent.add(m); return m;
    }
  };
}
const mapDecor = new THREE.Group();
function cardSurfaceArea(mesh) {
  const m = new THREE.Matrix4(); let sum = 0;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m); const e = m.elements;
    sum += Math.hypot(e[0], e[1], e[2]) * Math.hypot(e[4], e[5], e[6]);
  }
  return sum;
}
const context = vm.createContext({ THREE, MAP: config.map, SOLIDS: config.solids, MAP_ART184: { isNew: () => true },
  MOBILE_BOOT177: false, location: { search: '' }, URLSearchParams, functionalBrushImage162: textureSource,
  renderer: { capabilities: { getMaxAnisotropy: () => 8 } }, BRUSH_VIEW9: {}, mapDecor, performance,
  sRGB: hex => new THREE.Color(hex), arenaBatch161, Arena160: { inside, segment },
  buildReed147: function () {}, clearMapDecor() {
    mapDecor.traverse(o => {
      if (!o.userData.arkOwned) return;
      if (o.geometry && !o.geometry.userData.heroShared179) o.geometry.dispose();
      if (o.material && !o.material.userData.heroShared179) {
        if (o.material.map && !o.material.map.userData.heroShared179 && !o.material.map.userData.artShared180) o.material.map.dispose();
        o.material.dispose();
      }
    }); mapDecor.clear();
  }
});
vm.runInContext(baselineSource, context, { timeout: 10000 });
context.buildReed147();
const baseline = { ...context.buildReed147.audit162, calls: mapDecor.children[0].children.length,
  triangles: context.BRUSH_VIEW9.triangles,
  summedCardSurfaceArea: cardSurfaceArea(mapDecor.children[0].children.find(o => o.isInstancedMesh)) };
context.clearMapDecor();
vm.runInContext(source, context, { timeout: 10000 });
const evaluate = expression => vm.runInContext(expression, context);
const json = expression => JSON.parse(JSON.stringify(evaluate(expression)));
const tests = [], profiles = {};
const check = (name, fn) => { fn(); tests.push(name); };
function build(mobile) {
  context.clearMapDecor(); context.MOBILE_BOOT177 = mobile; context.location.search = '';
  const start = performance.now(); context.buildReed147();
  const report = json('grassReport188()'); report.cpuBuildMS = performance.now() - start;
  report.summedCardSurfaceArea = cardSurfaceArea(evaluate('GRASS188.active.mesh'));
  report.cardSurfaceAreaRatio = report.summedCardSurfaceArea / baseline.summedCardSurfaceArea;
  return report;
}
function verifyCards(profile) {
  const plan = evaluate('grassPlan188()'), active = evaluate('GRASS188.active'), g = active.mesh.geometry;
  const matrix = new THREE.Matrix4(), v = new THREE.Vector3(), probe = new THREE.Vector3();
  let samples = 0, minSolidClearance = Infinity, minBrushClearance = Infinity;
  for (let i = 0; i < active.mesh.count; i++) {
    const spot = plan.spots[Math.floor(i / 2)], ps = config.map.brushes[spot.brush].points28;
    active.mesh.getMatrixAt(i, matrix);
    const a = new THREE.Vector3(-.5, -.02, 0).applyMatrix4(matrix), b = new THREE.Vector3(.5, -.02, 0).applyMatrix4(matrix);
    // Test the entire horizontal card segment, independently from the planner.
    for (let j = 0; j <= 8; j++) {
      probe.copy(a).lerp(b, j / 8); const p = { x: probe.x, z: probe.z };
      assert(inside(p, ps), profile + ': visible card left its functional brush');
      minBrushClearance = Math.min(minBrushClearance, ...ps.map((e, k) => segment(p, e, ps[(k + 1) % ps.length])));
      const solidClearance = Math.min(...config.solids.map(s => Math.hypot(s.x - p.x, s.z - p.z) - s.r));
      assert(solidClearance >= .0249, profile + ': visible card intersects a collision circle');
      minSolidClearance = Math.min(minSolidClearance, solidClearance); samples++;
    }
    for (let k = 0; k < g.attributes.position.count; k++) {
      v.fromBufferAttribute(g.attributes.position, k).applyMatrix4(matrix);
      for (let axis = 0; axis < 3; axis++) assert(v.getComponent(axis) >= profiles[profile].bounds.min[axis] - 1e-5 &&
        v.getComponent(axis) <= profiles[profile].bounds.max[axis] + 1e-5, 'Reported world bounds missed a card vertex');
    }
  }
  profiles[profile].checkedSegmentSamples = samples;
  profiles[profile].minSolidClearance = minSolidClearance;
  profiles[profile].minBrushClearance = minBrushClearance;
}
check('real final-178 baseline is 552 clumps, 4 triangles per clump and two batches', () => {
  assert.equal(baseline.clumps, 552); assert.equal(baseline.triangles, 2208); assert.equal(baseline.calls, 2);
});
profiles.pc = build(false);
check('PC density rises 40–60% relative to the real 178 baseline', () => {
  assert.equal(profiles.pc.baselineClumps, baseline.clumps); assert.equal(profiles.pc.clumps, 808);
  assert(profiles.pc.densityGain >= .40 && profiles.pc.densityGain <= .60);
});
check('PC card vertices and segments stay inside all 39 original polygons and outside SOLIDS', () => verifyCards('pc'));
check('one instanced card batch and original footprint batch preserve the two-call budget', () => {
  const active = evaluate('GRASS188.active'), r = profiles.pc;
  assert.equal(active.root.children.length, 2); assert.equal(r.drawCalls, 2);
  assert(active.mesh.isInstancedMesh); assert.equal(active.mesh.count, r.clumps * 2);
  assert.equal(active.mesh.geometry.index.count / 3, 2); assert.equal(r.triangles, r.clumps * 4);
  assert(!active.root.children.some(o => o.isLight)); assert.equal(active.mesh.onBeforeRender, THREE.Object3D.prototype.onBeforeRender);
  assert.equal(active.mesh.frustumCulled, false); assert.equal(r.perFrameWork, false);
});
check('original image, root-tip vertex color and alpha cutoff are shared without new artwork', () => {
  const shared = evaluate('GRASS188.shared'), color = shared.geometry.attributes.color, uv = shared.geometry.attributes.uv;
  assert.equal(shared.texture.image, textureSource); assert.equal(shared.material.alphaTest, .16);
  assert(shared.texture.userData.artShared180 && shared.material.userData.heroShared179 && shared.geometry.userData.heroShared179);
  assert.equal(shared.material.vertexColors, true);
  for (let i = 0; i < color.count; i++) assert(Math.abs(color.getY(i) - (.80 + .28 * uv.getY(i))) < 1e-6);
});
check('height is exactly 15% above corresponding original 178 formula', () => {
  const plan = evaluate('grassPlan188()');
  for (const spot of plan.spots) {
    const ps = config.map.brushes[spot.brush].points28;
    const edge = Math.min(...ps.map((a, i) => segment(spot, a, ps[(i + 1) % ps.length])));
    const old = (2 + .5 + .5 * Math.sin(spot.x * 1.31 + spot.z * .91)) * (.65 + .35 * Math.min(1, edge / 2));
    assert(Math.abs(spot.cards[0].height / old - 1.15) < 1e-10);
  }
});
check('deterministic rebuild reuses texture, materials and both shared geometries', () => {
  const shared = evaluate('GRASS188.shared'), floor = evaluate('GRASS188.floor'), old = evaluate('GRASS188.active');
  const matrices = Buffer.from(old.mesh.instanceMatrix.array.buffer).toString('base64'); let disposed = 0;
  old.mesh.addEventListener('dispose', () => disposed++);
  context.buildReed147(); const next = evaluate('GRASS188.active');
  assert.equal(disposed, 1); assert.equal(mapDecor.children.length, 1); assert.equal(old.root.parent, null);
  assert.equal(evaluate('GRASS188.shared'), shared); assert.equal(evaluate('GRASS188.floor'), floor);
  assert.equal(Buffer.from(next.mesh.instanceMatrix.array.buffer).toString('base64'), matrices);
});
profiles.mobile = build(true);
check('mobile density rises 20–35% with the same four triangles per clump', () => {
  assert.equal(profiles.mobile.clumps, 702); assert(profiles.mobile.densityGain >= .20 && profiles.mobile.densityGain <= .35);
  assert.equal(profiles.mobile.drawCalls, 2); assert.equal(profiles.mobile.triangles, 2808);
});
check('mobile cards and reported bounds satisfy the same polygon and SOLIDS safety proof', () => verifyCards('mobile'));
check('every functional brush remains represented; no decorative brush or sight extent is introduced', () => {
  for (const p of Object.values(profiles)) {
    assert.equal(p.perBrush.length, 39); assert.equal(p.emptyBrushes, 0);
    assert.equal(p.brushHash, profiles.pc.brushHash); assert.equal(p.solidHash, profiles.pc.solidHash);
    assert(p.functionalOnly && !p.visibilityChanged && !p.collisionChanged);
  }
  assert.equal(JSON.stringify({ map: config.map, solids: config.solids }), before);
});
check('explicit off delegates to the exact original 178 builder', () => {
  context.clearMapDecor(); context.location.search = '?grass188=off'; context.buildReed147();
  assert.equal(context.buildReed147.count, baseline.clumps);
  assert.equal(context.buildReed147.audit162.material, baseline.material);
  assert.equal(json('grassReport188()').active, false);
});
check('legacy layout delegates regardless of the grass188 requested switch', () => {
  context.clearMapDecor(); context.location.search = '?grass188=on';
  const layout = context.MAP.layout185; delete context.MAP.layout185;
  context.buildReed147(); assert.equal(context.buildReed147.count, baseline.clumps);
  assert.equal(json('grassReport188()').active, false); context.MAP.layout185 = layout;
});
check('legacy art selection on the expanded layout also delegates unchanged', () => {
  context.clearMapDecor(); context.MAP_ART184.isNew = () => false;
  context.buildReed147(); assert.equal(context.buildReed147.audit162.material, baseline.material);
  assert.equal(json('grassReport188()').active, false); context.MAP_ART184.isNew = () => true;
});
check('map teardown releases instance buffers but retains exactly one shared cache; explicit release disposes once', () => {
  build(false); const shared = evaluate('GRASS188.shared'), floor = evaluate('GRASS188.floor'), active = evaluate('GRASS188.active');
  let meshDisposed = 0; const counts = new Map(); active.mesh.addEventListener('dispose', () => meshDisposed++);
  for (const resource of [shared.geometry, shared.material, shared.texture, shared.floorMaterial, floor.geometry]) {
    counts.set(resource, 0); resource.addEventListener('dispose', () => counts.set(resource, counts.get(resource) + 1));
  }
  context.clearMapDecor(); assert.equal(meshDisposed, 1); assert.equal(mapDecor.children.length, 0);
  for (const count of counts.values()) assert.equal(count, 0);
  context.grassRelease188(true); context.grassRelease188(true);
  for (const count of counts.values()) assert.equal(count, 1);
  assert.equal(evaluate('GRASS188.shared'), null); assert.equal(evaluate('GRASS188.floor'), null);
});
check('no unapproved artwork, renderer loop, scene lights or high-poly native grass were introduced', () => {
  assert(!/ASSETS147|new THREE\.(?:PointLight|DirectionalLight|SpotLight)|requestAnimationFrame|\.onBeforeRender\s*=/.test(source));
  assert.equal((source.match(/new THREE\.InstancedMesh/g) || []).length, 1);
  assert(!/MAP\.brushes\s*=|SOLIDS\.(?:push|splice)|\.providesConcealment\s*=/.test(source));
});
const report = { passed: true, tests, baseline, profiles, source: 'art-source/city187/grass188.js',
  sourceSHA256: crypto.createHash('sha256').update(source).digest('hex'),
  brushSHA256: crypto.createHash('sha256').update(JSON.stringify(config.map.brushes)).digest('hex'),
  runtimeUsedForBaseline: runtimePath, textureSHA256: crypto.createHash('sha256').update(png).digest('hex'),
  visualReview: 'Pending parent integration and actual GL screenshot review; this is CPU geometry verification, not a device frame-rate benchmark.' };
fs.mkdirSync(path.join(root, 'reports/sanctuary'), { recursive: true });
fs.writeFileSync(path.join(root, 'reports/sanctuary/grass188-cpu.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ passed: true, tests: tests.length, baselineClumps: baseline.clumps,
  pc: { clumps: profiles.pc.clumps, densityGain: profiles.pc.densityGain, calls: profiles.pc.drawCalls },
  mobile: { clumps: profiles.mobile.clumps, densityGain: profiles.mobile.densityGain, calls: profiles.mobile.drawCalls } }, null, 2));
