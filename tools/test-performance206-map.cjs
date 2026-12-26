'use strict';
// Focused CPU geometry contracts. This is not a GPU/frame-rate acceptance.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), vm = require('node:vm');
const root = path.resolve(__dirname, '..'), layer = require('../art-source/performance206/map.cjs');
const meta = JSON.parse(fs.readFileSync(path.join(root, 'docs/releases/HEX-007-b1-source.json')));
const game = [meta.game, 'frozen/hex206-preview/game'].find(p => fs.existsSync(path.join(root, p, 'assets', meta.runtime)));
assert(game, 'Restore the current frozen206 source before testing');
const THREE = require(path.join(root, game, 'assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
const runtime = fs.readFileSync(path.join(root, game, 'assets', meta.runtime), 'utf8');
const tests = [];
function check(name, fn) { fn(); tests.push(name); }
function fixture() {
  const positions = [], indices = [];
  for (let i = 0; i < 1200; i++) {
    const x = i % 2 ? 80 : -80, j = positions.length / 3;
    // The last triangle spans cells and has a vertex inside the left camera.
    positions.push(...(i === 1199 ? [-80, 0, 0, 80, 0, 0, 80, 1, 0] : [x - 1, 0, 0, x + 1, 0, 0, x, 1, 0]));
    indices.push(j, j + 1, j + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(positions.map(() => .5).slice(0, positions.length / 3 * 2), 2));
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(indices), 1));
  const material = new THREE.MeshStandardMaterial(), mesh = new THREE.Mesh(geometry, material), scene = new THREE.Group();
  mesh.name = 'City188 / white jungle coping and carved height nodes'; mesh.userData.arkOwned = true;
  mesh.castShadow = false; scene.add(mesh); scene.updateWorldMatrix(true, true);
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, .1, 100);
  function move(x) { camera.position.set(x, 0, 20); camera.lookAt(x, 0, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); }
  move(-80);
  const culler = layer.createCityMapCuller206(THREE, { now: () => 0 });
  return { mesh, geometry, material, scene, camera, move, culler, full: indices };
}
check('exact reversible/idempotent runtime layer and markers', () => {
  const patched = layer.patchRuntime(runtime);
  assert.equal(layer.stripRuntime(patched), runtime); assert.equal(layer.patchRuntime(patched), patched);
  assert.throws(() => layer.stripRuntime(runtime + layer.BEGIN));
});
check('stable triangle order, complete cross-cell triangle and unchanged draw resources', () => {
  const f = fixture(), index = f.geometry.index, attributes = { ...f.geometry.attributes };
  assert.equal(f.culler.scan(f.scene), 1); f.culler.cull(f.camera);
  const count = f.geometry.drawRange.count, drawn = Array.from(index.array.slice(0, count));
  assert(count > 0 && count < f.full.length);
  assert(drawn.includes(1199 * 3), 'Long triangle crossing cell boundary disappeared');
  for (let i = 3; i < drawn.length; i += 3) assert(drawn[i] > drawn[i - 3], 'Source triangle order changed');
  assert.equal(f.geometry.index, index); assert.equal(f.mesh.geometry, f.geometry); assert.equal(f.mesh.material, f.material);
  for (const key of Object.keys(attributes)) assert.equal(f.geometry.attributes[key], attributes[key]);
  const uploads = f.culler.stats().indexUploads, version = index.version;
  f.culler.cull(f.camera); assert.equal(f.culler.stats().indexUploads, uploads); assert.equal(index.version, version);
  f.move(80); f.culler.cull(f.camera); assert(f.culler.stats().indexUploads > uploads);
  f.culler.clear(); assert.deepEqual(Array.from(index.array), f.full); assert.deepEqual(f.geometry.drawRange, { start: 0, count: Infinity });
});
check('camera motion with identical cell mask makes no index upload', () => {
  const f = fixture(); f.culler.scan(f.scene); f.culler.cull(f.camera); const uploads = f.culler.stats().indexUploads;
  f.move(-79.99); f.culler.cull(f.camera); assert.equal(f.culler.stats().indexUploads, uploads);
});
check('disable/invalid camera restores complete original index and range', () => {
  const f = fixture(); f.culler.scan(f.scene); f.culler.cull(f.camera); f.culler.setEnabled(false);
  assert.deepEqual(Array.from(f.geometry.index.array), f.full); assert.equal(f.geometry.drawRange.count, Infinity);
  f.culler.setEnabled(true); f.culler.cull(f.camera); f.culler.cull({});
  assert.deepEqual(Array.from(f.geometry.index.array), f.full); assert.equal(f.geometry.drawRange.count, Infinity);
});
check('unsupported material, shadow, sharing, partial draw and invalid input remain intact', () => {
  for (const mutation of [f => { f.material.transparent = true; }, f => { f.mesh.castShadow = true; },
    f => { f.scene.add(f.mesh.clone()); }, f => { f.geometry.setDrawRange(0, 30); },
    f => { f.geometry.index.array[0] = 65535; }, f => { f.geometry.attributes.position.array[0] = NaN; },
    f => { f.mesh.name = 'Church186 / sealed native stone terraces'; }]) {
    const f = fixture(); mutation(f); const before = f.geometry.index.array.slice(), range = { ...f.geometry.drawRange };
    assert.equal(f.culler.scan(f.scene), 0); f.culler.cull(f.camera);
    assert.deepEqual(f.geometry.index.array, before); assert.deepEqual(f.geometry.drawRange, range);
  }
});
check('static camera still retires changed position identities/versions and world transforms', () => {
  for (const mutation of [f => { f.geometry.setAttribute('position', f.geometry.attributes.position.clone()); },
    f => { f.geometry.attributes.position.needsUpdate = true; },
    f => { f.mesh.position.x = 10; f.scene.updateWorldMatrix(true, true); },
    f => { f.mesh.castShadow = true; }, f => { f.material.transparent = true; }]) {
    const f = fixture(); f.culler.scan(f.scene); f.culler.cull(f.camera); mutation(f); f.culler.cull(f.camera);
    assert.equal(f.culler.stats().activeMeshes, 0); assert.deepEqual(Array.from(f.geometry.index.array), f.full);
    assert.equal(f.geometry.drawRange.count, Infinity);
  }
});
check('outermost build/clear and scene hook preserve existing calls and renderer scope', () => {
  const calls = [], scene = { onBeforeRender() { calls.push('prior-scene'); } }, renderer = {}, mapDecor = {};
  const context = { THREE: {}, scene, renderer, mapDecor, window: {}, URLSearchParams, location: { search: '?expTest=1' },
    createCityMapCuller206: () => ({ clear: () => calls.push('clear'), scan: root => { assert.equal(root, mapDecor); calls.push('scan'); },
      cull: () => calls.push('cull'), stats: () => ({}), setEnabled() {} }),
    buildArena160: Object.assign(function (x) { calls.push('build'); return x; }, { marker: 'preserved' }),
    clearMapDecor() { calls.push('prior-clear'); return 7; } };
  vm.runInNewContext('(' + layer.installCityMapCulling206.toString() + ')()', context);
  assert.deepEqual(calls.splice(0), ['scan']);
  assert.equal(context.buildArena160(12), 12); assert.equal(context.buildArena160.marker, 'preserved');
  assert.deepEqual(calls.splice(0), ['clear', 'build', 'scan']);
  scene.onBeforeRender(renderer, scene, {}); assert.deepEqual(calls.splice(0), ['prior-scene', 'cull']);
  scene.onBeforeRender({}, scene, {}); assert.deepEqual(calls.splice(0), ['prior-scene']);
  assert.equal(context.clearMapDecor(), 7); assert.deepEqual(calls, ['clear', 'prior-clear']);
});
check('later external index owner is preserved rather than overwritten during retirement', () => {
  const f = fixture(); f.culler.scan(f.scene); f.culler.cull(f.camera);
  const replacement = new THREE.BufferAttribute(new Uint16Array([0, 1, 2]), 1);
  f.geometry.setIndex(replacement); f.geometry.setDrawRange(0, 3); f.culler.cull(f.camera); f.culler.clear();
  assert.equal(f.geometry.index, replacement); assert.deepEqual(Array.from(replacement.array), [0, 1, 2]);
  assert.deepEqual(f.geometry.drawRange, { start: 0, count: 3 });
});
check('dispose and repeated rebuild release listeners and restore private CPU index', () => {
  const f = fixture(); f.culler.scan(f.scene); f.culler.cull(f.camera); f.geometry.dispose();
  assert.equal(f.culler.stats().activeMeshes, 0); assert.deepEqual(Array.from(f.geometry.index.array), f.full);
  assert.equal(f.geometry._listeners?.dispose?.length || 0, 0);
  for (let i = 0; i < 3; i++) { assert.equal(f.culler.scan(f.scene), 1); f.culler.cull(f.camera); }
  f.culler.scan(new THREE.Group()); assert.equal(f.culler.stats().activeMeshes, 0);
  assert.equal(f.geometry._listeners?.dispose?.length || 0, 0); assert.deepEqual(Array.from(f.geometry.index.array), f.full);
});
console.log(JSON.stringify({ passed: true, kind: 'cpu-geometry-contracts-only', tests, count: tests.length,
  gpuOrVisualAcceptance: false, immutableRuntimeLayerInverse: true }));
