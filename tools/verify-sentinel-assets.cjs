'use strict';
// Numeric asset integrity checks. Visual acceptance requires actual game views.
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..'), dir = path.join(root, 'art-source/sentinel-tower');
const bytes = fs.readFileSync(path.join(dir, 'sentinel-tower.json')), model = JSON.parse(bytes);
assert.equal(model.format, 'sentinel-tower183');
assert.equal(model.version, 1);
const nodes = new Map(model.nodes.map(n => [n.name, n]));
assert.equal(nodes.size, model.nodes.length, 'Duplicate scene node');
for (const n of nodes.values()) {
  assert(n.parent === null || nodes.has(n.parent), 'Missing parent');
  assert.equal(n.translation.length, 3); assert.equal(n.rotation.length, 4); assert.equal(n.scale.length, 3);
  assert([...n.translation, ...n.rotation, ...n.scale].every(Number.isFinite));
  assert(n.scale.every(v => v > 0));
  assert(Math.abs(Math.hypot(...n.rotation) - 1) < 1e-5);
  let p = n, depth = 0;
  while (p.parent) { p = nodes.get(p.parent); assert(++depth < model.nodes.length, 'Cyclic hierarchy'); }
}
assert(nodes.has('Sanctum_Pedestal') && nodes.has('Sanctum_Knight'));
assert(!model.turretChildren.includes('Sanctum_Pedestal'), 'Pedestal must not rotate as the turret');
assert(model.turretChildren.every(n => nodes.has(n)));
const meshes = [];
for (const [level, lod] of Object.entries(model.lods)) {
  let total = 0;
  assert.equal(lod.geometries.length, 7);
  for (const g of lod.geometries) {
    assert(nodes.has(g.node)); assert([0, 1].includes(g.material));
    const n = g.positions.length / 3;
    assert(Number.isInteger(n) && n > 0);
    assert.equal(g.normals.length, n * 3); assert.equal(g.uvs.length, n * 2); assert.equal(g.tangents.length, n * 4);
    for (const a of [g.positions, g.normals, g.uvs, g.tangents]) assert(a.every(Number.isFinite));
    assert(g.indices.length > 0 && g.indices.length % 3 === 0);
    assert(g.indices.every(i => Number.isInteger(i) && i >= 0 && i < n));
    const referenced = new Set(g.indices);
    assert.equal(referenced.size, n, 'Unused uploaded vertices');
    for (let i = 0; i < n; i++) {
      assert(Math.abs(Math.hypot(...g.normals.slice(i*3, i*3+3)) - 1) < 1e-5, 'Invalid normal');
      assert(Math.abs(Math.hypot(...g.tangents.slice(i*4, i*4+3)) - 1) < 1e-5, 'Invalid tangent');
      assert(Math.abs(g.tangents[i*4+3]) === 1, 'Invalid tangent handedness');
      const normalDotTangent = [0,1,2].reduce((sum,d)=>sum+g.normals[i*3+d]*g.tangents[i*4+d],0);
      assert(Math.abs(normalDotTangent) < 1e-5, 'Tangent must be perpendicular to normal');
    }
    for (let i = 0; i < g.indices.length; i += 3) {
      const [a,b,c] = g.indices.slice(i,i+3).map(n => n*3);
      const u=[0,1,2].map(d=>g.positions[b+d]-g.positions[a+d]);
      const v=[0,1,2].map(d=>g.positions[c+d]-g.positions[a+d]);
      assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]) > 1e-10, 'Degenerate triangle');
    }
    if (g.node === 'Sanctum_Pedestal') assert(g.positions.every((v,i)=>i%3!==1 || v<2.4631));
    if (g.node === 'Sanctum_Knight') assert(g.positions.every((v,i)=>i%3!==1 || v>2.4631));
    total += g.indices.length/3;
    meshes.push({level,node:g.node,material:g.material,vertices:n,triangles:g.indices.length/3});
  }
  assert.equal(total, lod.triangles);
}
assert.equal(model.lods.high.triangles, 20110);
assert.equal(model.lods.low.triangles, 8895);
for (const clip of model.animations) {
  assert(clip.tracks.length > 0);
  for (const t of clip.tracks) {
    assert(nodes.has(t.node) && t.node !== 'Sanctum_Pedestal');
    assert.equal(t.interpolation, 'LINEAR');
    assert(t.times.every((x,i)=>Number.isFinite(x)&&(!i||x>t.times[i-1])));
    assert(t.values.every(Number.isFinite));
    assert.equal(t.values.length, t.times.length * (t.path === 'rotation' ? 4 : 3));
  }
}
assert.deepEqual(model.animations.map(c=>c.name), ['Idle','Attack']);
const textures = [];
for (const key of ['baseColor','normal','orm']) {
  const file=model.textures[key], b=fs.readFileSync(path.join(dir,file));
  assert.equal(b.subarray(1,4).toString(),'PNG');
  assert.equal(b.readUInt32BE(16),1024); assert.equal(b.readUInt32BE(20),1024);
  textures.push({key,file,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')});
}
const report={passed:true,modelSHA256:crypto.createHash('sha256').update(bytes).digest('hex'),modelBytes:bytes.length,meshes,textures,
  hierarchyValid:true,pedestalSeparatedWithoutCuttingTriangles:true,animationsValid:true,
  scope:'Numeric mesh/texture/animation integrity; visual acceptance and gameplay integration checked separately.'};
fs.writeFileSync(path.join(dir,'asset-validation.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:true,highTriangles:model.lods.high.triangles,lowTriangles:model.lods.low.triangles,modelSHA256:report.modelSHA256,report:path.join(dir,'asset-validation.json')},null,2));
