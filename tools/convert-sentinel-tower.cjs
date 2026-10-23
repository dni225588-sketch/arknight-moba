'use strict';
// Controlled, offline glTF -> indexed JSON conversion. Never executes a script
// from the supplied asset archive. Runtime has no meshoptimizer dependency.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const input = path.join(root, 'reports/sanctuary/tower-source-review');
const output = path.join(root, 'art-source/sentinel-tower');
const dependencyRoot = path.join(root, 'reports/sanctuary/sentinel-convert-deps/node_modules');
const bundledModules = path.join(process.env.USERPROFILE || '', '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const clone = value => JSON.parse(JSON.stringify(value));
const sourceFile = name => {
  const unpacked = path.join(input, name), retained = path.join(output, 'source', path.basename(name));
  return fs.existsSync(unpacked) ? unpacked : retained;
};
const copySource = from => {
  const to = path.join(output, 'source', path.basename(from));
  if (path.resolve(from) !== path.resolve(to)) fs.copyFileSync(from, to);
};

function parseGLB(file) {
  const bytes = fs.readFileSync(file);
  assert.equal(bytes.readUInt32LE(0), 0x46546c67, 'GLB magic');
  assert.equal(bytes.readUInt32LE(4), 2, 'glTF version');
  assert.equal(bytes.readUInt32LE(8), bytes.length, 'GLB byte length');
  let json, bin;
  for (let p = 12; p < bytes.length;) {
    const length = bytes.readUInt32LE(p), kind = bytes.readUInt32LE(p + 4);
    assert(p + 8 + length <= bytes.length, 'GLB chunk bounds');
    if (kind === 0x4e4f534a) json = JSON.parse(bytes.subarray(p + 8, p + 8 + length));
    else if (kind === 0x004e4942) bin = bytes.subarray(p + 8, p + 8 + length);
    p += 8 + length;
  }
  assert(json && bin && json.buffers.length === 1 && !json.buffers[0].uri, 'Embedded single-buffer GLB');
  assert(!json.skins?.length, 'Unexpected skinning cannot be discarded');
  function accessor(id) {
    const a = json.accessors[id], v = json.bufferViews[a.bufferView];
    assert(a && v && !a.sparse && !a.normalized, 'Unsupported accessor');
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType];
    assert(T && size, 'Unsupported accessor component type');
    const result = new T(a.count * size), stride = v.byteStride || T.BYTES_PER_ELEMENT * size;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) {
      const p = (v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * T.BYTES_PER_ELEMENT;
      assert(p + T.BYTES_PER_ELEMENT <= bin.length, 'Accessor escaped binary');
      result[i * size + k] = T === Float32Array ? bin.readFloatLE(p) : T === Uint16Array
        ? bin.readUInt16LE(p) : T === Uint32Array ? bin.readUInt32LE(p) : bin.readUInt8(p);
    }
    assert(Array.from(result).every(Number.isFinite), 'Non-finite accessor');
    return result;
  }
  return { file, json, bin, accessor, sha256: sha(bytes) };
}

function compact(geometry, indices, simplifier) {
  const ix = new Uint32Array(indices);
  const [remap, count] = simplifier.compactMesh(ix);
  const out = { node: geometry.node, name: geometry.name, material: geometry.material };
  for (const [key, size] of [['positions', 3], ['normals', 3], ['uvs', 2], ['tangents', 4]]) {
    const values = new Float32Array(count * size);
    for (let i = 0; i < remap.length; i++) {
      if (remap[i] === 0xffffffff) continue;
      for (let k = 0; k < size; k++) values[remap[i] * size + k] = geometry[key][i * size + k];
    }
    // Float precision is retained in memory; decimal reduction is much smaller
    // than the simplification tolerance and prevents oversized JSON payloads.
    out[key] = Array.from(values, v => +v.toFixed(6));
  }
  out.indices = Array.from(ix);
  return out;
}

function repairTangentFrames(geometry) {
  // Keep valid export frames so the authored normal map has its original
  // orientation. Broken frames fall back to final-topology UV derivatives.
  const count = geometry.positions.length / 3;
  const tangentSum = new Float64Array(count * 3), bitangentSum = new Float64Array(count * 3);
  const { positions: p, uvs: uv, indices } = geometry;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    const e1 = [0, 1, 2].map(d => p[b * 3 + d] - p[a * 3 + d]);
    const e2 = [0, 1, 2].map(d => p[c * 3 + d] - p[a * 3 + d]);
    const s1 = uv[b * 2] - uv[a * 2], t1 = uv[b * 2 + 1] - uv[a * 2 + 1];
    const s2 = uv[c * 2] - uv[a * 2], t2 = uv[c * 2 + 1] - uv[a * 2 + 1];
    const determinant = s1 * t2 - s2 * t1;
    if (Math.abs(determinant) < 1e-12) continue;
    const area = Math.hypot(e1[1]*e2[2]-e1[2]*e2[1], e1[2]*e2[0]-e1[0]*e2[2], e1[0]*e2[1]-e1[1]*e2[0]);
    for (const v of [a, b, c]) for (let d = 0; d < 3; d++) {
      tangentSum[v * 3 + d] += (t2 * e1[d] - t1 * e2[d]) * area / determinant;
      bitangentSum[v * 3 + d] += (s1 * e2[d] - s2 * e1[d]) * area / determinant;
    }
  }
  let invalidExportFrames = 0, axisFallbackFrames = 0;
  for (let i = 0; i < count; i++) {
    const n = geometry.normals.slice(i * 3, i * 3 + 3);
    const normalLength = Math.hypot(...n);
    assert(normalLength > .5, 'Cannot repair tangent with invalid normal');
    for (let d = 0; d < 3; d++) n[d] /= normalLength;
    let t = geometry.tangents.slice(i * 4, i * 4 + 3);
    let w = geometry.tangents[i * 4 + 3] < 0 ? -1 : 1;
    const dot = t.reduce((sum, v, d) => sum + v * n[d], 0);
    const invalid = Math.hypot(...t) < .5 || Math.abs(dot) > .001;
    if (invalid) {
      invalidExportFrames++;
      t = Array.from(tangentSum.subarray(i * 3, i * 3 + 3));
    }
    const project = t.reduce((sum, v, d) => sum + v * n[d], 0);
    t = t.map((v, d) => v - n[d] * project);
    if (Math.hypot(...t) < 1e-10) {
      axisFallbackFrames++;
      const d = n.map(Math.abs).indexOf(Math.min(...n.map(Math.abs)));
      t = n.map((v, k) => (k === d ? 1 : 0) - n[d] * v);
    }
    const length = Math.hypot(...t);
    t = t.map(v => v / length);
    if (invalid) {
      const cross = [n[1]*t[2]-n[2]*t[1], n[2]*t[0]-n[0]*t[2], n[0]*t[1]-n[1]*t[0]];
      const handedness = cross.reduce((sum, v, d) => sum + v * bitangentSum[i * 3 + d], 0);
      if (Math.abs(handedness) > 1e-10) w = handedness < 0 ? -1 : 1;
    }
    geometry.tangents.splice(i * 4, 4, ...t.map(v => +v.toFixed(6)), w);
  }
  return { invalidExportFrames, axisFallbackFrames };
}

function splitAndRead(glb) {
  const out = [], j = glb.json;
  const plane = 2.4631;
  for (const node of j.nodes) {
    if (node.mesh === undefined) continue;
    for (const [pIndex, p] of j.meshes[node.mesh].primitives.entries()) {
      assert(p.mode === undefined || p.mode === 4, 'Only triangle meshes supported');
      const geo = { node: node.name, name: node.name + '/' + pIndex, material: p.material,
        positions: glb.accessor(p.attributes.POSITION), normals: glb.accessor(p.attributes.NORMAL),
        uvs: glb.accessor(p.attributes.TEXCOORD_0), tangents: glb.accessor(p.attributes.TANGENT),
        indices: new Uint32Array(glb.accessor(p.indices)) };
      if (node.name !== 'Sanctum_Static_Monument') { out.push(geo); continue; }
      const base = [], knight = [];
      for (let i = 0; i < geo.indices.length; i += 3) {
        const tri = Array.from(geo.indices.subarray(i, i + 3));
        const ys = tri.map(n => geo.positions[n * 3 + 1]);
        if (Math.max(...ys) < plane) base.push(...tri);
        else if (Math.min(...ys) > plane) knight.push(...tri);
        else throw Error('A source triangle crosses pedestal separation plane');
      }
      assert.equal(base.length / 3, 4353, 'Unexpected source pedestal topology');
      assert.equal(knight.length / 3, 26804, 'Unexpected source knight topology');
      for (const [name, indices] of [['Sanctum_Pedestal', base], ['Sanctum_Knight', knight]]) {
        out.push({ ...geo, node: name, name: name + '/0', indices: new Uint32Array(indices) });
      }
    }
  }
  return out;
}

function readNodes(glb) {
  const j = glb.json, parents = new Map();
  for (const [i, n] of j.nodes.entries()) for (const child of n.children || []) parents.set(child, i);
  const out = [];
  for (const [i, n] of j.nodes.entries()) {
    assert(!n.matrix, 'A matrix node requires explicit conversion');
    const row = { name: n.name, parent: parents.has(i) ? j.nodes[parents.get(i)].name : null,
      translation: clone(n.translation || [0, 0, 0]), rotation: clone(n.rotation || [0, 0, 0, 1]),
      scale: clone(n.scale || [1, 1, 1]) };
    if (n.name === 'Sanctum_Static_Monument') {
      out.push({ ...clone(row), name: 'Sanctum_Pedestal' }, { ...clone(row), name: 'Sanctum_Knight' });
    } else out.push(row);
  }
  return out;
}

function readAnimations(glb) {
  return (glb.json.animations || []).map(a => {
    const tracks = a.channels.map(channel => {
      const s = a.samplers[channel.sampler], times = Array.from(glb.accessor(s.input));
      const values = Array.from(glb.accessor(s.output));
      assert(['rotation', 'translation', 'scale'].includes(channel.target.path), 'Unsupported animation track');
      assert(s.interpolation === undefined || s.interpolation === 'LINEAR', 'Unsupported interpolation');
      assert(times.every((t, i) => !i || t > times[i - 1]), 'Non-monotonic animation');
      return { node: glb.json.nodes[channel.target.node].name, path: channel.target.path, times,
        values, interpolation: s.interpolation || 'LINEAR' };
    });
    return { name: a.name, duration: Math.max(...tracks.flatMap(t => t.times)), tracks };
  });
}

function boundsOf(glb) {
  // The source has TRS animation nodes but no scaled/rotated mesh parents in its
  // rest pose. Use a general local TRS transform for complete bounds anyway.
  const j = glb.json, parents = new Map();
  for (const [i, n] of j.nodes.entries()) for (const child of n.children || []) parents.set(child, i);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  function transform(p, id) {
    const n = j.nodes[id], s = n.scale || [1, 1, 1], q = n.rotation || [0, 0, 0, 1], t = n.translation || [0, 0, 0];
    const x=p[0]*s[0],y=p[1]*s[1],z=p[2]*s[2], [qx,qy,qz,qw]=q;
    const ix=qw*x+qy*z-qz*y,iy=qw*y+qz*x-qx*z,iz=qw*z+qx*y-qy*x,iw=-qx*x-qy*y-qz*z;
    const v=[ix*qw+iw*-qx+iy*-qz-iz*-qy+t[0],iy*qw+iw*-qy+iz*-qx-ix*-qz+t[1],iz*qw+iw*-qz+ix*-qy-iy*-qx+t[2]];
    return parents.has(id) ? transform(v, parents.get(id)) : v;
  }
  for (const [id, n] of j.nodes.entries()) if (n.mesh !== undefined) {
    for (const p of j.meshes[n.mesh].primitives) {
      const a = glb.accessor(p.attributes.POSITION);
      for (let k = 0; k < a.length; k += 3) {
        const v = transform(Array.from(a.subarray(k, k + 3)), id);
        for (let d = 0; d < 3; d++) { min[d] = Math.min(min[d], v[d]); max[d] = Math.max(max[d], v[d]); }
      }
    }
  }
  return { min, max, size: min.map((v, i) => max[i] - v), recommendedUniformScale: 1.16 };
}

async function main() {
  const moduleFile = require.resolve('meshoptimizer', { paths: [root, dependencyRoot] });
  const { MeshoptSimplifier } = await import(pathToFileURL(moduleFile));
  await MeshoptSimplifier.ready;
  const sharp = require(require.resolve('sharp', { paths: [root, dependencyRoot, bundledModules] }));
  const blue = parseGLB(sourceFile('models/sanctum_blue_lod1.glb'));
  const red = parseGLB(sourceFile('models/sanctum_red_lod1.glb'));
  const raw = splitAndRead(blue), redRaw = splitAndRead(red);
  assert.equal(raw.length, redRaw.length);
  for (let i = 0; i < raw.length; i++) for (const key of ['positions', 'normals', 'uvs', 'indices']) {
    assert.equal(sha(raw[i][key]), sha(redRaw[i][key]), 'Team geometry differs: ' + raw[i].name + '/' + key);
  }
  const source = raw.map(g => compact(g, g.indices, MeshoptSimplifier));
  const stats = [];
  const simplify = (g, level) => {
    const positions = new Float32Array(g.positions), indices = new Uint32Array(g.indices);
    const attribs = new Float32Array(positions.length / 3 * 5);
    for (let i = 0; i < positions.length / 3; i++) {
      attribs.set(g.normals.slice(i * 3, i * 3 + 3), i * 5);
      attribs.set(g.uvs.slice(i * 2, i * 2 + 2), i * 5 + 3);
    }
    const ratio = level === 'high' ? .37 : .14;
    const error = level === 'high' ? .005 : .012;
    const target = Math.max(24, Math.floor(indices.length * ratio / 3) * 3);
    const [reduced, actualError] = MeshoptSimplifier.simplifyWithAttributes(indices, positions, 3,
      attribs, 5, [.12, .12, .12, 1, 1], null, target, error, ['Permissive']);
    let result = compact(g, reduced, MeshoptSimplifier);
    const nondegenerate = [];
    for (let i = 0; i < result.indices.length; i += 3) {
      const [a, b, c] = result.indices.slice(i, i + 3).map(n => n * 3);
      const u = [0, 1, 2].map(d => result.positions[b + d] - result.positions[a + d]);
      const v = [0, 1, 2].map(d => result.positions[c + d] - result.positions[a + d]);
      const area2 = Math.hypot(u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]);
      if (area2 > 1e-10) nondegenerate.push(...result.indices.slice(i, i + 3));
    }
    const degenerateTrianglesRemoved = (result.indices.length - nondegenerate.length) / 3;
    if (degenerateTrianglesRemoved) result = compact(result, new Uint32Array(nondegenerate), MeshoptSimplifier);
    const tangentFrames = repairTangentFrames(result);
    stats.push({ level, mesh: g.name, inputTriangles: indices.length / 3,
      outputTriangles: result.indices.length / 3, targetTriangles: target / 3, degenerateTrianglesRemoved,
      tangentFrames,
      relativeError: actualError, absoluteError: actualError * MeshoptSimplifier.getScale(positions, 3) });
    return result;
  };
  const model = {
    format: 'sentinel-tower183', version: 1, name: '圣律守望·全身重甲版',
    source: { blueSHA256: blue.sha256, redSHA256: red.sha256, sourceLOD: 1, sourceTriangles: 42776,
      geometrySharedAcrossTeams: true, separationPlaneY: 2.4631, separationCutsTriangles: false },
    bounds: boundsOf(blue), nodes: readNodes(blue),
    turretChildren: ['Sanctum_Knight', 'Weapon_Pivot', 'Energy_Ring_Pivot', 'SOCKET_TARGET'],
    materials: { atlas: clone(blue.json.materials[0]), teams: { A: clone(blue.json.materials[1]), E: clone(red.json.materials[1]) } },
    textures: { baseColor: 'sentinel-basecolor-1024.png', normal: 'sentinel-normal-1024.png', orm: 'sentinel-orm-1024.png', flipY: false },
    lods: {}, animations: readAnimations(blue)
  };
  for (const level of ['high', 'low']) {
    const geometries = source.map(g => simplify(g, level));
    model.lods[level] = { geometries, triangles: geometries.reduce((n, g) => n + g.indices.length / 3, 0),
      vertices: geometries.reduce((n, g) => n + g.positions.length / 3, 0) };
  }
  fs.mkdirSync(path.join(output, 'source'), { recursive: true });
  for (const glb of [blue, red]) copySource(glb.file);
  copySource(sourceFile('LICENSE.txt'));
  for (const [sourceName, targetName] of [['Sanctum_BaseColor.png', 'basecolor'], ['Sanctum_Normal.png', 'normal'], ['Sanctum_ORM.png', 'orm']]) {
    const from = sourceFile('textures/' + sourceName);
    copySource(from);
    await sharp(from).resize(1024, 1024, { kernel: 'lanczos3' }).png().toFile(path.join(output, 'sentinel-' + targetName + '-1024.png'));
  }
  fs.writeFileSync(path.join(output, 'sentinel-tower.json'), JSON.stringify(model));
  const report = { sourceTriangles: 42776, highTriangles: model.lods.high.triangles, lowTriangles: model.lods.low.triangles,
    highVertices: model.lods.high.vertices, lowVertices: model.lods.low.vertices, sharedTeamGeometry: true,
    fixedPedestalTrianglesBeforeSimplification: 4353, sourcePedestalNotClipped: true,
    textures: { dimensions: [1024, 1024], count: 3, sharedAcrossTeams: true, rgbaMipMiB: 16 },
    simplifier: 'meshoptimizer 1.1.1 / attribute-aware / bounded error / Permissive', stats,
    sourceSHA256: { blue: blue.sha256, red: red.sha256 }, bounds: model.bounds,
    modelBytes: fs.statSync(path.join(output, 'sentinel-tower.json')).size };
  fs.writeFileSync(path.join(output, 'conversion-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
