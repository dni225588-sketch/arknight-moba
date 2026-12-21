'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {apply, strip} = require('./towers.cjs');

const root = path.resolve(__dirname, '../..');
function section(text, start, end) {
  const from = text.indexOf(start);
  const until = text.indexOf(end, from + start.length);
  assert(from >= 0 && until > from, start);
  return text.slice(from, until);
}

for (const tag of ['c12', 'l4']) {
  test(tag + ' warms the correct live faction/LOD atlas once per material', async () => {
    const receipt = require(path.join(root, 'docs/releases/MAP-216-' + tag + '-source.json'));
    const assets = path.join(root, receipt.game, 'assets');
    const base = fs.readFileSync(path.join(assets, receipt.runtime), 'utf8');
    const candidate = apply(base);
    assert.equal(strip(candidate), base);
    assert.equal(apply(candidate), candidate);
    const runtime = candidate.replaceAll('\r\n', '\n');
    const THREE = require(path.join(assets, '72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
    const model = require(path.join(assets, 'df002b1544eea25c9c6a3bf5101d319c34d778675b27a35edfd365c68c1767c3.json'));
    const textures = new Map(['baseColor', 'normal', 'orm'].map(name => [name, new THREE.Texture()]));
    const scene = new THREE.Scene();
    const towerSource = fs.readFileSync(path.join(root, 'art-source/map216/towers.js'), 'utf8').trim().replaceAll('\r\n', '\n');
    assert(runtime.includes(towerSource));
    const api = vm.runInNewContext([
      section(runtime, 'const SENTINEL_TEAM_CLOTH_GLSL183', 'function sentinelValidate183('),
      section(runtime, 'function sentinelGeometry183(', 'function sentinelRestore183('),
      section(runtime, 'function arenaColor161(', 'function arenaRibbon161('),
      towerSource,
      section(runtime, 'async function prepareMapMaterials214(', 'async function draw(mesh,mapOwned214'),
      '({build:crownTower216, prepare:prepareMapMaterials214, original:sentinelMaterial183})'
    ].join('\n'), {THREE, scene, camZoom: 1, sRGB: hex => new THREE.Color(hex),
      SENTINEL_TOWER183: {model, textures, materials: new Map(), geometries: new Map()}});

    const uniforms = 'uniform mat4 modelMatrix;';
    for (const [team, reduced] of [['E', true], ['A', false], ['E', false], ['A', true]]) {
      const tower = new THREE.Group();
      const nodes = Object.fromEntries(model.nodes.map(n => {
        const group = new THREE.Group();
        tower.add(group);
        return [n.name, group];
      }));
      const meshes = [];
      api.build(tower, nodes, meshes, team, false, reduced);
      const plates = meshes.filter(mesh => mesh.material.name === 'Sentinel183 / surcoat/' + team);
      assert.equal(plates.length, 2);
      assert.deepEqual(plates.map(mesh => mesh.userData.sentinelLOD183), reduced ? ['low','low'] : ['high','low']);
      assert.equal(plates[0].material, plates[1].material);
      assert(plates.every(m => m.geometry.getAttribute('tangent') && m.geometry.getAttribute('uv2')));
      const mat = plates[0].material;
      assert.equal(mat.map, textures.get('baseColor'));
      assert.equal(mat.normalMap, textures.get('normal'));
      assert.equal(mat.roughnessMap, textures.get('orm'));
      assert.equal(mat.customProgramCacheKey(), 'sentinel183-pbr-cloth-' + team + '-v1');
      const shader = {vertexShader: uniforms, fragmentShader: '#include <common>\n#include <map_fragment>\n#include <output_fragment>'};
      mat.onBeforeCompile(shader);
      assert.equal(shader.fragmentShader.includes('diffuseColor.rgb=sentinelTeamCloth183'), team === 'A');
      scene.add(tower);
    }
    const old = new THREE.Mesh(new THREE.BufferGeometry(), api.original(0, 'A'));
    old.name = 'Sentinel183 / Ceremonial_Carbine/0';
    old.userData = {heroFacilityMesh179: 'tower', sentinelLOD183: 'high'};
    scene.add(old);
    const state = {covered: [], uncovered: []};
    const draws = [];
    await api.prepare(scene, () => true, async (mesh, mapOwned) => {
      assert(mapOwned && mesh.material.isMeshStandardMaterial);
      draws.push(mesh.material.name);
      return true;
    }, state);
    assert.deepEqual(draws, ['Sentinel183 / surcoat/E', 'Sentinel183 / surcoat/A', 'Sentinel183 / atlas:A']);
    assert.equal(state.covered.length, 3);
    assert.equal(state.uncovered.length, 0);
  });
}
