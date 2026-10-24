'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

// Values are relative to art-source/city187. The model JSON is packed separately.
const assetSpecs = {
  '__CITY187_LATELAN_D__': 'native/TX_latelan_D.png',
  '__CITY187_LATELAN_N__': 'native/TX_latelan_N.png',
  '__CITY187_LATELAN_M__': 'native/TX_latelan_M.png',
  '__CITY187_LATELAN_E__': 'native/TX_latelan_E.png',
  '__CITY187_UNREAL_D__': 'native/TX_Unrealshapes_D.png',
  '__CITY187_UNREAL_M__': 'native/TX_Unrealshapes_M.png',
  '__CITY187_UNREAL_E__': 'native/TX_Unrealshapes_E.png'
};
const modelIDs = [
  'S_Outworld_WallB_18', 'S_Outworld_WallC_1', 'S_Outworld_WallD_17',
  'S_playground_lowg146', 'S_playground_highG33', 'S_outworld_langan195', 'S_outworld_langan164',
  'S_playground_Low_356', 'S_playground_Low_349', 'S_playground_high_73', 'S_outworld_stonebase_5',
  'S_outworld_pillar_18', 'S_outworld_railing1_12', 'S_outworld_parterre4_21', 'S_outworld_parterre1_6', 'S_outworld_out_265'
];
function packedCity187(root = path.resolve(__dirname, '..')) {
  const dir = path.join(root, 'art-source/city187/native');
  const bytes = fs.readFileSync(path.join(dir, 'city-candidates.json'));
  const data = JSON.parse(bytes);
  assert.equal(data.format, 'native-city-modules187');
  const models = modelIDs.map(id => {
    const m = data.models.find(model => model.id === id);
    assert(m, 'Missing native city model ' + id);
    assert(['church', 'latelan', 'unreal'].includes(m.group));
    const n = m.positions.length / 3;
    assert(Number.isInteger(n) && m.normals.length === n * 3 && m.uv.length === n * 2);
    assert(m.indices.length % 3 === 0 && m.indices.every(i => Number.isInteger(i) && i >= 0 && i < n));
    assert(!/wall_4$/.test(m.id), 'Open shell is not an approved city module');
    return m;
  });
  assert.equal(models.length, data.models.length, 'Unexpected module outside approved whitelist');
  const validation = JSON.parse(fs.readFileSync(path.join(dir, 'native-validation.json')));
  assert.equal(validation.passed, true);
  for (const tokenPath of Object.values(assetSpecs)) assert(fs.existsSync(path.join(root, 'art-source/city187', tokenPath)));
  const materialData = JSON.parse(fs.readFileSync(path.join(dir, 'city-materials.json')));
  const packed = {
    ...data, models, materials: materialData.materials,
    renderSubset: {
      sourceSHA256: crypto.createHash('sha256').update(bytes).digest('hex'),
      modelIDs, originalMeshDataUnmodified: true, groups: ['church', 'latelan', 'unreal']
    }
  };
  return { bytes: Buffer.from(JSON.stringify(packed)), sourceBytes: bytes.length, models: models.length,
    triangles: models.reduce((n, model) => n + model.indices.length / 3, 0), textures: Object.keys(assetSpecs).length };
}
if (require.main === module) {
  const result = packedCity187();
  console.log(JSON.stringify({ models: result.models, triangles: result.triangles, textures: result.textures,
    bytes: result.bytes.length, sourceBytes: result.sourceBytes }));
}
module.exports = { packedCity187, assetSpecs, modelIDs };
