'use strict';
// Read-only CPU geometry/material audit. Does not alter source assets or game.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.resolve(__dirname, '../..');
const THREE = require(path.join(root, 'game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
global.THREE = THREE;
global.NATIVE10 = { clock: 0 };
const file = name => path.join(root, 'art-source/talulah202', name);
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const db = JSON.parse(fs.readFileSync(file('native-source/runtime-ordinary.json')));
const effect = db.effects['talulah|oxi_skill_03_trail_01'];
const nodes = new Map();
for (const n of effect.nodes) {
  const o = new THREE.Object3D();
  o.position.fromArray(n.parent === '0' ? [0, 0, 0] : n.trs.p);
  o.quaternion.fromArray(n.trs.r); o.scale.fromArray(n.trs.s);
  nodes.set(n.id, o);
}
for (const n of effect.nodes) if (nodes.has(n.parent)) nodes.get(n.parent).add(nodes.get(n.id));
for (const n of effect.nodes) if (!nodes.has(n.parent)) nodes.get(n.id).updateMatrixWorld(true);
const camera = new THREE.PerspectiveCamera();
camera.position.set(0, 100, 100); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true);
const view = camera.getWorldDirection(new THREE.Vector3());
const instance = new THREE.Object3D();
instance.position.set(20, 2.6, 0); instance.quaternion.copy(camera.quaternion); instance.scale.setScalar(4.6); instance.updateMatrix();
const geometry = effect.renderers.map(r => {
  const m = nodes.get(r.node).matrixWorld, g = db.meshes[r.mesh];
  const ps = g.v.map(v => new THREE.Vector3().fromArray(v).applyMatrix4(m));
  const box = new THREE.Box3().setFromPoints(ps);
  let area = 0, projected = 0, front = 0, back = 0, alpha = 0, alphaZero = 0;
  for (let i = 0; i < g.tri.length; i += 3) {
    const ids = g.tri.slice(i, i + 3), [a, b, c] = ids.map(i => ps[i]);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).multiplyScalar(.5);
    const ar = n.length(), aa = ids.map(i => g.color?.[i]?.[3] ?? 1);
    area += ar; projected += Math.abs(n.z); front += Math.max(0, n.z); back += Math.max(0, -n.z);
    alpha += ar * aa.reduce((a, b) => a + b, 0) / 3;
    if (aa.every(a => a === 0)) alphaZero += ar;
  }
  const retained = ps.filter(v => {
    const w = v.clone().applyMatrix4(instance.matrix);
    const gx = w.x - (w.y - 2.6) * view.x / Math.min(-.01, view.y);
    const gz = w.z - (w.y - 2.6) * view.z / Math.min(-.01, view.y);
    return gx >= 0 && gx <= 80 && Math.abs(gz) <= 7;
  }).length;
  const source = db.materials[r.material];
  return { name: r.name, vertices: ps.length, triangles: g.tri.length / 3,
    sourceBounds: [box.min.toArray(), box.max.toArray()], sourceArea: area,
    cameraProjectedArea: projected, cameraProjectionRatio: projected / area,
    frontFacingArea: front, backFacingArea: back, areaWeightedVertexAlpha: alpha / area,
    fullyTransparentTriangleAreaFraction: alphaZero / area,
    opacity: source.mflt._Opacity, mainColorAlpha: source.mcol._MainColor[3],
    sourceCull: source.state.cull, representativeMaskRetainedVertices: retained,
    representativeMaskTotalVertices: ps.length };
});
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
const { createTalulahNativeMaterials202 } = require(file('fx/native-materials.js'));
const { createTalulahNativeScene202 } = require(file('fx/native-scene.js'));
const custom = createTalulahNativeMaterials202({ texture: () => white, white, black });
const base = createTalulahNativeScene202.createBaseMaterials({ db, texture: () => white });
const coverage = [];
for (const [key, e] of Object.entries(db.effects)) for (const r of e.renderers) {
  const m = db.materials[r.material], src = db.meshes[r.mesh];
  const isBase = !!db.baseShaderProofs?.[m.shaderSource.rawObjectSHA256];
  let mat, mesh, accepted = true;
  if (isBase) mat = base.make(r.material);
  else {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(src.v.flat(), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(src.uv.flatMap(v => v.slice(0, 2)), 2));
    if (src.normal) geo.setAttribute('normal', new THREE.Float32BufferAttribute(src.normal.flat(), 3));
    mat = new THREE.ShaderMaterial({ uniforms: {}, transparent: true }); mesh = new THREE.Mesh(geo, mat);
    accepted = custom.adoptOrdinary(mesh, { material: m, sourceKey: m.source.cab + ':' + m.source.pathID,
      shaderProof: m.shaderSource.rawObjectSHA256, meshVertexColors: src.color,
      nativeMeshTexcoords194: db.meshTexcoords?.[r.mesh], hero: e.hero, effect: e.effect, path: r.path });
  }
  const expectedSide = m.state.cull === 2 ? THREE.FrontSide : m.state.cull === 1 ? THREE.BackSide : THREE.DoubleSide;
  coverage.push({ effect: key, name: r.name, shader: m.shader, route: isBase ? 'base' : 'custom',
    sourceCull: m.state.cull, expectedSide, actualSide: mat.side, accepted, pass: accepted && mat.side === expectedSide });
  if (mesh) { custom.disposeOrdinary(mesh); mesh.geometry.dispose(); mat.dispose(); }
}
custom.clear(); base.clear(); white.dispose(); black.dispose();
const report = {
  generatedAt: new Date().toISOString(), auditType: 'read-only CPU audit; no GPU/browser or game modification',
  finding: 'R geometry faces camera as a plane, but all three source meshes are back-facing. Source cull=0 was omitted in the custom material adapter, causing default FrontSide to cull them.',
  correctedMaterialHash: sha(file('fx/native-materials.js')),
  diagnosedBeforeFixMaterialHash: null,
  beforeHashNote: 'Initial source read showed no side assignment. FX agent applied the fix before the first hash capture, so a trustworthy pre-fix full-file hash was not retained.',
  ordinaryDbSHA256: sha(file('native-source/runtime-ordinary.json')),
  nativeBridgeSHA256: sha(file('fx/native-bridge.js')),
  geometry, sourceAnimationCount: effect.animations.length,
  maskCheck: { note: 'Representative central instance only; not a live R or all camera/direction coverage',
    cameraPosition: [0,100,100], lookAt: [0,0,0], instancePosition: [20,2.6,0], instanceScale: 4.6,
    direction: [1,0], width: 14, length: 80, sourceTransforms: 'exact hierarchy; source root position zeroed as production bridge' },
  materialCoverage: coverage,
  ordinaryRows: coverage.length, customRows: coverage.filter(r => r.route === 'custom').length,
  baseRows: coverage.filter(r => r.route === 'base').length,
  allOrdinaryMaterialCullMappingsPass: coverage.every(r => r.pass),
  limits: ['Uses texture placeholders only to instantiate real material factories and inspect culling state; does not validate texture pixels.',
    'No visual or performance claim; FX agent performs independent GPU binary validation.',
    'DoubleSide is source-authentic for these eleven ordinary rows. It may reveal previously culled ordinary/shield layers; visual brightness must be checked in the native runtime.']
};
const out = path.join(root, 'reports/talulah202/r-original-culling-diagnosis.json');
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ out, allOrdinaryMaterialCullMappingsPass: report.allOrdinaryMaterialCullMappingsPass,
  ordinaryRows: report.ordinaryRows, customRows: report.customRows, baseRows: report.baseRows,
  geometry: geometry.map(r => ({name:r.name, projectionRatio:r.cameraProjectionRatio,
    front:r.frontFacingArea, back:r.backFacingArea, maskVertices:r.representativeMaskRetainedVertices+'/'+r.vertices})) }));
if (!report.allOrdinaryMaterialCullMappingsPass) process.exitCode = 1;
