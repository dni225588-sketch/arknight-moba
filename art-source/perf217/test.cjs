'use strict';

// Run without a browser. Use the shipped Three r150 and the actual generated
// highland walls or Laterano basilicas to exercise streaming and shadow restores.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const repo = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(file, 'utf8');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
assert(process.argv[2], 'Usage: node art-source/perf217/test.cjs .local/crown216/c13.json');
const receipt = JSON.parse(read(path.resolve(repo, process.argv[2])));
const sourceText = read(path.join(repo, receipt.source));
assert.equal(sha(sourceText), receipt.sourceSHA256);
const source = JSON.parse(sourceText);
assert.equal(receipt.game, source.game);
const game = path.join(repo, source.game);
const THREE = require(path.join(game, 'assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
assert.equal(THREE.REVISION, '150');
const runtime = read(path.join(game, 'assets', source.runtime));
const runtimeSHA256 = sha(runtime);
assert.equal(runtimeSHA256, source.runtimeSHA256);
assert.equal(runtimeSHA256, receipt.fingerprint.runtimeSHA256);
assert.equal(sha(read(path.join(game, 'lan-config.json'))), receipt.fingerprint.configSHA256);
function section(begin, end) {
  const a = runtime.indexOf(begin), b = runtime.indexOf(end, a);
  assert(a >= 0 && b > a);
  return runtime.slice(a, b);
}

const root = new THREE.Group();
const context = vm.createContext({THREE, MAP: require(path.join(game, 'lan-config.json')).map, root,
  arenaColor161: value => new THREE.Color(value).toArray()});
const invoke = code => vm.runInContext(code, context);
invoke(section('const MAP_PERFORMANCE167=', 'function performanceMapAttached167('));
invoke(section('function performanceFullMap167(', 'const performanceRender167='));
invoke(section('function arenaBatch161(){', 'function arenaColor161('));
const laterano = receipt.mapArtId === 'laterano216';
if (laterano) {
  invoke(section('function lateranoSanctum216(root)', 'function lateranoFloor216(').split('// MAP-216')[0]);
  invoke('lateranoSanctum216(root)');
} else {
  assert.equal(receipt.mapArtId, 'crown216');
  const inside = section('const Arena160=(()=>{', 'function segment(p,a,b)').split('function inside(p,ps)')[1];
  invoke('function inside(p,ps)' + inside + '\nconst Arena160 = {inside};');
  invoke(section('function cityEdgeDistance187(', 'function cityNearestLane187('));
  invoke(section('const CROWN_GATE_ENDS216 =', 'function crownThresholds216('));
  invoke('highland216(root)');
}
const mesh = root.children[0], geometry = mesh.geometry, positions = geometry.attributes.position;
const full = invoke('mapBatches167[0].full');
assert.equal(mesh.userData.mapCull167, true);
assert.equal(full.length / 3, laterano ? 40744 : 25956);
assert.equal(geometry.index.array.BYTES_PER_ELEMENT, 4);
const camera = new THREE.OrthographicCamera(-25, 25, 18, -18, .1, 450);
context.camera = camera;
let gpu = full.slice(), version = geometry.index.version, partialUploads = 0;
const counts = [];
function inspect(label, x, z, flush = true) {
  camera.position.set(x, 100, z + 10);
  camera.lookAt(x, 0, z);
  camera.updateMatrixWorld();
  invoke('performanceCullMap167(camera)');
  const buffer = geometry.index, count = geometry.drawRange.count;
  const expected = buffer.array.subarray(0, count);
  const drawn = new Set();
  for (let i = 0; i < count; i += 3) {
    const a = expected[i];
    assert.equal(a % 3, 0);
    assert.equal(expected[i + 1], a + 1);
    assert.equal(expected[i + 2], a + 2);
    drawn.add(a);
  }
  assert.equal(drawn.size, count / 3);
  const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < positions.count; i += 3) {
    box.makeEmpty();
    for (let j = 0; j < 3; j++) box.expandByPoint(v.fromBufferAttribute(positions, i + j));
    if (frustum.intersectsBox(box)) assert(drawn.has(i), `Missing triangle ${i / 3} at ${label}`);
  }
  if (flush && version !== buffer.version) {
    const range = buffer.updateRange;
    assert(range.offset >= 0 && range.count > 0);
    assert(range.offset + range.count <= buffer.count);
    if (range.offset > 0) partialUploads++;
    gpu.set(buffer.array.subarray(range.offset, range.offset + range.count), range.offset);
    range.count = -1;
    version = buffer.version;
  }
  if (flush) assert.deepEqual(gpu.subarray(0, count), expected);
  counts.push([label, count / 3]);
}

const base = laterano ? 119 : 80;
inspect('blue base', -base, -base);
assert(counts[0][1] > 0 && counts[0][1] < full.length / 3);
inspect('mid river', 0, 0);
assert.equal(counts[1][1], 0);
inspect('red base', base, base, false);
inspect('before pending upload', 107, 93);
for (let n = base - 50; n < base + 50; n += 8) inspect('crossing cell ' + n, n, base + 4);
assert(partialUploads > 0, 'camera must exercise partial suffix writes');
invoke('performanceFullMap167()');
assert.deepEqual(geometry.index.array, full);
assert.equal(geometry.drawRange.count, full.length);
// Before the shadow upload is consumed the next camera must retain that dirty range.
inspect('after full shadow', -113, -102);
mesh.visible = false;
const hiddenVersion = geometry.index.version;
invoke('performanceCullMap167(camera)');
assert.equal(geometry.index.version, hiddenVersion);
mesh.visible = true;
inspect('visible again', 118, 119);

const small = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
small.name = 'Arena / test indexed boundary';
small.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-32,0,-10, -40,4,2, 115,9,2, -100,0,0], 3));
const ids = Array.from({length: 1000}, (_, i) => i % 2 ? [0, 1, 2] : [0, 1, 3]).flat();
small.geometry.setIndex(ids);
context.small = small;
small.rotation.y = .6;
small.position.x = 6;
small.material.transparent = true;
assert.equal(invoke('performanceBatchMesh167(small)'), null);
small.material.transparent = false;
assert(invoke('performanceBatchMesh167(small)'));
assert.equal(small.geometry.index.array.BYTES_PER_ELEMENT, 2);
assert.equal(invoke('performanceBatchMesh167(small)'), null);
for (const cell of invoke('mapBatches167[1].cells')) {
  for (const i of cell.ids) {
    const p = new THREE.Vector3().fromBufferAttribute(small.geometry.attributes.position, i).applyMatrix4(small.matrixWorld);
    assert(cell.box.clone().expandByScalar(1e-10).containsPoint(p));
  }
}
console.log(JSON.stringify({passed: true, revision: THREE.REVISION, tag: receipt.tag, runtimeSHA256, mesh: mesh.name,
  originalTriangles: full.length / 3, testedViews: counts.length, baseTriangles: counts[0][1], riverTriangles: counts[1][1], partialUploads}));
