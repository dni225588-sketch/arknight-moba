'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {apply, strip} = require('./combat.cjs');

const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
function between(text, from, to) {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start + from.length);
  assert(start >= 0 && end > start, from);
  return text.slice(start, end);
}

for (const tag of ['c12', 'l4']) {
  test(tag + ' prepares the two live clipped Logos materials and releases both mesh owners', () => {
    const src = JSON.parse(read('docs/releases/MAP-216-' + tag + '-source.json'));
    const actual = read(src.game + '/assets/' + src.runtime);
    const built = apply(actual);
    assert.equal(strip(built), actual);
    assert.equal(apply(built), built);
    new vm.Script(built);
    const runtime = built.replaceAll('\r\n', '\n');
    const assetDir = path.join(root, src.game, 'assets');
    const THREE = require(path.join(assetDir, '72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
    const db = require(path.join(assetDir, 'android-data1954-c301b79d8b8051d601cae2afadbacb663dc1c7b50c1f7ae9f721c65c40a304bc.json'));
    // All factory and shader sources exercised below must exist in this map runtime.
    function installed(file) {
      const code = read('art-source/' + file).replaceAll('\r\n', '\n').trim();
      assert(runtime.includes(code), file);
      return code;
    }
    const scene = new THREE.Scene();
    const tagged = new Set();
    const ctx = vm.createContext({
      THREE, scene, RANGED_NATIVE194: db, NATIVE10: {clock: 0}, camera: new THREE.PerspectiveCamera(),
      hero: {key: ''}, HEROES: {}, models: {logos: {scale: 1}}, CHAR_SCALE: 1, nAllowed10: () => false,
      rangedTexture194: () => null, rangedScene194: {curve: () => 0},
      context30: (hero, slot, p, ownerRef) => ({hero, slot, ownerRef}),
      window: {__NATIVE_FOREGROUND193: {
        tag(owner, mesh) { mesh.layers.set(31); tagged.add(mesh); },
        release(mesh) { tagged.delete(mesh); }
      }}
    });
    const setup = [
      installed('vfx194/shared/native-custom-materials.js'), installed('vfx194/ranged/body-space.js'),
      installed('vfx194/ranged/native-materials.js'), installed('logos195-fx/field.js'),
      between(runtime, 'const rangedCustomOwners194=', 'const rangedCustomNewBase194='),
      between(runtime, 'const rangedOrdinaryGroups194=', 'const rangedOrdinaryPlayBase194='),
      between(runtime, 'function prepareOrdinaryLoop214(', 'window.__RANGED_VFX194.preparePrograms214='),
      between(runtime, 'function prepareSectorMeshes217(', 'return{prepareSectorMeshes217,clear,'),
      'const rangedMaterials194=createRangedMaterials194({db:RANGED_NATIVE194,texture:rangedTexture194});',
      'const field=createLogosField195({scene,camera});',
      '({field, ordinary:{loop:prepareOrdinaryLoop214}, prepareSectorMeshes217, registrations:()=>rangedCustomEnsure194().status().registrations})'
    ].join('\n');
    const api = vm.runInContext(setup, ctx);
    const actor = {id: 'p', hero: 'logos', x: 3, z: 4};
    const names = ['andi', 'qiliu_black (3)'];
    const before = api.ordinary.loop(actor, 2, names);
    const handle = api.field.boundary({x: 12, z: -9, dir: 1, rad: 18, arc: 240});
    assert.equal(before.meshes.some(mesh => mesh.material.fragmentShader.includes('logosSector195')), false);
    for (const mesh of before.meshes) assert(api.field.adopt(handle, mesh));
    const live = Array.from(before.meshes, mesh => ({
      vertex: mesh.material.vertexShader, fragment: mesh.material.fragmentShader,
      uniforms: Object.keys(mesh.material.uniforms).sort(), side: mesh.material.side,
      transparent: mesh.material.transparent, forceSinglePass: mesh.material.forceSinglePass,
      layers: mesh.layers.mask >>> 0
    }));
    before.dispose();
    api.field.release(handle);
    assert.equal(scene.children.length, 0);
    const prep = api.prepareSectorMeshes217(actor, api.ordinary);
    assert.equal(api.field.status().active, 0);
    for (const [i, mesh] of prep.meshes.entries()) {
      const mat = mesh.material;
      assert.equal(mesh.name, names[i]);
      assert.equal(mesh.layers.mask >>> 0, [1, 2 ** 31][i]);
      assert.equal(mat.side, THREE.DoubleSide);
      assert(mat.transparent && !mat.forceSinglePass);
      assert.deepEqual({
        vertex: mat.vertexShader, fragment: mat.fragmentShader, uniforms: Object.keys(mat.uniforms).sort(),
        side: mat.side, transparent: mat.transparent, forceSinglePass: mat.forceSinglePass, layers: mesh.layers.mask >>> 0
      }, live[i]);
      assert(mat.fragmentShader.includes('logosSector195'));
    }
    prep.dispose();
    prep.dispose();
    assert.equal(tagged.size, 0);
    assert.equal(scene.children.length, 0);
    assert.equal(api.registrations(), 0);
    const clip = api.field.clip;
    let calls = 0;
    api.field.clip = (...args) => ++calls === 2 ? false : clip(...args);
    assert.throws(() => api.prepareSectorMeshes217(actor, api.ordinary), /Unexpected Logos R material/);
    assert.equal(scene.children.length, 0);
    assert.equal(tagged.size, 0);
    assert.equal(api.registrations(), 0);
  });
}
