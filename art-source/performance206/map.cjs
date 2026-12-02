'use strict';
// PERF-004 R2/R3: exact City187/188 static geometry, with a conservative index
// subset only. No layout, collisions, assets, materials or grass are replaced.
const assert = require('node:assert/strict'), vm = require('node:vm');
const BEGIN = '/* PERF206_CITY_MAP_BEGIN */', END = '/* PERF206_CITY_MAP_END */';
const ANCHOR = 'try{window.DEV101=DEV101;}catch(e){}';

function createCityMapCuller206(THREE, options = {}) {
  const cellSize = options.cellSize ?? 32, padding = options.padding ?? .25;
  const now = options.now || (() => performance.now());
  const records = [], projection = new THREE.Matrix4(), frustum = new THREE.Frustum();
  let enabled = options.enabled !== false, cameraKey = null, lastProjection = null;
  const totals = { revision: 'perf206-city-index-v1', scans: 0, registered: 0, unsupported: 0,
    disposed: 0, cameraChecks: 0, cachedFrames: 0, maskChanges: 0, indexUploads: 0,
    writtenEntries: 0, scanMs: 0, cullMs: 0, fallback: 0, lastError: null };
  const finiteMatrix = m => m?.elements?.length === 16 && m.elements.every(Number.isFinite);
  const named = name => /^City187 \/ boundary \/ (?:stone|church|latelan|unreal)$/.test(name) ||
    /^City188 \/ original-UV (?:church|latelan|unreal) paving$/.test(name) ||
    /^City187 \/ native (?:church|latelan|unreal) court and lane architecture$/.test(name) ||
    name === 'City188 / white jungle coping and carved height nodes';
  const forgetCamera = () => { cameraKey = lastProjection = null; };
  function upload(record, count) {
    record.geometry.setDrawRange(0, count);
    if (count) {
      record.index.updateRange.offset = 0; record.index.updateRange.count = count;
      record.index.needsUpdate = true;
      record.indexVersion = record.index.version;
      totals.indexUploads++; totals.writtenEntries += count;
    }
    record.drawCount = count;
  }
  function restore(record) {
    if (record.geometry.index !== record.index || record.index.array !== record.indexArray || record.index.version !== record.indexVersion) return;
    if (record.compacted) {
      record.index.array.set(record.full);
      upload(record, record.full.length);
      record.compacted = false;
    }
    record.geometry.setDrawRange(record.originalRange.start, record.originalRange.count);
    record.cells.forEach(cell => { cell.visible = true; });
  }
  function remove(record, disposed = false, preserveExternal = false) {
    // A later owner replacing/editing the index wins. Do not overwrite its
    // new contents or draw range with our historical static source bytes.
    if (!preserveExternal) restore(record);
    record.geometry.removeEventListener('dispose', record.onDispose);
    const at = records.indexOf(record); if (at >= 0) records.splice(at, 1);
    if (disposed) totals.disposed++;
    forgetCamera();
  }
  function clear() {
    for (const record of records.slice()) remove(record);
    forgetCamera();
  }
  function supported(source, references) {
    const g = source.geometry, p = g?.getAttribute?.('position'), index = g?.index, m = source.material;
    return source.isMesh && !source.isInstancedMesh && !source.isSkinnedMesh && !source.children.length &&
      named(source.name) && source.userData?.arkOwned && source.castShadow === false &&
      g?.isBufferGeometry && !g.userData?.heroShared179 && !g.userData?.artShared180 && references.get(g) === 1 &&
      p?.itemSize === 3 && p.count > 0 && index?.isBufferAttribute && !index.isInterleavedBufferAttribute &&
      (index.array instanceof Uint16Array || index.array instanceof Uint32Array) && index.itemSize === 1 &&
      index.count >= 3000 && index.count % 3 === 0 && index.array.length === index.count &&
      g.drawRange.start === 0 && (g.drawRange.count === Infinity || g.drawRange.count >= index.count) &&
      !g.groups.length && !Object.values(g.morphAttributes || {}).some(v => v.length) &&
      m && !Array.isArray(m) && !m.transparent && m.depthWrite !== false &&
      finiteMatrix(source.matrixWorld);
  }
  function register(source) {
    const geometry = source.geometry, position = geometry.getAttribute('position'), index = geometry.index;
    // Validate the complete input before touching its existing GPU attribute.
    for (let i = 0; i < position.count; i++) {
      if (![position.getX(i), position.getY(i), position.getZ(i)].every(Number.isFinite)) return false;
    }
    for (const id of index.array) if (!Number.isInteger(id) || id < 0 || id >= position.count) return false;
    const full = index.array.slice(), cellsByKey = new Map(), cells = [], runs = [];
    const points = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let at = 0; at < full.length; at += 3) {
      for (let j = 0; j < 3; j++) points[j].fromBufferAttribute(position, full[at + j]).applyMatrix4(source.matrixWorld);
      if (!points.every(p => [p.x, p.y, p.z].every(Number.isFinite))) return false;
      const x = (points[0].x + points[1].x + points[2].x) / 3;
      const z = (points[0].z + points[1].z + points[2].z) / 3;
      const key = Math.floor(x / cellSize) + ',' + Math.floor(z / cellSize);
      let cell = cellsByKey.get(key);
      if (!cell) { cell = { box: new THREE.Box3(), sphere: null, visible: true, count: 0 }; cellsByKey.set(key, cell); cells.push(cell); }
      for (const p of points) cell.box.expandByPoint(p);
      cell.count += 3;
      const run = runs[runs.length - 1];
      if (run?.cell === cell) run.end = at + 3; else runs.push({ cell, start: at, end: at + 3 });
    }
    if (cells.length < 2) return false;
    // Each bound includes every complete triangle assigned to the cell, plus
    // a world-space margin. A triangle crossing cell edges cannot disappear.
    for (const cell of cells) cell.sphere = cell.box.expandByScalar(padding).getBoundingSphere(new THREE.Sphere());
    const record = { source, geometry, position, positionArray: position.array, positionCount: position.count,
      positionVersion: position.version, material: source.material, index,
      indexArray: index.array, indexVersion: index.version, world: source.matrixWorld.elements.slice(), full, cells, runs,
      originalRange: { ...geometry.drawRange }, drawCount: full.length, compacted: false, onDispose: null };
    record.onDispose = () => remove(record, true);
    geometry.addEventListener('dispose', record.onDispose);
    records.push(record); totals.registered++; return true;
  }
  function scan(root) {
    clear(); totals.scans++;
    if (!root?.traverse || !Number.isFinite(cellSize) || !(cellSize > 0) || !Number.isFinite(padding) || !(padding >= 0)) return 0;
    const begin = now(), candidates = [], references = new Map();
    root.updateWorldMatrix(true, true);
    root.traverse(o => {
      if (o.isMesh && o.geometry) references.set(o.geometry, (references.get(o.geometry) || 0) + 1);
      if (o.isMesh && named(o.name)) candidates.push(o);
    });
    for (const source of candidates) {
      try { if (!supported(source, references) || !register(source)) totals.unsupported++; }
      catch (error) { totals.unsupported++; totals.lastError = String(error); }
    }
    totals.scanMs += now() - begin;
    return records.length;
  }
  function full() { for (const record of records) restore(record); forgetCamera(); }
  function cull(camera) {
    if (!records.length || !enabled) return;
    const begin = now(); totals.cameraChecks++;
    try {
      // The scene render hook runs after Three updates world matrices. Validate
      // the tiny registered set before the stationary-camera fast path, never
      // traverse the scene on a frame. Unsupported later edits leave the culler.
      for (let i = records.length - 1; i >= 0; i--) {
        const record = records[i], g = record.geometry;
        const external = g.index !== record.index || record.index.array !== record.indexArray || record.index.version !== record.indexVersion;
        const changed = record.source.geometry !== g || g.getAttribute('position') !== record.position ||
          record.position.array !== record.positionArray || record.position.count !== record.positionCount ||
          record.position.version !== record.positionVersion || record.source.castShadow !== false ||
          record.source.material !== record.material || record.material.transparent || record.material.depthWrite === false ||
          !record.source.matrixWorld.elements.every((v, j) => v === record.world[j]);
        if (external || changed) { totals.fallback++; remove(record, false, external); }
      }
      if (!camera?.isCamera || !finiteMatrix(camera.projectionMatrix)) { totals.fallback++; full(); return; }
      if (!finiteMatrix(camera.matrixWorldInverse)) { totals.fallback++; full(); return; }
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (!finiteMatrix(projection)) { totals.fallback++; full(); return; }
      const current = projection.elements;
      if (cameraKey === camera && lastProjection && current.every((v, i) => v === lastProjection[i])) {
        totals.cachedFrames++; return;
      }
      frustum.setFromProjectionMatrix(projection);
      for (const record of records) {
        let changed = false, count = 0;
        for (const cell of record.cells) {
          const visible = frustum.intersectsSphere(cell.sphere);
          if (visible !== cell.visible) changed = true;
          cell.visible = visible; if (visible) count += cell.count;
        }
        if (!changed) continue;
        totals.maskChanges++;
        // The runs are in source triangle order. No equal-depth painter order
        // changes, mesh/material duplication, or extra draw calls are needed.
        let at = 0;
        record.compacted = true;
        for (const run of record.runs) if (run.cell.visible) {
          record.index.array.set(record.full.subarray(run.start, run.end), at);
          at += run.end - run.start;
        }
        if (at !== count) throw Error('City206 index accounting mismatch');
        upload(record, count); record.compacted = count !== record.full.length;
      }
      cameraKey = camera; lastProjection = Array.from(current);
    } catch (error) {
      totals.fallback++; totals.lastError = String(error); full(); enabled = false;
    } finally { totals.cullMs += now() - begin; }
  }
  function setEnabled(value) { enabled = !!value; full(); }
  function stats() {
    return { ...totals, enabled, cellSize, padding, activeMeshes: records.length,
      cells: records.reduce((n, r) => n + r.cells.length, 0),
      triangles: records.reduce((n, r) => n + r.full.length / 3, 0),
      visibleTriangles: records.reduce((n, r) => n + r.drawCount / 3, 0),
      backupBytes: records.reduce((n, r) => n + r.full.byteLength, 0),
      meshes: records.map(r => ({ name: r.source.name, triangles: r.full.length / 3,
        visibleTriangles: r.drawCount / 3, cells: r.cells.length, runs: r.runs.length })) };
  }
  return { scan, cull, full, clear, setEnabled, stats };
}

function installCityMapCulling206() {
  const culler = createCityMapCuller206(THREE, {
    enabled: new URLSearchParams(location.search).get('perfMap206') !== 'off'
  });
  // This installer runs after all inherited builders, so City187/188's async
  // resource-ready rebuilds also register their finished outermost geometry.
  const buildBase = buildArena160;
  buildArena160 = function () {
    culler.clear();
    const out = buildBase.apply(this, arguments);
    culler.scan(mapDecor); return out;
  };
  Object.assign(buildArena160, buildBase);
  const clearBase = clearMapDecor;
  clearMapDecor = function () { culler.clear(); return clearBase.apply(this, arguments); };
  // Three r150 invokes Scene.onBeforeRender after its normal world-matrix
  // update and before collecting/uploading render objects. This avoids an
  // additional scene traversal and catches moved source transforms immediately.
  const renderBase = scene.onBeforeRender;
  scene.onBeforeRender = function (output, renderScene, camera) {
    const out = renderBase.apply(this, arguments);
    if (output === renderer && renderScene === scene) culler.cull(camera);
    return out;
  };
  culler.scan(mapDecor);
  window.__MAP_PERFORMANCE206 = { stats: culler.stats };
  if (new URLSearchParams(location.search).has('expTest')) Object.assign(window.__MAP_PERFORMANCE206, {
    setEnabled: culler.setEnabled, scan: () => culler.scan(mapDecor)
  });
}

const BLOCK = BEGIN + '\n' + createCityMapCuller206.toString() + '\n' + installCityMapCulling206.toString() +
  '\ninstallCityMapCulling206();\n' + END + '\n';
function stripRuntime(source) {
  assert.equal(typeof source, 'string');
  if (!source.includes(BEGIN)) { assert(!source.includes(END), 'Orphan City206 marker'); return source; }
  assert.equal(source.split(BLOCK).length, 2, 'One intact City206 block required');
  return source.replace(BLOCK, '');
}
function patchRuntime(source) {
  const base = stripRuntime(source);
  assert.equal(base.split(ANCHOR).length, 2, 'One final City206 install anchor required');
  const out = base.replace(ANCHOR, BLOCK + ANCHOR);
  new vm.Script(out, { filename: 'perf206-map-runtime.js' });
  assert.equal(stripRuntime(out), base, 'City206 exact runtime inverse'); return out;
}
module.exports = { BEGIN, END, ANCHOR, BLOCK, createCityMapCuller206, installCityMapCulling206, patchRuntime, stripRuntime };
