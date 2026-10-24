// CPU validation only; does not launch a browser or change the game package.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const assetDir = path.join(root, 'game/assets');
const THREE = require(path.join(assetDir, '72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
const runtimeName = fs.readdirSync(assetDir).find(p => p.startsWith('runtime-05-'));
const runtime = fs.readFileSync(path.join(assetDir, runtimeName), 'utf8');
const forest = fs.readFileSync(path.join(__dirname, 'forest.js'), 'utf8');
const sourceMap = JSON.parse(fs.readFileSync(path.join(__dirname, 'forest-map185.json'), 'utf8'));
function fn(name) { const i = runtime.indexOf('function ' + name + '('); assert(i >= 0); const j = runtime.indexOf('\nfunction ', i + 10); return runtime.slice(i, j); }
function segment(p, a, b) { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t); }
function inside(p, ps) { let yes = false; for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) { const a = ps[i], b = ps[j]; if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) yes = !yes; } return yes; }
function contains(p, ps) { return inside(p, ps) || ps.some((a, i) => segment(p, a, ps[(i + 1) % ps.length]) < 2e-4); }
const results = [];
for (const mobile of [false, true]) {
  const MAP = structuredClone(sourceMap), before = JSON.stringify(MAP);
  const building = w => { const xs = w.points.map(p => p.x), zs = w.points.map(p => p.z); return Math.max(...xs) - Math.min(...xs) <= 22 && Math.max(...zs) - Math.min(...zs) <= 22 && [MAP.allyBase, MAP.enemyBase, ...MAP.towersA, ...MAP.towersE].filter(Boolean).some(p => inside(p, w.points)); };
  const high = w => !building(w) && MAP.surfaces28.some(s => s.kind === 'base' && w.points.every(p => contains(p, s.points)));
  let legacyCalls = 0;
  const ctx = { THREE, MAP, Arena160: { inside, segment }, MOBILE_BOOT177: mobile,
    MAP_ART184: { isNew: () => true }, VERDANT185: { ready: true, stoneTexture: new THREE.Texture(), barkTexture: new THREE.Texture(), mossTexture: new THREE.Texture() },
    buildingFootprint167: building, sanctuaryColumnWall183: (root, w) => high(w) || !!w.sanctuarySeal183,
    arenaWallAO162() {}, arenaWalls163() { legacyCalls++; } };
  vm.createContext(ctx);
  for (const n of ['arenaOutline161', 'arenaWallSeed163', 'arenaWallHeight163', 'arenaBatch161']) vm.runInContext(fn(n), ctx);
  vm.runInContext(forest, ctx);
  const scene = new THREE.Group(), start = performance.now(); ctx.arenaWalls163(scene); const buildMs = performance.now() - start;
  assert.equal(legacyCalls, 0, 'New ruins must replace, not layer over, mountain meshes');
  const meshes = scene.children.filter(m => m.name.startsWith('Forest185 /'));
  const footprints = MAP.walls23.filter(w => !building(w) && !high(w) && !w.sanctuarySeal183 && !['sr-wall-044', 'sr-wall-045'].includes(w.id));
  let outside = 0, badCentres = 0, degenerate = 0, nonfinite = 0, minArea = Infinity, maxHeight = 0;
  for (const mesh of meshes) {
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const q = { x: p.getX(i), z: p.getZ(i) }; maxHeight = Math.max(maxHeight, p.getY(i));
      if (![q.x, q.z, p.getY(i)].every(Number.isFinite)) nonfinite++;
      if (!footprints.some(w => contains(q, w.points))) { outside++; if (process.argv.includes('--debug') && outside < 6) console.log('OUTSIDE', mesh.name, q, p.getY(i)); }
    }
    for (let i = 0; i < p.count; i += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1), c = new THREE.Vector3().fromBufferAttribute(p, i + 2);
      const area = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; minArea = Math.min(minArea, area); if (area < 1e-8) degenerate++;
      const centre = a.clone().add(b).add(c).multiplyScalar(1 / 3);
      if (!footprints.some(w => contains({ x: centre.x, z: centre.z }, w.points))) { badCentres++; if (process.argv.includes('--debug') && badCentres < 8) console.log('BAD CENTRE', mesh.name, a.toArray(), b.toArray(), c.toArray()); }
    }
    assert.deepEqual(Object.keys(mesh.userData.forest185).sort(), ['collision', 'decorativeOnly', 'grantsConcealment']);
    assert.equal(mesh.userData.forest185.decorativeOnly, true); assert.equal(mesh.userData.forest185.collision, false); assert.equal(mesh.userData.forest185.grantsConcealment, false);
    const material = mesh.material, shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
    assert(['stone', 'moss', 'metal', 'recess'].includes(material.userData.forest185.role));
    material.onBeforeCompile(shader); assert(shader.vertexShader.includes('void main()')); assert(shader.fragmentShader.includes('void main()'));
  }
  let coverageWorst = 0;
  for (const w of footprints) {
    const ps = ctx.forestClean185(w.points), cells = ctx.forestCells185(ps, 7.4, 6.2, 123);
    const sum = cells.reduce((s, c) => s + ctx.forestArea185(c.points), 0), area = ctx.forestArea185(ps);
    const gap = Math.abs(sum - area) / area; if (process.argv.includes('--debug') && gap > .005) console.log('COVERAGE',w.id,area,sum,gap);
    coverageWorst = Math.max(coverageWorst, gap);
  }
  const report = { mobile, buildMs: +buildMs.toFixed(1), ...scene.userData.forest185, outside, badCentres, degenerate, nonfinite, minArea, maxHeight, coverageWorst, mapUnchanged: JSON.stringify(MAP) === before };
  delete report.wallRecords; delete report.preservedWalls;
  results.push(report);
  console.log(JSON.stringify(report));
  assert.equal(report.mapUnchanged, true); assert.equal(nonfinite, 0); assert.equal(outside, 0); assert.equal(badCentres, 0); assert.equal(degenerate, 0); assert(coverageWorst < .004); assert(meshes.length <= 4);
  assert.equal(report.groves, 0); assert.equal(report.mushrooms, 0); assert(report.columns > 0 && report.altars > 0); assert(maxHeight < 8);
  assert(report.triangles < 65000); assert.equal(report.noPerFrameWork, true);
  for (const reason of ['old-profile', 'no-layout185', 'textures-loading']) {
    const previousLayout = MAP.layout185;
    if (reason === 'old-profile') ctx.MAP_ART184.isNew = () => false;
    if (reason === 'no-layout185') delete MAP.layout185;
    if (reason === 'textures-loading') ctx.VERDANT185.ready = false;
    const fallback = new THREE.Group(), beforeFallback = legacyCalls;
    ctx.arenaWalls163(fallback); assert.equal(fallback.children.length, 0); assert.equal(legacyCalls, beforeFallback + 1);
    ctx.MAP_ART184.isNew = () => true; MAP.layout185 = previousLayout; ctx.VERDANT185.ready = true;
  }
  MAP.id = 'editor-custom-185'; assert.equal(ctx.forestEnabled185(), true, 'Custom 185 layouts inherit sanctuary art');
}
if (process.argv.includes('--save')) fs.writeFileSync(path.join(__dirname, 'validation-forest.json'), JSON.stringify({ runtimeName, results }, null, 2) + '\n');
